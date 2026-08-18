const FeeChallan = require("../models/FeeChallan");
const FeeCollection = require("../models/FeeCollection");
const User = require("../models/User.model");
const School = require("../models/School");
const Class = require("../models/Class");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const { success } = require("../utils/apiResponse");
const payment = require("../services/payment.service");
const whatsapp = require("../services/whatsapp.service");
const { log: audit } = require("../services/audit.service");
const logger = require("../utils/logger");

/**
 * POST /api/webhooks/1bill/payment-update
 *
 * Automated fee reconciliation webhook. Provider-agnostic: signature
 * verification and payload normalization live in payment.service. The flow is
 * concurrency-safe — the atomic findOneAndUpdate filter
 * (status ≠ paid AND idempotencyKey ≠ provided) makes duplicate/concurrent
 * notifications no-ops.
 */
const paymentUpdate = asyncHandler(async (req, res) => {
  // 1. Authenticate the webhook (HMAC-SHA256, header x-1bill-signature).
  const signature = req.headers["x-1bill-signature"] || "";
  if (!payment.verifySignature({ rawBody: String(req.rawBody || ""), signature })) {
    logger.warn(`[1bill] rejected webhook — invalid signature (${req.ip})`);
    throw new ApiError(401, "Invalid webhook signature");
  }

  // 2. Normalize the payload.
  const parsed = payment.parsePayment(req.body);
  if (!parsed.consumerNumber || !parsed.amount) {
    throw new ApiError(400, "consumerNumber and amount are required");
  }
  const idempotencyKey = parsed.idempotencyKey;

  // 3. Idempotency — already processed this provider transaction?
  if (idempotencyKey) {
    const existing = await FeeChallan.findOne({ "payment.idempotencyKey": idempotencyKey }).select("_id status");
    if (existing) {
      return success(res, { duplicate: true, challanId: existing._id, status: existing.status }, "Webhook already processed");
    }
  }

  // 4. Find the challan by consumer number.
  const challan = await FeeChallan.findOne({ consumerNumber: parsed.consumerNumber }).populate("studentId", "name grNumber phone parentId").populate("classId", "name grade section");
  if (!challan) {
    await audit(req, {
      module: "payments",
      action: "payments.manage",
      description: `Webhook for unknown consumerNumber ${parsed.consumerNumber} (${parsed.transactionRef})`,
      targetType: "FeeChallan",
      after: { consumerNumber: parsed.consumerNumber, transactionRef: parsed.transactionRef },
    });
    throw new ApiError(404, `No challan found for consumer number ${parsed.consumerNumber}`);
  }

  // 5. Amount verification (accept exact or over-payment; allow 1 PKR rounding).
  const expected = challan.payableWithinDueDate || 0;
  if (parsed.amount + 1 < expected) {
    await FeeChallan.updateOne({ _id: challan._id }, { $inc: { "payment.attempts": 1 }, $set: { "payment.lastError": `Amount mismatch: got ${parsed.amount}, expected ${expected}` } });
    throw new ApiError(409, `Payment amount ${parsed.amount} does not match challan due ${expected}`);
  }

  // 6. Atomic mark-as-paid (guards concurrent/duplicate webhooks).
  const updated = await FeeChallan.findOneAndUpdate(
    {
      _id: challan._id,
      status: { $ne: "paid" },
      $or: [{ "payment.idempotencyKey": { $ne: idempotencyKey } }, { "payment.idempotencyKey": { $exists: false } }],
    },
    {
      $set: {
        status: "paid",
        paidAmount: expected,
        paidDate: new Date(parsed.paidAt || Date.now()),
        paymentMethod: "Online",
        receiptNo: `REC-ONL-${Date.now()}-${String(Math.abs(Math.floor(parsed.amount * 100))).slice(0, 6)}`,
        collectedBy: null,
        remarks: challan.remarks || "Paid via automated payment",
        "payment.provider": "1bill",
        "payment.transactionRef": parsed.transactionRef,
        "payment.paymentMode": parsed.paymentMode || "Online",
        "payment.responseCode": parsed.responseCode,
        "payment.reconciledAt": new Date(),
        "payment.idempotencyKey": idempotencyKey,
        "payment.lastError": "",
      },
    },
    { new: true }
  );

  if (!updated) {
    return success(res, { duplicate: true, status: "paid" }, "Challan already marked as paid");
  }

  // 7. Cross-link into the fee ledger (discount snapshot preserved).
  const collection = await FeeCollection.create({
    schoolId: challan.schoolId,
    campusId: challan.campusId,
    studentId: challan.studentId._id || challan.studentId,
    feeStructureId: null,
    amountPaid: expected,
    totalDue: expected,
    paymentDate: new Date(parsed.paidAt || Date.now()),
    paymentMethod: "Online",
    status: "paid",
    receiptNo: updated.receiptNo,
    remarks: `Automated payment for Challan #${challan.challanNo} (${challan.month}) via 1BILL`,
    collectedBy: null,
    concession: challan.concession || { originalAmount: 0, discountAmount: 0, discountReason: "", discountRuleCode: "" },
    provider: {
      provider: "1bill",
      transactionRef: parsed.transactionRef,
      paymentMode: parsed.paymentMode || "",
      idempotencyKey,
      challanId: challan._id,
    },
  });

  // 8. Parent notification (existing WhatsApp service — no second system).
  notifyParent(challan, updated).catch(() => {});

  // 9. Audit.
  await audit(req, {
    module: "payments",
    action: "payments.manage",
    description: `Challan #${challan.challanNo} paid via 1BILL (${parsed.amount})`,
    targetType: "FeeChallan",
    targetId: challan._id,
    after: { challanNo: challan.challanNo, amount: expected, transactionRef: parsed.transactionRef, collectionId: collection._id },
  });

  return success(res, { challanId: challan._id, status: "paid", collectionId: collection._id }, "Payment recorded successfully");
});

/**
 * Sends the post-payment WhatsApp confirmation to the parent. Fire-and-forget:
 * a notification failure must never fail the webhook acknowledgement.
 */
const notifyParent = async (challan, updated) => {
  try {
    const student = challan.studentId;
    if (!student) return;

    let phone = student.phone;
    if (student.parentId) {
      const parent = await User.findById(student.parentId);
      if (parent?.phone) phone = parent.phone;
    }
    if (!phone) return;

    const school = challan.schoolId?._id ? challan.schoolId : await School.findById(challan.schoolId);
    const classObj = challan.classId?._id ? challan.classId : challan.classId ? await Class.findById(challan.classId) : null;

    const message =
      `✅ *FEE PAYMENT RECEIVED / فیس موصول*\n━━━━━━━━━━━━━━━━━━━━\n` +
      `🏫 *${school?.name || "School"}*\n\n` +
      `محترم والدین، السلام علیکم!\nDear Parent,\n\n` +
      `آپ کے بچے کی سکول فیس کامیابی سے وصول ہو گئی ہے۔\nYour child's school fee has been successfully received.\n\n` +
      `👤 *Student:* ${student.name}\n` +
      `🗓️ *Month:* ${challan.month}\n` +
      `💵 *Amount:* PKR ${Number(updated.paidAmount || challan.payableWithinDueDate).toLocaleString()}\n` +
      `🧾 *Challan #:* ${challan.challanNo}\n\n` +
      `شکریہ / Thank you — *Accounts Department, ${school?.name || "School"}*`;

    await whatsapp.sendText(phone, message);
  } catch (err) {
    logger.warn(`[1bill] parent notification failed: ${err.message}`);
  }
};

module.exports = { paymentUpdate };

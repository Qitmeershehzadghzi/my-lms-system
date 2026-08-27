const crypto = require("crypto");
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
        receiptNo: `REC-ONL-${new Date().toISOString().slice(0, 7).replace("-", "")}-${crypto.randomInt(100000, 999999)}`,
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

/**
 * ----------------------------------------------------------------------------
 * GOOGLE FORM / GOOGLE SHEET LIVE ADMISSIONS WEBHOOK
 * ----------------------------------------------------------------------------
 * 
 * How this works:
 * 1. A student/parent fills out a Google Form.
 * 2. Google Form records the answer in the linked Google Sheet.
 * 3. The Google Apps Script `onFormSubmit(e)` triggers and sends the answers
 *    to this webhook endpoint: `POST /api/webhooks/admissions/:campusId`.
 * 4. Google Apps Script provides `e.namedValues` with the questions as keys
 *    (e.g., {"Full Name": ["Ali"], "Father / Guardian Name": ["Tariq"]}).
 * 5. We fuzzy-match the column headers using `STUDENT_HEADER_MAP` so the user
 *    doesn't have to worry about exact question capitalization or wording.
 * 6. We pass the normalized student row to `bulkImportStudents`, which creates
 *    the Student, links/creates the Parent account, and assigns a sequential GR number.
 */

// Header aliases dictionary to match any variations of Google Form questions
const STUDENT_HEADER_MAP = {
  name: ["fullname", "name", "studentname", "full_name", "student_name", "student", "nameofstudent", "studentfullname", "studentsname", "candidatefullname", "applicantname"],
  email: ["email", "studentemail", "student_email", "mail", "emailaddress", "studentmail"],
  phone: ["phone", "phonenumber", "contact", "studentphone", "mobile", "cell", "contactnumber", "studentcontact", "studentphonenumber", "mobileno", "cellno"],
  class: ["class", "classname", "class_name", "grade", "standard", "currentclass", "admissionclass", "enrolledclass", "whichclass", "applyingforclass", "admissionforclass"],
  section: ["section", "sec", "group", "stream"],
  gender: ["gender", "sex"],
  guardian: ["guardian", "fathername", "father_name", "fathersname", "guardianname", "parentname", "parent_name", "parent", "fatherguardiansname", "fatherorguardianname", "fatherguardianname", "fatherguardian", "fatherguardianfullname"],
  parentPhone: ["parentphone", "parent_phone", "fatherphone", "father_phone", "guardianphone", "guardian_phone", "emergencyphone", "parentscontact", "parentscontactnumber", "fatherscontact", "parentsphonenumber", "whatsappnumber", "guardianphone", "fatherwhatsapp", "parentwhatsapp", "whatsapp", "emergencycontact"],
  parentEmail: ["parentemail", "parent_email", "fatheremail", "father_email", "guardianemail", "parentsemail", "fathersemail"],
  address: ["address", "residentialaddress", "city", "homeaddress", "postaladdress", "permanentaddress"],
};

/**
 * Strips out spaces, dashes, slashes, and special characters from a key.
 * Example: "Father / Guardian Name" -> "fatherguardianname"
 */
const normalizeKey = (key) =>
  String(key || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/**
 * Normalizes raw Google Form questions into canonical keys:
 * name, class, section, guardian, parentPhone, etc.
 */
const normalizeGoogleFormRow = (raw) => {
  if (!raw || typeof raw !== "object") return {};
  const normalized = {};
  for (const [canonicalKey, aliases] of Object.entries(STUDENT_HEADER_MAP)) {
    for (const [rawKey, rawVal] of Object.entries(raw)) {
      const cleanRawKey = normalizeKey(rawKey);
      if (aliases.includes(cleanRawKey) || cleanRawKey === canonicalKey.toLowerCase()) {
        // Google Apps Script wraps values in an array: ["Ali"] -> extract string "Ali"
        const val = Array.isArray(rawVal) ? rawVal[0] : rawVal;
        normalized[canonicalKey] = val !== undefined && val !== null ? String(val).trim() : "";
        break;
      }
    }
  }

  // Fallback check for student name if header was unique
  if (!normalized.name) {
    for (const [k, v] of Object.entries(raw)) {
      const cleanKey = normalizeKey(k);
      if (cleanKey.includes("name") && !cleanKey.includes("father") && !cleanKey.includes("guardian") && !cleanKey.includes("parent") && v) {
        normalized.name = Array.isArray(v) ? v[0] : v;
        break;
      }
    }
  }

  // Fallback for father / guardian
  if (!normalized.guardian) {
    for (const [k, v] of Object.entries(raw)) {
      const cleanKey = normalizeKey(k);
      if ((cleanKey.includes("father") || cleanKey.includes("guardian") || cleanKey.includes("parent")) && cleanKey.includes("name") && v) {
        normalized.guardian = Array.isArray(v) ? v[0] : v;
        break;
      }
    }
  }

  // Fallback for phone / contact
  if (!normalized.parentPhone && !normalized.phone) {
    for (const [k, v] of Object.entries(raw)) {
      const cleanKey = normalizeKey(k);
      if ((cleanKey.includes("phone") || cleanKey.includes("contact") || cleanKey.includes("mobile") || cleanKey.includes("whatsapp") || cleanKey.includes("number")) && v) {
        const val = Array.isArray(v) ? v[0] : v;
        normalized.parentPhone = String(val).trim();
        break;
      }
    }
  }

  return normalized;
};

const { bulkImportStudents } = require("../services/import.service");
const Campus = require("../models/Campus");

/**
 * POST /api/webhooks/admissions/:campusId
 * Public admissions webhook called in real-time by Google Apps Script.
 * Supports both single row submissions and bulk row arrays.
 */
const googleFormAdmission = asyncHandler(async (req, res) => {
  // 1. Extract and validate target Campus ID from URL parameter
  const campusId = req.params.campusId || req.query.campusId || req.body.campusId;
  if (!campusId) {
    throw new ApiError(400, "campusId parameter is required in webhook URL");
  }

  const campus = await Campus.findById(campusId);
  if (!campus) {
    throw new ApiError(404, `Campus with ID ${campusId} not found`);
  }

  // 2. Parse payload from Google Apps Script (e.namedValues, single row, or batch rows)
  const rawBody = req.body || {};
  let rawRows = [];

  if (Array.isArray(rawBody)) {
    rawRows = rawBody;
  } else if (Array.isArray(rawBody.rows)) {
    rawRows = rawBody.rows;
  } else if (Array.isArray(rawBody.data)) {
    rawRows = rawBody.data;
  } else if (rawBody.namedValues) {
    rawRows = [rawBody.namedValues];
  } else if (rawBody.data && typeof rawBody.data === "object") {
    rawRows = [rawBody.data];
  } else {
    rawRows = [rawBody];
  }

  const normalizedRows = rawRows
    .map((r) => normalizeGoogleFormRow(r))
    .filter((r) => r && r.name && String(r.name).trim().length > 0);

  if (normalizedRows.length === 0) {
    throw new ApiError(400, "Student Name could not be found in submission data");
  }

  // 3. Mock actor to authorize student creation in the target school & campus
  const mockActor = {
    role: "superadmin",
    schoolId: campus.schoolId,
    campusId: campus._id,
  };

  // 4. Delegate to the bulk import service
  const result = await bulkImportStudents({
    actor: mockActor,
    campusId: campus._id,
    rows: normalizedRows,
  });

  if (result.failed > 0 && result.imported === 0) {
    const errMsg = result.errors[0]?.error || "Failed to create student";
    throw new ApiError(400, errMsg);
  }

  const createdStudent = result.students[0];
  return success(
    res,
    {
      grNumber: createdStudent?.grNumber || "",
      studentId: createdStudent?.id || "",
      studentName: createdStudent?.name || "",
      status: "enrolled",
      total: result.total,
      imported: result.imported,
      failed: result.failed,
      students: result.students,
      errors: result.errors,
    },
    result.students.length === 1
      ? `Student ${createdStudent?.name} enrolled successfully with GR ${createdStudent?.grNumber}`
      : `Successfully enrolled ${result.imported} students`,
    201
  );
});

module.exports = {
  paymentUpdate,
  googleFormAdmission,
  normalizeGoogleFormRow,
};

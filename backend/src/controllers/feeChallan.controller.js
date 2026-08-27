/**
 * ============================================================================
 * FEE CHALLAN & MULTI-GATEWAY PAYMENT CONTROLLER
 * ============================================================================
 * 
 * Handles:
 * 1. 1-Click Bulk Monthly Fee Generation (Class-level or Entire Campus/School).
 * 2. Multi-Gateway In-App Payment processing (JazzCash, Easypaisa, Card, Raast).
 * 3. Bank & Raast Slip Verification Queue (Approve / Reject).
 * 4. Live Real-Time Fee Analytics & Defaulters Management.
 * 5. Automated WhatsApp Payment Reminders.
 * 6. 3-Copy Bank Challan PDF & Stamped Receipt issuance.
 */

const crypto = require("crypto");
const FeeChallan = require("../models/FeeChallan");
const FeeStructure = require("../models/FeeStructure");
const FeeCollection = require("../models/FeeCollection");
const User = require("../models/User.model");
const Class = require("../models/Class");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const { generate3PartChallanPdf } = require("../services/challanPdf.service");
const { computeConcession } = require("../services/concession.service");
const { generateConsumerNumber } = require("../services/payment.service");
const { processPayment } = require("../services/paymentGateway.service");
const { log: audit } = require("../services/audit.service");
const whatsapp = require("../services/whatsapp.service");
const escapeRegex = require("../utils/escapeRegex");

/**
 * Helper: Formats an official receipt number: RCT-YYYYMM-XXXXXX
 */
const generateReceiptNo = () => {
  const dateStr = new Date().toISOString().slice(0, 7).replace("-", "");
  const randomStr = crypto.randomInt(100000, 999999);
  return `RCT-${dateStr}-${randomStr}`;
};

/**
 * Helper: Normalizes incoming payment method names to schema canonical values
 */
const normalizePaymentMethod = (m) => {
  if (!m) return "Online";
  const lower = String(m).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (lower.includes("jazz")) return "JazzCash";
  if (lower.includes("easy") || lower.includes("paisa")) return "EasyPaisa";
  if (lower.includes("card") || lower.includes("visa") || lower.includes("master") || lower.includes("paypak")) return "Card";
  if (lower.includes("raast")) return "Raast";
  if (lower.includes("bank") || lower.includes("transfer") || lower.includes("ibft")) return "Bank Transfer";
  if (lower.includes("cheque") || lower.includes("check")) return "Cheque";
  if (lower.includes("cash")) return "Cash";
  return "Online";
};

/**
 * Helper: Formats a sequential challan number: CHL-YYYYMM-XXXX
 */
const generateSequentialChallanNo = (monthStr, sequenceNum) => {
  const cleanMonth = String(monthStr || "").replace(/[^0-9a-zA-Z]/g, "").toUpperCase();
  const paddedSeq = String(sequenceNum).padStart(4, "0");
  return `CHL-${cleanMonth}-${paddedSeq}`;
};

/**
 * POST /api/fees/challans/bulk-generate
 * Generates bulk fee challans for a selected class OR all active students in the campus/school.
 */
const generateBulkChallans = asyncHandler(async (req, res) => {
  const {
    classId,
    target = "class", // "class" | "all"
    month,
    dueDate,
    issueDate,
    lateFee,
    flatAmount,
    customFeeHeads,
    campusId,
    regenerate = false,
  } = req.body;

  if (!month || !dueDate) {
    throw new ApiError(400, "Billing Month and Due Date are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);
  const school = await School.findById(targetSchoolId);
  if (!school) throw new ApiError(404, "School not found");

  // 1. Determine student search query based on target
  const studentFilter = {
    schoolId: targetSchoolId,
    role: "student",
    isActive: true,
  };

  if (target === "class" && targetCampusId) {
    studentFilter.campusId = targetCampusId;
  } else if (campusId && campusId !== "all" && campusId !== "undefined") {
    studentFilter.campusId = campusId;
  }

  let targetClassName = "All Classes";
  if (target !== "all" && classId && classId !== "all") {
    studentFilter.classId = classId;
    const classObj = await Class.findById(classId);
    if (classObj) targetClassName = `${classObj.name} (${classObj.grade}-${classObj.section || "A"})`;
  }

  const students = await User.find(studentFilter)
    .populate("classId", "name grade section")
    .sort({ grNumber: 1 });

  if (students.length === 0) {
    throw new ApiError(400, "No active students found matching criteria");
  }

  const parsedDueDate = new Date(dueDate);
  const parsedIssueDate = issueDate ? new Date(issueDate) : new Date();
  const lateFeeSurcharge = Number(lateFee) !== undefined && !isNaN(Number(lateFee)) ? Number(lateFee) : 200;

  // In-memory sequence counter for unique challan numbers
  const existingCount = await FeeChallan.countDocuments({
    schoolId: targetSchoolId,
    month,
  });
  let seqCounter = existingCount + 1;

  const generatedChallans = [];
  const skippedStudents = [];

  for (const student of students) {
    // 2. Duplicate Protection Check
    const existing = await FeeChallan.findOne({
      schoolId: targetSchoolId,
      studentId: student._id,
      month,
    });

    if (existing && !regenerate) {
      skippedStudents.push({
        studentId: student._id,
        name: student.name,
        grNumber: student.grNumber,
        reason: "Challan already exists for this billing month",
      });
      continue;
    }

    // 3. Compute applicable fee heads
    let feeHeads = [];
    if (flatAmount && Number(flatAmount) > 0) {
      feeHeads = [{ title: "Monthly Tuition Fee", amount: Number(flatAmount) }];
    } else if (Array.isArray(customFeeHeads) && customFeeHeads.length > 0) {
      feeHeads = customFeeHeads.map((h) => ({ title: h.title, amount: Number(h.amount) || 0 }));
    } else {
      // Check existing FeeStructure rules
      const structures = await FeeStructure.find({
        schoolId: targetSchoolId,
        campusId: student.campusId || targetCampusId,
        isActive: true,
        $or: [{ classId: student.classId?._id || student.classId }, { classId: null }],
      });

      if (structures.length > 0) {
        feeHeads = structures.map((s) => ({ title: `${s.title} (${s.feeType})`, amount: Number(s.amount) || 0 }));
      } else {
        feeHeads = [{ title: "Monthly Tuition Fee", amount: 5000 }];
      }
    }

    const currentFeeAmount = feeHeads.reduce((sum, h) => sum + h.amount, 0);

    // 4. Compute discounts and concessions
    const concession = await computeConcession({
      student,
      amount: currentFeeAmount,
      schoolId: targetSchoolId,
      campusId: student.campusId || targetCampusId,
      date: parsedIssueDate,
    });

    // 5. Compute past unpaid arrears
    const pastUnpaidChallans = await FeeChallan.find({
      schoolId: targetSchoolId,
      studentId: student._id,
      month: { $ne: month },
      status: { $in: ["unpaid", "partial", "under_verification"] },
    });

    const arrears = pastUnpaidChallans.reduce((sum, c) => {
      const remaining = (c.payableWithinDueDate || 0) - (c.paidAmount || 0);
      return sum + (remaining > 0 ? remaining : 0);
    }, 0);

    const payableWithin = Math.max(0, currentFeeAmount - (concession.discountAmount || 0)) + arrears;
    const payableAfter = payableWithin + lateFeeSurcharge;

    let challanNo = generateSequentialChallanNo(month, seqCounter++);
    while (await FeeChallan.exists({ challanNo })) {
      challanNo = generateSequentialChallanNo(month, seqCounter++);
    }
    const consumerNumber = generateConsumerNumber({
      schoolCode: school.code || "",
      grNumber: student.grNumber || "",
    });

    const challanData = {
      schoolId: targetSchoolId,
      campusId: student.campusId || targetCampusId,
      classId: student.classId?._id || student.classId,
      studentId: student._id,
      challanNo,
      month,
      issueDate: parsedIssueDate,
      dueDate: parsedDueDate,
      feeHeads,
      currentFeeAmount,
      arrears,
      lateFee: lateFeeSurcharge,
      payableWithinDueDate: payableWithin,
      payableAfterDueDate: payableAfter,
      status: "unpaid",
      consumerNumber,
      concession: {
        originalAmount: concession.originalAmount || currentFeeAmount,
        discountAmount: concession.discountAmount || 0,
        discountReason: concession.discountReason || "",
        discountRuleCode: concession.discountRuleCode || "",
      },
    };

    let challan;
    if (existing && regenerate) {
      challan = await FeeChallan.findByIdAndUpdate(existing._id, challanData, { new: true });
    } else {
      challan = await FeeChallan.create(challanData);
    }
    generatedChallans.push(challan);
  }

  await audit(req, {
    module: "fees",
    action: "fees.bulk_generate",
    description: `Generated ${generatedChallans.length} fee challans for ${month} (${targetClassName})`,
    targetType: "FeeChallan",
    after: { month, count: generatedChallans.length, skipped: skippedStudents.length },
  });

  return success(
    res,
    {
      totalRequested: students.length,
      generatedCount: generatedChallans.length,
      skippedCount: skippedStudents.length,
      month,
      target: targetClassName,
      sampleChallanNo: generatedChallans[0]?.challanNo || "",
      skipped: skippedStudents,
    },
    `Generated ${generatedChallans.length} fee challans for ${month} (${skippedStudents.length} duplicates skipped)`,
    201
  );
});

/**
 * GET /api/fees/challans
 * Retrieves filtered list of fee challans.
 */
const getChallans = asyncHandler(async (req, res) => {
  const { classId, month, status, studentId, campusId, search } = req.query;
  const filter = { ...req.tenantFilter };

  if (classId && classId !== "all" && classId !== "undefined" && classId !== "null") filter.classId = classId;
  if (month && month !== "all" && month !== "undefined" && month !== "null") filter.month = month;
  if (status && status !== "all" && status !== "undefined" && status !== "null") filter.status = status;
  if (studentId && studentId !== "undefined" && studentId !== "null") filter.studentId = studentId;
  if (campusId && campusId !== "undefined" && campusId !== "null") filter.campusId = campusId;

  // Role-based scoping for parent / student isolation
  if (req.user.role === "student") {
    filter.studentId = req.user.id;
  } else if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const children = parent?.childrenIds || [];
    filter.studentId = { $in: children };
  }

  if (search) {
    filter.$or = [
      { challanNo: { $regex: escapeRegex(search), $options: "i" } },
      { "paymentProof.transactionId": { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const challans = await FeeChallan.find(filter)
    .populate("studentId", "name grNumber email phone parentId")
    .populate("classId", "name grade section")
    .sort({ createdAt: -1 });

  return success(res, challans, "Fee challans fetched");
});

/**
 * GET /api/fees/challans/:id
 */
const getChallanById = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findOne({ _id: req.params.id, ...req.tenantFilter })
    .populate("studentId", "name grNumber email phone parentId")
    .populate("classId", "name grade section")
    .populate("schoolId", "name code logoUrl bankDetails");

  if (!challan) throw new ApiError(404, "Challan not found");
  return success(res, challan, "Challan details fetched");
});

/**
 * POST /api/fees/challans/:id/pay-online
 * Interactive In-App Payment (Mobile Wallet, Card, Raast).
 */
const submitOnlinePayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { method, amount, mobileNumber, cardData, transactionId, screenshotUrl } = req.body;

  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter })
    .populate("studentId", "name grNumber email phone parentId")
    .populate("schoolId", "name code bankDetails");

  if (!challan) throw new ApiError(404, "Challan not found");

  if (challan.status === "paid") {
    throw new ApiError(400, "This fee challan is already paid in full");
  }

  // Parent isolation verification
  if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const allowed = (parent?.childrenIds || []).some((cid) => cid.toString() === challan.studentId._id.toString());
    if (!allowed) throw new ApiError(403, "You are not authorized to pay this student's fee");
  }

  const payableAmount = Number(amount) || challan.payableWithinDueDate;

  // Delegate to Payment Gateway Abstraction
  const paymentResult = await processPayment({
    method,
    challan,
    amount: payableAmount,
    details: {
      mobileNumber,
      cardData,
      transactionId,
      screenshotUrl,
    },
  });

  const now = new Date();

  // Handle Instant Successful Payments (Wallet / Card / Sandbox)
  if (paymentResult.status === "paid") {
    const receiptNo = generateReceiptNo();
    const canonicalMethod = normalizePaymentMethod(paymentResult.paymentMode || method);
    challan.paidAmount = (challan.paidAmount || 0) + payableAmount;
    challan.paidDate = now;
    challan.paymentMethod = canonicalMethod;
    challan.receiptNo = receiptNo;
    challan.status = challan.paidAmount >= challan.payableWithinDueDate ? "paid" : "partial";
    challan.payment = {
      provider: paymentResult.provider,
      transactionRef: paymentResult.transactionRef,
      paymentMode: paymentResult.paymentMode || method,
      reconciledAt: now,
      idempotencyKey: paymentResult.transactionRef,
    };
    challan.remarks = paymentResult.message || `Paid online via ${canonicalMethod}`;

    await challan.save();

    // Create Payment Ledger Entry
    try {
      await FeeCollection.create({
        schoolId: challan.schoolId._id || challan.schoolId,
        campusId: challan.campusId,
        studentId: challan.studentId._id || challan.studentId,
        amountPaid: payableAmount,
        totalDue: challan.payableWithinDueDate,
        paymentDate: now,
        paymentMethod: canonicalMethod,
        status: challan.status,
        receiptNo,
        remarks: `Paid online against Challan #${challan.challanNo}`,
        collectedBy: req.user.id,
        concession: challan.concession || {},
        provider: {
          provider: paymentResult.provider,
          transactionRef: paymentResult.transactionRef,
          paymentMode: canonicalMethod,
          idempotencyKey: paymentResult.transactionRef,
          challanId: challan._id,
        },
      });
    } catch (err) {
      console.warn("[FeeCollection] Ledger entry warning:", err.message);
    }

    return success(
      res,
      {
        status: challan.status,
        receiptNo,
        paidAmount: payableAmount,
        transactionRef: paymentResult.transactionRef,
        isSandbox: paymentResult.isSandbox,
        message: paymentResult.message,
      },
      "Fee payment confirmed successfully"
    );
  }

  // Handle Raast / Bank Manual Proof Submission
  if (paymentResult.status === "submitted" || method === "raast" || method === "bank_transfer") {
    challan.status = "under_verification";
    challan.paymentProof = {
      screenshotUrl: screenshotUrl || "",
      transactionId: transactionId || `TXN-${Date.now()}`,
      senderAccount: mobileNumber || "",
      amount: payableAmount,
      paymentMethod: method === "raast" ? "Raast" : "Bank Transfer",
      submittedAt: now,
      status: "submitted",
    };

    await challan.save();

    return success(
      res,
      {
        status: "under_verification",
        challanNo: challan.challanNo,
        transactionId: challan.paymentProof.transactionId,
      },
      "Payment proof submitted successfully. School accounts department will verify shortly."
    );
  }

  return success(res, paymentResult, paymentResult.message || "Payment initiated");
});

/**
 * POST /api/fees/challans/:id/approve-proof
 * Admin 1-click verification queue action to approve bank/Raast transfers.
 */
const approvePaymentProof = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { remarks } = req.body;

  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter })
    .populate("studentId", "name grNumber email phone");

  if (!challan) throw new ApiError(404, "Challan not found");

  if (!challan.paymentProof || challan.paymentProof.status !== "submitted") {
    throw new ApiError(400, "No pending payment proof found for this challan");
  }

  const now = new Date();
  const receiptNo = generateReceiptNo();
  const amountPaid = challan.paymentProof.amount || challan.payableWithinDueDate;

  challan.status = "paid";
  challan.paidAmount = (challan.paidAmount || 0) + amountPaid;
  challan.paidDate = now;
  challan.paymentMethod = normalizePaymentMethod(challan.paymentProof.paymentMethod || "Raast");
  challan.receiptNo = receiptNo;
  challan.collectedBy = req.user.id;
  challan.remarks = remarks || `Verified by Admin (${challan.paymentProof.transactionId})`;

  challan.paymentProof.status = "approved";
  challan.paymentProof.approvedAt = now;
  challan.paymentProof.approvedBy = req.user.id;

  await challan.save();

  // Create Ledger Record
  try {
    await FeeCollection.create({
      schoolId: challan.schoolId,
      campusId: challan.campusId,
      studentId: challan.studentId._id || challan.studentId,
      amountPaid,
      totalDue: challan.payableWithinDueDate,
      paymentDate: now,
      paymentMethod: challan.paymentMethod,
      status: "paid",
      receiptNo,
      remarks: `Proof approved: Txn #${challan.paymentProof.transactionId}`,
      collectedBy: req.user.id,
      concession: challan.concession || {},
      provider: {
        provider: "raast",
        transactionRef: challan.paymentProof.transactionId,
        paymentMode: challan.paymentMethod,
        challanId: challan._id,
      },
    });
  } catch (err) {
    console.warn("[FeeCollection] Ledger entry warning:", err.message);
  }

  await audit(req, {
    module: "fees",
    action: "fees.approve_proof",
    description: `Approved payment proof of PKR ${amountPaid} for Challan #${challan.challanNo}`,
    targetType: "FeeChallan",
    targetId: challan._id,
  });

  return success(
    res,
    {
      status: "paid",
      receiptNo,
      challanNo: challan.challanNo,
      studentName: challan.studentId?.name,
    },
    `Payment proof approved. Stamped receipt #${receiptNo} generated.`
  );
});

/**
 * POST /api/fees/challans/:id/reject-proof
 */
const rejectPaymentProof = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason = "Payment not received in school account" } = req.body;

  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter });
  if (!challan) throw new ApiError(404, "Challan not found");

  challan.status = "unpaid";
  if (challan.paymentProof) {
    challan.paymentProof.status = "rejected";
    challan.paymentProof.rejectedReason = reason;
  }

  await challan.save();

  await audit(req, {
    module: "fees",
    action: "fees.reject_proof",
    description: `Rejected payment proof for Challan #${challan.challanNo} - Reason: ${reason}`,
    targetType: "FeeChallan",
    targetId: challan._id,
  });

  return success(res, challan, "Payment proof marked as rejected");
});

/**
 * POST /api/fees/challans/:id/pay
 * Manual Cash counter payment.
 */
const payChallan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paidAmount, paymentMethod = "Cash", remarks } = req.body;

  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter })
    .populate("studentId", "name grNumber");

  if (!challan) throw new ApiError(404, "Challan not found");

  const amount = Number(paidAmount) || challan.payableWithinDueDate;
  const now = new Date();
  const receiptNo = generateReceiptNo();
  const canonicalMethod = normalizePaymentMethod(paymentMethod || "Cash");

  challan.paidAmount = (challan.paidAmount || 0) + amount;
  challan.paidDate = now;
  challan.paymentMethod = canonicalMethod;
  challan.receiptNo = receiptNo;
  challan.collectedBy = req.user.id;
  challan.remarks = remarks || `Manual counter collection (${canonicalMethod})`;
  challan.status = challan.paidAmount >= challan.payableWithinDueDate ? "paid" : "partial";

  await challan.save();

  try {
    await FeeCollection.create({
      schoolId: challan.schoolId,
      campusId: challan.campusId,
      studentId: challan.studentId._id || challan.studentId,
      amountPaid: amount,
      totalDue: challan.payableWithinDueDate,
      paymentDate: now,
      paymentMethod: canonicalMethod,
      status: challan.status,
      receiptNo,
      remarks: challan.remarks,
      collectedBy: req.user.id,
      concession: challan.concession || {},
    });
  } catch (err) {
    console.warn("[FeeCollection] Ledger entry error:", err.message);
  }

  return success(res, challan, `Challan #${challan.challanNo} marked as ${challan.status.toUpperCase()}`);
});

/**
 * GET /api/fees/analytics
 * Real-time revenue statistics for Admin / Principal Dashboard.
 */
const getFeeAnalytics = asyncHandler(async (req, res) => {
  const { campusId, month } = req.query;
  const filter = { ...req.tenantFilter };

  if (campusId && campusId !== "undefined" && campusId !== "null") filter.campusId = campusId;
  if (month && month !== "all" && month !== "undefined" && month !== "null") filter.month = month;

  const challans = await FeeChallan.find(filter);

  const totalGenerated = challans.reduce((s, c) => s + (c.payableWithinDueDate || 0), 0);
  const totalCollected = challans.reduce((s, c) => s + (c.paidAmount || 0), 0);
  const pendingAmount = Math.max(0, totalGenerated - totalCollected);

  const paidCount = challans.filter((c) => c.status === "paid").length;
  const partialCount = challans.filter((c) => c.status === "partial").length;
  const underVerificationCount = challans.filter((c) => c.status === "under_verification").length;
  const unpaidCount = challans.filter((c) => c.status === "unpaid").length;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayCollections = await FeeCollection.find({
    ...req.tenantFilter,
    paymentDate: { $gte: startOfToday },
  });
  const collectedToday = todayCollections.reduce((s, c) => s + (c.amountPaid || 0), 0);

  const collectionRate = totalGenerated > 0 ? Math.round((totalCollected / totalGenerated) * 100) : 0;

  return success(
    res,
    {
      totalChallans: challans.length,
      totalGenerated,
      totalCollected,
      collectedToday,
      pendingAmount,
      collectionRate,
      counts: {
        paid: paidCount,
        partial: partialCount,
        underVerification: underVerificationCount,
        unpaid: unpaidCount,
      },
    },
    "Fee analytics fetched"
  );
});

/**
 * GET /api/fees/defaulters
 * List of students with unpaid/overdue fees.
 */
const getDefaulters = asyncHandler(async (req, res) => {
  const { classId, month, campusId } = req.query;
  const filter = {
    ...req.tenantFilter,
    status: { $in: ["unpaid", "partial"] },
  };

  if (classId && classId !== "all" && classId !== "undefined" && classId !== "null") filter.classId = classId;
  if (month && month !== "all" && month !== "undefined" && month !== "null") filter.month = month;
  if (campusId && campusId !== "undefined" && campusId !== "null") filter.campusId = campusId;

  const defaulters = await FeeChallan.find(filter)
    .populate("studentId", "name grNumber phone parentId email")
    .populate("classId", "name grade section")
    .sort({ dueDate: 1 });

  const now = new Date();
  const rows = defaulters.map((d) => {
    const isOverdue = new Date(d.dueDate) < now;
    const diffTime = Math.abs(now - new Date(d.dueDate));
    const daysOverdue = isOverdue ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : 0;
    const remainingDue = (d.payableWithinDueDate || 0) - (d.paidAmount || 0);

    return {
      id: d._id,
      challanNo: d.challanNo,
      month: d.month,
      dueDate: d.dueDate,
      isOverdue,
      daysOverdue,
      totalDue: d.payableWithinDueDate,
      paidAmount: d.paidAmount,
      remainingDue: remainingDue > 0 ? remainingDue : d.payableWithinDueDate,
      student: d.studentId ? {
        id: d.studentId._id,
        name: d.studentId.name,
        grNumber: d.studentId.grNumber,
        phone: d.studentId.phone,
      } : null,
      class: d.classId ? {
        name: d.classId.name,
        grade: d.classId.grade,
        section: d.classId.section,
      } : null,
    };
  });

  return success(res, rows, "Defaulters fetched");
});

/**
 * GET /api/fees/challans/:id/pdf
 * Generates 3-Part Bank Challan PDF.
 */
const downloadChallanPdf = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter });
  if (!challan) throw new ApiError(404, "Challan not found");

  const [school, campus, student, classObj] = await Promise.all([
    School.findById(challan.schoolId),
    Campus.findById(challan.campusId),
    User.findById(challan.studentId),
    Class.findById(challan.classId),
  ]);

  const pdfBuffer = await generate3PartChallanPdf(challan, school, campus, student, classObj);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="challan-${challan.challanNo}.pdf"`);
  return res.send(pdfBuffer);
});

/**
 * Dispatches automated WhatsApp payment reminders to defaulters.
 */
const sendFeeReminders = asyncHandler(async (req, res) => {
  const { classId, month } = req.body;
  const filter = {
    ...req.tenantFilter,
    status: { $in: ["unpaid", "partial"] },
  };

  if (classId && classId !== "all") filter.classId = classId;
  if (month) filter.month = month;

  const challans = await FeeChallan.find(filter)
    .populate("studentId", "name grNumber phone parentId")
    .populate("classId", "name grade section")
    .populate("schoolId", "name");

  if (challans.length === 0) {
    return success(res, { dispatched: 0, sent: 0, skipped: 0 }, "No pending fee challans found");
  }

  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const c of challans) {
    let parentPhone = c.studentId?.phone;
    if (c.studentId?.parentId) {
      const parentUser = await User.findById(c.studentId.parentId);
      if (parentUser?.phone) parentPhone = parentUser.phone;
    }

    if (!parentPhone) {
      skippedCount += 1;
      continue;
    }

    const remainingDue = (c.payableWithinDueDate || 0) - (c.paidAmount || 0);

    const result = await whatsapp.sendFeeReminder(parentPhone, {
      schoolName: c.schoolId?.name || "School Administration",
      studentName: c.studentId?.name || "Student",
      grNumber: c.studentId?.grNumber || "N/A",
      className: c.classId ? `${c.classId.name} (${c.classId.grade}-${c.classId.section || "A"})` : "Class",
      month: c.month,
      currentFee: c.currentFeeAmount,
      arrears: c.arrears,
      totalDue: remainingDue > 0 ? remainingDue : c.payableWithinDueDate,
      dueDate: c.dueDate,
      lateFee: c.lateFee || 200,
    });

    if (result.sent) sentCount += 1;
    else if (result.reason === "not_configured") skippedCount += 1;
    else failedCount += 1;
  }

  return success(
    res,
    {
      totalDefaulters: challans.length,
      dispatched: sentCount + skippedCount + failedCount,
      sent: sentCount,
      skipped: skippedCount,
      failed: failedCount,
    },
    `Dispatched WhatsApp fee reminders: ${sentCount} sent, ${skippedCount} queued/skipped`
  );
});

/**
 * Dispatches a WhatsApp fee reminder for a single fee challan.
 */
const sendSingleFeeReminder = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findOne({ _id: req.params.id, ...req.tenantFilter })
    .populate("studentId", "name grNumber phone parentId")
    .populate("classId", "name grade section")
    .populate("schoolId", "name");

  if (!challan) throw new ApiError(404, "Challan not found");

  let parentPhone = challan.studentId?.phone;
  if (challan.studentId?.parentId) {
    const parentUser = await User.findById(challan.studentId.parentId);
    if (parentUser?.phone) parentPhone = parentUser.phone;
  }

  if (!parentPhone) {
    throw new ApiError(400, "No phone number linked for student or parent");
  }

  const remainingDue = (challan.payableWithinDueDate || 0) - (challan.paidAmount || 0);

  const result = await whatsapp.sendFeeReminder(parentPhone, {
    schoolName: challan.schoolId?.name || "School Administration",
    studentName: challan.studentId?.name || "Student",
    grNumber: challan.studentId?.grNumber || "N/A",
    className: challan.classId ? `${challan.classId.name} (${challan.classId.grade}-${challan.classId.section || "A"})` : "Class",
    month: challan.month,
    currentFee: challan.currentFeeAmount,
    arrears: challan.arrears,
    totalDue: remainingDue > 0 ? remainingDue : challan.payableWithinDueDate,
    dueDate: challan.dueDate,
    lateFee: challan.lateFee || 200,
  });

  return success(
    res,
    result,
    result.sent
      ? `WhatsApp fee reminder sent to ${parentPhone}`
      : `WhatsApp reminder processed (${result.reason})`
  );
});

module.exports = {
  generateBulkChallans,
  getChallans,
  getChallanById,
  payChallan,
  submitOnlinePayment,
  approvePaymentProof,
  rejectPaymentProof,
  getFeeAnalytics,
  getDefaulters,
  downloadChallanPdf,
  sendFeeReminders,
  sendSingleFeeReminder,
};

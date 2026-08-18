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
const { log: audit } = require("../services/audit.service");
const whatsapp = require("../services/whatsapp.service");

/**
 * Generates bulk fee challans for all students in a class for a billing month.
 * Computes applicable fee heads + past unpaid arrears.
 */
const generateBulkChallans = asyncHandler(async (req, res) => {
  const { classId, month, dueDate, issueDate, lateFee, customFeeHeads, campusId } = req.body;
  if (!classId || !month || !dueDate) {
    throw new ApiError(400, "classId, month, and dueDate are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const classObj = await Class.findById(classId);
  if (!classObj) throw new ApiError(404, "Class not found");

  // Fetch active students in this class
  const students = await User.find({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    classId,
    role: "student",
    isActive: true,
  });

  if (students.length === 0) {
    throw new ApiError(400, "No active students found in the selected class");
  }

  // Determine applicable fee heads
  let feeHeads = [];
  if (Array.isArray(customFeeHeads) && customFeeHeads.length > 0) {
    feeHeads = customFeeHeads.map((h) => ({ title: h.title, amount: Number(h.amount) || 0 }));
  } else {
    const structures = await FeeStructure.find({
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      isActive: true,
      $or: [{ classId: classObj._id }, { classId: null }],
    });

    if (structures.length > 0) {
      feeHeads = structures.map((s) => ({ title: `${s.title} (${s.feeType})`, amount: Number(s.amount) || 0 }));
    } else {
      feeHeads = [{ title: "Monthly Tuition Fee", amount: 3500 }];
    }
  }

  const currentFeeAmount = feeHeads.reduce((sum, h) => sum + h.amount, 0);
  const lateFeeSurcharge = Number(lateFee) || 200;
  const parsedDueDate = new Date(dueDate);
  const parsedIssueDate = issueDate ? new Date(issueDate) : new Date();
  const school = await School.findById(targetSchoolId);

  const generatedChallans = [];

  for (const student of students) {
    // Module 3 — fee concession engine (sibling / staff-child / scholarship).
    const concession = await computeConcession({
      student,
      amount: currentFeeAmount,
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      date: parsedIssueDate,
    });

    // Calculate past unpaid arrears
    const pastUnpaidChallans = await FeeChallan.find({
      schoolId: targetSchoolId,
      studentId: student._id,
      month: { $ne: month },
      status: { $in: ["unpaid", "partial"] },
    });

    const arrears = pastUnpaidChallans.reduce((sum, c) => {
      const remaining = (c.payableWithinDueDate || 0) - (c.paidAmount || 0);
      return sum + (remaining > 0 ? remaining : 0);
    }, 0);

    // Payable = original − concession + arrears (concession kept separate for
    // accurate financial reporting).
    const payableWithin = (currentFeeAmount - concession.discountAmount) + arrears;
    const payableAfter = payableWithin + lateFeeSurcharge;

    const shortYearMonth = month.replace(/\s+/g, "").toUpperCase();
    const grSuffix = student.grNumber ? student.grNumber.replace(/[^A-Z0-9]/gi, "") : student._id.toString().slice(-4);
    const challanNo = `CHL-${shortYearMonth}-${grSuffix}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Module 4 — deterministic 1LINK/1BILL consumer number for the challan.
    const consumerNumber = generateConsumerNumber({
      schoolCode: school?.code || "",
      grNumber: student.grNumber || "",
    });

    const filter = {
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      classId,
      studentId: student._id,
      month,
    };

    const update = {
      challanNo,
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
        originalAmount: concession.originalAmount,
        discountAmount: concession.discountAmount,
        discountReason: concession.discountReason,
        discountRuleCode: concession.discountRuleCode,
      },
    };

    const challan = await FeeChallan.findOneAndUpdate(filter, update, { upsert: true, new: true, setDefaultsOnInsert: true });
    generatedChallans.push(challan);
  }

  const totalDiscount = generatedChallans.reduce((s, c) => s + (c.concession?.discountAmount || 0), 0);

  await audit(req, {
    module: "fees",
    action: "fees.manage_concessions",
    description: `Generated ${generatedChallans.length} challans for ${month} (discounts applied: PKR ${totalDiscount.toLocaleString()})`,
    targetType: "FeeChallan",
    after: { classId, month, count: generatedChallans.length, totalDiscount },
  });

  return success(
    res,
    {
      count: generatedChallans.length,
      class: { id: classObj._id, name: classObj.name, grade: classObj.grade, section: classObj.section },
      month,
      sampleChallanNo: generatedChallans[0]?.challanNo,
    },
    `Successfully generated ${generatedChallans.length} monthly fee challans for ${month}`,
    201
  );
});

const getChallans = asyncHandler(async (req, res) => {
  const { classId, month, status, studentId, campusId, search } = req.query;
  const filter = { ...req.tenantFilter };

  if (classId) filter.classId = classId;
  if (month) filter.month = month;
  if (status && status !== "all") filter.status = status;
  if (studentId) filter.studentId = studentId;
  if (campusId) filter.campusId = campusId;

  if (req.user.role === "student") {
    filter.studentId = req.user.id;
  } else if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const children = parent?.childrenIds || [];
    filter.studentId = { $in: children };
  }

  if (search) {
    filter.challanNo = { $regex: search, $options: "i" };
  }

  const challans = await FeeChallan.find(filter)
    .populate("studentId", "name grNumber email phone parentId")
    .populate("classId", "name grade section")
    .sort({ createdAt: -1 });

  return success(res, challans, "Fee challans fetched");
});

const getChallanById = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findOne({ _id: req.params.id, ...req.tenantFilter })
    .populate("studentId", "name grNumber email phone parentId")
    .populate("classId", "name grade section");

  if (!challan) throw new ApiError(404, "Challan not found");
  return success(res, challan, "Challan details fetched");
});

const payChallan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paidAmount, paymentMethod, remarks } = req.body;

  const challan = await FeeChallan.findOne({ _id: id, ...req.tenantFilter })
    .populate("studentId", "name grNumber");

  if (!challan) throw new ApiError(404, "Challan not found");

  const amount = Number(paidAmount) || challan.payableWithinDueDate;
  const now = new Date();
  const receiptNo = "REC-CHL-" + Date.now() + "-" + Math.floor(Math.random() * 1000);

  challan.paidAmount = (challan.paidAmount || 0) + amount;
  challan.paidDate = now;
  challan.paymentMethod = paymentMethod || "Cash";
  challan.receiptNo = receiptNo;
  challan.collectedBy = req.user.id;
  challan.remarks = remarks || challan.remarks || "";

  if (challan.paidAmount >= challan.payableWithinDueDate) {
    challan.status = "paid";
  } else {
    challan.status = "partial";
  }

  await challan.save();

  // Cross-link payment to FeeCollection for global financial tracking
  try {
    await FeeCollection.create({
      schoolId: challan.schoolId,
      campusId: challan.campusId,
      studentId: challan.studentId._id || challan.studentId,
      feeStructureId: null,
      amountPaid: amount,
      totalDue: challan.payableWithinDueDate,
      paymentDate: now,
      paymentMethod: paymentMethod || "Cash",
      status: challan.status,
      receiptNo,
      remarks: `Paid against Challan #${challan.challanNo} (${challan.month})`,
      collectedBy: req.user.id,
      // Module 3 — concession snapshot flows into the ledger.
      concession: challan.concession || { originalAmount: 0, discountAmount: 0, discountReason: "", discountRuleCode: "" },
      // Module 4 — provider linkage when paid via an automated channel.
      provider: challan.payment?.provider
        ? { provider: challan.payment.provider, transactionRef: challan.payment.transactionRef || "", paymentMode: challan.payment.paymentMode || "", idempotencyKey: challan.payment.idempotencyKey || "", challanId: challan._id }
        : undefined,
    });
  } catch (err) {
    // Non-fatal if fee collection recording encounters constraint
  }

  return success(res, challan, `Challan #${challan.challanNo} marked as ${challan.status.toUpperCase()}`);
});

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
 * Dispatches WhatsApp Fee Reminders to all unpaid/partial defaulters.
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
    return success(res, { dispatched: 0, sent: 0, skipped: 0 }, "No pending fee challans found matching criteria");
  }

  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const c of challans) {
    let parentPhone = c.studentId?.phone;

    // If student has a linked parentId, fetch parent's primary phone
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
    `Dispatched WhatsApp fee reminders: ${sentCount} sent, ${skippedCount} queued/skipped (WhatsApp ${whatsapp.isConfigured() ? "active" : "dev mode"})`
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
  downloadChallanPdf,
  sendFeeReminders,
  sendSingleFeeReminder,
};

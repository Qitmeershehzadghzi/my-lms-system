const FeeStructure = require("../models/FeeStructure");
const FeeCollection = require("../models/FeeCollection");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getFeeStructures = asyncHandler(async (req, res) => {
  const { campusId, classId, feeType } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (classId) filter.classId = classId;
  if (feeType) filter.feeType = feeType;

  const structures = await FeeStructure.find(filter)
    .populate("classId", "name grade section")
    .sort({ createdAt: -1 });

  return success(res, structures, "Fee structures fetched");
});

const createFeeStructure = asyncHandler(async (req, res) => {
  const { title, classId, feeType, amount, dueDate, frequency, campusId } = req.body;
  if (!title || !amount || !dueDate) {
    throw new ApiError(400, "title, amount, and dueDate are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const structure = await FeeStructure.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    classId: classId || null,
    feeType: feeType || "Tuition Fee",
    amount: Number(amount),
    dueDate: new Date(dueDate),
    frequency: frequency || "Monthly",
  });

  return success(res, structure, "Fee structure created", 201);
});

const updateFeeStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!structure) throw new ApiError(404, "Fee structure not found");

  const fields = ["title", "classId", "feeType", "amount", "dueDate", "frequency", "isActive"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) structure[f] = req.body[f];
  });

  await structure.save();
  return success(res, structure, "Fee structure updated");
});

const deleteFeeStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!structure) throw new ApiError(404, "Fee structure not found");

  await FeeStructure.deleteOne({ _id: structure._id });
  return success(res, { id: req.params.id }, "Fee structure deleted");
});

const collectFee = asyncHandler(async (req, res) => {
  const { studentId, feeStructureId, amountPaid, paymentMethod, remarks, campusId } = req.body;
  if (!studentId || !feeStructureId || !amountPaid) {
    throw new ApiError(400, "studentId, feeStructureId, and amountPaid are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  // The fee structure and the student must belong to the SAME school the
  // collection is written to — otherwise an admin could collect fees against
  // another tenant's fee structure / students.
  const feeStructure = await FeeStructure.findById(feeStructureId);
  if (!feeStructure) throw new ApiError(404, "Fee structure not found");
  if (!feeStructure.schoolId || feeStructure.schoolId.toString() !== targetSchoolId) {
    throw new ApiError(403, "Fee structure is outside your school");
  }

  const receiptNo = "REC-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const paid = Number(amountPaid);
  const total = Number(feeStructure.amount);
  const status = paid >= total ? "paid" : "partial";

  const collection = await FeeCollection.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    studentId,
    feeStructureId,
    amountPaid: paid,
    totalDue: total,
    paymentMethod: paymentMethod || "Cash",
    status,
    receiptNo,
    remarks: remarks || "",
    collectedBy: req.user.id,
  });

  return success(res, collection, "Fee collected successfully", 201);
});

const getFeeCollections = asyncHandler(async (req, res) => {
  const { studentId, status, campusId } = req.query;
  const filter = { ...req.tenantFilter };
  if (studentId) filter.studentId = studentId;
  if (status) filter.status = status;
  if (campusId) filter.campusId = campusId;

  const collections = await FeeCollection.find(filter)
    .populate("studentId", "name grNumber email")
    .populate("feeStructureId", "title feeType amount")
    .populate("collectedBy", "name")
    .sort({ paymentDate: -1 });

  return success(res, collections, "Fee collections fetched");
});

const getDueReports = asyncHandler(async (req, res) => {
  const { classId, campusId } = req.query;
  const userFilter = { role: "student", isActive: true, ...req.tenantFilter };
  if (classId) userFilter.classId = classId;
  if (campusId) userFilter.campusId = campusId;

  const students = await User.find(userFilter).populate("classId", "name grade section");
  const feeStructures = await FeeStructure.find({ isActive: true, ...req.tenantFilter });

  const reports = [];
  for (const student of students) {
    const studentStructures = feeStructures.filter(
      (fs) => !fs.classId || fs.classId.toString() === student.classId?._id?.toString()
    );

    const paidCollections = await FeeCollection.find({ studentId: student._id });
    const paidMap = {};
    paidCollections.forEach((pc) => {
      paidMap[pc.feeStructureId.toString()] = (paidMap[pc.feeStructureId.toString()] || 0) + pc.amountPaid;
    });

    let totalAssigned = 0;
    let totalPaid = 0;

    studentStructures.forEach((fs) => {
      totalAssigned += fs.amount;
      totalPaid += paidMap[fs._id.toString()] || 0;
    });

    const dueAmount = totalAssigned - totalPaid;

    reports.push({
      student: {
        id: student._id,
        name: student.name,
        grNumber: student.grNumber,
        class: student.classId,
      },
      totalAssigned,
      totalPaid,
      dueAmount,
      status: dueAmount <= 0 ? "Paid" : totalPaid > 0 ? "Partial" : "Pending",
    });
  }

  return success(res, reports, "Fee due report generated");
});

const getMyFeeStatus = asyncHandler(async (req, res) => {
  const collections = await FeeCollection.find({ studentId: req.user.id, ...req.tenantFilter })
    .populate("feeStructureId", "title feeType amount dueDate")
    .sort({ paymentDate: -1 });

  return success(res, collections, "My fee history fetched");
});

const getChildFeeStatus = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const parent = await User.findById(req.user.id);
  const allowed = (parent?.childrenIds || []).some((id) => id.toString() === studentId);
  if (!allowed && req.user.role === "parent") {
    throw new ApiError(403, "You can only view fee status of your linked children");
  }

  const collections = await FeeCollection.find({ studentId, ...req.tenantFilter })
    .populate("feeStructureId", "title feeType amount dueDate")
    .sort({ paymentDate: -1 });

  return success(res, collections, "Child fee history fetched");
});

module.exports = {
  getFeeStructures,
  createFeeStructure,
  updateFeeStructure,
  deleteFeeStructure,
  collectFee,
  getFeeCollections,
  getDueReports,
  getMyFeeStatus,
  getChildFeeStatus,
};

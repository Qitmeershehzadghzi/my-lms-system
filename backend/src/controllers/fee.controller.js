const dayjs = require("dayjs");
const { FeeStructure, FeeRecord } = require("../models/Fee.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

const nextReference = async (schoolId) => {
  const count = await FeeRecord.aggregate([
    { $match: { schoolId } },
    { $project: { paymentCount: { $size: "$payments" } } },
    { $group: { _id: null, total: { $sum: "$paymentCount" } } },
  ]);
  const n = (count[0]?.total || 0) + 1;
  return `CHL-${String(n).padStart(4, "0")}`;
};

// --- FRONTEND CONTRACT ---

// feeApi.forStudent(studentId)
const forStudent = asyncHandler(async (req, res) => {
  const records = await FeeRecord.find({ studentId: req.params.studentId, schoolId: req.user.schoolId }).sort({ createdAt: -1 });
  return success(res, records, "Fee records fetched");
});

// feeApi.payFee(feeId, amount, method)
const payFee = asyncHandler(async (req, res) => {
  const { amount, method } = req.body;
  const record = await FeeRecord.findOne({ _id: req.params.feeId, schoolId: req.user.schoolId });
  if (!record) throw new ApiError(404, "Fee record not found");

  const reference = await nextReference(req.user.schoolId);
  record.payments.push({ date: dayjs().format("YYYY-MM-DD"), amount, method, reference });
  record.paid += amount;
  record.status = record.paid >= record.totalAmount ? "paid" : record.paid > 0 ? "partial" : "due";
  await record.save();

  return success(res, record, "Payment recorded");
});

// --- ADMIN-PANEL CONTRACT ---

// feeApi.getStructure()
const getStructure = asyncHandler(async (req, res) => {
  const structures = await FeeStructure.find({ schoolId: req.user.schoolId });
  return success(res, structures, "Fee structure fetched");
});

// feeApi.updateStructure(id, amount)
const updateStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { amount: req.body.amount },
    { new: true, upsert: false }
  );
  if (!structure) throw new ApiError(404, "Fee structure not found");
  return success(res, structure, "Fee structure updated");
});

const createStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.create({ ...req.body, schoolId: req.user.schoolId });
  return success(res, structure, "Fee structure created", 201);
});

// feeApi.getRecords(filters)
const getRecords = asyncHandler(async (req, res) => {
  const { classId, status, term } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (status) filter.status = status;
  if (term) filter.term = term;
  let records = await FeeRecord.find(filter).populate("studentId", "name classId rollNo");
  if (classId) records = records.filter((r) => String(r.studentId?.classId) === classId);
  return success(res, records, "Fee records fetched");
});

// feeApi.getDueList(filters)
const getDueList = asyncHandler(async (req, res) => {
  const { classId } = req.query;
  const filter = { schoolId: req.user.schoolId, status: { $in: ["due", "partial"] } };
  let records = await FeeRecord.find(filter).populate("studentId", "name classId rollNo");
  if (classId) records = records.filter((r) => String(r.studentId?.classId) === classId);
  return success(res, records, "Due list fetched");
});

// feeApi.recordPayment(recordId, amount, method) -> generates CHL-XXXX reference
const recordPayment = asyncHandler(async (req, res) => {
  const { amount, method } = req.body;
  const record = await FeeRecord.findOne({ _id: req.params.recordId, schoolId: req.user.schoolId });
  if (!record) throw new ApiError(404, "Fee record not found");

  const reference = await nextReference(req.user.schoolId);
  record.payments.push({ date: dayjs().format("YYYY-MM-DD"), amount, method, reference });
  record.paid += amount;
  record.status = record.paid >= record.totalAmount ? "paid" : record.paid > 0 ? "partial" : "due";
  await record.save();

  return success(res, { record, reference }, "Payment recorded");
});

// feeApi.getCollectionTrend(days)
const getCollectionTrend = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const records = await FeeRecord.find({ schoolId: req.user.schoolId });
  const trend = {};
  for (let i = days - 1; i >= 0; i--) {
    trend[dayjs().subtract(i, "day").format("YYYY-MM-DD")] = 0;
  }
  records.forEach((r) => {
    r.payments.forEach((p) => {
      if (trend[p.date] !== undefined) trend[p.date] += p.amount;
    });
  });
  const result = Object.entries(trend).map(([date, amount]) => ({ date, amount }));
  return success(res, result, "Collection trend fetched");
});

module.exports = {
  forStudent,
  payFee,
  getStructure,
  updateStructure,
  createStructure,
  getRecords,
  getDueList,
  recordPayment,
  getCollectionTrend,
};

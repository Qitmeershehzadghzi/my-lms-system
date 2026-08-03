const dayjs = require("dayjs");
const { FeeStructure, FeeRecord } = require("../models/Fee.model");
const Class = require("../models/Class.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// Adds the admin-panel fields to a fee structure row: className
const decorateStructures = async (structures) => {
  const classIds = structures.map((s) => s.classId).filter(Boolean);
  const classes = classIds.length ? await Class.find({ _id: { $in: classIds } }).select("name") : [];
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  return structures.map((s) => ({
    ...(s.toJSON ? s.toJSON() : s),
    className: classById.get(String(s.classId)) ?? "—",
  }));
};

// Adds the admin-panel fields to a fee record row: studentName, rollNo, className, balance
const decorateRecords = async (records) => {
  const studentIds = records.map((r) => r.studentId).filter(Boolean);
  const students = studentIds.length
    ? await User.find({ _id: { $in: studentIds } }).select("name rollNo classId")
    : [];
  const classIds = students.map((s) => s.classId).filter(Boolean);
  const classes = classIds.length ? await Class.find({ _id: { $in: classIds } }).select("name") : [];
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  const studentById = new Map(students.map((s) => [s._id.toString(), s]));

  return records.map((r) => {
    const obj = r.toJSON ? r.toJSON() : r;
    const student = studentById.get(String(r.studentId));
    const balance = Math.max(0, obj.totalAmount - obj.paid);
    return {
      ...obj,
      studentName: student?.name ?? "Unknown",
      rollNo: student?.rollNo ?? "—",
      className: classById.get(String(student?.classId)) ?? "—",
      balance,
      payments: (obj.payments || []).map((p, i) => ({
        ...p,
        id: String(p._id ?? `pay-${i + 1}`),
      })),
    };
  });
};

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
  return success(res, await decorateStructures(structures), "Fee structure fetched");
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

// feeApi.getRecords(filters) — classId/status/term, decorated for the admin table
const getRecords = asyncHandler(async (req, res) => {
  const { classId, status, term, search } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (status && status !== "all") filter.status = status;
  if (term && term !== "all") filter.term = term;
  let records = await FeeRecord.find(filter).sort({ createdAt: -1 });
  if (classId && classId !== "all") {
    const students = await User.find({ schoolId: req.user.schoolId, classId }).select("_id");
    const ids = students.map((s) => s._id);
    records = records.filter((r) => ids.some((id) => String(id) === String(r.studentId)));
  }
  const decorated = await decorateRecords(records);
  if (search) {
    const q = search.toLowerCase();
    return success(res, decorated.filter((r) => r.studentName.toLowerCase().includes(q) || r.rollNo.toLowerCase().includes(q)), "Fee records fetched");
  }
  return success(res, decorated, "Fee records fetched");
});

// feeApi.getDueList(filters) — classId/term, decorated for the admin due report
const getDueList = asyncHandler(async (req, res) => {
  const { classId, term } = req.query;
  const filter = { schoolId: req.user.schoolId, status: { $in: ["due", "partial"] } };
  if (term && term !== "all") filter.term = term;
  let records = await FeeRecord.find(filter).sort({ createdAt: -1 });
  if (classId && classId !== "all") {
    const students = await User.find({ schoolId: req.user.schoolId, classId }).select("_id");
    const ids = students.map((s) => s._id);
    records = records.filter((r) => ids.some((id) => String(id) === String(r.studentId)));
  }
  return success(res, await decorateRecords(records), "Due list fetched");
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

// feeApi.getCollectionTrend(days) — admin Dashboard chart expects [{ day, amount }]
const getCollectionTrend = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const records = await FeeRecord.find({ schoolId: req.user.schoolId });
  const trend = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = dayjs().subtract(i, "day");
    trend[d.format("YYYY-MM-DD")] = { day: d.format("ddd"), amount: 0 };
  }
  records.forEach((r) => {
    r.payments.forEach((p) => {
      if (trend[p.date]) trend[p.date].amount += p.amount;
    });
  });
  const result = Object.values(trend);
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

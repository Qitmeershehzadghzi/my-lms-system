const dayjs = require("dayjs");
const User = require("../models/User.model");
const Attendance = require("../models/Attendance.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

const today = () => dayjs().format("YYYY-MM-DD");

// --- FRONTEND CONTRACT ---

// attendanceApi.forUser(userId)
const forUser = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ personId: req.params.userId, schoolId: req.user.schoolId }).sort({ date: -1 });
  return success(res, records, "Attendance fetched");
});

// attendanceApi.forClassOnDate(classId, date)
const forClassOnDate = asyncHandler(async (req, res) => {
  const { classId, date } = req.query;
  const records = await Attendance.find({ schoolId: req.user.schoolId, classId, date });
  return success(res, records, "Attendance fetched");
});

// attendanceApi.markBatch(entries) — manual teacher marking, expects [{ userId, classId, date, status }]
const markBatch = asyncHandler(async (req, res) => {
  const entries = req.body.entries || req.body; // accept array directly or { entries: [...] }
  let count = 0;
  for (const entry of entries) {
    await Attendance.findOneAndUpdate(
      { personId: entry.userId, date: entry.date || today() },
      {
        personId: entry.userId,
        personType: "student",
        classId: entry.classId,
        schoolId: req.user.schoolId,
        date: entry.date || today(),
        status: entry.status,
        scannedBy: req.user.id,
        method: "manual",
      },
      { upsert: true, new: true }
    );
    count += 1;
  }
  return success(res, { count }, "Attendance marked");
});

// --- ADMIN-PANEL CONTRACT ---

// attendanceApi.markAttendance(personId, personType) — QR scanner
const markAttendance = asyncHandler(async (req, res) => {
  const { personId, personType, qrCode } = req.body;

  let resolvedId = personId;
  let resolvedType = personType;

  if (qrCode) {
    const person = await User.findOne({ qrCode, schoolId: req.user.schoolId });
    if (!person) throw new ApiError(404, "No user found for this QR code");
    resolvedId = person._id;
    resolvedType = person.role === "teacher" ? "teacher" : person.role === "staff" ? "staff" : "student";
  }

  const existing = await Attendance.findOne({ personId: resolvedId, date: today() });
  if (existing) throw new ApiError(409, "Already marked present today");

  const record = await Attendance.create({
    schoolId: req.user.schoolId,
    personId: resolvedId,
    personType: resolvedType,
    date: today(),
    time: dayjs().format("HH:mm"),
    status: "present",
    scannedBy: req.user.id,
    method: "qr",
  });

  return success(res, record, "Marked present", 201);
});

// attendanceApi.getRecords(filters) — class/status/personType/date
const getRecords = asyncHandler(async (req, res) => {
  const { classId, status, personType, date, startDate, endDate } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (classId) filter.classId = classId;
  if (status) filter.status = status;
  if (personType) filter.personType = personType;
  if (date) filter.date = date;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lte = endDate;
  }
  const records = await Attendance.find(filter).sort({ date: -1 });
  return success(res, records, "Attendance records fetched");
});

// attendanceApi.getDashboardStats()
const getDashboardStats = asyncHandler(async (req, res) => {
  const total = await User.countDocuments({ schoolId: req.user.schoolId, role: "student" });
  const presentToday = await Attendance.countDocuments({ schoolId: req.user.schoolId, date: today(), status: "present" });
  const percentage = total > 0 ? Math.round((presentToday / total) * 100) : 0;
  return success(res, { total, presentToday, percentage }, "Dashboard stats fetched");
});

// attendanceApi.getWeeklyTrend(days)
const getWeeklyTrend = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = dayjs().subtract(i, "day").format("YYYY-MM-DD");
    const present = await Attendance.countDocuments({ schoolId: req.user.schoolId, date, status: "present" });
    trend.push({ date, present });
  }
  return success(res, trend, "Weekly trend fetched");
});

// attendanceApi.getClassComparison()
const getClassComparison = asyncHandler(async (req, res) => {
  const results = await Attendance.aggregate([
    { $match: { date: today() } },
    { $group: { _id: "$classId", present: { $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] } }, total: { $sum: 1 } } },
  ]);
  return success(res, results, "Class comparison fetched");
});

// attendanceApi.getStatusBreakdown()
const getStatusBreakdown = asyncHandler(async (req, res) => {
  const results = await Attendance.aggregate([
    { $match: { schoolId: req.user.schoolId, date: today() } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  return success(res, results, "Status breakdown fetched");
});

// attendanceApi.getRecentActivity()
const getRecentActivity = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ schoolId: req.user.schoolId })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("personId", "name");

  const activity = records.map((r) => ({
    id: r._id,
    kind: "attendance",
    message: `${r.personId?.name || "Someone"} marked ${r.status}`,
    at: r.createdAt,
  }));

  return success(res, activity, "Recent activity fetched");
});

module.exports = {
  forUser,
  forClassOnDate,
  markBatch,
  markAttendance,
  getRecords,
  getDashboardStats,
  getWeeklyTrend,
  getClassComparison,
  getStatusBreakdown,
  getRecentActivity,
};

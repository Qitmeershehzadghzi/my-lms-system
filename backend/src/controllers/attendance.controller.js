const dayjs = require("dayjs");
const mongoose = require("mongoose");
const User = require("../models/User.model");
const Class = require("../models/Class.model");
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

// attendanceApi.markAttendance(personId, personType) — QR scanner / manual toggle
// The admin-panel ScanAttendance & StaffAttendance pages expect a graceful
// `{ duplicate, record, personName, className }` payload instead of a 409 error.
const markAttendance = asyncHandler(async (req, res) => {
  const { personId, personType, qrCode } = req.body;

  let resolvedId = personId;
  let resolvedType = personType;
  const typeFromRole = (role) =>
    role === "teacher" ? "teacher" : role === "staff" ? "staff" : "student";

  // A scan can arrive as a real QR hex string (qrCode) OR as a person id. The admin
  // panel passes whatever the scanner read into `personId`, so fall back to a
  // qrCode lookup when the value isn't a valid ObjectId.
  const lookupPerson = async (query) => {
    const person = await User.findOne(query);
    if (!person) throw new ApiError(404, "No user found for this QR code");
    return person;
  };

  let person;
  if (qrCode && !personId) {
    person = await lookupPerson({ qrCode, schoolId: req.user.schoolId });
    resolvedId = person._id;
    resolvedType = typeFromRole(person.role);
  } else if (personId && !mongoose.isValidObjectId(personId)) {
    person = await lookupPerson({ qrCode: personId, schoolId: req.user.schoolId });
    resolvedId = person._id;
    resolvedType = personType || typeFromRole(person.role);
  }

  person = await User.findOne({ _id: resolvedId, schoolId: req.user.schoolId }).populate(
    "classId",
    "name"
  );
  if (!person) throw new ApiError(404, "Unknown person or QR code");

  let className = "All staff";
  if (resolvedType === "student") className = person.classId?.name ?? "";
  if (resolvedType === "teacher") {
    const firstClass = await Class.findById(person.classIds?.[0]).select("name");
    className = firstClass?.name ?? "";
  }

  const existing = await Attendance.findOne({ personId: resolvedId, date: today() });
  if (existing) {
    return success(
      res,
      {
        duplicate: true,
        record: existing,
        personName: person.name,
        className,
      },
      `${person.name} is already marked today`
    );
  }

  const now = dayjs();
  const record = await Attendance.create({
    schoolId: req.user.schoolId,
    personId: resolvedId,
    personType: resolvedType,
    classId: resolvedType === "student" ? person.classId?._id ?? null : null,
    date: today(),
    time: now.format("HH:mm"),
    status: now.hour() >= 9 ? "late" : "present",
    scannedBy: req.user.id,
    method: "qr",
  });

  return success(
    res,
    { duplicate: false, record, personName: person.name, className },
    `${person.name} marked ${record.status}`,
    201
  );
});

// attendanceApi.getRecords(filters) — class/status/personType/personId/from/to
// Returns rows decorated with personName + className (admin-panel table shape).
const getRecords = asyncHandler(async (req, res) => {
  const { classId, status, personType, personId, date, startDate, endDate, from, to } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (classId && classId !== "all") filter.classId = classId;
  if (status && status !== "all") filter.status = status;
  if (personType && personType !== "all") filter.personType = personType;
  if (personId && personId !== "all") filter.personId = personId;
  if (date) filter.date = date;
  if (startDate || endDate || from || to) {
    filter.date = {};
    if (startDate || from) filter.date.$gte = startDate || from;
    if (endDate || to) filter.date.$lte = endDate || to;
  }
  const records = await Attendance.find(filter).sort({ date: -1, time: -1 }).limit(400);
  return success(res, await decorateRecords(records, req.user.schoolId), "Attendance records fetched");
});

// Adds personName + className to raw attendance rows (admin-panel AttendanceReports).
const decorateRecords = async (records, schoolId) => {
  const personIds = records.map((r) => r.personId).filter(Boolean);
  const classIds = records.map((r) => r.classId).filter(Boolean);
  const [users, classes] = await Promise.all([
    personIds.length ? User.find({ _id: { $in: personIds } }).select("name") : [],
    classIds.length ? Class.find({ _id: { $in: classIds } }).select("name") : [],
  ]);
  const nameById = new Map(users.map((u) => [u._id.toString(), u.name]));
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  return records.map((r) => {
    const obj = r.toJSON ? r.toJSON() : r;
    return {
      ...obj,
      personName: nameById.get(String(r.personId)) ?? "Unknown",
      className: r.personType === "staff" ? "All staff" : classById.get(String(r.classId)) ?? "",
    };
  });
};

// attendanceApi.getDashboardStats() — admin-panel stat cards shape
const getDashboardStats = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  const [totalStudents, totalTeachers, totalStaff, totalClasses] = await Promise.all([
    User.countDocuments({ schoolId, role: "student" }),
    User.countDocuments({ schoolId, role: "teacher" }),
    User.countDocuments({ schoolId, role: "staff" }),
    Class.countDocuments({ schoolId }),
  ]);
  const todays = await Attendance.find({ schoolId, date: today(), personType: "student" });
  const todayScans = todays.length;
  const present = todays.filter((a) => a.status !== "absent").length;
  const todayAttendancePct = todayScans > 0 ? Math.round((present / todayScans) * 100) : 0;
  return success(
    res,
    { totalStudents, totalTeachers, totalStaff, totalClasses, todayAttendancePct, todayScans, pendingApprovals: 0 },
    "Dashboard stats fetched"
  );
});

// attendanceApi.getWeeklyTrend(days) — admin panel expects [{ day, present, absent, pct }]
const getWeeklyTrend = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const schoolId = req.user.schoolId;
  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = dayjs().subtract(i, "day").format("YYYY-MM-DD");
    const recs = await Attendance.find({ schoolId, date, personType: "student" });
    const present = recs.filter((a) => a.status !== "absent").length;
    trend.push({
      day: dayjs(date).format("ddd"),
      date,
      present,
      absent: recs.length - present,
      pct: recs.length > 0 ? Math.round((present / recs.length) * 100) : 0,
    });
  }
  return success(res, trend, "Weekly trend fetched");
});

// attendanceApi.getClassComparison() — admin panel expects [{ name, pct }]
const getClassComparison = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  const classes = await Class.find({ schoolId }).select("name");
  const records = await Attendance.find({ schoolId, personType: "student" });
  const byClass = new Map(classes.map((c) => [c._id.toString(), { name: c.name, present: 0, total: 0 }]));
  records.forEach((r) => {
    const bucket = byClass.get(String(r.classId));
    if (!bucket) return;
    if (r.status !== "absent") bucket.present += 1;
    bucket.total += 1;
  });
  const comparison = [...byClass.values()].map(({ name, present, total }) => ({
    name,
    pct: total > 0 ? Math.round((present / total) * 100) : 0,
  }));
  return success(res, comparison, "Class comparison fetched");
});

// attendanceApi.getStatusBreakdown() — admin panel expects [{ name, value, pct }]
const getStatusBreakdown = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  const records = await Attendance.find({ schoolId });
  const total = records.length || 1;
  const count = (s) => records.filter((a) => a.status === s).length;
  const breakdown = [
    { name: "Present", value: count("present"), pct: Math.round((count("present") / total) * 100) },
    { name: "Late", value: count("late"), pct: Math.round((count("late") / total) * 100) },
    { name: "Absent", value: count("absent"), pct: Math.round((count("absent") / total) * 100) },
  ];
  return success(res, breakdown, "Status breakdown fetched");
});

// attendanceApi.getRecentActivity() — admin panel ActivityFeed icons keyed by `kind: "scan"`
const getRecentActivity = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ schoolId: req.user.schoolId })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("personId", "name");

  const activity = records.map((r) => ({
    id: String(r._id),
    kind: "scan",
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

const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const StaffAttendance = require("../models/StaffAttendance");
const User = require("../models/User.model");
const School = require("../models/School");
const Class = require("../models/Class");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { normalizeDate, getDayRange } = require("../utils/dateUtils");
const { resolveTenantTarget } = require("../services/tenant.service");
const whatsapp = require("../services/whatsapp.service");

/** True when a write failed because a record for the same day already exists
 *  (unique index on schoolId + campusId + userId + date). */
const isDuplicateKeyError = (err) => !!(err && (err.code === 11000 || err.codeName === "DuplicateKey"));

/** Helper to dispatch an absence alert in the background without blocking response */
const triggerAbsenceAlert = async (user, date) => {
  try {
    if (!user || user.role !== "student") return;
    let phone = user.phone;
    if (user.parentId) {
      const p = await User.findById(user.parentId);
      if (p?.phone) phone = p.phone;
    }
    if (!phone) return;

    const [school, classObj] = await Promise.all([
      user.schoolId ? School.findById(user.schoolId) : null,
      user.classId ? Class.findById(user.classId) : null,
    ]);

    await whatsapp.sendAbsenceAlert(phone, {
      schoolName: school?.name || "School Administration",
      studentName: user.name,
      grNumber: user.grNumber || "N/A",
      className: classObj ? `${classObj.name} (${classObj.grade}-${classObj.section || "A"})` : "Class",
      date: date || new Date(),
    });
  } catch (err) {
    // Non-fatal
  }
};

const scanAttendance = asyncHandler(async (req, res) => {
  const { qrCode, status: targetStatus } = req.body;
  if (!qrCode) throw new ApiError(400, "qrCode string or GR Number is required");

  const scanStatus = targetStatus && ["present", "absent", "late", "leave"].includes(targetStatus) ? targetStatus : "present";
  const trimmed = qrCode.trim();
  const query = [
    { qrCode: trimmed },
    { grNumber: trimmed },
    { email: trimmed.toLowerCase() },
  ];
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    query.push({ _id: trimmed });
  }

  const user = await User.findOne({
    $or: query,
    isActive: true,
  });

  if (!user) throw new ApiError(404, "Invalid QR Code, GR Number or user not found");

  const todayRange = getDayRange(new Date());
  const todayNormalized = normalizeDate(new Date());

  const existing = await Attendance.findOne({
    schoolId: user.schoolId,
    campusId: user.campusId,
    userId: user._id,
    date: todayRange,
  });

  const nowTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  if (existing) {
    const wasAlreadyStatus = existing.status === scanStatus;
    existing.status = scanStatus;
    existing.checkInTime = existing.checkInTime || nowTime;
    existing.qrCode = trimmed;
    existing.markedBy = req.user.id;
    await existing.save();
    return success(
      res,
      { attendance: existing, user, alreadyMarked: true },
      wasAlreadyStatus
        ? `Attendance already marked ${scanStatus.toUpperCase()} today for ${user.name} at ${existing.checkInTime}`
        : `Attendance updated to ${scanStatus.toUpperCase()} for ${user.name}`
    );
  }

  try {
    const record = await Attendance.create({
      schoolId: user.schoolId,
      campusId: user.campusId,
      userId: user._id,
      userRole: user.role,
      classId: user.classId || null,
      date: todayNormalized,
      status: scanStatus,
      markedBy: req.user.id,
      qrCode: trimmed,
      checkInTime: nowTime,
    });

    return success(res, { attendance: record, user, alreadyMarked: false }, `Attendance marked ${scanStatus.toUpperCase()} for ${user.name}`, 201);
  } catch (err) {
    if (!isDuplicateKeyError(err)) throw err;
    // Lost a race with a concurrent scan for the same student/day — the
    // record already exists now, so update it instead of creating a second one.
    const record = await Attendance.findOneAndUpdate(
      { schoolId: user.schoolId, campusId: user.campusId, userId: user._id, date: todayRange },
      { status: scanStatus, checkInTime: nowTime, qrCode: trimmed, markedBy: req.user.id },
      { new: true }
    );
    return success(res, { attendance: record, user, alreadyMarked: true }, `Attendance updated for ${user.name}`);
  }
});

const markBatchAttendance = asyncHandler(async (req, res) => {
  const { classId, date, records } = req.body;
  if (!records || !Array.isArray(records)) {
    throw new ApiError(400, "records array is required");
  }

  const attendanceDateRange = getDayRange(date);
  const attendanceDateNormalized = normalizeDate(date);

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, req.body.campusId);

  const results = [];
  for (const item of records) {
    const user = await User.findById(item.userId);
    if (!user) continue;

    const filter = {
      schoolId: user.schoolId || targetSchoolId,
      campusId: user.campusId || targetCampusId,
      userId: user._id,
      date: attendanceDateRange,
    };

    const updateData = {
      userRole: user.role,
      classId: classId || user.classId || null,
      status: item.status || "present",
      markedBy: req.user.id,
      remarks: item.remarks || "",
    };

    let record = await Attendance.findOne(filter);
    if (record) {
      Object.assign(record, updateData);
      await record.save();
    } else {
      try {
        record = await Attendance.create({
          schoolId: user.schoolId || targetSchoolId,
          campusId: user.campusId || targetCampusId,
          userId: user._id,
          date: attendanceDateNormalized,
          ...updateData,
        });
      } catch (err) {
        if (!isDuplicateKeyError(err)) throw err;
        record = await Attendance.findOneAndUpdate(filter, { $set: updateData }, { new: true });
      }
    }
    results.push(record);
  }

  return success(res, results, "Batch attendance saved successfully");
});

/**
 * GET /api/attendance/class/:classId?date=YYYY-MM-DD
 * Returns the attendance already saved for a class on a given day. The
 * teacher "Mark Attendance" screen uses this so previously saved statuses
 * survive a page refresh instead of resetting everyone to "present".
 */
const getClassAttendance = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const targetDateRange = getDayRange(req.query.date);

  const records = await Attendance.find({
    ...req.tenantFilter,
    classId,
    date: targetDateRange,
  }).populate("userId", "name grNumber role");

  // Mongo can't sort on a populated field — sort in memory by GR number.
  records.sort((a, b) =>
    String(a.userId?.grNumber || "").localeCompare(String(b.userId?.grNumber || ""), undefined, { numeric: true })
  );

  return success(res, records, "Class attendance fetched");
});

const getMyAttendance = asyncHandler(async (req, res) => {
  const filter = {
    ...req.tenantFilter,
    userId: req.user.id,
  };

  const records = await Attendance.find(filter).sort({ date: -1 });
  return success(res, records, "Attendance history fetched");
});

const getChildAttendance = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const parent = await User.findById(req.user.id);
  const allowed = (parent?.childrenIds || []).some((id) => id.toString() === studentId);
  if (!allowed && req.user.role === "parent") {
    throw new ApiError(403, "You can only view your linked children's attendance");
  }

  const records = await Attendance.find({ userId: studentId, ...req.tenantFilter }).sort({ date: -1 });
  return success(res, records, "Child attendance fetched");
});

const getAttendanceReports = asyncHandler(async (req, res) => {
  const { campusId, classId, date, role, status } = req.query;
  const filter = { ...req.tenantFilter };
  const viewerRole = req.user?.role;
  const isPrincipal = viewerRole === "principal";

  if (campusId) filter.campusId = campusId;
  if (classId) filter.classId = classId;

  // Role filter. Principals may only view attendance of students & teachers
  // they manage — never admins, super admins, or other principals. Admin and
  if (role && role !== "all") filter.userRole = role;
  if (status && status !== "all") filter.status = status;
  if (date && date.trim() !== "") {
    filter.date = getDayRange(date);
  }

  const studentRecords = await Attendance.find(filter)
    .populate("userId", "name email grNumber role")
    .populate("classId", "name grade section")
    .sort({ date: -1 })
    .lean();

  const formattedStudentRecords = studentRecords.map((r) => ({
    _id: r._id,
    id: r._id,
    date: r.date,
    userId: r.userId,
    userRole: r.userRole || r.userId?.role || "student",
    classId: r.classId,
    status: r.status,
    checkInTime: r.checkInTime || "N/A",
    remarks: r.remarks || "",
  }));

  const staffFilter = { ...req.tenantFilter };
  if (campusId) staffFilter.campusId = campusId;
  if (status && status !== "all") staffFilter.status = status;
  if (date && date.trim() !== "") staffFilter.date = getDayRange(date);

  const staffList = await StaffAttendance.find(staffFilter)
    .populate("staffId", "name email grNumber role")
    .sort({ date: -1 })
    .lean();

  const formattedStaff = staffList
    .filter((s) => {
      const uRole = s.staffId?.role || "staff";
      if (role && role !== "all" && uRole !== role) return false;
      return true;
    })
    .map((s) => ({
      _id: s._id,
      id: s._id,
      date: s.date,
      userId: s.staffId,
      userRole: s.staffId?.role || "staff",
      classId: null,
      status: s.status,
      checkInTime: s.checkIn || "N/A",
      remarks: s.remarks || "",
    }));

  const allRecords = [...formattedStudentRecords, ...formattedStaff];
  const seenKeys = new Set();
  const uniqueRecords = [];
  for (const r of allRecords) {
    const uid = r.userId?._id?.toString() || r.userId?.id?.toString() || r.userId?.toString();
    const dt = new Date(r.date).toISOString().split("T")[0];
    const key = `${uid}_${dt}`;
    if (uid && !seenKeys.has(key)) {
      seenKeys.add(key);
      uniqueRecords.push(r);
    }
  }

  uniqueRecords.sort((a, b) => new Date(b.date) - new Date(a.date));

  const total = uniqueRecords.length;
  const present = uniqueRecords.filter((r) => r.status === "present").length;
  const absent = uniqueRecords.filter((r) => r.status === "absent").length;
  const late = uniqueRecords.filter((r) => r.status === "late").length;
  const leave = uniqueRecords.filter((r) => r.status === "leave").length;

  return success(
    res,
    {
      summary: { total, present, absent, late, leave },
      records: uniqueRecords,
    },
    "Attendance report generated"
  );
});

/**
 * GET /api/attendance/for-user/:userId
 * Attendance history for a specific user (portal / user-scoped views).
 */
const getForUserAttendance = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const records = await Attendance.find({ userId, ...req.tenantFilter })
    .populate("userId", "name email grNumber role")
    .sort({ date: -1 });
  return success(res, records, "User attendance fetched");
});

/**
 * GET /api/attendance/dashboard-stats
 * Today's live attendance snapshot (students + staff) for dashboard cards.
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const today = getDayRange(new Date());
  const [studentRecords, staffRecords] = await Promise.all([
    Attendance.find({ ...req.tenantFilter, date: today }).select("status"),
    StaffAttendance.find({ ...req.tenantFilter, date: today }).select("status"),
  ]);

  const count = (records, key) => records.filter((r) => r.status === key).length;
  const stats = {
    date: new Date().toISOString().slice(0, 10),
    total: studentRecords.length,
    present: count(studentRecords, "present"),
    absent: count(studentRecords, "absent"),
    late: count(studentRecords, "late"),
    leave: count(studentRecords, "leave"),
    staffTotal: staffRecords.length,
    staffPresent: count(staffRecords, "present"),
    staffAbsent: count(staffRecords, "absent"),
    staffLate: count(staffRecords, "late"),
    staffLeave: count(staffRecords, "leave"),
  };
  stats.percentage =
    stats.total > 0 ? Math.round(((stats.present + stats.late * 0.5) / stats.total) * 100) : 0;

  return success(res, stats, "Dashboard attendance stats fetched");
});

/**
 * GET /api/attendance/weekly-trend?days=7
 * Per-day present/absent/late/leave counts for the last N days (clamped 1–90).
 */
const getWeeklyTrend = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90);
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1), 0, 0, 0, 0));

  const records = await Attendance.find({ ...req.tenantFilter, date: { $gte: start } })
    .select("date status")
    .lean();

  const dayMap = {};
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    dayMap[key] = { date: key, present: 0, absent: 0, late: 0, leave: 0, total: 0 };
  }

  records.forEach((r) => {
    const key = new Date(r.date).toISOString().slice(0, 10);
    if (!dayMap[key]) return;
    dayMap[key][r.status] = (dayMap[key][r.status] || 0) + 1;
    dayMap[key].total += 1;
  });

  return success(res, Object.values(dayMap), "Weekly attendance trend fetched");
});

/**
 * GET /api/attendance/class-comparison
 * Per-class present-rate comparison over the last 7 days.
 */
const getClassComparison = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6, 0, 0, 0, 0));

  const records = await Attendance.find({
    ...req.tenantFilter,
    date: { $gte: start },
    classId: { $ne: null },
  })
    .populate("classId", "name grade section")
    .lean();

  const classMap = {};
  records.forEach((r) => {
    const c = r.classId;
    if (!c) return;
    const key = c._id.toString();
    if (!classMap[key]) {
      classMap[key] = { classId: key, name: `${c.name} (${c.grade}-${c.section})`, total: 0, present: 0, absent: 0, late: 0, leave: 0 };
    }
    classMap[key].total += 1;
    classMap[key][r.status] = (classMap[key][r.status] || 0) + 1;
  });

  const list = Object.values(classMap).map((c) => ({
    ...c,
    percentage: c.total > 0 ? Number((((c.present + c.late * 0.5) / c.total) * 100).toFixed(1)) : 0,
  }));
  list.sort((a, b) => b.percentage - a.percentage);

  return success(res, list, "Class attendance comparison fetched");
});

/**
 * GET /api/attendance/status-breakdown
 * Overall status distribution (students + staff) for the last 30 days.
 */
const getStatusBreakdown = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29, 0, 0, 0, 0));

  const [studentRecords, staffRecords] = await Promise.all([
    Attendance.find({ ...req.tenantFilter, date: { $gte: start } }).select("status"),
    StaffAttendance.find({ ...req.tenantFilter, date: { $gte: start } }).select("status"),
  ]);

  const count = (records, key) => records.filter((r) => r.status === key).length;
  const group = (records) => ({
    total: records.length,
    present: count(records, "present"),
    absent: count(records, "absent"),
    late: count(records, "late"),
    leave: count(records, "leave"),
  });

  const studentGroup = group(studentRecords);
  const staffGroup = group(staffRecords);
  const breakdown = {
    total: studentRecords.length + staffRecords.length,
    present: studentGroup.present + staffGroup.present,
    absent: studentGroup.absent + staffGroup.absent,
    late: studentGroup.late + staffGroup.late,
    leave: studentGroup.leave + staffGroup.leave,
    students: studentGroup,
    staff: staffGroup,
  };

  return success(res, breakdown, "Attendance status breakdown fetched");
});

/**
 * GET /api/attendance/recent-activity
 * Latest attendance events (students + staff) for the dashboard feed.
 */
const getRecentActivity = asyncHandler(async (req, res) => {
  const [studentRecords, staffRecords] = await Promise.all([
    Attendance.find(req.tenantFilter)
      .populate("userId", "name grNumber role")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    StaffAttendance.find(req.tenantFilter)
      .populate("staffId", "name grNumber role")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const events = [
    ...studentRecords.map((r) => ({
      id: r._id.toString(),
      name: r.userId?.name || "Unknown",
      grNumber: r.userId?.grNumber || "",
      role: r.userRole || r.userId?.role || "student",
      status: r.status,
      date: r.date,
      checkInTime: r.checkInTime || "",
      source: "attendance",
    })),
    ...staffRecords.map((r) => ({
      id: r._id.toString(),
      name: r.staffId?.name || "Unknown",
      grNumber: r.staffId?.grNumber || "",
      role: r.staffId?.role || "staff",
      status: r.status,
      date: r.date,
      checkInTime: r.checkIn || "",
      source: "staff",
    })),
  ];

  events.sort((a, b) => new Date(b.date) - new Date(a.date));
  return success(res, events.slice(0, 10), "Recent attendance activity fetched");
});

/**
 * POST /api/attendance/send-absent-alerts
 * Dispatches WhatsApp absence alerts for all students marked absent on a given date.
 */
const sendAbsentAlerts = asyncHandler(async (req, res) => {
  const { classId, date, campusId } = req.body;
  const targetDateRange = getDayRange(date || new Date());
  const filter = { ...req.tenantFilter, date: targetDateRange, status: "absent" };
  if (classId && classId !== "all") filter.classId = classId;
  if (campusId) filter.campusId = campusId;

  const absentees = await Attendance.find(filter)
    .populate("userId", "name grNumber phone parentId role")
    .populate("classId", "name grade section")
    .populate("schoolId", "name");

  if (absentees.length === 0) {
    return success(res, { totalAbsentees: 0, sent: 0, skipped: 0 }, "No absent students found for the selected date");
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const att of absentees) {
    const user = att.userId;
    if (!user || user.role !== "student") continue;

    let parentPhone = user.phone;
    if (user.parentId) {
      const p = await User.findById(user.parentId);
      if (p?.phone) parentPhone = p.phone;
    }

    if (!parentPhone) {
      skipped += 1;
      continue;
    }

    const resWa = await whatsapp.sendAbsenceAlert(parentPhone, {
      schoolName: att.schoolId?.name || "School Administration",
      studentName: user.name,
      grNumber: user.grNumber || "N/A",
      className: att.classId ? `${att.classId.name} (${att.classId.grade}-${att.classId.section || "A"})` : "Class",
      date: att.date || new Date(),
    });

    if (resWa.sent) sent += 1;
    else if (resWa.reason === "not_configured") skipped += 1;
    else failed += 1;
  }

  return success(
    res,
    { totalAbsentees: absentees.length, dispatched: sent + skipped + failed, sent, skipped, failed },
    `Dispatched WhatsApp absence alerts: ${sent} sent, ${skipped} queued/skipped`
  );
});

module.exports = {
  scanAttendance,
  markBatchAttendance,
  getClassAttendance,
  getMyAttendance,
  getChildAttendance,
  getAttendanceReports,
  getForUserAttendance,
  getDashboardStats,
  getWeeklyTrend,
  getClassComparison,
  getStatusBreakdown,
  getRecentActivity,
  sendAbsentAlerts,
};


const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const StaffAttendance = require("../models/StaffAttendance");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { normalizeDate, getDayRange } = require("../utils/dateUtils");
const { resolveTenantTarget } = require("../services/tenant.service");

/** True when a write failed because a record for the same day already exists
 *  (unique index on schoolId + campusId + userId + date). */
const isDuplicateKeyError = (err) => !!(err && (err.code === 11000 || err.codeName === "DuplicateKey"));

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

module.exports = {
  scanAttendance,
  markBatchAttendance,
  getClassAttendance,
  getMyAttendance,
  getChildAttendance,
  getAttendanceReports,
};


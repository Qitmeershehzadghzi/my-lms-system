const dayjs = require("dayjs");
const User = require("../models/User.model");
const Attendance = require("../models/Attendance.model");
const { Leave } = require("../models/AcademicYear.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// staffApi.getStaff() — non-teaching staff only (teachers have their own module)
const getStaff = asyncHandler(async (req, res) => {
  const staff = await User.find({ schoolId: req.user.schoolId, role: "staff" });
  return success(res, staff, "Staff fetched");
});

// staffApi.getStaffAttendance(filters) — from/to/status, decorated with name + position
const getStaffAttendance = asyncHandler(async (req, res) => {
  const { date, staffId, status, from, to } = req.query;
  const filter = { schoolId: req.user.schoolId, personType: "staff" };
  if (date) filter.date = date;
  if (staffId) filter.personId = staffId;
  if (status && status !== "all") filter.status = status;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = to;
  }
  const records = await Attendance.find(filter).sort({ date: -1 });
  const staffIds = records.map((r) => r.personId).filter(Boolean);
  const people = staffIds.length ? await User.find({ _id: { $in: staffIds } }).select("name position") : [];
  const staffById = new Map(people.map((s) => [s._id.toString(), s]));
  const rows = records.map((r) => {
    const person = staffById.get(String(r.personId));
    return {
      id: String(r._id),
      staffId: String(r.personId),
      name: person?.name ?? "Unknown",
      position: person?.position ?? "—",
      date: r.date,
      status: r.status,
    };
  });
  return success(res, rows, "Staff attendance fetched");
});

// staffApi.getLeaveRequests() — decorated with personName/personType/from/to/days
const getLeaveRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (status && status !== "all") filter.status = status;
  const leaves = await Leave.find(filter).populate("staffId", "name role").sort({ createdAt: -1 });
  const rows = leaves.map((l) => {
    const obj = l.toJSON ? l.toJSON() : l;
    const start = dayjs(l.startDate);
    const end = dayjs(l.endDate);
    return {
      ...obj,
      personId: String(l.staffId?._id ?? l.staffId),
      personName: l.staffId?.name ?? "Unknown",
      personType: l.staffId?.role ?? "staff",
      from: l.startDate,
      to: l.endDate,
      days: end.isValid() && start.isValid() ? end.diff(start, "day") + 1 : 1,
      appliedAt: l.createdAt,
    };
  });
  return success(res, rows, "Leave requests fetched");
});

// staffApi.createLeave(payload)
const createLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.create({ ...req.body, schoolId: req.user.schoolId, staffId: req.body.staffId || req.user.id });
  return success(res, leave, "Leave request submitted", 201);
});

// staffApi.setLeaveStatus(id, status)
const setLeaveStatus = asyncHandler(async (req, res) => {
  const leave = await Leave.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { status: req.body.status },
    { new: true }
  );
  if (!leave) throw new ApiError(404, "Leave request not found");
  return success(res, leave, "Leave status updated");
});

module.exports = { getStaff, getStaffAttendance, getLeaveRequests, createLeave, setLeaveStatus };

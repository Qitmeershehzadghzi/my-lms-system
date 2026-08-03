const User = require("../models/User.model");
const Attendance = require("../models/Attendance.model");
const { Leave } = require("../models/AcademicYear.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// staffApi.getStaff() — includes teachers + non-teaching staff
const getStaff = asyncHandler(async (req, res) => {
  const staff = await User.find({ schoolId: req.user.schoolId, role: { $in: ["teacher", "staff"] } });
  return success(res, staff, "Staff fetched");
});

// staffApi.getStaffAttendance(filters)
const getStaffAttendance = asyncHandler(async (req, res) => {
  const { date, staffId, status } = req.query;
  const filter = { schoolId: req.user.schoolId, personType: { $in: ["teacher", "staff"] } };
  if (date) filter.date = date;
  if (staffId) filter.personId = staffId;
  if (status) filter.status = status;
  const records = await Attendance.find(filter).sort({ date: -1 });
  return success(res, records, "Staff attendance fetched");
});

// staffApi.getLeaveRequests()
const getLeaveRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (status) filter.status = status;
  const leaves = await Leave.find(filter).populate("staffId", "name role").sort({ createdAt: -1 });
  return success(res, leaves, "Leave requests fetched");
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

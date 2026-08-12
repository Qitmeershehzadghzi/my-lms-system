const StaffAttendance = require("../models/StaffAttendance");
const StaffLeave = require("../models/StaffLeave");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { normalizeDate, getDayRange } = require("../utils/dateUtils");
const { resolveTenantTarget } = require("../services/tenant.service");

const getStaffMembers = asyncHandler(async (req, res) => {
  // Only teacher / staff are "markable" people. Admins, super admins and
  // principals are never shown in attendance dropdowns — their own attendance
  // is still visible in reports (admin / super admin) but never marked via the
  // generic staff dropdown.
  const filter = { ...req.tenantFilter, role: { $in: ["teacher", "staff"] }, deletedAt: null };
  const staff = await User.find(filter).select("name email role phone grNumber").sort({ name: 1 });
  return success(res, staff, "Staff members fetched");
});

const getStaffAttendance = asyncHandler(async (req, res) => {
  const { campusId, date, status } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (status) filter.status = status;
  if (date) {
    filter.date = getDayRange(date);
  }

  const records = await StaffAttendance.find(filter)
    .populate("staffId", "name email role phone")
    .sort({ date: -1 });

  return success(res, records, "Staff attendance records fetched");
});

const markStaffAttendance = asyncHandler(async (req, res) => {
  const { staffId, date, status, checkIn, checkOut, remarks, campusId } = req.body;
  if (!staffId || !status) {
    throw new ApiError(400, "staffId and status are required");
  }

  const attendanceDateRange = getDayRange(date);
  const attendanceDateNormalized = normalizeDate(date);

  const staffUser = await User.findById(staffId);
  if (!staffUser) throw new ApiError(404, "Staff member not found");

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const filter = { schoolId: targetSchoolId, campusId: targetCampusId, staffId, date: attendanceDateRange };
  const updateData = { status, checkIn: checkIn || "", checkOut: checkOut || "", remarks: remarks || "" };

  let record = await StaffAttendance.findOne(filter);
  if (record) {
    Object.assign(record, updateData);
    await record.save();
  } else {
    record = await StaffAttendance.create({
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      staffId,
      date: attendanceDateNormalized,
      ...updateData,
    });
  }

  return success(res, record, "Staff attendance recorded");
});

const getStaffLeaves = asyncHandler(async (req, res) => {
  const { campusId, status, staffId } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (status) filter.status = status;
  if (staffId) filter.staffId = staffId;

  if (req.user.role === "teacher") {
    filter.staffId = req.user.id;
  }

  const leaves = await StaffLeave.find(filter)
    .populate("staffId", "name email role phone")
    .populate("approvedBy", "name")
    .sort({ createdAt: -1 });

  return success(res, leaves, "Staff leave requests fetched");
});

const applyStaffLeave = asyncHandler(async (req, res) => {
  const { leaveType, startDate, endDate, reason, campusId } = req.body;
  if (!leaveType || !startDate || !endDate || !reason) {
    throw new ApiError(400, "leaveType, startDate, endDate, and reason are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const leave = await StaffLeave.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    staffId: req.user.id,
    leaveType,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    reason,
    status: "pending",
  });

  return success(res, leave, "Staff leave request submitted", 201);
});

const updateLeaveStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, rejectionReason } = req.body; // "approved" or "rejected"

  if (!["approved", "rejected"].includes(status)) {
    throw new ApiError(400, "status must be approved or rejected");
  }

  const leave = await StaffLeave.findOne({ _id: id, ...req.tenantFilter });
  if (!leave) throw new ApiError(404, "Leave request not found");

  leave.status = status;
  leave.approvedBy = req.user.id;
  if (rejectionReason) leave.rejectionReason = rejectionReason;

  await leave.save();
  return success(res, leave, `Leave request ${status}`);
});

module.exports = {
  getStaffMembers,
  getStaffAttendance,
  markStaffAttendance,
  getStaffLeaves,
  applyStaffLeave,
  updateLeaveStatus,
};

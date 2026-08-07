const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { publicUser } = require("../services/user.service");
const { sendNotification } = require("../services/notification.service");

/**
 * GET /api/admin/pending-approvals — SuperAdmin dashboard: list all School
 * Admins waiting for approval.
 */
const getPendingApprovals = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: "admin", approvalStatus: "pending" }).sort({ createdAt: 1 });
  return success(res, admins.map(publicUser), "Pending approvals fetched");
});

/**
 * GET /api/admin/admins — SuperAdmin dashboard: every admin account with status.
 */
const getAdmins = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: "admin" }).sort({ createdAt: -1 });
  return success(res, admins.map(publicUser), "Admins fetched");
});

/**
 * POST /api/admin/approve — approve a pending School Admin.
 * body: { userId }
 */
const approveAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.body.userId, role: "admin" });
  if (!admin) throw new ApiError(404, "Admin not found");

  admin.approvalStatus = "approved";
  admin.emailVerified = true;
  await admin.save();

  await sendNotification(admin.email, "Registration approved", "You can now log in and create your school.");

  return success(res, publicUser(admin), "Admin approved");
});

/**
 * POST /api/admin/reject — reject a pending School Admin.
 * body: { userId }
 */
const rejectAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.body.userId, role: "admin" });
  if (!admin) throw new ApiError(404, "Admin not found");

  admin.approvalStatus = "rejected";
  await admin.save();

  await sendNotification(admin.email, "Registration rejected", "Your school admin registration was rejected.");

  return success(res, publicUser(admin), "Admin rejected");
});

module.exports = { getPendingApprovals, getAdmins, approveAdmin, rejectAdmin };

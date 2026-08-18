const mongoose = require("mongoose");
const SystemSettings = require("../models/SystemSettings");
const School = require("../models/School");
const User = require("../models/User.model");
const { AcademicYear } = require("../models/AcademicYear.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const env = require("../config/env");
const {
  publicUser,
  softDeleteUser,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { normalizeRole, toTitleCaseRole } = require("../utils/normalizeRole");
const { sendNotification } = require("../services/notification.service");

/** Roles manageable from the admin-panel “Admin users” card. */
const PANEL_ROLES = ["admin", "principal", "superadmin"];

/** Resolves the schoolId a settings operation should target (tenant aware). */
const targetSchoolIdOf = (req) => {
  if (req.user.schoolId) return req.user.schoolId.toString();
  return req.headers["x-tenant-school-id"] || req.query?.schoolId || req.body?.schoolId || null;
};

/** Serializer for the AdminUsersCard: { id, name, email, role, addedAt }. */
const adminView = (u) => ({
  id: u._id.toString(),
  name: u.name,
  email: u.email,
  role: toTitleCaseRole(u.role),
  addedAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
});

/** Serializer for the AcademicYearCard: { id, name, startDate, endDate, current }. */
const yearView = (y) => ({
  id: y.id || y._id.toString(),
  name: y.name,
  startDate: y.startDate,
  endDate: y.endDate,
  current: Boolean(y.current),
});

const getSettings = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  if (!schoolId && req.user.role !== "superadmin") {
    throw new ApiError(400, "School ID missing from session");
  }

  let settings = null;
  if (schoolId) {
    settings = await SystemSettings.findOne({ schoolId });
    if (!settings) {
      const school = await School.findById(schoolId);
      settings = await SystemSettings.create({
        schoolId,
        schoolName: school ? school.name : "School Workspace",
        contactEmail: school ? school.contactEmail : "",
        contactPhone: school ? school.contactPhone : "",
      });
    }
  } else {
    // Default platform settings fallback for SuperAdmin
    settings = {
      academicYear: "2026-2027",
      currency: "PKR",
      timezone: "Asia/Karachi",
      allowStudentLogin: true,
      autoAttendance: false,
    };
  }

  return success(res, settings, "System settings fetched");
});

const updateSettings = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  if (!schoolId && req.user.role !== "superadmin") {
    throw new ApiError(400, "School ID missing");
  }

  let settings = await SystemSettings.findOne({ schoolId });
  if (!settings && schoolId) {
    settings = new SystemSettings({ schoolId });
  }

  const fields = ["academicYear", "currency", "timezone", "allowStudentLogin", "autoAttendance", "schoolName", "contactPhone", "contactEmail"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) settings[f] = req.body[f];
  });

  await settings.save();
  return success(res, settings, "System settings updated");
});

/**
 * GET /api/settings/profile
 * The signed-in user's own profile (admin panel “My Profile” card).
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");
  return success(res, publicUser(user), "Profile fetched");
});

/**
 * PUT /api/settings/profile
 * Updates the signed-in user's own profile fields.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  const allowed = ["name", "email", "phone", "photoUrl", "occupation"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) user[key] = req.body[key];
  }

  await user.save();
  return success(res, publicUser(user), "Profile updated");
});

/**
 * GET /api/settings/admins
 * People who can sign in to the admin panel (admins, principals, superadmins)
 * within the caller's tenant scope.
 */
const getAdmins = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter, role: { $in: PANEL_ROLES } };
  const admins = await User.find(filter).sort({ createdAt: -1 });
  return success(res, admins.map(adminView), "Admin users fetched");
});

/**
 * POST /api/settings/admins  { name, email, role }
 * Creates an admin-panel user. Super Admin accounts can only be created by a
 * superadmin (platform-level); Admin/Principal accounts belong to a school.
 */
const addAdmin = asyncHandler(async (req, res) => {
  const { name, email, role } = req.body;
  if (!name || !email) throw new ApiError(400, "name and email are required");

  const normalizedRole = normalizeRole(role);
  if (!normalizedRole || !PANEL_ROLES.includes(normalizedRole)) {
    throw new ApiError(400, `role must be one of: ${PANEL_ROLES.map(toTitleCaseRole).join(", ")}`);
  }

  let schoolId = null;
  if (normalizedRole === "superadmin") {
    if (req.user.role !== "superadmin") {
      throw new ApiError(403, "Only the platform administrator can create Super Admin accounts");
    }
  } else {
    schoolId = targetSchoolIdOf(req);
    if (!schoolId) {
      throw new ApiError(400, "schoolId is required (create or select a school first)");
    }
    const school = await School.findById(schoolId);
    if (!school) throw new ApiError(404, "School not found");
  }

  const tempPassword = DEFAULT_USER_PASSWORD;
  const user = await User.create({
    name,
    email,
    password: tempPassword,
    role: normalizedRole,
    schoolId: schoolId ? mongoose.Types.ObjectId(schoolId) : null,
    campusId: null,
    qrCode: generateUniqueQrString(),
    mustChangePassword: env.forcePasswordChangeOnCreate,
  });

  await sendNotification(user.email, "Admin panel access granted", `Temporary password: ${tempPassword}`);

  return success(res, { ...publicUser(user), tempPassword }, "Admin user created", 201);
});

/**
 * DELETE /api/settings/admins/:id
 * Removes an admin-panel user (soft delete — they lose access immediately).
 */
const removeAdmin = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!user) throw new ApiError(404, "Admin user not found");
  if (!PANEL_ROLES.includes(user.role)) {
    throw new ApiError(400, "Target is not an admin-panel user");
  }
  if (user._id.toString() === req.user.id) {
    throw new ApiError(400, "You cannot remove your own account");
  }
  if (user.role === "superadmin" && req.user.role !== "superadmin") {
    throw new ApiError(403, "Only the platform administrator can remove Super Admin accounts");
  }

  await softDeleteUser(user);
  return success(res, { id: user._id.toString(), removed: true }, "Admin user removed");
});

/**
 * GET /api/settings/academic-years
 * Academic years for the caller's school scope. Seeds a default "current"
 * year on first access so the settings card is never empty.
 */
const getAcademicYears = asyncHandler(async (req, res) => {
  const schoolId = targetSchoolIdOf(req);
  const filter = schoolId ? { schoolId } : {};

  let years = await AcademicYear.find(filter).sort({ startDate: -1 });

  if (years.length === 0 && schoolId) {
    const defaultYear = await AcademicYear.create({
      schoolId,
      name: "2026-2027",
      startDate: "2026-07-01",
      endDate: "2027-06-30",
      current: true,
    });
    years = [defaultYear];
  }

  return success(res, years.map(yearView), "Academic years fetched");
});

/**
 * PUT /api/settings/academic-years/:id/set-current
 * Marks one academic year as current (all others in the same scope are reset).
 */
const setCurrentYear = asyncHandler(async (req, res) => {
  const schoolId = targetSchoolIdOf(req);
  const filter = schoolId ? { schoolId } : {};

  const target = await AcademicYear.findOne({ _id: req.params.id, ...filter });
  if (!target) throw new ApiError(404, "Academic year not found");

  await AcademicYear.updateMany({ ...filter, current: true }, { $set: { current: false } });
  target.current = true;
  await target.save();

  const years = await AcademicYear.find(filter).sort({ startDate: -1 });
  return success(res, years.map(yearView), "Current academic year updated");
});

module.exports = {
  getSettings,
  updateSettings,
  getProfile,
  updateProfile,
  getAdmins,
  addAdmin,
  removeAdmin,
  getAcademicYears,
  setCurrentYear,
};

const User = require("../models/User.model");
const School = require("../models/School");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const env = require("../config/env");
const { publicUser, generateTemporaryPassword, generateGRNumber, resolveCampusForActor, softDeleteUser, DEFAULT_USER_PASSWORD } = require("../services/user.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { normalizeRole } = require("../utils/normalizeRole");
const { sendNotification } = require("../services/notification.service");
const escapeRegex = require("../utils/escapeRegex");

/** Roles manageable through this controller. */
const MANAGED_ROLES = ["admin", "principal", "teacher"];

/**
 * POST /api/users — create an admin/principal/teacher.
 * - Only a SuperAdmin can create another Admin.
 * - Admins/Principals create Principals & Teachers in their school.
 */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, campusId, subject, employeeNo, classIds, phone, department, designation } = req.body;
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole || !MANAGED_ROLES.includes(normalizedRole)) {
    throw new ApiError(400, `Role must be one of: ${MANAGED_ROLES.join(", ")}`);
  }
  if (normalizedRole === "admin" && req.user.role !== "superadmin") {
    throw new ApiError(403, "Only the platform administrator can create admin accounts");
  }

  const schoolId = req.user.role === "superadmin" ? req.body.schoolId || null : req.user.schoolId;
  if (!schoolId) throw new ApiError(400, "schoolId is required (create the school first)");
  const school = await School.findById(schoolId);
  if (!school) throw new ApiError(404, "School not found");

  const campus = await resolveCampusForActor(req.user, campusId, {
    forceOwn: req.user.role === "principal",
  });
  if ((normalizedRole === "principal" || normalizedRole === "teacher") && !campus) {
    throw new ApiError(400, "campusId is required for principal/teacher accounts");
  }

  // 1 Principal Per Campus rule enforcement
  if (normalizedRole === "principal" && campus) {
    const existingPrincipal = await User.findOne({
      schoolId: school._id,
      campusId: campus._id,
      role: "principal",
      deletedAt: null,
    });
    if (existingPrincipal) {
      throw new ApiError(
        409,
        `Campus "${campus.name}" already has a principal assigned (${existingPrincipal.name}). Only 1 principal is allowed per campus.`
      );
    }
  }

  // Plan: default password for every user is "123" (configurable via env).
  const tempPassword = password || DEFAULT_USER_PASSWORD;
  const user = await User.create({
    name,
    email,
    password: tempPassword,
    role: normalizedRole,
    schoolId: school._id,
    campusId: campus ? campus._id : null,
    subject: subject || "",
    employeeNo: employeeNo || "",
    classIds: classIds || [],
    phone: phone || "",
    department: department || "",
    designation: designation || "",
    grNumber: campus ? await generateGRNumber(school, campus) : undefined,
    qrCode: generateUniqueQrString(),
    mustChangePassword: env.forcePasswordChangeOnCreate,
  });

  await sendNotification(user.email, "Account created", `GR: ${user.grNumber || "-"} | Temporary password: ${tempPassword}`);

  return success(res, { ...publicUser(user), tempPassword }, "User created", 201);
});

/**
 * GET /api/users?role=&campusId=&search=&status=
 */
const getUsers = asyncHandler(async (req, res) => {
  const { role, campusId, search, status } = req.query;
  const filter = { ...req.tenantFilter };
  if (role) {
    const normalized = normalizeRole(role);
    if (normalized) filter.role = normalized;
  } else {
    filter.role = { $in: MANAGED_ROLES };
  }
  if (campusId) filter.campusId = campusId;
  if (status) filter.isActive = status === "active";
  if (search) {
    filter.$or = [{ name: { $regex: escapeRegex(search), $options: "i" } }, { email: { $regex: escapeRegex(search), $options: "i" } }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  return success(res, users.map(publicUser), "Users fetched");
});

/**
 * GET /api/users/:id
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!user) throw new ApiError(404, "User not found");
  return success(res, publicUser(user), "User fetched");
});

/**
 * PUT /api/users/:id
 */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!user) throw new ApiError(404, "User not found");
  if (user._id.toString() === req.user.id) throw new ApiError(400, "Use /auth/update-profile for your own account");

  const allowed = ["name", "email", "phone", "subject", "employeeNo", "classIds", "department", "designation", "isActive"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) user[key] = req.body[key];
  }

  // Campus transfer goes through the validated + GR-regenerating path.
  if (req.body.campusId !== undefined && req.body.campusId !== user.campusId?.toString()) {
    const school = await School.findById(user.schoolId);
    const campus = await resolveCampusForActor(req.user, req.body.campusId, {
      forceOwn: req.user.role === "principal",
    });
    if (!campus) throw new ApiError(400, "campusId is required");

    if (user.role === "principal") {
      const existingPrincipal = await User.findOne({
        schoolId: user.schoolId,
        campusId: campus._id,
        role: "principal",
        _id: { $ne: user._id },
        deletedAt: null,
      });
      if (existingPrincipal) {
        throw new ApiError(
          409,
          `Campus "${campus.name}" already has a principal assigned (${existingPrincipal.name}). Only 1 principal is allowed per campus.`
        );
      }
    }

    user.campusId = campus._id;
    if (user.role === "principal" || user.role === "teacher") {
      user.grNumber = await generateGRNumber(school, campus);
    }
  }

  await user.save();
  return success(res, publicUser(user), "User updated");
});

/**
 * DELETE /api/users/:id
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!user) throw new ApiError(404, "User not found");
  if (user._id.toString() === req.user.id) throw new ApiError(400, "You cannot delete your own account");

  await softDeleteUser(user);
  return success(res, { id: user._id.toString(), deleted: true }, "User deleted");
});

module.exports = { createUser, getUsers, getUserById, updateUser, deleteUser };

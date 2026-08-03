const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { generateAccessToken, generateRefreshToken } = require("../utils/generateToken");
const { generateUniqueQrString } = require("../services/qr.service");
const { normalizeRole, toAdminPanelRole } = require("../utils/roleMap");

// @route POST /api/auth/register  (admin/principal/superadmin only)
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, schoolId, classId, phone } = req.body;
  const canonicalRole = normalizeRole(role);

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "A user with this email already exists");

  const qrCode = canonicalRole !== "superadmin" ? generateUniqueQrString() : undefined;

  const user = await User.create({
    name,
    email,
    password,
    role: canonicalRole,
    schoolId: canonicalRole === "superadmin" ? undefined : schoolId,
    classId: canonicalRole === "student" ? classId : undefined,
    phone,
    qrCode,
  });

  return success(res, user, "User registered successfully", 201);
});

// @route POST /api/auth/login
// Accepts role as either "student" (frontend) or "Super Admin" (admin-panel) — both normalize fine.
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !user.isActive) throw new ApiError(401, "Invalid email or password");

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new ApiError(401, "Invalid email or password");

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Return role in BOTH shapes so either frontend can read whichever it expects;
  // `role` = canonical/frontend-friendly, `roleLabel` = admin-panel Title Case form.
  return success(res, {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      roleLabel: toAdminPanelRole(user.role),
      schoolId: user.schoolId,
      classId: user.classId,
    },
  }, "Login successful");
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");
  return success(res, user, "Current user fetched");
});

const logout = asyncHandler(async (req, res) => {
  return success(res, null, "Logged out");
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, req.body, { new: true });
  if (!user) throw new ApiError(404, "User not found");
  return success(res, user, "Profile updated");
});

module.exports = { register, login, getMe, logout, updateProfile };

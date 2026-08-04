const User = require("../models/User.model");
const School = require("../models/School.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { generateAccessToken, generateRefreshToken } = require("../utils/generateToken");
const { generateUniqueQrString } = require("../services/qr.service");
const { normalizeRole, toAdminPanelRole } = require("../utils/roleMap");


// @route POST /api/auth/register-school
// Public SaaS onboarding: creates one tenant and its first administrator.
const registerSchool = asyncHandler(async (req, res) => {
  const { schoolName, ownerName, email, password, city, phone } = req.body;
  if (![schoolName, ownerName, email, password].every(Boolean)) {
    throw new ApiError(400, "School name, owner name, email and password are required");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters long");
  }
  const normalizedEmail = email.toLowerCase().trim();
  if (await User.findOne({ email: normalizedEmail })) {
    throw new ApiError(409, "An account with this email already exists");
  }
  const school = await School.create({
    name: schoolName.trim(), city: city?.trim(), contactEmail: normalizedEmail,
    contactPhone: phone?.trim(), status: "active",
  });
  try {
    const user = await User.create({
      name: ownerName.trim(), email: normalizedEmail, password, role: "admin",
      schoolId: school._id, phone: phone?.trim(), status: "active", isActive: true,
      qrCode: generateUniqueQrString(),
    });
    return success(res, {
      accessToken: generateAccessToken(user), refreshToken: generateRefreshToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role, roleLabel: toAdminPanelRole(user.role), schoolId: school.id, phone: user.phone },
      school,
    }, "School account created", 201);
  } catch (error) {
    await School.findByIdAndDelete(school._id);
    throw error;
  }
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
      avatar: user.avatar,
      phone: user.phone,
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
  // Never accept account state, role, school or enrolment changes from a profile form.
  const allowed = ["name", "phone", "avatar"];
  const patch = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (req.body.password) {
    if (typeof req.body.password !== "string" || req.body.password.length < 8) {
      throw new ApiError(400, "Password must be at least 8 characters long");
    }
    patch.password = req.body.password;
  }
  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw new ApiError(404, "User not found");
  Object.assign(user, patch);
  await user.save(); // preserves the model password-hashing hook
  return success(res, user, "Profile updated");
});

module.exports = { registerSchool, login, getMe, logout, updateProfile };

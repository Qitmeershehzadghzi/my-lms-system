const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const {
  publicUser,
  generateSchoolCode,
  nextCampusNumber,
  generateTemporaryPassword,
  createSchoolWithCode,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { generateUniqueQrString } = require("../services/qr.service");
const {
  login: loginService,
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
} = require("../services/auth.service");
const { sendOTP, sendPasswordReset, sendWelcomeEmail } = require("../services/notification.service");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const env = require("../config/env");
const { schoolView, campusView } = require("./school.controller");

/**
 * POST /api/auth/register — School Admin self-signup.
 * Public. The account is created with approvalStatus "pending" and cannot
 * log in until the SuperAdmin approves it.
 * body: { name, email, password }
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  let user = await User.findOne({ email });
  if (user) {
    if (user.role === "admin" && user.approvalStatus === "pending") {
      throw new ApiError(409, "Registration already submitted and awaiting approval");
    }
    if (user.role === "admin" && user.approvalStatus === "rejected") {
      user.name = name;
      user.password = password;
      user.approvalStatus = "pending";
      user.emailVerified = false;
    } else {
      throw new ApiError(409, "A user with this email already exists");
    }
  } else {
    user = new User({
      name,
      email,
      password,
      role: "admin",
      schoolId: null,
      campusId: null,
      approvalStatus: "pending",
      emailVerified: false,
      qrCode: generateUniqueQrString(),
      mustChangePassword: false,
    });
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  user.otpHash = await bcrypt.hash(otp, 10);
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  user.otpAttempts = 0;
  user.otpPurpose = "register";
  await user.save();

  await sendOTP(email, otp);

  return success(
    res,
    { email, status: "pending", emailVerified: false },
    "Registration submitted — a 6-digit verification code has been sent to your email address",
    201
  );
});

/**
 * POST /api/auth/verify-otp — step 1 of the admin approval workflow.
 * body: { email, otp }
 */
const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select("+otpHash");
  if (!user) throw new ApiError(404, "User not found");
  if (user.otpPurpose !== "register") throw new ApiError(400, "Invalid OTP purpose");
  if (!user.otpHash || !user.otpExpires || user.otpExpires < new Date()) {
    throw new ApiError(400, "OTP expired");
  }
  if (user.otpAttempts >= 5) throw new ApiError(400, "Too many attempts");

  const isValid = await bcrypt.compare(otp, user.otpHash);
  if (!isValid) {
    user.otpAttempts += 1;
    await user.save();
    throw new ApiError(401, "Invalid OTP");
  }

  user.emailVerified = true;
  user.approvalStatus = "pending";
  user.otpHash = undefined;
  user.otpExpires = undefined;
  user.otpAttempts = 0;
  user.otpPurpose = undefined;
  await user.save();

  return success(res, { email: user.email, emailVerified: true, status: user.approvalStatus }, "Email verified — awaiting approval");
});

/**
 * POST /api/auth/resend-otp — request a fresh OTP.
 * body: { email }
 */
const resendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "User not found");
  if (user.approvalStatus !== "pending") throw new ApiError(400, "User is not in pending status");

  const otp = crypto.randomInt(100000, 999999).toString();
  user.otpHash = await bcrypt.hash(otp, 10);
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  user.otpAttempts = 0;
  user.otpPurpose = "register";
  await user.save();

  await sendOTP(email, otp);

  return success(
    res,
    { email },
    "A 6-digit verification code has been sent to your email address"
  );
});

/**
 * POST /api/auth/login — single shared endpoint for all six roles.
 * body: { identifier: email OR GR number, password, role }
 */
const login = asyncHandler(async (req, res) => {
  const { identifier, password, role } = req.body;
  const user = await loginService({ identifier, password, role });

  const { accessToken, refreshToken } = await issueTokenPair(user);

  const populatedUser = await User.findById(user._id)
    .populate("schoolId", "name code city contactEmail contactPhone")
    .populate("campusId", "name campusNo location");

  const userPayload = {
    ...publicUser(user),
    school: populatedUser?.schoolId
      ? {
          id: populatedUser.schoolId._id.toString(),
          name: populatedUser.schoolId.name,
          code: populatedUser.schoolId.code,
          city: populatedUser.schoolId.city,
        }
      : null,
    campus: populatedUser?.campusId
      ? {
          id: populatedUser.campusId._id.toString(),
          name: populatedUser.campusId.name,
          campusNo: populatedUser.campusId.campusNo,
          location: populatedUser.campusId.location,
        }
      : null,
  };

  return success(
    res,
    {
      accessToken,
      refreshToken,
      user: userPayload,
      pending: user.approvalStatus === "pending",
      mustChangePassword: user.mustChangePassword,
    },
    user.approvalStatus === "pending" ? "Account pending approval" : "Login successful"
  );
});

/**
 * POST /api/auth/refresh — rotate a refresh token into a fresh token pair.
 * body: { refreshToken }
 */
const refresh = asyncHandler(async (req, res) => {
  const tokens = await rotateRefreshToken(req.body.refreshToken);
  return success(res, tokens, "Tokens refreshed");
});

/**
 * POST /api/auth/logout — revoke the presented refresh token (idempotent).
 * body: { refreshToken }
 */
const logout = asyncHandler(async (req, res) => {
  await revokeRefreshToken(req.body.refreshToken);
  return success(res, null, "Logged out");
});

/**
 * POST /api/auth/forgot-password — issues a one-time reset OTP.
 * body: { email } — ALWAYS returns the same generic response to avoid
 * email-enumeration attacks (attacker cannot tell if the email exists).
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email || !email.trim()) throw new ApiError(400, "Email address is required");

  // Always return the same message regardless of whether the email exists.
  // This prevents attackers from enumerating valid accounts.
  const GENERIC_MSG = "If an account exists with this email, a 6-digit password reset OTP has been sent.";

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return success(res, { email }, GENERIC_MSG);
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  user.otpHash = await bcrypt.hash(otp, 10);
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  user.otpAttempts = 0;
  user.otpPurpose = "reset";
  await user.save();

  await sendPasswordReset(user.email, otp);

  return success(res, { email: user.email }, GENERIC_MSG);
});

/**
 * POST /api/auth/reset-password — verify the reset OTP and set a new password.
 * body: { email, otp, newPassword } — the OTP is single-use.
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const user = await User.findOne({ email }).select("+otpHash +password");
  if (!user) throw new ApiError(404, "User not found");
  if (user.otpPurpose !== "reset") throw new ApiError(400, "Invalid OTP purpose");
  if (!user.otpHash || !user.otpExpires || user.otpExpires < new Date()) {
    throw new ApiError(400, "OTP expired");
  }
  if (user.otpAttempts >= 5) throw new ApiError(400, "Too many attempts");

  const isValid = await bcrypt.compare(otp, user.otpHash);
  if (!isValid) {
    user.otpAttempts += 1;
    await user.save();
    throw new ApiError(401, "Invalid OTP");
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  user.otpHash = undefined;
  user.otpExpires = undefined;
  user.otpAttempts = 0;
  user.otpPurpose = undefined;
  await user.save();

  // One-time use: clear refresh tokens
  await require("../models/RefreshToken").updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  const { accessToken, refreshToken } = await issueTokenPair(user);
  return success(res, { accessToken, refreshToken, user: publicUser(user) }, "Password reset — you are now logged in");
});

/**
 * POST /api/auth/register-school — SUPERADMIN-ONLY direct onboarding.
 * Creates a School + its first Campus + its first approved Admin, and returns
 * the admin's tokens so the platform owner can hand over the workspace.
 * body: { schoolName, ownerName, email, password?, city, phone, address? }
 */
const registerSchool = asyncHandler(async (req, res) => {
  const { schoolName, ownerName, email, password, city, phone, address } = req.body;

  const school = await createSchoolWithCode({
    name: schoolName,
    city: city || "",
    address: address || "",
    contactEmail: email,
    contactPhone: phone || "",
  });

  const campus = await Campus.create({
    schoolId: school._id,
    name: "Main Campus",
    location: city || "",
    campusNo: 1,
  });

  // Plan: default password for every user is "123" (configurable via env).
  const tempPassword = password || DEFAULT_USER_PASSWORD;
  const admin = await User.create({
    name: ownerName,
    email,
    password: tempPassword,
    role: "admin",
    schoolId: school._id,
    campusId: campus._id,
    approvalStatus: "approved",
    phone: phone || "",
    qrCode: generateUniqueQrString(),
    mustChangePassword: env.forcePasswordChangeOnCreate,
  });

  await sendWelcomeEmail(admin.email, tempPassword);

  const { accessToken, refreshToken } = await issueTokenPair(admin);

  return success(
    res,
    {
      accessToken,
      refreshToken,
      user: publicUser(admin),
      school: schoolView(school),
      campus: campusView(campus),
      tempPassword,
    },
    "School workspace created",
    201
  );
});

/**
 * GET /api/auth/me — current user + school + campus info.
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select("+password")
    .populate("schoolId", "name code city contactEmail contactPhone")
    .populate("campusId", "name campusNo location");
  if (!user) throw new ApiError(404, "User not found");

  return success(res, {
    ...publicUser(user),
    school: user.schoolId
      ? {
          id: user.schoolId._id.toString(),
          name: user.schoolId.name,
          code: user.schoolId.code,
          city: user.schoolId.city,
          contactEmail: user.schoolId.contactEmail,
          contactPhone: user.schoolId.contactPhone,
        }
      : null,
    campus: user.campusId
      ? {
          id: user.campusId._id.toString(),
          name: user.campusId.name,
          campusNo: user.campusId.campusNo,
          location: user.campusId.location,
        }
      : null,
  });
});

/**
 * PUT /api/auth/update-profile — update own name/email/phone.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, phone } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (email && email !== user.email) {
    const clash = await User.findOne({ email });
    if (clash && clash._id.toString() !== user._id.toString()) {
      throw new ApiError(409, "A user with this email already exists");
    }
    user.email = email;
  }
  await user.save();

  return success(res, publicUser(user), "Profile updated");
});

/**
 * POST /api/auth/change-password — replaces a temporary password.
 * body: { currentPassword, newPassword }
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "New password must be at least 6 characters");
  }
  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw new ApiError(404, "User not found");

  const ok = await user.comparePassword(currentPassword || "");
  if (!ok) throw new ApiError(401, "Current password is incorrect");

  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();

  // Fresh tokens so the mustChangePassword flag in the JWT is cleared.
  const { accessToken, refreshToken } = await issueTokenPair(user);

  return success(res, { changed: true, accessToken, refreshToken }, "Password changed");
});

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  registerSchool,
  getMe,
  updateProfile,
  changePassword,
};

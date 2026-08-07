const fs = require('fs');

let content = fs.readFileSync('c:/Users/LAPTOOLTECHNOLOGY/Documents/ch/backend/src/controllers/auth.controller.js', 'utf8');

// replace imports
content = content.replace(
  /const \{\s*login: loginService,\s*issueEmailOtp,\s*verifyEmailOtp,\s*issueTokenPair,\s*rotateRefreshToken,\s*revokeRefreshToken,\s*issueResetOtp,\s*resetPasswordWithOtp,\s*\} = require\("\.\.\/services\/auth\.service"\);\s*const \{ sendNotification \} = require\("\.\.\/services\/notification\.service"\);/,
  `const {
  login: loginService,
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
} = require("../services/auth.service");
const { sendOTP, sendPasswordReset, sendWelcomeEmail } = require("../services/notification.service");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");`
);

// replace register
content = content.replace(
  /\/\*\*\s*\* POST \/api\/auth\/register[\s\S]*?(?=\/\*\*\s*\* POST \/api\/auth\/verify-otp)/,
  `/**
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
    { email, status: "pending", emailVerified: false, ...(env.nodeEnv !== "production" ? { devOtp: otp } : {}) },
    "Registration submitted — verify your email, then await platform approval",
    201
  );
});

`
);

// replace verifyOtp
content = content.replace(
  /\/\*\*\s*\* POST \/api\/auth\/verify-otp[\s\S]*?(?=\/\*\*\s*\* POST \/api\/auth\/resend-otp)/,
  `/**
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
  user.otpHash = undefined;
  user.otpExpires = undefined;
  user.otpAttempts = 0;
  user.otpPurpose = undefined;
  await user.save();

  return success(res, { email: user.email, emailVerified: true, status: user.approvalStatus }, "Email verified — awaiting approval");
});

`
);

// replace resendOtp
content = content.replace(
  /\/\*\*\s*\* POST \/api\/auth\/resend-otp[\s\S]*?(?=\/\*\*\s*\* POST \/api\/auth\/login)/,
  `/**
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
    { email, ...(env.nodeEnv !== "production" ? { devOtp: otp } : {}) },
    "A new OTP has been sent"
  );
});

`
);

// replace forgotPassword and resetPassword
content = content.replace(
  /\/\*\*\s*\* POST \/api\/auth\/forgot-password[\s\S]*?(?=\/\*\*\s*\* POST \/api\/auth\/register-school)/,
  `/**
 * POST /api/auth/forgot-password — issues a one-time reset OTP.
 * body: { email } — generic response regardless of whether the email exists.
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  
  let devOtp = null;
  if (user) {
    const otp = crypto.randomInt(100000, 999999).toString();
    user.otpHash = await bcrypt.hash(otp, 10);
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.otpAttempts = 0;
    user.otpPurpose = "reset";
    await user.save();

    await sendPasswordReset(email, otp);
    devOtp = otp;
  }

  return success(
    res,
    { email, ...(env.nodeEnv !== "production" && devOtp ? { devOtp } : {}) },
    "If an account exists for this email, a reset OTP has been sent"
  );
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

`
);

// replace sendNotification in registerSchool
content = content.replace(
  /await sendNotification\(admin\.email, "School workspace created", \`Temporary password: \$\{tempPassword\}\`\);/,
  `await sendWelcomeEmail(admin.email, tempPassword);`
);

fs.writeFileSync('c:/Users/LAPTOOLTECHNOLOGY/Documents/ch/backend/src/controllers/auth.controller.js', content);

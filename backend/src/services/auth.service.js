const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User.model");
const RefreshToken = require("../models/RefreshToken");
const ApiError = require("../utils/apiError");
const env = require("../config/env");
const { normalizeRole } = require("../utils/normalizeRole");
const { generateAccessToken, generateRefreshToken } = require("../utils/generateToken");
const { publicUser } = require("./user.service");

const OTP_LENGTH = 6;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;

/** Constant-time comparison of two hex strings (sha256 output). */
const timingSafeEqualHex = (a, b) => {
  const bufA = Buffer.from(String(a || ""), "hex");
  const bufB = Buffer.from(String(b || ""), "hex");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/** Generates a cryptographically secure numeric OTP. */
const generateOtp = () => crypto.randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");

/** Hashes an OTP — plaintext is never stored. */
const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");

/**
 * login — single shared endpoint for all six roles.
 *
 * @param {string} identifier - email address OR GR number
 * @param {string} password
 * @param {string} role - Title Case ("Super Admin") or lowercase ("student");
 *                        normalized here.
 *
 * Gate rules (after password verification):
 * - rejected admins can NEVER log in (403)
 * - pending admins can log in ONLY if their email is verified — the response
 *   carries approvalStatus: "pending" so the UI shows a pending screen, and
 *   every non-auth API is blocked by requireActiveAccess.
 * - everyone else logs in normally; mustChangePassword is surfaced in the
 *   token + response so the client forces a password change.
 */
const login = async ({ identifier, password, role }) => {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) {
    throw new ApiError(400, "Invalid role");
  }
  if (!identifier || !password) {
    throw new ApiError(400, "Identifier (email or GR number) and password are required");
  }

  const identifierStr = String(identifier).trim();
  const query = identifierStr.includes("@")
    ? { email: identifierStr.toLowerCase() }
    : { $or: [{ grNumber: identifierStr.toUpperCase() }, { phone: identifierStr }] };

  let user = await User.findOne(query).select("+password");

  // If logging in as parent and identifier is a child's GR number:
  if (normalizedRole === "parent" && (!user || user.role === "student")) {
    const student = user && user.role === "student" ? user : await User.findOne({ grNumber: identifierStr.toUpperCase(), role: "student" });
    if (student) {
      if (student.parentId) {
        user = await User.findOne({ _id: student.parentId, role: "parent" }).select("+password");
      } else {
        user = await User.findOne({ childrenIds: student._id, role: "parent" }).select("+password");
      }
    }
  }

  if (!user || !user.isActive) {
    throw new ApiError(401, "Invalid credentials");
  }

  // Role mismatch: a parent cannot sign into the student portal, etc.
  if (user.role !== normalizedRole) {
    throw new ApiError(401, "Invalid credentials for the selected role");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  // Post-authentication gates.
  if (user.approvalStatus === "rejected") {
    throw new ApiError(403, "Your registration was rejected. Contact the platform administrator");
  }
  if (user.approvalStatus === "pending" && !user.emailVerified) {
    throw new ApiError(403, "Please verify your email (OTP) before logging in");
  }

  return user;
};

/**
 * Issues a fresh OTP for a pending admin registration and returns it
 * (the notification service relays it to the recipient).
 *
 * @returns {{ otp: string, expiresAt: Date }}
 */
const issueEmailOtp = async (email) => {
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "No registration found for this email");
  if (user.role !== "admin") throw new ApiError(400, "Email verification is only required for admin registrations");
  if (user.approvalStatus === "approved") throw new ApiError(400, "This account is already approved");
  if (user.approvalStatus === "rejected") throw new ApiError(400, "This registration was rejected");

  const otp = generateOtp();
  user.emailOtpHash = hashOtp(otp);
  user.emailOtpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.emailOtpAttempts = 0;
  await user.save();
  return { otp, expiresAt: user.emailOtpExpiresAt };
};

/**
 * Verifies an OTP for the given email. On success marks the account
 * emailVerified. Failed attempts are counted; after 5 the OTP is invalidated.
 */
const verifyEmailOtp = async ({ email, otp }) => {
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "No registration found for this email");

  if (user.emailVerified) return { user, verified: true };
  if (user.approvalStatus === "rejected") throw new ApiError(403, "This registration was rejected");
  if (user.approvalStatus === "approved") throw new ApiError(400, "This account is already approved");

  if (!user.emailOtpHash || !user.emailOtpExpiresAt || user.emailOtpExpiresAt < new Date()) {
    throw new ApiError(400, "OTP has expired — request a new one");
  }
  if (user.emailOtpAttempts >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(400, "Too many incorrect attempts — request a new OTP");
  }

  const ok = timingSafeEqualHex(user.emailOtpHash, hashOtp(String(otp).trim()));
  if (!ok) {
    user.emailOtpAttempts += 1;
    await user.save();
    throw new ApiError(401, "Invalid OTP");
  }

  user.emailVerified = true;
  user.emailOtpHash = "";
  user.emailOtpExpiresAt = null;
  user.emailOtpAttempts = 0;
  await user.save();
  return { user, verified: true };
};

/* ------------------------------------------------------------------------- */
/*  Refresh-token store (persisted, revocable, rotating)                      */
/* ------------------------------------------------------------------------- */

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/**
 * Issues a fresh access + refresh pair and persists the refresh token.
 */
const issueTokenPair = async (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    userId: user._id,
    expiresAt: new Date(decoded.exp * 1000),
  });
  return { accessToken, refreshToken };
};

/**
 * POST /auth/refresh — validates the refresh token, revokes it (rotation) and
 * returns a fresh pair. Old access tokens remain valid until expiry (standard
 * stateless-JWT behaviour); refresh tokens are single-use.
 */
const rotateRefreshToken = async (refreshToken) => {
  if (!refreshToken) throw new ApiError(400, "refreshToken is required");

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const record = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) });
  if (!record || record.revokedAt || record.expiresAt < new Date()) {
    throw new ApiError(401, "Refresh token has been revoked or expired");
  }

  const user = await User.findById(record.userId);
  if (!user || !user.isActive) throw new ApiError(401, "Account is unavailable");

  // Rotate: revoke the old token, issue a new pair.
  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);
  const newPayload = jwt.verify(newRefreshToken, env.jwtRefreshSecret);

  record.revokedAt = new Date();
  record.replacedByTokenHash = hashToken(newRefreshToken);
  await record.save();
  await RefreshToken.create({
    tokenHash: hashToken(newRefreshToken),
    userId: user._id,
    expiresAt: new Date(newPayload.exp * 1000),
  });

  return { accessToken, refreshToken: newRefreshToken, user: publicUser(user) };
};

/**
 * POST /auth/logout — revokes the presented refresh token (idempotent).
 */
const revokeRefreshToken = async (refreshToken) => {
  if (!refreshToken) throw new ApiError(400, "refreshToken is required");
  const record = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) });
  if (record && !record.revokedAt) {
    record.revokedAt = new Date();
    await record.save();
  }
};

/* ------------------------------------------------------------------------- */
/*  Password recovery (forgot / reset)                                        */
/* ------------------------------------------------------------------------- */

const RESET_OTP_LENGTH = 6;
const RESET_OTP_TTL_MS = 10 * 60 * 1000;
const RESET_OTP_MAX_ATTEMPTS = 5;

/**
 * POST /auth/forgot-password — issues a one-time reset OTP.
 * Always returns the same generic response to avoid email enumeration.
 */
const issueResetOtp = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    return { otp: null, expiresAt: null }; // no account — same public response
  }

  const otp = generateOtp();
  user.resetOtpHash = hashOtp(otp);
  user.resetOtpExpiresAt = new Date(Date.now() + RESET_OTP_TTL_MS);
  user.resetOtpAttempts = 0;
  await user.save();
  return { otp, expiresAt: user.resetOtpExpiresAt };
};

/**
 * POST /auth/reset-password — verifies the reset OTP (one-time, expiring) and
 * sets the new password. The OTP is cleared on success, so it cannot be reused.
 */
const resetPasswordWithOtp = async ({ email, otp, newPassword }) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user) throw new ApiError(404, "No account found for this email");

  if (!user.resetOtpHash || !user.resetOtpExpiresAt || user.resetOtpExpiresAt < new Date()) {
    throw new ApiError(400, "Reset OTP has expired — request a new one");
  }
  if (user.resetOtpAttempts >= RESET_OTP_MAX_ATTEMPTS) {
    throw new ApiError(400, "Too many incorrect attempts — request a new OTP");
  }

  const ok = timingSafeEqualHex(user.resetOtpHash, hashOtp(String(otp).trim()));
  if (!ok) {
    user.resetOtpAttempts += 1;
    await user.save();
    throw new ApiError(401, "Invalid OTP");
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  user.resetOtpHash = "";
  user.resetOtpExpiresAt = null;
  user.resetOtpAttempts = 0;
  await user.save();

  // One-time use: any previously issued refresh tokens are dead.
  await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  return user;
};

module.exports = {
  login,
  generateOtp,
  hashOtp,
  issueEmailOtp,
  verifyEmailOtp,
  OTP_LENGTH,
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  issueResetOtp,
  resetPasswordWithOtp,
};

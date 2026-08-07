const Joi = require("joi");
const { password } = require("./common");

/**
 * POST /api/auth/register — School Admin self-signup (pending approval).
 */
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: password().required(),
});

/**
 * POST /api/auth/login — identifier is an email OR a GR number; role may be
 * Title Case ("Super Admin") or lowercase ("student") — normalized in the
 * service.
 */
const loginSchema = Joi.object({
  identifier: Joi.string().required(),
  password: Joi.string().required(),
  role: Joi.string().required(),
});

/**
 * POST /api/auth/register-school — SUPERADMIN-only direct onboarding.
 * Creates a School + first Campus + its first approved Admin.
 */
const registerSchoolSchema = Joi.object({
  schoolName: Joi.string().min(2).required(),
  ownerName: Joi.string().min(2).required(),
  email: Joi.string().email().required(),
  password: password().optional(),
  city: Joi.string().optional(),
  phone: Joi.string().optional(),
  address: Joi.string().optional(),
});

/**
 * POST /api/auth/change-password
 */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: password().required(),
});

/**
 * POST /api/auth/verify-otp
 */
const verifyOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).pattern(/^\d{6}$/).required(),
});

/**
 * POST /api/auth/resend-otp
 */
const resendOtpSchema = Joi.object({
  email: Joi.string().email().required(),
});

/**
 * POST /api/auth/forgot-password — issues a one-time password-reset OTP.
 * Generic response regardless of whether the email exists (no enumeration).
 */
const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

/**
 * POST /api/auth/reset-password — OTP + new password (single use, expiring).
 * Named resetPasswordWithOtpSchema to avoid clashing with the admin-initiated
 * resetPasswordSchema in user.validator.js.
 */
const resetPasswordWithOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).pattern(/^\d{6}$/).required(),
  newPassword: password().required(),
});

/**
 * POST /api/auth/refresh — rotates a refresh token into a fresh pair.
 */
const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

/**
 * POST /api/auth/logout — revokes the presented refresh token (idempotent).
 */
const logoutSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

module.exports = {
  registerSchema,
  loginSchema,
  registerSchoolSchema,
  changePasswordSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordWithOtpSchema,
  refreshSchema,
  logoutSchema,
};

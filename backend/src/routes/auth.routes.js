const express = require("express");
const router = express.Router();
const auth = require("../controllers/auth.controller");
const validate = require("../middlewares/validate.middleware");
const { protect } = require("../middlewares/auth.middleware");
const requireActiveAccess = require("../middlewares/access.middleware");
const { allowRoles } = require("../middlewares/role.middleware");
const {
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
} = require("../validators/auth.validator");
const { updateProfileSchema } = require("../validators/user.validator");

// School Admin self-signup (public) → email verification → pending approval.
router.post("/register", validate(registerSchema), auth.register);
router.post("/verify-otp", validate(verifyOtpSchema), auth.verifyOtp);
router.post("/resend-otp", validate(resendOtpSchema), auth.resendOtp);

// Single shared login for all six roles (public).
router.post("/login", validate(loginSchema), auth.login);

// Password recovery — public, OTP-based (single use, expiring).
router.post("/forgot-password", validate(forgotPasswordSchema), auth.forgotPassword);
router.post("/reset-password", validate(resetPasswordWithOtpSchema), auth.resetPassword);

// Refresh-token rotation + logout — public (they authenticate via the refresh
// token in the body, not the access token).
router.post("/refresh", validate(refreshSchema), auth.refresh);
router.post("/logout", validate(logoutSchema), auth.logout);

// Direct onboarding — SUPERADMIN ONLY. Uses the same DB-backed active-access
// gate as every other protected route (this route lives before the global
// gate, so it must apply requireActiveAccess itself — a suspended or
// temp-password superadmin must not onboard schools).
router.post(
  "/register-school",
  protect,
  requireActiveAccess,
  allowRoles("superadmin"),
  validate(registerSchoolSchema),
  auth.registerSchool
);

router.get("/me", protect, auth.getMe);
router.put("/update-profile", protect, validate(updateProfileSchema), auth.updateProfile);
router.post("/change-password", protect, validate(changePasswordSchema), auth.changePassword);

module.exports = router;

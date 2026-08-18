const express = require("express");
const router = express.Router();

// Public + self-service auth (login, register, OTP verify, change-password…).
// These are mounted BEFORE the active-access gate so pending admins can verify
// their email and users with temporary passwords can change them.
router.use("/auth", require("./auth.routes"));

// Public QR-gate lookup (attendance scanning) — no auth required.
router.use("/public", require("./public.routes"));

// Provider webhooks (1BILL/1LINK payment reconciliation) — authenticated by
// HMAC signature, not JWT.
router.use("/webhooks", require("./webhook.routes"));

// Certificate QR verification — anyone with the hash can verify genuineness.
router.use("/certificates", require("./certificatePublic.routes"));

// Biometric device push listener — devices authenticate via per-device token.
router.use("/biometric", require("./biometricPublic.routes"));

// Everything below requires a valid JWT + active access + tenant scoping.
const { protect } = require("../middlewares/auth.middleware");
const forcePasswordChange = require("../middlewares/forcePasswordChange.middleware");
const requireActiveAccess = require("../middlewares/access.middleware");
const tenant = require("../middlewares/tenant.middleware");
router.use(protect);
router.use(forcePasswordChange);
router.use(requireActiveAccess);
router.use(tenant);

// SuperAdmin platform operations (superadmin-gated inside).
router.use("/admin", require("./admin.routes"));

router.use("/schools", require("./school.routes"));
// Admin school-creation requests (admin submits → superadmin approves).
router.use("/school-requests", require("./schoolRequest.routes"));
router.use("/campuses", require("./campus.routes"));
router.use("/principals", require("./principal.routes"));
router.use("/users", require("./user.routes"));
router.use("/students", require("./student.routes"));
router.use("/teachers", require("./teacher.routes"));
router.use("/parents", require("./parent.routes"));
router.use("/dashboard", require("./dashboard.routes"));
router.use("/idcard", require("./idcard.routes"));
router.use("/classes", require("./class.routes"));
router.use("/timetable", require("./timetable.routes"));
router.use("/attendance", require("./attendance.routes"));
router.use("/exams", require("./exam.routes"));
router.use("/weak-topics", require("./weakTopic.routes"));
router.use("/fees", require("./fee.routes"));
router.use("/content", require("./content.routes"));
router.use("/notices", require("./notice.routes"));
router.use("/homework", require("./homework.routes"));
router.use("/staff", require("./staff.routes"));
router.use("/settings", require("./settings.routes"));
router.use("/messages", require("./message.routes"));
router.use("/lesson-plans", require("./lessonplan.routes"));
router.use("/books", require("./book.routes"));
router.use("/expenses", require("./expense.routes"));
router.use("/payroll", require("./payroll.routes"));
router.use("/finance", require("./finance.routes"));

// ── Commercial upgrade (2026) ────────────────────────────────────────────
router.use("/certificates", require("./certificate.routes"));
router.use("/academics", require("./academics.routes"));
router.use("/biometric", require("./biometric.routes"));

// File uploads (photos, logos → Cloudinary) — authenticated.
router.use("/upload", require("./upload.routes"));

module.exports = router;

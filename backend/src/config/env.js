require("dotenv").config();

/**
 * Centralised environment configuration.
 * Every value has a safe local-development default so `node server.js`
 * works out of the box; production values come from the .env file.
 */
const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/school_management",

  // JWT
  jwtSecret: process.env.JWT_SECRET || "dev_jwt_secret_change_me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev_jwt_refresh_secret_change_me",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",

  // CORS — comma-separated list of allowed origins
  corsOrigins: (process.env.CORS_ORIGINS || "*").split(",").map((s) => s.trim()),

  // Email — nodemailer SMTP (empty host = dev mode, emails are logged)
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: process.env.SMTP_PORT || "587",
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || "School Management <no-reply@school.local>",

  // Cloudinary — image/PDF hosting for ID cards, photos and logos
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  cloudinaryUploadEnabled: process.env.CLOUDINARY_UPLOAD_ENABLED === "true",

  // AI — 2-letter school-code generation (any OpenAI-compatible endpoint)
  aiApiKey: process.env.AI_API_KEY || "",
  aiBaseUrl: (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
  aiModel: process.env.AI_MODEL || "gpt-4o-mini",

  // WhatsApp Business Cloud API — parent notifications (weak-topic reports,
  // fee reminders, bus pickup alerts). Empty = gracefully skipped.
  whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || "",
  whatsappToken: process.env.WHATSAPP_TOKEN || "",

  // Default credentials for accounts created by admins/principals.
  // The plan: every user's default password is "123", told to them by the
  // principal/admin. Configurable so production can tighten it.
  defaultUserPassword: process.env.DEFAULT_USER_PASSWORD || "123",
  forcePasswordChangeOnCreate: process.env.FORCE_PASSWORD_CHANGE_ON_CREATE === "true",

  // ── Commercial upgrade (2026) ────────────────────────────────────────────
  // Public app URL used in certificate QR verification links.
  publicAppUrl: (process.env.PUBLIC_APP_URL || "http://localhost:5173").replace(/\/+$/, ""),
  // Secret mixed into certificate verification hashes.
  certificateHashSecret: process.env.CERTIFICATE_HASH_SECRET || "dev_certificate_secret_change_me",

  // 1BILL / 1LINK automated fee payments (Module 4).
  onebillEnabled: process.env.ONEBILL_ENABLED === "true",
  onebillMerchantId: process.env.ONEBILL_MERCHANT_ID || "",
  onebillSecretKey: process.env.ONEBILL_SECRET_KEY || "",
  onebillBillerCode: process.env.ONEBILL_BILLER_CODE || "0001",
  onebillDevMode: process.env.ONEBILL_DEV_MODE === "true",

  // Biometric attendance (Module 5). BIOMETRIC_DEV_MODE accepts device pushes
  // without registering a device or token — development fallback only.
  biometricDevMode: process.env.BIOMETRIC_DEV_MODE === "true",
  biometricSchoolStartTime: process.env.BIOMETRIC_SCHOOL_START_TIME || "08:00",
};

module.exports = env;

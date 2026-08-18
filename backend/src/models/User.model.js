const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { createSchema } = require("./base");

/**
 * User — a single collection for ALL six roles.
 *
 * superadmin → schoolId: null (platform-level), approvalStatus: approved
 * admin       → created by self-registration (pending approval) or by
 *               superadmin; owns one school, created after approval
 * principal   → one per campus; scoped to their campus
 * teacher     → scoped to their campus
 * student     → campus + class scoped, has a GR number
 * parent      → linked to one or more students (childrenIds)
 *
 * GR numbers (grNumber) are generated per (school, campus) sequence and are
 * globally unique: <SchoolCode><CampusNo><Sequence>.
 */
const userSchema = createSchema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }, // never returned by default
  otpHash: { type: String, select: false },
  otpExpires: { type: Date },
  otpAttempts: { type: Number, default: 0 },
  otpPurpose: { type: String, enum: ["register", "reset", ""] },
  role: {
    type: String,
    enum: ["superadmin", "admin", "principal", "teacher", "student", "parent"],
    required: true,
    index: true,
  },
  // null for superadmin and pending admins; required for everyone else.
  schoolId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "School",
    default: null,
    index: true,
  },
  // Campus scope — set for principal/teacher/student/parent and school admins.
  campusId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Campus",
    default: null,
    index: true,
  },
  // Unique GR identity: <SchoolCode><CampusNo><Sequence>
  grNumber: { type: String, unique: true, sparse: true },
  // Admin self-registration gate: pending until the superadmin approves.
  approvalStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "approved",
    index: true,
  },

  // --- Email verification (admin registration OTP) ---
  emailVerified: { type: Boolean, default: false },
  // Hashed OTP (sha256) — plaintext is never stored.
  emailOtpHash: { type: String, default: "" },
  emailOtpExpiresAt: { type: Date, default: null },
  emailOtpAttempts: { type: Number, default: 0 },

  // --- Password recovery (forgot/reset) ---
  resetOtpHash: { type: String, default: "" },
  resetOtpExpiresAt: { type: Date, default: null },
  resetOtpAttempts: { type: Number, default: 0 },

  // --- Soft delete ---
  deletedAt: { type: Date, default: null, index: true },

  // --- Shared ---

  // --- Student fields ---
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  admissionDate: { type: Date },

  // --- Teacher / principal fields ---
  employeeNo: { type: String, trim: true },
  subject: { type: String, trim: true },
  classIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Class" }],
  department: { type: String, trim: true, default: "" },
  designation: { type: String, trim: true, default: "" },

  // --- Parent fields ---
  childrenIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  occupation: { type: String, trim: true, default: "" },

  // --- Shared ---
  phone: { type: String, trim: true, default: "" },
  photoUrl: { type: String, default: "" },
  qrCode: { type: String, unique: true, sparse: true }, // QR identity string
  isActive: { type: Boolean, default: true },
  // Temporary credentials issued by admins must be changed on first login.
  mustChangePassword: { type: Boolean, default: false },

  // --- Commercial upgrade fields (additive) ---
  // Biometric device fingerprint (ZKTeco user id / enrollment id) — sparse so
  // non-students can remain null.
  biometricId: { type: String, trim: true, sparse: true, unique: true, index: true },
  // Current academic session label, e.g. "2026-2027".
  academicYear: { type: String, trim: true, default: "" },
  // Promotion state for the session-end wizard.
  promotionStatus: {
    type: String,
    enum: ["", "pending", "promoted", "repeater"],
    default: "",
  },
  // Individually-assigned scholarships / concessions (Module 3).
  concessions: [
    {
      ruleCode: { type: String, trim: true },
      label: { type: String, trim: true, default: "" },
      discountType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
      value: { type: Number, default: 0 },
      startDate: { type: Date, default: null },
      endDate: { type: Date, default: null },
      isActive: { type: Boolean, default: true },
      assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    },
  ],
});

// Unique email per school. Partial filter so pending admins (schoolId null)
// with distinct emails do not collide.
userSchema.index(
  { schoolId: 1, email: 1 },
  { unique: true, partialFilterExpression: { schoolId: { $type: "objectId" } } }
);

// Pending/rejected admins and superadmins have schoolId null — their email
// must still be globally unique (closes the concurrent-registration race).
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { schoolId: null } }
);

// Hash password on change only.
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Soft delete: every find/findOne automatically excludes deleted records, so
// no controller can accidentally read, log in or mutate a deleted account.
userSchema.pre(["find", "findOne"], function () {
  this.where({ deletedAt: null });
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);

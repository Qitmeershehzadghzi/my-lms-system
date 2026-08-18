const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * AuditLog — append-only record of every sensitive operation across the ERP.
 * Stores before/after values for change tracking, the acting user, tenant
 * scope, and IP/device metadata where available. Never mutated after creation.
 */
const auditLogSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", default: null, index: true },

  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  userRole: { type: String, trim: true, default: "" },

  // Categorisation
  module: { type: String, trim: true, default: "" }, // e.g. "certificates", "academics", "payments", "biometric"
  action: { type: String, trim: true, required: true, index: true }, // e.g. "certificates.issue"
  description: { type: String, trim: true, default: "" },

  // Affected record
  targetType: { type: String, trim: true, default: "" },
  targetId: { type: String, trim: true, default: "", index: true },

  // Change tracking (JSON-safe; never include passwords / tokens / secrets)
  before: { type: mongoose.Schema.Types.Mixed, default: null },
  after: { type: mongoose.Schema.Types.Mixed, default: null },

  // Request metadata where available
  ip: { type: String, trim: true, default: "" },
  userAgent: { type: String, trim: true, default: "" },
  meta: { type: mongoose.Schema.Types.Mixed, default: null },
});

// Common analytical + tenant-isolation lookups.
auditLogSchema.index({ schoolId: 1, createdAt: -1 });
auditLogSchema.index({ schoolId: 1, module: 1, createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);

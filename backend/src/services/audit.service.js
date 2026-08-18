const AuditLog = require("../models/AuditLog");

/**
 * AUDIT SERVICE — centralised, non-throwing audit log writer.
 *
 * Usage (controllers):
 *   await audit.log(req, {
 *     module: "certificates",
 *     action: "certificates.issue",
 *     targetType: "LeavingCertificate",
 *     targetId: certificate.id,
 *     after: { certificateNumber, studentId },
 *   });
 *
 * `log` never throws — a failed audit write must never take down a financial
 * or academic operation.
 */
const log = async (
  req,
  { module = "", action, description = "", targetType = "", targetId = "", before = null, after = null, meta = null }
) => {
  try {
    const entry = {
      schoolId: req?.tenantFilter?.schoolId || req?.user?.schoolId || null,
      campusId: req?.tenantFilter?.campusId || req?.user?.campusId || null,
      userId: req?.user?.id || null,
      userRole: req?.user?.role || "",
      module,
      action,
      description,
      targetType,
      targetId: targetId ? String(targetId) : "",
      before: sanitize(before),
      after: sanitize(after),
      ip: req?.ip || req?.socket?.remoteAddress || "",
      userAgent: (req?.headers && req.headers["user-agent"]) || "",
      meta: sanitize(meta),
    };

    await AuditLog.create(entry);
  } catch (err) {
    // Fail-open: audit must never break the main operation.
    // eslint-disable-next-line no-console
    console.warn(`[audit] failed to write log for ${action}: ${err.message}`);
  }
};

/**
 * Deep-strips secrets before persistence (passwords, tokens, hashes, keys).
 */
const sanitize = (value) => {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (/password|token|secret|hash|otp|authorization/i.test(k)) continue;
      out[k] = sanitize(v);
    }
    return out;
  }
  return value;
};

module.exports = { log, sanitize };

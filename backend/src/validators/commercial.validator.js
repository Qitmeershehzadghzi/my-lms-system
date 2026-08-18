const Joi = require("joi");
const { objectId } = require("./common");

// ── Module 1 — Certificates ────────────────────────────────────────────────

const issueCertificateSchema = Joi.object({
  studentId: objectId().required(),
  certificateType: Joi.string().valid("leaving", "character").default("leaving"),
  leavingDate: Joi.date().required(),
  reasonForLeaving: Joi.string().min(3).max(500).required(),
  conduct: Joi.string().max(200).optional(),
  // Force-issue even when clearance is not met (audit-logged).
  forceIssue: Joi.boolean().default(false),
});

// ── Module 2 — Session-end bulk promotion ──────────────────────────────────

const promoteBulkSchema = Joi.object({
  sourceClassId: objectId().required(),
  sourceSection: Joi.string().allow("").optional(),
  destinationClassId: objectId().optional(),
  destinationSection: Joi.string().allow("").optional(),
  academicYear: Joi.string().required(),
  studentIds: Joi.array().items(objectId()).min(1).required(),
  promotionType: Joi.string().valid("promoted", "repeater").default("promoted"),
  campusId: objectId().optional(),
});

// ── Module 4 — Provider webhooks ───────────────────────────────────────────

// Webhook payloads vary by provider; validate the normalized fields only.
const onebillPaymentSchema = Joi.object({
  consumerNumber: Joi.string().required(),
  amount: Joi.number().positive().required(),
  transactionRef: Joi.string().optional().allow(""),
  paymentMode: Joi.string().optional().allow(""),
  responseCode: Joi.string().optional().allow(""),
  paymentDate: Joi.date().optional(),
  idempotencyKey: Joi.string().optional().allow(""),
}).unknown(true);

// ── Module 5 — Biometric devices & ADMS push ───────────────────────────────

const biometricDeviceSchema = Joi.object({
  deviceId: Joi.string().required(),
  name: Joi.string().min(2).max(120).required(),
  ipAddress: Joi.string().optional().allow(""),
  port: Joi.number().integer().min(1).max(65535).optional(),
  location: Joi.string().optional().allow(""),
  protocol: Joi.string().valid("adms", "zkteco-tcp", "zkteco-http", "custom").default("adms"),
  authToken: Joi.string().optional().allow(""),
  config: Joi.object().optional(),
  campusId: objectId().optional(),
  isActive: Joi.boolean().optional(),
});

const admsPushSchema = Joi.object({
  deviceId: Joi.string().required(),
  // Either a single punch or a batch.
  biometricId: Joi.string().optional(),
  timestamp: Joi.date().optional(),
  status: Joi.string().valid("present", "absent", "late", "leave").optional(),
  punches: Joi.array()
    .items(
      Joi.object({
        biometricId: Joi.string().required(),
        timestamp: Joi.date().required(),
        status: Joi.string().valid("present", "absent", "late", "leave").optional(),
      })
    )
    .optional(),
}).xor("biometricId", "punches");

const processAbsencesSchema = Joi.object({
  date: Joi.date().optional(),
  schoolStartTime: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
  campusId: objectId().optional(),
});

// ── Module 3 — Concessions ─────────────────────────────────────────────────

const assignConcessionSchema = Joi.object({
  studentId: objectId().required(),
  ruleCode: Joi.string().max(60).optional(),
  label: Joi.string().max(120).optional(),
  discountType: Joi.string().valid("percentage", "fixed").required(),
  value: Joi.number().positive().max(100000000).required(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  isActive: Joi.boolean().optional(),
});

const discountRuleSchema = Joi.object({
  code: Joi.string().max(60).required(),
  label: Joi.string().max(120).optional(),
  discountType: Joi.string().valid("percentage", "fixed").required(),
  value: Joi.number().positive().required(),
  priority: Joi.number().integer().optional(),
  appliesTo: Joi.string().valid("all", "siblings", "staffChildren", "merit", "custom").optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  issueCertificateSchema,
  promoteBulkSchema,
  onebillPaymentSchema,
  biometricDeviceSchema,
  admsPushSchema,
  processAbsencesSchema,
  assignConcessionSchema,
  discountRuleSchema,
};

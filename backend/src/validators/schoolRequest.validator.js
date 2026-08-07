const Joi = require("joi");
const { phone } = require("./common");

/**
 * POST /api/school-requests — Admin submits a school-creation request.
 * Same shape as createSchoolSchema; the School is only created on approval.
 */
const createSchoolRequestSchema = Joi.object({
  schoolName: Joi.string().min(2).max(150).required(),
  address: Joi.string().optional().allow(""),
  city: Joi.string().optional().allow(""),
  contactEmail: Joi.string().email().optional(),
  contactPhone: phone().optional(),
  tagline: Joi.string().optional().allow(""),
});

/**
 * POST /api/school-requests/:id/reject — reason is optional.
 */
const rejectSchoolRequestSchema = Joi.object({
  reason: Joi.string().max(500).optional().allow(""),
});

module.exports = { createSchoolRequestSchema, rejectSchoolRequestSchema };

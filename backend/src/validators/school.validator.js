const Joi = require("joi");
const { objectId, phone } = require("./common");

/**
 * POST /api/schools — approved Admin creates their school (code auto-generated).
 */
const createSchoolSchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  address: Joi.string().optional().allow(""),
  city: Joi.string().optional().allow(""),
  contactEmail: Joi.string().email().optional(),
  contactPhone: phone().optional(),
  tagline: Joi.string().optional().allow(""),
  logoUrl: Joi.string().optional().allow(""),
});

const updateSchoolSchema = Joi.object({
  name: Joi.string().min(2).max(150).optional(),
  address: Joi.string().optional().allow(""),
  city: Joi.string().optional().allow(""),
  contactEmail: Joi.string().email().optional(),
  contactPhone: phone().optional(),
  tagline: Joi.string().optional().allow(""),
  logoUrl: Joi.string().optional().allow(""),
  isActive: Joi.boolean().optional(),
});

/**
 * POST /api/schools/:schoolId/campuses
 */
const createCampusSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  location: Joi.string().optional().allow(""),
});

const updateCampusSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  location: Joi.string().optional().allow(""),
  isActive: Joi.boolean().optional(),
});

/**
 * POST /api/schools/:schoolId/principals
 */
const createPrincipalSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).optional(),
  // SuperAdmin only — the school this principal should belong to.
  schoolId: objectId().optional(),
  campusId: objectId().required(),
  phone: phone().optional(),
  department: Joi.string().optional().allow(""),
  designation: Joi.string().optional().allow(""),
});

/**
 * PUT /api/principals/:id — profile + campus transfer.
 * campusId is optional here; when present the controller validates that it
 * belongs to the same school and regenerates the GR number.
 */
const updatePrincipalSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
  campusId: objectId().optional(),
  department: Joi.string().optional().allow(""),
  designation: Joi.string().optional().allow(""),
});

module.exports = {
  createSchoolSchema,
  updateSchoolSchema,
  createCampusSchema,
  updateCampusSchema,
  createPrincipalSchema,
  updatePrincipalSchema,
};

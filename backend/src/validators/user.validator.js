const Joi = require("joi");
const { objectId, password, phone } = require("./common");

const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: password().optional(),
  role: Joi.string().valid("admin", "principal", "teacher").required(),
  // SuperAdmin only — the school this user should belong to.
  schoolId: objectId().optional(),
  campusId: objectId().optional(),
  subject: Joi.string().optional(),
  employeeNo: Joi.string().optional(),
  classIds: Joi.array().items(objectId()).optional(),
  phone: phone().optional(),
  department: Joi.string().optional(),
  designation: Joi.string().optional(),
});

const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
  subject: Joi.string().optional(),
  employeeNo: Joi.string().optional(),
  classIds: Joi.array().items(objectId()).optional(),
  department: Joi.string().optional(),
  designation: Joi.string().optional(),
  campusId: objectId().optional(),
  isActive: Joi.boolean().optional(),
});

const createParentSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
  password: password().optional(),
  occupation: Joi.string().optional(),
  campusId: objectId().optional(),
});

const updateParentSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
  occupation: Joi.string().optional(),
  status: Joi.string().valid("active", "inactive").optional(),
  childrenIds: Joi.array().items(objectId()).optional(),
});

const createStudentSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(3).optional().allow(""),
  phone: phone().optional().allow(""),
  classId: objectId().optional().allow(null, ""),
  guardian: Joi.string().optional().allow(""),
  parentEmail: Joi.string().email().optional().allow(""),
  parentPhone: phone().optional().allow(""),
  parentId: objectId().optional().allow(null, ""),
  campusId: objectId().optional().allow(null, ""),
  status: Joi.string().valid("active", "inactive").optional(),
});

const updateStudentSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional().allow(""),
  classId: objectId().optional().allow(null, ""),
  campusId: objectId().optional().allow(null, ""),
  parentId: objectId().optional().allow(null, ""),
  guardian: Joi.string().optional().allow(""),
  status: Joi.string().valid("active", "inactive").optional(),
});

const createTeacherSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(3).optional().allow(""),
  phone: phone().optional().allow(""),
  employeeNo: Joi.string().optional().allow(""),
  subject: Joi.string().optional().allow(""),
  classIds: Joi.array().items(objectId()).optional(),
  campusId: objectId().optional().allow(null, ""),
  status: Joi.string().valid("active", "inactive").optional(),
});

const updateTeacherSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
  employeeNo: Joi.string().optional(),
  subject: Joi.string().optional(),
  classIds: Joi.array().items(objectId()).optional(),
  department: Joi.string().optional(),
  designation: Joi.string().optional(),
  campusId: objectId().optional(),
  isActive: Joi.boolean().optional(),
});

/**
 * PUT /api/auth/update-profile
 */
const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: phone().optional(),
});

/**
 * PUT /api/:role/:id/reset-password — admin-initiated password reset.
 * An explicit new password is optional; when absent the system generates a
 * secure temporary one.
 */
const resetPasswordSchema = Joi.object({
  password: password().optional(),
});

/**
 * PUT /api/:role/:id/status — suspend / activate a user.
 */
const statusSchema = Joi.object({
  status: Joi.string().valid("active", "inactive").required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  createParentSchema,
  updateParentSchema,
  createStudentSchema,
  updateStudentSchema,
  createTeacherSchema,
  updateTeacherSchema,
  updateProfileSchema,
  resetPasswordSchema,
  statusSchema,
};

const Joi = require("joi");
const { objectId } = require("./common");

/**
 * POST /api/admin/approve — approve a pending School Admin.
 */
const approveAdminSchema = Joi.object({
  userId: objectId().required(),
});

/**
 * POST /api/admin/reject — reject a pending School Admin.
 */
const rejectAdminSchema = Joi.object({
  userId: objectId().required(),
});

module.exports = { approveAdminSchema, rejectAdminSchema };

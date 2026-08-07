const { createSchema } = require("./base");

/**
 * RoleMaster — the central registry of the six system roles.
 *
 * Each role declares which roles it IMPLICITLY inherits so that permissions
 * flow down the chain (e.g. a Principal implicitly has Teacher permissions;
 * a SuperAdmin implicitly has every role's permissions). The role middleware
 * reads this registry at runtime.
 *
 * Seeded by scripts/seedSuperAdmin.js.
 */
const roleMasterSchema = createSchema({
  name: { type: String, required: true, unique: true }, // e.g. "principal"
  title: { type: String, required: true }, // e.g. "Principal"
  description: { type: String, default: "" },
  // Roles this role implicitly inherits, e.g. principal → ["teacher"].
  implicitRoles: { type: [String], default: [] },
  isSystem: { type: Boolean, default: true },
});

module.exports = require("mongoose").model("RoleMaster", roleMasterSchema);

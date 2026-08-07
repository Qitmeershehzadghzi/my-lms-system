/**
 * Role normalization utilities.
 *
 * The DB stores lowercase role strings ONLY:
 *   ["superadmin", "admin", "principal", "teacher", "student", "parent"]
 *
 * The Admin Panel sends Title Case labels ("Super Admin", "Admin", "Principal")
 * and the portals send lowercase ("student", "teacher", "parent"). This module
 * converts bidirectionally and is applied on every login/create/update.
 */

const INTERNAL_ROLES = ["superadmin", "admin", "principal", "teacher", "student", "parent"];

const titleToInternal = {
  superadmin: "superadmin",
  "super admin": "superadmin",
  admin: "admin",
  principal: "principal",
  teacher: "teacher",
  student: "student",
  parent: "parent",
};

const internalToTitle = {
  superadmin: "Super Admin",
  admin: "Admin",
  principal: "Principal",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent",
};

/**
 * Accepts any reasonable role spelling/casing and returns the canonical
 * lowercase internal role, or null if it is not a known role.
 *
 * @param {string} role
 * @returns {string|null}
 */
const normalizeRole = (role) => {
  if (!role) return null;
  const raw = String(role).trim().toLowerCase();
  // Exact match first (e.g. "superadmin", "admin").
  if (titleToInternal[raw]) return titleToInternal[raw];
  // Then normalized keys (e.g. "super admin", "Super-Admin").
  const key = raw.replace(/[_-]+/g, " ");
  return titleToInternal[key] || null;
};

/** Alias kept for clarity in controllers. */
const toInternalRole = normalizeRole;

/** Title Case label for display in the Admin Panel. */
const toTitleCaseRole = (internalRole) => {
  return internalToTitle[internalRole] || internalRole;
};

const isValidRole = (role) => INTERNAL_ROLES.includes(normalizeRole(role));

module.exports = {
  INTERNAL_ROLES,
  normalizeRole,
  toInternalRole,
  toTitleCaseRole,
  isValidRole,
};

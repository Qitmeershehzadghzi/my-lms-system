// The admin-panel mock API uses Title Case roles with spaces: "Super Admin", "Admin", "Principal"
// The frontend mock API uses lowercase roles: "student", "teacher", "parent"
// The database stores ONE canonical lowercase-no-space form for every role.
// These helpers convert between the canonical form and whatever a given client expects.

const CANONICAL_ROLES = ["superadmin", "admin", "principal", "teacher", "student", "parent", "staff"];

// Converts any incoming role string ("Super Admin", "SUPERADMIN", "super_admin", etc.)
// into the canonical lowercase-no-space form used in the database.
const normalizeRole = (role = "") => {
  const normalized = role.toString().trim().toLowerCase().replace(/[\s_-]+/g, "");
  return CANONICAL_ROLES.includes(normalized) ? normalized : normalized;
};

// Converts a canonical role back into the Title Case + space format the admin-panel expects.
const toAdminPanelRole = (role) => {
  const map = {
    superadmin: "Super Admin",
    admin: "Admin",
    principal: "Principal",
  };
  return map[role] || role;
};

// Converts a canonical role into the lowercase format the student/teacher/parent frontend expects.
const toFrontendRole = (role) => role; // already lowercase, no change needed

module.exports = { normalizeRole, toAdminPanelRole, toFrontendRole, CANONICAL_ROLES };

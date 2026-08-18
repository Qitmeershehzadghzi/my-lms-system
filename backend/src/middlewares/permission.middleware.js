const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * PERMISSION MIDDLEWARE — named permissions layered on top of the existing
 * role-based RBAC (allowRoles). The matrix is role → permission set, with
 * superadmin implicitly granted everything. Routes use BOTH:
 *   allowRoles("admin", "principal") AND requirePermission("certificates.issue")
 *
 * This keeps one source of truth for permission names while preserving the
 * hierarchical role model already in the system.
 */
const PERMISSIONS = {
  certificates_view: "certificates.view",
  certificates_issue: "certificates.issue",
  certificates_clearance: "certificates.clearance",
  academics_promote: "academics.promote",
  fees_manage_concessions: "fees.manage_concessions",
  fees_view_payments: "fees.view_payments",
  payments_manage: "payments.manage",
  biometric_manage: "biometric.manage",
  attendance_manage: "attendance.manage",
  audit_view: "audit.view",
};

const ROLE_PERMISSIONS = {
  superadmin: Object.values(PERMISSIONS),
  admin: [
    PERMISSIONS.certificates_view,
    PERMISSIONS.certificates_issue,
    PERMISSIONS.certificates_clearance,
    PERMISSIONS.academics_promote,
    PERMISSIONS.fees_manage_concessions,
    PERMISSIONS.fees_view_payments,
    PERMISSIONS.payments_manage,
    PERMISSIONS.biometric_manage,
    PERMISSIONS.attendance_manage,
    PERMISSIONS.audit_view,
  ],
  principal: [
    PERMISSIONS.certificates_view,
    PERMISSIONS.certificates_issue,
    PERMISSIONS.certificates_clearance,
    PERMISSIONS.academics_promote,
    PERMISSIONS.fees_manage_concessions,
    PERMISSIONS.fees_view_payments,
    PERMISSIONS.payments_manage,
    PERMISSIONS.biometric_manage,
    PERMISSIONS.attendance_manage,
    PERMISSIONS.audit_view,
  ],
  teacher: [PERMISSIONS.certificates_view, PERMISSIONS.attendance_manage, PERMISSIONS.fees_view_payments],
  student: [],
  parent: [PERMISSIONS.certificates_view, PERMISSIONS.fees_view_payments],
};

const hasPermission = (role, permission) => {
  if (!role || !permission) return false;
  if (role === "superadmin") return true;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
};

/**
 * requirePermission(...perms) — rejects when the caller's role is missing any
 * of the requested permissions.
 */
const requirePermission = (...perms) =>
  asyncHandler(async (req, res, next) => {
    if (!req.user || !perms.some((p) => hasPermission(req.user.role, p))) {
      throw new ApiError(403, "Access denied — missing required permission");
    }
    next();
  });

module.exports = { PERMISSIONS, ROLE_PERMISSIONS, hasPermission, requirePermission };

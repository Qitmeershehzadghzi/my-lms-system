const ApiError = require("../utils/apiError");

/**
 * Resolves the tenant (school + campus) a WRITE should target, hardening every
 * create/update endpoint against cross-tenant injection.
 *
 * SECURITY: the schoolId may NEVER come from the request body for regular
 * users — a newly registered admin with no school could otherwise write
 * records into ANY other school by passing `schoolId` in the payload. The
 * rules are:
 *
 *  - superadmin: schoolId from body / X-Tenant-School-Id header / query
 *    (they may act on behalf of any tenant; one source must be present).
 *  - everyone else: schoolId comes ONLY from the authenticated user's own
 *    tenant context. If the account has no school yet, the write is refused
 *    with a clear 400 instead of silently landing in another school.
 *
 * campusId is resolved with the SAME precedence as the legacy code it replaces
 * (`req.user.campusId || campusId || req.body.campusId`): a regular user's OWN
 * campus always wins, so a principal/teacher can never target another campus
 * (or a campus of another school) by passing one in the payload. Only
 * superadmin may address any campus explicitly.
 *
 * @param {import("express").Request} req
 * @param {string} [campusId] - campusId resolved from route params, if any.
 * @returns {{ schoolId: string, campusId: string|null }}
 */
const resolveTenantTarget = (req, campusId) => {
  const isSuper = req.user?.role === "superadmin";

  if (isSuper) {
    const schoolId =
      req.body.schoolId ||
      req.headers?.["x-tenant-school-id"] ||
      req.query?.schoolId ||
      null;
    if (!schoolId) {
      throw new ApiError(400, "schoolId is required for this action");
    }
    return { schoolId, campusId: campusId || req.body.campusId || req.tenantCampusId || null };
  }

  if (!req.user.schoolId) {
    throw new ApiError(400, "No school context — create or join a school first");
  }
  return {
    schoolId: req.user.schoolId,
    // Own campus takes precedence (same as legacy behavior) — a caller-supplied
    // campusId may only fill in when the user has no campus of their own.
    campusId: req.user.campusId || campusId || req.tenantCampusId || null,
  };
};

module.exports = { resolveTenantTarget };

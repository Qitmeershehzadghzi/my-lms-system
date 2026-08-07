const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const RoleMaster = require("../models/RoleMaster");

/**
 * Hierarchical RBAC — permissions flow down the chain, mirroring the
 * RoleMaster definitions seeded into the DB:
 *
 *   superadmin → implicitly admin, principal, teacher, student, parent
 *   admin       → implicitly principal, teacher
 *   principal   → implicitly teacher
 *
 * The implicit map is loaded from RoleMaster (the central role registry) once
 * and cached; a safe fallback keeps the server working even if seeding has
 * not run yet.
 */
const FALLBACK_IMPLICIT = {
  superadmin: ["admin", "principal", "teacher", "student", "parent"],
  admin: ["principal", "teacher"],
  principal: ["teacher"],
  teacher: [],
  student: [],
  parent: [],
};

let implicitCache = null;
let loadPromise = null;

const loadImplicitMap = async () => {
  if (implicitCache) return implicitCache;
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const roles = await RoleMaster.find({}).lean();
        if (!roles.length) return FALLBACK_IMPLICIT;
        const map = {};
        for (const r of roles) map[r.name] = r.implicitRoles || [];
        return map;
      } catch {
        return FALLBACK_IMPLICIT;
      }
    })();
  }
  implicitCache = await loadPromise;
  return implicitCache;
};

const hasRoleAccess = (userRole, allowedRoles) => {
  if (!userRole) return false;
  if (allowedRoles.includes(userRole)) return true;
  const implicit = implicitCache && implicitCache[userRole];
  if (implicit && implicit.some((r) => allowedRoles.includes(r))) return true;
  return false;
};

/**
 * allowRoles(...) — rejects requests whose JWT role (or implicitly inherited
 * role) is not in the allowed list.
 *
 * asyncHandler wraps the middleware so thrown ApiErrors reach the centralized
 * error handler (Express 4 does not catch async rejections on its own).
 *
 * Usage: router.post("/", allowRoles("admin", "principal"), handler)
 */
const allowRoles = (...allowedRoles) =>
  asyncHandler(async (req, res, next) => {
    await loadImplicitMap();
    if (!req.user || !hasRoleAccess(req.user.role, allowedRoles)) {
      throw new ApiError(403, "Access denied — insufficient permissions");
    }
    next();
  });

module.exports = { allowRoles, hasRoleAccess };

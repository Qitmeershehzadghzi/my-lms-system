/**
 * tenant — scopes every request to the tenant (school) and campus carried in
 * the verified JWT. Enforcement of strict data isolation:
 *
 * - superadmin → platform level, NO scoping (tenantFilter = {})
 * - admin       → forced into their school's scope
 * - principal   → forced into their school AND campus scope
 * - teacher     → forced into their school AND campus scope
 * - student     → forced into their school (self-scoping enforced in controllers)
 * - parent      → forced into their school (children-scoping in controllers)
 *
 * schoolId / campusId are NEVER read from the request body or query params —
 * only from the JWT.
 */
const tenant = (req, res, next) => {
  const user = req.user;
  if (!user) return next();

  if (user.role === "superadmin") {
    req.tenantFilter = {};
    return next();
  }

  const filter = user.schoolId ? { schoolId: user.schoolId } : {};

  if ((user.role === "principal" || user.role === "teacher") && user.campusId) {
    filter.campusId = user.campusId;
  }

  req.tenantFilter = filter;
  next();
};

module.exports = tenant;

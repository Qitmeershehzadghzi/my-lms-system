/**
 * tenant — scopes every request to the tenant (school) and campus carried in
 * the verified JWT (or x-tenant-school-id header for superadmin).
 *
 * SECURITY: a non-superadmin whose account has NO school yet (e.g. a newly
 * approved admin that has not created a school) must NOT see any data. An
 * empty filter ({}) would match EVERY tenant's documents — the classic
 * cross-tenant data leak. We instead use an impossible filter ({ _id: null })
 * so every scoped query returns zero rows until a school is created.
 */
const tenant = (req, res, next) => {
  const user = req.user;
  if (!user) return next();

  if (user.role === "superadmin") {
    const targetSchoolId = req.headers["x-tenant-school-id"] || req.query?.schoolId;
    req.tenantFilter = targetSchoolId ? { schoolId: targetSchoolId } : {};
    return next();
  }

  // NO_SCHOOL_GUARD: never fall back to an unscoped filter.
  const filter = user.schoolId ? { schoolId: user.schoolId } : { _id: null };

  if ((user.role === "principal" || user.role === "teacher") && user.campusId) {
    filter.campusId = user.campusId;
  }

  req.tenantFilter = filter;
  next();
};

module.exports = tenant;

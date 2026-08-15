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
const Campus = require("../models/Campus");

const tenant = async (req, res, next) => {
  const user = req.user;
  if (!user) return next();

  try {
    if (user.role === "superadmin") {
      const targetSchoolId = req.headers["x-tenant-school-id"] || req.query?.schoolId;
      req.tenantFilter = targetSchoolId ? { schoolId: targetSchoolId } : {};

      // Pre-resolve the first campus for superadmin acting on behalf of a school
      if (targetSchoolId) {
        const firstCampus = await Campus.findOne({ schoolId: targetSchoolId }).sort({ campusNo: 1 });
        req.tenantCampusId = firstCampus ? firstCampus._id.toString() : null;
      }
      return next();
    }

    // NO_SCHOOL_GUARD: never fall back to an unscoped filter.
    const filter = user.schoolId ? { schoolId: user.schoolId } : { _id: null };

    if ((user.role === "principal" || user.role === "teacher") && user.campusId) {
      filter.campusId = user.campusId;
    }

    req.tenantFilter = filter;

    // Pre-resolve the default campus for regular users
    if (user.schoolId) {
      if (user.campusId) {
        req.tenantCampusId = user.campusId.toString();
      } else {
        const firstCampus = await Campus.findOne({ schoolId: user.schoolId }).sort({ campusNo: 1 });
        req.tenantCampusId = firstCampus ? firstCampus._id.toString() : null;
      }
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = tenant;

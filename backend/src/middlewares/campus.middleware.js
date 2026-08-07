const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * loadCampus — resolves `:campusId` and validates it against the caller's
 * tenant scope. Attaches the campus document to `req.campus`.
 *
 * Rules:
 * - superadmin may address any campus.
 * - admin may only address campuses of their own school.
 * - principal / teacher may only address their OWN campus.
 */
const loadCampus = asyncHandler(async (req, res, next) => {
  const campus = await Campus.findById(req.params.campusId);
  if (!campus) throw new ApiError(404, "Campus not found");

  if (req.user.role === "superadmin") {
    req.campus = campus;
    return next();
  }

  if (!req.user.schoolId || campus.schoolId.toString() !== req.user.schoolId) {
    throw new ApiError(403, "Access denied — campus is outside your school");
  }

  if (
    (req.user.role === "principal" || req.user.role === "teacher") &&
    req.user.campusId &&
    campus._id.toString() !== req.user.campusId
  ) {
    throw new ApiError(403, "Access denied — you can only manage your own campus");
  }

  req.campus = campus;
  next();
});

module.exports = { loadCampus };

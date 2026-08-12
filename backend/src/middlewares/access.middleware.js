const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * requireActiveAccess — the second gate after `protect`.
 *
 * Unlike a pure JWT-claim check, this reads the CURRENT account state from the
 * DB (one indexed query per request), so the following take effect IMMEDIATELY
 * without waiting for token expiry:
 *
 * - suspended accounts (isActive: false) are blocked on the spot
 * - pending/rejected admins may ONLY use the auth routes (mounted before this
 *   middleware) — everything else is blocked until the superadmin approves
 * - users with mustChangePassword=true may ONLY change their password until
 *   they do (auth routes include /auth/change-password)
 *
 * Once the password is changed / approval is granted, the client receives a
 * fresh token (with the cleared flags) from login / change-password.
 */
const requireActiveAccess = asyncHandler(async (req, res, next) => {
  if (!req.user || !req.user.id) throw new ApiError(401, "Not authenticated");

  const user = await User.findById(req.user.id).select("isActive approvalStatus mustChangePassword schoolId campusId");
  if (!user) throw new ApiError(401, "Account no longer exists");

  if (!user.isActive) {
    throw new ApiError(403, "Account is suspended — contact your administrator");
  }
  if (user.approvalStatus === "pending") {
    throw new ApiError(403, "Account is pending approval by the platform administrator");
  }
  if (user.approvalStatus === "rejected") {
    throw new ApiError(403, "Account was rejected. Contact the platform administrator");
  }
  if (user.mustChangePassword) {
    throw new ApiError(403, "You must change your temporary password before continuing");
  }

  // STALE-TOKEN GUARD: the tenant context in the JWT can become outdated (e.g.
  // a school was just created/approved for this admin). Refresh schoolId and
  // campusId from the DB so every request is scoped to the CURRENT tenant —
  // never the possibly-null values stamped into an old access token.
  req.user.schoolId = user.schoolId ? user.schoolId.toString() : null;
  req.user.campusId = user.campusId ? user.campusId.toString() : null;

  next();
});

module.exports = requireActiveAccess;

const ApiError = require("../utils/apiError");

// Always pass canonical lowercase role names here: "superadmin", "admin", "principal",
// "teacher", "student", "parent", "staff" — req.user.role is always canonical
// since it comes straight from the JWT payload set at login.
const restrictTo = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    throw new ApiError(403, "Access denied — insufficient permissions");
  }
  next();
};

module.exports = { restrictTo };

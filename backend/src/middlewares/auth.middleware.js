const jwt = require("jsonwebtoken");
const ApiError = require("../utils/apiError");
const env = require("../config/env");
const asyncHandler = require("../utils/asyncHandler");

/**
 * protect — verifies the Bearer JWT and attaches the verified payload to
 * req.user = { id, role, schoolId, campusId, name, email }.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    throw new ApiError(401, "Not authenticated — token missing");
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded || !decoded.id || !decoded.role) {
      throw new ApiError(401, "Invalid token payload");
    }
    req.user = decoded;
    next();
  } catch (err) {
    throw new ApiError(401, "Invalid or expired token");
  }
});

module.exports = { protect };

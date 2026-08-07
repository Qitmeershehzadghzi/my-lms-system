const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

/**
 * Access token — sent with every authenticated request.
 * Payload: { id, role, schoolId, campusId, name, email, approvalStatus, mustChangePassword }
 * The tenant context (schoolId + campusId) is embedded in the token so every
 * request can be scoped without hitting the database. approvalStatus and
 * mustChangePassword are embedded so middleware can gate access without a DB hit.
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      schoolId: user.schoolId ? user.schoolId.toString() : null,
      campusId: user.campusId ? user.campusId.toString() : null,
      name: user.name,
      email: user.email,
      approvalStatus: user.approvalStatus || "approved",
      mustChangePassword: user.mustChangePassword || false,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
};

/**
 * Refresh token — long-lived, persisted (hashed), revocable and rotating.
 * A random `jti` nonce guarantees every issued token is unique — without it,
 * two tokens signed within the same second for the same user would be byte-
 * identical (same payload + iat), collide on the RefreshToken.tokenHash unique
 * index, and break login followed by token re-issue (e.g. school creation).
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), jti: crypto.randomBytes(16).toString("hex") },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
};

module.exports = { generateAccessToken, generateRefreshToken };

const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * RefreshToken — persisted, revocable, rotating refresh tokens.
 *
 * - `tokenHash` stores only a sha256 hash of the JWT (never the token itself)
 * - `revokedAt` enables logout + rotation (old token dies, new one chained)
 * - a TTL index auto-purges expired documents
 */
const refreshTokenSchema = createSchema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  // When rotation happens, the new token hash links back to the old one.
  replacedByTokenHash: { type: String, default: null },
});

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);

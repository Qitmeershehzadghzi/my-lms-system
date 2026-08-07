const crypto = require("crypto");

/**
 * Generates a random unique string to embed in a QR code for identity cards.
 * Random values only — personal data is never encoded directly.
 *
 * @returns {string} 32-character hex string
 */
const generateUniqueQrString = () => crypto.randomBytes(16).toString("hex");

module.exports = { generateUniqueQrString };

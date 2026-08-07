const Joi = require("joi");

/** MongoDB ObjectId rule — applied to every id field in request bodies. */
const objectId = () => Joi.string().regex(/^[0-9a-fA-F]{24}$/).message("{{#label}} must be a valid ObjectId");

/**
 * Password rule: 8–72 chars, at least one letter and one digit.
 * (72 is bcrypt's input limit.)
 */
const password = () =>
  Joi.string()
    .min(8)
    .max(72)
    .pattern(/^(?=.*[a-zA-Z])(?=.*\d)/, "must contain at least one letter and one number")
    .message("Password must be 8+ characters with at least one letter and one number");

/** Phone rule: 7–20 chars of digits, spaces, +, -, (, ). */
const phone = () => Joi.string().pattern(/^[0-9+\-\s()]{7,20}$/).message("Phone must be 7–20 digits (digits, +, -, spaces)").allow("");

module.exports = { objectId, password, phone };

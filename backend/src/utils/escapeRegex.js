/**
 * Escapes special regex characters in a string so it can be safely used in
 * new RegExp() or MongoDB $regex without unintended pattern matching or
 * catastrophic backtracking (ReDoS).
 */
const escapeRegex = (str) => String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = escapeRegex;

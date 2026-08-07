/**
 * Standard success response shape used across all controllers.
 * Every endpoint returns { success: true, data, message }.
 */
const success = (res, data = null, message = "Success", status = 200) => {
  return res.status(status).json({ success: true, data, message });
};

module.exports = { success };

// Custom error class so controllers can throw meaningful, status-coded errors
// e.g. throw new ApiError(404, "Campus not found");
class ApiError extends Error {
  constructor(statusCode, message = "Something went wrong") {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
  }
}

module.exports = ApiError;

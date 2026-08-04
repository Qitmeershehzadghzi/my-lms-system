const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  if (process.env.NODE_ENV === "development") console.error(err);
  const errors = err.details || (err.name === "ValidationError" ? Object.values(err.errors).map((item) => item.message) : []);
  res.status(statusCode).json({ success: false, data: null, message, errors });
};

module.exports = errorHandler;

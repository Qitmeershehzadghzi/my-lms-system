// Catches any request to a route that doesn't exist
const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    data: null,
    message: `Route not found: ${req.originalUrl}`,
  });
};

module.exports = notFound;

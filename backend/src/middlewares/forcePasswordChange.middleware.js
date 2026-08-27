const forcePasswordChange = (req, res, next) => {
  if (req.user && req.user.mustChangePassword) {
    // Use exact suffix matching to avoid false positives (e.g. "/me" matching
    // "/api/schools/home" or "/api/students/meetings").
    const allowedSuffixes = [
      "/api/auth/change-password",
      "/auth/change-password",
      "/api/auth/logout",
      "/auth/logout",
      "/api/auth/refresh",
      "/auth/refresh",
      "/api/auth/me",
      "/auth/me",
    ];

    const url = req.originalUrl.split("?")[0]; // strip query string
    const isAllowed = allowedSuffixes.some(suffix => url.endsWith(suffix));
    if (isAllowed) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "You must change your temporary password to continue",
      mustChangePassword: true
    });
  }
  next();
};

module.exports = forcePasswordChange;

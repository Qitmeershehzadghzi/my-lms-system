const forcePasswordChange = (req, res, next) => {
  if (req.user && req.user.mustChangePassword) {
    const allowedPaths = ["/api/auth/change-password", "/auth/change-password", "/logout", "/refresh", "/me", "/profile"];
    
    const isAllowed = allowedPaths.some(path => req.originalUrl.includes(path) || req.path.includes(path));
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

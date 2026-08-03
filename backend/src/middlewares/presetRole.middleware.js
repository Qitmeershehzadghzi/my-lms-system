// Presets req.query.role so /students, /teachers, /parents routes can reuse
// the same generic getUsers controller without the frontend needing to pass ?role=
const presetRole = (role) => (req, res, next) => {
  req.query.role = role;
  next();
};

module.exports = { presetRole };

// Presets req.query.role so /students, /teachers, /parents routes can reuse
// the same generic getUsers controller without the frontend needing to pass ?role=
const presetRole = (role) => (req, res, next) => {
  req.query.role = role;
  next();
};

// Same idea for mutation payloads — pins req.body.role so POST /students, /teachers
// and /parents can reuse the shared createUser controller even though the admin-panel
// forms never send a `role` field themselves.
const presetBodyRole = (role) => (req, res, next) => {
  req.body = { ...req.body, role };
  next();
};

module.exports = { presetRole, presetBodyRole };

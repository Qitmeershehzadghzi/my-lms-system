const ApiError = require("../utils/apiError");

// Generic validator — pass a Joi schema, it validates req.body
// Usage: router.post("/login", validate(loginSchema), loginController)
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    throw new ApiError(400, message);
  }
  next();
};

module.exports = validate;

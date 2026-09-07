const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  // A request with no body at all (e.g. a POST with every field optional) leaves
  // req.body undefined rather than {} — normalize so all-optional schemas still parse.
  const result = schema.safeParse(req.body || {});
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new ApiError(400, 'Validation failed', details));
  }
  req.body = result.data;
  next();
};

module.exports = validate;

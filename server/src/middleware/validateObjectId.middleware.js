const ApiError = require('../utils/ApiError');
const isValidObjectId = require('../utils/isValidObjectId');

const validateObjectIdParam = (paramName = 'id') => (req, res, next) => {
  if (!isValidObjectId(req.params[paramName])) {
    return next(new ApiError(400, `Invalid ${paramName}`));
  }
  next();
};

module.exports = validateObjectIdParam;

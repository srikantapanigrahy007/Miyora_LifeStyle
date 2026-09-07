const stripMongoOperators = require('../utils/sanitize');

function sanitizeRequest(req, res, next) {
  stripMongoOperators(req.body);
  stripMongoOperators(req.params);
  stripMongoOperators(req.query);
  next();
}

module.exports = sanitizeRequest;

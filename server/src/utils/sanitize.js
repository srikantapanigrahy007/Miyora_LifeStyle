function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Recursively strips keys that could be interpreted as MongoDB operators ($gt, $where, ...)
// or dotted paths, mutating the object in place so it also works on Express 5's
// getter-only req.query.
function stripMongoOperators(value) {
  if (Array.isArray(value)) {
    value.forEach(stripMongoOperators);
    return value;
  }
  if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
        continue;
      }
      stripMongoOperators(value[key]);
    }
  }
  return value;
}

module.exports = stripMongoOperators;

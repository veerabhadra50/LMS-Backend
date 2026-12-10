const { badRequest } = require('../utils/response');

/**
 * Joi validation middleware factory.
 * Usage: validate(schema)  — validates req.body by default
 *        validate(schema, 'query') — validates req.query
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error } = schema.validate(req[target], { abortEarly: false, stripUnknown: true });
  if (error) {
    const messages = error.details.map((d) => d.message);
    return badRequest(res, 'Validation failed', messages);
  }
  next();
};

module.exports = validate;

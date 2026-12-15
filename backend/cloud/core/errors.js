const make = (prefix, code) => (message) => new Parse.Error(code, `${prefix}: ${message}`);
module.exports = {
  VALIDATION: make('VALIDATION', Parse.Error.VALIDATION_ERROR),
  FORBIDDEN: make('FORBIDDEN', Parse.Error.OPERATION_FORBIDDEN),
  NOT_FOUND: make('NOT_FOUND', Parse.Error.OBJECT_NOT_FOUND),
  RATE_LIMITED: make('RATE_LIMITED', Parse.Error.REQUEST_LIMIT_EXCEEDED),
  PTO_CAP: make('PTO_CAP', Parse.Error.VALIDATION_ERROR),
  UPSTREAM: make('UPSTREAM', Parse.Error.INTERNAL_SERVER_ERROR),
};

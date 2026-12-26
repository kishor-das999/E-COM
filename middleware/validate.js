import { ApiError } from '../utils/ApiError.js';

export function validateBody(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return next(
        new ApiError(400, 'Request validation failed.', details),
      );
    }

    request.body = result.data;
    next();
  };
}

export function validateQuery(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.query);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return next(
        new ApiError(400, 'Query parameters are invalid.', details),
      );
    }

    request.validatedQuery = result.data;
    next();
  };
}

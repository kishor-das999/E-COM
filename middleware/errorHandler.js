export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode;
  let message = error.message;
  let details = error.details;

  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with that value already exists.';
    details = undefined;
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = 'The submitted data is invalid.';
    details = undefined;
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body must contain valid JSON.';
    details = undefined;
  }

  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
    message = 'Internal server error.';
    details = undefined;
    console.error(`Unhandled request error (${error.name || 'UnknownError'}).`);
  }

  response.status(statusCode).json({
    message,
    ...(details ? { errors: details } : {}),
  });
}

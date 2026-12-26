import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function validateObjectId(parameterName) {
  return (request, _response, next) => {
    if (!mongoose.isValidObjectId(request.params[parameterName])) {
      return next(new ApiError(400, `Invalid ${parameterName}.`));
    }

    next();
  };
}

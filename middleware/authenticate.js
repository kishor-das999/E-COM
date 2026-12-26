import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../server/config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function authenticate(request, _response, next) {
  const authorization = request.get('authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new ApiError(401, 'A valid Bearer access token is required.');
  }

  let payload;

  try {
    payload = jwt.verify(match[1], config.jwtAccessSecret, {
      algorithms: ['HS256'],
    });
  } catch {
    throw new ApiError(401, 'The access token is invalid or expired.');
  }

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    !mongoose.isValidObjectId(payload.sub)
  ) {
    throw new ApiError(401, 'The access token is invalid or expired.');
  }

  const user = await User.findById(payload.sub);

  if (!user || !user.isActive) {
    throw new ApiError(401, 'The account is unavailable.');
  }

  request.user = user;
  next();
}

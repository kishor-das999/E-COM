import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../server/config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword } from '../utils/password.js';
import { serializeUser } from '../utils/userSerializer.js';

function createAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString() },
    config.jwtAccessSecret,
    {
      algorithm: 'HS256',
      expiresIn: config.jwtAccessExpiresIn,
    },
  );
}

function createAuthResponse(user) {
  return {
    user: serializeUser(user),
    accessToken: createAccessToken(user),
    tokenType: 'Bearer',
    expiresIn: config.jwtAccessExpiresIn,
  };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await hashPassword(password);
  let user;

  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    throw error;
  }

  return createAuthResponse(user);
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  return createAuthResponse(user);
}

export function getUserProfile(user) {
  return serializeUser(user);
}

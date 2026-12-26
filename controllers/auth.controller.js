import {
  getUserProfile,
  loginUser,
  registerUser,
} from '../services/auth.service.js';

export async function register(request, response) {
  const result = await registerUser(request.body);
  response.status(201).json(result);
}

export async function login(request, response) {
  const result = await loginUser(request.body);
  response.status(200).json(result);
}

export function getProfile(request, response) {
  response.status(200).json({
    user: getUserProfile(request.user),
  });
}

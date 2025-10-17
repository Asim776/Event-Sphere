import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(payload) {
  return jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpiresIn });
}

export function signRefreshToken(payload, rememberMe = false) {
  const expiresIn = rememberMe ? env.jwt.rememberMeExpiresIn : env.jwt.refreshExpiresIn;
  return jwt.sign(payload, env.jwt.refreshSecret, { expiresIn });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}


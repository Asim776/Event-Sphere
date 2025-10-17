import crypto from 'crypto';
import { User } from '../models/User.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { registerSchema, loginSchema, requestResetSchema, resetPasswordSchema } from '../validators/authSchemas.js';

function parseBody(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
    const err = new Error(message);
    err.status = 400;
    throw err;
  }
  return result.data;
}

export async function register(req, res, next) {
  try {
    const input = parseBody(registerSchema, req.body);
    const existing = await User.findOne({ $or: [{ email: input.email }, { userName: input.userName }] });
    if (existing) {
      return res.status(409).json({ 
        success: false,
        message: 'Email or username already in use' 
      });
    }
    const passwordHash = await hashPassword(input.password);
    const user = await User.create({
      fullName: input.fullName,
      userName: input.userName,
      email: input.email,
      passwordHash,
      role: input.role,
      attendeeType: input.role === 'attendee' ? input.attendeeType : undefined,
      profileImageUrl: input.role === 'attendee' ? input.profileImageUrl : undefined,
      organizationName: input.role === 'organization' ? input.organizationName : undefined,
      organizationLogoUrl: input.role === 'organization' ? input.organizationLogoUrl : undefined,
    });
    const rememberMe = input.rememberMe || false;
    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken({ sub: user.id }, rememberMe);
    return res.status(201).json({ 
      success: true,
      data: { user: user.toSafeJSON(), accessToken, refreshToken },
      message: 'Registration successful'
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const input = parseBody(loginSchema, req.body);
    const identifier = input.identifier || input.email;
    const query = identifier && identifier.includes('@') ? { email: identifier } : { userName: identifier };
    const user = await User.findOne(query);
    if (!user) return res.status(401).json({ 
      success: false,
      message: 'Invalid credentials' 
    });
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) return res.status(401).json({ 
      success: false,
      message: 'Invalid credentials' 
    });
    const rememberMe = input.rememberMe || false;
    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken({ sub: user.id }, rememberMe);
    return res.json({ 
      success: true,
      data: { user: user.toSafeJSON(), accessToken, refreshToken },
      message: 'Login successful'
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  const user = await User.findById(req.user.sub);
  if (!user) return res.status(404).json({ 
    success: false,
    message: 'User not found' 
  });
  return res.json({ 
    success: true,
    data: user.toSafeJSON(),
    message: 'Profile retrieved successfully'
  });
}

export async function refresh(req, res, next) {
  try {
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ 
      success: false,
      message: 'Missing token' 
    });
    const payload = verifyRefreshToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ 
      success: false,
      message: 'Invalid token' 
    });
    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken({ sub: user.id });
    return res.json({ 
      success: true,
      data: { accessToken, refreshToken },
      message: 'Token refreshed successfully'
    });
  } catch (err) {
    next(err);
  }
}

export async function requestPasswordReset(req, res, next) {
  try {
    const { email } = parseBody(requestResetSchema, req.body);
    const user = await User.findOne({ email });
    if (!user) return res.json({ 
      success: true,
      message: 'If account exists, email sent' 
    });
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = await hashPassword(rawToken);
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30m
    await user.save();
    // For dev, return token in response; in prod, email it
    return res.json({ 
      success: true,
      data: { token: rawToken },
      message: 'Reset token generated' 
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = parseBody(resetPasswordSchema, req.body);
    const user = await User.findOne({ resetPasswordExpiresAt: { $gt: new Date() } });
    if (!user) return res.status(400).json({ 
      success: false,
      message: 'Invalid or expired token' 
    });
    const ok = await verifyPassword(token, user.resetPasswordTokenHash);
    if (!ok) return res.status(400).json({ 
      success: false,
      message: 'Invalid or expired token' 
    });
    user.passwordHash = await hashPassword(newPassword);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();
    return res.json({ 
      success: true,
      message: 'Password updated' 
    });
  } catch (err) {
    next(err);
  }
}


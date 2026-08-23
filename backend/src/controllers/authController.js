const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { logAction } = require('../utils/audit');

const COOKIE_NAME = 'nsk_token';
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function setCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd, // required for sameSite: 'none'; Render/Vercel both serve HTTPS
    sameSite: isProd ? 'none' : 'lax', // 'none' needed when frontend/backend are on different domains
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// GET /api/auth/setup-status — whether the initial admin wizard should show
async function setupStatus(req, res) {
  const count = await User.countDocuments();
  res.json({ needsSetup: count === 0 });
}

// POST /api/auth/setup — one-time first administrator creation
async function setup(req, res) {
  const count = await User.countDocuments();
  if (count > 0) {
    return res.status(403).json({ error: 'Setup has already been completed. Registration is disabled.' });
  }
  const { name, email, password, confirmPassword } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required.' });
  if (password !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const user = new User({ name, email: email.toLowerCase(), role: 'administrator' });
  await user.setPassword(password);
  await user.save();

  const token = issueToken(user);
  setCookie(res, token);
  await logAction({ actor: user, action: 'setup.initial_admin_created', ip: req.ip });

  res.status(201).json({ user: user.toSafeJSON() });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return res.status(423).json({ error: 'Account temporarily locked due to failed login attempts. Try again later.' });
  }
  if (!user.isActive) return res.status(403).json({ error: 'This account has been disabled.' });

  const valid = await user.verifyPassword(password);
  if (!valid) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    await logAction({ actorEmail: email, action: 'login.failed', ip: req.ip });
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();

  const token = issueToken(user);
  setCookie(res, token);
  await logAction({ actor: user, action: 'login.success', ip: req.ip });

  res.json({ user: user.toSafeJSON() });
}

// POST /api/auth/logout
async function logout(req, res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  });
  if (req.user) await logAction({ actor: req.user, action: 'logout', ip: req.ip });
  res.json({ success: true });
}

// GET /api/auth/me
async function me(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

// PATCH /api/auth/me — any logged-in user can update their own name/password
async function updateMe(req, res) {
  const { name, newPassword, currentPassword } = req.body;
  const user = req.user;

  if (newPassword) {
    if (!currentPassword || !(await user.verifyPassword(currentPassword))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    await user.setPassword(newPassword);
  }
  if (name) user.name = name;

  await user.save();
  await logAction({ actor: user, action: 'profile.update', targetType: 'User', targetId: user._id, ip: req.ip });
  res.json({ user: user.toSafeJSON() });
}

module.exports = { setupStatus, setup, login, logout, me, updateMe };

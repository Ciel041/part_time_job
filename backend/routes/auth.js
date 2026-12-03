const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_USER_ROLES = ['Homeowner', 'Worker'];

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production.');
  }
  return 'taskmatch_dev_jwt_secret_change_me';
};

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role ?? null
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
};

const verifyUserPassword = async (plainPassword, storedPassword) => {
  if (!plainPassword || !storedPassword) {
    return { matched: false, needsRehash: false };
  }
  if (BCRYPT_HASH_PATTERN.test(storedPassword)) {
    const matched = await bcrypt.compare(plainPassword, storedPassword);
    return { matched, needsRehash: false };
  }
  // Support migrating legacy plaintext records safely on successful login
  return { matched: plainPassword === storedPassword, needsRehash: true };
};

const verifyConfiguredAdminPassword = async (plainPassword, envPassword) => {
  if (!plainPassword || !envPassword) return false;
  if (BCRYPT_HASH_PATTERN.test(envPassword)) {
    return bcrypt.compare(plainPassword, envPassword);
  }
  return plainPassword === envPassword;
};

/**
 * Seed or sync an admin user configured via ADMIN_EMAIL and ADMIN_PASSWORD in .env.
 */
const seedEnvAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || 'TaskMatch Admin';

  if (!adminEmail || !adminPassword) {
    return null;
  }

  const passwordHash = BCRYPT_HASH_PATTERN.test(adminPassword)
    ? adminPassword
    : await bcrypt.hash(adminPassword, 10);

  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = new User({
      name: adminName,
      email: adminEmail,
      password: passwordHash,
      role: 'admin'
    });
    await adminUser.save();
    return adminUser;
  }

  let updated = false;
  if (adminUser.role !== 'admin') {
    adminUser.role = 'admin';
    updated = true;
  }
  if (!adminUser.password || !(await verifyUserPassword(adminPassword, adminUser.password)).matched) {
    adminUser.password = passwordHash;
    updated = true;
  }
  if (updated) {
    await adminUser.save();
  }
  return adminUser;
};

/**
 * Verify JWT bearer token and attach decoded user payload to req.user.
 */
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
};

/**
 * Enforce admin-only access on protected routes.
 */
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (String(req.user.role || '').toLowerCase() !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
};

// Register new user
router.post('/register', async (req, res) => {
  const name = req.body?.name?.trim();
  const email = req.body?.email?.trim().toLowerCase();
  const password = req.body?.password;

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      name,
      password: hashedPassword,
      role: null
    });
    await user.save();

    const token = signToken(user);
    return res.status(201).json({ user: sanitizeUser(user), token });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Server error during registration.' });
  }
});

// Standard user & guest login
router.post('/login', async (req, res) => {
  const rawEmail = req.body?.email?.trim();
  const email = rawEmail?.toLowerCase();
  const password = req.body?.password;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  try {
    // Support anonymous guest login flow when using generated guest_ addresses
    if (email.startsWith('guest_') && !password) {
      let guestUser = await User.findOne({ email });
      if (!guestUser) {
        guestUser = new User({
          email,
          name: req.body?.name?.trim() || 'Guest User',
          avatar: req.body?.avatar || '',
          role: null
        });
        await guestUser.save();
      } else if (guestUser.password || guestUser.role === 'admin') {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const token = signToken(guestUser);
      return res.json({ user: sanitizeUser(guestUser), token });
    }

    if (!password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { matched, needsRehash } = await verifyUserPassword(password, user.password);
    if (!matched) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (needsRehash) {
      user.password = await bcrypt.hash(password, 10);
      await user.save();
    }

    const token = signToken(user);
    return res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error during login.' });
  }
});

// Admin login path (supports DB admin accounts and .env-configured admin seeding)
router.post('/admin/login', async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  const password = req.body?.password;

  if (!email || !password) {
    return res.status(400).json({ error: 'Admin email and password are required.' });
  }

  try {
    const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envAdminPassword = process.env.ADMIN_PASSWORD;

    let user = await User.findOne({ email });

    if (!user && envAdminEmail && envAdminPassword && email === envAdminEmail) {
      const envPasswordValid = await verifyConfiguredAdminPassword(password, envAdminPassword);
      if (!envPasswordValid) {
        return res.status(401).json({ error: 'Invalid admin credentials.' });
      }
      user = await seedEnvAdmin();
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    if (String(user.role || '').toLowerCase() !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges are required for this account.' });
    }

    const { matched, needsRehash } = await verifyUserPassword(password, user.password);
    if (!matched) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    if (needsRehash) {
      user.password = await bcrypt.hash(password, 10);
      await user.save();
    }

    const token = signToken(user);
    return res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ error: 'Server error during admin login.' });
  }
});

// Role selection for regular users (blocks self-assigning admin)
router.post('/select-role', requireAuth, async (req, res) => {
  const { userId, role } = req.body || {};

  if (String(role || '').toLowerCase() === 'admin') {
    return res.status(403).json({ error: 'Admin role cannot be self-assigned.' });
  }

  if (!ALLOWED_USER_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role. Must be Homeowner or Worker.' });
  }

  const targetUserId = userId || req.user.id;
  if (req.user.id !== String(targetUserId) && String(req.user.role || '').toLowerCase() !== 'admin') {
    return res.status(403).json({ error: 'You can only update your own role.' });
  }

  try {
    const existing = await User.findById(targetUserId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (String(existing.role || '').toLowerCase() === 'admin') {
      return res.status(403).json({ error: 'Admin role cannot be changed through role selection.' });
    }

    existing.role = role;
    await existing.save();

    const token = signToken(existing);
    return res.json({ user: sanitizeUser(existing), token });
  } catch (err) {
    console.error('Role selection error:', err);
    return res.status(500).json({ error: 'Server error while updating role.' });
  }
});

// Verify current authenticated session
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Account no longer exists.' });
    }
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ error: 'Server error verifying session.' });
  }
});

// Verify active admin session
router.get('/admin/session', requireAuth, requireAdmin, async (req, res) => {
  try {
    const adminUser = await User.findById(req.user.id);
    if (!adminUser || String(adminUser.role || '').toLowerCase() !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    return res.json({ user: sanitizeUser(adminUser), verified: true });
  } catch (err) {
    console.error('Admin session error:', err);
    return res.status(500).json({ error: 'Server error verifying admin session.' });
  }
});

// Allow running `node backend/routes/auth.js --seed-admin` when ADMIN_EMAIL and ADMIN_PASSWORD are in .env
if (require.main === module && process.argv.includes('--seed-admin')) {
  require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
  const mongoose = require('mongoose');
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/jobmarketplace';
  mongoose
    .connect(uri)
    .then(async () => {
      const seeded = await seedEnvAdmin();
      if (!seeded) {
        console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before seeding.');
        process.exit(1);
      }
      console.log(`Admin account ready: ${seeded.email}`);
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Admin seed failed:', err);
      process.exit(1);
    });
}

router.requireAuth = requireAuth;
router.requireAdmin = requireAdmin;
router.seedEnvAdmin = seedEnvAdmin;

module.exports = router;

import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import { query } from '../db.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { getTargetLocationId } from '../utils/location.js';

const router = express.Router();

// Rate limiting for login - 5 attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Register new user
router.post('/register',
  authenticateToken,
  authorizeRoles('admin'),
  body('username').trim().isLength({ min: 3 }).escape(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/[A-Za-z]/).matches(/[0-9]/).matches(/[^A-Za-z0-9]/),
  body('role').isIn(['admin', 'manager', 'cashier']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, role } = req.body;

    try {
      const locationId = await getTargetLocationId(req, query);

      // Check if user exists
      const userCheck = await query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [username, email]
      );

      if (userCheck.rows.length > 0) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const password_hash = await bcrypt.hash(password, 10);
      const roleLookup = await query(
        `SELECT id, template_key
         FROM roles
         WHERE template_key = $1 AND is_active = true
         ORDER BY is_system DESC, id ASC
         LIMIT 1`,
        [role]
      );

      const roleId = roleLookup.rows[0]?.id || null;

      // Insert user
      const result = await query(
        `INSERT INTO users (username, email, password_hash, role, role_id, location_id) 
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, username, email, role, role_id, location_id`,
        [username, email, password_hash, role, roleId, locationId]
      );

      const created = result.rows[0];
      const userDetails = await query(
        `SELECT u.id, u.username, u.email, u.role, u.role_id, u.location_id, r.name AS role_name
         FROM users u
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE u.id = $1`,
        [created.id]
      );
      const user = userDetails.rows[0];

      // Generate token
      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role, role_id: user.role_id, location_id: user.location_id },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.status(201).json({ user, token });
    } catch (err) {
      console.error('Registration error:', err);
      if (['ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'ENOTFOUND'].includes(err.code)) {
        return res.status(503).json({
          error:
            'Database is not reachable. For Supabase, use the Connection Pooler URL (port 6543), set sslmode=require, and set DB_IP_FAMILY=4 in .env.',
        });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Login
router.post('/login', loginLimiter,
  body('username').trim().escape(),
  body('password').exists(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, password } = req.body;

    try {
      const result = await query(
        `SELECT u.*, r.name AS role_name
         FROM users u
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE u.username = $1 AND u.is_active = true`,
        [username]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      // Verify password
      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate token
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role,
          role_id: user.role_id,
          role_name: user.role_name || null,
          location_id: user.location_id,
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Remove password hash from response
      delete user.password_hash;

      res.json({ user, token });
    } catch (err) {
      console.error('Login error:', err);
      if (['ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'ENOTFOUND'].includes(err.code)) {
        return res.status(503).json({
          error:
            'Database is not reachable. For Supabase, use the Connection Pooler URL (port 6543), set sslmode=require, and set DB_IP_FAMILY=4 in .env.',
        });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT
         u.id,
         u.username,
         u.email,
         u.role,
         u.role_id,
         r.name AS role_name,
         u.location_id,
         u.created_at
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get user error:', err);
    if (['ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'ENOTFOUND'].includes(err.code)) {
      return res.status(503).json({
        error:
          'Database is not reachable. For Supabase, use the Connection Pooler URL (port 6543), set sslmode=require, and set DB_IP_FAMILY=4 in .env.',
      });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

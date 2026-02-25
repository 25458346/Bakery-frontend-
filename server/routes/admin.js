import express from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { query, withTransaction } from '../db.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { getTargetLocationId } from '../utils/location.js';

const router = express.Router();

const USER_DETAILS_SELECT = `
  SELECT
    u.id,
    u.username,
    u.email,
    u.role,
    u.role_id,
    r.name AS role_name,
    COALESCE(r.template_key, u.role) AS template_key,
    u.location_id,
    l.name AS location_name,
    u.is_active,
    u.created_at,
    sp.full_name,
    sp.phone,
    sp.hire_date,
    sp.address,
    sp.emergency_contact_name,
    sp.emergency_contact_phone
  FROM users u
  LEFT JOIN roles r ON r.id = u.role_id
  LEFT JOIN locations l ON l.id = u.location_id
  LEFT JOIN staff_profiles sp ON sp.user_id = u.id
`;

function sanitizeOptionalText(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const next = String(value).trim();
  return next.length > 0 ? next : null;
}

async function fetchUserDetails(userId) {
  const result = await query(
    `${USER_DETAILS_SELECT}
     WHERE u.id = $1`,
    [userId]
  );

  return result.rows[0] || null;
}

router.get('/users', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await query(
      `${USER_DETAILS_SELECT}
       ORDER BY u.created_at DESC`
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get admin users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/roles', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const includeInactive = String(req.query.include_inactive || '').toLowerCase() === 'true';
    const result = await query(
      `SELECT id, name, template_key, is_system, is_active, created_by, created_at, updated_at
       FROM roles
       ${includeInactive ? '' : 'WHERE is_active = true'}
       ORDER BY is_system DESC, name ASC`
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get roles error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post(
  '/roles',
  authenticateToken,
  authorizeRoles('admin'),
  body('name').trim().isLength({ min: 2, max: 80 }),
  body('template_key').isIn(['admin', 'manager', 'cashier']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const name = req.body.name.trim();
    const templateKey = req.body.template_key;

    try {
      const inserted = await query(
        `INSERT INTO roles (name, template_key, is_system, is_active, created_by)
         VALUES ($1, $2, false, true, $3)
         RETURNING id, name, template_key, is_system, is_active, created_by, created_at, updated_at`,
        [name, templateKey, req.user.id]
      );

      res.status(201).json(inserted.rows[0]);
    } catch (err) {
      if (String(err.message || '').includes('roles_name_key')) {
        return res.status(400).json({ error: 'Role name already exists' });
      }

      console.error('Create role error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.patch(
  '/roles/:id/status',
  authenticateToken,
  authorizeRoles('admin'),
  body('is_active').isBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const roleId = Number(req.params.id);
    const isActive = req.body.is_active;
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return res.status(400).json({ error: 'Invalid role id' });
    }

    try {
      const updated = await query(
        `UPDATE roles
         SET is_active = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND is_system = false
         RETURNING id, name, template_key, is_system, is_active, created_by, created_at, updated_at`,
        [isActive, roleId]
      );

      if (updated.rows.length === 0) {
        return res.status(404).json({ error: 'Role not found or cannot be modified' });
      }

      res.json(updated.rows[0]);
    } catch (err) {
      console.error('Update role status error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.post(
  '/users',
  authenticateToken,
  authorizeRoles('admin'),
  body('username').trim().isLength({ min: 3 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').trim().isLength({ min: 8 }),
  body('full_name').trim().isLength({ min: 2 }),
  body('password').isLength({ min: 8 }).matches(/[A-Za-z]/).matches(/[0-9]/).matches(/[^A-Za-z0-9]/),
  body('role_id').isInt({ min: 1 }),
  body('hire_date').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('address').optional({ nullable: true }).isString(),
  body('emergency_contact_name').optional({ nullable: true }).isString(),
  body('emergency_contact_phone').optional({ nullable: true }).isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      username,
      email,
      phone,
      full_name,
      password,
      role_id,
      hire_date,
      address,
      emergency_contact_name,
      emergency_contact_phone,
    } = req.body;

    try {
      const locationId = await getTargetLocationId(req, query);
      const resolvedEmail = email || (phone ? `${phone.replace(/[^0-9+]/g, '') || 'user'}@phone.local` : null);
      if (!resolvedEmail) {
        return res.status(400).json({ error: 'Email or phone number is required' });
      }

      const exists = await query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [username, resolvedEmail]
      );

      if (exists.rows.length > 0) {
        return res.status(400).json({ error: 'Username or email already exists' });
      }

      const roleResult = await query(
        `SELECT id, template_key
         FROM roles
         WHERE id = $1 AND is_active = true`,
        [role_id]
      );

      if (roleResult.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid role selection' });
      }

      const selectedRole = roleResult.rows[0];
      const passwordHash = await bcrypt.hash(password, 10);

      const userId = await withTransaction(async (tx) => {
        const inserted = await tx.query(
          `INSERT INTO users (username, email, password_hash, role, role_id, location_id)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id`,
          [username.trim(), resolvedEmail, passwordHash, selectedRole.template_key, selectedRole.id, locationId]
        );

        const createdUserId = inserted.rows[0].id;

        await tx.query(
          `INSERT INTO user_locations (user_id, location_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [createdUserId, locationId]
        );

        await tx.query(
          `INSERT INTO staff_profiles
             (user_id, full_name, phone, hire_date, address, emergency_contact_name, emergency_contact_phone, updated_at)
           VALUES
             ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
           ON CONFLICT (user_id) DO UPDATE SET
             full_name = EXCLUDED.full_name,
             phone = EXCLUDED.phone,
             hire_date = EXCLUDED.hire_date,
             address = EXCLUDED.address,
             emergency_contact_name = EXCLUDED.emergency_contact_name,
             emergency_contact_phone = EXCLUDED.emergency_contact_phone,
             updated_at = CURRENT_TIMESTAMP`,
          [
            createdUserId,
            full_name.trim(),
            phone.trim(),
            hire_date || null,
            sanitizeOptionalText(address),
            sanitizeOptionalText(emergency_contact_name),
            sanitizeOptionalText(emergency_contact_phone),
          ]
        );

        return createdUserId;
      });

      const user = await fetchUserDetails(userId);
      res.status(201).json(user);
    } catch (err) {
      console.error('Create admin user error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.patch(
  '/users/:id/profile',
  authenticateToken,
  authorizeRoles('admin'),
  body('full_name').optional({ nullable: true, checkFalsy: true }).trim().isLength({ min: 2 }),
  body('phone').optional({ nullable: true, checkFalsy: true }).trim().isLength({ min: 8 }),
  body('hire_date').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('address').optional({ nullable: true }).isString(),
  body('emergency_contact_name').optional({ nullable: true }).isString(),
  body('emergency_contact_phone').optional({ nullable: true }).isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    const existing = await query('SELECT id FROM users WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    try {
      await query(
        `INSERT INTO staff_profiles
           (user_id, full_name, phone, hire_date, address, emergency_contact_name, emergency_contact_phone, updated_at)
         VALUES
           ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id) DO UPDATE SET
           full_name = COALESCE(EXCLUDED.full_name, staff_profiles.full_name),
           phone = COALESCE(EXCLUDED.phone, staff_profiles.phone),
           hire_date = COALESCE(EXCLUDED.hire_date, staff_profiles.hire_date),
           address = COALESCE(EXCLUDED.address, staff_profiles.address),
           emergency_contact_name = COALESCE(EXCLUDED.emergency_contact_name, staff_profiles.emergency_contact_name),
           emergency_contact_phone = COALESCE(EXCLUDED.emergency_contact_phone, staff_profiles.emergency_contact_phone),
           updated_at = CURRENT_TIMESTAMP`,
        [
          id,
          sanitizeOptionalText(req.body.full_name),
          sanitizeOptionalText(req.body.phone),
          req.body.hire_date || null,
          sanitizeOptionalText(req.body.address),
          sanitizeOptionalText(req.body.emergency_contact_name),
          sanitizeOptionalText(req.body.emergency_contact_phone),
        ]
      );

      const user = await fetchUserDetails(id);
      res.json(user);
    } catch (err) {
      console.error('Update user profile error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.patch('/users/:id/status', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { is_active: isActive } = req.body;

    if (!Number.isInteger(id) || typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const updated = await query(
      `UPDATE users
       SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND role <> 'admin'
       RETURNING id`,
      [isActive, id]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    const user = await fetchUserDetails(id);
    res.json(user);
  } catch (err) {
    console.error('Update user status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/users/:id/password', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { new_password } = req.body;

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    if (!new_password || typeof new_password !== 'string') {
      return res.status(400).json({ error: 'New password is required' });
    }

    if (new_password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    if (!/[A-Za-z]/.test(new_password)) {
      return res.status(400).json({ error: 'Password must contain at least one letter' });
    }

    if (!/[0-9]/.test(new_password)) {
      return res.status(400).json({ error: 'Password must contain at least one number' });
    }

    if (!/[^A-Za-z0-9]/.test(new_password)) {
      return res.status(400).json({ error: 'Password must contain at least one special character' });
    }

    const userCheck = await query(
      'SELECT id, username, role FROM users WHERE id = $1',
      [id]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const targetUser = userCheck.rows[0];

    if (targetUser.role === 'admin') {
      return res.status(403).json({ error: 'Cannot reset password for admin users' });
    }

    const password_hash = await bcrypt.hash(new_password, 10);

    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [password_hash, id]
    );

    const locationId = await getTargetLocationId(req, query);
    await query(
      `INSERT INTO activity_log (user_id, location_id, activity_type, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.user.id,
        locationId,
        'password_reset',
        `Password reset by admin for user ${targetUser.username}`,
        JSON.stringify({ target_user_id: id, target_username: targetUser.username, target_role: targetUser.role })
      ]
    );

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error('Password reset error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

import express from 'express';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { getTargetLocationId } from '../utils/location.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const locationId = await getTargetLocationId(req, query);
    const result = await query(
      `SELECT id, name, address, phone, is_active, created_at
       FROM locations
       WHERE is_active = true AND id = $1`,
      [locationId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get locations error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  }
});


router.post('/', authenticateToken, async (req, res) => {
  return res.status(403).json({ error: 'Branch creation is disabled in single-branch mode.' });
});

export default router;

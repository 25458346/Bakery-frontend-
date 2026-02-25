import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const fixedLocationId = Number(process.env.SINGLE_BRANCH_LOCATION_ID);

if (!Number.isInteger(fixedLocationId) || fixedLocationId <= 0) {
  console.error('SINGLE_BRANCH_LOCATION_ID must be a positive integer.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? {
        rejectUnauthorized: false,
      }
    : false,
  host: process.env.DATABASE_URL ? undefined : process.env.PGHOST || '127.0.0.1',
  port: process.env.DATABASE_URL ? undefined : Number(process.env.PGPORT || 5432),
  user: process.env.DATABASE_URL ? undefined : process.env.PGUSER || 'postgres',
  password: process.env.DATABASE_URL ? undefined : process.env.PGPASSWORD || 'postgres',
  database: process.env.DATABASE_URL ? undefined : process.env.PGDATABASE || 'bakery_ops',
  family: Number(process.env.DB_IP_FAMILY || 4),
});

async function runBackfill() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const locationCheck = await client.query(
      'SELECT id, name, is_active FROM locations WHERE id = $1',
      [fixedLocationId]
    );

    if (locationCheck.rowCount === 0) {
      throw new Error(`Configured SINGLE_BRANCH_LOCATION_ID ${fixedLocationId} does not exist.`);
    }

    const selectedLocation = locationCheck.rows[0];
    if (!selectedLocation.is_active) {
      throw new Error(`Configured SINGLE_BRANCH_LOCATION_ID ${fixedLocationId} exists but is inactive.`);
    }

    await client.query(
      `INSERT INTO roles (name, template_key, is_system, is_active)
       VALUES
         ('Administrator', 'admin', true, true),
         ('Manager', 'manager', true, true),
         ('Cashier', 'cashier', true, true)
       ON CONFLICT (name) DO UPDATE SET
         template_key = EXCLUDED.template_key,
         is_system = EXCLUDED.is_system,
         is_active = EXCLUDED.is_active,
         updated_at = CURRENT_TIMESTAMP`
    );

    const usersWithoutLocation = await client.query(
      `UPDATE users
       SET location_id = $1, updated_at = CURRENT_TIMESTAMP
       WHERE location_id IS NULL
       RETURNING id`,
      [fixedLocationId]
    );

    await client.query(
      `INSERT INTO user_locations (user_id, location_id)
       SELECT id, $1 FROM users
       ON CONFLICT DO NOTHING`,
      [fixedLocationId]
    );

    await client.query(
      `UPDATE users u
       SET role_id = r.id, updated_at = CURRENT_TIMESTAMP
       FROM roles r
       WHERE u.role = r.template_key
         AND (u.role_id IS NULL OR u.role_id <> r.id)`
    );

    const staffColumnRows = await client.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'staff_profiles'`
    );
    const staffColumns = new Set(staffColumnRows.rows.map((row) => row.column_name));

    if (staffColumns.has('linked_user_id')) {
      await client.query(
        `UPDATE staff_profiles sp
         SET user_id = u.id
         FROM users u
         WHERE sp.user_id IS NULL
           AND sp.linked_user_id = u.id`
      );
    }

    if (staffColumns.has('phone_number')) {
      await client.query(
        `ALTER TABLE staff_profiles ALTER COLUMN phone_number DROP NOT NULL`
      ).catch(() => {});
    }

    const insertColumns = ['user_id', 'full_name'];
    const selectExpressions = [
      'u.id',
      `COALESCE(NULLIF(u.username, ''), CONCAT('Staff ', u.id::text))`,
    ];

    if (staffColumns.has('linked_user_id')) {
      insertColumns.push('linked_user_id');
      selectExpressions.push('u.id');
    }

    if (staffColumns.has('phone')) {
      insertColumns.push('phone');
      selectExpressions.push('NULL');
    }

    if (staffColumns.has('phone_number')) {
      insertColumns.push('phone_number');
      selectExpressions.push('NULL');
    }

    const identityFilter = staffColumns.has('linked_user_id')
      ? '(sp.user_id = u.id OR sp.linked_user_id = u.id)'
      : 'sp.user_id = u.id';

    await client.query(
      `INSERT INTO staff_profiles (${insertColumns.join(', ')})
       SELECT ${selectExpressions.join(', ')}
       FROM users u
       WHERE NOT EXISTS (
         SELECT 1 FROM staff_profiles sp WHERE ${identityFilter}
       )`
    );

    await client.query('COMMIT');

    console.log(`Backfill complete for fixed branch ${selectedLocation.name} (#${fixedLocationId}).`);
    console.log(`Users updated from NULL location_id: ${usersWithoutLocation.rowCount}`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Backfill failed:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runBackfill();

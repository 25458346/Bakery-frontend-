CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  template_key VARCHAR(20) NOT NULL CHECK (template_key IN ('admin', 'manager', 'cashier')),
  is_system BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES roles(id);

INSERT INTO roles (name, template_key, is_system, is_active)
VALUES
  ('Administrator', 'admin', true, true),
  ('Manager', 'manager', true, true),
  ('Cashier', 'cashier', true, true)
ON CONFLICT (name) DO UPDATE SET
  template_key = EXCLUDED.template_key,
  is_system = EXCLUDED.is_system,
  is_active = EXCLUDED.is_active,
  updated_at = CURRENT_TIMESTAMP;

UPDATE users u
SET role_id = r.id
FROM roles r
WHERE u.role = r.template_key
  AND (u.role_id IS NULL OR u.role_id <> r.id);

CREATE TABLE IF NOT EXISTS staff_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(120),
  phone VARCHAR(30),
  hire_date DATE,
  address TEXT,
  emergency_contact_name VARCHAR(120),
  emergency_contact_phone VARCHAR(30),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS user_id INTEGER;
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(120);
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(30);
ALTER TABLE staff_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'staff_profiles'
      AND column_name = 'linked_user_id'
  ) THEN
    UPDATE staff_profiles sp
    SET user_id = u.id
    FROM users u
    WHERE sp.user_id IS NULL
      AND sp.linked_user_id = u.id;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'staff_profiles'
      AND column_name = 'phone_number'
  ) THEN
    UPDATE staff_profiles
    SET phone = COALESCE(phone, phone_number)
    WHERE phone IS NULL;

    ALTER TABLE staff_profiles ALTER COLUMN phone_number DROP NOT NULL;
  END IF;
END $$;

DELETE FROM staff_profiles a
USING staff_profiles b
WHERE a.user_id IS NOT NULL
  AND b.user_id IS NOT NULL
  AND a.user_id = b.user_id
  AND a.id > b.id;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'staff_profiles_user_id_unique'
  ) THEN
    ALTER TABLE staff_profiles
      ADD CONSTRAINT staff_profiles_user_id_unique UNIQUE (user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'staff_profiles_user_fk'
  ) THEN
    ALTER TABLE staff_profiles
      ADD CONSTRAINT staff_profiles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;

INSERT INTO staff_profiles (user_id, full_name)
SELECT u.id, COALESCE(NULLIF(u.username, ''), CONCAT('Staff ', u.id::text))
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM staff_profiles sp WHERE sp.user_id = u.id
);

CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_roles_template_key ON roles(template_key, is_active);
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_profiles_user_id_unique ON staff_profiles(user_id);

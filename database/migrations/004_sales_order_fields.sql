-- Add order_type and customer_note to sales table
ALTER TABLE sales ADD COLUMN IF NOT EXISTS order_type VARCHAR(20) DEFAULT 'dine-in';
ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_note TEXT;

-- Add sync_status column to sales table
-- Values: 'online' (normal sale), 'offline' (synced from offline queue)
ALTER TABLE sales ADD COLUMN IF NOT EXISTS sync_status VARCHAR(20) DEFAULT 'online';

-- Create index for filtering by sync_status
CREATE INDEX IF NOT EXISTS idx_sales_sync_status ON sales(sync_status);

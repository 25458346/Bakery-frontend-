import express from 'express';
import { body, validationResult } from 'express-validator';
import { query, withTransaction } from '../db.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { getTargetLocationId } from '../utils/location.js';

const router = express.Router();

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'cashier', 'manager'),
  body('items').isArray({ min: 1 }),
  body('items.*.product_id').isInt({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1 }),
  body('payment_method').optional().isIn(['cash', 'card', 'mobile']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { items, payment_method, cashier_timing_ms, order_type, customer_note } = req.body;
    const cashierId = req.user.id;
    const idempotencyKey = req.headers['x-idempotency-key'];

    try {
      const locationId = await getTargetLocationId(req, query);
      const sale = await withTransaction(async (tx) => {
        if (idempotencyKey) {
          const existing = await tx.query(
            `SELECT response_payload FROM idempotency_keys
             WHERE user_id = $1 AND idempotency_key = $2`,
            [cashierId, idempotencyKey]
          );
          if (existing.rows.length > 0) {
            return existing.rows[0].response_payload;
          }
        }

        let totalAmount = 0;
        const saleItems = [];

        for (const item of items) {
          const productResult = await tx.query('SELECT id, name, price FROM products WHERE id = $1', [item.product_id]);
          if (productResult.rows.length === 0) {
            const err = new Error(`Product ${item.product_id} not found`);
            err.status = 404;
            throw err;
          }

          const product = productResult.rows[0];
          const unitPrice = Number(product.price);
          const subtotal = unitPrice * item.quantity;
          totalAmount += subtotal;

          saleItems.push({
            product_id: item.product_id,
            product_name: product.name,
            quantity: item.quantity,
            unit_price: unitPrice,
            subtotal,
          });
        }

        const receiptNumber = `RCP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const isQueuedRequest = req.headers['x-queued-request'] === 'true';
        const syncStatus = isQueuedRequest ? 'offline' : 'online';
        
        const saleResult = await tx.query(
          `INSERT INTO sales (location_id, cashier_id, total_amount, payment_method, receipt_number, order_type, customer_note, sync_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [locationId, cashierId, totalAmount, payment_method || 'cash', receiptNumber, order_type || 'dine-in', customer_note || null, syncStatus]
        );

        const createdSale = saleResult.rows[0];

        const lowStockRule = await tx.query(
          `SELECT threshold FROM alert_rules
           WHERE location_id = $1 AND event_type = 'low_stock' AND enabled = true
           ORDER BY updated_at DESC LIMIT 1`,
          [locationId]
        );
        const lowStockThreshold = Number(lowStockRule.rows[0]?.threshold || 5);

        for (const item of saleItems) {
          await tx.query(
            `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
             VALUES ($1, $2, $3, $4, $5)`,
            [createdSale.id, item.product_id, item.quantity, item.unit_price, item.subtotal]
          );

          // Check if product has inventory record
          const checkInventory = await tx.query(
            'SELECT quantity, source FROM inventory WHERE product_id = $1 AND location_id = $2',
            [item.product_id, locationId]
          );

          let remainingQty = 0;

          if (checkInventory.rows.length === 0) {
            // No inventory record - check product source
            const productSource = await tx.query(
              'SELECT source FROM products WHERE id = $1',
              [item.product_id]
            );
            const source = productSource.rows[0]?.source || 'baked';

            if (source === 'purchased') {
              // For purchased items without inventory, create initial record with 0 and allow sale
              await tx.query(
                `INSERT INTO inventory (product_id, location_id, quantity, source, last_updated)
                 VALUES ($1, $2, 0, $3, CURRENT_TIMESTAMP)`,
                [item.product_id, locationId, source]
              );
              remainingQty = 0;
            } else {
              // For baked items without inventory, block the sale
              const stockError = new Error(`No inventory record for ${item.product_name}. Please add inventory first.`);
              stockError.status = 400;
              throw stockError;
            }
          } else {
            // Inventory exists - check if sufficient stock
            const currentQty = Number(checkInventory.rows[0].quantity);
            if (currentQty < item.quantity) {
              const stockError = new Error(`Insufficient stock for ${item.product_name}. Available: ${currentQty}, Requested: ${item.quantity}`);
              stockError.status = 400;
              throw stockError;
            }
            remainingQty = currentQty - item.quantity;

            // Update inventory
            await tx.query(
              `UPDATE inventory SET quantity = $1, last_updated = CURRENT_TIMESTAMP WHERE product_id = $2 AND location_id = $3`,
              [remainingQty, item.product_id, locationId]
            );
          }

          await tx.query(
            `INSERT INTO inventory_movements
             (location_id, product_id, movement_type, quantity_change, source, reference_type, reference_id, created_by, metadata)
             VALUES ($1, $2, 'sale_out', $3, 'sale', 'sale', $4, $5, $6)`,
            [locationId, item.product_id, -item.quantity, createdSale.id, cashierId, JSON.stringify({ remaining_quantity: remainingQty })]
          );

          if (remainingQty < lowStockThreshold) {
            await tx.query(
              `INSERT INTO notifications (user_id, location_id, title, message, notification_type)
               SELECT id, $1, $2, $3, $4 FROM users WHERE role IN ('admin', 'manager') AND location_id = $1`,
              [
                locationId,
                'Low Stock Alert',
                `${item.product_name} is running low (${remainingQty} remaining)`,
                'low_stock',
              ]
            );
          }
        }

        await tx.query(
          `INSERT INTO kpi_events (location_id, user_id, event_type, event_value, metric_key, duration_ms, metadata)
           VALUES ($1, $2, 'sale_created', $3, $4, $5, $6)`,
          [
            locationId,
            cashierId,
            totalAmount,
            'cashier_order_processing_time',
            Number(cashier_timing_ms) || null,
            JSON.stringify({ sale_id: createdSale.id, items_count: items.length })
          ]
        );

        const highSaleRule = await tx.query(
          `SELECT threshold FROM alert_rules
           WHERE location_id = $1 AND event_type = 'high_sale' AND enabled = true
           ORDER BY updated_at DESC LIMIT 1`,
          [locationId]
        );
        const highSaleThreshold = Number(highSaleRule.rows[0]?.threshold || 0);

        if (highSaleThreshold > 0 && totalAmount >= highSaleThreshold) {
          await tx.query(
            `INSERT INTO notifications (user_id, location_id, title, message, notification_type)
             SELECT id, $1, 'High Sale Alert', $2, 'sales_anomaly'
             FROM users WHERE role IN ('admin', 'manager') AND location_id = $1`,
            [locationId, `Sale ${receiptNumber} reached ETB ${Number(totalAmount).toFixed(2)} (threshold ETB ${highSaleThreshold.toFixed(2)}).`]
          );
        }

        await tx.query(
          `INSERT INTO activity_log (user_id, location_id, activity_type, description, metadata)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            cashierId,
            locationId,
            'sale_created',
            `Sale ${receiptNumber} - Total: ${totalAmount}`,
            JSON.stringify({ sale_id: createdSale.id, receipt_number: receiptNumber, items_count: items.length }),
          ]
        );

        const completeSale = await getSaleWithItems(createdSale.id, locationId, tx);

        if (idempotencyKey) {
          await tx.query(
            `INSERT INTO idempotency_keys (user_id, location_id, idempotency_key, endpoint, response_payload)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, idempotency_key) DO NOTHING`,
            [cashierId, locationId, idempotencyKey, '/api/sales', JSON.stringify(completeSale)]
          );
        }

        return completeSale;
      });

      res.status(201).json(sale);
    } catch (err) {
      console.error('Create sale error:', err);
      res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
    }
  }
);

router.get('/', authenticateToken, async (req, res) => {
  try {
    const locationId = await getTargetLocationId(req, query);
    const limit = parseInt(req.query.limit, 10) || 100;
    const startDate = req.query.start_date;
    const endDate = req.query.end_date;
    const syncStatus = req.query.sync_status;

    let queryText = `
      SELECT s.*, u.username as cashier_name,
             (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) as items_count
      FROM sales s
      JOIN users u ON s.cashier_id = u.id
      WHERE s.location_id = $1
    `;

    const params = [locationId];

    if (startDate) {
      params.push(startDate);
      queryText += ` AND s.sale_date >= $${params.length}`;
    }

    if (endDate) {
      params.push(endDate);
      queryText += ` AND s.sale_date <= $${params.length}`;
    }

    if (syncStatus) {
      params.push(syncStatus);
      queryText += ` AND s.sync_status = $${params.length}`;
    }

    queryText += ` ORDER BY s.sale_date DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await query(queryText, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get sales error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  }
});

router.get('/pending', authenticateToken, authorizeRoles('admin', 'manager'), async (req, res) => {
  try {
    const locationId = await getTargetLocationId(req, query);
    
    const result = await query(
      `SELECT s.*, u.username as cashier_name,
              (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) as items_count
       FROM sales s
       JOIN users u ON s.cashier_id = u.id
       WHERE s.location_id = $1 AND s.sync_status IN ('offline', 'failed')
       ORDER BY s.sale_date DESC`,
      [locationId]
    );
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get pending sales error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const locationId = await getTargetLocationId(req, query);
    const sale = await getSaleWithItems(req.params.id, locationId);
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json(sale);
  } catch (err) {
    console.error('Get sale error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  }
});

async function getSaleWithItems(saleId, locationId = null, tx = null) {
  const executor = tx || { query };

  const saleResult = locationId
    ? await executor.query(
        `SELECT s.*, u.username as cashier_name
         FROM sales s
         JOIN users u ON s.cashier_id = u.id
         WHERE s.id = $1 AND s.location_id = $2`,
        [saleId, locationId]
      )
    : await executor.query(
        `SELECT s.*, u.username as cashier_name
         FROM sales s
         JOIN users u ON s.cashier_id = u.id
         WHERE s.id = $1`,
        [saleId]
      );

  if (saleResult.rows.length === 0) {
    return null;
  }

  const itemsResult = await executor.query(
    `SELECT si.*, p.name as product_name, p.unit, p.category_id, c.name as category_name
     FROM sale_items si
     JOIN products p ON si.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE si.sale_id = $1`,
    [saleId]
  );

  const sale = saleResult.rows[0];
  sale.items = itemsResult.rows;
  return sale;
}

router.put('/:id/sync', authenticateToken, authorizeRoles('admin', 'manager'), async (req, res) => {
  const { id } = req.params;
  
  try {
    const locationId = await getTargetLocationId(req, query);
    
    const saleResult = await query(
      `SELECT * FROM sales WHERE id = $1 AND location_id = $2`,
      [id, locationId]
    );
    
    if (saleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    
    const sale = saleResult.rows[0];
    
    if (sale.sync_status === 'online') {
      return res.json({ message: 'Sale already synced', sale });
    }
    
    if (sale.sync_status === 'failed') {
      return res.status(400).json({ error: 'Sale sync previously failed, manual review required' });
    }
    
    const updatedSale = await query(
      `UPDATE sales SET sync_status = 'synced', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 AND location_id = $2 RETURNING *`,
      [id, locationId]
    );
    
    await query(
      `INSERT INTO activity_log (user_id, location_id, activity_type, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.user.id,
        locationId,
        'sale_synced',
        `Sale ${sale.receipt_number} synced from offline`,
        JSON.stringify({ sale_id: id, original_status: 'offline' }),
      ]
    );
    
    res.json({ message: 'Sale synced successfully', sale: updatedSale.rows[0] });
  } catch (err) {
    console.error('Sync sale error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.put('/:id/mark-failed', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  try {
    const locationId = await getTargetLocationId(req, query);
    
    const updatedSale = await query(
      `UPDATE sales SET sync_status = 'failed', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 AND location_id = $2 RETURNING *`,
      [id, locationId]
    );
    
    if (updatedSale.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    
    await query(
      `INSERT INTO activity_log (user_id, location_id, activity_type, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.user.id,
        locationId,
        'sale_sync_failed',
        `Sale ${id} marked as failed: ${reason || 'Manual review'}`,
        JSON.stringify({ sale_id: id, reason }),
      ]
    );
    
    res.json({ message: 'Sale marked as failed', sale: updatedSale.rows[0] });
  } catch (err) {
    console.error('Mark sale failed error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

router.patch('/:id/void', authenticateToken, authorizeRoles('admin', 'manager', 'cashier'), async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
    return res.status(400).json({ error: 'Void reason is required and must be at least 5 characters' });
  }

  try {
    const locationId = await getTargetLocationId(req, query);

    const saleResult = await query(
      `SELECT s.*, u.username as cashier_name
       FROM sales s
       JOIN users u ON s.cashier_id = u.id
       WHERE s.id = $1 AND s.location_id = $2`,
      [id, locationId]
    );

    if (saleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    const sale = saleResult.rows[0];

    if (sale.status === 'voided') {
      return res.status(400).json({ error: 'Sale is already voided' });
    }

    if (sale.cashier_id !== userId && userRole !== 'admin' && userRole !== 'manager') {
      return res.status(403).json({ error: 'You can only void your own sales' });
    }

    const timeLimitResult = await query(
      "SELECT value FROM settings WHERE key = 'void_time_limit_minutes'",
      []
    );
    const voidTimeLimitMinutes = parseInt(timeLimitResult.rows[0]?.value || '20', 10);
    const timeLimitMs = voidTimeLimitMinutes * 60 * 1000;
    const saleTime = new Date(sale.sale_date).getTime();
    const now = Date.now();
    const timeElapsed = now - saleTime;
    const canVoid = userRole === 'admin' || userRole === 'manager' || timeElapsed <= timeLimitMs;

    if (!canVoid) {
      return res.status(403).json({ 
        error: `Cannot void sale after ${voidTimeLimitMinutes} minutes`,
        time_elapsed_minutes: Math.floor(timeElapsed / 60000),
        time_limit_minutes: voidTimeLimitMinutes
      });
    }

    const restoreInventoryResult = await query(
      "SELECT value FROM settings WHERE key = 'inventory_restore_on_void'",
      []
    );
    const shouldRestoreInventory = restoreInventoryResult.rows[0]?.value !== 'false';

    const itemsResult = await query(
      'SELECT product_id, quantity FROM sale_items WHERE sale_id = $1',
      [id]
    );
    const items = itemsResult.rows;

    await withTransaction(async (tx) => {
      if (shouldRestoreInventory && items.length > 0) {
        for (const item of items) {
          await tx.query(
            `INSERT INTO inventory (product_id, location_id, quantity, source, last_updated)
             VALUES ($1, $2, $3, 'voided_sale', CURRENT_TIMESTAMP)
             ON CONFLICT (product_id, location_id)
             DO UPDATE SET quantity = inventory.quantity + $3, source = 'voided_sale', last_updated = CURRENT_TIMESTAMP`,
            [item.product_id, locationId, item.quantity]
          );

          await tx.query(
            `INSERT INTO inventory_movements
             (location_id, product_id, movement_type, quantity_change, source, reference_type, created_by, metadata)
             VALUES ($1, $2, 'void_restore', $3, 'voided_sale', 'sale', $4, $5)`,
            [
              locationId,
              item.product_id,
              item.quantity,
              userId,
              JSON.stringify({ sale_id: id, voided_by: userId, original_quantity: -item.quantity })
            ]
          );
        }
      }

      await tx.query(
        `UPDATE sales 
         SET status = 'voided', voided_by = $1, voided_at = CURRENT_TIMESTAMP, void_reason = $2
         WHERE id = $3`,
        [userId, reason.trim(), id]
      );
    });

    await query(
      `INSERT INTO activity_log (user_id, location_id, activity_type, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId,
        locationId,
        'sale_voided',
        `Sale ${sale.receipt_number} voided by ${req.user.username} (${userRole})`,
        JSON.stringify({ 
          sale_id: id, 
          receipt_number: sale.receipt_number,
          void_reason: reason.trim(),
          voided_by: userId,
          cashier_id: sale.cashier_id,
          cashier_name: sale.cashier_name,
          original_amount: sale.total_amount,
          inventory_restored: shouldRestoreInventory,
          items_count: items.length,
          time_elapsed_minutes: Math.floor(timeElapsed / 60000)
        })
      ]
    );

    const updatedSale = await getSaleWithItems(id, locationId);
    res.json({ 
      message: 'Sale voided successfully', 
      sale: updatedSale,
      inventory_restored: shouldRestoreInventory
    });
  } catch (err) {
    console.error('Void sale error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

export default router;

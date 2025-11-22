import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    try {
      const adjustments = await query(`
        SELECT 
          sa.*,
          w.name as warehouse_name,
          COUNT(sai.id) as items_count
        FROM stock_adjustments sa
        LEFT JOIN warehouse w ON sa.warehouse_id = w.id
        LEFT JOIN stock_adjustment_items sai ON sa.id = sai.adjustment_id
        GROUP BY sa.id
        ORDER BY sa.created_at DESC
      `);
      res.status(200).json(adjustments);
    } catch (error) {
      console.error('Error fetching adjustments:', error);
      res.status(500).json({ message: 'Error fetching adjustments' });
    }
  }

  if (req.method === 'POST') {
    const { warehouse_id, reason, items } = req.body;

    try {
      // Generate adjustment number
      const adjustmentNumber = 'ADJ-' + Date.now();
      
      // Create adjustment
      const adjustmentResult = await query(
        'INSERT INTO stock_adjustments (adjustment_number, warehouse_id, reason, created_by) VALUES (?, ?, ?, ?)',
        [adjustmentNumber, warehouse_id, reason, 1] // TODO: Get user ID from token
      );

      const adjustmentId = adjustmentResult.insertId;

      // Add adjustment items
      for (const item of items) {
        await query(
          'INSERT INTO stock_adjustment_items (adjustment_id, product_id, current_quantity, new_quantity) VALUES (?, ?, ?, ?)',
          [adjustmentId, item.product_id, item.current_quantity, item.new_quantity]
        );
      }

      res.status(201).json({ 
        message: 'Adjustment created successfully',
        adjustmentId: adjustmentId
      });
    } catch (error) {
      console.error('Error creating adjustment:', error);
      res.status(500).json({ message: 'Error creating adjustment' });
    }
  }
}
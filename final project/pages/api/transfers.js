import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    try {
      const transfers = await query(`
        SELECT 
          it.*,
          fw.name as from_warehouse,
          tw.name as to_warehouse,
          COUNT(iti.id) as items_count
        FROM internal_transfers it
        LEFT JOIN warehouse fw ON it.from_warehouse_id = fw.id
        LEFT JOIN warehouse tw ON it.to_warehouse_id = tw.id
        LEFT JOIN internal_transfer_items iti ON it.id = iti.transfer_id
        GROUP BY it.id
        ORDER BY it.created_at DESC
      `);
      res.status(200).json(transfers);
    } catch (error) {
      console.error('Error fetching transfers:', error);
      res.status(500).json({ message: 'Error fetching transfers' });
    }
  }

  if (req.method === 'POST') {
    const { from_warehouse_id, to_warehouse_id, items } = req.body;

    try {
      // Generate transfer number
      const transferNumber = 'TRF-' + Date.now();
      
      // Create transfer
      const transferResult = await query(
        'INSERT INTO internal_transfers (transfer_number, from_warehouse_id, to_warehouse_id, created_by) VALUES (?, ?, ?, ?)',
        [transferNumber, from_warehouse_id, to_warehouse_id, 1] // TODO: Get user ID from token
      );

      const transferId = transferResult.insertId;

      // Add transfer items
      for (const item of items) {
        await query(
          'INSERT INTO internal_transfer_items (transfer_id, product_id, quantity) VALUES (?, ?, ?)',
          [transferId, item.product_id, item.quantity]
        );
      }

      res.status(201).json({ 
        message: 'Transfer created successfully',
        transferId: transferId
      });
    } catch (error) {
      console.error('Error creating transfer:', error);
      res.status(500).json({ message: 'Error creating transfer' });
    }
  }
}
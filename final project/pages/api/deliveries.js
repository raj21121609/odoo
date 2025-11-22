import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const deliveries = await query(`
      SELECT do.*, 
             COUNT(doi.id) as items_count
      FROM delivery_orders do
      LEFT JOIN delivery_order_items doi ON do.id = doi.delivery_order_id
      GROUP BY do.id
      ORDER BY do.created_at DESC
    `);
    res.status(200).json(deliveries);
  } catch (error) {
    console.error('Error fetching deliveries:', error);
    res.status(500).json({ message: 'Error fetching deliveries' });
  }
}
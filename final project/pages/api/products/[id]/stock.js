import { query } from '../../../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const { id } = req.query;
  const { warehouse_id } = req.query;

  try {
    const stock = await query(
      'SELECT quantity FROM stock_levels WHERE product_id = ? AND warehouse_id = ?',
      [id, warehouse_id || 1] // Default to warehouse 1 if not specified
    );
    
    res.status(200).json({
      quantity: stock[0]?.quantity || 0
    });
  } catch (error) {
    console.error('Error fetching product stock:', error);
    res.status(500).json({ message: 'Error fetching product stock' });
  }
}
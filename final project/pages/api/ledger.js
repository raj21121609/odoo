import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const { document_type, start_date, end_date } = req.query;
    
    let queryStr = `
      SELECT 
        sl.*,
        p.name as product_name,
        p.sku as product_sku,
        w.name as warehouse_name
      FROM stock_ledger sl
      LEFT JOIN products p ON sl.product_id = p.id
      LEFT JOIN warehouse w ON sl.warehouse_id = w.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (document_type) {
      queryStr += ' AND sl.document_type = ?';
      params.push(document_type);
    }
    
    if (start_date) {
      queryStr += ' AND DATE(sl.created_at) >= ?';
      params.push(start_date);
    }
    
    if (end_date) {
      queryStr += ' AND DATE(sl.created_at) <= ?';
      params.push(end_date);
    }
    
    queryStr += ' ORDER BY sl.created_at DESC';
    
    const ledger = await query(queryStr, params);
    res.status(200).json(ledger);
  } catch (error) {
    console.error('Error fetching ledger:', error);
    res.status(500).json({ message: 'Error fetching ledger' });
  }
}
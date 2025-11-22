import { query } from '../../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    console.log('Fetching dashboard KPIs...');
    
    const [
      totalProductsResult,
      lowStockItemsResult,
      pendingReceiptsResult,
      pendingDeliveriesResult,
      scheduledTransfersResult
    ] = await Promise.all([
      // Total Products
      query('SELECT COUNT(*) as count FROM products').catch(() => [{ count: 0 }]),
      
      // Low Stock Items
      query(`
        SELECT COUNT(*) as count 
        FROM products p 
        LEFT JOIN stock_levels sl ON p.id = sl.product_id 
        WHERE p.minimum_stock_level > 0 
        AND COALESCE(sl.quantity, 0) <= p.minimum_stock_level
      `).catch(() => [{ count: 0 }]),
      
      // Pending Receipts
      query(`SELECT COUNT(*) as count FROM receipts WHERE status IN ('draft', 'waiting', 'ready')`).catch(() => [{ count: 0 }]),
      
      // Pending Deliveries
      query(`SELECT COUNT(*) as count FROM delivery_orders WHERE status IN ('draft', 'waiting', 'ready')`).catch(() => [{ count: 0 }]),
      
      // Scheduled Transfers
      query(`SELECT COUNT(*) as count FROM internal_transfers WHERE status IN ('draft', 'in_transit')`).catch(() => [{ count: 0 }])
    ]);

    const kpis = {
      totalProducts: totalProductsResult[0]?.count || 0,
      lowStockItems: lowStockItemsResult[0]?.count || 0,
      pendingReceipts: pendingReceiptsResult[0]?.count || 0,
      pendingDeliveries: pendingDeliveriesResult[0]?.count || 0,
      scheduledTransfers: scheduledTransfersResult[0]?.count || 0
    };

    console.log('KPIs calculated:', kpis);
    res.status(200).json(kpis);
  } catch (error) {
    console.error('Error fetching KPIs:', error);
    res.status(500).json({ 
      message: 'Error fetching dashboard KPIs',
      error: error.message 
    });
  }
}
import { query } from '../../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    console.log('Fetching recent activities...');
    
    // Get recent activities from different tables
    const [receipts, deliveries, transfers, adjustments] = await Promise.all([
      query(`
        SELECT id, 'receipt' as type, CONCAT('Receipt from ', supplier_name) as description, 
               created_at as date, status
        FROM receipts 
        ORDER BY created_at DESC 
        LIMIT 5
      `).catch(error => {
        console.error('Error fetching receipts:', error);
        return [];
      }),
      
      query(`
        SELECT id, 'delivery' as type, CONCAT('Delivery to ', customer_name) as description, 
               created_at as date, status
        FROM delivery_orders 
        ORDER BY created_at DESC 
        LIMIT 5
      `).catch(error => {
        console.error('Error fetching deliveries:', error);
        return [];
      }),
      
      query(`
        SELECT id, 'transfer' as type, 'Internal stock transfer' as description, 
               created_at as date, status
        FROM internal_transfers 
        ORDER BY created_at DESC 
        LIMIT 5
      `).catch(error => {
        console.error('Error fetching transfers:', error);
        return [];
      }),
      
      query(`
        SELECT id, 'adjustment' as type, 'Stock adjustment' as description, 
               created_at as date, status
        FROM stock_adjustments 
        ORDER BY created_at DESC 
        LIMIT 5
      `).catch(error => {
        console.error('Error fetching adjustments:', error);
        return [];
      })
    ]);

    console.log('Activities results:', {
      receipts: receipts?.length || 0,
      deliveries: deliveries?.length || 0,
      transfers: transfers?.length || 0,
      adjustments: adjustments?.length || 0
    });

    // Combine all activities
    const allActivities = [
      ...(Array.isArray(receipts) ? receipts : []),
      ...(Array.isArray(deliveries) ? deliveries : []),
      ...(Array.isArray(transfers) ? transfers : []),
      ...(Array.isArray(adjustments) ? adjustments : [])
    ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10)
    .map(activity => ({
      ...activity,
      date: activity.date ? new Date(activity.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) : 'Unknown date'
    }));

    console.log('Final activities:', allActivities);
    
    // Always return an array, even if empty
    res.status(200).json(allActivities);

  } catch (error) {
    console.error('Error fetching recent activities:', error);
    // Return empty array instead of error to prevent frontend issues
    res.status(200).json([]);
  }
}
// pages/api/debug-products.js
import { query } from '../../lib/db';

export default async function handler(req, res) {
  try {
    console.log('Testing database connection...');
    
    // Test 1: Check if products table exists and has data
    const products = await query('SELECT * FROM products');
    console.log('Raw products:', products);
    
    // Test 2: Check if stock_levels table exists and has data
    const stockLevels = await query('SELECT * FROM stock_levels');
    console.log('Stock levels:', stockLevels);
    
    // Test 3: Try the complex query
    const complexQuery = await query(`
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.unit_of_measure,
        p.minimum_stock_level,
        COALESCE(SUM(sl.quantity), 0) as total_stock
      FROM products p
      LEFT JOIN stock_levels sl ON p.id = sl.product_id
      GROUP BY p.id
    `);
    console.log('Complex query result:', complexQuery);

    res.status(200).json({
      products,
      stockLevels,
      complexQuery,
      productsCount: products.length,
      stockLevelsCount: stockLevels.length,
      complexQueryCount: complexQuery.length
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ 
      error: error.message,
      code: error.code 
    });
  }
}
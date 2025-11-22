// pages/api/products.js
import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    try {
      console.log('Fetching products...');
      
      // First, let's try a simple query to see if we get any products
      const simpleProducts = await query('SELECT * FROM products ORDER BY created_at DESC');
      console.log('Simple products query result:', simpleProducts);
      
      if (simpleProducts.length === 0) {
        console.log('No products found in database');
        return res.status(200).json([]);
      }

      // If we have products, try to get stock levels for each
      const productsWithStock = await Promise.all(
        simpleProducts.map(async (product) => {
          try {
            const stockResult = await query(
              'SELECT COALESCE(SUM(quantity), 0) as total_stock FROM stock_levels WHERE product_id = ?',
              [product.id]
            );
            
            return {
              ...product,
              total_stock: stockResult[0]?.total_stock || 0
            };
          } catch (stockError) {
            console.error(`Error getting stock for product ${product.id}:`, stockError);
            return {
              ...product,
              total_stock: 0
            };
          }
        })
      );

      console.log('Final products with stock:', productsWithStock);
      res.status(200).json(productsWithStock);

    } catch (error) {
      console.error('Error in products API:', error);
      res.status(500).json({ 
        message: 'Error fetching products',
        error: error.message,
        code: error.code
      });
    }
  }

  if (req.method === 'POST') {
    try {
      const { name, sku, category_id, unit_of_measure, minimum_stock_level, description } = req.body;

      // Validate required fields
      if (!name || !sku) {
        return res.status(400).json({ message: 'Name and SKU are required' });
      }

      // Check if SKU exists
      const existing = await query('SELECT id FROM products WHERE sku = ?', [sku]);
      if (existing.length > 0) {
        return res.status(400).json({ message: 'SKU already exists' });
      }

      // Insert product
      const result = await query(
        'INSERT INTO products (name, sku, category_id, unit_of_measure, minimum_stock_level, description) VALUES (?, ?, ?, ?, ?, ?)',
        [name, sku, category_id || null, unit_of_measure, minimum_stock_level || 0, description || '']
      );

      console.log('Product created with ID:', result.insertId);
      
      res.status(201).json({ 
        message: 'Product created successfully',
        productId: result.insertId 
      });

    } catch (error) {
      console.error('Error creating product:', error);
      res.status(500).json({ 
        message: 'Error creating product',
        error: error.message 
      });
    }
  }
}
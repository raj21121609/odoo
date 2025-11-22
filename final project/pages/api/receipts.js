import { query } from '../../lib/db';

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (req.method === 'GET') {
    try {
      const receipts = await query(`
        SELECT 
          r.*,
          w.name as warehouse_name,
          COUNT(ri.id) as items_count
        FROM receipts r
        LEFT JOIN warehouse w ON r.warehouse_id = w.id
        LEFT JOIN receipt_items ri ON r.id = ri.receipt_id
        GROUP BY r.id
        ORDER BY r.created_at DESC
      `);
      res.status(200).json(receipts);
    } catch (error) {
      console.error('Error fetching receipts:', error);
      res.status(500).json({ 
        message: 'Error fetching receipts',
        error: error.message 
      });
    }
  }

  if (req.method === 'POST') {
    const { supplier_name, warehouse_id, items } = req.body;

    console.log('Creating receipt with data:', { supplier_name, warehouse_id, items });

    // Validate required fields
    if (!supplier_name || !warehouse_id || !items || items.length === 0) {
      return res.status(400).json({ 
        message: 'Supplier name, warehouse, and at least one item are required' 
      });
    }

    try {
      // Check if warehouse exists
      const warehouseCheck = await query('SELECT id FROM warehouse WHERE id = ?', [warehouse_id]);
      if (warehouseCheck.length === 0) {
        return res.status(400).json({ message: 'Invalid warehouse selected' });
      }

      // Check if all products exist
      for (const item of items) {
        const productCheck = await query('SELECT id FROM products WHERE id = ?', [item.product_id]);
        if (productCheck.length === 0) {
          return res.status(400).json({ message: `Invalid product selected: ${item.product_id}` });
        }
      }

      // Generate receipt number
      const receiptNumber = 'REC-' + Date.now();
      
      console.log('Inserting receipt with number:', receiptNumber);
      
      // Create receipt - FIXED: using supplier_name (with two L's)
      const receiptResult = await query(
        'INSERT INTO receipts (receipt_number, supplier_name, warehouse_id, created_by) VALUES (?, ?, ?, ?)',
        [receiptNumber, supplier_name, warehouse_id, 1] // Using user ID 1 for now
      );

      const receiptId = receiptResult.insertId;
      console.log('Receipt created with ID:', receiptId);

      // Add receipt items
      for (const item of items) {
        console.log('Adding receipt item:', item);
        await query(
          'INSERT INTO receipt_items (receipt_id, product_id, quantity, received_quantity) VALUES (?, ?, ?, ?)',
          [receiptId, item.product_id, item.quantity, item.quantity] // Set received_quantity = quantity
        );

        // Update stock levels
        await updateStockLevel(item.product_id, warehouse_id, item.quantity, 'receipt', receiptId);
      }

      console.log('Receipt created successfully');
      res.status(201).json({ 
        message: 'Receipt created successfully',
        receiptId: receiptId
      });

    } catch (error) {
      console.error('Error creating receipt:', error);
      res.status(500).json({ 
        message: 'Error creating receipt',
        error: error.message,
        code: error.code,
        sql: error.sql
      });
    }
  }
}

// Helper function to update stock levels and ledger
async function updateStockLevel(productId, warehouseId, quantity, documentType, documentId) {
  try {
    console.log(`Updating stock for product ${productId} in warehouse ${warehouseId}: +${quantity}`);
    
    // Check if stock level exists
    const existingStock = await query(
      'SELECT quantity FROM stock_levels WHERE product_id = ? AND warehouse_id = ?',
      [productId, warehouseId]
    );

    let newQuantity;
    
    if (existingStock.length > 0) {
      // Update existing stock
      newQuantity = existingStock[0].quantity + quantity;
      await query(
        'UPDATE stock_levels SET quantity = ? WHERE product_id = ? AND warehouse_id = ?',
        [newQuantity, productId, warehouseId]
      );
      console.log(`Updated existing stock: ${existingStock[0].quantity} -> ${newQuantity}`);
    } else {
      // Insert new stock level
      newQuantity = quantity;
      await query(
        'INSERT INTO stock_levels (product_id, warehouse_id, quantity) VALUES (?, ?, ?)',
        [productId, warehouseId, quantity]
      );
      console.log(`Created new stock level: ${quantity}`);
    }

    // Add to stock ledger
    await query(
      'INSERT INTO stock_ledger (product_id, warehouse_id, document_type, document_id, quantity_change, new_quantity) VALUES (?, ?, ?, ?, ?, ?)',
      [productId, warehouseId, documentType, documentId, quantity, newQuantity]
    );

    console.log('Stock ledger updated');

  } catch (error) {
    console.error('Error updating stock level:', error);
    throw error;
  }
}
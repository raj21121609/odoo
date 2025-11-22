const mysql = require('mysql2/promise');
require('dotenv').config();

async function initializeDatabase() {
  try {
    // Create connection without database
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    console.log('Connected to MySQL server');

    // Create database if it doesn't exist
    await connection.execute('CREATE DATABASE IF NOT EXISTS inventory_db');
    console.log('Database created or already exists');

    // Use the database
    await connection.execute('USE inventory_db');
    console.log('Using inventory_db');

    // Create tables
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role ENUM('inventory_manager', 'warehouse_staff') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS otp_verification (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        opt VARCHAR(6) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE
      )`,

      `CREATE TABLE IF NOT EXISTS warehouse (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sku VARCHAR(100) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        category_id INT,
        unit_of_measure VARCHAR(50),
        minimum_stock_level INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )`,

      `CREATE TABLE IF NOT EXISTS stock_levels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        warehouse_id INT NOT NULL,
        quantity INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (warehouse_id) REFERENCES warehouse(id),
        UNIQUE KEY unique_product_warehouse (product_id, warehouse_id)
      )`,

      `CREATE TABLE IF NOT EXISTS receipts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        receipt_number VARCHAR(100) NOT NULL UNIQUE,
        suppiler_name VARCHAR(255) NOT NULL,
        status ENUM('draft', 'waiting', 'ready', 'done', 'cancelled') DEFAULT 'draft',
        warehouse_id INT NOT NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (warehouse_id) REFERENCES warehouse(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`,

      `CREATE TABLE IF NOT EXISTS receipt_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        receipt_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        received_quantity INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (receipt_id) REFERENCES receipts(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      `CREATE TABLE IF NOT EXISTS delivery_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_number VARCHAR(100) NOT NULL UNIQUE,
        customer_name VARCHAR(255) NOT NULL,
        status ENUM('draft', 'waiting', 'ready', 'done', 'cancelled') DEFAULT 'draft',
        warehouse_id INT NOT NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (warehouse_id) REFERENCES warehouse(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`,

      `CREATE TABLE IF NOT EXISTS delivery_order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        delivery_order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        delivered_quantity INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (delivery_order_id) REFERENCES delivery_orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      `CREATE TABLE IF NOT EXISTS internal_transfers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transfer_number VARCHAR(100) NOT NULL UNIQUE,
        from_warehouse_id INT NOT NULL,
        to_warehouse_id INT NOT NULL,
        status ENUM('draft', 'in_transit', 'completed', 'cancelled') DEFAULT 'draft',
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (from_warehouse_id) REFERENCES warehouse(id),
        FOREIGN KEY (to_warehouse_id) REFERENCES warehouse(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`,

      `CREATE TABLE IF NOT EXISTS internal_transfer_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transfer_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (transfer_id) REFERENCES internal_transfers(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      `CREATE TABLE IF NOT EXISTS stock_adjustments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        adjustment_number VARCHAR(100) NOT NULL UNIQUE,
        warehouse_id INT NOT NULL,
        reason TEXT,
        status ENUM('draft', 'approved', 'completed', 'cancelled') DEFAULT 'draft',
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (warehouse_id) REFERENCES warehouse(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )`,

      `CREATE TABLE IF NOT EXISTS stock_adjustment_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        adjustment_id INT NOT NULL,
        product_id INT NOT NULL,
        current_quantity INT NOT NULL,
        new_quantity INT NOT NULL,
        difference INT GENERATED ALWAYS AS (new_quantity - current_quantity) STORED,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (adjustment_id) REFERENCES stock_adjustments(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      `CREATE TABLE IF NOT EXISTS stock_ledger (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        warehouse_id INT NOT NULL,
        document_type ENUM('receipt', 'delivery_order', 'internal_transfer', 'stock_adjustment') NOT NULL,
        document_id INT NOT NULL,
        quantity_change INT NOT NULL,
        new_quantity INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (warehouse_id) REFERENCES warehouse(id)
      )`
    ];

    for (const tableSql of tables) {
      await connection.execute(tableSql);
    }
    console.log('All tables created successfully');

    // Insert initial data
    const initialData = [
      `INSERT IGNORE INTO warehouse (id, name, description) VALUES (1, 'Main Warehouse', 'Primary storage location')`,
      
      `INSERT IGNORE INTO categories (id, name, description) VALUES 
        (1, 'Raw Materials', 'Basic materials used in production'),
        (2, 'Finished Goods', 'Completed products ready for sale'),
        (3, 'Packaging', 'Packaging materials')`,
      
      `INSERT IGNORE INTO users (id, email, password, name, role) VALUES 
        (1, 'manager@example.com', '$2a$12$LQv3c1yqBWVHxkd0L6kZrOaTvL5v3vj7G3M7V8pK7JkZcK9p8rXW', 'Inventory Manager', 'inventory_manager'),
        (2, 'staff@example.com', '$2a$12$LQv3c1yqBWVHxkd0L6kZrOaTvL5v3vj7G3M7V8pK7JkZcK9p8rXW', 'Warehouse Staff', 'warehouse_staff')`,
      
      `INSERT IGNORE INTO products (id, sku, name, description, category_id, unit_of_measure, minimum_stock_level) VALUES 
        (1, 'STEEL-ROD-001', 'Steel Rod', 'High-quality steel rod for construction', 1, 'pieces', 10),
        (2, 'WOOD-PLANK-001', 'Wood Plank', 'Oak wood plank for furniture', 1, 'pieces', 5),
        (3, 'PACK-BOX-001', 'Cardboard Box', 'Shipping cardboard box', 3, 'pieces', 20)`,
      
      `INSERT IGNORE INTO stock_levels (product_id, warehouse_id, quantity) VALUES 
        (1, 1, 50),
        (2, 1, 3),
        (3, 1, 25)`
    ];

    for (const dataSql of initialData) {
      await connection.execute(dataSql);
    }
    console.log('Initial data inserted successfully');

    console.log('Database initialization completed successfully!');
    await connection.end();
    
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

initializeDatabase();
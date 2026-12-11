const mysql = require('mysql2');
const logger = require('./logger');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool;
let isConnected = false;

function initPool() {
    pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'fertilizer_db',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        multipleStatements: false
    }).promise();
    return pool;
}

async function connectWithRetry() {
    if (!pool) {
        initPool();
    }
    
    try {
        const conn = await pool.getConnection();
        isConnected = true;
        logger.info("MySQL Connected ✅");
        
        // Run schema initialization and migrations
        await initializeDatabase(conn);
        conn.release();
    } catch (err) {
        isConnected = false;
        logger.error(`Database connection failed: ${err.message}. Retrying in 5 seconds...`);
        setTimeout(connectWithRetry, 5000);
    }
}

async function initializeDatabase(conn) {
    try {
        const schemaPath = path.join(__dirname, '..', '..', 'schema.sql');
        if (fs.existsSync(schemaPath)) {
            logger.info(`Initializing Schema from: ${schemaPath}`);
            const schema = fs.readFileSync(schemaPath, 'utf8');
            
            const sanitizedSchema = schema
                .split(';')
                .filter(q => !q.trim().toLowerCase().startsWith('create database') && !q.trim().toLowerCase().startsWith('use'))
                .join(';');
                
            if (sanitizedSchema.trim()) {
               await pool.query(sanitizedSchema);
               logger.info("Database Schema Ready 🗸");
            }
        }
        
        // Safe migrations
        const [cols] = await pool.query(`SHOW COLUMNS FROM products LIKE 'image'`);
        if (cols.length === 0) {
            await pool.query(`ALTER TABLE products ADD COLUMN image TEXT DEFAULT NULL`);
            logger.info("Migration: 'image' column added to products ✅");
        }

        const [gstCols] = await pool.query(`SHOW COLUMNS FROM products LIKE 'gst_rate'`);
        if (gstCols.length === 0) {
            await pool.query(`ALTER TABLE products ADD COLUMN gst_rate DECIMAL(5,2) DEFAULT 0.00`);
            logger.info("Migration: 'gst_rate' column added to products ✅");
        }
        
        const [salesCols] = await pool.query(`SHOW COLUMNS FROM sales LIKE 'subtotal'`);
        if (salesCols.length === 0) {
            await pool.query(`ALTER TABLE sales ADD COLUMN subtotal DECIMAL(10,2) DEFAULT 0.00 AFTER customer_name`);
            await pool.query(`ALTER TABLE sales ADD COLUMN paid_amount DECIMAL(10,2) DEFAULT 0.00 AFTER total`);
            await pool.query(`ALTER TABLE sales ADD COLUMN balance_amount DECIMAL(10,2) DEFAULT 0.00 AFTER paid_amount`);
            await pool.query(`ALTER TABLE sales ADD COLUMN status ENUM('Paid', 'Credit') DEFAULT 'Paid' AFTER balance_amount`);
            logger.info("Migration: Ledger columns added to sales ✅");
        }

        // Seed products if empty
        const [products] = await pool.query('SELECT COUNT(*) as count FROM products');
        if (products[0].count === 0) {
            logger.info("Seeding initial products...");
            const defaultProducts = [
                ['Urea Fertilizer', 'Fertilizer', 350.00, 100, 'In Stock'],
                ['DAP Fertilizer', 'Fertilizer', 1200.00, 50, 'In Stock'],
                ['NPK 19:19:19', 'Fertilizer', 150.00, 200, 'In Stock'],
                ['Potash', 'Fertilizer', 850.00, 30, 'In Stock'],
                ['Monocrotophos', 'Pesticide', 450.00, 10, 'Low Stock'],
                ['Neem Oil', 'Bio-Pesticide', 180.00, 0, 'Out of Stock']
            ];
            const seedSql = 'INSERT INTO products (name, category, price, stock, status) VALUES ?';
            await pool.query(seedSql, [defaultProducts]);
            logger.info("Products Seeded 🗸");
        }
    } catch (err) {
        logger.error(`Database initialization/migration error: ${err.message}`, { error: err });
    }
}

// Start connection process immediately
connectWithRetry();

module.exports = {
    getPool: () => {
        if (!pool) initPool();
        return pool;
    },
    getConnectionStatus: () => isConnected
};

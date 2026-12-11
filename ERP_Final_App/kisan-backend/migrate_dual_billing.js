/**
 * migrate_dual_billing.js
 * ─────────────────────────────────────────────────────────────
 * Safe, idempotent migration for the dual-billing (Retail + Wholesale) ERP.
 * Run with: node migrate_dual_billing.js
 * 
 * Adds to products:
 *   - bag_weight, purchase_price_per_kg, purchase_price_per_bag
 *   - selling_price_per_kg, selling_price_per_bag
 *   - wholesale_price_per_kg, wholesale_price_per_bag
 *   - unit_type, secondary_unit, unit_size, stock_unit, stock_base_qty
 *
 * Adds to sale_items:
 *   - unit, original_price, item_discount, final_price, profit, billing_type
 *
 * Adds to sales:
 *   - billing_type, transport_charges, loading_charges, invoice_notes
 *
 * Adds to customers:
 *   - customer_type (retail / wholesale)
 * ─────────────────────────────────────────────────────────────
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const DB_CONFIG = {
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME     || 'kisan_pos'
};

async function addColumnIfMissing(conn, table, column, definition) {
    const [cols] = await conn.query(`DESCRIBE ${table}`);
    const exists = cols.some(c => c.Field === column);
    if (!exists) {
        console.log(`  ✚  Adding [${table}].${column} ...`);
        await conn.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        console.log(`  ✔  Done.`);
    } else {
        console.log(`  ⊘  [${table}].${column} already exists — skipped.`);
    }
}

async function run() {
    console.log('\n═══════════════════════════════════════════════════');
    console.log('  Dual Billing ERP — Database Migration v3.0');
    console.log('═══════════════════════════════════════════════════\n');

    const conn = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Connected to MySQL:', DB_CONFIG.database, '\n');

    try {
        // ─── 1. PRODUCTS TABLE ────────────────────────────────────────────────
        console.log('── products table ──────────────────────────────────');

        await addColumnIfMissing(conn, 'products', 'barcode',
            'VARCHAR(50) DEFAULT NULL AFTER name');

        await addColumnIfMissing(conn, 'products', 'hsn_code',
            'VARCHAR(20) DEFAULT NULL AFTER barcode');

        await addColumnIfMissing(conn, 'products', 'bag_weight',
            'DECIMAL(10,3) DEFAULT 50.000 AFTER hsn_code');

        await addColumnIfMissing(conn, 'products', 'purchase_price_per_kg',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER bag_weight');

        await addColumnIfMissing(conn, 'products', 'purchase_price_per_bag',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER purchase_price_per_kg');

        await addColumnIfMissing(conn, 'products', 'selling_price_per_kg',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER purchase_price_per_bag');

        await addColumnIfMissing(conn, 'products', 'selling_price_per_bag',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER selling_price_per_kg');

        await addColumnIfMissing(conn, 'products', 'wholesale_price_per_kg',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER selling_price_per_bag');

        await addColumnIfMissing(conn, 'products', 'wholesale_price_per_bag',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER wholesale_price_per_kg');

        await addColumnIfMissing(conn, 'products', 'unit_type',
            "VARCHAR(20) DEFAULT 'KG' AFTER wholesale_price_per_bag");

        await addColumnIfMissing(conn, 'products', 'secondary_unit',
            "VARCHAR(20) DEFAULT 'Bag' AFTER unit_type");

        await addColumnIfMissing(conn, 'products', 'unit_size',
            'DECIMAL(10,3) DEFAULT 50.000 AFTER secondary_unit');

        await addColumnIfMissing(conn, 'products', 'stock_unit',
            "VARCHAR(20) DEFAULT 'Bag' AFTER unit_size");

        await addColumnIfMissing(conn, 'products', 'stock_base_qty',
            'DECIMAL(12,3) DEFAULT 0.000 AFTER stock_unit');

        await addColumnIfMissing(conn, 'products', 'is_deleted',
            'TINYINT(1) DEFAULT 0');

        // Backfill selling_price_per_bag from price column where it's 0
        console.log('\n  ↺  Backfilling selling_price_per_bag from price column...');
        await conn.query(`
            UPDATE products 
            SET selling_price_per_bag = price,
                stock_base_qty = stock * GREATEST(unit_size, 1)
            WHERE selling_price_per_bag = 0 AND price > 0
        `);
        console.log('  ✔  Backfill done.\n');

        // ─── 2. SALE_ITEMS TABLE ──────────────────────────────────────────────
        console.log('── sale_items table ────────────────────────────────');

        await addColumnIfMissing(conn, 'sale_items', 'unit',
            "VARCHAR(20) DEFAULT 'Bag' AFTER total");

        await addColumnIfMissing(conn, 'sale_items', 'original_price',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER unit');

        await addColumnIfMissing(conn, 'sale_items', 'item_discount',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER original_price');

        await addColumnIfMissing(conn, 'sale_items', 'final_price',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER item_discount');

        await addColumnIfMissing(conn, 'sale_items', 'profit',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER final_price');

        await addColumnIfMissing(conn, 'sale_items', 'billing_type',
            "ENUM('Retail','Wholesale') DEFAULT 'Retail' AFTER profit");

        // ─── 3. SALES TABLE ───────────────────────────────────────────────────
        console.log('\n── sales table ─────────────────────────────────────');

        await addColumnIfMissing(conn, 'sales', 'billing_type',
            "ENUM('Retail','Wholesale') DEFAULT 'Retail' AFTER payment_details");

        await addColumnIfMissing(conn, 'sales', 'transport_charges',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER billing_type');

        await addColumnIfMissing(conn, 'sales', 'loading_charges',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER transport_charges');

        await addColumnIfMissing(conn, 'sales', 'invoice_discount',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER loading_charges');

        await addColumnIfMissing(conn, 'sales', 'total_profit',
            'DECIMAL(10,2) DEFAULT 0.00 AFTER invoice_discount');

        await addColumnIfMissing(conn, 'sales', 'invoice_notes',
            "TEXT DEFAULT NULL AFTER total_profit");

        await addColumnIfMissing(conn, 'sales', 'is_deleted',
            'TINYINT(1) DEFAULT 0');

        // ─── 4. CUSTOMERS TABLE ───────────────────────────────────────────────
        console.log('\n── customers table ─────────────────────────────────');

        await addColumnIfMissing(conn, 'customers', 'customer_type',
            "ENUM('Retail','Wholesale') DEFAULT 'Retail' AFTER village");

        await addColumnIfMissing(conn, 'customers', 'gstin',
            'VARCHAR(20) DEFAULT NULL AFTER customer_type');

        await addColumnIfMissing(conn, 'customers', 'address',
            'TEXT DEFAULT NULL AFTER gstin');

        await addColumnIfMissing(conn, 'customers', 'is_deleted',
            'TINYINT(1) DEFAULT 0');

        // ─── 5. STOCK HISTORY TABLE ───────────────────────────────────────────
        console.log('\n── stock_history table ─────────────────────────────');
        await conn.query(`
            CREATE TABLE IF NOT EXISTS stock_history (
                id               INT AUTO_INCREMENT PRIMARY KEY,
                product_id       INT NOT NULL,
                operation        ENUM('ADD','REDUCE','SET') DEFAULT 'SET',
                previous_stock   DECIMAL(12,3) DEFAULT 0,
                adjustment_value DECIMAL(12,3) DEFAULT 0,
                final_stock      DECIMAL(12,3) DEFAULT 0,
                created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            )
        `);
        console.log('  ✔  stock_history table ready.');

        // ─── 6. STOCK SELLING DETAILS TABLE ──────────────────────────────────
        console.log('\n── stock_selling_details table ─────────────────────');
        await conn.query(`
            CREATE TABLE IF NOT EXISTS stock_selling_details (
                product_id   INT PRIMARY KEY,
                mrp_price    DECIMAL(10,2) DEFAULT 0.00,
                selling_price DECIMAL(10,2) DEFAULT 0.00,
                created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            )
        `);
        console.log('  ✔  stock_selling_details table ready.\n');

        console.log('═══════════════════════════════════════════════════');
        console.log('  ✅  Migration complete! All tables are ready.');
        console.log('═══════════════════════════════════════════════════\n');

    } catch (err) {
        console.error('\n❌ Migration failed:', err.message);
        console.error(err.stack);
        process.exit(1);
    } finally {
        await conn.end();
    }
}

run();

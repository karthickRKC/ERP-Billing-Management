const mysql = require('mysql2/promise');
async function updateSchema() {
    try {
        const conn = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '1234',
            database: 'kisan_pos'
        });
        
        const [columns] = await conn.query('DESCRIBE products');
        const colNames = columns.map(c => c.Field);

        if (!colNames.includes('wholesale_price_per_bag')) {
            console.log('Adding wholesale_price_per_bag to products...');
            await conn.query('ALTER TABLE products ADD COLUMN wholesale_price_per_bag DECIMAL(10, 2) DEFAULT 0.00 AFTER selling_price_per_bag');
        }
        if (!colNames.includes('wholesale_price_per_kg')) {
            console.log('Adding wholesale_price_per_kg to products...');
            await conn.query('ALTER TABLE products ADD COLUMN wholesale_price_per_kg DECIMAL(10, 2) DEFAULT 0.00 AFTER wholesale_price_per_bag');
        }

        const [salesColumns] = await conn.query('DESCRIBE sales');
        const salesColNames = salesColumns.map(c => c.Field);

        if (!salesColNames.includes('billing_type')) {
            console.log('Adding billing_type to sales...');
            await conn.query("ALTER TABLE sales ADD COLUMN billing_type ENUM('Retail', 'Wholesale') DEFAULT 'Retail' AFTER payment_details");
        }

        console.log('Schema updated successfully');
        await conn.end();
    } catch (err) {
        console.error('Error updating schema:', err);
    }
}
updateSchema();

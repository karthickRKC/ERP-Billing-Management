const mysql = require('mysql2/promise');
async function test() {
    try {
        const conn = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '1234',
            database: 'kisan_pos'
        });
        console.log('Connected to MySQL');
        const [rows] = await conn.query('SELECT * FROM stock_selling_details');
        console.log('Rows:', JSON.stringify(rows, null, 2));
        const [products] = await conn.query('SELECT id, name FROM products LIMIT 5');
        console.log('Products:', JSON.stringify(products, null, 2));
        await conn.end();
    } catch (err) {
        console.error('Error:', err);
    }
}
test();

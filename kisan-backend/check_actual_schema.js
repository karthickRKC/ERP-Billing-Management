const mysql = require('mysql2/promise');
async function checkSchema() {
    try {
        const conn = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '1234',
            database: 'kisan_pos'
        });
        console.log('--- PRODUCTS TABLE ---');
        const [productsCols] = await conn.query('DESCRIBE products');
        console.table(productsCols);
        
        console.log('--- SALES TABLE ---');
        const [salesCols] = await conn.query('DESCRIBE sales');
        console.table(salesCols);

        await conn.end();
    } catch (err) {
        console.error('Error:', err);
    }
}
checkSchema();

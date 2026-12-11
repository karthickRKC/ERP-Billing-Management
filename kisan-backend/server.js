const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'kisan-erp-super-secret-key-2026';

// ── Helper: decode token if present (never blocks) ─────────────────────────
const attachUser = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        jwt.verify(token, JWT_SECRET, (err, user) => {
            req.user = err ? null : user;
            next();
        });
    } else {
        req.user = null;
        next();
    }
};

// ── Hard auth: only used on write routes ────────────────────────────────────
const requireAuth = (req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access denied. Please login.' });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Session expired. Please login again.' });
        req.user = user;
        next();
    });
};

const logger = require('./config/logger');
const dbModule = require('./config/db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
// Attach user info on every request (non-blocking)
app.use(attachUser);

// Serve static files from the root directory
app.use(express.static(path.join(__dirname, '..')));

// Explicit route for root index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// --- Health Check API ---
app.get('/health', (req, res) => {
    const isDbConnected = dbModule.getConnectionStatus();
    if (isDbConnected) {
        res.status(200).json({ status: 'ok', database: 'connected' });
    } else {
        res.status(503).json({ status: 'error', database: 'disconnected' });
    }
});

// --- OTP System (Temporary Memory Store) ---
const otpStore = new Map();
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

app.post('/api/send-otp', async (req, res) => {
    const { phone } = req.body;
    if (!phone || phone.length !== 10) return res.status(400).json({ error: 'Valid 10-digit phone number is required.' });

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = Date.now() + OTP_EXPIRY_MS;
    
    otpStore.set(phone, { otp, expiresAt });
    logger.info(`[OTP GENERATED] Phone: ${phone} | OTP: ${otp} | Expires in 5 mins`);

    res.json({ message: 'OTP sent (Simulation)', debug_otp: otp, mode: 'simulation' });
});

app.post('/api/verify-otp', async (req, res) => {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ error: 'Phone and OTP are required' });

    const storedData = otpStore.get(phone);
    if (!storedData) return res.status(400).json({ error: 'OTP request expired or not found. Please resend.' });
    if (Date.now() > storedData.expiresAt) {
        otpStore.delete(phone);
        return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    if (storedData.otp !== otp) return res.status(400).json({ error: 'Invalid OTP entered.' });
    
    otpStore.delete(phone); 
    logger.info(`[OTP VERIFIED] Phone: ${phone}`);
    res.json({ message: 'OTP verified successfully' });
});

// --- API ROUTES ---

// Helper to get pool dynamically
const getPool = () => dbModule.getPool();

// 1. PRODUCTS: Fetch all (Excluding deleted)
app.get('/api/products', async (req, res) => {
    try {
        const [rows] = await getPool().query('SELECT * FROM products WHERE is_deleted = 0 ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        logger.error(`Error fetching products: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error fetching products' });
    }
});

app.post('/api/products', requireAuth, async (req, res) => {
    // Support both legacy and professional field aliases
    const name = req.body.name;
    const selling_price_per_bag = req.body.selling_price_per_bag !== undefined ? req.body.selling_price_per_bag : req.body.retail_price;
    const purchase_price_per_bag = req.body.purchase_price_per_bag !== undefined ? req.body.purchase_price_per_bag : req.body.purchase_price;
    const wholesale_price_per_bag = req.body.wholesale_price_per_bag !== undefined ? req.body.wholesale_price_per_bag : req.body.wholesale_price;

    if (!name || selling_price_per_bag === undefined) {
        return res.status(400).json({ error: 'Product name and Selling Price (Retail) are required.' });
    }

    const { 
        category, image, bag_weight, 
        purchase_price_per_kg, 
        selling_price_per_kg,
        wholesale_price_per_kg,
        unit_type, secondary_unit, unit_size, stock_unit, barcode, hsn_code,
        stock, gst_rate
    } = req.body;

    const stockVal = parseFloat(stock) || 0;
    const weightVal = parseFloat(bag_weight) || 50;
    const stockBaseQty = stockVal * (parseFloat(unit_size) || 50);
    let status = 'In Stock';
    if (stockVal <= 0) status = 'Out of Stock';
    else if (stockVal < 10) status = 'Low Stock';
    try {
        const sql = `
            INSERT INTO products (
                name, category, price, stock, status, image, 
                bag_weight, purchase_price_per_kg, purchase_price_per_bag, 
                selling_price_per_kg, selling_price_per_bag,
                wholesale_price_per_kg, wholesale_price_per_bag,
                unit_type, secondary_unit, unit_size, stock_unit, stock_base_qty,
                barcode, hsn_code, gst_rate, sync_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')`;
        
        const [result] = await getPool().query(sql, [
            name, 
            category || 'General', 
            parseFloat(selling_price_per_bag) || 0, 
            stockVal, status, image || null,
            weightVal,
            parseFloat(purchase_price_per_kg) || 0,
            parseFloat(purchase_price_per_bag) || 0,
            parseFloat(selling_price_per_kg) || 0,
            parseFloat(selling_price_per_bag) || 0,
            parseFloat(wholesale_price_per_kg) || 0,
            parseFloat(wholesale_price_per_bag) || 0,
            unit_type || 'KG',
            secondary_unit || 'Bag',
            parseFloat(unit_size) || 50,
            stock_unit || 'Bag',
            stockBaseQty,
            barcode || null,
            hsn_code || null,
            parseFloat(gst_rate) || 0
        ]);
        
        const [rows] = await getPool().query('SELECT * FROM products WHERE id = ?', [result.insertId]);
        res.status(201).json({ message: 'Product added successfully', product: rows[0] });
    } catch (err) {
        console.error("POST /api/products Error:", err);
        logger.error(`Error adding product: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error adding product: ' + err.message });
    }
});

app.put('/api/products/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    const { 
        name, category, stock, image, bag_weight,
        purchase_price_per_kg, purchase_price_per_bag,
        selling_price_per_kg, selling_price_per_bag,
        wholesale_price_per_kg, wholesale_price_per_bag,
        unit_type, secondary_unit, unit_size, stock_unit,
        barcode, hsn_code, gst_rate,
        stock_operation, adjustment_value, previous_stock
    } = req.body;

    const validOps = ['ADD', 'REDUCE', 'SET'];
    const finalOp = validOps.includes(stock_operation) ? stock_operation : 'SET';

    const stockVal = parseFloat(stock) || 0;
    const weightVal = parseFloat(bag_weight) || 50;
    let status = 'In Stock';
    if (stockVal <= 0) status = 'Out of Stock';
    else if (stockVal < 10) status = 'Low Stock';
    try {
        const stockBaseQty = stockVal * (parseFloat(unit_size) || 50);

        const sql = `
            UPDATE products SET 
                name=?, category=?, price=?, stock=?, status=?, image=?, 
                bag_weight=?, purchase_price_per_kg=?, purchase_price_per_bag=?, 
                selling_price_per_kg=?, selling_price_per_bag=?,
                wholesale_price_per_kg=?, wholesale_price_per_bag=?,
                unit_type=?, secondary_unit=?, unit_size=?, stock_unit=?, stock_base_qty=?,
                barcode=?, hsn_code=?, gst_rate=?
            WHERE id=?`;
        
        await getPool().query(sql, [
            name, 
            category || 'General', 
            parseFloat(selling_price_per_bag), 
            stockVal, status, image || null,
            weightVal,
            parseFloat(purchase_price_per_kg) || 0,
            parseFloat(purchase_price_per_bag) || 0,
            parseFloat(selling_price_per_kg) || 0,
            parseFloat(selling_price_per_bag) || 0,
            parseFloat(wholesale_price_per_kg) || 0,
            parseFloat(wholesale_price_per_bag) || 0,
            unit_type || 'KG',
            secondary_unit || 'Bag',
            parseFloat(unit_size) || 50,
            stock_unit || 'Bag',
            stockBaseQty,
            barcode || null,
            hsn_code || null,
            parseFloat(gst_rate) || 0,
            id
        ]);

        // Log Stock History if adjustment was made
        if (adjustment_value > 0 || finalOp === 'SET') {
            await getPool().query(
                `INSERT INTO stock_history (product_id, operation, previous_stock, adjustment_value, final_stock) 
                 VALUES (?, ?, ?, ?, ?)`,
                [id, finalOp, parseFloat(previous_stock) || 0, parseFloat(adjustment_value) || 0, stockVal]
            );
        }
        
        const [rows] = await getPool().query('SELECT * FROM products WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
        res.json({ message: 'Product updated successfully', product: rows[0] });
    } catch (err) {
        console.error("PUT /api/products/:id Error:", err);
        logger.error(`Error updating product: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error updating product: ' + err.message });
    }
});

// 1c. PRODUCTS: Delete (Soft Delete)
app.delete('/api/products/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    try {
        await getPool().query('UPDATE products SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
        res.json({ message: 'Product deleted successfully (soft-delete)' });
    } catch (err) {
        logger.error(`Error deleting product: ${err.message}`);
        res.status(500).json({ error: 'Database error deleting product' });
    }
});

// 1d. PRODUCTS: Auto-save patch
app.patch('/api/products/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    try {
        const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = Object.values(updates);
        values.push(id);
        
        await getPool().query(`UPDATE products SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
        res.json({ message: 'Product updated successfully' });
    } catch (err) {
        logger.error(`Error auto-saving product: ${err.message}`);
        res.status(500).json({ error: 'Auto-save failed' });
    }
});

// 1e. PRODUCTS: Stock Adjustment (Add/Reduce/Damaged)
app.post('/api/products/:id/adjust', requireAuth, async (req, res) => {
    const { id } = req.params;
    const { type, amount, reason } = req.body; // type: 'add' or 'reduce'
    const adjAmt = parseFloat(amount) || 0;

    if (adjAmt <= 0) return res.status(400).json({ error: 'Adjustment amount must be greater than zero.' });

    const connection = await getPool().getConnection();
    try {
        await connection.beginTransaction();

        // 1. Fetch current product state
        const [[product]] = await connection.query('SELECT stock, stock_base_qty, unit_size, name FROM products WHERE id = ? FOR UPDATE', [id]);
        if (!product) throw new Error('Product not found');

        const unitSize = parseFloat(product.unit_size) || 1;
        const oldStock = parseFloat(product.stock) || 0;
        const oldBase  = parseFloat(product.stock_base_qty) || 0;

        let finalStock = oldStock;
        let finalBase  = oldBase;

        if (type === 'reduce') {
            finalStock = Math.max(0, oldStock - adjAmt);
            finalBase  = Math.max(0, oldBase - (adjAmt * unitSize));
        } else {
            finalStock = oldStock + adjAmt;
            finalBase  = oldBase + (adjAmt * unitSize);
        }

        let status = finalStock <= 0 ? 'Out of Stock' : (finalStock < 10 ? 'Low Stock' : 'In Stock');

        // 2. Update Product
        await connection.query(
            'UPDATE products SET stock = ?, stock_base_qty = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [finalStock, finalBase, status, id]
        );

        // 3. Log History
        await connection.query(
            'INSERT INTO stock_history (product_id, operation, previous_stock, adjustment_value, final_stock) VALUES (?, ?, ?, ?, ?)',
            [id, type.toUpperCase(), oldStock, adjAmt, finalStock]
        );

        await connection.commit();
        logger.info(`[Stock Adjustment] ${product.name} | ${type.toUpperCase()} | Amt: ${adjAmt} | Reason: ${reason || 'N/A'}`);
        
        const [[updated]] = await connection.query('SELECT * FROM products WHERE id = ?', [id]);
        res.json({ message: 'Stock adjusted successfully', product: updated });
    } catch (err) {
        await connection.rollback();
        logger.error(`Stock adjustment failed: ${err.message}`);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// 2. CUSTOMERS: Lookup by phone
app.get('/api/customers/:phone', async (req, res) => {
    try {
        const [rows] = await getPool().query('SELECT * FROM customers WHERE phone = ? AND is_deleted = 0', [req.params.phone]);
        if (rows.length > 0) {
            res.json(rows[0]);
        } else {
            res.status(404).json({ message: 'Customer not found' });
        }
    } catch (err) {
        logger.error(`Error fetching customer: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error fetching customer' });
    }
});

// 2.1 CUSTOMERS: Fetch all (Excluding deleted)
app.get('/api/customers', async (req, res) => {
    try {
        const [rows] = await getPool().query('SELECT * FROM customers WHERE is_deleted = 0 ORDER BY name ASC');
        res.json(rows);
    } catch (err) {
        logger.error(`Error fetching customers: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error fetching customers' });
    }
});

// 3. CUSTOMERS: Save or Update Farmer Profile
app.post('/api/customers', requireAuth, async (req, res) => {
    const { name, phone, village, aadhaar, customer_type, gstin, address } = req.body;
    try {
        const sql = `
            INSERT INTO customers (name, phone, village, aadhaar, customer_type, gstin, address, sync_status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, 'synced') 
            ON DUPLICATE KEY UPDATE 
            id = LAST_INSERT_ID(id),
            name = VALUES(name), village = VALUES(village), aadhaar = VALUES(aadhaar),
            customer_type = VALUES(customer_type), gstin = VALUES(gstin), address = VALUES(address),
            is_deleted = 0, updated_at = CURRENT_TIMESTAMP
        `;
        const [result] = await getPool().query(sql, [name, phone, village, aadhaar, customer_type || 'Retail', gstin || null, address || null]);
        res.json({ message: 'Customer saved successfully', id: result.insertId });
    } catch (err) {
        logger.error(`Error saving customer: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error saving customer' });
    }
});

// 3.1 CUSTOMERS: Delete (Soft Delete)
app.delete('/api/customers/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    try {
        await getPool().query('UPDATE customers SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
        res.json({ message: 'Customer removed successfully' });
    } catch (err) {
        logger.error(`Error deleting customer: ${err.message}`);
        res.status(500).json({ error: 'Database error deleting customer' });
    }
});

// 4. SALES: Create transaction with stock validation (Atomic & Hardened)
app.post('/api/sales', requireAuth, async (req, res) => {
    const saleId = req.body.saleId || req.body.id;
    const { customerId, customerName, subtotal, gst, total, paidAmount, balanceAmount, status, paymentMethod, paymentDetails, billingType, date, time, items } = req.body;

    if (!saleId) return res.status(400).json({ error: 'Sale ID is required' });
    if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Cart items are required' });

    const connection = await getPool().getConnection();
    try {
        await connection.beginTransaction();

        // ✅ 0. RESOLVE ROBUST CUSTOMER ID
        let finalCustomerId = null;
        const phone = req.body.customerPhone;
        if (phone && phone.length >= 10) {
            const [[cust]] = await connection.query('SELECT id FROM customers WHERE phone = ?', [phone]);
            if (cust) {
                finalCustomerId = cust.id;
            } else if (customerName) {
                const [ins] = await connection.query('INSERT INTO customers (name, phone, village, sync_status) VALUES (?, ?, ?, ?)', [customerName, phone, req.body.customerVillage || '', 'synced']);
                finalCustomerId = ins.insertId;
            }
        } else if (customerId && !isNaN(customerId) && customerId < 2147483647) {
            const [[cust]] = await connection.query('SELECT id FROM customers WHERE id = ?', [customerId]);
            if (cust) finalCustomerId = cust.id;
        }

        // ✅ 1. ATOMIC STOCK VALIDATION
        for (const item of items) {
            let requestedBaseQty = parseFloat(item.qty) || 0;
            const unit = String(item.unit).toLowerCase();
            const baseUnit = String(item.unit_type || 'KG').toLowerCase();
            const bulkUnit = String(item.secondary_unit || 'Bag').toLowerCase();
            const stockUnit = String(item.stock_unit || 'Bag').toLowerCase();
            const unitSize = parseFloat(item.unit_size) || 1;

            // Convert requested qty to base unit
            if (unit === bulkUnit.toLowerCase() || unit === stockUnit.toLowerCase()) {
                requestedBaseQty = requestedBaseQty * unitSize;
            } else if (unit === 'gram' || unit === 'ml') {
                if (baseUnit === 'kg' || baseUnit === 'liter') {
                    requestedBaseQty = (requestedBaseQty / 1000);
                }
            }
            // If unit is already baseUnit (e.g. KG), requestedBaseQty remains as is

            const [[product]] = await connection.query('SELECT stock_base_qty, name FROM products WHERE id = ? FOR UPDATE', [item.id]);
            if (!product) throw new Error(`Product not found: ${item.name}`);
            
            const availableBase = parseFloat(product.stock_base_qty) || 0;
            if (availableBase < requestedBaseQty) {
                throw new Error(`Insufficient stock for "${product.name}". Available: ${availableBase} ${baseUnit}`);
            }
        }

        // ✅ 2. INSERT SALE RECORD
        const { transportCharges, loadingCharges, invoiceDiscount, totalProfit, invoiceNotes } = req.body;
        const salesSql = `
            INSERT INTO sales (id, customer_id, customer_name, subtotal, gst, total, paid_amount, balance_amount, status, payment_method, payment_details, billing_type, transport_charges, loading_charges, invoice_discount, total_profit, invoice_notes, date, time, sync_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
        `;
        await connection.query(salesSql, [saleId, finalCustomerId, customerName, subtotal, gst, total, paidAmount, balanceAmount, status, paymentMethod, paymentDetails, billingType || 'Retail', parseFloat(transportCharges)||0, parseFloat(loadingCharges)||0, parseFloat(invoiceDiscount)||0, parseFloat(totalProfit)||0, invoiceNotes||null, date, time]);

        // ✅ 3. DEDUCT STOCK & INSERT ITEMS
        for (const item of items) {
            let requestedBaseQty = parseFloat(item.qty) || 0;
            const unit = String(item.unit).toLowerCase();
            const baseUnit = String(item.unit_type || 'KG').toLowerCase();
            const bulkUnit = String(item.secondary_unit || 'Bag').toLowerCase();
            const stockUnit = String(item.stock_unit || 'Bag').toLowerCase();
            const unitSize = parseFloat(item.unit_size) || 1;

            if (unit === bulkUnit.toLowerCase() || unit === stockUnit.toLowerCase()) {
                requestedBaseQty = requestedBaseQty * unitSize;
            } else if (unit === 'gram' || unit === 'ml') {
                if (baseUnit === 'kg' || baseUnit === 'liter') {
                    requestedBaseQty = (requestedBaseQty / 1000);
                }
            }

            let bagPrice = parseFloat(item.price) || 0;

            // ✅ Calculate profit per item
            const originalPrice = parseFloat(item.price) || 0;
            const purchasePrice = parseFloat(item.purchase_price_per_bag) || parseFloat(item.purchase_price_per_kg || 0) * (parseFloat(item.unit_size) || 50) || 0;
            const itemDiscount  = parseFloat(item.discount) || 0;
            const finalPrice    = originalPrice - itemDiscount;
            const itemProfit    = purchasePrice > 0 ? ((finalPrice - purchasePrice) * parseFloat(item.qty)) : 0;
            const itemBillingType = billingType || 'Retail';

            await connection.query(
                'INSERT INTO sale_items (sale_id, product_id, product_name, qty, price, total, unit, original_price, item_discount, final_price, profit, billing_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [saleId, item.id, item.name, parseFloat(item.qty), bagPrice, (parseFloat(item.total) || 0), item.unit || 'Bag', originalPrice, itemDiscount, finalPrice, itemProfit, itemBillingType]
            );
            
            // Update BOTH base qty and virtual bulk stock
            const [[oldProd]] = await connection.query('SELECT stock FROM products WHERE id = ?', [item.id]);
            // Update BOTH base qty and virtual bulk stock, AND RECALCULATE STATUS
            await connection.query(`
                UPDATE products SET 
                    stock_base_qty = stock_base_qty - ?, 
                    stock = (stock_base_qty - ?) / ?, 
                    status = CASE 
                        WHEN (stock_base_qty - ?) / ? <= 0 THEN 'Out of Stock'
                        WHEN (stock_base_qty - ?) / ? < 10 THEN 'Low Stock'
                        ELSE 'In Stock'
                    END,
                    updated_at = CURRENT_TIMESTAMP 
                WHERE id = ?`, 
            [requestedBaseQty, requestedBaseQty, unitSize, requestedBaseQty, unitSize, requestedBaseQty, unitSize, item.id]);
            
            // ✅ Log to stock_history for audit
            await connection.query(
                'INSERT INTO stock_history (product_id, operation, previous_stock, adjustment_value, final_stock) VALUES (?, "SALE", ?, ?, (SELECT stock FROM products WHERE id = ?))',
                [item.id, parseFloat(oldProd?.stock)||0, parseFloat(item.qty), item.id]
            );
        }

        // ✅ 4. UPDATE CUSTOMER CREDIT
        if (paymentMethod === 'Credit' && finalCustomerId) {
            await connection.query('UPDATE customers SET credit = credit + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [balanceAmount, finalCustomerId]);
            await connection.query('INSERT INTO credit_history (customer_id, sale_id, amount_add, balance_after) VALUES (?, ?, ?, (SELECT credit FROM customers WHERE id = ?))', [finalCustomerId, saleId, balanceAmount, finalCustomerId]);
        }

        // ✅ 5. FETCH UPDATED STOCK FOR RESPONSE
        const [updatedProducts] = await connection.query('SELECT id, stock, stock_base_qty, status FROM products WHERE id IN (?)', [items.map(i => i.id)]);
        
        await connection.commit();
        logger.info(`[ERP] Sale processed: ${saleId}`);
        res.json({ message: 'Sale recorded successfully', saleId, updatedProducts });
    } catch (err) {
        await connection.rollback();
        logger.error(`[ERP Error] Sale transaction failed: ${err.message}`);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// 4a. PAYMENTS: Receive credit payment
app.post('/api/payments', requireAuth, async (req, res) => {
    const { customerId, amount, id, date, time } = req.body;
    if (!customerId || !amount) return res.status(400).json({ error: 'Customer ID and amount are required' });

    const connection = await getPool().getConnection();
    try {
        await connection.beginTransaction();

        // Update customer balance
        await connection.query('UPDATE customers SET credit = GREATEST(0, credit - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [amount, customerId]);
        
        // Log in credit history
        await connection.query('INSERT INTO credit_history (customer_id, sale_id, amount_paid, balance_after) VALUES (?, ?, ?, (SELECT credit FROM customers WHERE id = ?))', [customerId, id || 'PAY-REF', amount, customerId]);

        // Record as a "Payment Received" sale entry for analytics
        const paymentSql = `
            INSERT INTO sales (id, customer_id, customer_name, subtotal, gst, total, paid_amount, balance_amount, status, payment_method, date, time, sync_status)
            VALUES (?, ?, (SELECT name FROM customers WHERE id=?), ?, 0, ?, ?, 0, 'Paid', 'Cash', ?, ?, 'synced')
        `;
        await connection.query(paymentSql, [id || `PAY-${Date.now()}`, customerId, customerId, amount, amount, amount, date || new Date().toISOString().split('T')[0], time || '00:00:00']);

        await connection.commit();
        res.json({ message: 'Payment received and synced successfully' });
    } catch (err) {
        await connection.rollback();
        logger.error(`[ERP Error] Payment failed: ${err.message}`);
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// 4b. CUSTOMERS: Fetch dealer ledger (Sales + Payments)
app.get('/api/customers/:id/ledger', async (req, res) => {
    const { id } = req.params;
    try {
        const [sales] = await getPool().query(
            'SELECT * FROM sales WHERE customer_id = ? AND is_deleted = 0 ORDER BY date DESC, time DESC', 
            [id]
        );
        const [payments] = await getPool().query(
            'SELECT * FROM credit_history WHERE customer_id = ? ORDER BY created_at DESC', 
            [id]
        );
        res.json({ sales, payments });
    } catch (err) {
        logger.error(`Error fetching customer ledger: ${err.message}`);
        res.status(500).json({ error: 'Database error fetching ledger' });
    }
});
app.get('/api/sales', async (req, res) => {
    try {
        const includeArchived = req.query.includeArchived === 'true';
        let sql = 'SELECT * FROM sales WHERE is_deleted = 0';
        if (!includeArchived) {
            sql += ' AND (is_analytics_cleared = 0 OR is_analytics_cleared IS NULL)';
        }
        sql += ' ORDER BY date DESC, time DESC LIMIT 200';
        const [rows] = await getPool().query(sql);
        res.json(rows);
    } catch (err) {
        logger.error(`Error fetching sales: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error fetching sales history' });
    }
});

// 5a. PRODUCTS: Fast stock snapshot — returns only id/stock/status for rapid post-sale UI sync
app.get('/api/products/stock-snapshot', async (req, res) => {
    try {
        const [rows] = await getPool().query('SELECT id, stock, status FROM products WHERE is_deleted = 0');
        res.json(rows);
    } catch (err) {
        logger.error(`Error fetching stock snapshot: ${err.message}`);
        res.status(500).json({ error: 'Database error fetching stock snapshot' });
    }
});

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
    const { username, password, email, role } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);
        const sql = `INSERT INTO users (username, password_hash, email, role) VALUES (?, ?, ?, ?)`;
        const [result] = await getPool().query(sql, [username, password_hash, email, role || 'User']);
        logger.info(`User registered successfully: ${username}`);
        res.status(201).json({ message: 'User registered successfully', userId: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Username already exists' });
        logger.error(`Registration error: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await getPool().query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length === 0) return res.status(401).json({ error: 'Invalid username or password' });

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) return res.status(401).json({ error: 'Invalid username or password' });

        delete user.password_hash;
        
        // Generate JWT token
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        logger.info(`User logged in: ${username}`);
        res.json({ message: 'Login successful', user, token });
    } catch (err) {
        logger.error(`Login error: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Login verification failed' });
    }
});

const PORT = process.env.PORT || 5000;

// ─── Helper: add column if missing ────────────────────────────────────────
const addColIfMissing = async (table, column, definition) => {
    try {
        const [cols] = await getPool().query(`DESCRIBE ${table}`);
        if (!cols.some(c => c.Field === column)) {
            await getPool().query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
            logger.info(`[Migration] Added [${table}].${column}`);
        }
    } catch (e) {
        logger.warn(`[Migration] Could not add [${table}].${column}: ${e.message}`);
    }
};

// Init + auto-migrate DB tables on startup
const initDb = async () => {
    try {
        // ── products columns ──────────────────────────────────────────────
        await addColIfMissing('products', 'bag_weight',             'DECIMAL(10,3) DEFAULT 50.000');
        await addColIfMissing('products', 'purchase_price_per_kg',  'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'purchase_price_per_bag', 'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'selling_price_per_kg',   'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'selling_price_per_bag',  'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'wholesale_price_per_kg',  'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'wholesale_price_per_bag', 'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('products', 'unit_type',      "VARCHAR(20) DEFAULT 'KG'");
        await addColIfMissing('products', 'secondary_unit', "VARCHAR(20) DEFAULT 'Bag'");
        await addColIfMissing('products', 'unit_size',      'DECIMAL(10,3) DEFAULT 50.000');
        await addColIfMissing('products', 'stock_unit',     "VARCHAR(20) DEFAULT 'Bag'");
        await addColIfMissing('products', 'stock_base_qty', 'DECIMAL(12,3) DEFAULT 0.000');
        await addColIfMissing('products', 'is_deleted',     'TINYINT(1) DEFAULT 0');
        await addColIfMissing('products', 'sync_status',    "ENUM('synced','pending','failed') DEFAULT 'synced'");

        // Backfill selling_price_per_bag from the old `price` column
        await getPool().query(`
            UPDATE products 
            SET selling_price_per_bag = price,
                stock_base_qty = stock * GREATEST(COALESCE(unit_size,50), 1)
            WHERE selling_price_per_bag = 0 AND price > 0
        `).catch(() => {});

        // ── sale_items columns ────────────────────────────────────────────
        await addColIfMissing('sale_items', 'unit',           "VARCHAR(20) DEFAULT 'Bag'");
        await addColIfMissing('sale_items', 'original_price', 'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sale_items', 'item_discount',  'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sale_items', 'final_price',    'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sale_items', 'profit',         'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sale_items', 'billing_type',   "ENUM('Retail','Wholesale') DEFAULT 'Retail'");
        await addColIfMissing('sale_items', 'is_analytics_cleared', 'TINYINT(1) DEFAULT 0');

        // ── sales columns ─────────────────────────────────────────────────
        await addColIfMissing('sales', 'billing_type',      "ENUM('Retail','Wholesale') DEFAULT 'Retail'");
        await addColIfMissing('sales', 'transport_charges', 'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sales', 'loading_charges',   'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sales', 'invoice_discount',  'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sales', 'total_profit',      'DECIMAL(10,2) DEFAULT 0.00');
        await addColIfMissing('sales', 'invoice_notes',     'TEXT DEFAULT NULL');
        await addColIfMissing('sales', 'is_deleted',        'TINYINT(1) DEFAULT 0');
        await addColIfMissing('sales', 'is_analytics_cleared', 'TINYINT(1) DEFAULT 0');
        await addColIfMissing('sales', 'sync_status',       "ENUM('synced','pending','failed') DEFAULT 'synced'");

        // ── customers columns ─────────────────────────────────────────────
        await addColIfMissing('customers', 'customer_type', "ENUM('Retail','Wholesale') DEFAULT 'Retail'");
        await addColIfMissing('customers', 'gstin',         'VARCHAR(20) DEFAULT NULL');
        await addColIfMissing('customers', 'address',       'TEXT DEFAULT NULL');
        await addColIfMissing('customers', 'is_deleted',    'TINYINT(1) DEFAULT 0');
        await addColIfMissing('customers', 'sync_status',   "ENUM('synced','pending','failed') DEFAULT 'synced'");

        // ── PROFESSIONAL ALIASES (Virtual Columns) ────────────────────────
        await addColIfMissing('products', 'purchase_price',  'DECIMAL(10,2) AS (purchase_price_per_bag) VIRTUAL');
        await addColIfMissing('products', 'retail_price',    'DECIMAL(10,2) AS (selling_price_per_bag) VIRTUAL');
        await addColIfMissing('products', 'wholesale_price', 'DECIMAL(10,2) AS (wholesale_price_per_bag) VIRTUAL');
        await addColIfMissing('sales',    'invoice_type',    "ENUM('Retail','Wholesale') AS (billing_type) VIRTUAL");
        await addColIfMissing('sale_items', 'invoice_type',  "ENUM('Retail','Wholesale') AS (billing_type) VIRTUAL");

        // ── stock_history table ───────────────────────────────────────────
        await getPool().query(`
            CREATE TABLE IF NOT EXISTS stock_history (
                id               INT AUTO_INCREMENT PRIMARY KEY,
                product_id       INT NOT NULL,
                operation        ENUM('ADD','REDUCE','SET','SALE') DEFAULT 'SET',
                previous_stock   DECIMAL(12,3) DEFAULT 0,
                adjustment_value DECIMAL(12,3) DEFAULT 0,
                final_stock      DECIMAL(12,3) DEFAULT 0,
                created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            )
        `);

        // ── stock_selling_details table ───────────────────────────────────
        await getPool().query(`
            CREATE TABLE IF NOT EXISTS stock_selling_details (
                product_id    INT PRIMARY KEY,
                mrp_price     DECIMAL(10,2) DEFAULT 0.00,
                selling_price DECIMAL(10,2) DEFAULT 0.00,
                created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            )
        `);

        // Migration to update operation enum for existing tables
        try {
            await getPool().query(`ALTER TABLE stock_history MODIFY COLUMN operation ENUM('ADD','REDUCE','SET','SALE') DEFAULT 'SET'`);
            logger.info(`[Migration] Updated stock_history operation ENUM to include SALE`);
        } catch (e) {
            logger.warn(`[Migration] Could not alter stock_history operation enum: ${e.message}`);
        }

        logger.info('[DB] All tables verified and migrations applied.');
    } catch (err) {
        logger.error('Error in initDb:', err.message);
    }
};

// --- STOCK SELLING DETAILS APIs ---

app.post('/api/stock-selling-analytics/reset', requireAuth, async (req, res) => {
    logger.info("Reset request received");
    let connection;
    try {
        connection = await getPool().getConnection();
        logger.info("DB connection successful");
        await connection.beginTransaction();
        logger.info("Transaction started");

        // 1. Ensure column exists to prevent 'Unknown column' errors
        try {
            await connection.query('ALTER TABLE sale_items ADD COLUMN is_analytics_cleared TINYINT(1) DEFAULT 0');
            logger.info("Added is_analytics_cleared column to sale_items");
        } catch (e) {
            // Ignore if column already exists
        }
        
        // 2. Reset ONLY analytics-related data (by marking them as cleared/archived)
        await connection.query('UPDATE sale_items SET is_analytics_cleared = 1');
        await connection.query('UPDATE sales SET is_analytics_cleared = 1');
        logger.info("Updated all sale items and sales to cleared/archived status");
        
        await connection.commit();
        logger.info("Analytics reset completed");
        res.json({ success: true, message: 'Analytics reset successfully' });
    } catch (err) {
        if (connection) await connection.rollback();
        logger.error(`Exact SQL/database error during reset: ${err.message}`);
        res.status(500).json({ success: false, error: err.message });
    } finally {
        if (connection) connection.release();
    }
});

app.get('/api/stock-selling-analytics', async (req, res) => {
    try {
        const sql = `
            SELECT 
                p.id AS product_id, 
                p.name AS product_name, 
                p.category, 
                p.image AS product_image,
                p.bag_weight,
                p.purchase_price_per_kg,
                p.purchase_price_per_bag,
                p.selling_price_per_kg,
                p.selling_price_per_bag,
                (p.stock + COALESCE(sales.total_sold, 0)) AS total_stock,
                COALESCE(sales.total_sold, 0) AS sold_quantity,
                p.stock AS remaining_stock
            FROM products p
            LEFT JOIN (
                SELECT product_id, SUM(qty) AS total_sold 
                FROM sale_items 
                WHERE is_analytics_cleared = 0 OR is_analytics_cleared IS NULL
                GROUP BY product_id
            ) sales ON p.id = sales.product_id
            WHERE p.is_deleted = 0
            ORDER BY p.name ASC
        `;
        const [rows] = await getPool().query(sql);
        
        let gTotals = {
            totalProducts: rows.length,
            totalStockQty: 0,
            totalSoldQty: 0,
            totalRemainingQty: 0,
            totalPurchaseAmount: 0,
            totalSellingAmount: 0,
            totalOverallProfit: 0,
            avgMargin: 0
        };

        const analytics = rows.map(row => {
            const purPrice = parseFloat(row.purchase_price_per_bag) || 0;
            const selPrice = parseFloat(row.selling_price_per_bag) || 0;
            const sold = parseFloat(row.sold_quantity) || 0;
            const remain = parseFloat(row.remaining_stock) || 0;
            const totalS = parseFloat(row.total_stock) || 0;
            
            const total_purchase = purPrice * sold;
            const total_selling = selPrice * sold;
            const total_profit = (selPrice - purPrice) * sold;
            
            // Accumulate Grand Totals
            gTotals.totalStockQty += totalS;
            gTotals.totalSoldQty += sold;
            gTotals.totalRemainingQty += remain;

            if (purPrice > 0 && selPrice > 0) {
                gTotals.totalPurchaseAmount += total_purchase;
                gTotals.totalSellingAmount += total_selling;
                gTotals.totalOverallProfit += total_profit;
            }
            
            return {
                ...row,
                total_purchase: total_purchase,
                total_selling: total_selling,
                total_profit: total_profit,
                status: remain > 10 ? 'In Stock' : (remain > 0 ? 'Low Stock' : 'Out of Stock')
            };
        });

        gTotals.avgMargin = gTotals.totalSellingAmount > 0 ? (gTotals.totalOverallProfit / gTotals.totalSellingAmount) * 100 : 0;

        res.json({
            items: analytics,
            totals: gTotals
        });
    } catch (err) {
        logger.error(`Error in stock-selling-analytics: ${err.message}`);
        res.status(500).json({ error: 'Database error generating analytics' });
    }
});

app.get('/api/stock-selling-details', async (req, res) => {
    try {
        const sql = `
            SELECT 
                p.id AS product_id, 
                p.name AS product_name, 
                p.category, 
                p.image AS product_image,
                (p.stock + COALESCE(sales.total_sold, 0)) AS total_stock,
                COALESCE(sales.total_sold, 0) AS sold_quantity,
                p.stock AS remaining_stock,
                COALESCE(s.mrp_price, 0) AS mrp_price, 
                COALESCE(s.selling_price, p.price) AS selling_price
            FROM products p
            LEFT JOIN stock_selling_details s ON p.id = s.product_id
            LEFT JOIN (
                SELECT product_id, SUM(qty) AS total_sold 
                FROM sale_items 
                GROUP BY product_id
            ) sales ON p.id = sales.product_id
            ORDER BY p.name ASC
        `;
        const [rows] = await getPool().query(sql);
        const analytics = rows.map(row => {
            const mrp = parseFloat(row.mrp_price) || 0;
            const sp = parseFloat(row.selling_price) || 0;
            const sold = parseFloat(row.sold_quantity) || 0;
            const remain = parseFloat(row.remaining_stock) || 0;
            
            const total_mrp = mrp * sold;
            const total_selling = sp * sold;
            const total_profit = (sp - mrp) * sold;
            
            return {
                ...row,
                total_mrp: total_mrp,
                total_selling: total_selling,
                total_profit: total_profit,
                status: remain > 10 ? 'In Stock' : (remain > 0 ? 'Low Stock' : 'Out of Stock')
            };
        });
        res.json(analytics);
    } catch (err) {
        logger.error(`Error fetching stock details: ${err.message}`);
        res.status(500).json({ error: 'Database error fetching stock details' });
    }
});

app.post('/api/stock-selling-details/:id', async (req, res) => {
    const { id } = req.params;
    const { mrp_price, selling_price } = req.body;
    
    if (mrp_price === undefined || selling_price === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const connection = await getPool().getConnection();
    try {
        await connection.beginTransaction();

        // 1. Update selling price in products table to keep it synced
        await connection.query('UPDATE products SET price=? WHERE id=?', [parseFloat(selling_price), id]);

        // 2. Insert or update stock_selling_details table
        // We use a robust UPSERT pattern to ensure it works across all MySQL versions
        await connection.query(`
            INSERT INTO stock_selling_details (product_id, mrp_price, selling_price) 
            VALUES (?, ?, ?) 
            ON DUPLICATE KEY UPDATE 
                mrp_price = VALUES(mrp_price), 
                selling_price = VALUES(selling_price)
        `, [id, parseFloat(mrp_price), parseFloat(selling_price)]);

        await connection.commit();
        logger.info(`✅ Stock details updated for Product ID: ${id} (MRP: ${mrp_price}, SP: ${selling_price})`);
        res.json({ message: 'Stock details updated successfully' });
    } catch (err) {
        await connection.rollback();
        logger.error(`Error updating stock details: ${err.message}`, { error: err });
        res.status(500).json({ error: 'Database error updating stock details' });
    } finally {
        connection.release();
    }
});

// --- DATA BACKUP SYSTEM (Local JSON Failsafe) ---
const runBackup = async () => {
    try {
        const tables = ['products', 'customers', 'sales', 'sale_items', 'credit_history', 'stock_selling_details'];
        const backupData = {};

        for (const table of tables) {
            const [rows] = await getPool().query(`SELECT * FROM ${table}`);
            backupData[table] = rows;
        }

        const backupPath = path.join(__dirname, 'backups');
        if (!fs.existsSync(backupPath)) fs.mkdirSync(backupPath);

        const filename = `erp_backup_${new Date().toISOString().split('T')[0]}.json`;
        fs.writeFileSync(path.join(backupPath, filename), JSON.stringify(backupData, null, 2));
        logger.info(`[ERP Backup] Snapshot saved: ${filename}`);
    } catch (err) {
        logger.error(`[ERP Backup] Failed: ${err.message}`);
    }
};

// Run backup every 6 hours
setInterval(runBackup, 6 * 60 * 60 * 1000);

app.listen(PORT, async () => {
    await initDb();
    await runBackup(); // Run once on startup
    logger.info(`Kisan Backend running on port ${PORT}`);
    logger.info(`Health check available at http://localhost:${PORT}/health`);
});

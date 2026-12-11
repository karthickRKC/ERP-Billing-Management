-- ═══════════════════════════════════════════════════════════════════
--  Kisan ERP — Dual Billing Schema (Retail + Wholesale)
--  Version 4.0  |  Safe to run on existing DBs (IF NOT EXISTS guards)
-- ═══════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS kisan_pos;
USE kisan_pos;

-- ─────────────────────────────────────────────────────────────────
-- TABLE: customers
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(255)   NOT NULL,
    phone         VARCHAR(15)    NOT NULL UNIQUE,
    aadhaar       VARCHAR(12)    UNIQUE,
    village       VARCHAR(100),
    -- Dual-billing customer type
    customer_type ENUM('Retail','Wholesale') DEFAULT 'Retail',
    gstin         VARCHAR(20)    DEFAULT NULL,
    address       TEXT           DEFAULT NULL,
    credit        DECIMAL(10,2)  DEFAULT 0.00,
    sync_status   ENUM('synced','pending','failed') DEFAULT 'synced',
    is_deleted    TINYINT(1)     DEFAULT 0,
    created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: products  (tri-price: purchase / retail / wholesale)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    name                    VARCHAR(255)   NOT NULL,
    category                VARCHAR(100),
    -- Legacy price column (kept for backward-compat, mirrors selling_price_per_bag)
    price                   DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
    stock                   DECIMAL(10,2)  DEFAULT 0.00,
    status                  ENUM('In Stock','Low Stock','Out of Stock') DEFAULT 'In Stock',
    image                   TEXT           DEFAULT NULL,
    -- Bag/Bottle/Packet physical weight
    bag_weight              DECIMAL(10,3)  DEFAULT 50.000,
    -- ── THREE-PRICE SYSTEM ──────────────────────────────────────
    purchase_price_per_kg   DECIMAL(10,2)  DEFAULT 0.00,
    purchase_price_per_bag  DECIMAL(10,2)  DEFAULT 0.00,
    selling_price_per_kg    DECIMAL(10,2)  DEFAULT 0.00,
    selling_price_per_bag   DECIMAL(10,2)  DEFAULT 0.00,  -- RETAIL price
    wholesale_price_per_kg  DECIMAL(10,2)  DEFAULT 0.00,
    wholesale_price_per_bag DECIMAL(10,2)  DEFAULT 0.00,
    -- ── PROFESSIONAL DUAL BILLING ALIASES ───────────────────────
    purchase_price          DECIMAL(10,2)  AS (purchase_price_per_bag) VIRTUAL,
    retail_price            DECIMAL(10,2)  AS (selling_price_per_bag) VIRTUAL,
    wholesale_price         DECIMAL(10,2)  AS (wholesale_price_per_bag) VIRTUAL,
    -- ── UNIT SYSTEM ─────────────────────────────────────────────
    unit_type               VARCHAR(20)    DEFAULT 'KG',    -- base unit  (KG / Liter / Unit)
    secondary_unit          VARCHAR(20)    DEFAULT 'Bag',   -- bulk unit  (Bag / Bottle / Packet)
    unit_size               DECIMAL(10,3)  DEFAULT 50.000,  -- KG per Bag
    stock_unit              VARCHAR(20)    DEFAULT 'Bag',
    stock_base_qty          DECIMAL(12,3)  DEFAULT 0.000,   -- stock in base units (KG)
    -- ── SOFT DELETE ─────────────────────────────────────────────
    sync_status             ENUM('synced','pending','failed') DEFAULT 'synced',
    is_deleted              TINYINT(1)     DEFAULT 0,
    created_at              TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: sales  (header, one row per invoice)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sales (
    id                VARCHAR(20)   PRIMARY KEY,  -- e.g. INV-20260512-0001
    customer_id       INT,
    customer_name     VARCHAR(255),
    subtotal          DECIMAL(10,2) DEFAULT 0.00,
    gst               DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total             DECIMAL(10,2) NOT NULL,
    paid_amount       DECIMAL(10,2) DEFAULT 0.00,
    balance_amount    DECIMAL(10,2) DEFAULT 0.00,
    status            ENUM('Paid','Credit')  DEFAULT 'Paid',
    payment_method    ENUM('Cash','UPI','Debit Card','Credit Card','Credit') NOT NULL DEFAULT 'Cash',
    payment_details   TEXT,
    -- ── DUAL BILLING FIELDS ──────────────────────────────────────
    billing_type      ENUM('Retail','Wholesale') DEFAULT 'Retail',
    transport_charges DECIMAL(10,2) DEFAULT 0.00,
    loading_charges   DECIMAL(10,2) DEFAULT 0.00,
    invoice_discount  DECIMAL(10,2) DEFAULT 0.00,
    total_profit      DECIMAL(10,2) DEFAULT 0.00,
    invoice_type      ENUM('Retail','Wholesale') AS (billing_type) VIRTUAL,
    invoice_notes     TEXT          DEFAULT NULL,
    -- ─────────────────────────────────────────────────────────────
    date              DATE          NOT NULL,
    time              TIME          NOT NULL,
    sync_status       ENUM('synced','pending','failed') DEFAULT 'synced',
    is_deleted        TINYINT(1)    DEFAULT 0,
    created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: sale_items  (line items per invoice)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sale_items (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    sale_id        VARCHAR(20),
    product_id     INT,
    product_name   VARCHAR(255),
    qty            DECIMAL(10,2)  NOT NULL,
    price          DECIMAL(10,2)  NOT NULL,  -- unit price at time of sale
    total          DECIMAL(10,2)  NOT NULL,
    unit           VARCHAR(20)    DEFAULT 'Bag',
    -- ── PRICING DETAIL COLUMNS ───────────────────────────────────
    original_price DECIMAL(10,2)  DEFAULT 0.00,  -- price before discount
    item_discount  DECIMAL(10,2)  DEFAULT 0.00,  -- per-item discount applied
    final_price    DECIMAL(10,2)  DEFAULT 0.00,  -- price after discount
    profit         DECIMAL(10,2)  DEFAULT 0.00,  -- (final_price - purchase_price) * qty
    invoice_type   ENUM('Retail','Wholesale') AS (billing_type) VIRTUAL,
    -- ─────────────────────────────────────────────────────────────
    FOREIGN KEY (sale_id)    REFERENCES sales(id)    ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: credit_history
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS credit_history (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    customer_id  INT,
    sale_id      VARCHAR(20),
    amount_add   DECIMAL(10,2) DEFAULT 0.00,
    amount_paid  DECIMAL(10,2) DEFAULT 0.00,
    balance_after DECIMAL(10,2),
    date         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: stock_history  (audit trail for stock adjustments)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stock_history (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    product_id       INT NOT NULL,
    operation        ENUM('ADD','REDUCE','SET') DEFAULT 'SET',
    previous_stock   DECIMAL(12,3) DEFAULT 0,
    adjustment_value DECIMAL(12,3) DEFAULT 0,
    final_stock      DECIMAL(12,3) DEFAULT 0,
    created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: stock_selling_details  (MRP + selling price overrides)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stock_selling_details (
    product_id    INT PRIMARY KEY,
    mrp_price     DECIMAL(10,2) DEFAULT 0.00,
    selling_price DECIMAL(10,2) DEFAULT 0.00,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────────
-- TABLE: users  (authentication)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(100)  UNIQUE NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    email         VARCHAR(255),
    role          ENUM('Admin','User') DEFAULT 'User',
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

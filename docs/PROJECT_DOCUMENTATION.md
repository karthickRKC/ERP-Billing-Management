# Kisan POS - Fertilizer Shop Billing System
## Project Documentation

This document serves as a comprehensive guide to understanding, maintaining, and extending the Sri Srinivasa Agency's Kisan POS system.

---

## 1. Project Overview
Kisan POS is a modern, web-based Point of Sale (POS) and inventory management system customized for fertilizer shops. It tracks products (fertilizers, pesticides, seeds), monitors inventory levels, records daily walk-in sales and credit-based farmer transactions, and prints invoices.

### Architecture Overview
The system follows a classic Client-Server architecture:
- **Frontend**: A custom Single Page Application (SPA) built entirely in vanilla HTML/CSS/JavaScript. It heavily utilizes dynamic DOM manipulation to avoid the overhead of heavy frameworks like React or Angular while maintaining blazing-fast performance.
- **Backend (API)**: A Node.js application built with Express.js that securely handles business logic, authentication, input validation, and data persistence.
- **Database**: MySQL 8.0 handles robustly structured relational data including Customers, Products, User Accounts, Sales Ledgers, and Credit History.

---

## 2. Directory Structure

```text
/ (Project Root)
├── docs/
│   └── PROJECT_DOCUMENTATION.md  # You are here
├── css/
│   └── styles.css        # The entire styling ruleset (Global tokens, Glassmorphism, Responsive UI)
├── js/
│   ├── app.js            # Core App Logic: Authentication, state management, cart operations, print formatting
│   ├── components.js     # UI Components: Dynamic HTML string templates (Layout, Forms, Billing UI)
│   ├── data.js           # Configuration: Global state definition, initial mock data, translation library
│   └── icons.js          # Offline Iconography: SVG definitions for the Phosphor icons library
├── kisan-backend/
│   ├── index.js          # Express server entry point, Auth routes, Sales routes, Products API
│   ├── package.json      # Node.js dependencies (express, cors, mysql2, bcryptjs, dotenv)
│   └── .env              # Environment configurations (Database credentials, Port)
├── schema.sql            # Core relational database tables definition
└── index.html            # Main entry point for the browser
```

---

## 3. The Frontend Core

### State Management (`js/data.js`)
All temporary application state is held within the global `state` object. 

Key properties include:
- `user`: Holds the currently authenticated user session.
- `currentPath`: determines the active view (`dashboard`, `billing`, `inventory`, etc.).
- `cart`: Array of items currently in the active checkout session.
- `tempCustomer` / `tempBillingCustomer`: Transient state buffers for tracking form data before it executes a save action to the database.

### UI Components (`js/components.js`)
Rather than relying on HTML files for each page, the application uses **Template Literals** in JavaScript mapping to specific routes.
- **`Layout()`**: Returns the primary application shell (Sidebar, Header, Content Area).
- **`Billing()`, `Dashboard()`, `Inventory()`, etc.**: Distinct modules that are conditionally injected into the `Layout`'s content area based on `state.currentPath`.

### Core Flow (`js/app.js`)
This file drives the reactivity of the application.
- `render()`: The heart of the frontend. Re-evaluates the `state` object, decides what components to render, applies dark/light themes, binds navigation highlights, and executes translation loops.
- `window.handleLogin` & `window.handleRegister`: Triggers backend `/api/auth/*` requests. Provides local fallback in case the database connection gets severed.
- `printInvoice()`: Consolidates the transaction (Cart + Customer data), deducts internal state stock levels, issues the backend `POST /api/sales` request, and spawns the Browser Print Dialog window rendering the receipt UI.

---

## 4. The Backend API & Flow (`kisan-backend/index.js`)

The Node server sits at `localhost:5000` (configurable via `.env`) and exposes standard REST CRUD operations. 

### Database Connection
It connects to a local MySQL instance using `mysql2`'s robust **Connection Pooling** to avoid bottlenecks during high-frequency billing actions.

### Key Routes
* `POST /api/auth/register`: Hashes the incoming password using `bcryptjs` and asserts constraints against duplicate usernames.
* `POST /api/auth/login`: Validates password hashes and issues session data.
* `GET /api/products`: Supplies the entire inventory array to the frontend at boot.
* `POST /api/customers`: Smart Upsert (Insert on Duplicate Key Update). Easily handles the creation of a new client or updates their details.
* `POST /api/sales`: Highly complex transaction that wraps the creation of the main Sale Invoice, maps multiple rows into `sale_items`, deducts actual rows in `products` stock, and automatically adjusts credit ledgers in `credit_history`. Wrapped tightly inside an SQL `BEGIN TRANSACTION` block. If any step fails, everything rolls back.

---

## 5. Database Schema (`schema.sql`)

- **users**: Controls system access. Secures `password_hash` strings.
- **customers**: Tracks Farmer names, 10-digit primary identity `phones`, `aadhaar`, `village` demographics, and their overarching global `credit` sum.
- **products**: Holds real-time item status and stock quantity.
- **sales**: Links a unique `INV-XXXX` identifier to a single customer, calculating gross totals, tax (`gst`), and their chosen payment mode.
- **sale_items**: Itemized ledger for historical receipts mapping exact `qty` and unit `price` locked-in at that specific point in time. 
- **credit_history**: Logs additions and deductions from a Farmer's credit balance to trace payments over the growing season.

---

## 6. How to Run This Application

1. **Start the Database**
   Ensure your MySQL server (via standalone or XAMPP) is running on port 3306.
   *Ensure the database `kisan_pos` and its tables have been created by executing `schema.sql`.*

2. **Configure Environment**
   Verify the following configuration inside the `kisan-backend/.env` file matches your local setup:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=1234
   DB_NAME=kisan_pos
   PORT=5000
   ```

3. **Launch the API Server**
   Open your terminal to the project's backend directory and start Node:
   ```bash
   cd kisan-backend
   npm install  # (If not done already)
   node index.js
   ```

4. **Launch the Application UI**
   Simply open `index.html` in your favorite web browser to load the app.
   *(Since this runs completely client-side utilizing Fetch to hit localhost, you do not require a frontend proxy server, but serving it over VS Code Live Server is highly recommended for modern modules.)*

// Universal offline-capable fallback image for products
window.DEFAULT_PRODUCT_IMAGE = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScxNTAnIGhlaWdodD0nMTUwJyB2aWV3Qm94PScwIDAgMjQgMjQnIGZpbGw9J25vbmUnIHN0cm9rZT0nIzJlN2QzMicgc3Ryb2tlLXdpZHRoPScxLjUnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcgc3Ryb2tlLWxpbmVqb2luPSdyb3VuZCc+PHBhdGggZD0nTTIxIDE2VjhhMiAyIDAgMCAwLTEtMS43M2wtNy00YTIgMiAwIDAgMC0yIDBsLTcgNEEyIDIgMCAwIDAgMyA4djhhMiAyIDAgMCAwIDEgMS43M2w3IDRhMiAyIDAgMCAwIDIgMGw3LTRBMiAyIDAgMCAwIDIxIDE2eic+PC9wYXRoPjxwb2x5bGluZSBwb2ludHM9JzMuMjcgNi45NiAxMiAxMi4wMSAyMC43MyA2Ljk2Jz48L3BvbHlsaW5lPjxsaW5lIHgxPScxMicgeTE9JzIyLjA4JyB4Mj0nMTInIHkyPScxMic+PC9saW5lPjwvc3ZnPg==";

const mockProducts = [
    { id: 1, name: 'Urea (50kg)', category: 'Fertilizer', stock: 120, price: 266, status: 'In Stock', image: 'https://images.unsplash.com/photo-1625244724120-1fd1d34d00f6?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' },
    { id: 2, name: 'DAP (50kg)', category: 'Fertilizer', stock: 45, price: 1350, status: 'In Stock', image: 'https://images.unsplash.com/photo-1530836369250-ef71a8f5f484?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' },
    { id: 3, name: 'MOP (50kg)', category: 'Fertilizer', stock: 8, price: 1700, status: 'Low Stock', image: 'https://images.unsplash.com/photo-1587573089734-09cb14e21689?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' },
    { id: 4, name: 'NPK 10:26:26', category: 'Fertilizer', stock: 0, price: 1470, status: 'Out of Stock', image: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' },
    { id: 5, name: 'Zinc Sulphate', category: 'Micronutrient', stock: 65, price: 450, status: 'In Stock', image: 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' },
    { id: 6, name: 'Neem Oil (1L)', category: 'Pesticide', stock: 30, price: 320, status: 'In Stock', image: 'https://images.unsplash.com/photo-1585860715372-2a2ec962a3f0?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80' }
];

const mockCustomers = [
    { id: 1, name: 'Ramesh Kumar', phone: '9876543210', village: 'Palghar', credit: 2400, aadhaar: '111122223333', creditHistory: [] },
    { id: 2, name: 'Suresh Patil', phone: '9876543211', village: 'Shirgaon', credit: 0, aadhaar: '444455556666', creditHistory: [] },
    { id: 3, name: 'Anil Desai', phone: '9876543212', village: 'Wada', credit: 15600, aadhaar: '777788889999', creditHistory: [] }
];

const recentSales = [
    { id: 'INV-1001', customer: 'Ramesh Kumar', customerName: 'Ramesh Kumar', customerId: 1, items: 3, total: 3256, paidAmount: 3256, balanceAmount: 0, subtotal: 3256, gst: 0, status: 'Paid', paymentMethod: 'Cash', date: '2023-10-25', time: '10:30 AM' },
    { id: 'INV-1002', customer: 'Walk-in', customerName: 'Walk-in Customer', customerId: null, items: 1, total: 266, paidAmount: 266, balanceAmount: 0, subtotal: 266, gst: 0, status: 'Paid', paymentMethod: 'UPI', date: '2023-10-25', time: '11:15 AM' },
    { id: 'INV-1003', customer: 'Anil Desai', customerName: 'Anil Desai', customerId: 3, items: 10, total: 14700, paidAmount: 0, balanceAmount: 14700, subtotal: 14700, gst: 0, status: 'Credit', paymentMethod: 'Credit', date: '2023-10-24', time: '12:45 PM' }
];

const defaultSettings = {
    shopName: 'Sri Srinivasa Agency',
    shopAddress: 'chinnakothur,krishnagiri, Tamil Nadu - 636001',
    shopPhone: '',
    gstNumber: '27AABCB1234C1Z5',
    language: 'en',
    theme: 'dark',
    defaultGst: 0
};

// API Configuration
const API_BASE_URL = "http://localhost:5000";

// Load state from localStorage or use defaults
const savedState = JSON.parse(localStorage.getItem('kisanState')) || {};

// App State
const state = {
    user: savedState.user || null,
    currentPath: savedState.currentPath || 'billing',
    cart: [],
    searchQuery: '',
    products: savedState.products || [...mockProducts],
    customers: savedState.customers || [...mockCustomers],
    sales: savedState.sales || [...recentSales],
    stockSellingDetails: [], // Will be populated from backend
    selectedCalendarDate: new Date().toISOString().split('T')[0],
    calendarViewMonth: new Date().getMonth(),
    calendarViewYear: new Date().getFullYear(),
    currentGstRate: savedState.currentGstRate || 5,
    settings: savedState.settings || defaultSettings,
    // Transient States
    activeOtp: null,
    otpTimer: 0,
    tempCustomer: null,
    paymentInProgress: false,
    // New Billing Redesign States
    tempBillingCustomer: {
        name: '',
        phone: '',
        village: '',
        aadhaar: ''
    },
    billingOtpActive: false,
    billingOtpTimer: 0,
    billingOtpVerified: false,
    // Payment Flow States
    paymentMethod: 'UPI',
    cashReceived: 0,
    // Backend Connectivity & Auth
    isBackendConnected: false,
    authMode: 'login', // 'login' or 'register'
    billingMode: 'retail', // 'retail' or 'wholesale'
    syncQueue: savedState.syncQueue || [],
    // Wholesale-specific invoice state
    invoiceDiscount: 0,
    invoiceDiscountType: 'flat',
    transportCharges: 0,
    loadingCharges: 0
};

// Auto-save function for hybrid cache fallback
window.saveState = () => {
    localStorage.setItem('kisanState', JSON.stringify({
        user: state.user,
        currentPath: state.currentPath,
        currentGstRate: state.currentGstRate,
        settings: state.settings,
        products: state.products,
        customers: state.customers,
        sales: state.sales,
        syncQueue: state.syncQueue
    }));
};

const i18n = {
    ta: {
        'Dashboard': 'முகப்பு',
        'Billing (POS)': 'பில்லிங் (POS)',
        'Inventory': 'சரக்கு',
        'Customers': 'வாடிக்கையாளர்கள்',
        'Reports': 'அறிக்கைகள்',
        'Logout': 'வெளியேறு',
        'Home': 'முகப்பு',
        'POS': 'பில்லிங்',
        'Stock': 'ஸ்டாக்',
        'Clients': 'விவசாயிகள்',

        // Settings & Themes
        'Theme': 'தீம்',
        'Light Theme': 'வெளிச்சம் (Light)',
        'Dark Theme': 'இருட்டு (Dark)',

        // Products
        'Urea (50kg)': 'யூரியா (50kg)',
        'DAP (50kg)': 'டி.ஏ.பி (50kg)',
        'MOP (50kg)': 'எம்.ஓ.பி (50kg)',
        'NPK 10:26:26': 'என்.பி.கே 10:26:26',
        'Zinc Sulphate': 'துத்தநாக சல்பேட்',
        'Neem Oil (1L)': 'வேப்ப எண்ணெய் (1L)',
        'Fertilizer': 'உரம்',
        'Micronutrient': 'நுண்ணூட்டம்',
        'Pesticide': 'பூச்சிக்கொல்லி',


        // Other Layouts
        'Walk-in': 'நேரடி',
        'Cash Sale': 'ரொக்க விற்பனை',
        'Walk-in Customer': 'நேரடி வாடிக்கையாளர்',
        'Registered Farmer': 'பதிவு செய்யப்பட்ட விவசாயி',
        'Cash': 'ரூபாய் / Cash',
        'Credit': 'கடன் / Credit'
    }
};

window.t = (key) => {
    if (state.settings && state.settings.language === 'ta' && i18n.ta[key]) {
        return i18n.ta[key];
    }
    return key;
};

// ─────────────────────────────────────────────────────────────
// 🛠  GLOBAL UTILITY FUNCTIONS
// ─────────────────────────────────────────────────────────────

/**
 * safeNum – converts any value to a finite number (0 on failure)
 */
window.safeNum = (val) => {
    const n = parseFloat(val);
    return isFinite(n) ? n : 0;
};

/**
 * safeStr – returns a fallback string when value is falsy/undefined
 */
window.safeStr = (val, fallback = '—') => {
    if (val === null || val === undefined || String(val).trim() === '' || String(val) === 'undefined' || String(val) === 'null') {
        return fallback;
    }
    return String(val);
};

/**
 * fmtCurrency – formats a number as Indian currency (₹1,00,000.00)
 * @param {number|string} amount
 * @param {boolean} showPaise – show decimal paise (default true)
 */
window.fmtCurrency = (amount, showPaise = true) => {
    const num = window.safeNum(amount);
    if (showPaise) {
        // Use Intl for Indian locale comma formatting with 2 decimal places
        return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

/**
 * getCustomerName – resolves customer name from a sale object.
 * Tries: s.customerName → s.customer_name → s.customer → lookup by customerId → fallback
 */
window.getCustomerName = (sale, fallback = 'Unknown Customer') => {
    const direct = sale.customerName || sale.customer_name || sale.customer;
    if (direct && String(direct).trim() && String(direct) !== 'undefined' && String(direct) !== 'null') {
        return String(direct).trim();
    }
    // Try lookup by customerId
    if (sale.customerId) {
        const cust = (typeof state !== 'undefined' ? state.customers : []).find(c => String(c.id) === String(sale.customerId));
        if (cust && cust.name) return cust.name;
    }
    return fallback;
};

/**
 * getMySQLTime – returns current time in HH:mm:ss format (24-hour)
 */
window.getMySQLTime = () => {
    return new Date().toTimeString().split(' ')[0];
};

/**
 * generateInvoiceId – creates a production-grade unique invoice ID
 * Format: INV-YYYYMMDD-XXXX
 */
window.generateInvoiceId = () => {
    const now = new Date();
    const datePart = now.toISOString().split('T')[0].replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000); // 4-digit random for uniqueness
    return `INV-${datePart}-${randomPart}`;
};

/**
 * getCustomerPhone – resolves phone from customer list by sale's customerId or name
 */
window.getCustomerPhone = (sale) => {
    if (!sale) return null;
    const customers = (typeof state !== 'undefined' ? state.customers : []);
    let cust = null;
    if (sale.customerId) {
        cust = customers.find(c => String(c.id) === String(sale.customerId));
    }
    if (!cust) {
        const name = sale.customerName || sale.customer_name || sale.customer;
        if (name && name !== 'undefined') {
            cust = customers.find(c => c.name === name);
        }
    }
    return cust ? cust.phone : null;
};

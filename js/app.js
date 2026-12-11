
console.log("APP JS LOADED v3.6");

// ─────────────────────────────────────────────────────────────
// 🔒 GLOBAL JWT FETCH INTERCEPTOR — auto-logout on 401/403
// ─────────────────────────────────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async function () {
    let [resource, config] = arguments;
    if (typeof resource === 'string' && resource.includes('/api/')) {
        config = config || {};
        config.headers = config.headers || {};
        const token = localStorage.getItem('kisan_jwt_token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
    }
    const response = await originalFetch(resource, config);
    // If the server says the token is missing/expired, force re-login
    if ((response.status === 401 || response.status === 403) &&
        typeof resource === 'string' && resource.includes('/api/') &&
        !resource.includes('/api/auth/login')) {
        // Clone so the original response object is still usable
        const cloned = response.clone();
        // Only auto-logout if NOT currently on the login screen
        if (typeof state !== 'undefined' && state.user) {
            console.warn('[JWT] Session expired or invalid. Redirecting to login.');
            localStorage.removeItem('kisan_jwt_token');
            state.user = null;
            state.isBackendConnected = false;
            if (typeof render === 'function') render();
        }
        return cloned;
    }
    return response;
};

// ─────────────────────────────────────────────────────────────
// 🔔  TOAST NOTIFICATION SYSTEM  (non-blocking, auto-dismiss)
// ─────────────────────────────────────────────────────────────
window.showToast = (message, type = 'success', duration = 3500) => {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = [
            'position:fixed', 'top:20px', 'right:20px', 'z-index:99999',
            'display:flex', 'flex-direction:column', 'gap:10px',
            'pointer-events:none'
        ].join(';');
        document.body.appendChild(container);
    }

    const colours = {
        success: 'linear-gradient(135deg,#10b981,#059669)',
        error: 'linear-gradient(135deg,#ef4444,#dc2626)',
        warning: 'linear-gradient(135deg,#f59e0b,#d97706)',
        info: 'linear-gradient(135deg,#3b82f6,#2563eb)'
    };
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

    const toast = document.createElement('div');
    toast.style.cssText = [
        'background:' + (colours[type] || colours.info),
        'color:white', 'padding:12px 20px', 'border-radius:10px',
        'font-size:14px', 'font-weight:600', 'max-width:360px',
        'box-shadow:0 8px 24px rgba(0,0,0,0.25)',
        'pointer-events:all', 'cursor:pointer',
        'animation:toastIn 0.3s ease-out forwards',
        'display:flex', 'align-items:center', 'gap:8px'
    ].join(';');
    toast.innerHTML = `<span>${icons[type] || '•'}</span><span>${message}</span>`;
    toast.onclick = () => dismiss();
    container.appendChild(toast);

    // Inject keyframes once
    if (!document.getElementById('toast-keyframes')) {
        const style = document.createElement('style');
        style.id = 'toast-keyframes';
        style.textContent = `
            @keyframes toastIn  { from{opacity:0;transform:translateX(40px)} to{opacity:1;transform:translateX(0)} }
            @keyframes toastOut { from{opacity:1;transform:translateX(0)}    to{opacity:0;transform:translateX(40px)} }
        `;
        document.head.appendChild(style);
    }

    const dismiss = () => {
        toast.style.animation = 'toastOut 0.3s ease-in forwards';
        setTimeout(() => toast.remove(), 310);
    };
    const timer = setTimeout(dismiss, duration);
    toast.addEventListener('click', () => { clearTimeout(timer); dismiss(); });
    return toast;
};

// ─────────────────────────────────────────────────────────────
// 🔔  GLOBAL FILE EXPORT ENGINE (Native Electron & Browser Fallbacks)
// ─────────────────────────────────────────────────────────────
window.ExportEngine = {
    // Safely invoke Electron's native dialog if available
    saveWithElectron: async (data, defaultPath, isBase64) => {
        try {
            if (window.electronAPI) {
                const channel = isBase64 ? 'saveFile' : 'saveFileUtf8';
                const res = await window.electronAPI[channel]({
                    defaultPath,
                    data
                });
                return res;
            }
        } catch (e) {
            console.warn('Electron IPC not available, using browser fallback.', e);
        }
        return { success: false, notElectron: true };
    },

    // Browser standard download fallback
    downloadBlob: (content, filename, type) => {
        try {
            const blob = new Blob([content], { type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 100);
            window.showToast(filename + ' exported via browser!', 'success');
        } catch (err) {
            console.error('Export Error:', err);
            window.showToast('Browser export failed: ' + err.message, 'error');
        }
    },

    exportExcel: async (dataArray, headers, filename) => {
        if (!dataArray || !dataArray.length) {
            window.showToast('No data to export', 'warning');
            return;
        }

        try {
            window.showToast('Opening save dialog...', 'info');

            // Excel Generation (SheetJS)
            if (window.XLSX) {
                const actualFilename = filename.endsWith('.csv') ? filename.replace('.csv', '.xlsx') : filename;
                const worksheet = window.XLSX.utils.aoa_to_sheet([headers, ...dataArray]);
                const workbook = window.XLSX.utils.book_new();
                window.XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

                // Get base64 string
                const base64Data = window.XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' });

                const saveRes = await window.ExportEngine.saveWithElectron(base64Data, actualFilename, true);

                if (saveRes.success) {
                    window.showToast('Excel saved successfully to: ' + saveRes.filePath, 'success');
                } else if (saveRes.canceled) {
                    window.showToast('Save canceled', 'info');
                } else {
                    // Browser Fallback
                    const binaryString = window.atob(base64Data);
                    const bytes = new Uint8Array(binaryString.length);
                    for (let i = 0; i < binaryString.length; i++) {
                        bytes[i] = binaryString.charCodeAt(i);
                    }
                    window.ExportEngine.downloadBlob(bytes, actualFilename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                }
            } else {
                // Fallback to CSV if SheetJS failed to load
                let csv = headers.join(',') + '\n';
                dataArray.forEach(row => {
                    const rowStr = row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',');
                    csv += rowStr + '\n';
                });
                const csvFilename = filename.replace('.xlsx', '.csv');
                const saveRes = await window.ExportEngine.saveWithElectron(csv, csvFilename, false);
                if (saveRes.success) {
                    window.showToast('CSV saved successfully!', 'success');
                } else if (saveRes.canceled) {
                    window.showToast('Save canceled', 'info');
                } else {
                    window.ExportEngine.downloadBlob(csv, csvFilename, 'text/csv;charset=utf-8;');
                }
            }
        } catch (err) {
            console.error('Excel Export Error:', err);
            window.showToast('Export failed: ' + err.message, 'error');
        }
    },

    printHTML: async (htmlContent, title = 'Print Preview') => {
        try {
            console.log('[ExportEngine] Opening professional print preview');
            window.showToast('Generating Print Preview...', 'info');

            if (window.electronAPI) {
                const result = await window.electronAPI.openPDFPreview({ htmlContent, title });
                if (result.success) {
                    console.log('✅ Print Preview Opened');
                } else {
                    throw new Error(result.error || 'Preview failed in main process');
                }
                return;
            } else {
                throw new Error("Electron environment not detected. Print preview requires the Electron desktop app.");
            }

        } catch (err) {
            console.error('[ExportEngine] Preview Error:', err);
            window.showToast('❌ Print preview failed: ' + err.message, 'error');
        }
    },

    exportPDF: async (htmlContent, filename) => {
        try {
            console.log('[ExportEngine] PDF export started:', filename);
            window.showToast('Preparing PDF, please wait...', 'info');

            // ── Electron Path: Use native Chromium printToPDF engine ──
            if (window.electronAPI) {
                console.log('[ExportEngine] Using Electron native PDF engine via API...');

                const result = await window.electronAPI.generatePDF({
                    htmlContent,
                    defaultFilename: filename
                });

                if (result.success) {
                    console.log('[ExportEngine] PDF saved to:', result.filePath);
                    window.showToast('✅ PDF saved: ' + result.filePath, 'success');
                } else if (result.canceled) {
                    window.showToast('Save canceled', 'info');
                } else {
                    throw new Error(result.error || 'PDF generation failed in main process');
                }
                return;
            }

            // ── Browser Fallback: html2pdf with extended render time ──
            console.log('[ExportEngine] Using browser html2pdf fallback...');

            if (!window.html2pdf) {
                window.showToast('❌ PDF library not loaded. Check internet connection.', 'error');
                return;
            }

            // Create a fully isolated render container
            const container = document.createElement('div');
            container.style.cssText = [
                'position:fixed', 'top:0', 'left:0',
                'width:794px',   // A4 at 96dpi
                'background:#ffffff', 'color:#000000',
                'font-family:Arial,sans-serif', 'font-size:12px',
                'z-index:99999', 'opacity:0', 'pointer-events:none',
                'overflow:visible'
            ].join(';');
            container.innerHTML = htmlContent;
            document.body.appendChild(container);

            // Wait for full render: fonts + layout
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Validate render
            if (container.scrollHeight < 20) {
                document.body.removeChild(container);
                throw new Error('Container rendered empty. Content may be missing.');
            }
            console.log('[ExportEngine] Container height:', container.scrollHeight);

            const opt = {
                margin: [8, 8, 8, 8],
                filename,
                image: { type: 'jpeg', quality: 0.97 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#ffffff',
                    logging: false,
                    width: 794,
                    windowWidth: 794
                },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            await window.html2pdf().set(opt).from(container).save();
            document.body.removeChild(container);
            window.showToast('✅ PDF downloaded: ' + filename, 'success');

        } catch (err) {
            const c = document.getElementById('pdf-export-container');
            if (c) c.remove();
            console.error('[ExportEngine] PDF Export Error:', err);
            window.showToast('❌ PDF export failed: ' + err.message, 'error');
        }
    }
};


// Guard: prevent double-submission of product form
let __productSaving = false;

// Main Application Logic

const appElement = document.getElementById('app');
function toggleMoreMenu() {
    const menu = document.getElementById("moreMenu");
    if (!menu) return;

    menu.style.display = (menu.style.display === "block") ? "none" : "block";
}
document.addEventListener("click", function (event) {
    const menu = document.getElementById("moreMenu");
    const button = document.querySelector(".bottom-nav-item:last-child");

    if (!menu) return;

    // If click is NOT inside menu or button → close
    if (!menu.contains(event.target) && !button.contains(event.target)) {
        menu.style.display = "none";
    }
});

function closeMenu() {
    const menu = document.getElementById("moreMenu");
    if (menu) menu.style.display = "none";
}


function render() {
    if (window.saveState) window.saveState();

    // Apply theme
    document.body.classList.toggle('dark-theme', state.settings && state.settings.theme === 'dark');

    if (!state.user) {
        appElement.innerHTML = state.authMode === 'register' ? Components.Register() : Components.Login();
    } else {
        // If app-container is not rendered yet, render it
        if (!document.querySelector('.app-container')) {
            appElement.innerHTML = Components.Layout();
        } else {
            // Hot update sidebar title
            const sidebarTitle = document.querySelector('.sidebar-header h2');
            if (sidebarTitle) sidebarTitle.innerText = state.settings.shopName;

            // Translations handling
            document.querySelectorAll('.nav-link span').forEach(el => {
                const map = { 'Dashboard': 'Dashboard', 'Billing (POS)': 'Billing (POS)', 'Inventory': 'Inventory', 'Customers': 'Customers', 'Reports': 'Reports', 'Stock Selling Details': 'Stock Selling Details', 'Settings': 'Settings', 'Logout': 'Logout' };
                const orig = Object.keys(map).find(k => el.innerText === k || el.innerText === window.t(k));
                if (orig) el.innerText = window.t(orig);
            });
            document.querySelectorAll('.bottom-nav-item span').forEach(el => {
                const map = { 'Home': 'Home', 'POS': 'POS', 'Stock': 'Stock', 'Clients': 'Clients' };
                const orig = Object.keys(map).find(k => el.innerText === k || el.innerText === window.t(k));
                if (orig) el.innerText = window.t(orig);
            });
        }

        // Update Active Nav Items
        document.querySelectorAll('.nav-link').forEach(el => {
            el.classList.remove('active');
            if (el.getAttribute('onclick')?.includes(state.currentPath)) {
                el.classList.add('active');
            }
        });

        document.querySelectorAll('.bottom-nav-item').forEach(el => {
            el.classList.remove('active');
            if (el.getAttribute('onclick')?.includes(state.currentPath)) {
                el.classList.add('active');
            }
        });

        // Ensure title updates correctly based on path
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            let pTitle = state.currentPath.charAt(0).toUpperCase() + state.currentPath.slice(1);
            if (pTitle === 'Billing') pTitle = 'Billing (POS)';
            pageTitle.innerText = window.t(pTitle) || pTitle;
        }

        const contentElement = document.getElementById('pageContent');
        if (contentElement) {
            try {
                switch (state.currentPath) {
                    case 'dashboard':
                        contentElement.innerHTML = Components.Dashboard();
                        break;
                    case 'daily-calendar':
                        contentElement.innerHTML = Components.DailySalesCalendar();
                        break;
                    case 'billing':
                    case 'billing-retail':
                    case 'billing-wholesale':
                        contentElement.innerHTML = Components.Billing();
                        break;
                    case 'inventory':
                        contentElement.innerHTML = Components.Inventory();
                        break;
                    case 'customers':
                        contentElement.innerHTML = Components.Customers();
                        break;
                    case 'reports':
                        contentElement.innerHTML = Components.Reports();
                        break;
                    case 'stock-selling-details':
                        contentElement.innerHTML = Components.StockSellingDetails();
                        // Populate live summary cards after DOM is ready
                        setTimeout(() => { if (window.updateStockAnalytics) window.updateStockAnalytics(); }, 0);
                        break;
                    case 'settings':
                        contentElement.innerHTML = Components.Settings();
                        break;
                    default:
                        contentElement.innerHTML = Components.Dashboard();
                }
            } catch (err) {
                console.error("UI Render Error:", err);
                contentElement.innerHTML = `<div style="padding:40px; color:red"><h2>UI Error</h2><pre>${err.stack || err.message || err}</pre></div>`;
            }
        }
    }
}

// Navigation — always fetches fresh data for the target page
window.navigate = async (path) => {
    state.currentPath = path;

    // Handle Billing Modes
    if (path === 'billing-retail') state.billingMode = 'retail';
    if (path === 'billing-wholesale') state.billingMode = 'wholesale';

    // Show the page immediately with cached state (fast first paint)
    render();

    // Then fetch fresh data in the background and re-render
    if (state.isBackendConnected) {
        try {
            await window.refreshPageData(path);
            render(); // second render with live data
        } catch (err) {
            console.warn('[Navigate] Background refresh failed:', err.message);
        }
    }
    if (window.saveState) window.saveState();
};

/**
 * refreshPageData — fetches the data relevant to each page from the backend.
 * Call this whenever you need guaranteed-fresh data for a specific route.
 */
window.refreshPageData = async (path) => {
    if (!state.isBackendConnected) return;
    const base = API_BASE_URL;

    const safeFetch = async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`${r.status} ${r.statusText} — ${url}`);
        return r.json();
    };

    switch (path) {
        case 'billing':
        case 'billing-retail':
        case 'billing-wholesale':
        case 'inventory': {
            // Products must be fresh for accurate stock display
            const products = await safeFetch(`${base}/api/products`);
            state.products = products;
            break;
        }
        case 'reports':
        case 'daily-calendar':
        case 'dashboard': {
            // Full refresh: products + sales + customers
            const showArchived = state.ledgerShowArchived || false;
            const [products, sales, customers] = await Promise.all([
                safeFetch(`${base}/api/products`),
                safeFetch(`${base}/api/sales?includeArchived=${showArchived}`),
                safeFetch(`${base}/api/customers`)
            ]);
            state.products = products;
            state.sales = sales;
            state.customers = customers;
            break;
        }
        case 'customers': {
            const customers = await safeFetch(`${base}/api/customers`);
            state.customers = customers;
            break;
        }
        case 'stock-selling-details': {
            await window.fetchStockSellingDetails();
            break;
        }
        default:
            break;
    }
};

/**
 * window.syncApp — Force-refreshes all essential ERP data from the backend.
 * Use this after major transactions to ensure all modules (Dashboard, Reports, Inventory)
 * are perfectly synchronized without a manual page refresh.
 */
window.syncApp = async () => {
    if (!state.isBackendConnected) return;

    // Safety: ONLY update products if the sync queue is completely empty.
    // This prevents "jumping stock" where old server data overwrites local updates.
    if (state.syncQueue.length > 0) {
        console.log("[SyncEngine] Skipping background product sync while queue is active.");
        return;
    }

    try {
        const base = API_BASE_URL;
        const [products, sales, customers, analytics] = await Promise.all([
            fetch(`${base}/api/products`).then(r => r.json()),
            fetch(`${base}/api/sales`).then(r => r.json()),
            fetch(`${base}/api/customers`).then(r => r.json()),
            fetch(`${base}/api/stock-selling-details`).then(r => r.json())
        ]);

        // Only update products/analytics if we don't have pending sales that might conflict
        if (!hasPendingSales) {
            state.products = products;
            state.stockSellingDetails = analytics;
            window.recalculateStockTotals();
        }

        state.sales = sales;
        state.customers = customers;

        window.saveState();
        render();
    } catch (err) {
        console.warn('[SyncEngine] Background synchronization failed:', err.message);
    }
};

window.recalculateStockTotals = () => {
    if (!state.stockSellingDetails) return;
    const d = state.stockSellingDetails;
    state.stockSellingTotals = {
        totalProducts: d.length,
        totalStockQty: d.reduce((s, i) => s + (parseFloat(i.remaining_stock) || 0), 0),
        totalSoldQty: d.reduce((s, i) => s + (parseFloat(i.sold_quantity) || 0), 0),
        totalRemainingQty: d.reduce((s, i) => s + (parseFloat(i.remaining_stock) || 0), 0),
        totalPurchaseAmount: d.reduce((s, i) => s + (parseFloat(i.purchase_price_per_bag || i.purchase_price || 0) * (parseFloat(i.remaining_stock) || 0) || 0), 0),
        totalSellingAmount: d.reduce((s, i) => s + (parseFloat(i.selling_price_per_bag || i.selling_price || 0) * (parseFloat(i.sold_quantity) || 0) || 0), 0),
        totalOverallProfit: d.reduce((s, i) => s + ((parseFloat(i.selling_price_per_bag || i.selling_price || 0) - parseFloat(i.purchase_price_per_bag || i.purchase_price || 0)) * (parseFloat(i.sold_quantity) || 0) || 0), 0),
        avgMargin: d.length > 0 ? (d.reduce((s, i) => s + ((parseFloat(i.selling_price_per_bag || i.selling_price || 0) - parseFloat(i.purchase_price_per_bag || i.purchase_price || 0)) / (parseFloat(i.selling_price_per_bag || i.selling_price || 1) || 1) * 100 || 0), 0) / d.length) : 0
    };
};

// Auth (local fallback - backend login is defined later)


// --- AUTHENTICATION HANDLERS ---

window.toggleAuthMode = (mode) => {
    state.authMode = mode;
    render();
};

window.togglePasswordVisibility = (inputId, iconId) => {
    const passwordInput = document.getElementById(inputId);
    const iconElement = document.getElementById(iconId);
    if (!passwordInput || !iconElement) return;

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        iconElement.innerHTML = Icons.get('ph-eye-slash');
    } else {
        passwordInput.type = 'password';
        iconElement.innerHTML = Icons.get('ph-eye');
    }
};

window.handleLogin = async (e) => {
    e.preventDefault();
    const username = document.getElementById('username')?.value.trim();
    const password = document.getElementById('password')?.value;

    if (!username || !password) {
        alert('Please enter username and password');
        return;
    }

    const loginBtn = e.target.querySelector('button[type="submit"]') || document.querySelector('#loginForm button[type="submit"]');
    const originalBtnText = loginBtn ? loginBtn.innerText : 'Login';

    try {
        console.log("Connecting to backend...");
        console.log("API URL:", API_BASE_URL);

        let healthChecked = false;
        // Verify Backend Health + Database Status
        for (let i = 0; i < 5; i++) {
            try {
                if (loginBtn) loginBtn.innerText = `Connecting (${i + 1}/5)...`;
                const healthRes = await fetch(`${API_BASE_URL}/health`);
                if (healthRes.ok) {
                    const healthData = await healthRes.json();
                    if (healthData.database === 'connected') {
                        healthChecked = true;
                        break;
                    } else {
                        console.warn("Database reconnecting...");
                        if (loginBtn) loginBtn.innerText = "Database reconnecting...";
                    }
                }
            } catch (e) {
                console.warn(`Backend not reachable. Retrying... (${i + 1}/5)`);
                if (loginBtn) loginBtn.innerText = "Server is starting, please wait...";
            }
            if (!healthChecked) await new Promise(r => setTimeout(r, 2500));
        }

        if (!healthChecked) {
            throw new Error('Backend or Database offline');
        }

        if (loginBtn) loginBtn.innerText = "Authenticating...";

        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (loginBtn) loginBtn.innerText = originalBtnText;

        if (res.ok) {
            state.user = data.user;
            if (data.token) {
                localStorage.setItem('kisan_jwt_token', data.token);
            }
            state.currentPath = 'billing';
            state.isBackendConnected = true;
            render();
        } else {
            alert('❌ ' + (data.error || 'Login failed. Please check your credentials.'));
        }
    } catch (err) {
        console.error('Login connection error:', err);
        if (loginBtn) loginBtn.innerText = originalBtnText;

        alert('Server Connection Error. Falling back to local offline mode.');
        state.user = { username: username || 'Admin', role: 'Admin' };
        state.currentPath = 'billing';
        state.isBackendConnected = false;
        render();
    }
};

window.handleRegister = async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const role = document.getElementById('regRole').value;

    if (!username || !email || !password) {
        alert('Please fill in all required fields.');
        return;
    }

    const submitBtn = document.querySelector('#registerForm button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = 'Registering User in Database...'; }

    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, role })
        });

        let data;
        try {
            data = await res.json();
        } catch (e) {
            throw new Error('Server returned invalid response');
        }

        if (res.ok) {
            state.isBackendConnected = true;
            alert('✅ Success! User details are securely saved in the database. Please login.');
            state.authMode = 'login';
            render();
        } else {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = 'Complete Registration'; }
            alert('❌ ' + (data.error || 'Registration failed. Username may already exist.'));
        }
    } catch (err) {
        console.error('Registration fetch error:', err);
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = 'Complete Registration'; }
        alert('❌ Database offline or unreachable!\n\nYour MySQL database must be running to save this user account permanently.');
    }
};

window.handleLogout = () => {
    state.user = null;
    state.cart = [];
    appElement.innerHTML = ''; // Clear application container
    render();
};

// Billing Functions
window.addToCart = (productId) => {
    // Type coercion to ensure DB IDs (which could be int or string depending on fetch setup) match HTML click params
    const safeId = String(productId);
    const product = state.products.find(p => String(p.id) === safeId);

    if (!product) {
        console.error(`addToCart Error: Product with ID ${safeId} not found in state.products array.`);
        return;
    }

    // ✅ Prevent adding out-of-stock product
    if (parseFloat(product.stock) <= 0) {
        alert(`⚠️ "${product.name}" is Out of Stock.`);
        return;
    }

    const existingIndex = state.cart.findIndex(i => String(i.id) === safeId);

    // ✅ Stock Validation Logic (Base-Unit Aware)
    const unitSize = parseFloat(product.unit_size) || 50;
    const stockUnit = product.stock_unit || 'Bag';
    const baseUnit = product.unit_type || 'KG';
    const availableBase = parseFloat(product.stock_base_qty) || (parseFloat(product.stock) * unitSize);

    // Calculate how much base qty we are already using in cart
    let currentBaseInCart = 0;
    if (existingIndex >= 0) {
        const item = state.cart[existingIndex];
        const itemUnit = String(item.unit).toLowerCase();
        if (itemUnit === String(item.secondary_unit).toLowerCase() || itemUnit === String(item.stock_unit).toLowerCase()) {
            currentBaseInCart = item.qty * unitSize;
        } else if (itemUnit === 'gram' || itemUnit === 'ml') {
            currentBaseInCart = item.qty / 1000;
        } else {
            currentBaseInCart = item.qty; // Assume base unit
        }
    }

    // Check if adding 1 MORE STOCK_UNIT is possible
    const additionalBase = unitSize;
    if (currentBaseInCart + additionalBase > availableBase) {
        alert(`⚠️ Insufficient stock for "${product.name}".\nAvailable: ${availableBase.toFixed(2)} ${baseUnit}`);
        return;
    }

    const isWholesale = state.billingMode === 'wholesale';
    const retailPrice = parseFloat(product.selling_price_per_bag) || parseFloat(product.price) || 0;
    const wholesalePrice = parseFloat(product.wholesale_price_per_bag) || retailPrice;
    const currentPrice = isWholesale ? wholesalePrice : retailPrice;

    if (existingIndex >= 0) {
        state.cart[existingIndex].qty += 1;
    } else {
        state.cart.push({
            ...product,
            qty: 1,
            unit: product.stock_unit || 'Bag',
            itemDiscount: 0,
            itemDiscountType: 'flat',
            // Ensure we carry over the specific pricing fields to the cart
            selling_price_per_bag: retailPrice,
            wholesale_price_per_bag: wholesalePrice,
            selling_price_per_kg: product.selling_price_per_kg || (retailPrice / (product.bag_weight || 50)),
            wholesale_price_per_kg: product.wholesale_price_per_kg || (wholesalePrice / (product.bag_weight || 50)),
            purchase_price_per_bag: product.purchase_price_per_bag || 0,
            purchase_price_per_kg: product.purchase_price_per_kg || 0,
            unit_type: product.unit_type || 'KG',
            secondary_unit: product.secondary_unit || 'Bag',
            unit_size: product.unit_size || product.bag_weight || 50,
            stock_unit: product.stock_unit || 'Bag'
        });
    }
    state.customerPaidAmount = undefined;
    render();
};

window.updateCartQty = (index, qty) => {
    const newQty = parseFloat(qty);
    if (newQty > 0) {
        const cartItem = state.cart[index];
        const product = state.products.find(p => String(p.id) === String(cartItem?.id));
        if (product) {
            const unitSize = parseFloat(product.unit_size) || 50;
            const baseUnit = product.unit_type || 'KG';
            const availableBase = parseFloat(product.stock_base_qty) || (parseFloat(product.stock) * unitSize);

            let requestedBase = newQty;
            const itemUnit = String(cartItem.unit).toLowerCase();
            if (itemUnit === String(product.secondary_unit).toLowerCase() || itemUnit === String(product.stock_unit).toLowerCase()) {
                requestedBase = newQty * unitSize;
            } else if (itemUnit === 'gram' || itemUnit === 'ml') {
                requestedBase = newQty / 1000;
            }

            if (requestedBase > availableBase) {
                alert(`⚠️ Insufficient stock for "${product.name}".\nAvailable: ${availableBase.toFixed(2)} ${baseUnit}`);
                return;
            }
            state.cart[index].qty = newQty;
        }
    }
    state.customerPaidAmount = undefined;
    render();
};

window.updateCartUnit = (index, unit) => {
    state.cart[index].unit = unit;
    state.customerPaidAmount = undefined;
    render();
};

window.updateCartItemDiscount = (index, val) => {
    if (state.cart[index]) {
        state.cart[index].itemDiscount = parseFloat(val) || 0;
        state.customerPaidAmount = undefined;
        render();
    }
};

window.updateCartItemDiscountType = (index, type) => {
    if (state.cart[index]) {
        state.cart[index].itemDiscountType = type; // 'flat' or 'percent'
        state.customerPaidAmount = undefined;
        render();
    }
};

window.removeFromCart = (index) => {
    state.cart.splice(index, 1);
    state.customerPaidAmount = undefined;
    render();
};

// Clears cart WITHOUT confirmation (used internally after a successful sale)
const forceClearCart = () => {
    state.cart = [];
    state.customerPaidAmount = undefined;
    state.tempBillingCustomer = null;
    state.selectedCustomer = null;
    state.billingOtpVerified = false;
    state.billingOtpActive = false;
    state.paymentMethod = 'Cash';
    // Reset wholesale-specific charge state
    state.invoiceDiscount = 0;
    state.invoiceDiscountType = 'flat';
};

window.clearCart = () => {
    if (confirm('Are you sure you want to clear the bill?')) {
        state.cart = [];
        render();
    }
};

// --- BACKEND INTEGRATION ---

// --- PRODUCTION-GRADE OFFLINE-FIRST SYNC ENGINE ---
window.SyncEngine = {
    queue: (type, endpoint, method, data) => {
        const entry = {
            id: 'SYNC-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
            type,
            endpoint,
            method,
            data,
            timestamp: new Date().toISOString(),
            status: 'pending',
            retryCount: 0
        };
        state.syncQueue.push(entry);
        window.saveState();
        console.log(`[SyncEngine] Queued ${type}: ${entry.id}`);

        // Optimistic UI update notification (can be expanded to a UI toast)
        if (!state.isBackendConnected) {
            console.warn("Working Offline: Data saved locally and queued for sync.");
        }

        // Attempt background sync if connected
        if (state.isBackendConnected) {
            window.SyncEngine.process();
        }
    },

    process: async () => {
        if (state.syncQueue.length === 0 || !state.isBackendConnected) return;

        console.log(`[SyncEngine] Processing queue (${state.syncQueue.length} items)...`);

        // Process sequentially to maintain data integrity
        const queueToProcess = [...state.syncQueue];
        for (const item of queueToProcess) {
            if (item.status === 'processing') continue;

            item.status = 'processing';
            try {
                const fetchOptions = {
                    method: item.method,
                    headers: { "Content-Type": "application/json" }
                };
                if (['POST', 'PUT', 'PATCH'].includes(item.method.toUpperCase())) {
                    fetchOptions.body = JSON.stringify(item.data);
                }
                const res = await fetch(API_BASE_URL + item.endpoint, fetchOptions);

                if (res.ok) {
                    // Success! Remove from queue
                    state.syncQueue = state.syncQueue.filter(q => q.id !== item.id);
                    console.log(`[SyncEngine] Synced successfully: ${item.id}`);

                    // If we just synced a sale, the response might contain updated stock
                    const resData = await res.json().catch(() => ({}));
                    if (resData.updatedProducts) {
                        resData.updatedProducts.forEach(up => {
                            const p = state.products.find(prod => String(prod.id) === String(up.id));
                            if (p) {
                                p.stock = up.stock;
                                p.stock_base_qty = up.stock_base_qty;
                                p.status = up.status;
                            }
                        });
                        window.recalculateStockTotals();
                    }

                    render();
                } else {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || "Sync failed");
                }
            } catch (err) {
                console.error(`[SyncEngine] Error syncing ${item.id}:`, err);
                item.status = 'failed';
                item.retryCount++;

                // Stop processing the queue if we hit a serious error to avoid conflict chain
                if (item.retryCount > 5) {
                    console.error("[SyncEngine] Max retries reached for item. Manual intervention may be needed.");
                    // In a real app, we might flag this for user review
                }
                break;
            }
        }
        window.saveState();
        render();
    }
};

// Legacy compatibility shim
window.queueSyncOperation = (type, endpoint, method, data) => {
    window.SyncEngine.queue(type, endpoint, method, data);
};

window.processSyncQueue = () => {
    window.SyncEngine.process();
};

window.initializeBackend = async () => {
    try {
        console.log("Connecting to backend...");
        console.log("API URL:", API_BASE_URL);

        // Initial Health Check and Retries
        let healthChecked = false;
        for (let i = 0; i < 5; i++) {
            try {
                const healthRes = await fetch(`${API_BASE_URL}/health`);
                if (healthRes.ok) {
                    const healthData = await healthRes.json();
                    if (healthData.database === 'connected') {
                        healthChecked = true;
                        break;
                    }
                }
            } catch (e) {
                console.warn(`Backend not reachable in init. Retrying... (${i + 1}/5)`);
            }
            if (!healthChecked) await new Promise(r => setTimeout(r, 2500));
        }

        if (!healthChecked) {
            throw new Error("Backend or Database offline after retries");
        }

        const [prodRes, custRes, salesRes, stockDetailsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/products`),
            fetch(`${API_BASE_URL}/api/customers`),
            fetch(`${API_BASE_URL}/api/sales`),
            fetch(`${API_BASE_URL}/api/stock-selling-details`)
        ]);

        if (prodRes.ok) {
            const rawProds = await prodRes.json();
            state.products = Array.isArray(rawProds) ? rawProds : [];
        }
        if (custRes.ok) {
            const rawCusts = await custRes.json();
            // Normalize: ensure credit is always a number
            state.customers = Array.isArray(rawCusts) ? rawCusts.map(c => ({
                ...c,
                name: c.name || 'Unknown Customer',
                phone: c.phone || '',
                village: c.village || '',
                credit: window.safeNum(c.credit || c.balance || 0),
                creditHistory: c.creditHistory || []
            })) : [];
        }
        if (salesRes.ok) {
            const rawSales = await salesRes.json();
            // Normalize: ensure both `customer` and `customerName` fields exist
            state.sales = Array.isArray(rawSales) ? rawSales.map(s => ({
                ...s,
                customer: s.customer || s.customerName || s.customer_name || 'Unknown Customer',
                customerName: s.customerName || s.customer_name || s.customer || 'Unknown Customer',
                total: window.safeNum(s.total),
                paidAmount: window.safeNum(s.paidAmount !== undefined ? s.paidAmount : s.paid_amount !== undefined ? s.paid_amount : s.total),
                balanceAmount: window.safeNum(s.balanceAmount !== undefined ? s.balanceAmount : s.balance_amount !== undefined ? s.balance_amount : 0),
                subtotal: window.safeNum(s.subtotal !== undefined ? s.subtotal : s.total),
                gst: window.safeNum(s.gst)
            })) : [];
        }
        if (stockDetailsRes && stockDetailsRes.ok) {
            const rawStockDetails = await stockDetailsRes.json();
            state.stockSellingDetails = Array.isArray(rawStockDetails) ? rawStockDetails : [];
        }

        state.isBackendConnected = true;
        console.log('Connected to MySQL Backend ✅');

        await window.processSyncQueue();
        if (window.saveState) window.saveState();
        render();
    } catch (err) {
        console.warn('Backend not available. Using local state.', err);
        state.isBackendConnected = false;
        render(); // Re-render to show offline status
    }
};

window.updateTempFarmerDetail = (id, val) => {
    if (!state.tempBillingCustomer) state.tempBillingCustomer = {};
    if (id === 'billingPhone') state.tempBillingCustomer.phone = val;
    if (id === 'billingName') state.tempBillingCustomer.name = val;
    if (id === 'billingVillage') state.tempBillingCustomer.village = val;
    if (id === 'billingAadhaar') state.tempBillingCustomer.aadhaar = val;
};

// Run initialization
window.addEventListener('DOMContentLoaded', () => {
    window.initializeBackend();
});

window.lookupBillingCustomer = async (phone) => {
    if (phone.length === 10) {
        // Try Backend First
        if (state.isBackendConnected) {
            try {
                const res = await fetch(`${API_BASE_URL}/api/customers/${phone}`);
                if (res.ok) {
                    const cust = await res.json();
                    state.tempBillingCustomer = { ...cust };
                    updateFarmerFields(cust);
                    return;
                }
            } catch (err) {
                console.warn('Backend lookup failed, falling back to local');
            }
        }

        // Fallback to local state
        const cust = state.customers.find(c => c.phone === phone);
        if (cust) {
            state.tempBillingCustomer = { ...cust };
            // Auto-switch billing mode based on customer type
            if (cust.customer_type === 'Wholesale') {
                state.billingMode = 'wholesale';
            } else {
                state.billingMode = 'retail';
            }
            updateFarmerFields(cust);
            alert(`Farmer profile (${cust.customer_type}) loaded from local cache.`);
            render();
        }
    }
};

const updateFarmerFields = (cust) => {
    const nF = document.getElementById('billingName');
    const vF = document.getElementById('billingVillage');
    const aF = document.getElementById('billingAadhaar');
    if (nF) nF.value = cust.name;
    if (vF) vF.value = cust.village;
    if (aF) aF.value = cust.aadhaar;
};

window.handleFarmerAutoSearch = (val) => {
    const suggestions = window.fuzzySearch(val, state.customers, 'name');
    const container = document.getElementById('farmerSearchSuggestions');
    if (!container) return;

    if (val.length > 0) {
        container.style.display = 'block';
        if (suggestions.length === 0) {
            container.innerHTML = '<div class="suggestion-item disabled">New Customer</div>';
        } else {
            container.innerHTML = suggestions.map(c => `
                <div class="suggestion-item" onclick="selectFarmerToFill(${c.id})">
                    <div style="display:flex; justify-content:space-between; width:100%;">
                        <span>${c.name}</span>
                        <span style="font-size:11px; color:var(--text-muted)">${c.phone}</span>
                    </div>
                </div>
            `).join('');
        }
    } else {
        container.style.display = 'none';
    }
};

window.selectFarmerToFill = (id) => {
    const cust = state.customers.find(c => c.id === id);
    if (!cust) return;

    state.tempBillingCustomer = { ...cust };
    const pF = document.getElementById('billingPhone');
    const nF = document.getElementById('billingName');
    const vF = document.getElementById('billingVillage');
    const aF = document.getElementById('billingAadhaar');

    if (pF) pF.value = cust.phone;
    if (nF) nF.value = cust.name;
    if (vF) vF.value = cust.village;
    if (aF) aF.value = cust.aadhaar;

    document.getElementById('farmerSearchSuggestions').style.display = 'none';
    document.getElementById('returningFarmerSearch').value = '';

    // Auto-switch billing mode based on customer type
    if (cust.customer_type === 'Wholesale') {
        state.billingMode = 'wholesale';
    } else {
        state.billingMode = 'retail';
    }
    render();
};

window.saveBillingCustomer = async () => {
    const name = document.getElementById('billingName')?.value.trim();
    const phone = document.getElementById('billingPhone')?.value.trim();
    const village = document.getElementById('billingVillage')?.value.trim();
    const aadhaar = document.getElementById('billingAadhaar')?.value.trim();

    if (!name || !phone) {
        alert('Please enter Name and Mobile Number.');
        return;
    }

    const customerData = { name, phone, village, aadhaar };

    // Save to Backend if connected
    if (state.isBackendConnected) {
        try {
            const res = await fetch(`${API_BASE_URL}/api/customers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(customerData)
            });
            const data = await res.json();
            if (res.ok) {
                alert('Farmer profile saved to database.');
                // Update local state with DB ID if provided
                let localCust = state.customers.find(c => c.phone === phone);
                if (localCust && data.id) localCust.id = data.id;
            }
        } catch (err) {
            console.error('Failed to save to backend:', err);
            alert('Error saving to database. Check connection.');
        }
    }

    // Update local state anyway
    let cust = state.customers.find(c => c.phone === phone);
    if (cust) {
        cust.name = name;
        cust.village = village;
        cust.aadhaar = aadhaar;
    } else {
        state.customers.push({ id: Math.floor(Date.now() / 1000), ...customerData, credit: 0, creditHistory: [] });
    }
    window.saveState();
    alert('Profile saved/updated locally.');
};

window.sendBillingOtp = () => {
    const phone = document.getElementById('billingPhone')?.value;
    if (!phone || phone.length < 10) {
        alert('Enter a valid mobile number.');
        return;
    }
    state.billingOtpActive = true;
    state.billingOtpTimer = 90;
    state.billingOtpVerified = false;
    render();

    const otpInterval = setInterval(() => {
        state.billingOtpTimer -= 1;
        const timerText = document.getElementById('otpCountdownText');
        const resendBtn = document.getElementById('resendBillingOtpBtn');
        if (timerText) timerText.innerText = `${Math.floor(state.billingOtpTimer / 60)}:${(state.billingOtpTimer % 60).toString().padStart(2, '0')}`;
        if (state.billingOtpTimer <= 0) {
            clearInterval(otpInterval);
            if (resendBtn) resendBtn.disabled = false;
        }
    }, 1000);
    setTimeout(() => document.getElementById('billingOtpInput')?.focus(), 100);
    alert(`OTP sent to ${phone}. Simulation: Use 1234.`);
};

window.verifyBillingOtp = () => {
    const otp = document.getElementById('billingOtpInput')?.value;
    if (otp === '1234') {
        state.billingOtpVerified = true;
        state.billingOtpActive = false;
        alert('Verified!');
        render();
    } else {
        alert('Invalid OTP.');
    }
};

// Product Search logic consolidated in later section (Smart Search)

window.selectPayment = (method, amount) => {
    state.paymentMethod = method;

    document.querySelectorAll('.payment-btn').forEach(btn => {
        if (btn.innerText.includes(method) || btn.innerHTML.includes(method)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    if (method === 'UPI') {
        const qrModal = document.getElementById('qrModal');
        const qrImage = document.getElementById('qrImage');
        const qrAmount = document.getElementById('qrAmount');
        const qrTitle = document.getElementById('qrTitle');

        if (qrModal && qrImage) {
            qrTitle.innerText = `UPI Payment`;
            qrAmount.innerText = `₹${amount.toFixed(2)}`;
            const upiUrl = `upi://pay?pa=${state.settings.gstNumber}@upi&pn=${encodeURIComponent(state.settings.shopName)}&am=${amount}&cu=INR`;
            qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
            qrModal.classList.add('active');
        }
    }
};

window.updateBalanceUI = (val, total) => {
    state.customerPaidAmount = parseFloat(val) || 0;
    const balance = total - state.customerPaidAmount;

    const balanceText = document.getElementById('balanceAmountText');
    const balanceStatus = document.getElementById('balanceStatusText');

    if (balanceText && balanceStatus) {
        balanceText.innerText = `₹${Math.max(0, balance).toFixed(2)}`;
        balanceText.style.color = balance > 0 ? 'var(--danger)' : 'var(--success)';

        balanceStatus.innerHTML = Math.round(balance) > 0
            ? `<span class="badge badge-warning" style="font-size: 14px;">Credit</span>`
            : `<span class="badge badge-success" style="font-size: 14px;">Paid</span>`;
    }
};

window.clearCart = () => {
    if (confirm('Are you sure you want to clear the current bill?')) {
        state.cart = [];
        state.customerPaidAmount = undefined;
        state.billingOtpVerified = false;
        state.tempBillingCustomer = { name: '', phone: '', village: '', aadhaar: '' };
        render();
    }
};

window.printInvoice = async (actionType = 'print') => {
    if (state.cart.length === 0) {
        alert('Cannot print empty invoice!');
        return;
    }

    const isCredit = state.paymentMethod === 'Credit';
    if (isCredit && !state.tempBillingCustomer?.phone) {
        alert('Credit sales require a registered farmer profile (Phone number missing).');
        return;
    }

    if (isCredit && state.user?.role !== 'Admin' && (!state.billingOtpVerified && state.tempBillingCustomer?.phone)) {
        alert('You must verify the Farmer via OTP before authorizing credit balance.');
        state.billingOtpActive = true;
        render();
        return;
    }

    const isWholesale = state.billingMode === 'wholesale';
    const subtotal = state.cart.reduce((sum, item) => {
        let qty = parseFloat(item.qty) || 1;
        let price = 0;
        if (item.unit === 'Kg' || item.unit === 'kg') {
            price = isWholesale
                ? (parseFloat(item.wholesale_price_per_kg) || parseFloat(item.selling_price_per_kg) || 0)
                : (parseFloat(item.selling_price_per_kg) || 0);
        } else {
            price = isWholesale
                ? (parseFloat(item.wholesale_price_per_bag) || parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0)
                : (parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0);
        }

        // Resolve item discount
        const iDiscVal = parseFloat(item.itemDiscount) || 0;
        const iDiscType = item.itemDiscountType || 'flat';
        const iDiscAmount = iDiscType === 'percent' ? (price * (iDiscVal / 100)) : iDiscVal;

        price = Math.max(0, price - iDiscAmount);
        return sum + (price * qty);
    }, 0);

    const invDiscVal = parseFloat(state.invoiceDiscount) || 0;
    const invDiscType = state.invoiceDiscountType || 'flat';
    const invDiscAmount = invDiscType === 'percent' ? (subtotal * (invDiscVal / 100)) : invDiscVal;

    const discountedSubtotal = Math.max(0, subtotal - invDiscAmount);

    const gstRate = state.currentGstRate || 0;
    // GST-INCLUSIVE: selling prices already contain GST — back-calculate base
    const baseAmount = gstRate > 0 ? (discountedSubtotal / (1 + gstRate / 100)) : discountedSubtotal;
    const gstAmount = discountedSubtotal - baseAmount;     // embedded GST amount
    const finalTotal = Math.round(discountedSubtotal);      // total = inclusive sum, no extra addition

    // Calculate total profit for analytics
    const rawProfitAmt = state.cart.reduce((sum, item) => {
        const qty = parseFloat(item.qty) || 1;
        let selPrice = 0, purPrice = 0;
        if (item.unit === 'Kg' || item.unit === 'kg') {
            selPrice = isWholesale ? (parseFloat(item.wholesale_price_per_kg) || parseFloat(item.selling_price_per_kg) || 0) : (parseFloat(item.selling_price_per_kg) || 0);
            purPrice = parseFloat(item.purchase_price_per_kg) || 0;
        } else {
            selPrice = isWholesale ? (parseFloat(item.wholesale_price_per_bag) || parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0) : (parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0);
            purPrice = parseFloat(item.purchase_price_per_bag) || 0;
        }

        // Item discount
        const iDiscVal = parseFloat(item.itemDiscount) || 0;
        const iDiscType = item.itemDiscountType || 'flat';
        const iDiscAmount = iDiscType === 'percent' ? (selPrice * (iDiscVal / 100)) : iDiscVal;

        selPrice = Math.max(0, selPrice - iDiscAmount);
        return sum + ((selPrice - purPrice) * qty);
    }, 0);

    const totalProfitAmt = rawProfitAmt - invDiscAmount;

    const paidAmt = state.customerPaidAmount !== undefined ? state.customerPaidAmount : finalTotal;
    const balanceAmt = finalTotal - paidAmt;
    const finalStatus = balanceAmt > 0 ? 'Credit' : 'Paid';

    let customerId = null;
    let customerName = state.tempBillingCustomer?.name || 'Walk-in Customer';

    let existingCust = state.customers.find(c => c.phone === state.tempBillingCustomer?.phone);
    if (!existingCust && state.tempBillingCustomer?.phone) {
        existingCust = {
            id: Math.floor(Date.now() / 1000),
            name: customerName,
            phone: state.tempBillingCustomer.phone,
            village: state.tempBillingCustomer.village || '',
            aadhaar: state.tempBillingCustomer.aadhaar || '',
            credit: 0
        };
        state.customers.push(existingCust);
        fetch(`${API_BASE_URL}/api/customers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(existingCust)
        }).catch(err => window.queueSyncOperation('ADD_CUSTOMER', '/api/customers', 'POST', existingCust));
    }

    if (existingCust) customerId = existingCust.id;

    const invoiceId = window.generateInvoiceId();

    const salePayload = {
        id: invoiceId,
        saleId: invoiceId,
        customerId: customerId,
        customerName: customerName,
        customerPhone: state.tempBillingCustomer?.phone || '',
        customerVillage: state.tempBillingCustomer?.village || '',
        subtotal: baseAmount,       // taxable base (ex-GST) — used for invoice Subtotal/Taxable display
        gst: gstAmount,
        total: finalTotal,
        paidAmount: paidAmt,
        balanceAmount: balanceAmt,
        status: finalStatus,
        paymentMethod: state.paymentMethod || 'Cash',
        paymentDetails: 'Completed',
        date: new Date().toISOString().split('T')[0],
        time: window.getMySQLTime(),
        billingType: state.billingMode === 'wholesale' ? 'Wholesale' : 'Retail',
        invoiceDiscount: invDiscAmount,
        totalProfit: totalProfitAmt,
        items: state.cart.map(item => {
            let price = 0;
            if (item.unit === 'Kg' || item.unit === 'kg') {
                price = isWholesale ? (parseFloat(item.wholesale_price_per_kg) || parseFloat(item.selling_price_per_kg) || 0) : (parseFloat(item.selling_price_per_kg) || 0);
            } else {
                price = isWholesale ? (parseFloat(item.wholesale_price_per_bag) || parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0) : (parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0);
            }
            const iDiscVal = parseFloat(item.itemDiscount) || 0;
            const iDiscType = item.itemDiscountType || 'flat';
            const iDiscAmount = iDiscType === 'percent' ? (price * (iDiscVal / 100)) : iDiscVal;

            return {
                ...item,
                discount: iDiscAmount
            };
        })
    };

    const printBtn = document.querySelector('.btn-primary[onclick="printInvoice(\'print\')"]');
    const saveBtn = document.querySelector('.btn-primary[onclick="printInvoice(\'save\')"]');
    if (printBtn) { printBtn.disabled = true; printBtn.innerText = "Processing..."; }
    if (saveBtn) { saveBtn.disabled = true; saveBtn.innerText = "Processing..."; }

    // Helper: locally deduct stock from state.products for instant feedback
    const deductStockLocally = (cartItems) => {
        cartItems.forEach(c => {
            const prod = state.products.find(p => String(p.id) === String(c.id));
            if (prod) {
                let requestedBaseQty = parseFloat(c.qty) || 0;
                const unitSize = parseFloat(c.unit_size) || 1;
                const unitStr = String(c.unit).toLowerCase();
                const isBulk = unitStr === String(c.secondary_unit || 'Bag').toLowerCase() || unitStr === String(c.stock_unit || 'Bag').toLowerCase();

                if (isBulk) {
                    requestedBaseQty = requestedBaseQty * unitSize;
                } else if (unitStr === 'gram' || unitStr === 'ml') {
                    requestedBaseQty = requestedBaseQty / 1000;
                }

                const oldBase = parseFloat(prod.stock_base_qty) || 0;
                prod.stock_base_qty = Math.max(0, oldBase - requestedBaseQty);
                prod.stock = prod.stock_base_qty / unitSize;
                prod.status = prod.stock <= 0 ? 'Out of Stock' : prod.stock < 10 ? 'Low Stock' : 'In Stock';

                const analytic = state.stockSellingDetails.find(s => String(s.product_id) === String(c.id));
                if (analytic) {
                    analytic.sold_quantity = (parseFloat(analytic.sold_quantity) || 0) + (parseFloat(c.qty) || 0);
                    analytic.remaining_stock = prod.stock;
                }
            }
        });
        window.recalculateStockTotals();
    };

    // Helper: pull fresh stock values from backend and update state.products in-place
    const syncStockFromBackend = async () => {
        try {
            const snapRes = await fetch(`${API_BASE_URL}/api/products/stock-snapshot`);
            if (snapRes.ok) {
                const snapshot = await snapRes.json(); // [{id, stock, status}]
                snapshot.forEach(snap => {
                    const prod = state.products.find(p => String(p.id) === String(snap.id));
                    if (prod) {
                        prod.stock = snap.stock;
                        prod.status = snap.status;
                    }
                });
            }
        } catch (e) {
            console.warn('Stock snapshot sync failed:', e);
        }
    };

    // Capture cart snapshot
    const cartSnapshot = [...state.cart];

    // ✅ OFFLINE-FIRST FLOW: Queue Sync, Update Local State, Deduct Stock, Clear Cart
    window.queueSyncOperation('ADD_SALE', '/api/sales', 'POST', salePayload);

    state.sales.unshift(salePayload);
    if (existingCust && balanceAmt > 0) {
        existingCust.credit += balanceAmt;
    }

    // Deduct stock locally in state for instant UI update
    deductStockLocally(cartSnapshot);

    if (printBtn) { printBtn.disabled = false; printBtn.innerHTML = `${Icons.get('ph-printer')} Preview Invoice`; }
    if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = `${Icons.get('ph-download')} Save PDF`; }

    window.launchPrintAction(salePayload, actionType);

    // Reset charges
    state.invoiceDiscount = 0;

    forceClearCart();

    window.saveState();
    render();

    window.showToast('Invoice generated! Syncing data…', 'success');

    // Trigger full system background sync after a longer delay to ensure DB commit visibility
    setTimeout(window.syncApp, 5000);
};

window.numberToWords = (num) => {
    const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
    const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += n[1] != 0 ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'crore ' : '';
    str += n[2] != 0 ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'lakh ' : '';
    str += n[3] != 0 ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'thousand ' : '';
    str += n[4] != 0 ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'hundred ' : '';
    str += n[5] != 0 ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
    return str.trim();
};

window.launchPrintAction = (sale, actionType = 'print') => {

    // AUTO-SWITCH TEMPLATE BY MODE
    const isWholesale = (sale.billingType || sale.billing_type) === 'Wholesale';
    const templatePath = isWholesale ? 'a4.html' : 'thermal.html';

    fetch(templatePath).then(res => res.text()).then(template => {
        const fmtIN = (n) => window.safeNum(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        // -- Header Info --
        template = template.replace(/\{\{SHOP_NAME\}\}/g, state.settings.shopName || 'Sri Srinivasa Agency');
        template = template.replace(/\{\{SHOP_ADDRESS\}\}/g, state.settings.shopAddress || '');
        template = template.replace(/\{\{SHOP_PHONE\}\}/g, state.settings.shopPhone || '');
        template = template.replace(/\{\{GST_NUM\}\}/g, state.settings.gstNumber || '');
        template = template.replace(/\{\{GST_NUMBER\}\}/g, state.settings.gstNumber || '');

        // -- Invoice Meta --
        template = template.replace(/\{\{SALE_ID\}\}/g, sale.id || '');
        template = template.replace(/\{\{DATE\}\}/g, sale.date || '');
        template = template.replace(/\{\{TIME\}\}/g, sale.time || '');
        template = template.replace(/\{\{CUSTOMER_NAME\}\}/g, sale.customerName || 'Walk-in Customer');
        template = template.replace(/\{\{PHONE\}\}/g, sale.customerPhone || '-');
        template = template.replace(/\{\{VILLAGE\}\}/g, sale.customerVillage || '-');
        template = template.replace(/\{\{PAYMENT_MODE\}\}/g, sale.paymentMethod || 'Cash');
        template = template.replace(/\{\{STATUS\}\}/g, sale.status || 'Paid');
        template = template.replace(/\{\{BILLING_TYPE\}\}/g, isWholesale ? 'Wholesale' : 'Retail');

        // -- Summary Totals --
        const gTotal = window.safeNum(sale.total);
        const sub = window.safeNum(sale.subtotal || sale.total);
        const gst = window.safeNum(sale.gst);
        const rate = window.safeNum(state.currentGstRate || 0);
        const invDisc = window.safeNum(sale.invoiceDiscount || 0);

        template = template.replace(/\{\{SUBTOTAL\}\}/g, fmtIN(sub));
        template = template.replace(/\{\{CGST_RATE\}\}/g, (rate / 2).toFixed(1));
        template = template.replace(/\{\{SGST_RATE\}\}/g, (rate / 2).toFixed(1));
        template = template.replace(/\{\{CGST_AMOUNT\}\}/g, fmtIN(gst / 2));
        template = template.replace(/\{\{SGST_AMOUNT\}\}/g, fmtIN(gst / 2));
        template = template.replace(/\{\{TOTAL\}\}/g, fmtIN(gTotal));
        template = template.replace(/\{\{TOTAL_WORDS\}\}/g, window.numberToWords(Math.round(gTotal)));

        const paid = window.safeNum(sale.paidAmount || sale.paid_amount || gTotal);
        const bal = window.safeNum(sale.balanceAmount || sale.balance_amount || 0);
        template = template.replace(/\{\{PAID_AMOUNT\}\}/g, fmtIN(paid));
        template = template.replace(/\{\{BALANCE_AMOUNT\}\}/g, fmtIN(bal));
        template = template.replace(/\{\{STATUS_CSS\}\}/g, bal > 0 ? 'credit' : 'paid');

        // -- Invoice Discount Row (conditionally rendered) --
        const discountRow = invDisc > 0
            ? `<div class="sum-row disc"><span class="label">Invoice Discount</span><span class="val">- ₹${fmtIN(invDisc)}</span></div>`
            : '';
        template = template.replace(/\{\{DISCOUNT_ROW\}\}/g, discountRow);

        // -- Items Grid --
        let itemsHtml = '';
        (sale.items || []).forEach((item, i) => {
            const price = window.safeNum(item.price);
            const qty = window.safeNum(item.qty);
            const unit = item.unit || item.stock_unit || 'Bag';
            const hsn = item.hsn_code || '-';
            const gstPct = window.safeNum(item.gst_rate != null ? item.gst_rate : rate);

            // Item-level discount
            const iDiscVal = window.safeNum(item.itemDiscount || 0);
            const iDiscType = item.itemDiscountType || 'flat';
            const iDiscAmt = iDiscType === 'percent' ? (price * (iDiscVal / 100)) : iDiscVal;
            const effPrice = Math.max(0, price - iDiscAmt);
            const lineTotal = effPrice * qty;

            const discDisplay = iDiscAmt > 0
                ? (iDiscType === 'percent'
                    ? `${iDiscVal}% (₹${fmtIN(iDiscAmt)})`
                    : `₹${fmtIN(iDiscAmt)}`)
                : '—';

            if (isWholesale) {
                itemsHtml += `
                <tr>
                    <td class="c">${i + 1}</td>
                    <td>
                        <div class="product-name-cell">${item.name}</div>
                        ${hsn !== '-' ? `<span class="hsn-tag">HSN: ${hsn}</span>` : ''}
                    </td>
                    <td class="c">${hsn}</td>
                    <td class="r">${qty}</td>
                    <td class="c">${unit}</td>
                    <td class="r">${fmtIN(price)}</td>
                    <td class="c">${gstPct > 0 ? gstPct + '%' : '—'}</td>
                    <td class="r"><span class="disc-badge">${discDisplay}</span></td>
                    <td class="r">${fmtIN(lineTotal)}</td>
                </tr>`;
            } else {
                // Retail thermal uses its own template — this branch kept for safety
                itemsHtml += `
                <tr>
                    <td><div class="item-name">${item.name}</div></td>
                    <td class="r">${qty}</td>
                    <td class="r">${Math.round(price)}</td>
                    <td class="r">${Math.round(lineTotal)}</td>
                </tr>`;
            }
        });
        template = template.replace(/\{\{ITEMS_HTML\}\}/g, itemsHtml);

        if (actionType === 'save') {
            // Safely generate native PDF via ExportEngine (Bypasses unstable print dialogs)
            window.ExportEngine.exportPDF(template, `Invoice_${sale.id || Date.now()}.pdf`);
        } else {
            // Direct print to physical printer
            window.ExportEngine.printHTML(template);
        }
    });
};
// Fuzzy Search Logic (Levenshtein)
window.levenshteinDistance = (a, b) => {
    const distanceMatrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
    for (let i = 0; i <= a.length; i += 1) distanceMatrix[0][i] = i;
    for (let j = 0; j <= b.length; j += 1) distanceMatrix[j][0] = j;
    for (let j = 1; j <= b.length; j += 1) {
        for (let i = 1; i <= a.length; i += 1) {
            const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
            distanceMatrix[j][i] = Math.min(
                distanceMatrix[j][i - 1] + 1,
                distanceMatrix[j - 1][i] + 1,
                distanceMatrix[j - 1][i - 1] + indicator,
            );
        }
    }
    return distanceMatrix[b.length][a.length];
};

window.fuzzySearch = (query, list, key) => {
    const q = query.toLowerCase();
    if (!q) return [];

    return list
        .map(item => {
            const target = item[key].toLowerCase();
            let score = 0;
            if (target.startsWith(q)) score = 100;
            else if (target.includes(q)) score = 50;
            else {
                const distance = window.levenshteinDistance(q, target);
                score = Math.max(0, 40 - distance);
            }
            return { ...item, _score: score };
        })
        .filter(item => item._score > 10)
        .sort((a, b) => b._score - a._score);
};

// Priority Product Search
window.filterProducts = (query) => {
    const q = query.toLowerCase();
    state.searchQuery = q;

    const container = document.getElementById('productResults');
    if (!container) return;

    if (!q) {
        render(); // Reset to show all
        return;
    }

    // Determine category priority dynamcially
    const filtered = state.products.map(p => {
        let score = 0;
        const name = p.name.toLowerCase();
        const cat = p.category.toLowerCase();

        // Exact name match (highest)
        if (name === q) score += 200;
        // Prefix match
        else if (name.startsWith(q)) score += 150;
        // Contains match
        else if (name.includes(q)) score += 50;

        // Exact category match (very high)
        if (cat === q) score += 180;
        // Category contains match
        else if (cat.includes(q)) score += 100;

        // Special manual boosts for common agriculture terms
        if (q.includes('seed') && p.category === 'Seeds') score += 120;
        if ((q.includes('urea') || q.includes('dap') || q.includes('fertilizer')) && p.category === 'Fertilizer') score += 120;
        if (q.includes('pest') && p.category === 'Pesticide') score += 120;

        return { ...p, _searchScore: score };
    }).filter(p => p._searchScore > 0).sort((a, b) => b._searchScore - a._searchScore);

    // Update the UI
    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 40px; color: var(--text-muted);">
                <div style="font-size: 48px; margin-bottom: 16px;">🔍</div>
                <h3>This product is not in POS inventory</h3>
                <p>Try searching with a different name or category.</p>
            </div>
        `;
    } else {
        container.innerHTML = filtered.map(p => `
            <div class="product-card" onclick="addToCart(${p.id})">
                <div style="position:relative; height:140px; background:var(--border); overflow:hidden;">
                    <img src="${p.image || window.DEFAULT_PRODUCT_IMAGE}" class="product-image" alt="${p.name}" onerror="this.src='${window.DEFAULT_PRODUCT_IMAGE}'">
                    ${state.user && (state.user.role === 'Admin' || state.user.role === 'Owner') ? `<button class="btn-danger" style="position:absolute; top:8px; right:8px; width:32px; height:32px; border-radius:50%; border:none; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 2px 4px rgba(0,0,0,0.2); z-index: 10;" onclick="event.stopPropagation(); deleteProduct(${p.id})" title="Delete Product">
                        ${Icons.get('ph-trash')}
                    </button>` : ''}
                </div>
                <div class="product-info" style="flex:1; display:flex; flex-direction:column; justify-content:space-between;">
                    <div class="product-title">${window.t(p.name)}</div>
                    <div>
                        <div class="product-price">${window.fmtCurrency(p.selling_price_per_bag || p.price)}</div>
                        <div class="product-stock">Stock: ${p.stock}</div>
                    </div>
                </div>
            </div>
        `).join('');
    }
};

window.filterInventory = (query) => {
    const q = query.toLowerCase().trim();
    const rows = document.querySelectorAll('.modern-table tbody tr');

    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        if (text.includes(q)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
};

// Customer Smart Selection
window.handleCustomerSearch = (val) => {
    const suggestions = window.fuzzySearch(val, state.customers, 'name');
    const container = document.getElementById('customerSuggestions');
    if (!container) return;

    if (val.length > 0) {
        container.style.display = 'block';
        if (suggestions.length === 0) {
            container.innerHTML = `
                <div class="suggestion-item" onclick="initiateNewCustomerRegistration('${val}')">
                    <span style="color:var(--primary);">+</span> Add New Customer: "<b>${val}</b>"
                </div>
                <div class="suggestion-item disabled">No matching customer found</div>
            `;
        } else {
            container.innerHTML = suggestions.map(c => `
                <div class="suggestion-item" onclick="selectCustomer(${c.id})">
                    <div style="display:flex; justify-content:space-between; width:100%;">
                        <span>${c.name}</span>
                        <span style="font-size:12px; color:var(--text-muted)">${c.phone}</span>
                    </div>
                </div>
            `).join('');
        }
    } else {
        container.style.display = 'none';
    }
};

window.selectCustomer = (id) => {
    const cust = state.customers.find(c => c.id === id);
    if (cust) {
        state.selectedCustomer = cust;
        const input = document.getElementById('customerSearchInput');
        if (input) input.value = cust.name;
        document.getElementById('customerSuggestions').style.display = 'none';
        render();
    }
};

// OTP & Registration Logic
window.initiateNewCustomerRegistration = (name) => {
    state.tempCustomer = { name };
    document.getElementById('addCustomerModal').classList.add('active');
    document.getElementById('newCustomerName').value = name;
};

window.startOtpTimer = () => {
    state.otpTimer = 90;
    const timerInterval = setInterval(() => {
        state.otpTimer--;
        const timerEl = document.getElementById('otpTimerDisplay');
        if (timerEl) {
            timerEl.innerText = `Resend available in ${Math.floor(state.otpTimer / 60)}:${(state.otpTimer % 60).toString().padStart(2, '0')}`;
        }
        if (state.otpTimer <= 0) {
            clearInterval(timerInterval);
            const resendBtn = document.getElementById('resendOtpBtn');
            if (resendBtn) resendBtn.disabled = false;
        }
    }, 1000);
    return timerInterval;
};

window.submitRegistration = async (e) => {
    e.preventDefault();
    const phone = document.getElementById('newCustomerPhone').value.trim();
    const aadhaar = document.getElementById('newCustomerAadhaar').value.trim();

    if (phone.length !== 10 || isNaN(phone)) {
        alert('Invalid Phone number. Please enter 10 digits.');
        return;
    }

    if (aadhaar.length !== 12 || isNaN(aadhaar)) {
        alert('Invalid Aadhaar number. Please enter 12 digits.');
        return;
    }

    state.tempCustomer = {
        ...state.tempCustomer,
        phone,
        aadhaar,
        village: document.getElementById('newCustomerVillage').value
    };

    const registerBtn = document.querySelector('button[type="submit"]');
    if (registerBtn) { registerBtn.disabled = true; registerBtn.innerText = 'Sending OTP...'; }

    try {
        const payload = JSON.stringify({ phone });
        console.log(`Payload being sent to /api/send-otp: ${payload}`);
        const res = await fetch(`${API_BASE_URL}/api/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
        });
        const data = await res.json();

        if (res.ok) {
            document.getElementById('registrationFields').style.display = 'none';
            document.getElementById('otpFields').style.display = 'block';
            window.startOtpTimer();
            if (data.mode === 'simulation') {
                console.warn(`[DEVELOPMENT MODE] OTP for ${phone} is: ${data.debug_otp}`);
                alert(`Development Mode Active: No SMS_API_KEY found.\nYour OTP is printed in the console: ${data.debug_otp}`);
            }
        } else {
            alert('❌ ' + (data.error || 'Failed to dispatch OTP. Please check service connectivity.'));
            if (registerBtn) { registerBtn.disabled = false; registerBtn.innerText = 'Send OTP'; }
        }
    } catch (err) {
        console.error('Error hitting /send-otp API:', err);
        alert('❌ Network Error: Could not reach the backend to issue an OTP.');
        if (registerBtn) { registerBtn.disabled = false; registerBtn.innerText = 'Send OTP'; }
    }
};

window.verifyOtp = async () => {
    const otpInput = document.getElementById('otpInput').value.trim();
    if (!otpInput) {
        alert('❌ Please enter the OTP.');
        return;
    }

    const { name, phone, village, aadhaar } = state.tempCustomer || {};

    try {
        const verifyRes = await fetch(`${API_BASE_URL}/api/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, otp: otpInput })
        });

        const verifyData = await verifyRes.json();

        if (!verifyRes.ok) {
            alert('❌ ' + (verifyData.error || 'Invalid OTP. Please try again.'));
            return;
        }

        // OTP verified securely! Now save customer to Database.
        let newId = Date.now(); // local fallback

        if (state.isBackendConnected) {
            try {
                const res = await fetch(`${API_BASE_URL}/api/customers`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, phone, village, aadhaar })
                });
                const data = await res.json();
                if (res.ok) {
                    if (data.id) newId = data.id;
                    console.log('Customer saved to MySQL DB ✅', data);
                } else {
                    console.warn('Backend save failed:', data);
                }
            } catch (err) {
                console.error('Failed to save customer to backend:', err);
            }
        }
    } catch (err) {
        console.error('Error verifying OTP:', err);
        alert('❌ Network Error: Could not reach the backend to verify the OTP.');
        return;
    }

    // Also update local state (for immediate UI update)
    const existingIndex = state.customers.findIndex(c => c.phone === phone);
    if (existingIndex >= 0) {
        state.customers[existingIndex] = { ...state.customers[existingIndex], name, village, aadhaar, id: newId };
    } else {
        const newCust = { ...state.tempCustomer, id: newId, credit: 0, creditHistory: [] };
        state.customers.unshift(newCust);
        state.selectedCustomer = newCust;
    }

    window.saveState();
    alert('✅ Customer verified and registered successfully!');
    window.closeAddCustomerModal();
    render();
};

// Modal Functions
window.__editProductId = null;

window.openAddProductModal = () => {
    window.__editProductId = null;
    const modal = document.getElementById('addProductModal');
    if (modal) {
        const titleEl = document.getElementById('addProductModalTitle') || modal.querySelector('h3');
        if (titleEl) titleEl.innerText = 'Add New Product';
        const adjustField = document.getElementById('newProductAdjustStock');
        if (adjustField) adjustField.value = '';
        const barcodeField = document.getElementById('newProductBarcode');
        if (barcodeField) barcodeField.value = '';
        const hsnField = document.getElementById('newProductHsn');
        if (hsnField) hsnField.value = '';
        const gstField = document.getElementById('newProductGst');
        if (gstField) gstField.value = '0';
        modal.classList.add('active');
        // Initialize with default category
        const catSelect = document.getElementById('newProductCategory');
        if (catSelect) catSelect.value = 'Fertilizer';
        window.handleCategoryChange('Fertilizer');
    }
};

window.editProduct = (id) => {
    // Use String coercion to handle both numeric DB IDs and string IDs from local state
    const product = state.products.find(p => String(p.id) === String(id));
    if (!product) {
        console.error('editProduct: Product not found for id:', id);
        alert('Error: Product not found. Please refresh the page.');
        return;
    }

    window.__editProductId = id;

    // Step 1: Set category & trigger show/hide for all price sections
    document.getElementById('newProductCategory').value = product.category || 'Fertilizer';
    window.handleCategoryChange(product.category || 'Fertilizer');

    // Override hidden unit fields with saved product values
    const sv = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    sv('newProductUnitType', product.unit_type || 'KG');
    sv('newProductSecondaryUnit', product.secondary_unit || 'Bag');
    sv('newProductStockUnit', product.stock_unit || 'Bag');

    document.getElementById('newProductName').value = product.name;
    document.getElementById('newProductWeight').value = product.bag_weight || 50;
    document.getElementById('newProductSellingKg').value = product.selling_price_per_kg || '';
    document.getElementById('newProductPurchaseKg').value = product.purchase_price_per_kg || '';
    document.getElementById('newProductSellingBag').value = product.selling_price_per_bag || product.price || '';
    document.getElementById('newProductPurchaseBag').value = product.purchase_price_per_bag || '';
    document.getElementById('newProductWholesaleKg').value = product.wholesale_price_per_kg || '';
    document.getElementById('newProductWholesaleBag').value = product.wholesale_price_per_bag || '';
    document.getElementById('newProductStock').value = product.stock || 0;

    // Barcode, HSN & GST
    if (document.getElementById('newProductBarcode')) document.getElementById('newProductBarcode').value = product.barcode || '';
    if (document.getElementById('newProductHsn')) document.getElementById('newProductHsn').value = product.hsn_code || '';
    if (document.getElementById('newProductGst')) document.getElementById('newProductGst').value = product.gst_rate != null ? product.gst_rate : 0;

    // Step 3: Reset stock adjustment
    const adjustField = document.getElementById('newProductAdjustStock');
    if (adjustField) adjustField.value = '';

    // Step 4: Reset stock op selector to ADD
    const addBtn = document.querySelector('.stock-op-selector .op-btn:first-child');
    if (addBtn) window.setStockOp('ADD', addBtn);
    else document.getElementById('stockOperation').value = 'ADD';
    window.previewStockChange();

    // Step 5: Handle product image
    const imgEl = document.getElementById('imagePreview');
    const phEl = document.getElementById('imagePlaceholder');
    if (product.image && product.image !== window.DEFAULT_PRODUCT_IMAGE) {
        imgEl.src = product.image;
        imgEl.dataset.path = product.image;
        imgEl.style.display = 'block';
        if (phEl) phEl.style.display = 'none';
    } else {
        imgEl.src = '';
        imgEl.dataset.path = '';
        imgEl.style.display = 'none';
        if (phEl) phEl.style.display = 'flex';
    }

    // Step 6: Open modal
    const modal = document.getElementById('addProductModal');
    if (modal) {
        const titleEl = document.getElementById('addProductModalTitle') || modal.querySelector('h3');
        if (titleEl) titleEl.innerText = 'Edit Product';
        modal.classList.add('active');
    }
};

/**
 * Professional two-way calculation for KG/Bag pricing
 */
window.handleCategoryChange = (category) => {
    // Configuration per category
    const configs = {
        'Fertilizer': { base: 'KG', bulk: 'Bag', size: 50, stock: 'Bag', showBase: true, showSize: true, showWholesaleKg: true },
        'Pesticide': { base: 'Liter', bulk: 'Bottle', size: 1.0, stock: 'Bottle', showBase: true, showSize: true, showWholesaleKg: true },
        'Micronutrient': { base: 'KG', bulk: 'KG', size: 1.0, stock: 'KG', showBase: false, showSize: false, showWholesaleKg: false },
        'Seeds': { base: 'Pkt', bulk: 'Packet', size: 1.0, stock: 'Packet', showBase: false, showSize: false, showWholesaleKg: false },
        'Others': { base: 'Piece', bulk: 'Piece', size: 1.0, stock: 'Piece', showBase: false, showSize: false, showWholesaleKg: false },
    };
    const c = configs[category] || configs['Others'];

    // Helpers
    const show = (id, visible) => {
        const el = document.getElementById(id);
        if (el) el.style.display = visible ? '' : 'none';
    };
    const label = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.innerText = text;
    };
    const val = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.value = v;
    };

    // Show/hide rows
    show('rowPriceBase', c.showBase);
    show('rowPriceSize', c.showSize);
    show('wholesaleBaseCol', c.showWholesaleKg);

    // Update price labels based on category
    if (c.showBase) {
        // Dual-unit categories (Fertilizer, Pesticide)
        label('lblSellingBase', `Selling Price Per ${c.base} (₹)`);
        label('lblPurchaseBase', `Purchase Price Per ${c.base} (₹)`);
        label('lblSellingBulk', `Selling Price Per ${c.bulk} (₹)`);
        label('lblPurchaseBulk', `Purchase Price Per ${c.bulk} (₹)`);
        label('lblWholesaleBulk', `Wholesale Price Per ${c.bulk} (₹)`);
        label('lblWholesaleBase', `Wholesale Price Per ${c.base} (₹)`);
        label('lblSize', `${c.bulk} Size (${c.base})`);
    } else {
        // Single-unit categories (Micronutrient, Seeds, Others)
        label('lblSellingBulk', `Selling Price Per ${c.bulk} (₹)`);
        label('lblPurchaseBulk', `Purchase Price Per ${c.bulk} (₹)`);
        label('lblWholesaleBulk', `Wholesale Price Per ${c.bulk} (₹)`);
    }

    // Update stock labels
    label('lblStock', `Stock (${c.stock}s)`);
    label('lblAddStock', `Add New Stock (${c.stock})`);

    // Update hidden unit fields
    val('newProductUnitType', c.base);
    val('newProductSecondaryUnit', c.bulk);
    val('newProductStockUnit', c.stock);
    val('newProductWeight', c.size);

    // Recalculate prices based on new weight
    if (typeof window.calcProductPricing === 'function') {
        window.calcProductPricing('weight');
    }
};

window.setStockOp = (op, btn) => {
    document.getElementById('stockOperation').value = op;
    const parent = btn.parentElement;
    parent.querySelectorAll('.op-btn').forEach(b => {
        b.style.background = 'var(--surface)';
        b.style.color = 'var(--text-main)';
        b.classList.remove('active');
    });
    btn.style.background = 'var(--primary)';
    btn.style.color = 'white';
    btn.classList.add('active');

    // Update label
    const labels = { 'ADD': 'Add New Stock', 'REDUCE': 'Reduce Stock', 'SET': 'Set Exact Stock' };
    const stockUnit = document.getElementById('newProductStockUnit').value || 'Bag';
    document.getElementById('lblAddStock').innerText = `${labels[op]} (${stockUnit})`;

    window.previewStockChange();
};

window.previewStockChange = () => {
    const current = parseFloat(document.getElementById('newProductStock').value) || 0;
    const adjust = parseFloat(document.getElementById('newProductAdjustStock').value) || 0;
    const op = document.getElementById('stockOperation').value;
    const previewEl = document.getElementById('stockPreviewText');
    const stockUnit = document.getElementById('newProductStockUnit').value || 'Bag';

    let final = current;
    if (op === 'ADD') final = current + adjust;
    else if (op === 'REDUCE') final = Math.max(0, current - adjust);
    else if (op === 'SET') final = adjust;

    previewEl.innerText = `${final.toFixed(2)} ${stockUnit}`;
    previewEl.style.color = (final < current && op !== 'SET') ? 'var(--danger)' : (final > current ? 'var(--success)' : 'var(--primary)');
};

window.calcProductPricing = (source) => {
    const weight = parseFloat(document.getElementById('newProductWeight').value) || 1;

    if (source === 'selling_kg') {
        const kg = parseFloat(document.getElementById('newProductSellingKg').value) || 0;
        document.getElementById('newProductSellingBag').value = (kg * weight).toFixed(2);
    } else if (source === 'selling_bag') {
        const bag = parseFloat(document.getElementById('newProductSellingBag').value) || 0;
        document.getElementById('newProductSellingKg').value = (bag / weight).toFixed(2);
    } else if (source === 'purchase_kg') {
        const kg = parseFloat(document.getElementById('newProductPurchaseKg').value) || 0;
        document.getElementById('newProductPurchaseBag').value = (kg * weight).toFixed(2);
    } else if (source === 'purchase_bag') {
        const bag = parseFloat(document.getElementById('newProductPurchaseBag').value) || 0;
        document.getElementById('newProductPurchaseKg').value = (bag / weight).toFixed(2);
    } else if (source === 'wholesale_kg') {
        const kg = parseFloat(document.getElementById('newProductWholesaleKg').value) || 0;
        document.getElementById('newProductWholesaleBag').value = (kg * weight).toFixed(2);
    } else if (source === 'wholesale_bag') {
        const bag = parseFloat(document.getElementById('newProductWholesaleBag').value) || 0;
        document.getElementById('newProductWholesaleKg').value = (bag / weight).toFixed(2);
    } else if (source === 'weight') {
        const skg = parseFloat(document.getElementById('newProductSellingKg').value) || 0;
        const pkg = parseFloat(document.getElementById('newProductPurchaseKg').value) || 0;
        const wkg = parseFloat(document.getElementById('newProductWholesaleKg').value) || 0;
        if (skg > 0) document.getElementById('newProductSellingBag').value = (skg * weight).toFixed(2);
        if (pkg > 0) document.getElementById('newProductPurchaseBag').value = (pkg * weight).toFixed(2);
        if (wkg > 0) document.getElementById('newProductWholesaleBag').value = (wkg * weight).toFixed(2);
    }
};

window.closeAddProductModal = () => {
    document.getElementById('addProductModal').classList.remove('active');
    document.getElementById('addProductForm').reset();
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('imagePlaceholder').style.display = 'flex';
    document.getElementById('imagePreview').src = '';
    // Reset GST pill highlights
    document.querySelectorAll('.gst-pill').forEach(b => {
        b.style.background = 'var(--secondary)';
        b.style.color = 'var(--text-main)';
        b.style.borderColor = 'var(--border)';
    });
    // Re-init category rows to Fertilizer default
    window.handleCategoryChange('Fertilizer');
    window.__editProductId = null;
};

window.previewImage = (event) => {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const previewUrl = e.target.result;
            const imgEl = document.getElementById('imagePreview');
            imgEl.src = previewUrl;
            imgEl.dataset.path = previewUrl; // Store base64 for saving
            imgEl.style.display = 'block';
            document.getElementById('imagePlaceholder').style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
};

window.submitAddProduct = async (event) => {
    event.preventDefault();

    // ── Guard: prevent double-click / double-submit ──────────────
    if (__productSaving) return;
    __productSaving = true;

    // ── Collect & validate form values ───────────────────────────
    const name = (document.getElementById('newProductName').value || '').trim();
    if (!name) {
        window.showToast('Product name is required.', 'warning');
        __productSaving = false;
        return;
    }

    const category = document.getElementById('newProductCategory').value || 'General';
    const currentStock = parseFloat(document.getElementById('newProductStock').value) || 0;
    const adjustmentRaw = document.getElementById('newProductAdjustStock').value;
    const adjustmentValue = parseFloat(adjustmentRaw) || 0;
    const stockOperation = (document.getElementById('stockOperation')?.value || 'ADD').toUpperCase();

    // Validate numeric inputs
    if (isNaN(parseFloat(adjustmentRaw)) && adjustmentRaw !== '') {
        window.showToast('Adjustment value must be a number.', 'warning');
        __productSaving = false;
        return;
    }

    // ── Calculate final stock ─────────────────────────────────────
    let finalStock = currentStock;
    if (stockOperation === 'ADD') finalStock = currentStock + adjustmentValue;
    else if (stockOperation === 'REDUCE') finalStock = Math.max(0, currentStock - adjustmentValue);
    else if (stockOperation === 'SET') finalStock = Math.max(0, adjustmentValue);

    // ── Price & image ─────────────────────────────────────────────
    const bag_weight = parseFloat(document.getElementById('newProductWeight').value) || 50;
    const purchase_price_per_kg = parseFloat(document.getElementById('newProductPurchaseKg').value) || 0;
    const purchase_price_per_bag = parseFloat(document.getElementById('newProductPurchaseBag').value) || 0;
    const selling_price_per_kg = parseFloat(document.getElementById('newProductSellingKg').value) || 0;
    const selling_price_per_bag = parseFloat(document.getElementById('newProductSellingBag').value) || 0;
    const wholesale_price_per_kg = parseFloat(document.getElementById('newProductWholesaleKg').value) || 0;
    const wholesale_price_per_bag = parseFloat(document.getElementById('newProductWholesaleBag').value) || 0;
    const gst_rate = parseFloat(document.getElementById('newProductGst')?.value) || 0;

    const barcode = document.getElementById('newProductBarcode')?.value.trim() || null;
    const hsn_code = document.getElementById('newProductHsn')?.value.trim() || null;

    // For single-unit categories (Micronutrient, Seeds, Others), sync prices
    // so billing works in both KG and Bag unit modes
    const singleUnitCategories = ['Micronutrient', 'Seeds', 'Others'];
    const isSingleUnit = singleUnitCategories.includes(category);
    const final_selling_kg = isSingleUnit ? selling_price_per_bag : selling_price_per_kg;
    const final_purchase_kg = isSingleUnit ? purchase_price_per_bag : purchase_price_per_kg;
    const final_wholesale_kg = isSingleUnit ? wholesale_price_per_bag : wholesale_price_per_kg;

    const imgEl = document.getElementById('imagePreview');
    let imageSrc = (imgEl.dataset.path || imgEl.src || '').trim();
    if (!imageSrc || imageSrc.startsWith('blob:') || imageSrc === window.location.href) {
        imageSrc = window.DEFAULT_PRODUCT_IMAGE;
    }

    let status = finalStock <= 0 ? 'Out of Stock' : (finalStock < 10 ? 'Low Stock' : 'In Stock');

    // ── UI: disable submit button ─────────────────────────────────
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.innerText : 'Save Product Details';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = 'Saving…'; }

    const unit_type = document.getElementById('newProductUnitType')?.value || 'KG';
    const secondary_unit = document.getElementById('newProductSecondaryUnit')?.value || 'Bag';
    const stock_unit = document.getElementById('newProductStockUnit')?.value || 'Bag';

    const productData = {
        name, category,
        stock: finalStock,
        status,
        image: imageSrc,
        bag_weight,
        purchase_price_per_kg: final_purchase_kg,
        purchase_price_per_bag,
        selling_price_per_kg: final_selling_kg,
        selling_price_per_bag,
        wholesale_price_per_kg: final_wholesale_kg,
        wholesale_price_per_bag,
        unit_type, secondary_unit, stock_unit,
        barcode, hsn_code, gst_rate,
        unit_size: bag_weight,
        price: selling_price_per_bag,
        stock_operation: stockOperation,
        adjustment_value: adjustmentValue,
        previous_stock: currentStock
    };
    console.log('[submitAddProduct] payload:', productData);

    // ── AbortController: 15-second timeout ───────────────────────
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
        const isEdit = !!window.__editProductId;
        const url = isEdit
            ? `${API_BASE_URL}/api/products/${window.__editProductId}`
            : `${API_BASE_URL}/api/products`;
        const method = isEdit ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
            let errMsg = `Server error (${res.status})`;
            try { const e = await res.json(); errMsg = e.error || errMsg; } catch (_) { }
            throw new Error(errMsg);
        }

        const data = await res.json();

        // ── Update local state with server-confirmed data ─────────
        if (isEdit) {
            const pIndex = state.products.findIndex(p => String(p.id) === String(window.__editProductId));
            const confirmed = data.product || { ...state.products[pIndex], ...productData };
            if (pIndex !== -1) state.products[pIndex] = confirmed;
            else state.products.unshift(confirmed);
        } else {
            state.products.unshift(data.product || { id: Date.now(), ...productData });
        }

        // ── Re-fetch all products from backend for guaranteed sync ─
        try {
            const fresh = await fetch(`${API_BASE_URL}/api/products`);
            if (fresh.ok) state.products = await fresh.json();
        } catch (_) { /* offline — already updated locally above */ }

        window.__editProductId = null;
        window.closeAddProductModal();
        window.saveState();
        window.render();
        window.showToast(`Product ${isEdit ? 'Updated' : 'Registered'} Successfully! 🎉`, 'success');

    } catch (err) {
        clearTimeout(timeoutId);

        if (err.name === 'AbortError') {
            window.showToast('Request timed out. Please check your connection.', 'error');
        } else if (err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('network') || err.message.includes('Failed'))) {
            // ── Offline — queue for later sync ────────────────────
            console.warn('[Offline] Queuing product save:', err.message);
            const isEdit = !!window.__editProductId;
            const method = isEdit ? 'PUT' : 'POST';
            const endpoint = isEdit ? `/api/products/${window.__editProductId}` : '/api/products';
            const type = isEdit ? 'UPDATE_PRODUCT' : 'ADD_PRODUCT';
            window.queueSyncOperation(type, endpoint, method, productData);

            if (isEdit) {
                const idx = state.products.findIndex(p => String(p.id) === String(window.__editProductId));
                if (idx >= 0) state.products[idx] = { ...state.products[idx], ...productData };
            } else {
                state.products.unshift({ id: Date.now(), ...productData });
            }

            window.__editProductId = null;
            window.closeAddProductModal();
            window.saveState();
            window.render();
            window.showToast('Offline — Changes saved locally. Will sync when reconnected.', 'warning', 5000);
        } else {
            // ── Server returned a real error — do NOT close modal ─
            console.error('[Save Product] Error:', err.message);
            window.showToast('Save failed: ' + err.message, 'error', 6000);
        }
    } finally {
        __productSaving = false;
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Save Product Details';
        }
    }
};

// Product and Billing Control Functions
window.deleteProduct = async (id) => {
    if (!confirm('Delete this product? This cannot be undone.')) return;

    try {
        const res = await fetch(`${API_BASE_URL}/api/products/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete');
    } catch (err) {
        console.warn('Delete product failed, queuing offline');
        window.queueSyncOperation('DELETE_PRODUCT', `/api/products/${id}`, 'DELETE', {});
    }

    // Remove from local state, cart, and analytics
    state.products = state.products.filter(p => String(p.id) !== String(id));
    state.cart = state.cart.filter(item => String(item.id) !== String(id));
    if (state.stockSellingDetails) {
        state.stockSellingDetails = state.stockSellingDetails.filter(s => String(s.product_id) !== String(id));
        window.recalculateStockTotals();
    }
    window.saveState();
    render();
};

window.updateGstRate = (rate) => {
    state.currentGstRate = parseFloat(rate) || 0;
    render();
};

window.viewCustomerDetails = async (id) => {
    const cust = state.customers.find(c => String(c.id) === String(id));
    if (!cust) return;

    const modal = document.getElementById('customerLedgerModal');
    const content = document.getElementById('ledgerContent');
    const title = document.getElementById('ledgerTitle');

    if (!modal || !content) return;

    title.innerText = `Ledger: ${cust.name} (${cust.customer_type || 'Retail'})`;
    content.innerHTML = '<div style="padding:20px; text-align:center;">Loading ledger data...</div>';
    modal.classList.add('active');

    try {
        const res = await fetch(`${API_BASE_URL}/api/customers/${id}/ledger`);
        if (!res.ok) throw new Error('Failed to fetch ledger');
        const data = await res.json();

        const totalSalesAmount = data.sales.reduce((sum, s) => sum + window.safeNum(s.total), 0);
        const totalPaidAmount = data.sales.reduce((sum, s) => sum + window.safeNum(s.paid_amount || s.paidAmount || s.total), 0);

        let html = `
            <div style="margin-bottom:20px; display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:16px;">
                <div class="stat-card" style="background:var(--secondary); padding:15px; border-radius:12px; border-bottom: 3px solid var(--danger);">
                    <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">Pending Dues</div>
                    <div style="font-size:22px; font-weight:800; color:var(--danger); margin-top:5px;">${window.fmtCurrency(cust.credit)}</div>
                </div>
                <div class="stat-card" style="background:var(--secondary); padding:15px; border-radius:12px; border-bottom: 3px solid var(--primary);">
                    <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">Total Sales</div>
                    <div style="font-size:22px; font-weight:800; color:var(--text-main); margin-top:5px;">${window.fmtCurrency(totalSalesAmount)}</div>
                </div>
                <div class="stat-card" style="background:var(--secondary); padding:15px; border-radius:12px; border-bottom: 3px solid var(--success);">
                    <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">Total Paid</div>
                    <div style="font-size:22px; font-weight:800; color:var(--success); margin-top:5px;">${window.fmtCurrency(totalPaidAmount)}</div>
                </div>
                <div class="stat-card" style="background:var(--secondary); padding:15px; border-radius:12px; border-bottom: 3px solid var(--info);">
                    <div style="font-size:11px; color:var(--text-muted); font-weight:700; text-transform:uppercase;">Orders</div>
                    <div style="font-size:22px; font-weight:800; color:var(--info); margin-top:5px;">${data.sales.length}</div>
                </div>
            </div>
            
            <h4 style="margin-bottom:10px;">Purchase History</h4>
            <div class="table-responsive" style="max-height:300px; overflow-y:auto; border:1px solid var(--border); border-radius:8px;">
                <table class="modern-table" style="font-size:13px;">
                    <thead style="position:sticky; top:0; background:var(--surface); z-index:5;">
                        <tr>
                            <th>Date</th>
                            <th>Bill #</th>
                            <th style="text-align:right;">Total</th>
                            <th style="text-align:right;">Paid</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.sales.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:20px;">No sales history.</td></tr>' : data.sales.map(s => {
            const bal = window.safeNum(s.balance_amount || s.balanceAmount || 0);
            return `
                            <tr>
                                <td>${s.date}</td>
                                <td><code style="font-weight:700;">${s.id}</code></td>
                                <td style="text-align:right; font-weight:600;">${window.fmtCurrency(s.total)}</td>
                                <td style="text-align:right; color:var(--success); font-weight:600;">${window.fmtCurrency(s.paid_amount || s.paidAmount || s.total)}</td>
                                <td><span class="badge ${bal > 0 ? 'badge-warning' : 'badge-success'}">${bal > 0 ? 'Credit' : 'Paid'}</span></td>
                            </tr>
                        `}).join('')}
                    </tbody>
                </table>
            </div>

            <h4 style="margin:20px 0 10px 0;">Payment Received History</h4>
            <div class="table-responsive" style="max-height:250px; overflow-y:auto; border:1px solid var(--border); border-radius:8px;">
                <table class="modern-table" style="font-size:13px;">
                    <thead style="position:sticky; top:0; background:var(--surface); z-index:5;">
                        <tr>
                            <th>Date</th>
                            <th>Amount Paid</th>
                            <th>Balance After</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.payments.length === 0 ? '<tr><td colspan="3" style="text-align:center; padding:20px;">No payment history.</td></tr>' : data.payments.map(p => `
                            <tr>
                                <td>${new Date(p.created_at).toLocaleDateString()}</td>
                                <td style="color:var(--success); font-weight:700;">+ ${window.fmtCurrency(p.amount_paid)}</td>
                                <td style="font-weight:600;">${window.fmtCurrency(p.balance_after)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        content.innerHTML = html;
    } catch (err) {
        content.innerHTML = `<div style="color:var(--danger); padding:20px;">Error: ${err.message}</div>`;
    }
};

window.receivePayment = (id) => {
    const cust = state.customers.find(c => String(c.id) === String(id));
    if (!cust) return;

    const modal = document.getElementById('receivePaymentModal');
    const content = document.getElementById('paymentModalContent');

    if (!modal || !content) return;

    content.innerHTML = `
        <div style="margin-bottom:15px; background:var(--secondary); padding:15px; border-radius:10px;">
            <p style="margin-bottom:5px;"><strong>Customer:</strong> ${cust.name}</p>
            <p style="margin:0;"><strong>Current Dues:</strong> <span style="color:var(--danger); font-weight:800; font-size:18px;">${window.fmtCurrency(cust.credit)}</span></p>
        </div>
        <div class="form-group">
            <label style="font-weight:600;">Amount Received (₹)</label>
            <input type="number" id="payAmountInput" class="form-control" style="font-size:20px; height:52px; font-weight:700;" placeholder="0.00" value="${cust.credit}">
        </div>
        <div class="form-group" style="margin-top:15px;">
            <label style="font-weight:600;">Payment Mode</label>
            <select id="payMethodInput" class="form-control" style="height:42px;">
                <option>Cash</option>
                <option>UPI / GPay</option>
                <option>Cheque</option>
                <option>Bank Transfer</option>
            </select>
        </div>
        <button class="btn btn-primary" style="width:100%; margin-top:20px; height:48px; font-weight:700; font-size:16px;" onclick="submitReceivePayment(${id})">Confirm Payment Received</button>
    `;
    modal.classList.add('active');
};

window.executeAnalyticsReset = async () => {
    const btn = document.getElementById('confirmResetBtn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span style="display:inline-block; width:16px; height:16px; border:2px solid #fff; border-radius:50%; border-top-color:transparent; animation:spin 1s linear infinite; margin-right:8px;"></span> Resetting...`;
    }

    try {
        if (!navigator.onLine) throw new Error('Network issue: You are offline.');
        if (state.isBackendConnected) {
            const res = await fetch(`${API_BASE_URL}/api/stock-selling-analytics/reset`, { method: 'POST' });

            if (res.status === 404) {
                throw new Error('Reset service unavailable: API route missing (Please restart backend server).');
            }

            const resData = await res.json().catch(() => ({}));

            if (!res.ok || !resData.success) {
                // Display the EXACT backend error if provided
                throw new Error(resData.error || `Server responded with status ${res.status}`);
            }

            // Success: Refresh analytics and sales immediately from backend
            await Promise.all([
                window.fetchStockSellingDetails(),
                window.refreshPageData('reports')
            ]);
        } else {
            // Offline fallback: manually clear local state
            if (state.stockSellingDetails) {
                state.stockSellingDetails.forEach(item => {
                    item.sold_quantity = 0;
                    item.total_stock = item.remaining_stock;
                });
            }
            if (state.sales) {
                state.sales = []; // Clear local sales view
            }
            window.recalculateStockTotals();
        }

        // Update Period Date
        state.lastResetDate = new Date().toISOString();
        window.saveState();

        document.getElementById('resetAnalyticsModal').classList.remove('active');
        window.showToast('Sales analytics reset successfully.', 'success');
        render();
    } catch (err) {
        console.error("Reset Error:", err);
        window.showToast(err.message, 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.innerText = "Confirm Reset"; }
    }
};

// --- STOCK SELLING DETAILS LOGIC ---
// NOTE: calcStockRow is defined once below (uses pur_/sel_ IDs to match the rendered table inputs)

window.updateStockAnalytics = () => {
    let gTotalStock = 0;
    let gTotalSold = 0;
    let gTotalRemaining = 0;
    let gTotalPurchaseAmt = 0;
    let gTotalSellingAmt = 0;
    let gTotalProfit = 0;

    state.stockSellingDetails.forEach(item => {
        const id = item.product_id;
        // Read from the CORRECT input IDs used in the rendered table (pur_ / sel_)
        const pur = parseFloat(document.getElementById(`pur_${id}`)?.value) || parseFloat(item.purchase_price_per_bag) || 0;
        const sel = parseFloat(document.getElementById(`sel_${id}`)?.value) || parseFloat(item.selling_price_per_bag) || 0;
        const sSold = parseFloat(item.sold_quantity) || 0;
        const sRemain = parseFloat(item.remaining_stock) || 0;
        const sTotal = parseFloat(item.total_stock) || 0;

        gTotalStock += sTotal;
        gTotalSold += sSold;
        gTotalRemaining += sRemain;

        // Only count rows where both prices are available
        if (pur > 0 && sel > 0) {
            gTotalPurchaseAmt += pur * sSold;
            gTotalSellingAmt += sel * sSold;
            gTotalProfit += (sel - pur) * sSold;
        }
    });

    const avgMargin = gTotalSellingAmt > 0 ? (gTotalProfit / gTotalSellingAmt) * 100 : 0;

    // Update Top Analytics Cards (order must match stat-card order in template)
    const cards = document.querySelectorAll('.stat-card h3');
    if (cards.length >= 8) {
        cards[1].innerText = gTotalStock.toFixed(1);
        cards[2].innerText = gTotalSold.toFixed(1);
        cards[3].innerText = gTotalRemaining.toFixed(1);
        cards[4].innerText = window.fmtCurrency(gTotalPurchaseAmt);
        cards[5].innerText = window.fmtCurrency(gTotalSellingAmt);
        cards[6].innerText = window.fmtCurrency(gTotalProfit);
        cards[7].innerText = avgMargin.toFixed(1) + '%';
    }

    // Update sticky footer totals if present
    const footStock = document.getElementById('footer_total_stock');
    const footSold = document.getElementById('footer_total_sold');
    const footRemain = document.getElementById('footer_total_remaining');
    const footPur = document.getElementById('footer_total_mrp');
    const footSel = document.getElementById('footer_total_sp');
    const footProfit = document.getElementById('footer_total_profit');

    if (footStock) footStock.innerText = gTotalStock.toFixed(1);
    if (footSold) footSold.innerText = gTotalSold.toFixed(1);
    if (footRemain) footRemain.innerText = gTotalRemaining.toFixed(1);
    if (footPur) footPur.innerText = window.fmtCurrency(gTotalPurchaseAmt);
    if (footSel) footSel.innerText = window.fmtCurrency(gTotalSellingAmt);
    if (footProfit) footProfit.innerText = window.fmtCurrency(gTotalProfit);

    // Keep state in sync so a re-render shows correct header card values
    state.stockSellingTotals = {
        ...(state.stockSellingTotals || {}),
        totalStockQty: gTotalStock,
        totalSoldQty: gTotalSold,
        totalRemainingQty: gTotalRemaining,
        totalPurchaseAmount: gTotalPurchaseAmt,
        totalSellingAmount: gTotalSellingAmt,
        totalOverallProfit: gTotalProfit,
        avgMargin: avgMargin
    };
};

window.filterStockAnalytics = (query) => {
    const q = (query || '').toLowerCase();
    const catFilter = state.analyticsCategory || 'All';

    document.querySelectorAll('.stock-item-row').forEach(row => {
        const name = row.cells[2].innerText.toLowerCase();
        const category = row.cells[3].innerText.trim();

        const matchesSearch = name.includes(q);
        const matchesCat = (catFilter === 'All' || category === catFilter);

        row.style.display = (matchesSearch && matchesCat) ? '' : 'none';
    });
};

window.filterStockAnalyticsByCategory = (cat) => {
    state.analyticsCategory = cat;
    window.filterStockAnalytics(state.analyticsSearch || '');
};

window.sortStockAnalytics = (criteria) => {
    const body = document.getElementById('stockAnalyticsBody');
    const rows = Array.from(body.querySelectorAll('tr'));

    rows.sort((a, b) => {
        const idA = a.getAttribute('data-id');
        const idB = b.getAttribute('data-id');
        const itemA = state.stockSellingDetails.find(i => i.product_id == idA) || {};
        const itemB = state.stockSellingDetails.find(i => i.product_id == idB) || {};

        if (criteria === 'name') {
            return (itemA.product_name || '').localeCompare(itemB.product_name || '');
        } else if (criteria === 'stock') {
            return (parseFloat(itemB.total_stock) || 0) - (parseFloat(itemA.total_stock) || 0);
        } else if (criteria === 'profit') {
            const pA = (parseFloat(itemA.selling_price_per_bag) || 0) - (parseFloat(itemA.purchase_price_per_bag) || 0);
            const pB = (parseFloat(itemB.selling_price_per_bag) || 0) - (parseFloat(itemB.purchase_price_per_bag) || 0);
            return pB - pA;
        } else if (criteria === 'value') {
            const vA = (parseFloat(itemA.selling_price_per_bag) || 0) * (parseFloat(itemA.total_stock) || 0);
            const vB = (parseFloat(itemB.selling_price_per_bag) || 0) * (parseFloat(itemB.total_stock) || 0);
            return vB - vA;
        }
        return 0;
    });

    rows.forEach(row => body.appendChild(row));
};

/**
 * logDamagedStock — Record damaged items and reduce stock instantly.
 */
window.logDamagedStock = async (productId) => {
    const product = state.products.find(p => String(p.id) === String(productId));
    if (!product) return;

    const damageQty = prompt(`How many ${product.stock_unit || 'Bags'} of "${product.name}" are damaged?`, "1");
    if (!damageQty || isNaN(parseFloat(damageQty)) || parseFloat(damageQty) <= 0) return;

    const qty = parseFloat(damageQty);
    if (qty > (parseFloat(product.stock) || 0)) {
        alert('⚠️ Cannot damage more stock than available.');
        return;
    }

    if (confirm(`Reduce stock of "${product.name}" by ${qty} ${product.stock_unit || 'Bags'} due to damage?`)) {
        // Update Local State
        const unitSize = parseFloat(product.unit_size) || 1;
        const baseDeduction = qty * unitSize;

        product.stock = Math.max(0, parseFloat(product.stock) - qty);
        product.stock_base_qty = Math.max(0, (parseFloat(product.stock_base_qty) || 0) - baseDeduction);
        product.status = product.stock === 0 ? 'Out of Stock' : product.stock < 10 ? 'Low Stock' : 'In Stock';

        // Sync to Backend
        window.queueSyncOperation('STOCK_DAMAGE', `/api/products/${productId}/adjust`, 'POST', {
            type: 'reduce',
            amount: qty,
            reason: 'Damaged Stock'
        });

        window.showToast(`Logged ${qty} damaged items for ${product.name}`, 'warning');
        render();

        // Background sync to ensure full consistency
        setTimeout(window.syncApp, 500);
    }
};

/**
 * calcStockRow – Instant UI calculation for stock analytics row
 * Uses pur_/sel_ input IDs that match the rendered table HTML.
 */
window.calcStockRow = (productId) => {
    const purEl = document.getElementById(`pur_${productId}`);
    const selEl = document.getElementById(`sel_${productId}`);
    if (!purEl || !selEl) return;

    const pur = parseFloat(purEl.value) || 0;
    const sel = parseFloat(selEl.value) || 0;

    // Clear/add warning styling
    purEl.classList.toggle('input-warning', pur <= 0);
    selEl.classList.toggle('input-warning', sel <= 0);

    // Find item in state to get sold qty
    const item = state.stockSellingDetails.find(s => s.product_id == productId);
    const sold = item ? (parseFloat(item.sold_quantity) || 0) : 0;

    const soldAmountEl = document.getElementById(`sold_amount_${productId}`);
    const profitBadge = document.getElementById(`profit_unit_${productId}`);
    const saveBtn = document.getElementById(`save_btn_${productId}`);

    // Sold amount cell
    if (soldAmountEl) {
        soldAmountEl.innerText = sel > 0 ? window.fmtCurrency(sel * sold) : '\u2014';
    }

    // Profit badge
    if (profitBadge) {
        if (pur > 0 && sel > 0) {
            const profit = sel - pur;
            const margin = (profit / sel) * 100;
            profitBadge.innerText = window.fmtCurrency(profit);
            profitBadge.className = `profit-badge ${profit < 0 ? 'profit-low' :
                margin < 5 ? 'profit-low' :
                    margin < 15 ? 'profit-med' : 'profit-high'
                }`;
        } else {
            profitBadge.innerText = pur <= 0 ? 'Enter Purchase' : 'Enter Sell';
            profitBadge.className = 'profit-badge profit-missing';
        }
    }

    // Highlight save button to indicate unsaved changes
    if (saveBtn) {
        saveBtn.innerText = 'Save *';
        saveBtn.style.opacity = '1';
    }

    // Recalculate all summary cards live
    window.updateStockAnalytics();
};

window.saveStockSellingRow = async (productId, event) => {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const pur = parseFloat(document.getElementById(`pur_${productId}`).value) || 0;
    const sel = parseFloat(document.getElementById(`sel_${productId}`).value) || 0;
    const saveBtn = document.getElementById(`save_btn_${productId}`);

    if (pur <= 0 || sel <= 0) {
        alert('⚠️ Please enter valid Purchase and Selling Prices.');
        return;
    }

    saveBtn.innerText = 'Saving...';
    saveBtn.disabled = true;

    // Update Local State
    const localItem = state.stockSellingDetails.find(s => s.product_id == productId);
    const product = state.products.find(p => p.id == productId);
    if (localItem) {
        localItem.purchase_price_per_bag = pur;
        localItem.selling_price_per_bag = sel;
    }
    if (product) {
        product.purchase_price_per_bag = pur;
        product.selling_price_per_bag = sel;
        product.price = sel; // Update legacy field
        product.selling_price_per_kg = sel / (product.bag_weight || 50);
        product.purchase_price_per_kg = pur / (product.bag_weight || 50);
    }

    // Sync to Backend
    window.queueSyncOperation('UPDATE_PRODUCT_PRICING', `/api/products/${productId}`, 'PUT', {
        ...product,
        purchase_price_per_bag: pur,
        selling_price_per_bag: sel
    });

    setTimeout(() => {
        saveBtn.innerText = 'Saved';
        saveBtn.classList.add('btn-success');
        setTimeout(() => {
            saveBtn.innerText = 'Save';
            saveBtn.disabled = false;
            saveBtn.classList.remove('btn-success');
        }, 1500);
    }, 500);
};


window.exportStockDetails = (type) => {
    const data = state.stockSellingDetails || [];

    if (type === 'excel') {
        const headers = ["S.No", "Product", "Category", "Total Stock", "Sold Qty", "Remaining", "Purchase (Rs)", "Selling (Rs)", "Profit/U", "Total Pur.", "Total Sell", "Total Profit"];
        const rows = data.map((item, index) => [
            index + 1,
            item.product_name,
            item.category,
            parseFloat(item.total_stock) || 0,
            parseFloat(item.sold_quantity) || 0,
            parseFloat(item.remaining_stock) || 0,
            parseFloat(item.purchase_price_per_bag) || 0,
            parseFloat(item.selling_price_per_bag) || 0,
            (parseFloat(item.selling_price_per_bag) || 0) - (parseFloat(item.purchase_price_per_bag) || 0),
            (parseFloat(item.purchase_price_per_bag) || 0) * (parseFloat(item.sold_quantity) || 0),
            (parseFloat(item.selling_price_per_bag) || 0) * (parseFloat(item.sold_quantity) || 0),
            ((parseFloat(item.selling_price_per_bag) || 0) - (parseFloat(item.purchase_price_per_bag) || 0)) * (parseFloat(item.sold_quantity) || 0)
        ]);
        window.ExportEngine.exportExcel(rows, headers, `Stock_Analytics_${new Date().toISOString().split('T')[0]}.xlsx`);
        return;
    }

    const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const genTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    let content = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Stock & Sales Analytics — ${state.settings?.shopName || 'Agro Shop'}</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: Arial, Helvetica, sans-serif; padding: 20px; font-size: 9px; background: #ffffff; color: #222; margin: 0; }
        .header { text-align: center; border-bottom: 2px solid #2A5C38; margin-bottom: 16px; padding-bottom: 10px; }
        .header h2 { margin: 0; color: #2A5C38; font-size: 18px; }
        .header h3 { margin: 4px 0; font-size: 13px; color: #444; }
        .header p  { margin: 2px 0; font-size: 10px; color: #666; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ccc; padding: 5px 4px; text-align: right; }
        th { background-color: #2A5C38 !important; color: #ffffff !important; text-align: center; font-size: 8px; font-weight: 700; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        td:nth-child(1), td:nth-child(2), td:nth-child(3) { text-align: left; }
        th:nth-child(1), th:nth-child(2), th:nth-child(3) { text-align: left; }
        .footer-row { background-color: #f0f4f1 !important; font-weight: bold; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .profit-pos { color: #059669; font-weight: 700; }
        .profit-neg { color: #dc2626; font-weight: 700; }
    </style>
</head>
<body>
    <div class="header">
        <h2>${state.settings?.shopName || 'Agro Shop'}</h2>
        <h3>ERP Stock &amp; Sales Analytics Report</h3>
        <p>Generated: ${genDate} | ${genTime}</p>
    </div>
    <table>
        <thead>
            <tr>
                <th style="width:30px;">S.No</th>
                <th style="min-width:120px;">Product</th>
                <th style="min-width:80px;">Category</th>
                <th>Total Stock</th>
                <th>Sold Qty</th>
                <th>Remaining</th>
                <th>Purchase (₹)</th>
                <th>Selling (₹)</th>
                <th>Profit/U</th>
                <th>Total Pur.</th>
                <th>Total Sell</th>
                <th>Total Profit</th>
            </tr>
        </thead>
        <tbody>
    `;

    let gT = { s: 0, sold: 0, r: 0, pur: 0, sel: 0, p: 0 };

    data.forEach((item, index) => {
        const sold = parseFloat(item.sold_quantity) || 0;
        const remain = parseFloat(item.remaining_stock) || 0;
        const totalS = parseFloat(item.total_stock) || 0;
        const pur = parseFloat(item.purchase_price_per_bag) || 0;
        const sel = parseFloat(item.selling_price_per_bag) || 0;
        const hasBoth = pur > 0 && sel > 0;

        const profitU = hasBoth ? (sel - pur) : 0;
        const tPur = hasBoth ? (pur * sold) : 0;
        const tSel = sel * sold;
        const tProfit = hasBoth ? (profitU * sold) : 0;

        gT.s += totalS; gT.sold += sold; gT.r += remain;
        gT.pur += tPur; gT.sel += tSel; gT.p += tProfit;

        content += `
            <tr>
                <td style="text-align:center;">${index + 1}</td>
                <td style="text-align:left;">${item.product_name}</td>
                <td style="text-align:left;">${item.category}</td>
                <td>${totalS.toFixed(1)}</td>
                <td>${sold.toFixed(1)}</td>
                <td>${remain.toFixed(1)}</td>
                <td>${pur.toFixed(2)}</td>
                <td>${sel.toFixed(2)}</td>
                <td>${profitU.toFixed(2)}</td>
                <td>${tPur.toFixed(2)}</td>
                <td>${tSel.toFixed(2)}</td>
                <td>${tProfit.toFixed(2)}</td>
            </tr>
        `;
    });

    content += `
            </tbody>
            <tfoot>
                <tr class="footer-row">
                    <td colspan="3">GRAND TOTALS</td>
                    <td>${gT.s.toFixed(1)}</td>
                    <td>${gT.sold.toFixed(1)}</td>
                    <td>${gT.r.toFixed(1)}</td>
                    <td colspan="3"></td>
                    <td>${gT.pur.toFixed(2)}</td>
                    <td>${gT.sel.toFixed(2)}</td>
                    <td>${gT.p.toFixed(2)}</td>
                </tr>
            </tfoot>
        </table>
    </body>
    </html>
    `;

    // Export as PDF via ExportEngine
    window.ExportEngine.exportPDF(content, `Stock_Analytics_${new Date().toISOString().split('T')[0]}.pdf`);
};



// Customer Methods
window.openAddCustomerModal = () => {
    document.getElementById('addCustomerModal').classList.add('active');
};

window.closeAddCustomerModal = () => {
    document.getElementById('addCustomerModal').classList.remove('active');
    document.getElementById('registrationFields').style.display = 'block';
    document.getElementById('otpFields').style.display = 'none';
    state.tempCustomer = null;
    state.activeOtp = null;
};

// Customer Detail & Payment Actions
window.viewCustomerDetails = (id) => {
    const cust = state.customers.find(c => c.id === id);
    if (!cust) return;

    const modal = document.getElementById('customerLedgerModal');
    const content = document.getElementById('ledgerContent');
    if (!modal || !content) return;

    const custName = window.safeStr(cust.name, 'Unknown Customer');
    const creditAmt = window.safeNum(cust.credit);

    document.getElementById('ledgerTitle').innerText = `${custName}'s Ledger`;

    // Mix sales and payments into a single timeline
    const history = state.sales
        .filter(s => String(s.customerId) === String(id))
        .map(s => ({
            date: `${window.safeStr(s.date)} ${window.safeStr(s.time)}`,
            desc: `Purchase ${window.safeStr(s.id, 'N/A')}`,
            amount: window.safeNum(s.total),
            type: 'Debit',
            status: window.safeStr(s.status, 'Pending')
        }));

    (cust.creditHistory || []).forEach(h => {
        history.push({
            date: window.safeStr(h.date),
            desc: h.type === 'Payment' ? 'Cash Payment' : (h.desc || 'Credit Entry'),
            amount: window.safeNum(h.amount),
            type: h.type === 'Payment' ? 'Credit' : 'Debit',
            status: 'Completed'
        });
    });

    history.sort((a, b) => new Date(b.date) - new Date(a.date));

    content.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:20px; padding:16px; background:var(--secondary); border-radius:8px;">
            <div>
                <p style="font-size:12px; color:var(--text-muted);">Current Balance</p>
                <h2 style="color:${creditAmt > 0 ? 'var(--danger)' : 'var(--success)'}">${window.fmtCurrency(creditAmt)}</h2>
            </div>
            <div style="text-align:right;">
                <p style="font-size:12px; color:var(--text-muted);">Mobile</p>
                <p style="font-weight:600;">${cust.phone ? '+91 ' + cust.phone : '—'}</p>
                <p style="font-size:12px; color:var(--text-muted); margin-top:8px;">Aadhaar</p>
                <p style="font-weight:600;">${window.safeStr(cust.aadhaar, 'Not Provided')}</p>
            </div>
        </div>
        <div class="table-responsive">
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th style="text-align:right;">Debit (Buy)</th>
                        <th style="text-align:right;">Credit (Pay)</th>
                    </tr>
                </thead>
                <tbody>
                    ${history.map(h => `
                        <tr>
                            <td style="font-size:12px;">${h.date}</td>
                            <td>${h.desc}</td>
                            <td style="text-align:right; color:var(--danger); font-weight:600;">${h.type === 'Debit' ? window.fmtCurrency(h.amount) : ''}</td>
                            <td style="text-align:right; color:var(--success); font-weight:600;">${h.type === 'Credit' ? window.fmtCurrency(h.amount) : ''}</td>
                        </tr>
                    `).join('')}
                    ${history.length === 0 ? '<tr><td colspan="4" style="text-align:center; padding:20px;">No transaction history found.</td></tr>' : ''}
                </tbody>
            </table>
        </div>
    `;
    modal.classList.add('active');
};

// NOTE: The canonical receivePayment is defined below (line ~1737) with full credit-history tracking.
// This earlier version is intentionally removed to avoid duplicate overrides.

window.submitAddCustomer = (event) => {
    event.preventDefault();
    const name = document.getElementById('newCustomerName').value;
    const phone = document.getElementById('newCustomerPhone').value;
    const village = document.getElementById('newCustomerVillage').value;

    const newId = state.customers.length ? Math.max(...state.customers.map(c => c.id)) + 1 : 1;

    state.customers.unshift({
        id: newId,
        name,
        phone,
        village,
        credit: 0
    });

    closeAddCustomerModal();
    render();
    alert('Customer added successfully!');
};

window.deleteCustomer = async (id) => {
    if (!confirm('Are you sure you want to delete this customer? This will hide their history.')) return;

    try {
        if (state.isBackendConnected) {
            const res = await fetch(`${API_BASE_URL}/api/customers/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
        } else {
            throw new Error('Offline');
        }
    } catch (err) {
        console.warn('Delete customer failed, queuing offline');
        window.queueSyncOperation('DELETE_CUSTOMER', `/api/customers/${id}`, 'DELETE', {});
    }

    state.customers = state.customers.filter(c => String(c.id) !== String(id));
    window.saveState();
    render();
};

// NOTE: The canonical viewCustomerDetails is defined above (line ~1554) with the full ledger modal.
// This stub is intentionally removed to avoid overriding the real implementation.

window.receivePayment = (id) => {
    const cust = state.customers.find(c => String(c.id) === String(id));
    if (!cust) return;

    const currentCredit = window.safeNum(cust.credit);
    const amount = prompt(`Receive payment from ${cust.name}\nCurrent Due: ₹${currentCredit.toFixed(2)}\nEnter Amount:`);

    if (!amount) return;
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return alert('Invalid amount');

    // 1. UPDATE LOCAL STATE
    cust.credit = Math.max(0, currentCredit - val);

    const paymentPayload = {
        id: 'PAY-' + Date.now().toString().slice(-6),
        customerId: cust.id,
        amount: val,
        date: new Date().toISOString().split('T')[0],
        time: window.getMySQLTime()
    };

    // 2. QUEUE SYNC
    window.queueSyncOperation('RECEIVE_PAYMENT', '/api/payments', 'POST', paymentPayload);

    // 3. PERSIST & RENDER
    window.saveState();
    render();
    alert(`Payment of ₹${val} recorded locally and queued for sync.`);
};

/**
 * debouncedAutoSave – Professional auto-save for field edits
 */
let autoSaveTimer;
window.debouncedAutoSave = (productId, field, value) => {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
        const product = state.products.find(p => p.id == productId);
        if (product) {
            product[field] = value;
            window.queueSyncOperation('AUTO_SAVE_PRODUCT', `/api/products/${productId}`, 'PATCH', { [field]: value });
            window.saveState();
        }
    }, 1000);
};

window.downloadReport = (type) => {
    try {
        // Build a fully self-contained HTML document (required for Electron printToPDF)
        let content = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Report - ' + (state.settings?.shopName || 'Kisan POS') + '</title>';
        content += `
        <style>
            * { box-sizing: border-box; }
            body { font-family: Arial, Helvetica, sans-serif; padding: 20px; color: #333; line-height: 1.4; background: #ffffff; margin: 0; }
            .header { border-bottom: 2px solid #2A5C38; padding-bottom: 12px; margin-bottom: 20px; }
            .header h1 { margin: 0; color: #2A5C38; font-size: 22px; }
            .header p { margin: 4px 0 0 0; color: #666; font-size: 12px; }
            .no-print { display: none !important; }
            
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; table-layout: fixed; }
            th, td { border: 1px solid #ddd; padding: 7px 6px; text-align: left; word-wrap: break-word; }
            th { background-color: #f8f9fa !important; font-weight: 700; text-transform: uppercase; font-size: 10px; color: #444; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .bold { font-weight: 700; }
            
            .summary-row { background-color: #f0f4f1 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .total-bill { color: #111 !important; font-weight: 700; }
            .total-disc { color: #d97706 !important; font-weight: 700; }
            .total-paid { color: #059669 !important; font-weight: 700; }
            .total-bal  { color: #dc2626 !important; font-weight: 700; }
        </style>
        </head><body>`;

        content += `
            <div class="header">
                <h1>${state.settings?.shopName || 'Kisan Agency'}</h1>
                <p>${state.settings?.shopAddress || ''}</p>
            </div>`;

        if (type === 'daily') {
            // Apply current UI filters to the report
            let reportData = state.sales;
            if (state.ledgerFilterStatus === 'Paid') reportData = reportData.filter(s => s.status === 'Paid');
            else if (state.ledgerFilterStatus === 'Credit') reportData = reportData.filter(s => s.status === 'Credit');

            if (state.ledgerFilterDate) reportData = reportData.filter(s => s.date === state.ledgerFilterDate);

            if (state.ledgerFilterType && state.ledgerFilterType !== 'All') {
                reportData = reportData.filter(s => s.billing_type === state.ledgerFilterType || s.billingType === state.ledgerFilterType);
            }

            const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            const genTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

            content += `
                <div style="margin-bottom: 15px;">
                    <h2 style="margin:0; font-size:18px; color:#2A5C38;">Daily Sales Report</h2>
                    <p style="margin:4px 0 0 0; font-size:11px; color:#666;">Generated On: <span style="font-weight:600; color:#333;">${genDate} | ${genTime}</span></p>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th style="width:30px;" class="text-center">S.No</th>
                            <th style="width:80px;">Bill Date & Time</th>
                            <th style="width:70px;">Invoice ID</th>
                            <th>Customer</th>
                            <th style="width:60px;">Mode</th>
                            <th style="width:80px;" class="text-right">Total Bill</th>
                            <th style="width:70px;" class="text-right">Discount</th>
                            <th style="width:80px;" class="text-right">Paid Amt</th>
                            <th style="width:80px;" class="text-right">Balance</th>
                            <th style="width:60px;">Status</th>
                        </tr>
                    </thead>
                    <tbody>`;

            let sNo = 1;
            let grandTotals = { bill: 0, disc: 0, paid: 0, bal: 0 };

            reportData.forEach(s => {
                const billTotal = window.safeNum(s.total);
                const disc = window.safeNum(s.invoiceDiscount || s.invoice_discount || 0);
                const paid = window.safeNum(s.paidAmount !== undefined ? s.paidAmount : (s.paid_amount !== undefined ? s.paid_amount : billTotal));
                const bal = window.safeNum(s.balanceAmount !== undefined ? s.balanceAmount : (s.balance_amount !== undefined ? s.balance_amount : 0));
                const st = window.safeStr(s.status, bal > 0 ? 'Credit' : 'Paid');
                const custName = window.getCustomerName(s);
                const mode = (s.billing_type || s.billingType) || 'Retail';

                grandTotals.bill += billTotal;
                grandTotals.disc += disc;
                grandTotals.paid += paid;
                grandTotals.bal += bal;

                const dateObj = new Date(s.date);
                const dateStr = !isNaN(dateObj.getTime()) ? dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : s.date;
                let timeStr = s.time || '';
                if (timeStr && timeStr.split(':').length >= 2) {
                    const parts = timeStr.split(':');
                    let hr = parseInt(parts[0], 10);
                    const min = parts[1];
                    const ampm = hr >= 12 ? 'PM' : 'AM';
                    hr = hr % 12;
                    hr = hr ? hr : 12;
                    timeStr = `${hr.toString().padStart(2, '0')}:${min} ${ampm}`;
                }

                content += `
                    <tr>
                        <td class="text-center">${sNo++}</td>
                        <td>${dateStr}<br><small style="color:#666;">${timeStr}</small></td>
                        <td class="bold">${window.safeStr(s.id, 'N/A')}</td>
                        <td>${window.t(custName)}</td>
                        <td>${mode}</td>
                        <td class="text-right">₹${billTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td class="text-right" style="color:#d97706;">₹${disc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td class="text-right" style="color:#059669; font-weight:600;">₹${paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td class="text-right" style="color:${bal > 0 ? '#dc2626' : '#059669'}; font-weight:600;">₹${bal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td>${st}</td>
                    </tr>`;
            });

            content += `
                    </tbody>
                    <tfoot>
                        <tr class="summary-row bold">
                            <td colspan="5" class="text-right">TOTAL REPORT SUMMARY</td>
                            <td class="text-right total-bill">₹${grandTotals.bill.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td class="text-right total-disc">₹${grandTotals.disc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td class="text-right total-paid">₹${grandTotals.paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td class="text-right total-bal">₹${grandTotals.bal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>`;
        } else if (type === 'stock') {
            const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            content += `<div style="margin-bottom:15px;"><h2 style="margin:0;font-size:18px;color:#2A5C38;">Stock Inventory Report</h2><p style="margin:4px 0 0;font-size:11px;color:#666;">Generated On: <strong>${genDate}</strong></p></div>`;
            content += '<table><thead><tr><th style="width:30px;">S.No</th><th>Product Name</th><th style="width:100px;">Category</th><th style="width:80px;text-align:right;">Stock</th><th style="width:80px;text-align:right;">Unit</th><th style="width:80px;">Status</th></tr></thead><tbody>';
            state.products.forEach((p, i) => {
                const statusColor = p.status === 'Out of Stock' ? '#dc2626' : p.status === 'Low Stock' ? '#d97706' : '#059669';
                content += `<tr><td class="text-center">${i + 1}</td><td>${window.t(p.name)}</td><td>${p.category || '—'}</td><td style="text-align:right;">${parseFloat(p.stock) || 0}</td><td style="text-align:right;">${p.stock_unit || 'Bags'}</td><td style="color:${statusColor};font-weight:600;">${p.status}</td></tr>`;
            });
            content += '</tbody></table>';
        } else if (type === 'ledger') {
            const genDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            const pendingCustomers = state.customers.filter(c => c.credit > 0);
            content += `<div style="margin-bottom:15px;"><h2 style="margin:0;font-size:18px;color:#2A5C38;">Ledger Books — Pending Dues</h2><p style="margin:4px 0 0;font-size:11px;color:#666;">Generated On: <strong>${genDate}</strong> &nbsp;|&nbsp; Total Pending: <strong style="color:#dc2626;">${pendingCustomers.length} customers</strong></p></div>`;
            content += '<table><thead><tr><th style="width:30px;">S.No</th><th>Customer Name</th><th style="width:120px;">Phone Number</th><th style="width:120px;text-align:right;">Amount Due (₹)</th></tr></thead><tbody>';
            let totalDue = 0;
            pendingCustomers.forEach((c, i) => {
                totalDue += parseFloat(c.credit) || 0;
                content += `<tr><td class="text-center">${i + 1}</td><td>${window.t(c.name)}</td><td>${c.phone || '—'}</td><td style="text-align:right;color:#dc2626;font-weight:600;">₹${parseFloat(c.credit).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>`;
            });
            content += `</tbody><tfoot><tr class="summary-row bold"><td colspan="3" style="text-align:right;">TOTAL OUTSTANDING</td><td style="text-align:right;" class="total-bal">₹${totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr></tfoot>`;
            content += '</table>';
        }

        content += '</body></html>';

        // Export securely via ExportEngine
        const reportTitle = type === 'daily' ? 'Daily_Sales_Report' : type === 'stock' ? 'Stock_Report' : 'Ledger_Report';
        window.ExportEngine.exportPDF(content, `${reportTitle}_${new Date().toISOString().split('T')[0]}.pdf`);

    } catch (err) {
        console.error("Report generate error:", err);
        window.showToast("Failed to generate report: " + err.message, "error");
    }
};

window.saveSettings = (event) => {
    event.preventDefault();

    const shopName = (document.getElementById('settingShopName')?.value || '').trim();
    const shopAddress = (document.getElementById('settingShopAddress')?.value || '').trim();
    const shopPhone = (document.getElementById('settingShopPhone')?.value || '').trim();
    const gstNumber = (document.getElementById('settingGst')?.value || '').trim();
    const language = document.getElementById('settingLanguage')?.value || 'en';
    const defaultGst = parseFloat(document.getElementById('settingDefaultGst')?.value) || 0;
    const printMode = document.getElementById('settingPrintMode')?.value || 'thermal';

    // Validation
    if (!shopName) {
        alert('⚠️ Shop Name is required.');
        document.getElementById('settingShopName')?.focus();
        return;
    }
    if (!shopAddress) {
        alert('⚠️ Shop Address is required.');
        document.getElementById('settingShopAddress')?.focus();
        return;
    }

    // Persist to state
    state.settings.shopName = shopName;
    state.settings.shopAddress = shopAddress;
    state.settings.shopPhone = shopPhone;
    state.settings.gstNumber = gstNumber;
    state.settings.language = language;
    state.settings.defaultGst = defaultGst;
    state.settings.printMode = printMode;

    // Update currently used global UI rate as well
    state.currentGstRate = defaultGst;

    // Persist to localStorage
    if (window.saveState) window.saveState();

    alert('✅ Settings Saved! All future bills will reflect the updated shop details.');
    const appContainer = document.querySelector('.app-container');
    if (appContainer) appContainer.remove(); // Force regeneration for Language switch

    render();
};

/**
 * updateSettingsPreview – live-updates the bill header preview card
 * while the user types in the Settings form (no full re-render needed).
 */
window.updateSettingsPreview = () => {
    const name = document.getElementById('settingShopName')?.value || 'My Agro Store';
    const address = document.getElementById('settingShopAddress')?.value || '—';
    const phone = document.getElementById('settingShopPhone')?.value || '—';
    const gst = document.getElementById('settingGst')?.value || 'N/A';

    const elName = document.getElementById('previewShopName');
    const elAddress = document.getElementById('previewShopAddress');
    const elPhone = document.getElementById('previewShopPhone');
    const elGst = document.getElementById('previewGst');

    if (elName) elName.textContent = name;
    if (elAddress) elAddress.textContent = address;
    if (elPhone) elPhone.textContent = 'Ph: ' + phone;
    if (elGst) elGst.textContent = 'GSTIN: ' + gst;
};

// Theme integration
window.toggleTheme = () => {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    if (window.saveState) window.saveState();
    render();
};

// UI Modifiers
window.updateBalanceUI = (val, total) => {
    state.customerPaidAmount = parseFloat(val);
    const paid = isNaN(state.customerPaidAmount) ? 0 : state.customerPaidAmount;
    const balance = total - paid;

    if (Math.round(balance) > 0) {
        state.paymentMethod = 'Credit';
    }

    const balText = document.getElementById('balanceAmountText');
    const statText = document.getElementById('balanceStatusText');
    if (balText && statText) {
        balText.style.color = balance > 0 ? 'var(--danger)' : 'var(--success)';
        balText.innerText = '₹' + Math.max(0, balance).toFixed(2);
        statText.innerHTML = Math.round(balance) > 0
            ? '<span class="badge badge-warning" style="font-size: 14px;">Credit</span>'
            : '<span class="badge badge-success" style="font-size: 14px;">Paid</span>';
    }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
    await window.initializeBackend();

    // Start periodic background sync and refresh
    setInterval(() => {
        if (state.user) {
            window.SyncEngine.process();
            if (state.isBackendConnected) {
                window.refreshAllData();
            }
        }
    }, 30000); // 30 seconds

    render();
});

window.initializeBackend = async () => {
    try {
        console.log("Connecting to backend...");

        // Reset stuck sync items to pending on startup, clear items over max retries
        if (state.syncQueue) {
            state.syncQueue = state.syncQueue.filter(item => (item.retryCount || 0) <= 5);
            state.syncQueue.forEach(item => {
                if (item.status === 'processing' || item.status === 'failed') {
                    item.status = 'pending';
                    item.retryCount = (item.retryCount || 0) + 1;
                }
            });
        }

        const healthRes = await fetch(`${API_BASE_URL}/health`).catch(() => null);
        if (healthRes && healthRes.ok) {
            const healthData = await healthRes.json();
            state.isBackendConnected = (healthData.database === 'connected');
        } else {
            state.isBackendConnected = false;
        }

        if (state.isBackendConnected) {
            // Verify token is valid before loading data
            const token = localStorage.getItem('kisan_jwt_token');
            if (!token && state.user) {
                // User appears logged-in from localStorage but has no JWT token
                // (e.g., app was updated to use JWT after they last logged in)
                console.warn('[Auth] Logged-in user has no JWT token. Fetching data without auth.');
            }

            // Initial Sync
            await window.SyncEngine.process();

            // Initial Fetch — handle auth failures gracefully per resource
            const [prodRes, custRes, salesRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/products`).catch(() => null),
                fetch(`${API_BASE_URL}/api/customers`).catch(() => null),
                fetch(`${API_BASE_URL}/api/sales`).catch(() => null)
            ]);

            let authFailure = false;
            if (prodRes && prodRes.ok) {
                state.products = await prodRes.json();
            } else if (prodRes && (prodRes.status === 401 || prodRes.status === 403)) {
                authFailure = true;
            }
            if (custRes && custRes.ok) state.customers = await custRes.json();
            if (salesRes && salesRes.ok) state.sales = await salesRes.json();

            if (authFailure) {
                // Token is missing/invalid — clear it and force re-login
                console.warn('[Auth] API returned 401. Clearing token and redirecting to login.');
                localStorage.removeItem('kisan_jwt_token');
                state.user = null;
                state.isBackendConnected = false;
                return; // render() called after this in DOMContentLoaded
            }

            await window.fetchStockSellingDetails();
            window.saveState();
        } else {
            console.warn("Backend disconnected. Running in OFFLINE mode.");
            // Still build analytics from cached local state
            await window.fetchStockSellingDetails();
        }
    } catch (err) {
        console.error("Initialization error:", err);
        state.isBackendConnected = false;
    }
};

window.fetchStockSellingDetails = async () => {
    const buildOfflineFallback = () => {
        state.stockSellingDetails = (state.products || []).map(p => ({
            product_id: p.id,
            product_name: p.name,
            category: p.category,
            remaining_stock: p.stock,
            sold_quantity: 0,
            total_stock: p.stock,
            product_image: p.image,
            stock_unit: p.stock_unit || 'Bag',
            unit_type: p.unit_type || 'KG',
            unit_size: p.unit_size || p.bag_weight || 50,
            bag_weight: p.bag_weight || 50,
            purchase_price_per_bag: p.purchase_price_per_bag || 0,
            selling_price_per_bag: p.selling_price_per_bag || p.price || 0,
            status: p.stock > 10 ? 'In Stock' : (p.stock > 0 ? 'Low Stock' : 'Out of Stock')
        }));
        window.recalculateStockTotals();
    };

    try {
        if (state.isBackendConnected) {
            const res = await fetch(`${API_BASE_URL}/api/stock-selling-analytics`);
            if (res.status === 401 || res.status === 403) {
                // Token missing/expired — fall back to local data
                console.warn('[Analytics] Auth error fetching analytics, using local state.');
                buildOfflineFallback();
                return;
            }
            if (!res.ok) throw new Error(`Analytics API error: ${res.status}`);
            const apiData = await res.json();
            state.stockSellingDetails = apiData.items || [];
            // Also update the totals from backend if provided
            if (apiData.totals) state.stockAnalyticsTotals = apiData.totals;
            window.recalculateStockTotals();
        } else {
            buildOfflineFallback();
        }
    } catch (err) {
        console.warn('[Analytics] Failed to fetch details, using local fallback:', err.message);
        buildOfflineFallback();
    }
};

window.refreshAllData = async () => {
    if (!state.isBackendConnected) return;
    try {
        const [prodRes, saleRes, custRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/products`),
            fetch(`${API_BASE_URL}/api/sales`),
            fetch(`${API_BASE_URL}/api/customers`)
        ]);

        if (prodRes.ok) state.products = await prodRes.json();
        if (saleRes.ok) state.sales = await saleRes.json();
        if (custRes.ok) state.customers = await custRes.json();

        await window.fetchStockSellingDetails();
        window.saveState();

        // Prevent focus loss and page flicker if user is actively interacting with inputs
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
            render();
            // Reapply filters if on analytics page
            if (state.currentRoute === 'stock-selling-details') {
                window.filterStockAnalytics(state.analyticsSearch || '');
            }
        } else if (state.currentRoute === 'stock-selling-details') {
            // Soft-update numbers without losing focus
            window.updateStockAnalytics();
        }
    } catch (err) {
        console.warn('Background refresh failed:', err);
    }
};




// ─────────────────────────────────────────────────────────────
// 🚀 FAST BILLING & BARCODE SCANNER LOGIC
// ─────────────────────────────────────────────────────────────

let barcodeBuffer = '';
let barcodeTimer = null;

document.addEventListener('keydown', (e) => {
    const target = e.target;
    const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    if (isInput && target.id !== 'productSearch') return;

    if (e.key === 'Enter') {
        if (barcodeBuffer.length > 3) {
            handleBarcodeScan(barcodeBuffer);
            barcodeBuffer = '';
        }
    } else if (e.key.length === 1) {
        barcodeBuffer += e.key;
        clearTimeout(barcodeTimer);
        barcodeTimer = setTimeout(() => { barcodeBuffer = ''; }, 100);
    }
});

function handleBarcodeScan(code) {
    const product = state.products.find(p => p.barcode === code);
    if (product) {
        window.addToCart(product.id);
        window.showToast('Scanned: ' + product.name, 'success');
        const searchInput = document.getElementById('productSearch');
        if (searchInput) searchInput.value = '';
    } else {
        window.filterProducts(code);
    }
}

// Replaced by higher-level filterProducts earlier in file

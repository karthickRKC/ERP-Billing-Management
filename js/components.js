const Components = {
    Login: () => `
        <div class="login-wrapper">
            <div class="login-card fade-in">
                <div class="login-logo">
                    ${Icons.get('ph-plant')}
                </div>
                <h1 class="login-title">Sri Srinivasa Agency</h1>
                <p class="login-subtitle">Secure Merchant Portal</p>
                
                <form id="loginForm" onsubmit="handleLogin(event)">
                    <div class="form-group">
                        <label for="username">Username</label>
                        <div style="position:relative;">
                            <span style="position:absolute; left: 12px; top: 12px; color: var(--text-muted);">${Icons.get('ph-user')}</span>
                            <input type="text" id="username" class="form-control" style="padding-left: 38px;" placeholder="Enter username" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="password">Password</label>
                        <div class="password-input-wrapper">
                            <span style="position:absolute; left: 12px; top: 12px; color: var(--text-muted); pointer-events:none;">${Icons.get('ph-lock')}</span>
                            <input type="password" id="password" class="form-control" style="padding-left: 38px;" placeholder="Enter password" required>
                            <button type="button" class="password-toggle" id="passwordToggle" onclick="togglePasswordVisibility('password', 'passwordToggleIcon')">
                                <span id="passwordToggleIcon">${Icons.get('ph-eye')}</span>
                            </button>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px; height: 42px;">
                        ${Icons.get('ph-sign-in')} Login to Dashboard
                    </button>
                </form>
                
                <div style="margin-top: 24px; text-align: center; font-size: 14px; color: var(--text-muted);">
                    New to POS? <a href="#" onclick="toggleAuthMode('register')" style="color: var(--primary); font-weight: 600; text-decoration: none;">Create Account</a>
                </div>
            </div>
        </div>
    `,

    Register: () => `
        <div class="login-wrapper">
            <div class="login-card fade-in">
                <div class="login-logo" style="background: var(--primary-light); color: var(--primary);">
                    ${Icons.get('ph-user-plus')}
                </div>
                <h1 class="login-title">Join Sri Srinivasa Agency</h1>
                <p class="login-subtitle">Setup your merchant account</p>
                
                <form id="registerForm" onsubmit="handleRegister(event)">
                    <div class="form-group">
                        <label for="regUsername">Choose Username</label>
                        <input type="text" id="regUsername" class="form-control" placeholder="e.g. admin_palghar" required>
                    </div>
                    <div class="form-group">
                        <label for="regEmail">Email Address</label>
                        <input type="email" id="regEmail" class="form-control" placeholder="your@email.com" required>
                    </div>
                    <div class="form-group">
                        <label for="regPassword">Secure Password</label>
                        <div class="password-input-wrapper">
                            <input type="password" id="regPassword" class="form-control" placeholder="Min. 8 characters" required>
                            <button type="button" class="password-toggle" id="regPasswordToggle" onclick="togglePasswordVisibility('regPassword', 'regPasswordToggleIcon')">
                                <span id="regPasswordToggleIcon">${Icons.get('ph-eye')}</span>
                            </button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="regRole">Access Role</label>
                        <select id="regRole" class="form-control">
                            <option value="User">Standard User (Staff)</option>
                            <option value="Admin">Administrator (Owner)</option>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px; height: 42px; background: var(--success); border-color: var(--success);">
                        ${Icons.get('ph-user-circle-plus')} Complete Registration
                    </button>
                </form>
                
                <div style="margin-top: 24px; text-align: center; font-size: 14px; color: var(--text-muted);">
                    Already have an account? <a href="#" onclick="toggleAuthMode('login')" style="color: var(--primary); font-weight: 600; text-decoration: none;">Sign In</a>
                </div>
            </div>
        </div>
    `,

    Layout: () => `
        <div class="app-container fade-in">
            <!-- 🏔️ Elite Sidebar -->
            <aside class="sidebar" id="sidebar">
                <div class="sidebar-header">
                    <div style="background: linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%); color: white; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 10px; box-shadow: 0 4px 12px var(--primary-glow); flex-shrink: 0;">
                        ${Icons.get('ph-plant')}
                    </div>
                    <h2 style="font-weight: 800; letter-spacing: -0.5px; color: var(--text-main); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1;" title="${state.settings.shopName}">${state.settings.shopName}</h2>
                </div>
                <nav class="nav-links">
                    ${Components.NavItem('billing-retail', 'ph-receipt', t('Retail Billing'))}
                    ${Components.NavItem('billing-wholesale', 'ph-buildings', t('Wholesale Billing'))}
                    <div style="margin: 12px 0; height: 1px; background: var(--border-light);"></div>
                    ${Components.NavItem('dashboard', 'ph-squares-four', t('Insights'))}
                    ${Components.NavItem('inventory', 'ph-package', t('Inventory'))}
                    ${Components.NavItem('customers', 'ph-users', t('Customers'))}
                    ${Components.NavItem('reports', 'ph-chart-line-up', t('Finance Reports'))}
                    ${Components.NavItem('daily-calendar', 'ph-calendar-check', t('Daily Sales'))}
                    ${Components.NavItem('stock-selling-details', 'ph-trend-up', t('Analytics'))}
                    ${Components.NavItem('settings', 'ph-gear', t('System Settings'))}
                    <div style="margin-top: auto; padding-top: 20px; border-top: 1px solid var(--border-light);">
                        <a href="#" class="nav-link" onclick="handleLogout()" style="color: var(--danger); background: rgba(239, 68, 68, 0.05);">
                            ${Icons.get('ph-sign-out')} ${t('Logout')}
                        </a>
                    </div>
                </nav>
            </aside>

            <!-- Main Content -->
            <main class="main-content">
                <header class="top-header">
                    <div style="display:flex; align-items:center; gap: 16px;">
                        <h3 id="pageTitle" style="text-transform: capitalize; font-size: 20px;">${state.currentPath.replace(/-/g, ' ')}</h3>
                    </div>
                    <div style="display:flex; align-items:center; gap: 20px;">
                        <!-- Sync Engine Badge -->
                        <div id="syncStatus" style="display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; border-radius: 30px; border: 1px solid ${state.isBackendConnected ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}; background: ${state.isBackendConnected ? 'rgba(16,185,129,0.05)' : 'rgba(239,68,68,0.05)'}; color: ${state.isBackendConnected ? 'var(--success)' : 'var(--danger)'};">
                            <span class="sync-pulse" style="width: 8px; height: 8px; border-radius: 50%; background: ${state.isBackendConnected ? 'var(--success)' : 'var(--danger)'};"></span>
                            ${state.isBackendConnected ? (state.syncQueue.length > 0 ? `Syncing (${state.syncQueue.length})` : 'Cloud Synced') : 'Offline Mode'}
                        </div>

                        <div class="theme-toggle-wrapper" onclick="toggleTheme()" title="Toggle Theme" style="cursor:pointer; width: 44px; height: 44px; display:flex; align-items:center; justify-content:center; border-radius: 50%; background: var(--secondary); color: var(--primary);">
                            ${state.settings.theme === 'dark' ? Icons.get('ph-moon') : Icons.get('ph-sun')}
                        </div>

                        <div style="display:flex; align-items:center; gap:10px; padding: 4px 12px; background: var(--secondary); border-radius: 30px;">
                            <div style="width: 28px; height: 28px; background: var(--primary); color: white; display:flex; align-items:center; justify-content:center; border-radius: 50%; font-size: 14px; font-weight: 700;">
                                ${state.user ? state.user.username.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <span style="font-size: 13px; font-weight: 600; color: var(--text-main);">
                                ${state.user ? state.user.username : ''}
                            </span>
                        </div>
                    </div>
                </header>
                
                <div class="page-content" id="pageContent">
                    <!-- Page content will be injected here -->
                </div>
            </main>

            <nav class="bottom-nav">
    ${Components.BottomNavItem('billing-retail', 'ph-receipt', t('Retail'))}
    ${Components.BottomNavItem('billing-wholesale', 'ph-buildings', t('Wholesale'))}
    ${Components.BottomNavItem('dashboard', 'ph-squares-four', t('Home'))}
    ${Components.BottomNavItem('inventory', 'ph-package', t('Stock'))}
    ${Components.BottomNavItem('customers', 'ph-users', t('Clients'))}

    <!-- NEW -->
    <div class="bottom-nav-item" onclick="toggleMoreMenu()">
        ${Icons.get('ph-dots-three-outline')}
        <span>More</span>
    </div>
</nav>

<div id="moreMenu" class="more-menu" style="display: none; position: fixed; bottom: 80px; right: 20px; background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow-lg); border-radius: var(--radius-md); z-index: 1000; overflow: hidden; padding: 8px 0;">
    <div style="padding: 12px 24px; cursor: pointer; display: flex; gap: 8px; align-items: center; border-bottom: 1px solid var(--border);" onclick="navigate('reports'); closeMenu()">${Icons.get('ph-chart-line-up')} Reports</div>
    <div style="padding: 12px 24px; cursor: pointer; display: flex; gap: 8px; align-items: center; border-bottom: 1px solid var(--border);" onclick="navigate('settings'); closeMenu()">${Icons.get('ph-gear')} Settings</div>
    <div style="padding: 12px 24px; cursor: pointer; display: flex; gap: 8px; align-items: center; color: var(--danger);" onclick="handleLogout(); closeMenu()">${Icons.get('ph-sign-out')} Logout</div>
</div>

            <!-- Add Product Modal -->
            <div class="modal-overlay" id="addProductModal">
                <div class="modal-content" style="max-width: 640px;">
                    <div class="modal-header">
                        <h3 id="addProductModalTitle">Add New Product</h3>
                        <button class="modal-close" onclick="closeAddProductModal()">&times;</button>
                    </div>
                    <form id="addProductForm" onsubmit="submitAddProduct(event)">

                        <!-- Row 1: Name & Category -->
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom:16px;">
                            <div class="form-group">
                                <label>Product Name</label>
                                <input type="text" id="newProductName" class="form-control" placeholder="e.g. Urea 46%" required>
                            </div>
                            <div class="form-group">
                                <label>Category</label>
                                <select id="newProductCategory" class="form-control" onchange="window.handleCategoryChange(this.value)">
                                    <option>Fertilizer</option>
                                    <option>Pesticide</option>
                                    <option>Micronutrient</option>
                                    <option>Seeds</option>
                                    <option>Others</option>
                                </select>
                            </div>
                        </div>

                        <!-- Row 2: Barcode, HSN, GST -->
                        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-bottom: 6px;">
                            <div class="form-group">
                                <label>Barcode / SKU</label>
                                <div style="position:relative;">
                                    <input type="text" id="newProductBarcode" class="form-control" style="padding-left:36px;" placeholder="Scan or type barcode">
                                    <span style="position:absolute; left:10px; top:10px; color:var(--text-muted);">${Icons.get('ph-barcode')}</span>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>HSN Code</label>
                                <input type="text" id="newProductHsn" class="form-control" placeholder="e.g. 3102">
                            </div>
                            <div class="form-group">
                                <label>GST Rate (%)</label>
                                <input type="number" id="newProductGst" step="0.01" min="0" max="100" class="form-control" placeholder="e.g. 18" value="0">
                                <span style="font-size:10.5px; color:var(--text-muted); margin-top:4px; display:block; font-style:italic;">&#9432; Selling price includes GST</span>
                            </div>
                        </div>
                        <!-- GST Quick-Select Pills -->
                        <div style="display:flex; gap:6px; margin-bottom:20px; flex-wrap:wrap; align-items:center;">
                            <span style="font-size:11px; color:var(--text-muted); font-weight:700; letter-spacing:0.5px;">Quick GST:</span>
                            ${[0,5,12,18,28].map(g => `<button type="button"
                                onclick="document.getElementById('newProductGst').value='${g}'; Array.from(document.querySelectorAll('.gst-pill')).forEach(b=>{b.style.background='var(--secondary)';b.style.color='var(--text-main)';b.style.borderColor='var(--border)';}); this.style.background='var(--primary)'; this.style.color='white'; this.style.borderColor='var(--primary)';"
                                class="gst-pill"
                                style="padding:4px 14px; border:1px solid var(--border); border-radius:20px; background:var(--secondary); color:var(--text-main); font-size:11px; font-weight:700; cursor:pointer; transition:all 0.2s;">${g}%</button>`).join('')}
                        </div>

                        <!-- Row 3: Base Unit Prices (KG/Liter) — hidden for Micro/Seeds/Others -->
                        <div id="rowPriceBase" style="display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom:16px;">
                            <div class="form-group">
                                <label id="lblSellingBase">Selling Price Per KG (₹)</label>
                                <input type="number" id="newProductSellingKg" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('selling_kg')">
                            </div>
                            <div class="form-group">
                                <label id="lblPurchaseBase">Purchase Price Per KG (₹)</label>
                                <input type="number" id="newProductPurchaseKg" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('purchase_kg')">
                            </div>
                        </div>

                        <!-- Row 4: Bulk Unit Prices (Bag/Bottle/Packet/Piece) — always shown, labels change -->
                        <div id="rowPriceBulk" style="display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom:16px;">
                            <div class="form-group">
                                <label id="lblSellingBulk">Selling Price Per Bag (₹)</label>
                                <input type="number" id="newProductSellingBag" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('selling_bag')">
                            </div>
                            <div class="form-group">
                                <label id="lblPurchaseBulk">Purchase Price Per Bag (₹)</label>
                                <input type="number" id="newProductPurchaseBag" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('purchase_bag')">
                            </div>
                        </div>

                        <!-- Row 5: Wholesale Prices -->
                        <div id="rowPriceWholesale" style="display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom:16px;">
                            <div class="form-group">
                                <label id="lblWholesaleBulk">Wholesale Price Per Bag (₹)</label>
                                <input type="number" id="newProductWholesaleBag" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('wholesale_bag')">
                            </div>
                            <div id="wholesaleBaseCol" class="form-group">
                                <label id="lblWholesaleBase">Wholesale Price Per KG (₹)</label>
                                <input type="number" id="newProductWholesaleKg" step="0.01" class="form-control" placeholder="0.00" oninput="window.calcProductPricing('wholesale_kg')">
                            </div>
                        </div>

                        <!-- Row 6: Stock Management + Bag Size -->
                        <div style="display:grid; grid-template-columns: 1fr; gap: 16px; margin-bottom:16px;">
                            <div class="form-group" style="background: var(--secondary); padding: 16px; border-radius: 12px; border: 1px solid var(--border);">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                                    <label id="lblStock" style="font-weight:700; color:var(--primary); margin:0;">Stock (Bags)</label>
                                    <div class="stock-op-selector" style="display:flex; gap:4px; background:var(--surface); padding:4px; border-radius:8px; border:1px solid var(--border);">
                                        <button type="button" class="op-btn active" onclick="setStockOp('ADD', this)" style="padding:4px 12px; border-radius:6px; border:none; cursor:pointer; font-size:12px; font-weight:600;">Add</button>
                                        <button type="button" class="op-btn" onclick="setStockOp('REDUCE', this)" style="padding:4px 12px; border-radius:6px; border:none; cursor:pointer; font-size:12px; font-weight:600;">Reduce</button>
                                        <button type="button" class="op-btn" onclick="setStockOp('SET', this)" style="padding:4px 12px; border-radius:6px; border:none; cursor:pointer; font-size:12px; font-weight:600;">Set Exact</button>
                                    </div>
                                </div>
                                <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:16px;">
                                    <div>
                                        <label style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:var(--text-muted);">Current Stock</label>
                                        <input type="number" id="newProductStock" class="form-control" style="background:transparent; font-weight:700;" readonly value="0">
                                    </div>
                                    <div>
                                        <label id="lblAddStock" style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:var(--primary);">Add New Stock (Bag)</label>
                                        <input type="number" id="newProductAdjustStock" class="form-control" style="border-color:var(--primary); font-weight:700;" placeholder="0" oninput="window.previewStockChange()">
                                    </div>
                                    <div style="background:var(--surface); padding:8px; border-radius:8px; display:flex; flex-direction:column; justify-content:center; align-items:center; border:1px solid var(--border);">
                                        <label style="font-size:10px; text-transform:uppercase; color:var(--text-muted); margin-bottom:4px;">Final Preview</label>
                                        <div id="stockPreviewText" style="font-size:18px; font-weight:800; color:var(--success);">0</div>
                                    </div>
                                </div>
                                <input type="hidden" id="stockOperation" value="ADD">
                            </div>
                            <!-- Bag/Bottle Size — hidden for Micro/Seeds/Others -->
                            <div id="rowPriceSize" class="form-group">
                                <label id="lblSize">Bag Weight (KG)</label>
                                <input type="number" id="newProductWeight" step="0.1" class="form-control" value="50.0" oninput="window.calcProductPricing('weight')">
                            </div>
                        </div>

                        <!-- Hidden unit config -->
                        <input type="hidden" id="newProductUnitType" value="KG">
                        <input type="hidden" id="newProductSecondaryUnit" value="Bag">
                        <input type="hidden" id="newProductStockUnit" value="Bag">

                        <!-- Product Image -->
                        <div class="form-group" style="margin-bottom: 8px;">
                            <label>Product Image Upload</label>
                            <input type="file" id="newProductImage" accept="image/*" onchange="previewImage(event)" style="display:none;">
                            <div class="image-upload-preview" id="imagePreviewContainer" onclick="document.getElementById('newProductImage').click()">
                                <div class="image-upload-placeholder" id="imagePlaceholder">
                                    <div style="font-size: 24px;">${Icons.get('ph-upload-simple')}</div>
                                    <span>Click to upload image</span>
                                </div>
                                <img id="imagePreview" style="display:none;" />
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary" style="margin-top: 16px; width:100%; height:44px; font-weight:700;">Save Product Details</button>
                    </form>
                </div>
            </div>


            <!-- Add Customer Modal -->
            <div class="modal-overlay" id="addCustomerModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="customerModalTitle">New Farmer Registration</h3>
                        <button class="modal-close" onclick="closeAddCustomerModal()">&times;</button>
                    </div>
                    
                    <div id="registrationFields">
                        <form onsubmit="submitRegistration(event)">
                            <div class="form-group">
                                <label>Full Name</label>
                                <input type="text" id="newCustomerName" class="form-control" placeholder="Enter Full Name" required>
                            </div>
                            <div class="form-group">
                                <label>Phone Number (required)</label>
                                <input type="tel" id="newCustomerPhone" class="form-control" maxlength="10" placeholder="10 Digit Number" required>
                            </div>
                            <div class="form-group">
                                <label>Aadhaar Number (12 Digits)</label>
                                <input type="text" id="newCustomerAadhaar" class="form-control" maxlength="12" placeholder="12 Digit Aadhaar" required>
                            </div>
                            <div class="form-group">
                                <label>Village / Town</label>
                                <input type="text" id="newCustomerVillage" class="form-control" placeholder="Village Name">
                            </div>
                            <div class="form-group">
                                <label>Customer Type</label>
                                <select id="newCustomerType" class="form-control">
                                    <option value="Retail">Retail Customer</option>
                                    <option value="Wholesale">Wholesale Customer</option>
                                </select>
                            </div>
                            <div style="background: rgba(46,125,50,0.1); padding: 12px; border-radius: 8px; margin-bottom: 20px;">
                                <p style="font-size: 13px; color: var(--primary);">ℹ️ A verification OTP will be sent to the phone number.</p>
                            </div>
                            <button type="submit" class="btn btn-primary">Proceed to Verify</button>
                        </form>
                    </div>

                    <div id="otpFields" style="display:none;">
                        <div style="text-align:center; padding-bottom: 20px;">
                            <div style="font-size: 40px; margin-bottom: 10px;">🛡️</div>
                            <h4>Phone Verification</h4>
                            <p style="font-size: 13px; color: var(--text-muted);">Enter the 4-digit code sent to your phone</p>
                        </div>
                        <div class="form-group">
                            <input type="text" id="otpInput" class="form-control" style="text-align:center; font-size: 24px; letter-spacing: 10px;" maxlength="4" placeholder="----">
                        </div>
                        <p class="otp-timer" id="otpTimerDisplay">Resend OTP in 1:30</p>
                        <div style="display:flex; gap:12px; margin-top:20px;">
                            <button id="resendOtpBtn" class="btn" style="flex:1; border: 1px solid var(--border);" disabled onclick="startOtpTimer()">Resend</button>
                            <button class="btn btn-primary" style="flex:1;" onclick="verifyOtp()">Verify & Save</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- UPI QR Modal -->
            <div class="modal-overlay" id="qrModal">
                <div class="modal-content" style="max-width: 380px; text-align:center;">
                    <div class="modal-header">
                        <h3 id="qrTitle">UPI Payment</h3>
                        <button class="modal-close" onclick="document.getElementById('qrModal').classList.remove('active')">&times;</button>
                    </div>
                    <div class="qr-container">
                        <div class="qr-code">
                            <img id="qrImage" src="" alt="UPI QR Code" style="width:100%; height:100%;">
                        </div>
                        <h2 id="qrAmount" style="margin-bottom: 8px;">₹0.00</h2>
                        <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 24px;">Scan with GPay, PhonePe, Paytm or any UPI App</p>
                        
                        <div style="background: var(--secondary); padding: 16px; border-radius: 12px; display: flex; align-items:center; gap: 12px; text-align: left;">
                            <div style="font-size: 24px;">🚀</div>
                            <div style="font-size: 13px;">
                                <b>Auto-Detection</b><br>
                                Once payment is complete, the POS will automatically update.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,

    NavItem: (id, icon, label) => `
        <a class="nav-link ${state.currentPath === id ? 'active' : ''}" onclick="navigate('${id}')">
            ${Icons.get(icon)}
            <span>${label}</span>
        </a>
    `,

    BottomNavItem: (id, icon, label) => `
        <a class="bottom-nav-item ${state.currentPath === id ? 'active' : ''}" onclick="navigate('${id}')">
            ${Icons.get(icon)}
            <span>${label}</span>
        </a>
    `,

    Dashboard: () => {
        const today = new Date().toISOString().split('T')[0];
        let todaysSalesAmount = 0;
        let todaysCustomers = 0;
        state.sales.filter(s => s.date === today).forEach(s => {
            todaysSalesAmount += window.safeNum(s.total);
            todaysCustomers += 1;
        });
        const lowStockCount = state.products.filter(p => window.safeNum(p.stock) < 10 && window.safeNum(p.stock) > 0).length;
        const outOfStockCount = state.products.filter(p => window.safeNum(p.stock) === 0).length;

        // Receivables = sum of all outstanding balance amounts (Credit - Paid)
        const totalReceivables = state.customers.reduce((sum, c) => sum + window.safeNum(c.credit), 0);

        return `
        <div class="grid-4">
            <div class="stat-card green">
                <div class="stat-icon green">${Icons.get('ph-currency-inr')}</div>
                <div class="stat-info">
                    <p>Daily Revenue</p>
                    <h3>${window.fmtCurrency(todaysSalesAmount)}</h3>
                </div>
            </div>
            <div class="stat-card yellow">
                <div class="stat-icon yellow">${Icons.get('ph-package')}</div>
                <div class="stat-info">
                    <p>Stock Alerts</p>
                    <h3>${lowStockCount} Low / ${outOfStockCount} Out</h3>
                </div>
            </div>
            <div class="stat-card blue">
                <div class="stat-icon blue">${Icons.get('ph-users')}</div>
                <div class="stat-info">
                    <p>Daily Footfall</p>
                    <h3>${todaysCustomers} Farmers</h3>
                </div>
            </div>
            <div class="stat-card red">
                <div class="stat-icon purple">${Icons.get('ph-credit-card')}</div>
                <div class="stat-info">
                    <p>Receivables</p>
                    <h3>${window.fmtCurrency(totalReceivables)}</h3>
                </div>
            </div>
        </div>

        <!-- 🚀 Elite Profit Matrix -->
        <div class="glass-panel" style="margin-top: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                <h3 style="display:flex; align-items:center; gap:10px; font-size: 18px; font-weight: 800;">
                    ${Icons.get('ph-chart-pie-slice')} Performance Analytics
                </h3>
                <div style="display:flex; gap:12px; align-items:center;">
                     <input type="date" class="form-control" style="width:auto; padding:6px 14px; height:38px; font-size:13px; border-radius: 10px;" value="${state.dashboardDateFilter || ''}" onchange="state.dashboardDateFilter = this.value; render();">
                     ${state.dashboardDateFilter ? `<button class="btn btn-danger" style="padding:6px 14px; height:38px; border-radius:10px;" onclick="state.dashboardDateFilter = null; render();">Clear</button>` : ''}
                </div>
            </div>

            <div class="grid-3" style="margin: 0;">
                ${(() => {
                    const filteredSales = state.sales.filter(s => !state.dashboardDateFilter || s.date === state.dashboardDateFilter);
                    const retailSales = filteredSales.filter(s => (s.billing_type || s.billingType) === 'Retail' || !(s.billing_type || s.billingType)).reduce((sum, s) => sum + window.safeNum(s.total), 0);
                    const wholesaleSales = filteredSales.filter(s => (s.billing_type || s.billingType) === 'Wholesale').reduce((sum, s) => sum + window.safeNum(s.total), 0);
                    
                    const retailProfit = filteredSales.filter(s => (s.billing_type || s.billingType) === 'Retail' || !(s.billing_type || s.billingType)).reduce((sum, s) => sum + window.safeNum(s.total_profit || s.totalProfit), 0);
                    const wholesaleProfit = filteredSales.filter(s => (s.billing_type || s.billingType) === 'Wholesale').reduce((sum, s) => sum + window.safeNum(s.total_profit || s.totalProfit), 0);
                    const totalProfit = retailProfit + wholesaleProfit;

                    return `
                    <div class="stat-card" style="background: linear-gradient(135deg, rgba(16,185,129,0.05) 0%, transparent 100%); border: 1px solid rgba(16,185,129,0.15);">
                        <div class="stat-info">
                            <p style="color: var(--success); font-weight: 800;">Retail Channel</p>
                            <h3 style="font-size: 26px;">${window.fmtCurrency(retailProfit)}</h3>
                            <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Sales: ${window.fmtCurrency(retailSales)}</div>
                        </div>
                    </div>
                    <div class="stat-card" style="background: linear-gradient(135deg, rgba(99,102,241,0.05) 0%, transparent 100%); border: 1px solid rgba(99,102,241,0.15);">
                        <div class="stat-info">
                            <p style="color: var(--secondary); font-weight: 800;">Wholesale Channel</p>
                            <h3 style="font-size: 26px;">${window.fmtCurrency(wholesaleProfit)}</h3>
                            <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Sales: ${window.fmtCurrency(wholesaleSales)}</div>
                        </div>
                    </div>
                    <div class="stat-card" style="background: var(--surface-alt); border: 1px solid var(--border); box-shadow: var(--shadow-lg);">
                        <div class="stat-info">
                            <p style="color: var(--text-main); font-weight: 800;">Net Ecosystem Profit</p>
                            <h3 style="font-size: 30px; font-weight: 900; color: var(--primary);">${window.fmtCurrency(totalProfit)}</h3>
                            <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Combined Efficiency: ${Math.round((totalProfit / (retailSales + wholesaleSales || 1)) * 100)}%</div>
                        </div>
                    </div>
                    `;
                })()}
            </div>
        </div>

        <div style="display:grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-top: 24px;">
            <!-- Left: Sales Ledger -->
            <div class="card" style="margin:0;">
                <div class="card-header">
                    <div style="display:flex; align-items:center; gap:20px;">
                        <h3 style="display:flex; align-items:center; gap:8px;">
                            ${Icons.get('ph-list-bullets')} Master Sales Ledger
                        </h3>
                        <div style="display:flex; gap:8px;">
                            <input type="date" class="form-control" style="width:auto; padding:4px 12px; height:32px; font-size:13px;" value="${state.dashboardDateFilter || ''}" onchange="state.dashboardDateFilter = this.value; render();">
                            ${state.dashboardDateFilter ? `<button class="btn btn-danger" style="padding:4px 12px; height:32px; font-size:12px;" onclick="state.dashboardDateFilter = null; render();">Reset</button>` : ''}
                        </div>
                    </div>
                    <button class="btn btn-primary" onclick="navigate('billing')">${Icons.get('ph-plus')} New Bill</button>
                </div>
                <div class="table-responsive">
                    <table class="modern-table">
                        <thead>
                            <tr>
                                <th style="width:40px; text-align:center;">S.No</th>
                                <th>Invoice</th>
                                <th>Customer</th>
                                <th>Mode</th>
                                <th style="text-align:right;">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${state.sales.filter(s => !state.dashboardDateFilter || s.date === state.dashboardDateFilter).slice(0, 8).map((s, index) => {
                                const custName = window.getCustomerName(s);
                                return `
                                <tr>
                                    <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                    <td><code style="font-size:11px;">${window.safeStr(s.id, 'N/A')}</code></td>
                                    <td style="font-weight:600; font-size:13px;">${window.t(custName)}</td>
                                    <td><span style="font-size:11px; font-weight:700; color:${(s.billing_type || s.billingType) === 'Wholesale' ? 'var(--secondary)' : 'var(--primary)'}">${(s.billing_type || s.billingType) || 'Retail'}</span></td>
                                    <td style="text-align:right; font-weight:700;">${window.fmtCurrency(window.safeNum(s.total))}</td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Right: Best Sellers & Stock Alerts -->
            <div style="display:flex; flex-direction:column; gap:24px;">
                <!-- Best Sellers -->
                <div class="card" style="margin:0;">
                    <div class="card-header">
                        <h3 style="font-size:16px;">🔥 Best Selling</h3>
                    </div>
                    <div style="padding:16px;">
                        ${(() => {
                            // Calculate best sellers from analytics
                            const sorted = [...(state.stockSellingDetails || [])].sort((a,b) => (parseFloat(b.sold_quantity)||0) - (parseFloat(a.sold_quantity)||0)).slice(0, 5);
                            return sorted.map(item => `
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid var(--border);">
                                    <div style="font-size:13px;">
                                        <div style="font-weight:700; color:var(--text-main);">${window.t(item.product_name)}</div>
                                        <div style="font-size:11px; color:var(--text-muted);">${item.sold_quantity} Units Sold</div>
                                    </div>
                                    <div style="color:var(--success); font-weight:700;">+${Math.round((item.sold_quantity/(item.total_stock||1))*100)}%</div>
                                </div>
                            `).join('') || '<div style="text-align:center; color:var(--text-muted); font-size:13px;">No data yet</div>';
                        })()}
                    </div>
                </div>

                <!-- Low Stock Alerts -->
                <div class="card" style="margin:0; border-left: 4px solid var(--danger);">
                    <div class="card-header">
                        <h3 style="font-size:16px; color:var(--danger);">${Icons.get('ph-warning')} Stock Alerts</h3>
                    </div>
                    <div style="padding:16px; max-height:300px; overflow-y:auto;">
                        ${state.products.filter(p => window.safeNum(p.stock) < 10).map(p => `
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                                <div style="font-size:12px; font-weight:600;">${window.t(p.name)}</div>
                                <span class="badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}" style="font-size:10px;">${p.stock} Left</span>
                            </div>
                        `).join('') || '<div style="text-align:center; color:var(--success); font-size:13px;">All stock levels healthy!</div>'}
                    </div>
                </div>
            </div>
        </div>
    `
    },

    Billing: () => {
        const isWholesale = state.billingMode === 'wholesale';
        const modeLabel = isWholesale ? 'WHOLESALE BILLING' : 'RETAIL BILLING';
        const modeColor = isWholesale ? 'var(--secondary)' : 'var(--primary)';
        const modeTextColor = isWholesale ? 'var(--primary)' : 'white';
        const modeIcon = isWholesale ? Icons.get('ph-buildings') : Icons.get('ph-receipt');

        return `
        <div class="billing-layout">
            <!-- Left Side: Product Search & Cart -->
            <div class="billing-left-panel">
                <div class="card" style="display:flex; flex-direction:column; height: 100%; overflow: hidden; margin-bottom: 0;">
                    <div class="billing-mode-indicator" style="background: ${modeColor}; color: ${modeTextColor}; padding: 10px 16px; border-radius: 10px; font-weight: 800; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; box-shadow: var(--shadow-sm); flex-shrink: 0;">
                        <div style="display:flex; align-items:center; gap: 10px;">
                            ${modeIcon}
                            <span style="letter-spacing: 1px;">${modeLabel}</span>
                        </div>
                        <div style="font-size: 11px; background: rgba(0,0,0,0.1); padding: 4px 10px; border-radius: 20px;">
                            REAL-TIME SYNC ACTIVE
                        </div>
                    </div>

                    <div class="search-bar" style="flex-shrink:0; align-items: center; justify-content: space-between; gap: 16px;">
                        <div style="position:relative; flex:1;">
                            <input type="text" class="form-control" style="padding-left: 36px;" 
                                placeholder="Scan Barcode or Find product (try 'seeds', 'urea', 'pesticide'...)" 
                                id="productSearch" 
                                onkeyup="filterProducts(this.value)">
                            <span style="position:absolute; left: 12px; top: 10px; color: var(--text-muted);">${Icons.get('ph-barcode')}</span>
                        </div>
                        ${state.user && (state.user.role === 'Admin' || state.user.role === 'Owner') ? `<button class="btn btn-primary" onclick="openAddProductModal()" style="width: auto; padding: 0 20px; white-space: nowrap;">${Icons.get('ph-plus')} New Product</button>` : ''}
                    </div>
                    
                    <div id="productResults" class="billing-product-scroll">
                    ${state.products.map(p => {
                        const isOutOfStock = parseFloat(p.stock) <= 0;
                        const price = isWholesale ? (parseFloat(p.wholesale_price_per_bag) || parseFloat(p.selling_price_per_bag) || parseFloat(p.price)) : (parseFloat(p.selling_price_per_bag) || parseFloat(p.price));
                        return `
                            <div class="product-card" 
                                data-id="${p.id}"
                                onclick="${isOutOfStock ? '' : `addToCart(${p.id})`}"
                                style="${isOutOfStock ? 'opacity:0.5; cursor:not-allowed; pointer-events:none;' : 'cursor:pointer;'}">
                                <div class="product-card-image-wrap">
                                    <img src="${p.image || window.DEFAULT_PRODUCT_IMAGE}" alt="${p.name}" onerror="this.src='${window.DEFAULT_PRODUCT_IMAGE}'">
                                    ${isOutOfStock ? '<div style="position:absolute;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;"><span style="background:#ef4444;color:white;padding:1px 3px;border-radius:2px;font-size:7px;font-weight:700;">OUT</span></div>' : ''}
                                    ${state.user && (state.user.role === 'Admin' || state.user.role === 'Owner') ? `
                                        <div style="position:absolute; top:2px; right:2px; display:flex; flex-direction:column; gap:2px;">
                                            <button class="btn-primary" style="width:16px; height:16px; border-radius:2px; border:none; display:flex; align-items:center; justify-content:center; cursor:pointer; background:var(--primary); padding:0; opacity:0.8;" onclick="event.stopPropagation(); editProduct(${p.id})">
                                                <span style="font-size:8px;">${Icons.get('ph-pencil-simple')}</span>
                                            </button>
                                            <button class="btn-danger" style="width:16px; height:16px; border-radius:2px; border:none; display:flex; align-items:center; justify-content:center; cursor:pointer; padding:0; opacity:0.8;" onclick="event.stopPropagation(); deleteProduct(${p.id})">
                                                <span style="font-size:8px;">${Icons.get('ph-trash')}</span>
                                            </button>
                                        </div>` : ''}
                                </div>
                                <div class="product-info" style="height:55px; padding: 4px 6px; background:var(--surface); overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; gap:2px;">
                                    <div class="product-title" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px; font-weight: 700; color: var(--text-main); line-height:1.2;">${window.t(p.name)}</div>
                                    <div class="product-price" style="font-size: 11px; font-weight: 800; color:var(--primary); line-height:1;">${window.fmtCurrency(price)}</div>
                                    <div class="product-stock" style="color:var(--text-muted); font-size: 8px; font-weight: 700; display: flex; justify-content: space-between; align-items: center;">
                                        <span>Stock: ${isOutOfStock ? 'OUT' : parseFloat(p.stock).toFixed(0)}</span>
                                        <span style="font-size: 7px; opacity: 0.7;">${p.stock_unit?.substring(0,3) || 'Bag'}</span>
                                    </div>
                                </div>
                            </div>`;
                    }).join('')}
                    </div>

                    <div style="flex-shrink:0; margin-bottom: 12px; border-top: 1px solid var(--border); padding-top: 16px; display: flex; justify-content: space-between; align-items: center;">
                        <h3 style="font-size: 16px;">Active Bill Items</h3>
                        <span style="font-size: 12px; color: var(--text-muted); font-weight: 600;">${state.cart.length} Products Added</span>
                    </div>

                    <div class="table-responsive" style="flex: 1; min-height: 0; overflow-y: auto;">
                        <table>
                            <thead style="position: sticky; top: 0; background: var(--surface); z-index: 10;">
                                <tr>
                                    <th style="width:40px; text-align:center;">S.No</th>
                                    <th>Product</th>
                                    <th>Price</th>
                                    <th style="text-align: center;">Qty</th>
                                    <th style="text-align: center;">Discount</th>
                                    <th>Total</th>
                                    <th style="width: 40px; text-align: center;"></th>
                                </tr>
                            </thead>
                            <tbody id="cartItems">
                                ${state.cart.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding: 24px; color: var(--text-muted);">Cart is empty. Tap products to add.</td></tr>' : ''}
                                ${state.cart.map((item, index) => {
                                    const isWholesale = state.billingMode === 'wholesale';
                                    const qty = parseFloat(item.qty) || 0;
                                    
                                    // Price resolution
                                    const price = (item.unit === 'Kg' || item.unit === 'kg') 
                                        ? (isWholesale ? (parseFloat(item.wholesale_price_per_kg) || parseFloat(item.selling_price_per_kg) || 0) : (parseFloat(item.selling_price_per_kg) || 0))
                                        : (isWholesale ? (parseFloat(item.wholesale_price_per_bag) || parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0) : (parseFloat(item.selling_price_per_bag) || parseFloat(item.price) || 0));

                                    const purchasePrice = (item.unit === 'Kg' || item.unit === 'kg')
                                        ? (parseFloat(item.purchase_price_per_kg)||0)
                                        : (parseFloat(item.purchase_price_per_bag)||0);

                                    // Discount resolution
                                    const discVal = parseFloat(item.itemDiscount) || 0;
                                    const discType = item.itemDiscountType || 'flat';
                                    const discAmount = discType === 'percent' ? (price * (discVal / 100)) : discVal;
                                    const effectivePrice = Math.max(0, price - discAmount);
                                    const rowProfit = purchasePrice > 0 ? ((effectivePrice - purchasePrice) * qty) : 0;

                                    // Unit Switcher HTML
                                    const unitSwitcher = `
                                        <div style="display:inline-flex; background:var(--secondary); padding:2px; border-radius:4px; margin-right:6px;">
                                            <button style="font-size:9px; border:none; background:${item.unit === 'Bag' ? 'var(--primary)' : 'transparent'}; color:${item.unit === 'Bag' ? 'white' : 'var(--text-muted)'}; padding:2px 6px; border-radius:4px; cursor:pointer;" onclick="updateCartUnit(${index}, 'Bag')">Bag</button>
                                            <button style="font-size:9px; border:none; background:${item.unit === 'Kg' ? 'var(--primary)' : 'transparent'}; color:${item.unit === 'Kg' ? 'white' : 'var(--text-muted)'}; padding:2px 6px; border-radius:4px; cursor:pointer;" onclick="updateCartUnit(${index}, 'Kg')">KG</button>
                                        </div>
                                    `;

                                    return `
                                    <tr class="cart-item-row" data-name="${item.name.toLowerCase()}" style="vertical-align: middle;">
                                        <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                        <td>
                                            <div style="font-weight:600;">${window.t(item.name)}</div>
                                            <div style="display:flex;align-items:center;gap:4px;margin-top:2px;">
                                                ${unitSwitcher}
                                                ${rowProfit > 0 ? `<span style="font-size:10px;color:#10b981;">+${window.fmtCurrency(rowProfit)}</span>` : ''}
                                            </div>
                                        </td>
                                        <td style="white-space:nowrap; vertical-align: middle;">
                                            <div style="font-weight:600;">${window.fmtCurrency(price)}</div>
                                            ${discAmount > 0 ? `<div style="font-size:10px;color:var(--danger); font-weight: 600;">-${window.fmtCurrency(discAmount)}</div>` : ''}
                                        </td>
                                        <td style="vertical-align: middle; text-align: center;">
                                            <input type="number" step="0.01" min="0.01" value="${qty}" class="form-control" style="width:70px;padding:6px; font-weight:700; text-align: center; border-radius: 6px; border: 1px solid var(--border); display: inline-block;" onchange="updateCartQty(${index},this.value)">
                                        </td>
                                        <td style="vertical-align: middle; text-align: center;">
                                            <div style="display:inline-flex; align-items:center; background:var(--secondary); border-radius:6px; overflow:hidden; border:1px solid var(--border); transition: border-color 0.2s;">
                                                <input type="number" min="0" placeholder="0" value="${discVal||''}" class="form-control" style="width:50px;padding:6px 4px 6px 8px;font-size:12px; font-weight:600; height:30px;border:none;background:transparent;" onchange="updateCartItemDiscount(${index},this.value)">
                                                <select style="font-size:11px; height:30px; border:none; background:rgba(0,0,0,0.05); cursor:pointer; font-weight:700; color:var(--text-main); padding: 0 4px; outline: none;" onchange="updateCartItemDiscountType(${index},this.value)">
                                                    <option value="flat" ${discType==='flat'?'selected':''}>₹</option>
                                                    <option value="percent" ${discType==='percent'?'selected':''}>%</option>
                                                </select>
                                            </div>
                                        </td>
                                        <td style="font-weight:800; color: var(--primary); vertical-align: middle;">${window.fmtCurrency(effectivePrice * qty)}</td>
                                        <td style="vertical-align: middle; text-align: center;">
                                            <button class="btn btn-danger" style="padding:6px; font-size:14px; border-radius: 6px; display: inline-flex; justify-content: center; align-items: center; background: rgba(239, 68, 68, 0.1); color: #ef4444;" onclick="removeFromCart(${index})" title="Remove Item">
                                                ${Icons.get('ph-trash')}
                                            </button>
                                        </td>
                                    </tr>`;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Right Side: Smart Invoice Summary -->
            <div id="invoiceSummaryPanel" style="height: 100%; min-height: 0;">
                <div class="card" style="height: 100%; overflow-y: auto; display: flex; flex-direction: column; border-top: 4px solid ${state.billingMode === 'wholesale' ? 'var(--primary)' : 'var(--success)'}; margin-bottom: 0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 12px;">
                        <h3 style="display:flex; align-items:center; gap:8px;">
                            ${state.billingMode === 'wholesale' ? Icons.get('ph-buildings') : Icons.get('ph-user')}
                            ${state.billingMode === 'wholesale' ? 'Dealer Details' : 'Farmer Details'}
                        </h3>
                        <div style="position:relative; width: 180px;">
                            <input type="text" id="returningFarmerSearch" class="form-control" placeholder="Search ${state.billingMode === 'wholesale' ? 'dealer' : 'farmer'}..." onkeyup="handleFarmerAutoSearch(this.value)" style="padding-left: 32px; font-size: 12px; height: 32px;">
                            <span style="position:absolute; left: 10px; top: 8px; color: var(--text-muted);">${Icons.get('ph-users')}</span>
                            <div id="farmerSearchSuggestions" class="suggestions-container" style="top: 34px; font-size: 13px;"></div>
                        </div>
                    </div>
                    
                    <div class="form-grid" style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 4px;">
                        <div class="form-group">
                            <label>Mobile Number</label>
                            <input type="tel" id="billingPhone" class="form-control" placeholder="10 digits" maxlength="10" 
                                oninput="updateTempFarmerDetail(this.id, this.value)" 
                                onchange="lookupBillingCustomer(this.value)" 
                                value="${state.tempBillingCustomer?.phone || ''}">
                        </div>
                        <div class="form-group">
                            <label>${state.billingMode === 'wholesale' ? 'Dealer Name' : 'Farmer Name'}</label>
                            <input type="text" id="billingName" class="form-control" placeholder="Full Name" 
                                oninput="updateTempFarmerDetail(this.id, this.value)" 
                                value="${state.tempBillingCustomer?.name || ''}">
                        </div>
                        <div class="form-group">
                            <label>Village/Town</label>
                            <input type="text" id="billingVillage" class="form-control" placeholder="Village" 
                                oninput="updateTempFarmerDetail(this.id, this.value)" 
                                value="${state.tempBillingCustomer?.village || ''}">
                        </div>
                        <div class="form-group">
                            <label>Aadhaar Number</label>
                            <input type="text" id="billingAadhaar" class="form-control" placeholder="12 digits" maxlength="12" 
                                oninput="updateTempFarmerDetail(this.id, this.value)" 
                                value="${state.tempBillingCustomer?.aadhaar || ''}">
                        </div>
                    </div>

                    ${state.tempBillingCustomer && state.tempBillingCustomer.phone ? `
                    <div style="margin-top: 12px; padding: 10px; background: rgba(59,130,246,0.05); border-radius: 6px; border: 1px solid rgba(59,130,246,0.1); display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 12px; color: var(--text-muted);">Current Credit Balance:</span>
                        <span style="font-weight: 700; color: ${state.tempBillingCustomer.credit > 0 ? 'var(--danger)' : 'var(--success)'};">₹${(parseFloat(state.tempBillingCustomer.credit) || 0).toFixed(2)}</span>
                    </div>
                    ` : ''}

                    <button class="btn btn-primary" style="width:100%; margin-top: 12px; height: 36px; background: var(--success);" onclick="saveBillingCustomer()">
                        ${Icons.get('ph-floppy-disk')} Save ${state.billingMode === 'wholesale' ? 'Dealer' : 'Farmer'} Profile
                    </button>

                    <div id="billingOtpSection" style="margin-top: 16px; padding: 16px; background: var(--secondary); border-radius: 8px; border: 1px dashed var(--border);">
                        ${!state.billingOtpActive ? `
                            <button class="btn btn-primary" style="width:100%;" onclick="sendBillingOtp()">
                                ${Icons.get('ph-paper-plane-tilt')} Send Verification OTP
                            </button>
                        ` : `
                            <div style="text-align:center;">
                                <p style="font-size: 13px; margin-bottom: 8px;">Enter 4-digit OTP sent to phone</p>
                                <input type="text" id="billingOtpInput" class="form-control" style="text-align:center; font-size: 20px; letter-spacing: 8px;" maxlength="4" placeholder="0000" autofocus>
                                <div id="timerDisplay" style="font-size: 12px; color: var(--text-muted); margin: 8px 0;">
                                    Resend available in <span id="otpCountdownText">${Math.floor(state.billingOtpTimer / 60)}:${(state.billingOtpTimer % 60).toString().padStart(2, '0')}</span>
                                </div>
                                <div style="display:flex; gap: 8px; margin-top: 8px;">
                                    <button class="btn" style="flex:1; font-size: 12px;" id="resendBillingOtpBtn" ${state.billingOtpTimer > 0 ? 'disabled' : ''} onclick="sendBillingOtp()">Resend</button>
                                    <button class="btn btn-primary" style="flex:1; font-size: 12px;" onclick="verifyBillingOtp()">Verify OTP</button>
                                </div>
                            </div>
                        `}
                    </div>

                    <div class="invoice-summary" style="margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px; flex: 1; display: flex; flex-direction: column;">
                        ${(() => {
                            const isWholesale = state.billingMode === 'wholesale';
                            let subtotal = state.cart.reduce((sum, i) => {
                                let qty = parseFloat(i.qty) || 1;
                                let price = 0;
                                if (i.unit === 'Kg' || i.unit === 'kg') {
                                    price = isWholesale
                                        ? (parseFloat(i.wholesale_price_per_kg) || parseFloat(i.selling_price_per_kg) || 0)
                                        : (parseFloat(i.selling_price_per_kg) || 0);
                                } else {
                                    price = isWholesale
                                        ? (parseFloat(i.wholesale_price_per_bag) || parseFloat(i.selling_price_per_bag) || parseFloat(i.price) || 0)
                                        : (parseFloat(i.selling_price_per_bag) || parseFloat(i.price) || 0);
                                }
                                
                                // Recalculate item-level discount amount for subtotal
                                const iDiscVal = parseFloat(i.itemDiscount) || 0;
                                const iDiscType = i.itemDiscountType || 'flat';
                                const iDiscAmount = iDiscType === 'percent' ? (price * (iDiscVal / 100)) : iDiscVal;
                                
                                price = Math.max(0, price - iDiscAmount);
                                return sum + (price * qty);
                            }, 0);

                            // Invoice-level discount calculation
                            const invDiscVal = parseFloat(state.invoiceDiscount) || 0;
                            const invDiscType = state.invoiceDiscountType || 'flat';
                            const invDiscAmount = invDiscType === 'percent' ? (subtotal * (invDiscVal / 100)) : invDiscVal;
                            
                            const discountedSubtotal = Math.max(0, subtotal - invDiscAmount);

                            const gstRate = state.currentGstRate || 0;
                            // GST-INCLUSIVE: selling price already contains GST.
                            // Back-calculate taxable base and GST portion.
                            const baseAmount   = gstRate > 0 ? (discountedSubtotal / (1 + gstRate / 100)) : discountedSubtotal;
                            const gst          = discountedSubtotal - baseAmount;   // GST embedded in price
                            const total        = Math.round(discountedSubtotal);    // Total = inclusive price, no addition

                            // Profit preview recalculation
                            const totalProfit = state.cart.reduce((sum, i) => {
                                const qty = parseFloat(i.qty) || 1;
                                let selPrice = 0, purPrice = 0;
                                if (i.unit === 'Kg' || i.unit === 'kg') {
                                    selPrice = isWholesale ? (parseFloat(i.wholesale_price_per_kg)||parseFloat(i.selling_price_per_kg)||0) : (parseFloat(i.selling_price_per_kg)||0);
                                    purPrice = parseFloat(i.purchase_price_per_kg) || 0;
                                } else {
                                    selPrice = isWholesale ? (parseFloat(i.wholesale_price_per_bag)||parseFloat(i.selling_price_per_bag)||parseFloat(i.price)||0) : (parseFloat(i.selling_price_per_bag)||parseFloat(i.price)||0);
                                    purPrice = parseFloat(i.purchase_price_per_bag) || 0;
                                }
                                
                                // Item discount amount
                                const iDiscVal = parseFloat(i.itemDiscount) || 0;
                                const iDiscType = i.itemDiscountType || 'flat';
                                const iDiscAmount = iDiscType === 'percent' ? (selPrice * (iDiscVal / 100)) : iDiscVal;
                                
                                selPrice = Math.max(0, selPrice - iDiscAmount);
                                return sum + ((selPrice - purPrice) * qty);
                            }, 0);

                            // Final profit also considers invoice-level discount
                            const finalProfit = totalProfit - invDiscAmount;

                            return `
                                <div class="summary-row">
                                    <span>Taxable Amount</span>
                                    <span>${window.fmtCurrency(baseAmount)}</span>
                                </div>
                                ${invDiscAmount > 0 ? `
                                <div class="summary-row" style="color:var(--danger);">
                                    <span>Invoice Discount</span>
                                    <span>- ${window.fmtCurrency(invDiscAmount)}</span>
                                </div>` : ''}
                                <div class="summary-row">
                                    <div style="display:flex; align-items:center; gap:8px;">
                                        <span>GST %</span>
                                        <input type="number" min="0" max="100" class="form-control" style="width:60px;padding:4px;height:28px;" value="${gstRate}" onchange="updateGstRate(this.value)">
                                    </div>
                                    <span>${window.fmtCurrency(gst)}</span>
                                </div>
                                ${gst > 0 ? `
                                <div class="summary-row" style="font-size:11px; color:var(--text-muted); margin-top:-8px; margin-bottom:4px;">
                                    <span>CGST ${(gstRate/2).toFixed(1)}%: ${window.fmtCurrency(gst/2)} &nbsp;|&nbsp; SGST ${(gstRate/2).toFixed(1)}%: ${window.fmtCurrency(gst/2)}</span>
                                </div>
                                <div class="summary-row" style="font-size:10px; color:var(--text-muted); margin-top:-6px; margin-bottom:2px;">
                                    <span style="font-style:italic;">&#9432; Prices are GST-inclusive</span>
                                </div>` : ''}
                                <div class="summary-row total" style="background:${state.billingMode === 'wholesale' ? 'var(--primary)' : 'var(--success)'}; color:white; padding:8px 12px; border-radius:6px; margin-top:10px;">
                                    <span>Final Total</span>
                                    <span>${window.fmtCurrency(total)}</span>
                                </div>
                                ${finalProfit > 0 ? `
                                <div class="summary-row" style="color:#10b981; font-size:13px;">
                                    <span>Est. Profit</span>
                                    <span style="font-weight:700;">+${window.fmtCurrency(finalProfit)}</span>
                                </div>` : ''}

                                <div style="margin-top:12px;">
                                    <div style="display:flex; justify-content:space-between; align-items:center;">
                                        <label style="font-size:12px;font-weight:600;color:var(--text-muted);">Invoice Discount</label>
                                        <div style="display:flex; gap:2px; background:var(--secondary); padding:2px; border-radius:4px;">
                                            <button style="font-size:10px; border:none; background:${invDiscType==='flat'?'var(--primary)':'transparent'}; color:${invDiscType==='flat'?'white':'var(--text-muted)'}; padding:2px 8px; border-radius:4px; cursor:pointer;" onclick="state.invoiceDiscountType='flat'; render();">₹</button>
                                            <button style="font-size:10px; border:none; background:${invDiscType==='percent'?'var(--primary)':'transparent'}; color:${invDiscType==='percent'?'white':'var(--text-muted)'}; padding:2px 8px; border-radius:4px; cursor:pointer;" onclick="state.invoiceDiscountType='percent'; render();">%</button>
                                        </div>
                                    </div>
                                    <input type="number" min="0" class="form-control" style="height:32px;margin-top:4px;" placeholder="0.00" value="${invDiscVal||''}" onchange="state.invoiceDiscount=parseFloat(this.value)||0; render();">
                                </div>

                                <div style="margin-top: 16px;">
                                    <label style="font-size: 13px; font-weight:600; color: var(--text-main);">Payment Mode</label>
                                    <div class="payment-grid" style="grid-template-columns: repeat(${isWholesale ? '3' : '2'}, 1fr); gap: 10px; margin-top: 8px;">
                                        <div class="payment-btn ${state.paymentMethod === 'Cash' ? 'active' : ''}" onclick="selectPayment('Cash', ${total})">
                                            <i style="font-size:20px;">${Icons.get('ph-money')}</i>
                                            <span style="font-size:12px;">Cash</span>
                                        </div>
                                        <div class="payment-btn ${state.paymentMethod === 'UPI' ? 'active' : ''}" onclick="selectPayment('UPI', ${total})">
                                            <i style="font-size:20px;">${Icons.get('ph-qr-code')}</i>
                                            <span style="font-size:12px;">UPI</span>
                                        </div>
                                        ${isWholesale ? `<div class="payment-btn ${state.paymentMethod === 'Credit' ? 'active' : ''}" onclick="selectPayment('Credit', ${total})">
                                            <i style="font-size:20px;">${Icons.get('ph-credit-card')}</i>
                                            <span style="font-size:12px;">Credit</span>
                                        </div>` : ''}
                                    </div>
                                </div>

                                <div style="margin-top: 16px; padding: 12px; background: rgba(46,125,50,0.05); border-radius: 8px; border: 1px solid rgba(46,125,50,0.1);">
                                    <label style="font-size: 13px; font-weight:600; color: var(--text-main);">Amount Paid (₹)</label>
                                    <input type="number" class="form-control" id="customerPaidUI"
                                        style="font-size: 18px; font-weight:bold; height: 42px; margin-top: 8px; width: 100%; border-color: var(--primary);" 
                                        value="${state.customerPaidAmount !== undefined ? state.customerPaidAmount : total}" 
                                        oninput="updateBalanceUI(this.value, ${total})">
                                </div>

                                ${(() => {
                                    const paid = state.customerPaidAmount !== undefined ? (state.customerPaidAmount || 0) : total;
                                    const balance = total - paid;
                                    const statusLabel = Math.round(balance) > 0 ? `<span class="badge badge-warning" style="font-size:14px;">Credit</span>` : `<span class="badge badge-success" style="font-size:14px;">Paid</span>`;
                                    return `
                                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; font-size:16px; font-weight:700;">
                                        <span>Balance</span>
                                        <div style="display:flex; align-items:center; gap:8px;">
                                            <span id="balanceAmountText" style="color:${balance > 0 ? 'var(--danger)' : 'var(--success)'}; font-size:20px;">₹${Math.max(0,balance).toFixed(2)}</span>
                                            <span id="balanceStatusText">${statusLabel}</span>
                                        </div>
                                    </div>`;
                                })()}
                            <div style="flex: 1;"></div>
                            `;
                        })()}
                    </div>

                    <div style="display:flex; gap: 12px; margin-top: 20px; flex-shrink: 0;">
                        <button class="btn" style="flex:1; border:1px solid var(--border); height: 48px;" onclick="clearCart()">Clear</button>
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px; flex:2;">
                            <button class="btn btn-primary" onclick="printInvoice('print')" style="height: 48px; font-weight: 700; font-size: 15px;">
                                ${Icons.get('ph-printer')} Preview Invoice
                            </button>
                            <button class="btn btn-primary" onclick="printInvoice('save')" style="height: 48px; font-weight: 700; font-size: 15px; background:var(--success);">
                                ${Icons.get('ph-download')} Save PDF
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    },

    Inventory: () => `
        <div class="card">
            <div class="card-header">
                <h3>Product Inventory</h3>
                ${state.user && (state.user.role === 'Admin' || state.user.role === 'Owner') ? `<button class="btn btn-primary" onclick="openAddProductModal()">${Icons.get('ph-plus')} Add Product</button>` : ''}
            </div>
            <div class="search-bar">
                <input type="text" class="form-control" placeholder="Search inventory..." oninput="filterInventory(this.value)">
            </div>
            <div class="table-responsive">
                <table class="modern-table">
                    <thead>
                        <tr>
                            <th style="width:50px; text-align:center;">S.No</th>
                            <th>Product Name</th>
                            <th>Category</th>
                            <th>Stock (Bags/L)</th>
                            <th>Price</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${state.products.map((p, index) => {
        let badgeClass = 'badge-success';
        const stockNum = parseFloat(p.stock) || 0;
        if (stockNum === 0) badgeClass = 'badge-danger';
        else if (stockNum < 10) badgeClass = 'badge-warning';

        return `
                            <tr>
                                <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                <td>
                                    <div style="font-weight:600; color:var(--text-main);">${t(p.name)}</div>
                                    <div style="font-size:10px; color:var(--text-muted);">${p.category} | ${p.unit_size}kg Base</div>
                                </td>
                                <td>${t(p.category)}</td>
                                <td>
                                    <div style="font-weight:700;">${stockNum.toFixed(2)} ${p.stock_unit || 'Bag'}</div>
                                    <div style="font-size:10px; color:var(--text-muted);">${(stockNum * (p.unit_size || 50)).toFixed(1)} Total KG</div>
                                </td>
                                <td>${window.fmtCurrency(p.selling_price_per_bag || p.price)}</td>
                                <td><span class="badge ${badgeClass}">${p.status}</span></td>
                                <td>
                                    ${state.user && (state.user.role === 'Admin' || state.user.role === 'Owner') ? `
                                    <div style="display:flex; gap:6px;">
                                        <button class="btn btn-primary" style="padding: 6px; border-radius: 4px;" onclick="editProduct(${p.id})" title="Adjust Stock">${Icons.get('ph-pencil-simple')}</button>
                                        <button class="btn btn-danger" style="padding: 6px; border-radius: 4px; background:var(--warning); border-color:var(--warning);" onclick="logDamagedStock(${p.id})" title="Log Damaged">${Icons.get('ph-warning-octagon')}</button>
                                        <button class="btn btn-danger" style="padding: 6px; border-radius: 4px;" onclick="deleteProduct(${p.id})" title="Delete Product">${Icons.get('ph-trash')}</button>
                                    </div>
                                    ` : '<span style="color:var(--text-light);font-size:12px;">Admin Only</span>'}
                                </td>
                            </tr>
                            `;
    }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `,

    Customers: () => `
        <div class="card">
            <div class="card-header">
                <h3>Farmer & Customer Directory</h3>
                <button class="btn btn-primary" onclick="openAddCustomerModal()">${Icons.get('ph-plus')} Register New Farmer</button>
            </div>
            <div class="table-responsive" style="overflow-x: auto; width: 100%;">
                <table class="modern-table">
                    <thead>
                        <tr>
                            <th style="width:40px; text-align:center;">S.No</th>
                            <th>Farmer Details</th>
                            <th>Aadhaar Number</th>
                            <th>Village</th>
                            <th>Current Credit</th>
                            <th style="text-align:right;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${state.customers.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:40px; color:var(--text-muted);">No farmers registered yet.</td></tr>' : ''}
                        ${state.customers.map((c, index) => {
                            const creditAmt   = window.safeNum(c.credit);
                            const custName    = window.safeStr(c.name, 'Unknown Customer');
                            const custPhone   = window.safeStr(c.phone, '—');
                            const custVillage = window.safeStr(c.village, '—');
                            const aadhaarDisplay = c.aadhaar ? String(c.aadhaar).replace(/(\d{4})/g, '$1 ').trim() : 'Not Provided';
                            return `
                            <tr>
                                <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                <td>
                                    <div style="font-weight:600; color:var(--text-main);">${window.t(custName)}</div>
                                    <div style="font-size:12px; color:var(--text-muted);">${custPhone}</div>
                                </td>
                                <td><code style="font-size:12px; color:var(--text-muted);">${aadhaarDisplay}</code></td>
                                <td>${window.t(custVillage)}</td>
                                <td>
                                    <span style="color: ${creditAmt > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight: 700;">
                                        ${window.fmtCurrency(creditAmt)}
                                    </span>
                                </td>
                                <td style="text-align:right;">
                                    <div style="display:flex; gap:8px; justify-content:flex-end;">
                                        <button class="btn" style="padding: 6px 12px; font-size:12px; border:1px solid var(--border);" onclick="viewCustomerDetails(${c.id})">Ledger</button>
                                        ${creditAmt > 0 ? `<button class="btn" style="padding: 6px 12px; font-size:12px; background:var(--primary); color:white;" onclick="receivePayment(${c.id})">Receive Pay</button>` : ''}
                                        <button class="btn btn-danger" style="padding: 6px; border-radius:50%;" onclick="deleteCustomer(${c.id})" title="Remove">${Icons.get('ph-trash')}</button>
                                    </div>
                                </td>
                            </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>

                    <!-- Ledger content will be injected via window.viewCustomerDetails -->
                </div>
            </div>
        </div>

        <!-- Receive Payment Modal -->
        <div class="modal-overlay" id="receivePaymentModal">
            <div class="modal-content" style="max-width:450px;">
                <div class="modal-header">
                    <h3>Receive Payment</h3>
                    <button class="modal-close" onclick="document.getElementById('receivePaymentModal').classList.remove('active')">&times;</button>
                </div>
                <div id="paymentModalContent" style="margin-top:20px;">
                    <!-- Injected by window.receivePayment -->
                </div>
            </div>
        </div>
    `,

    Reports: () => {
        let filteredSales = state.sales;

        // Apply Report Filters
        if (state.ledgerFilterStatus === 'Paid') {
            filteredSales = filteredSales.filter(s => s.status === 'Paid');
        } else if (state.ledgerFilterStatus === 'Credit') {
            filteredSales = filteredSales.filter(s => s.status === 'Credit');
        }

        if (state.ledgerFilterDate) {
            filteredSales = filteredSales.filter(s => s.date === state.ledgerFilterDate);
        }

        if (state.ledgerFilterType && state.ledgerFilterType !== 'All') {
            filteredSales = filteredSales.filter(s => s.billing_type === state.ledgerFilterType || s.billingType === state.ledgerFilterType);
        }

        return `
        <div class="card">
            <div class="card-header" style="display:flex; flex-wrap:wrap; gap: 16px; justify-content: space-between;">
                <div>
                    <h3 style="margin:0;">Ledger Books</h3>
                    <p style="color:var(--text-muted); font-size:13px; margin:4px 0 0 0;">Current Period: <strong style="color:var(--primary);">${state.lastResetDate ? new Date(state.lastResetDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'All Time'}</strong></p>
                </div>
                <div style="display:flex; gap:12px; flex-wrap:wrap;">
                    <select class="form-control" style="width: auto;" onchange="state.ledgerFilterStatus = this.value; render();">
                        <option value="All" ${!state.ledgerFilterStatus || state.ledgerFilterStatus === 'All' ? 'selected' : ''}>All Status</option>
                        <option value="Paid" ${state.ledgerFilterStatus === 'Paid' ? 'selected' : ''}>Paid Status</option>
                        <option value="Credit" ${state.ledgerFilterStatus === 'Credit' ? 'selected' : ''}>Credit Status</option>
                    </select>
                    <select class="form-control" style="width: auto;" onchange="state.ledgerFilterType = this.value; render();">
                        <option value="All" ${!state.ledgerFilterType || state.ledgerFilterType === 'All' ? 'selected' : ''}>All Types</option>
                        <option value="Retail" ${state.ledgerFilterType === 'Retail' ? 'selected' : ''}>Retail Only</option>
                        <option value="Wholesale" ${state.ledgerFilterType === 'Wholesale' ? 'selected' : ''}>Wholesale Only</option>
                    </select>
                    <input type="date" class="form-control" style="width: auto;" value="${state.ledgerFilterDate || ''}" onchange="state.ledgerFilterDate = this.value; render();">
                    ${(state.ledgerFilterStatus !== 'All' && state.ledgerFilterStatus) || (state.ledgerFilterType !== 'All' && state.ledgerFilterType) || state.ledgerFilterDate ? `<button class="btn btn-danger" onclick="state.ledgerFilterStatus='All'; state.ledgerFilterType='All'; state.ledgerFilterDate=''; render();">Clear Filters</button>` : ''}
                    <button class="btn ${state.ledgerShowArchived ? 'btn-primary' : 'glass-panel'}" 
                            onclick="state.ledgerShowArchived = !state.ledgerShowArchived; window.refreshPageData('reports').then(render);" 
                            style="display:flex; align-items:center; gap:8px;">
                        ${state.ledgerShowArchived ? Icons.get('ph-eye') : Icons.get('ph-eye-slash')} 
                        ${state.ledgerShowArchived ? 'View Active Only' : 'View Previous Periods'}
                    </button>
                </div>
            </div>

            <!-- Summary Bar -->
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:16px; margin-top:20px;">
                ${(() => {
                    // When viewing archived, we show totals for everything in state.sales.
                    // When viewing active, state.sales is already filtered by the backend.
                    const periodSales = filteredSales;

                    const retailSales = periodSales.filter(s => (s.billing_type || s.billingType) === 'Retail' || !(s.billing_type || s.billingType));
                    const wholesaleSales = periodSales.filter(s => (s.billing_type || s.billingType) === 'Wholesale');
                    
                    const retTotal = retailSales.reduce((sum, s) => sum + window.safeNum(s.total), 0);
                    const whoTotal = wholesaleSales.reduce((sum, s) => sum + window.safeNum(s.total), 0);
                    
                    const totalProf = periodSales.reduce((sum, s) => sum + window.safeNum(s.total_profit || s.totalProfit), 0);
                    const totalDues = periodSales.reduce((sum, s) => sum + window.safeNum(s.balance_amount || s.balanceAmount), 0);
                    const totalDisc = periodSales.reduce((sum, s) => sum + window.safeNum(s.invoiceDiscount || s.invoice_discount || 0), 0);

                    return `
                        <div style="background:var(--secondary); padding:16px; border-radius:12px; border-left:4px solid var(--primary);">
                            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Retail Revenue</div>
                            <div style="font-size:20px; font-weight:800; margin-top:4px;">${window.fmtCurrency(retTotal)}</div>
                        </div>
                        <div style="background:var(--secondary); padding:16px; border-radius:12px; border-left:4px solid var(--secondary);">
                            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Wholesale Revenue</div>
                            <div style="font-size:20px; font-weight:800; margin-top:4px; color:var(--primary);">${window.fmtCurrency(whoTotal)}</div>
                        </div>
                        <div style="background:var(--secondary); padding:16px; border-radius:12px; border-left:4px solid var(--accent);">
                            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Total Discount</div>
                            <div style="font-size:20px; font-weight:800; margin-top:4px; color:var(--accent);">${window.fmtCurrency(totalDisc)}</div>
                        </div>
                        <div style="background:var(--secondary); padding:16px; border-radius:12px; border-left:4px solid var(--success);">
                            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Total Profit</div>
                            <div style="font-size:20px; font-weight:800; margin-top:4px; color:var(--success);">${window.fmtCurrency(totalProf)}</div>
                        </div>
                        <div style="background:var(--secondary); padding:16px; border-radius:12px; border-left:4px solid var(--danger);">
                            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Outstanding Dues</div>
                            <div style="font-size:20px; font-weight:800; margin-top:4px; color:var(--danger);">${window.fmtCurrency(totalDues)}</div>
                        </div>
                    `;
                })()}
            </div>
            
            <div class="table-responsive" style="margin-top: 16px;">
                <table>
                    <thead>
                        <tr>
                            <th style="width:50px; text-align:center;">S.No</th>
                            <th>Invoice Data</th>
                            <th>Customer Info</th>
                            <th style="text-align:right;">Subtotal</th>
                            <th style="text-align:right;">GST</th>
                            <th style="text-align:right; color:var(--accent);">Discount</th>
                            <th style="text-align:right;">Final Total</th>
                            <th style="text-align:right; color:var(--success);">Profit</th>
                            <th style="text-align:right;">Paid Amount</th>
                            <th style="text-align:right;">Balance</th>
                            <th>Status</th>
                            <th>Mode</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredSales.map((s, index) => {
                            // Safely extract all numeric fields
                            const sTotal    = window.safeNum(s.total);
                            const sSubtotal = window.safeNum(s.subtotal !== undefined ? s.subtotal : s.total);
                            const sGst      = window.safeNum(s.gst);
                            const sDisc     = window.safeNum(s.invoiceDiscount !== undefined ? s.invoiceDiscount : (s.invoice_discount !== undefined ? s.invoice_discount : 0));
                            // Support both snake_case (backend) and camelCase (frontend) field names
                            const paidAmt   = window.safeNum(s.paidAmount !== undefined ? s.paidAmount : (s.paid_amount !== undefined ? s.paid_amount : sTotal));
                            const balAmt    = window.safeNum(s.balanceAmount !== undefined ? s.balanceAmount : (s.balance_amount !== undefined ? s.balance_amount : 0));
                            const stts      = window.safeStr(s.status, balAmt > 0 ? 'Credit' : 'Paid');

                            // Resolve customer name (handles both old & new field names)
                            const custName  = window.getCustomerName(s);

                            // Resolve phone via customerId or name lookup
                            const custPhone = window.getCustomerPhone(s);
                            const phoneDisplay = custPhone ? `+91 ${custPhone}` : '';
                            
                            // Format Date & Time Professionally
                            const dateObj = new Date(s.date);
                            const dateStr = !isNaN(dateObj.getTime()) ? dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : s.date;
                            
                            // Try to format time from s.time or extract from ISO date if s.time is empty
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

                            const billingMode = (s.billing_type || s.billingType) || 'Retail';
                            const modeBadge = billingMode === 'Wholesale' 
                                ? '<span style="background: rgba(99, 102, 241, 0.15); color: #6366f1; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px; display: inline-block;">Wholesale</span>'
                                : '<span style="background: rgba(16, 185, 129, 0.15); color: #10b981; padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px; display: inline-block;">Retail</span>';

                            return `
                            <tr>
                                <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                <td>
                                    <b style="color:var(--text-main); font-size:14px;">${window.safeStr(s.id, 'N/A')}</b><br>
                                    <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${dateStr}</div>
                                    <div style="font-size:10px; color:var(--text-muted); opacity:0.7;">${timeStr}</div>
                                </td>
                                <td>
                                    <b style="color:var(--primary);">${window.t(custName)}</b><br>
                                    <span style="font-size:11px; color:var(--text-muted)">${phoneDisplay}</span>
                                </td>
                                <td style="text-align:right; font-size: 13px;">${window.fmtCurrency(sSubtotal)}</td>
                                <td style="text-align:right; font-size: 13px;">${window.fmtCurrency(sGst)}</td>
                                <td style="text-align:right; font-size: 13px; color:var(--accent);">${window.fmtCurrency(sDisc)}</td>
                                <td style="text-align:right; font-weight:700;">${window.fmtCurrency(sTotal)}</td>
                                <td style="text-align:right; color:var(--success); font-weight:700;">${window.fmtCurrency(s.total_profit || s.totalProfit || 0)}</td>
                                <td style="text-align:right; color:var(--success); font-weight:600;">${window.fmtCurrency(paidAmt)}</td>
                                <td style="text-align:right; color: ${balAmt > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight:600;">${window.fmtCurrency(balAmt)}</td>
                                <td>
                                    <span class="badge ${stts === 'Paid' || stts === 'Payment Received' ? 'badge-success' : 'badge-warning'}">${stts}</span>
                                </td>
                                <td>
                                    ${modeBadge}
                                </td>
                            </tr>
                            `;
                        }).join('')}
                        ${filteredSales.length === 0 ? '<tr><td colspan="12" style="text-align:center; padding: 40px; color:var(--text-muted);">No records found matching filters.</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
            
            <div class="grid-4" style="margin-top: 40px;">
                <div class="card" style="margin-bottom:0; text-align:center;">
                    <h4>Daily Report Pdf</h4>
                    <p style="margin: 10px 0;"><div style="font-size: 32px; color: var(--primary);">${Icons.get('ph-file-text')}</div></p>
                    <button class="btn" style="border: 1px solid var(--border);" onclick="downloadReport('daily')">Generate PDF Print</button>
                </div>
                <div class="card" style="margin-bottom:0; text-align:center;">
                    <h4>Stock Excel</h4>
                    <p style="margin: 10px 0;"><div style="font-size: 32px; color: var(--primary);">${Icons.get('ph-package')}</div></p>
                    <button class="btn" style="border: 1px solid var(--border);" onclick="downloadReport('stock')">Generate Excel Print</button>
                </div>
                <div class="card" style="margin-bottom:0; text-align:center;">
                    <h4>Start New Month</h4>
                    <p style="margin: 10px 0;"><div style="font-size: 32px; color: var(--danger);">${Icons.get('ph-lightning')}</div></p>
                    <button class="btn btn-danger" style="background: var(--danger); color: white;" onclick="document.getElementById('resetAnalyticsModal').classList.add('active')">Reset Monthly Analytics</button>
                </div>
            </div>
        </div>
        
        <!-- Reset Analytics Confirmation Modal -->
        <div class="modal-overlay" id="resetAnalyticsModal">
            <div class="modal-content" style="max-width: 420px; text-align: center; padding: 40px 32px; background: var(--surface); border: 1px solid var(--border); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
                <div style="width: 64px; height: 64px; background: rgba(239, 68, 68, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px auto; color: var(--danger); font-size: 32px;">
                    ${Icons.get('warning-circle')}
                </div>
                <h2 style="font-size: 20px; font-weight: 700; margin-bottom: 12px; color: var(--text-main);">Start New Accounting Period?</h2>
                <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 24px; line-height: 1.5;">
                    This will safely start a new accounting period and archive current sales reports while keeping inventory and invoices intact.
                </p>
                <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.2); padding: 12px; border-radius: 8px; margin-bottom: 24px;">
                    <span style="color: #10b981; font-size: 12px; font-weight: 700;">Inventory, Pricing & Invoices remain 100% safe.</span>
                </div>
                <div style="display: flex; gap: 12px;">
                    <button class="btn" style="flex: 1; background: var(--surface-alt); color: var(--text-main);" onclick="document.getElementById('resetAnalyticsModal').classList.remove('active')">Cancel</button>
                    <button class="btn btn-danger" id="confirmResetAnalyticsBtn" style="flex: 1; background: var(--danger); color: white;" onclick="window.executeAnalyticsReset()">Confirm Reset</button>
                </div>
            </div>
        </div>
        `;
    },

    Settings: () => `
        <div style="display:flex; gap:24px; flex-wrap:wrap; align-items:flex-start;">

            <!-- Settings Form Card -->
            <div class="card" style="flex:1; min-width:320px; max-width:600px;">
                <div class="card-header">
                    <h3>${Icons.get('ph-gear')} Shop Settings</h3>
                </div>
                <form onsubmit="saveSettings(event)">

                    <div style="background:var(--secondary); border-radius:8px; padding:16px; margin-bottom:20px; border-left:4px solid var(--primary);">
                        <p style="margin:0; font-size:13px; color:var(--text-muted);">
                            ${Icons.get('ph-info')} Changes saved here are immediately reflected on all printed invoices.
                        </p>
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">Shop Name <span style="color:var(--danger)">*</span></label>
                        <input type="text" id="settingShopName" class="form-control"
                            value="${window.safeStr(state.settings.shopName, '')}"
                            placeholder="e.g. KARTHICK AGRO STORES"
                            oninput="updateSettingsPreview()"
                            required>
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">Shop Address <span style="color:var(--danger)">*</span></label>
                        <input type="text" id="settingShopAddress" class="form-control"
                            value="${window.safeStr(state.settings.shopAddress, '')}"
                            placeholder="e.g. Salem, Tamil Nadu - 636001"
                            oninput="updateSettingsPreview()"
                            required>
                        <small style="color:var(--text-muted); font-size:11px;">Appears below shop name on every printed bill</small>
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">Shop Phone</label>
                        <input type="text" id="settingShopPhone" class="form-control"
                            value="${window.safeStr(state.settings.shopPhone, '')}"
                            placeholder="e.g. 9876543210"
                            oninput="updateSettingsPreview()">
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">GST Number</label>
                        <input type="text" id="settingGst" class="form-control"
                            value="${window.safeStr(state.settings.gstNumber, '')}"
                            placeholder="e.g. 27AABCB1234C1Z5"
                            oninput="updateSettingsPreview()">
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">${t('Language')}</label>
                        <select id="settingLanguage" class="form-control">
                            <option value="en" ${state.settings.language === 'en' ? 'selected' : ''}>English</option>
                            <option value="ta" ${state.settings.language === 'ta' ? 'selected' : ''}>Tamil / தமிழ்</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">Default GST Rate (%)</label>
                        <input type="number" id="settingDefaultGst" class="form-control"
                            value="${state.settings.defaultGst}"
                            placeholder="0" min="0" max="100">
                    </div>

                    <div class="form-group">
                        <label style="font-weight:600;">Print Mode Format</label>
                        <select id="settingPrintMode" class="form-control">
                            <option value="thermal" ${state.settings.printMode === 'thermal' ? 'selected' : ''}>Thermal Print (58mm/80mm)</option>
                            <option value="a4" ${state.settings.printMode === 'a4' ? 'selected' : ''}>A4 Professional Print</option>
                        </select>
                    </div>

                    <button type="submit" class="btn btn-primary" style="width:100%; height:42px; font-size:15px;">
                        ${Icons.get('ph-floppy-disk')} Save Changes
                    </button>
                </form>
            </div>

            <!-- Live Bill Header Preview Card -->
            <div class="card" style="min-width:260px; max-width:320px; flex-shrink:0;">
                <div class="card-header">
                    <h3>${Icons.get('ph-eye')} Bill Header Preview</h3>
                </div>
                <div id="billHeaderPreview" style="border:1px dashed var(--border); border-radius:8px; padding:20px; text-align:center; background:var(--secondary); font-family:'Courier New', monospace;">
                    <div id="previewShopName" style="font-size:16px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:var(--text-main);">${window.safeStr(state.settings.shopName, 'My Agro Store')}</div>
                    <div id="previewShopAddress" style="font-size:12px; color:var(--text-muted); margin-top:4px;">${window.safeStr(state.settings.shopAddress, '—')}</div>
                    <div id="previewShopPhone" style="font-size:11px; color:var(--text-muted); margin-top:2px;">Ph: ${window.safeStr(state.settings.shopPhone, '—')}</div>
                    <div id="previewGst" style="font-size:11px; color:var(--text-muted); margin-top:2px;">GSTIN: ${window.safeStr(state.settings.gstNumber, 'N/A')}</div>
                    <div style="border-top:1px dashed var(--border); margin-top:12px; padding-top:8px; font-size:10px; color:var(--text-muted);">
                        ── Invoice Preview ──<br>
                        <span style="font-size:11px;">Name: Customer Name</span><br>
                        <span style="font-size:11px;">Mob: +91 XXXXXXXXXX</span>
                    </div>
                </div>
                <p style="font-size:11px; color:var(--text-muted); text-align:center; margin-top:12px;">
                    ${Icons.get('ph-arrow-left')} Live preview updates as you type
                </p>
            </div>
        `,


    StockSellingDetails: () => {
        const data = state.stockSellingDetails || [];
        const defaultTotals = {
            totalProducts: 0,
            totalStockQty: 0,
            totalSoldQty: 0,
            totalRemainingQty: 0,
            totalMrpAmount: 0,
            totalSellingAmount: 0,
            totalOverallProfit: 0,
            avgMargin: 0
        };
        const totals = { ...defaultTotals, ...(state.stockSellingTotals || {}) };

        const lastReset = state.lastResetDate ? new Date(state.lastResetDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'All Time';

        return `
        <div class="premium-dashboard fade-in">
            <!-- Header & Actions -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px; gap:20px;">
                <div>
                    <h2 style="font-size:24px; color:var(--text-main); margin-bottom:4px;">ERP Stock & Sales Analytics</h2>
                    <p style="color:var(--text-muted); font-size:14px;">Current Period: <strong style="color:var(--primary);">${lastReset}</strong></p>
                </div>
                <div class="export-group" style="display:flex; gap:10px;">
                    <button class="btn glass-panel" onclick="exportStockDetails('excel')">${Icons.get('ph-file-xls')} Excel</button>
                    <button class="btn glass-panel" onclick="exportStockDetails('pdf')">${Icons.get('ph-file-pdf')} PDF</button>
                    <button class="btn btn-primary" onclick="exportStockDetails('thermal')">${Icons.get('ph-printer')} Print Report</button>
                    <button class="btn btn-danger" onclick="document.getElementById('resetAnalyticsModal').classList.add('active')" style="background: var(--danger); border-color: var(--danger); color: white; display: flex; align-items: center; gap: 8px; font-weight: 700;">${Icons.get('ph-lightning')} Start New Month</button>
                </div>
            </div>

            <!-- 8-Card Analytics Section -->
            <div class="grid-4" style="gap:16px; margin-bottom:24px;">
                <div class="stat-card glass-panel" style="border-left:4px solid #6366f1;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Total Products</p>
                    <h3 style="font-size:22px; margin-top:8px;">${totals.totalProducts}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #10b981;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Total Stock Qty</p>
                    <h3 style="font-size:22px; margin-top:8px;">${(window.safeNum(totals.totalStockQty)).toFixed(1)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #f59e0b;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Sold Quantity</p>
                    <h3 style="font-size:22px; margin-top:8px; color:#f59e0b;">${(window.safeNum(totals.totalSoldQty)).toFixed(1)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #3b82f6;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Remaining Stock</p>
                    <h3 style="font-size:22px; margin-top:8px; color:#3b82f6;">${(window.safeNum(totals.totalRemainingQty)).toFixed(1)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #8b5cf6;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Overall Purchase Amt</p>
                    <h3 style="font-size:22px; margin-top:8px;">${window.fmtCurrency(totals.totalPurchaseAmount || 0)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #ec4899;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Overall Selling Amt</p>
                    <h3 style="font-size:22px; margin-top:8px;">${window.fmtCurrency(totals.totalSellingAmount || 0)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #ef4444;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Overall Profit</p>
                    <h3 style="font-size:22px; margin-top:8px; color:#ef4444;">${window.fmtCurrency(totals.totalOverallProfit || 0)}</h3>
                </div>
                <div class="stat-card glass-panel" style="border-left:4px solid #22c55e;">
                    <p style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Avg Profit Margin</p>
                    <h3 style="font-size:22px; margin-top:8px; color:#22c55e;">${(window.safeNum(totals.avgMargin)).toFixed(1)}%</h3>
                </div>
            </div>

            <!-- Filters -->
            <div class="glass-panel" style="padding:16px; border-radius:12px; margin-bottom:20px; display:flex; gap:16px; align-items:center;">
                <div style="position:relative; flex:1;">
                    <input type="text" id="stockAnalyticsSearch" class="form-control" style="padding-left:36px;" value="${state.analyticsSearch || ''}" placeholder="Search products..." onkeyup="state.analyticsSearch = this.value; filterStockAnalytics(this.value)">
                    <span style="position:absolute; left:12px; top:10px; color:var(--text-muted);">${Icons.get('ph-magnifying-glass')}</span>
                </div>
                <select class="form-control" style="width:200px;" onchange="filterStockAnalyticsByCategory(this.value)">
                    <option value="All" ${(state.analyticsCategory === 'All' || !state.analyticsCategory) ? 'selected' : ''}>All Categories</option>
                    ${[...new Set(data.map(i => i.category))].map(c => `<option value="${c}" ${state.analyticsCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
            </div>

            <!-- Main ERP Table with Sticky Header & Footer -->
            <div class="table-responsive" style="max-height: calc(100vh - 420px); overflow-y:auto; border-radius:12px; position:relative;">
                <table class="modern-table erp-table" style="min-width:1200px;">
                    <thead style="position:sticky; top:0; z-index:10; background:var(--surface);">
                        <tr>
                            <th style="width:50px; text-align:center;">S.No</th>
                            <th style="width:60px;">Image</th>
                            <th style="width:200px;">Product Name</th>
                            <th style="width:100px;">Category</th>
                            <th style="width:90px; text-align:right;">Stock</th>
                            <th style="width:90px; text-align:right;">Sold Qty</th>
                            <th style="width:110px; text-align:right;">Sold Amt</th>
                            <th style="width:100px; text-align:right;">Remain</th>
                            <th style="width:160px; text-align:right;">Purchase Price</th>
                            <th style="width:160px; text-align:right;">Selling Price</th>
                            <th style="width:120px; text-align:center;">Unit Profit</th>
                            <th style="width:120px; text-align:center;">Status</th>
                            <th style="width:160px; text-align:center;">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="stockAnalyticsBody">
                        ${data.map((item, index) => {
                            const purPrice = parseFloat(item.purchase_price_per_bag) || 0;
                            const selPrice = parseFloat(item.selling_price_per_bag) || 0;
                            const sold = parseFloat(item.sold_quantity) || 0;
                            const remain = parseFloat(item.remaining_stock) || 0;
                            const totalS = parseFloat(item.total_stock) || 0;
                            const hasBoth = purPrice > 0 && selPrice > 0;
                            
                            const profitUnit = hasBoth ? (selPrice - purPrice) : 0;
                            const margin = (hasBoth && selPrice > 0) ? (profitUnit / selPrice) * 100 : 0;
                            
                            let badgeClass = 'profit-missing';
                            let badgeText = '--';
                            if (hasBoth) {
                                badgeClass = margin < 5 ? 'profit-low' : (margin < 15 ? 'profit-med' : 'profit-high');
                                badgeText = `₹${profitUnit.toFixed(2)}`;
                            } else {
                                badgeText = purPrice <= 0 ? 'Enter Purchase' : 'Enter Sell';
                            }

                            return `
                            <tr class="stock-item-row" data-id="${item.product_id}" id="row_${item.product_id}">
                                <td style="text-align:center; font-weight:600; color:var(--text-muted); opacity:0.8;">${index + 1}</td>
                                <td><img src="${item.product_image || window.DEFAULT_PRODUCT_IMAGE}" style="width:40px; height:40px; object-fit:cover; border-radius:4px;"></td>
                                <td><div style="font-weight:700;">${item.product_name}</div></td>
                                <td><span style="font-size:12px; color:var(--text-muted);">${item.category}</span></td>
                                <td style="text-align:right; font-weight:600;">
                                    ${totalS.toFixed(1)} <span style="font-size:10px;">${item.stock_unit || 'Bag'}</span><br>
                                    <span style="font-size:10px; color:var(--text-muted);">${parseFloat(item.stock_base_qty || (totalS * (item.unit_size || 50))).toFixed(1)} ${item.unit_type || 'KG'}</span>
                                </td>
                                <td style="text-align:right; font-weight:700; color:#f59e0b;">
                                    ${sold.toFixed(1)} <span style="font-size:10px;">${item.stock_unit || 'Bag'}</span>
                                </td>
                                <td style="text-align:right; font-weight:600;" id="sold_amount_${item.product_id}">${selPrice > 0 ? window.fmtCurrency(selPrice * sold) : '--'}</td>
                                <td style="text-align:right; font-weight:700; color:#3b82f6;">
                                    ${remain.toFixed(1)} <span style="font-size:10px;">${item.stock_unit || 'Bag'}</span><br>
                                    <span style="font-size:10px; color:var(--text-muted);">${parseFloat(item.stock_base_qty_remain || (remain * (item.unit_size || 50))).toFixed(1)} ${item.unit_type || 'KG'}</span>
                                </td>
                                <td><input type="number" class="form-control inline-input ${purPrice <= 0 ? 'input-warning' : ''}" style="min-width:100px; width:100%; text-align:right;" id="pur_${item.product_id}" value="${purPrice > 0 ? purPrice : ''}" placeholder="Pur." oninput="calcStockRow(${item.product_id})"></td>
                                <td><input type="number" class="form-control inline-input ${selPrice <= 0 ? 'input-warning' : ''}" style="min-width:100px; width:100%; text-align:right;" id="sel_${item.product_id}" value="${selPrice > 0 ? selPrice : ''}" placeholder="Sel." oninput="calcStockRow(${item.product_id})"></td>
                                <td style="text-align:center;"><span class="profit-badge ${badgeClass}" id="profit_unit_${item.product_id}">${badgeText}</span></td>
                                <td style="text-align:center;">
                                    ${remain <= 0 ? '<span style="padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap; display: inline-block; background: rgba(239,68,68,0.15); color: #ef4444;">Out of Stock</span>' : (remain <= 10 ? '<span style="padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap; display: inline-block; background: rgba(245,158,11,0.15); color: #f59e0b;">Low Stock</span>' : '<span style="padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap; display: inline-block; background: rgba(16,185,129,0.15); color: #10b981;">In Stock</span>')}
                                </td>
                                <td>
                                    <div style="display:flex; gap:8px; justify-content:center; align-items:center;">
                                        <button class="btn btn-primary" style="padding:6px 10px; border-radius:4px;" onclick="editProduct(${item.product_id})" title="Edit">${Icons.get('ph-pencil-simple')}</button>
                                        <button type="button" class="btn btn-primary save-row-btn" id="save_btn_${item.product_id}" onclick="saveStockSellingRow(${item.product_id}, event)" style="padding:6px 14px; font-weight:600;">Save</button>
                                        <button class="btn btn-danger" onclick="deleteProduct(${item.product_id})" style="padding:6px 10px; border-radius:4px;" title="Delete">${Icons.get('ph-trash')}</button>
                                    </div>
                                </td>
                            </tr>
                            `;
                        }).join('')}
                </table>
            </div>
            </div>
        </div>
        
        <!-- Reset Analytics Confirmation Modal -->
        <div class="modal-overlay" id="resetAnalyticsModal">
            <div class="modal-content" style="max-width: 420px; text-align: center; padding: 40px 32px; background: var(--surface); border: 1px solid var(--border); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
                <div style="width: 80px; height: 80px; background: rgba(239, 68, 68, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px;">
                    <div style="font-size: 40px; color: var(--danger);">
                        ${Icons.get('ph-warning-circle')}
                    </div>
                </div>
                <h3 style="font-size: 24px; color: var(--text-main); margin-bottom: 16px; font-weight: 700; letter-spacing: -0.5px;">Start New Sales Period?</h3>
                <p style="color: var(--text-muted); font-size: 15px; margin-bottom: 32px; line-height: 1.6;">
                    This will safely clear all sales analytics (Sold Quantities & Profit) for a fresh start.<br><br>
                    <strong style="color: var(--success); font-size: 14px; background: rgba(16, 185, 129, 0.1); padding: 4px 8px; border-radius: 4px;">Inventory, Pricing & Products remain 100% safe.</strong>
                </p>
                <div style="display: flex; gap: 16px; justify-content: center;">
                    <button class="btn glass-panel" style="flex: 1; height: 48px; font-weight: 600;" onclick="document.getElementById('resetAnalyticsModal').classList.remove('active')">Cancel</button>
                    <button class="btn btn-danger" id="confirmResetBtn" style="flex: 1; height: 48px; font-weight: 600; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);" onclick="executeAnalyticsReset()">Confirm Reset</button>
                </div>
            </div>
        </div>
        `;
    },

    DailySalesCalendar: () => {
        const currentDate = new Date(state.calendarViewYear, state.calendarViewMonth, 1);
        const currentMonthName = currentDate.toLocaleString('default', { month: 'long' });
        
        const daysInMonth = new Date(state.calendarViewYear, state.calendarViewMonth + 1, 0).getDate();
        const firstDay = new Date(state.calendarViewYear, state.calendarViewMonth, 1).getDay();
        
        const monthPrefix = `${state.calendarViewYear}-${String(state.calendarViewMonth + 1).padStart(2, '0')}`;
        
        let calendarDaysHTML = '';
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        dayNames.forEach(day => {
            calendarDaysHTML += `<div style="text-align:center; font-weight:700; color:var(--text-muted); font-size:12px; padding:8px 0;">${day}</div>`;
        });
        
        for (let i = 0; i < firstDay; i++) {
            calendarDaysHTML += `<div></div>`;
        }
        
        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${monthPrefix}-${String(i).padStart(2, '0')}`;
            const isActive = state.selectedCalendarDate === dateStr;
            const hasSales = state.sales.some(s => s.date === dateStr);
            
            calendarDaysHTML += `
                <div class="calendar-day" onclick="selectCalendarDate('${dateStr}')" style="
                    position: relative;
                    aspect-ratio: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: var(--radius-sm);
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: ${isActive ? '700' : '500'};
                    background: ${isActive ? 'var(--primary)' : 'var(--surface-alt)'};
                    color: ${isActive ? 'white' : 'var(--text-main)'};
                    border: 1px solid ${isActive ? 'var(--primary)' : 'var(--border-light)'};
                    transition: all 0.2s ease;
                ">
                    ${i}
                    ${hasSales ? `<span style="position:absolute; bottom:4px; width:4px; height:4px; border-radius:50%; background:${isActive ? 'white' : 'var(--primary)'};"></span>` : ''}
                </div>
            `;
        }
        
        const selectedSales = state.sales.filter(s => s.date === state.selectedCalendarDate);
        const totalSalesAmt = selectedSales.reduce((sum, s) => sum + window.safeNum(s.total), 0);
        const totalProfitAmt = selectedSales.reduce((sum, s) => sum + window.safeNum(s.total_profit || s.totalProfit), 0);
        
        const cashSales = selectedSales.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + window.safeNum(s.total), 0);
        const upiSales = selectedSales.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + window.safeNum(s.total), 0);
        const creditSales = selectedSales.filter(s => s.paymentMethod === 'Credit' || s.status === 'Credit').reduce((sum, s) => sum + window.safeNum(s.balanceAmount || s.total), 0);

        let invoicesHTML = '';
        if (selectedSales.length === 0) {
            invoicesHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding:40px; color:var(--text-muted);">
                        ${Icons.get('ph-calendar-blank', {size: 48})}
                        <p style="margin-top:12px; font-size: 15px;">No sales recorded on ${state.selectedCalendarDate}</p>
                    </td>
                </tr>
            `;
        } else {
            selectedSales.forEach(s => {
                const profit = window.safeNum(s.total_profit || s.totalProfit);
                invoicesHTML += `
                    <tr>
                        <td style="font-weight:600; color:var(--primary);">${s.id}</td>
                        <td>${s.customerName || s.customer || 'Walk-in Customer'}</td>
                        <td style="font-weight:700;">${window.fmtCurrency(s.total)}</td>
                        <td><span class="status-badge ${s.paymentMethod === 'UPI' ? 'status-paid' : (s.paymentMethod === 'Cash' ? 'status-paid' : 'status-credit')}">${s.paymentMethod || s.status}</span></td>
                        <td>${s.time || ''}</td>
                        <td style="color:var(--success); font-weight:600;">${window.fmtCurrency(profit)}</td>
                        <td>
                            <button class="btn btn-primary" style="padding:4px 8px; font-size:12px; height:auto; min-height:0;" onclick="launchPrintAction(state.sales.find(x => x.id === '${s.id}'), 'print')">${Icons.get('ph-printer')} Print</button>
                        </td>
                    </tr>
                `;
            });
        }
        
        return `
        <div class="fade-in daily-calendar-layout">
            
            <!-- Left Side: Calendar & Summary -->
            <div style="display:flex; flex-direction:column; gap:20px;">
                
                <!-- Calendar Card -->
                <div class="card" style="padding:20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
                        <button class="btn" style="padding:6px; height:auto; min-height:0; border:1px solid var(--border);" onclick="changeCalendarMonth(-1)">${Icons.get('ph-caret-left')}</button>
                        <h3 style="font-size:16px; font-weight:700;">${currentMonthName} ${state.calendarViewYear}</h3>
                        <button class="btn" style="padding:6px; height:auto; min-height:0; border:1px solid var(--border);" onclick="changeCalendarMonth(1)">${Icons.get('ph-caret-right')}</button>
                    </div>
                    
                    <div style="display:grid; grid-template-columns: repeat(7, 1fr); gap: 6px;">
                        ${calendarDaysHTML}
                    </div>
                    
                    <div style="margin-top: 16px; text-align:center;">
                        <button class="btn btn-primary" style="width:100%; font-size:13px;" onclick="selectCalendarDate(new Date().toISOString().split('T')[0])">Today</button>
                    </div>
                </div>
                
                <!-- Daily Summary Card -->
                <div class="card" style="padding:20px;">
                    <h4 style="font-size:14px; color:var(--text-muted); margin-bottom:16px; text-transform:uppercase; letter-spacing:0.5px; font-weight:700;">Summary: ${state.selectedCalendarDate}</h4>
                    
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
                        <span style="color:var(--text-muted); font-size:14px;">Invoices</span>
                        <span style="font-weight:700; font-size:16px;">${selectedSales.length}</span>
                    </div>
                    
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding-bottom:12px; border-bottom:1px solid var(--border-light);">
                        <span style="color:var(--text-muted); font-size:14px;">Total Sales</span>
                        <span style="font-weight:700; font-size:18px; color:var(--text-main);">${window.fmtCurrency(totalSalesAmt)}</span>
                    </div>
                    
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                        <span style="color:var(--text-muted); font-size:14px;">Total Profit</span>
                        <span style="font-weight:800; font-size:18px; color:var(--success);">${window.fmtCurrency(totalProfitAmt)}</span>
                    </div>
                    
                    <div style="background:var(--surface-alt); padding:12px; border-radius:var(--radius-sm);">
                        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px;">
                            <span style="color:var(--text-muted);">Cash</span>
                            <span style="font-weight:600;">${window.fmtCurrency(cashSales)}</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px;">
                            <span style="color:var(--text-muted);">UPI</span>
                            <span style="font-weight:600;">${window.fmtCurrency(upiSales)}</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; font-size:12px;">
                            <span style="color:var(--text-muted);">Credit</span>
                            <span style="font-weight:600; color:var(--danger);">${window.fmtCurrency(creditSales)}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Right Side: Invoice History Table -->
            <div class="card" style="padding:20px; display:flex; flex-direction:column; height:calc(100vh - var(--header-height) - 40px); overflow:hidden;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-shrink:0;">
                    <h2 style="font-size:18px; font-weight:700; display:flex; align-items:center; gap:8px;">
                        ${Icons.get('ph-receipt')} Invoices for ${state.selectedCalendarDate}
                    </h2>
                    <div style="display:flex; gap:10px;">
                        <button class="btn" style="border:1px solid var(--border);" onclick="window.ExportEngine.exportExcel([['Invoice ID', 'Customer', 'Total', 'Payment Mode', 'Time', 'Profit'], ...state.sales.filter(s => s.date === state.selectedCalendarDate).map(s => [s.id, s.customerName || s.customer, s.total, s.paymentMethod, s.time, window.safeNum(s.total_profit || s.totalProfit)])], ['Invoice ID', 'Customer', 'Total', 'Payment Mode', 'Time', 'Profit'], 'Daily_Sales_${state.selectedCalendarDate}.xlsx')">${Icons.get('ph-file-xls')} Excel</button>
                    </div>
                </div>
                
                <div class="table-responsive" style="flex:1; overflow-y:auto; padding-right:4px;">
                    <table class="modern-table" style="width:100%;">
                        <thead style="position:sticky; top:0; z-index:10; background:var(--surface);">
                            <tr>
                                <th>Invoice No.</th>
                                <th>Customer Name</th>
                                <th>Total Amount</th>
                                <th>Payment Mode</th>
                                <th>Time</th>
                                <th>Est. Profit</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${invoicesHTML}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        `;
    }
};

window.selectCalendarDate = (dateStr) => {
    state.selectedCalendarDate = dateStr;
    const dateObj = new Date(dateStr);
    state.calendarViewMonth = dateObj.getMonth();
    state.calendarViewYear = dateObj.getFullYear();
    render();
};

window.changeCalendarMonth = (offset) => {
    let newMonth = state.calendarViewMonth + offset;
    let newYear = state.calendarViewYear;
    
    if (newMonth > 11) {
        newMonth = 0;
        newYear++;
    } else if (newMonth < 0) {
        newMonth = 11;
        newYear--;
    }
    
    state.calendarViewMonth = newMonth;
    state.calendarViewYear = newYear;
    render();
};

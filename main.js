const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        autoHideMenuBar: true,
        icon: path.join(__dirname, 'logo.ico'),
        title: 'SSA',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    // 🛑 CRITICAL FIX: Completely destroy the default Electron menu (which contains the native Print role)
    mainWindow.setMenu(null);

    // 🛑 CRITICAL FIX: Globally block Ctrl+P on the main application window
    mainWindow.webContents.on('before-input-event', (event, input) => {
        if ((input.control || input.meta) && input.key.toLowerCase() === 'p') {
            console.log('[MAIN] PRINT SHORTCUT BLOCKED: Ctrl+P intercepted');
            event.preventDefault();
        }
    });
}

app.whenReady().then(createWindow);

// ─────────────────────────────────────────────────────────────
// 🖨️  NATIVE PDF GENERATOR — Uses Electron's Chromium PDF Engine
//     Guaranteed non-blank output. No html2canvas dependency.
// ─────────────────────────────────────────────────────────────
ipcMain.handle('generate-pdf', async (event, { htmlContent, defaultFilename }) => {
    try {
        // Step 1: Ask user where to save
        const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: defaultFilename,
            filters: [
                { name: 'PDF Document', extensions: ['pdf'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });

        if (canceled || !filePath) {
            return { success: false, canceled: true };
        }

        // Step 2: Create a hidden BrowserWindow to render the HTML
        const pdfWin = new BrowserWindow({
            width: 1123,  // A4 at 96dpi
            height: 1587,
            show: false,  // Hidden from user
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true
            }
        });

        // Step 3: Load the full HTML content as a data URI
        // This ensures ALL inline styles and CSS are included
        const dataUri = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);
        await pdfWin.loadURL(dataUri);

        // Step 4: Wait for page to fully render (fonts, layout, images)
        await pdfWin.webContents.executeJavaScript('document.fonts.ready');
        await new Promise(resolve => setTimeout(resolve, 500));

        // Step 5: Generate PDF using Chromium's native engine
        const pdfBuffer = await pdfWin.webContents.printToPDF({
            printBackground: true,
            preferCSSPageSize: true,
            printSelectionOnly: false
        });

        pdfWin.close();

        // Step 6: Write to the user-selected path
        fs.writeFileSync(filePath, pdfBuffer);

        return { success: true, filePath };

    } catch (err) {
        console.error('[generate-pdf] Error:', err);
        return { success: false, error: err.message };
    }
});

// ─────────────────────────────────────────────────────────────
// 🖨️  PROFESSIONAL PRINT PREVIEW — Native Chromium PDF Viewer
// ─────────────────────────────────────────────────────────────
ipcMain.handle('open-pdf-preview', async (event, { htmlContent, title }) => {
    try {
        console.log('[open-pdf-preview] START: Creating hidden renderer');
        // Step 1: Create a hidden window to render the HTML into PDF
        const renderWin = new BrowserWindow({
            width: 1123,
            height: 1587,
            show: false,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true
            }
        });

        const dataUri = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);
        await renderWin.loadURL(dataUri);

        // Wait for fonts and layouts to render perfectly
        console.log('[open-pdf-preview] Waiting for fonts and layout...');
        await renderWin.webContents.executeJavaScript('document.fonts.ready');
        await new Promise(resolve => setTimeout(resolve, 500));

        // Step 2: Generate PDF Buffer
        console.log('[open-pdf-preview] Generating PDF via printToPDF...');
        const pdfBuffer = await renderWin.webContents.printToPDF({
            printBackground: true,
            preferCSSPageSize: true,
            printSelectionOnly: false
        });

        renderWin.close();

        // Step 3: Save PDF to a temporary file
        const tempPath = path.join(app.getPath('temp'), `print_preview_${Date.now()}.pdf`);
        fs.writeFileSync(tempPath, pdfBuffer);

        // Step 4: Open the native PDF using the OS default application
        console.log('[open-pdf-preview] Opening PDF in external system viewer...');
        const { shell } = require('electron');
        await shell.openPath(tempPath);

        console.log('[open-pdf-preview] SUCCESS: PDF handed off to OS');
        
        // Return success, the OS handles preview, zoom, save, and printing!
        return { success: true };
    } catch (err) {
        console.error('[open-pdf-preview] Error:', err);
        return { success: false, error: err.message };
    }
});

// ─────────────────────────────────────────────────────────────
// 📊  EXCEL / CSV SAVER — Binary (base64) files
// ─────────────────────────────────────────────────────────────
ipcMain.handle('save-file', async (event, options) => {
    try {
        const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: options.defaultPath,
            filters: [
                { name: options.defaultPath?.endsWith('.xlsx') ? 'Excel Workbook' : 'PDF Document', extensions: [options.defaultPath?.split('.').pop() || 'xlsx'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });
        if (canceled || !filePath) return { success: false, canceled: true };
        fs.writeFileSync(filePath, Buffer.from(options.data, 'base64'));
        return { success: true, filePath };
    } catch (err) {
        return { success: false, error: err.message };
    }
});

// ─────────────────────────────────────────────────────────────
// 📝  UTF-8 TEXT SAVER — CSV files
// ─────────────────────────────────────────────────────────────
ipcMain.handle('save-file-utf8', async (event, options) => {
    try {
        const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: options.defaultPath,
            filters: [
                { name: 'CSV File', extensions: ['csv'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });
        if (canceled || !filePath) return { success: false, canceled: true };
        fs.writeFileSync(filePath, options.data, 'utf8');
        return { success: true, filePath };
    } catch (err) {
        return { success: false, error: err.message };
    }
});
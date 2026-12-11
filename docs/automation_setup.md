# Kisan Fertilizer POS: Automation & Deployment Guide

This document provides step-by-step instructions to fully automate the POS system for production use.

## 1. MySQL Auto-Start (Windows)
To ensure the database starts automatically when the computer boots:
### Using XAMPP
1. Open XAMPP Control Panel as **Administrator**.
2. Click the red 'X' next to MySQL under the 'Service' column to install it as a Windows Service (it should turn into a green checkmark).
3. Open Windows Services (`services.msc`), find `mysql`, right-click > Properties, and set **Startup Type** to **Automatic**.
### Using Dedicated MySQL Server
1. Open Windows Services (`services.msc`).
2. Locate `MySQL80` (or your version).
3. Right-click > Properties > Set **Startup Type** to **Automatic**.

## 2. PM2 Backend Auto-Start
PM2 is a production process manager for Node.js. It ensures your backend starts on boot and restarts if it crashes.

1. Open PowerShell or Command Prompt as **Administrator**.
2. Install PM2 globally:
   ```cmd
   npm install pm2 -g
   ```
3. Navigate to your backend directory:
   ```cmd
   cd C:\path\to\your\folder\kisan-backend
   ```
4. Start the server using PM2 (naming the process `kisan-pos`):
   ```cmd
   pm2 start server.js --name "kisan-pos"
   ```
5. Setup PM2 to start on system boot. Note: Since PM2's native startup script is designed for Linux, on Windows use the `pm2-windows-startup` library:
   ```cmd
   npm install pm2-windows-startup -g
   pm2-startup install
   pm2 save
   ```
Your server will now launch silently in the background every time the PC boots. Logs can be found in `kisan-backend/logs/`.

## 3. Desktop App Integration (Electron - Optional)
To package this web application into a clickable native Windows `.exe` application where the user simply double-clicks an icon and everything works:

1. In the root directory (outside `kisan-backend`), initialize a new `package.json` with `npm init -y` and install electron:
   ```cmd
   npm install --save-dev electron
   npm install pm2
   ```
2. Create a `main.js` file for Electron.
3. In `main.js`, you can spawn the Node JS backend natively using `child_process.fork('kisan-backend/server.js')`. Electron will start the Express server in the background and then load the `index.html` frontend using `mainWindow.loadFile('index.html')`.
4. The built-in retry logic in `db.js` ensures that if Electron starts faster than MySQL, the backend will wait patiently without crashing, making it a completely seamless experience for the end user.

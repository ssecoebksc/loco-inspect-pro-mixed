
# Local Server Auto-Start Guide

To ensure your Locomotive Inspection backend is always running, follow these steps.

## Method 1: PM2 (Professional - Recommended for all OS)
PM2 is a process manager that automatically restarts your server if it crashes or if the computer reboots.

1.  **Install PM2 globally**:
    ```bash
    npm install pm2 -g
    ```
2.  **Start your server**:
    ```bash
    pm2 start local-server.js --name "loco-backend"
    ```
3.  **Ensure it starts on reboot**:
    *   **Windows**: 
        1. Run `npm install pm2-windows-startup -g`
        2. Run `pm2-startup install`
        3. Run `pm2 save`
    *   **Linux/macOS**:
        1. Run `pm2 startup`
        2. Copy and paste the command it gives you into the terminal.
        3. Run `pm2 save`

---

## Method 2: Windows Startup Folder (Simplest for Windows)

1.  Create a file named `START_SERVER.bat` in the same folder as `local-server.js`.
2.  Add this code to it:
    ```batch
    @echo off
    cd /d "%~dp0"
    node local-server.js
    pause
    ```
3.  Press `Win + R`, type `shell:startup`, and press Enter.
4.  Right-click your `START_SERVER.bat` file, select **Create Shortcut**.
5.  Move that shortcut into the **Startup** folder you just opened.
6.  The server will now open a command window every time you log in.

---

## Configuration in the App
1.  Open the **LocoInspect Pro** app on your Android device.
2.  Log in as **Admin1**.
3.  Go to **Profile** (User icon).
4.  Change "Backend Infrastructure" to **Local Server API**.
5.  Check your computer terminal for the IP address (e.g., `http://192.168.1.15:5000`) and enter it.
6.  Click **Save & Apply**.

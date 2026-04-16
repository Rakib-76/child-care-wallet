# Deployment Instructions

## Making the Application Accessible from Other PCs

### Step 1: Update Configuration
The `vite.config.ts` has been updated to allow network access. The server is configured to listen on `0.0.0.0` which allows connections from any network interface.

### Step 2: Start the Development Server

**Option A: Development Mode (for testing)**
```bash
npm run dev
```
or
```bash
pnpm dev
```

The server will start and be accessible at:
- Local: `http://localhost:5173`
- Network: `http://103.208.181.251:5173`

**Option B: Production Build (for live site)**
```bash
# 1. Build the application
npm run build

# 2. Preview the production build
npm run preview
```

The preview server will be accessible at:
- Local: `http://localhost:4173`
- Network: `http://103.208.181.251:4173`

### Step 3: Configure Windows Firewall

If you can't access from other PCs, you may need to allow the port in Windows Firewall:

1. Open **Windows Defender Firewall** (search in Start menu)
2. Click **Advanced settings**
3. Click **Inbound Rules** → **New Rule**
4. Select **Port** → **Next**
5. Select **TCP** and enter port **5173** (or **4173** for preview)
6. Select **Allow the connection** → **Next**
7. Check all profiles (Domain, Private, Public) → **Next**
8. Name it "Vite Dev Server" → **Finish**

### Step 4: Verify Network Access

1. Make sure the server is running
2. From another PC on the same network, try accessing:
   - `http://103.208.181.251:5173` (development)
   - `http://103.208.181.251:4173` (production preview)

### Troubleshooting

**If connection still fails:**

1. **Check if server is running:**
   ```bash
   netstat -an | findstr :5173
   ```
   Should show `LISTENING` on `0.0.0.0:5173`

2. **Check Windows Firewall:**
   - Ensure port 5173 (or 4173) is allowed
   - Try temporarily disabling firewall to test

3. **Check network connectivity:**
   - Ping the IP: `ping 103.208.181.251`
   - Ensure all devices are on the same network

4. **Restart the server:**
   - Stop the current server (Ctrl+C)
   - Start it again with `npm run dev`

### API Configuration

The API is already configured to use:
- Base URL: `http://103.208.181.251/api`

All API calls will automatically use this IP address.

---

## Fixing "404 Not Found" on Page Reload (SPA Routing Issue)

### The Problem
When you host your React SPA and reload a page (like `/dashboard` or `/children`), you get a "404 Not Found" error. This happens because the server tries to find a file at that path, but React Router handles routing on the client side.

### The Solution
The server needs to be configured to serve `index.html` for all routes. Configuration files have been created in the `public/` folder that will be automatically copied to `dist/` during build.

### Platform-Specific Instructions

#### **Apache Server (.htaccess)**
The `.htaccess` file is already in `public/` and will be copied to `dist/` during build. Make sure:
1. Your Apache server has `mod_rewrite` enabled
2. The `.htaccess` file is in your deployment directory (it will be automatically copied from `public/`)

#### **Nginx Server**
Use the provided `nginx.conf.example` as a reference. The key configuration is:
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

#### **Netlify**
The `_redirects` file in `public/` will be automatically copied to `dist/` during build. No additional configuration needed.

#### **Vercel**
The `vercel.json` file in the root directory will handle routing automatically.

#### **IIS (Windows Server)**
The `web.config` file in `public/` will be automatically copied to `dist/` during build. Make sure:
1. URL Rewrite module is installed on IIS
2. The `web.config` file is in your deployment directory

#### **GitHub Pages**
If using GitHub Pages, you may need to:
1. Set `base` in `vite.config.ts` to your repository name
2. Use HashRouter instead of BrowserRouter (not recommended, but works)

### After Configuration
1. **Rebuild your application:**
   ```bash
   npm run build
   ```

2. **Deploy the `dist/` folder** to your hosting platform

3. **Test by:**
   - Navigating to a route like `/dashboard`
   - Reloading the page (F5 or Ctrl+R)
   - The page should load correctly instead of showing 404

### Verification
After deployment, test these scenarios:
- ✅ Direct navigation to `/` works
- ✅ Direct navigation to `/dashboard` works
- ✅ Reloading `/dashboard` works (no 404)
- ✅ Reloading `/children` works (no 404)
- ✅ All other routes reload correctly

# HTTPS Deployment Steps for maystorfix.com

## Current Issue
- Frontend served over HTTPS: `https://maystorfix.com`
- Backend API using HTTP: `http://46.224.11.139:3000`
- Browser blocks mixed content (HTTPS → HTTP requests)

## Solution Overview
Use Nginx as reverse proxy to serve both frontend and backend over HTTPS on the same domain.

---

## Step 1: Update Frontend Environment Variable

**Already done locally** - `.env.production.local` updated to:
```env
NEXT_PUBLIC_API_URL=https://maystorfix.com/api/v1
NEXT_PUBLIC_WS_URL=wss://maystorfix.com
```

---

## Step 2: Rebuild Frontend

On your **local Windows machine**:

```powershell
cd d:\newtry1\Marketplace
npm run build
```

---

## Step 3: Upload New Build to Server

Upload the new `.next` folder to your server:

```powershell
# From d:\newtry1\Marketplace directory
scp -r .next root@46.224.11.139:/var/www/servicetextpro/marketplace/
```

---

## Step 4: Install SSL Certificate (If Not Already Done)

On your **server** (46.224.11.139):

```bash
# Install Certbot if not already installed
sudo apt update
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate for maystorfix.com
sudo certbot certonly --nginx -d maystorfix.com -d www.maystorfix.com

# Certificates will be saved to:
# /etc/letsencrypt/live/maystorfix.com/fullchain.pem
# /etc/letsencrypt/live/maystorfix.com/privkey.pem
```

---

## Step 5: Deploy Unified Nginx Configuration

On your **server**:

```bash
# Upload the new Nginx config
# (Upload nginx-maystorfix-unified.conf to server first)

# Copy to Nginx sites-available
sudo cp nginx-maystorfix-unified.conf /etc/nginx/sites-available/maystorfix

# Remove old configurations if they exist
sudo rm -f /etc/nginx/sites-enabled/servicetextpro-web
sudo rm -f /etc/nginx/sites-enabled/servicetextpro-api

# Enable new configuration
sudo ln -sf /etc/nginx/sites-available/maystorfix /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# If test passes, reload Nginx
sudo nginx -s reload
```

---

## Step 6: Restart PM2 Services

On your **server**:

```bash
# Restart frontend
pm2 restart servicetextpro-frontend

# Restart backend (if needed)
pm2 restart servicetextpro-backend

# Check status
pm2 status
pm2 logs
```

---

## Step 7: Verify Everything Works

1. **Check HTTPS redirect:**
   ```bash
   curl -I http://maystorfix.com
   # Should return: 301 redirect to https://maystorfix.com
   ```

2. **Check frontend loads:**
   - Visit: https://maystorfix.com
   - Should load without errors

3. **Check API endpoint:**
   ```bash
   curl https://maystorfix.com/api/v1/health
   # Should return backend health status
   ```

4. **Test login:**
   - Go to https://maystorfix.com/auth/login
   - Try to log in
   - Check browser console - should have NO mixed content errors

---

## Troubleshooting

### If SSL certificate doesn't exist:
```bash
# Check if certificate exists
sudo ls -la /etc/letsencrypt/live/maystorfix.com/

# If not, run certbot
sudo certbot certonly --nginx -d maystorfix.com -d www.maystorfix.com
```

### If Nginx test fails:
```bash
# Check Nginx error log
sudo tail -f /var/log/nginx/error.log

# Check configuration syntax
sudo nginx -t
```

### If API requests still fail:
```bash
# Check backend is running
pm2 status
pm2 logs servicetextpro-backend

# Check backend is listening on port 3000
sudo netstat -tlnp | grep 3000

# Test backend directly
curl http://localhost:3000/api/v1/health
```

### If frontend doesn't update:
```bash
# Clear Next.js cache
rm -rf /var/www/servicetextpro/marketplace/.next/cache

# Hard restart PM2
pm2 delete servicetextpro-frontend
pm2 start ecosystem.config.js --only servicetextpro-frontend
```

---

## Quick Deploy Script

Save this as `deploy-https.sh` on your server:

```bash
#!/bin/bash

echo "🚀 Deploying HTTPS configuration for maystorfix.com..."

# Copy Nginx config
sudo cp nginx-maystorfix-unified.conf /etc/nginx/sites-available/maystorfix

# Remove old configs
sudo rm -f /etc/nginx/sites-enabled/servicetextpro-web
sudo rm -f /etc/nginx/sites-enabled/servicetextpro-api

# Enable new config
sudo ln -sf /etc/nginx/sites-available/maystorfix /etc/nginx/sites-enabled/

# Test Nginx
echo "🧪 Testing Nginx configuration..."
sudo nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx config is valid"
    
    # Reload Nginx
    echo "🔄 Reloading Nginx..."
    sudo nginx -s reload
    
    # Restart PM2
    echo "🔄 Restarting PM2 services..."
    pm2 restart servicetextpro-frontend
    pm2 restart servicetextpro-backend
    
    echo "✅ Deployment complete!"
    echo "🌐 Visit: https://maystorfix.com"
else
    echo "❌ Nginx config test failed. Please check the configuration."
    exit 1
fi
```

Make it executable:
```bash
chmod +x deploy-https.sh
./deploy-https.sh
```

---

## Summary

**What This Does:**
1. ✅ All traffic uses HTTPS (secure)
2. ✅ Frontend and backend on same domain (no mixed content)
3. ✅ Nginx proxies `/api` → backend (port 3000)
4. ✅ Nginx proxies `/` → frontend (port 3002)
5. ✅ WebSocket support for real-time features
6. ✅ HTTP automatically redirects to HTTPS

**URLs After Deployment:**
- Frontend: `https://maystorfix.com`
- Backend API: `https://maystorfix.com/api/v1`
- WebSocket: `wss://maystorfix.com`

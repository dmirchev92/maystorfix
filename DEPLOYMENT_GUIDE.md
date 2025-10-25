# 🚀 Complete Deployment Guide: ServiceText Pro to Hetzner

This guide will walk you through deploying your ServiceText Pro application (Backend + Marketplace) to Hetzner with a custom domain.

---

## 📋 Prerequisites

Before starting, you need:

1. **Hetzner Account** - Sign up at https://www.hetzner.com/
2. **Domain Name** - Purchase from Namecheap, GoDaddy, or any registrar
3. **Your local code** - Ready to deploy from `D:/newtry1/`

---

## 🎯 Phase 1: Server Setup on Hetzner

### Step 1.1: Create a Hetzner Cloud Server

1. **Login to Hetzner Cloud Console**: https://console.hetzner.cloud/
2. **Create a new project**: "ServiceTextPro"
3. **Add a server**:
   - **Location**: Nuremberg, Germany (closest to Bulgaria)
   - **Image**: Ubuntu 22.04 LTS
   - **Type**: CX31 (4 vCPU, 8GB RAM, 160GB SSD) - €10.52/month
   - **Networking**: Enable IPv4 & IPv6
   - **SSH Key**: Create/upload your SSH key (or use password)
   - **Name**: `servicetextpro-main`

4. **Click "Create & Buy Now"**

5. **Note down**:
   - Server IP address (e.g., `95.217.123.456`)
   - Root password (if not using SSH key)

---

### Step 1.2: Connect to Your Server

**Windows (PowerShell):**
```powershell
ssh root@YOUR_SERVER_IP
```

**Enter password when prompted**

---

### Step 1.3: Initial Server Setup

Once connected, run these commands:

```bash
# Update system
apt update && apt upgrade -y

# Install essential tools
apt install -y curl wget git vim ufw fail2ban

# Create a non-root user
adduser servicetextpro
usermod -aG sudo servicetextpro

# Setup firewall
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# Switch to new user
su - servicetextpro
```

---

## 🔧 Phase 2: Install Required Software

### Step 2.1: Install Node.js 18+

```bash
# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version   # Should show 10.x.x
```

---

### Step 2.2: Install PostgreSQL

```bash
# Install PostgreSQL 15
sudo apt install -y postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql << EOF
CREATE DATABASE servicetext_pro;
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'YourStrongPassword123!';
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;
ALTER DATABASE servicetext_pro OWNER TO servicetextpro;
\q
EOF
```

---

### Step 2.3: Install Nginx (Web Server)

```bash
# Install Nginx
sudo apt install -y nginx

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Test - visit http://YOUR_SERVER_IP in browser
# You should see "Welcome to nginx!"
```

---

### Step 2.4: Install PM2 (Process Manager)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Setup PM2 to start on boot
pm2 startup
# Copy and run the command it outputs
```

---

## 🌐 Phase 3: Domain Configuration

### Step 3.1: Configure DNS Records

Go to your domain registrar (e.g., Namecheap) and add these DNS records:

**Example: If your domain is `servicetextpro.bg`**

| Type | Host | Value | TTL |
|------|------|-------|-----|
| A | @ | YOUR_SERVER_IP | 300 |
| A | www | YOUR_SERVER_IP | 300 |
| A | api | YOUR_SERVER_IP | 300 |

**Wait 5-30 minutes for DNS propagation**

Test with: `ping servicetextpro.bg`

---

### Step 3.2: Install SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d servicetextpro.bg -d www.servicetextpro.bg -d api.servicetextpro.bg

# Follow prompts:
# - Enter email
# - Agree to terms
# - Choose redirect HTTP to HTTPS: Yes

# Auto-renewal is set up automatically
```

---

## 📦 Phase 4: Deploy Backend

### Step 4.1: Create Backend Directory

```bash
# Create app directory
cd ~
mkdir -p apps/backend
cd apps/backend
```

---

### Step 4.2: Upload Backend Code

**On your Windows machine**, open PowerShell in `D:/newtry1/ServiceTextPro/backend/`:

```powershell
# Compress backend code (exclude node_modules)
$exclude = @('node_modules', 'dist', '.git', 'data')
Compress-Archive -Path * -DestinationPath backend.zip -Force

# Upload to server
scp backend.zip servicetextpro@YOUR_SERVER_IP:~/apps/backend/

# Or use WinSCP/FileZilla for GUI upload
```

**On the server:**

```bash
cd ~/apps/backend
unzip backend.zip
rm backend.zip

# Install dependencies
npm install

# Build TypeScript
npm run build
```

---

### Step 4.3: Create Production Environment File

```bash
cd ~/apps/backend
nano config/.env
```

**Paste this configuration** (replace values):

```env
# Application Configuration
NODE_ENV=production
PORT=3000
APP_VERSION=1.0.0
API_VERSION=v1
BASE_URL=https://api.servicetextpro.bg

# Security Configuration
JWT_SECRET=GENERATE_RANDOM_STRING_HERE_32_CHARS
JWT_REFRESH_SECRET=GENERATE_ANOTHER_RANDOM_STRING_32_CHARS
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=12

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
CORS_ENABLED=true
CORS_ORIGIN=https://servicetextpro.bg,https://www.servicetextpro.bg
CORS_CREDENTIALS=true

# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=servicetext_pro
POSTGRES_USER=servicetextpro
POSTGRES_PASSWORD=YourStrongPassword123!
POSTGRES_SSL=false
POSTGRES_MAX_CONNECTIONS=20

# SMS Security
SMS_DAILY_LIMIT=100
SMS_RATE_LIMIT_WINDOW=900000
SMS_RATE_LIMIT_MAX=10
SMS_ENABLE_MONITORING=true
SMS_SUSPICIOUS_THRESHOLD=30

# GDPR Configuration
GDPR_ENABLED=true
DPO_EMAIL=dpo@servicetextpro.bg
CONVERSATION_RETENTION_MONTHS=24
AUTO_DELETE_EXPIRED_DATA=true
ANONYMIZE_EXPIRED_DATA=true

# Bulgarian Localization
DEFAULT_CURRENCY=BGN
DEFAULT_LOCALE=bg-BG
DEFAULT_TIMEZONE=Europe/Sofia

# Logging
LOG_LEVEL=info
```

**Save**: `Ctrl+X`, then `Y`, then `Enter`

**Generate secure secrets:**

```bash
# Generate JWT secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output and paste as JWT_SECRET

node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output and paste as JWT_REFRESH_SECRET
```

---

### Step 4.4: Start Backend with PM2

```bash
cd ~/apps/backend

# Start backend
pm2 start dist/server.js --name backend

# Save PM2 configuration
pm2 save

# Check status
pm2 status

# View logs
pm2 logs backend
```

---

## 🌍 Phase 5: Deploy Marketplace (Frontend)

### Step 5.1: Create Marketplace Directory

```bash
cd ~/apps
mkdir marketplace
cd marketplace
```

---

### Step 5.2: Upload Marketplace Code

**On Windows**, in `D:/newtry1/Marketplace/`:

```powershell
# Compress marketplace code
$exclude = @('node_modules', '.next', '.git')
Compress-Archive -Path * -DestinationPath marketplace.zip -Force

# Upload to server
scp marketplace.zip servicetextpro@YOUR_SERVER_IP:~/apps/marketplace/
```

**On the server:**

```bash
cd ~/apps/marketplace
unzip marketplace.zip
rm marketplace.zip
```

---

### Step 5.3: Create Marketplace Environment File

```bash
cd ~/apps/marketplace
nano .env.production
```

**Paste:**

```env
NEXT_PUBLIC_API_URL=https://api.servicetextpro.bg/api/v1
NEXT_PUBLIC_SOCKET_URL=https://api.servicetextpro.bg
NODE_ENV=production
```

**Save**: `Ctrl+X`, `Y`, `Enter`

---

### Step 5.4: Build and Start Marketplace

```bash
cd ~/apps/marketplace

# Install dependencies
npm install

# Build Next.js app
npm run build

# Start with PM2
pm2 start npm --name marketplace -- start

# Save PM2 config
pm2 save

# Check status
pm2 status
```

---

## 🔧 Phase 6: Configure Nginx

### Step 6.1: Create Nginx Configuration

```bash
sudo nano /etc/nginx/sites-available/servicetextpro
```

**Paste this configuration:**

```nginx
# Backend API Server
server {
    listen 80;
    listen [::]:80;
    server_name api.servicetextpro.bg;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name api.servicetextpro.bg;

    # SSL Configuration (managed by Certbot)
    ssl_certificate /etc/letsencrypt/live/api.servicetextpro.bg/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.servicetextpro.bg/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Proxy to backend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support
    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

# Marketplace Frontend
server {
    listen 80;
    listen [::]:80;
    server_name servicetextpro.bg www.servicetextpro.bg;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name servicetextpro.bg www.servicetextpro.bg;

    # SSL Configuration (managed by Certbot)
    ssl_certificate /etc/letsencrypt/live/servicetextpro.bg/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/servicetextpro.bg/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Proxy to Next.js
    location / {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Save**: `Ctrl+X`, `Y`, `Enter`

---

### Step 6.2: Enable Site and Restart Nginx

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/servicetextpro /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

---

## ✅ Phase 7: Verification

### Step 7.1: Check All Services

```bash
# Check PM2 processes
pm2 status

# Should show:
# ┌─────┬────────────┬─────────┬─────────┐
# │ id  │ name       │ status  │ cpu     │
# ├─────┼────────────┼─────────┼─────────┤
# │ 0   │ backend    │ online  │ 0%      │
# │ 1   │ marketplace│ online  │ 0%      │
# └─────┴────────────┴─────────┴─────────┘

# Check Nginx
sudo systemctl status nginx

# Check PostgreSQL
sudo systemctl status postgresql
```

---

### Step 7.2: Test Your Application

**Open browser and visit:**

1. **Frontend**: https://servicetextpro.bg
   - Should load your marketplace homepage

2. **API Health**: https://api.servicetextpro.bg/health
   - Should return: `{"status":"ok"}`

3. **Test login/registration**

---

## 🔄 Phase 8: Code Updates & Deployment

### Create Deployment Script

**On server:**

```bash
nano ~/deploy.sh
```

**Paste:**

```bash
#!/bin/bash

echo "🚀 Deploying ServiceText Pro..."

# Backend deployment
echo "📦 Deploying Backend..."
cd ~/apps/backend
git pull origin main  # Or upload new code
npm install
npm run build
pm2 restart backend

# Marketplace deployment
echo "🌐 Deploying Marketplace..."
cd ~/apps/marketplace
git pull origin main  # Or upload new code
npm install
npm run build
pm2 restart marketplace

echo "✅ Deployment complete!"
pm2 status
```

**Make executable:**

```bash
chmod +x ~/deploy.sh
```

**To deploy updates:**

```bash
~/deploy.sh
```

---

## 📊 Phase 9: Monitoring & Maintenance

### View Logs

```bash
# Backend logs
pm2 logs backend

# Marketplace logs
pm2 logs marketplace

# Nginx access logs
sudo tail -f /var/log/nginx/access.log

# Nginx error logs
sudo tail -f /var/log/nginx/error.log
```

---

### Database Backup

```bash
# Create backup script
nano ~/backup-db.sh
```

**Paste:**

```bash
#!/bin/bash
BACKUP_DIR=~/backups
mkdir -p $BACKUP_DIR
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -U servicetextpro servicetext_pro > $BACKUP_DIR/db_backup_$DATE.sql
echo "✅ Backup created: db_backup_$DATE.sql"

# Keep only last 7 days
find $BACKUP_DIR -name "db_backup_*.sql" -mtime +7 -delete
```

**Make executable and schedule:**

```bash
chmod +x ~/backup-db.sh

# Run daily at 2 AM
crontab -e
# Add this line:
0 2 * * * /home/servicetextpro/backup-db.sh
```

---

## 🎯 Summary

**Your app is now live at:**
- 🌐 **Marketplace**: https://servicetextpro.bg
- 🔌 **API**: https://api.servicetextpro.bg
- 🔒 **SSL**: Enabled with auto-renewal

**Monthly Cost**: ~€10-15 (~$11-16)

**Next Steps:**
1. Test all features thoroughly
2. Set up monitoring (optional: UptimeRobot, Sentry)
3. Configure email service (SendGrid, etc.)
4. Add Google Analytics
5. Submit to Google Search Console

---

## 🆘 Troubleshooting

**Backend not starting:**
```bash
pm2 logs backend --lines 100
```

**Marketplace not loading:**
```bash
pm2 logs marketplace --lines 100
```

**SSL issues:**
```bash
sudo certbot renew --dry-run
```

**Database connection issues:**
```bash
sudo -u postgres psql
\l  # List databases
\du # List users
```

---

## 📞 Support

If you encounter issues, check:
1. PM2 logs: `pm2 logs`
2. Nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. System logs: `sudo journalctl -xe`

---

**🎉 Congratulations! Your ServiceText Pro is now deployed!**

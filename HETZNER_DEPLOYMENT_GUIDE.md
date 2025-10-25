# 🚀 ServiceTextPro - Hetzner Deployment Guide

Complete guide to deploy ServiceTextPro (Next.js + Node.js + PostgreSQL) on Hetzner Cloud VPS.

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Server Setup](#server-setup)
3. [Software Installation](#software-installation)
4. [Database Configuration](#database-configuration)
5. [Backend Deployment](#backend-deployment)
6. [Frontend Deployment](#frontend-deployment)
7. [Nginx Configuration](#nginx-configuration)
8. [SSL Setup](#ssl-setup)
9. [Process Management](#process-management)
10. [Monitoring & Maintenance](#monitoring--maintenance)

---

## 🎯 Prerequisites

### 1. Hetzner Account
- Sign up at https://www.hetzner.com/cloud
- Add payment method
- Generate SSH key pair (if you don't have one)

### 2. Domain Name (Recommended)
- Purchase domain from any registrar
- You'll need to point DNS to your server IP
- Example: `servicetextpro.com` or `yourdomain.com`

### 3. Local Requirements
- Git installed
- SSH client
- Your project code ready

---

## 🖥️ Server Setup

### Step 1: Create Hetzner VPS

1. **Login to Hetzner Cloud Console**
   - Go to https://console.hetzner.cloud/

2. **Create New Project**
   - Click "New Project"
   - Name: "ServiceTextPro"

3. **Create Server**
   - Click "Add Server"
   - **Location**: Choose closest to your users (e.g., Falkenstein, Germany for Bulgaria)
   - **Image**: Ubuntu 22.04 LTS
   - **Type**: 
     - **Recommended**: CPX21 (3 vCPU, 4GB RAM) - €8.21/month
     - **Minimum**: CPX11 (2 vCPU, 2GB RAM) - €4.51/month
     - **Production**: CPX31 (4 vCPU, 8GB RAM) - €15.73/month
   - **Volume**: None (optional for backups later)
   - **Network**: Default
   - **SSH Keys**: Add your public SSH key
   - **Name**: servicetextpro-server

4. **Note Your Server IP**
   - After creation, note the IPv4 address (e.g., `95.217.123.45`)

### Step 2: Initial Server Connection

```bash
# Connect to your server (replace with your IP)
ssh root@YOUR_SERVER_IP

# Update system packages
apt update && apt upgrade -y

# Set timezone (adjust for Bulgaria)
timedatectl set-timezone Europe/Sofia

# Create swap file (recommended for servers with <4GB RAM)
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' | tee -a /etc/fstab
```

### Step 3: Create Non-Root User

```bash
# Create deployment user
adduser deploy
usermod -aG sudo deploy

# Setup SSH for deploy user
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# Test connection (from your local machine)
ssh deploy@YOUR_SERVER_IP
```

---

## 📦 Software Installation

### Step 1: Install Node.js (v18 LTS)

```bash
# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v18.x.x
npm --version   # Should show 8.x.x or higher

# Install PM2 globally
sudo npm install -g pm2
```

### Step 2: Install PostgreSQL

```bash
# Install PostgreSQL 14
sudo apt install -y postgresql postgresql-contrib

# Start and enable PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify installation
sudo systemctl status postgresql
```

### Step 3: Install Nginx

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Allow through firewall
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
```

### Step 4: Install Git & Build Tools

```bash
# Install Git
sudo apt install -y git

# Install build essentials (for native npm modules)
sudo apt install -y build-essential
```

---

## 🗄️ Database Configuration

### Step 1: Create PostgreSQL Database & User

```bash
# Switch to postgres user
sudo -u postgres psql

# Run these commands in PostgreSQL prompt:
```

```sql
-- Create database
CREATE DATABASE servicetext_pro;

-- Create user with password
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'YOUR_STRONG_PASSWORD_HERE';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;

-- Grant schema privileges
\c servicetext_pro
GRANT ALL ON SCHEMA public TO servicetextpro;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO servicetextpro;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO servicetextpro;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO servicetextpro;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO servicetextpro;

-- Exit PostgreSQL
\q
```

### Step 2: Configure PostgreSQL for Remote Access (Optional)

```bash
# Edit PostgreSQL config
sudo nano /etc/postgresql/14/main/postgresql.conf

# Find and modify:
listen_addresses = 'localhost'  # Keep as localhost for security

# Edit pg_hba.conf
sudo nano /etc/postgresql/14/main/pg_hba.conf

# Add this line (for local connections):
local   all             servicetextpro                          md5

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### Step 3: Test Database Connection

```bash
# Test connection
psql -U servicetextpro -d servicetext_pro -h localhost

# If successful, you'll see:
# servicetext_pro=>

# Exit with \q
```

---

## 🔧 Backend Deployment

### Step 1: Clone Repository

```bash
# Create app directory
sudo mkdir -p /var/www/servicetextpro
sudo chown deploy:deploy /var/www/servicetextpro

# Clone your repository
cd /var/www/servicetextpro
git clone YOUR_REPOSITORY_URL .

# Or upload via SCP if not using Git:
# From your local machine:
# scp -r d:\newtry1\ServiceTextPro\backend deploy@YOUR_SERVER_IP:/var/www/servicetextpro/
# scp -r d:\newtry1\Marketplace deploy@YOUR_SERVER_IP:/var/www/servicetextpro/
```

### Step 2: Setup Backend Environment

```bash
cd /var/www/servicetextpro/backend

# Create production .env file
nano .env
```

Paste this configuration (modify values):

```env
# Environment Configuration
NODE_ENV=production

# Server
PORT=3000

# Database Configuration
DB_TYPE=postgresql

# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=servicetext_pro
POSTGRES_USER=servicetextpro
POSTGRES_PASSWORD=YOUR_STRONG_PASSWORD_HERE

# JWT Configuration (CHANGE THESE!)
JWT_SECRET=GENERATE_RANDOM_SECRET_HERE_MIN_32_CHARS
JWT_REFRESH_SECRET=GENERATE_ANOTHER_RANDOM_SECRET_HERE_MIN_32_CHARS
JWT_EXPIRATION=24h
JWT_REFRESH_EXPIRATION=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS (Add your domain)
CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_DIR=./uploads
```

**Generate secure secrets:**
```bash
# Generate JWT secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output for JWT_SECRET

node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output for JWT_REFRESH_SECRET
```

### Step 3: Install Dependencies & Build

```bash
cd /var/www/servicetextpro/backend

# Install dependencies
npm install --production

# Build TypeScript
npm run build

# Create uploads directory
mkdir -p uploads
chmod 755 uploads
```

### Step 4: Import Database Schema

```bash
# If you have a database dump:
psql -U servicetextpro -d servicetext_pro -h localhost < database_dump.sql

# Or run migration scripts if available:
# node scripts/migrate.js
```

### Step 5: Test Backend

```bash
# Test run
npm start

# Should see: "Server running on port 3000"
# Press Ctrl+C to stop

# Test API endpoint
curl http://localhost:3000/api/v1/health
# Should return: {"status":"ok"}
```

---

## 🎨 Frontend Deployment

### Step 1: Setup Frontend Environment

```bash
cd /var/www/servicetextpro/Marketplace

# Create production .env.local file
nano .env.local
```

Paste this configuration:

```env
# API Configuration
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com

# Or if using same domain with /api path:
# NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1
# NEXT_PUBLIC_WS_URL=wss://yourdomain.com

# App Configuration
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

### Step 2: Install Dependencies & Build

```bash
cd /var/www/servicetextpro/Marketplace

# Install dependencies
npm install

# Build for production
npm run build

# This creates optimized production build in .next folder
```

### Step 3: Test Frontend

```bash
# Test production build
npm start

# Should see: "ready - started server on 0.0.0.0:3002"
# Press Ctrl+C to stop
```

---

## 🌐 Nginx Configuration

### Step 1: Create Nginx Config for Backend

```bash
sudo nano /etc/nginx/sites-available/servicetextpro-api
```

Paste this configuration:

```nginx
# Backend API Server
server {
    listen 80;
    server_name api.yourdomain.com;  # Change to your domain

    # Increase body size for file uploads
    client_max_body_size 10M;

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
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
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
```

### Step 2: Create Nginx Config for Frontend

```bash
sudo nano /etc/nginx/sites-available/servicetextpro-web
```

Paste this configuration:

```nginx
# Frontend Web Server
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;  # Change to your domain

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

### Step 3: Enable Sites

```bash
# Enable backend
sudo ln -s /etc/nginx/sites-available/servicetextpro-api /etc/nginx/sites-enabled/

# Enable frontend
sudo ln -s /etc/nginx/sites-available/servicetextpro-web /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## 🔒 SSL Setup (Let's Encrypt)

### Step 1: Install Certbot

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx
```

### Step 2: Configure DNS

Before running Certbot, configure your domain DNS:

1. Go to your domain registrar
2. Add A records:
   - `yourdomain.com` → `YOUR_SERVER_IP`
   - `www.yourdomain.com` → `YOUR_SERVER_IP`
   - `api.yourdomain.com` → `YOUR_SERVER_IP`

3. Wait for DNS propagation (5-30 minutes)
4. Test: `ping yourdomain.com`

### Step 3: Obtain SSL Certificates

```bash
# Get certificate for main domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Get certificate for API subdomain
sudo certbot --nginx -d api.yourdomain.com

# Follow prompts:
# - Enter email address
# - Agree to terms
# - Choose redirect HTTP to HTTPS (recommended)
```

### Step 4: Test Auto-Renewal

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot automatically sets up auto-renewal via systemd timer
```

---

## ⚙️ Process Management with PM2

### Step 1: Create PM2 Ecosystem File

```bash
cd /var/www/servicetextpro
nano ecosystem.config.js
```

Paste this configuration:

```javascript
module.exports = {
  apps: [
    {
      name: 'servicetextpro-backend',
      cwd: '/var/www/servicetextpro/backend',
      script: 'dist/server.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: '/var/www/servicetextpro/logs/backend-error.log',
      out_file: '/var/www/servicetextpro/logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '500M',
      watch: false
    },
    {
      name: 'servicetextpro-frontend',
      cwd: '/var/www/servicetextpro/Marketplace',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3002',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3002
      },
      error_file: '/var/www/servicetextpro/logs/frontend-error.log',
      out_file: '/var/www/servicetextpro/logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '1G',
      watch: false
    }
  ]
};
```

### Step 2: Create Logs Directory

```bash
mkdir -p /var/www/servicetextpro/logs
```

### Step 3: Start Applications with PM2

```bash
cd /var/www/servicetextpro

# Start all apps
pm2 start ecosystem.config.js

# Check status
pm2 status

# View logs
pm2 logs

# Monitor
pm2 monit
```

### Step 4: Setup PM2 Startup Script

```bash
# Generate startup script
pm2 startup systemd

# This will output a command like:
# sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u deploy --hp /home/deploy
# Copy and run that command

# Save PM2 process list
pm2 save

# Test reboot
sudo reboot

# After reboot, SSH back and check:
pm2 status
# Apps should be running automatically
```

---

## 📊 Monitoring & Maintenance

### PM2 Commands

```bash
# View status
pm2 status

# View logs
pm2 logs
pm2 logs servicetextpro-backend
pm2 logs servicetextpro-frontend

# Restart apps
pm2 restart all
pm2 restart servicetextpro-backend

# Stop apps
pm2 stop all

# Delete apps
pm2 delete all

# Monitor resources
pm2 monit
```

### Database Backup

```bash
# Create backup script
nano /home/deploy/backup-db.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/home/deploy/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
pg_dump -U servicetextpro -h localhost servicetext_pro > $BACKUP_DIR/db_backup_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "db_backup_*.sql" -mtime +7 -delete

echo "Backup completed: db_backup_$DATE.sql"
```

```bash
# Make executable
chmod +x /home/deploy/backup-db.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add line:
0 2 * * * /home/deploy/backup-db.sh
```

### Update Deployment

```bash
# Create update script
nano /home/deploy/update-app.sh
```

```bash
#!/bin/bash
cd /var/www/servicetextpro

# Pull latest code
git pull origin main

# Update backend
cd backend
npm install --production
npm run build
pm2 restart servicetextpro-backend

# Update frontend
cd ../Marketplace
npm install
npm run build
pm2 restart servicetextpro-frontend

echo "Deployment updated successfully!"
```

```bash
# Make executable
chmod +x /home/deploy/update-app.sh

# Run when needed
./update-app.sh
```

### System Monitoring

```bash
# Install htop for resource monitoring
sudo apt install -y htop

# Monitor system
htop

# Check disk space
df -h

# Check memory
free -h

# Check Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Check PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

---

## 🎉 Deployment Checklist

- [ ] Hetzner VPS created and accessible
- [ ] Non-root user created
- [ ] Node.js 18 installed
- [ ] PostgreSQL installed and configured
- [ ] Nginx installed
- [ ] Database created and user configured
- [ ] Backend code deployed and built
- [ ] Frontend code deployed and built
- [ ] Environment variables configured
- [ ] Nginx configs created and enabled
- [ ] DNS records configured
- [ ] SSL certificates obtained
- [ ] PM2 configured and apps running
- [ ] PM2 startup script configured
- [ ] Firewall configured
- [ ] Database backup script created
- [ ] Application accessible via domain
- [ ] HTTPS working correctly
- [ ] WebSocket connections working
- [ ] File uploads working

---

## 🆘 Troubleshooting

### Backend not starting
```bash
# Check logs
pm2 logs servicetextpro-backend

# Check if port is in use
sudo lsof -i :3000

# Test manually
cd /var/www/servicetextpro/backend
npm start
```

### Frontend not starting
```bash
# Check logs
pm2 logs servicetextpro-frontend

# Check build
cd /var/www/servicetextpro/Marketplace
npm run build

# Test manually
npm start
```

### Database connection issues
```bash
# Test connection
psql -U servicetextpro -d servicetext_pro -h localhost

# Check PostgreSQL status
sudo systemctl status postgresql

# Check logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

### Nginx issues
```bash
# Test config
sudo nginx -t

# Check status
sudo systemctl status nginx

# Check logs
sudo tail -f /var/log/nginx/error.log
```

### SSL certificate issues
```bash
# Check certificate status
sudo certbot certificates

# Renew manually
sudo certbot renew

# Check Nginx SSL config
sudo nano /etc/nginx/sites-available/servicetextpro-web
```

---

## 📞 Support

For issues specific to:
- **Hetzner**: https://docs.hetzner.com/
- **Let's Encrypt**: https://letsencrypt.org/docs/
- **PM2**: https://pm2.keymetrics.io/docs/
- **Nginx**: https://nginx.org/en/docs/

---

## 🎯 Next Steps

1. **Set up monitoring**: Consider Uptime Robot or similar
2. **Configure backups**: Hetzner Volumes or external backup service
3. **Set up CI/CD**: GitHub Actions for automated deployments
4. **Performance optimization**: Redis caching, CDN for static assets
5. **Security hardening**: Fail2ban, regular security updates

---

**Deployment completed! Your ServiceTextPro application should now be live! 🚀**

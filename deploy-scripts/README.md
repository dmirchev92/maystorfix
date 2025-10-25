# 🚀 ServiceTextPro Deployment Scripts

This directory contains automated scripts to help deploy ServiceTextPro to Hetzner Cloud VPS.

## 📁 Files Overview

### Configuration Files
- **`ecosystem.config.js`** - PM2 process manager configuration for both backend and frontend
- **`nginx-backend.conf`** - Nginx reverse proxy configuration for backend API
- **`nginx-frontend.conf`** - Nginx reverse proxy configuration for frontend web app

### Setup Scripts
- **`setup-server.sh`** - Initial server setup (Node.js, PostgreSQL, Nginx, etc.)
- **`setup-database.sh`** - PostgreSQL database and user creation
- **`backup-db.sh`** - Database backup script with automatic cleanup
- **`update-app.sh`** - Application update and deployment script

## 🎯 Quick Start Guide

### 1. Initial Server Setup

After creating your Hetzner VPS, run the server setup script:

```bash
# SSH into your server as root
ssh root@YOUR_SERVER_IP

# Download and run setup script
wget https://raw.githubusercontent.com/YOUR_REPO/deploy-scripts/setup-server.sh
chmod +x setup-server.sh
sudo bash setup-server.sh
```

Or manually upload and run:

```bash
# From your local machine
scp deploy-scripts/setup-server.sh root@YOUR_SERVER_IP:/root/
ssh root@YOUR_SERVER_IP
chmod +x setup-server.sh
sudo bash setup-server.sh
```

### 2. Database Setup

```bash
# Upload database setup script
scp deploy-scripts/setup-database.sh root@YOUR_SERVER_IP:/root/
ssh root@YOUR_SERVER_IP

# Run database setup
chmod +x setup-database.sh
sudo bash setup-database.sh

# Follow prompts to set database password
```

### 3. Deploy Application Code

```bash
# Switch to deploy user
su - deploy

# Clone repository
cd /var/www/servicetextpro
git clone YOUR_REPOSITORY_URL .

# Or upload code manually from local machine:
# scp -r ServiceTextPro/backend deploy@YOUR_SERVER_IP:/var/www/servicetextpro/
# scp -r Marketplace deploy@YOUR_SERVER_IP:/var/www/servicetextpro/
```

### 4. Configure Environment Variables

```bash
# Backend environment
cd /var/www/servicetextpro/backend
nano .env
# Copy from backend/.env.production.example and update values

# Frontend environment
cd /var/www/servicetextpro/Marketplace
nano .env.local
# Copy from Marketplace/.env.production.example and update values
```

### 5. Build and Start Applications

```bash
# Build backend
cd /var/www/servicetextpro/backend
npm install --production
npm run build

# Build frontend
cd /var/www/servicetextpro/Marketplace
npm install
npm run build

# Copy PM2 ecosystem config
cp /var/www/servicetextpro/ecosystem.config.js /var/www/servicetextpro/

# Start with PM2
cd /var/www/servicetextpro
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd
# Run the command that PM2 outputs
```

### 6. Configure Nginx

```bash
# Copy Nginx configurations
sudo cp /var/www/servicetextpro/deploy-scripts/nginx-backend.conf /etc/nginx/sites-available/servicetextpro-api
sudo cp /var/www/servicetextpro/deploy-scripts/nginx-frontend.conf /etc/nginx/sites-available/servicetextpro-web

# Edit configurations to update domain names
sudo nano /etc/nginx/sites-available/servicetextpro-api
# Change: server_name api.yourdomain.com;

sudo nano /etc/nginx/sites-available/servicetextpro-web
# Change: server_name yourdomain.com www.yourdomain.com;

# Enable sites
sudo ln -s /etc/nginx/sites-available/servicetextpro-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/servicetextpro-web /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 7. Setup SSL Certificates

```bash
# Obtain SSL for main domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Obtain SSL for API subdomain
sudo certbot --nginx -d api.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### 8. Setup Automated Backups

```bash
# Copy backup script
cp /var/www/servicetextpro/deploy-scripts/backup-db.sh /home/deploy/
chmod +x /home/deploy/backup-db.sh

# Test backup
/home/deploy/backup-db.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add line:
0 2 * * * /home/deploy/backup-db.sh
```

### 9. Setup Update Script

```bash
# Copy update script
cp /var/www/servicetextpro/deploy-scripts/update-app.sh /home/deploy/
chmod +x /home/deploy/update-app.sh

# Use when deploying updates
/home/deploy/update-app.sh
```

## 📝 Script Details

### setup-server.sh

**Purpose:** Automates initial server setup

**What it does:**
- Updates system packages
- Sets timezone to Europe/Sofia
- Creates 2GB swap file
- Creates `deploy` user with sudo access
- Installs Node.js 18
- Installs PM2
- Installs PostgreSQL
- Installs Nginx
- Installs Git and build tools
- Installs Certbot for SSL
- Configures firewall
- Creates necessary directories

**Usage:**
```bash
sudo bash setup-server.sh
```

### setup-database.sh

**Purpose:** Creates PostgreSQL database and user

**What it does:**
- Prompts for secure password
- Creates `servicetext_pro` database
- Creates `servicetextpro` user
- Grants all necessary privileges
- Tests database connection

**Usage:**
```bash
sudo bash setup-database.sh
```

### backup-db.sh

**Purpose:** Automated database backups

**What it does:**
- Creates timestamped database dump
- Compresses backup with gzip
- Removes backups older than 7 days
- Shows backup size and recent backups

**Usage:**
```bash
# Manual backup
/home/deploy/backup-db.sh

# Automated via cron (daily at 2 AM)
0 2 * * * /home/deploy/backup-db.sh
```

### update-app.sh

**Purpose:** Deploy application updates

**What it does:**
- Creates database backup before update
- Pulls latest code from Git
- Installs backend dependencies
- Builds backend TypeScript
- Installs frontend dependencies
- Builds frontend Next.js app
- Restarts both services with PM2
- Shows application status and logs

**Usage:**
```bash
/home/deploy/update-app.sh
```

## 🔧 Configuration Files

### ecosystem.config.js

PM2 configuration for process management:

- **Backend:** 2 instances in cluster mode, 500MB memory limit
- **Frontend:** 1 instance in fork mode, 1GB memory limit
- Auto-restart on crashes
- Log rotation and management
- Graceful shutdown handling

### nginx-backend.conf

Nginx configuration for backend API:

- Reverse proxy to localhost:3000
- WebSocket support for Socket.IO
- 10MB file upload limit
- Security headers
- Proper timeouts
- Access and error logging

### nginx-frontend.conf

Nginx configuration for frontend:

- Reverse proxy to localhost:3002
- Gzip compression
- Static file caching
- Security headers
- Access and error logging

## 📊 Monitoring Commands

```bash
# PM2 status
pm2 status

# View logs
pm2 logs
pm2 logs servicetextpro-backend
pm2 logs servicetextpro-frontend

# Monitor resources
pm2 monit

# Restart services
pm2 restart all
pm2 restart servicetextpro-backend
pm2 restart servicetextpro-frontend

# Check Nginx status
sudo systemctl status nginx

# Check PostgreSQL status
sudo systemctl status postgresql

# View Nginx logs
sudo tail -f /var/log/nginx/servicetextpro-web-access.log
sudo tail -f /var/log/nginx/servicetextpro-api-access.log

# Check disk space
df -h

# Check memory
free -h

# System resources
htop
```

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

# Test build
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

# View logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

### Nginx issues

```bash
# Test configuration
sudo nginx -t

# Check status
sudo systemctl status nginx

# View error logs
sudo tail -f /var/log/nginx/error.log
```

## 🔐 Security Checklist

- [ ] Change default SSH port (optional)
- [ ] Disable root SSH login
- [ ] Use SSH keys only (disable password auth)
- [ ] Configure firewall (UFW)
- [ ] Install fail2ban
- [ ] Use strong database passwords
- [ ] Generate unique JWT secrets
- [ ] Enable SSL/HTTPS
- [ ] Regular security updates
- [ ] Monitor logs for suspicious activity

## 📚 Additional Resources

- [Hetzner Cloud Docs](https://docs.hetzner.com/cloud/)
- [PM2 Documentation](https://pm2.keymetrics.io/docs/)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Let's Encrypt Documentation](https://letsencrypt.org/docs/)

## 🎉 Deployment Complete!

After following all steps, your ServiceTextPro application should be:

- ✅ Running on Hetzner Cloud VPS
- ✅ Accessible via your domain with HTTPS
- ✅ Managed by PM2 with auto-restart
- ✅ Backed up daily
- ✅ Ready for production use

For updates, simply run: `/home/deploy/update-app.sh`

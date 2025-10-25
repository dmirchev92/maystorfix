# 🚀 Quick Start Deployment - FixItNow.net

## ✅ What You've Done
- ✅ Registered domain: **fixitnow.net**
- ✅ Hetzner hosting account ready

## 📋 Next Steps

### **Step 1: Create Hetzner VPS** (5 minutes)

1. Go to Hetzner Cloud Console: https://console.hetzner.cloud/
2. Click **"Add Server"**
3. Configure:
   - **Location**: Falkenstein, Germany
   - **Image**: Ubuntu 22.04 LTS
   - **Type**: CPX21 (3 vCPU, 4GB RAM) - €8.21/month
   - **SSH Keys**: Add your public SSH key
   - **Name**: fixitnow-server
4. Click **"Create & Buy now"**
5. **Note your server IP** (e.g., 95.217.123.45)

### **Step 2: Configure DNS** (5 minutes)

In Hetzner DNS settings for fixitnow.net:

1. Add these **A Records**:
   ```
   Record Type: A
   Name: @
   Value: YOUR_SERVER_IP
   TTL: 3600

   Record Type: A
   Name: www
   Value: YOUR_SERVER_IP
   TTL: 3600

   Record Type: A
   Name: api
   Value: YOUR_SERVER_IP
   TTL: 3600
   ```

2. Wait 5-30 minutes for DNS propagation
3. Test: Open Command Prompt and run: `ping fixitnow.net`

### **Step 3: Upload Deployment Scripts** (2 minutes)

From your local machine (Windows PowerShell):

```powershell
# Navigate to your project
cd D:\newtry1

# Upload scripts to server (replace YOUR_SERVER_IP)
scp deploy-scripts\setup-server.sh root@YOUR_SERVER_IP:/root/
scp deploy-scripts\setup-database.sh root@YOUR_SERVER_IP:/root/
scp deploy-scripts\backup-db.sh root@YOUR_SERVER_IP:/root/
scp deploy-scripts\update-app.sh root@YOUR_SERVER_IP:/root/
scp deploy-scripts\nginx-backend.conf root@YOUR_SERVER_IP:/root/
scp deploy-scripts\nginx-frontend.conf root@YOUR_SERVER_IP:/root/
scp ecosystem.config.js root@YOUR_SERVER_IP:/root/
```

### **Step 4: Run Server Setup** (10 minutes)

SSH into your server:

```bash
# Connect to server
ssh root@YOUR_SERVER_IP

# Run automated setup
chmod +x setup-server.sh
sudo bash setup-server.sh
```

This installs:
- ✅ Node.js 18
- ✅ PostgreSQL
- ✅ Nginx
- ✅ PM2
- ✅ Certbot (SSL)
- ✅ Git & build tools

### **Step 5: Setup Database** (3 minutes)

```bash
# Still on the server
chmod +x setup-database.sh
sudo bash setup-database.sh

# Enter a strong password when prompted
# SAVE THIS PASSWORD - you'll need it later!
```

### **Step 6: Upload Your Application Code** (5 minutes)

**Option A: From Local Machine (Recommended)**

```powershell
# From Windows PowerShell on your local machine
cd D:\newtry1

# Upload backend
scp -r ServiceTextPro\backend root@YOUR_SERVER_IP:/var/www/servicetextpro/

# Upload frontend
scp -r Marketplace root@YOUR_SERVER_IP:/var/www/servicetextpro/

# Upload ecosystem config
scp ecosystem.config.js root@YOUR_SERVER_IP:/var/www/servicetextpro/
```

**Option B: Using Git (if you have a repository)**

```bash
# On the server
cd /var/www/servicetextpro
git clone YOUR_REPOSITORY_URL .
```

### **Step 7: Configure Environment Variables** (5 minutes)

On the server:

```bash
# Backend environment
cd /var/www/servicetextpro/backend
cp .env.production.example .env
nano .env
```

**Update these values in .env:**
```env
POSTGRES_PASSWORD=YOUR_DATABASE_PASSWORD_FROM_STEP5

# Generate JWT secrets (run these commands):
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to JWT_SECRET

node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to JWT_REFRESH_SECRET
```

Save and exit (Ctrl+X, Y, Enter)

```bash
# Frontend environment
cd /var/www/servicetextpro/Marketplace
cp .env.production.example .env.local
nano .env.local
```

The domain is already configured! Just verify it looks correct. Save and exit.

### **Step 8: Build Applications** (10 minutes)

```bash
# Build backend
cd /var/www/servicetextpro/backend
npm install --production
npm run build

# Build frontend
cd /var/www/servicetextpro/Marketplace
npm install
npm run build
```

### **Step 9: Configure Nginx** (3 minutes)

```bash
# Copy Nginx configs
sudo cp /root/nginx-backend.conf /etc/nginx/sites-available/fixitnow-api
sudo cp /root/nginx-frontend.conf /etc/nginx/sites-available/fixitnow-web

# Enable sites
sudo ln -s /etc/nginx/sites-available/fixitnow-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/fixitnow-web /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### **Step 10: Start Applications with PM2** (2 minutes)

```bash
# Start apps
cd /var/www/servicetextpro
pm2 start ecosystem.config.js

# Check status
pm2 status

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd
# Run the command that PM2 outputs (copy and paste it)
```

### **Step 11: Setup SSL Certificates** (5 minutes)

```bash
# Get SSL for main domain
sudo certbot --nginx -d fixitnow.net -d www.fixitnow.net

# Get SSL for API subdomain
sudo certbot --nginx -d api.fixitnow.net

# Follow prompts:
# - Enter email address
# - Agree to terms
# - Choose redirect HTTP to HTTPS (recommended)
```

### **Step 12: Setup Automated Backups** (2 minutes)

```bash
# Copy backup script
cp /root/backup-db.sh /home/deploy/
chmod +x /home/deploy/backup-db.sh

# Test backup
/home/deploy/backup-db.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Press 'i' to insert, then add this line:
0 2 * * * /home/deploy/backup-db.sh
# Press Esc, then type :wq and press Enter
```

---

## 🎉 Deployment Complete!

Your application should now be live at:
- **Frontend**: https://fixitnow.net
- **API**: https://api.fixitnow.net
- **Admin**: https://fixitnow.net/dashboard

## 📊 Useful Commands

```bash
# Check application status
pm2 status

# View logs
pm2 logs

# Monitor resources
pm2 monit

# Restart applications
pm2 restart all

# Check Nginx status
sudo systemctl status nginx

# View Nginx logs
sudo tail -f /var/log/nginx/fixitnow-web-access.log
sudo tail -f /var/log/nginx/fixitnow-api-access.log
```

## 🔄 Deploying Updates

When you make changes to your code:

```bash
# On the server
/home/deploy/update-app.sh
```

This script will:
1. Backup database
2. Pull latest code
3. Build backend
4. Build frontend
5. Restart applications

---

## 🆘 Troubleshooting

### Application not starting?
```bash
pm2 logs
# Check for errors
```

### Can't connect to database?
```bash
psql -U servicetextpro -d servicetext_pro -h localhost
# Test connection
```

### Nginx errors?
```bash
sudo nginx -t
sudo tail -f /var/log/nginx/error.log
```

### SSL certificate issues?
```bash
sudo certbot certificates
sudo certbot renew
```

---

## 📞 Need Help?

- Check the full deployment guide: `HETZNER_DEPLOYMENT_GUIDE.md`
- Check scripts documentation: `deploy-scripts/README.md`
- Hetzner Docs: https://docs.hetzner.com/

---

**Total Setup Time: ~60 minutes**

Good luck with your deployment! 🚀

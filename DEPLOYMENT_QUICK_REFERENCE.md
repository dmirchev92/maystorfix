# 🚀 Deployment Quick Reference Card

## 📋 Server Information

**Provider**: Hetzner Cloud  
**Server Type**: CX31 (4 vCPU, 8GB RAM)  
**Cost**: ~€10/month (~$11/month)  
**OS**: Ubuntu 22.04 LTS  
**IP**: `YOUR_SERVER_IP`  
**Domain**: `servicetextpro.bg` (example)

---

## 🔑 SSH Access

```bash
ssh servicetextpro@YOUR_SERVER_IP
```

---

## 📂 Directory Structure

```
/home/servicetextpro/
├── apps/
│   ├── backend/          # Node.js backend
│   │   ├── dist/         # Compiled TypeScript
│   │   ├── config/       # Environment files
│   │   └── data/         # SQLite database
│   └── marketplace/      # Next.js frontend
│       ├── .next/        # Built files
│       └── .env.production
├── backups/              # Database backups
└── deploy.sh             # Deployment script
```

---

## 🎯 Essential Commands

### PM2 Process Management

```bash
# View all processes
pm2 status

# View logs
pm2 logs                    # All logs
pm2 logs backend            # Backend only
pm2 logs marketplace        # Marketplace only

# Restart services
pm2 restart backend
pm2 restart marketplace
pm2 restart all

# Stop services
pm2 stop backend
pm2 stop marketplace

# Delete process
pm2 delete backend

# Save PM2 configuration
pm2 save

# Monitor in real-time
pm2 monit
```

---

### Nginx Commands

```bash
# Test configuration
sudo nginx -t

# Reload configuration
sudo systemctl reload nginx

# Restart Nginx
sudo systemctl restart nginx

# View status
sudo systemctl status nginx

# View logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

---

### PostgreSQL Commands

```bash
# Connect to database
sudo -u postgres psql servicetext_pro

# Inside psql:
\dt                         # List tables
\d table_name              # Describe table
\l                         # List databases
\du                        # List users
\q                         # Quit

# Backup database
pg_dump -U servicetextpro servicetext_pro > backup.sql

# Restore database
psql -U servicetextpro servicetext_pro < backup.sql
```

---

### SSL Certificate Management

```bash
# Renew certificates (auto-renewed, but manual check)
sudo certbot renew

# Test renewal
sudo certbot renew --dry-run

# List certificates
sudo certbot certificates

# Force renew specific domain
sudo certbot renew --cert-name servicetextpro.bg --force-renewal
```

---

## 🔄 Deployment Workflow

### Quick Update (Code Changes)

```bash
# 1. SSH to server
ssh servicetextpro@YOUR_SERVER_IP

# 2. Run deployment script
~/deploy.sh

# 3. Check status
pm2 status
```

---

### Manual Deployment

**Backend:**
```bash
cd ~/apps/backend
# Upload new code (via SCP or git pull)
npm install
npm run build
pm2 restart backend
pm2 logs backend
```

**Marketplace:**
```bash
cd ~/apps/marketplace
# Upload new code (via SCP or git pull)
npm install
npm run build
pm2 restart marketplace
pm2 logs marketplace
```

---

## 🔍 Troubleshooting

### Backend Not Starting

```bash
# Check logs
pm2 logs backend --lines 100

# Check if port is in use
sudo lsof -i :3000

# Restart backend
pm2 restart backend

# Check environment file
cat ~/apps/backend/config/.env
```

---

### Marketplace Not Loading

```bash
# Check logs
pm2 logs marketplace --lines 100

# Check build
cd ~/apps/marketplace
npm run build

# Check port
sudo lsof -i :3002

# Restart
pm2 restart marketplace
```

---

### Database Connection Issues

```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Test connection
psql -U servicetextpro -d servicetext_pro -h localhost

# Check PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-15-main.log
```

---

### SSL Certificate Issues

```bash
# Check certificate status
sudo certbot certificates

# Test renewal
sudo certbot renew --dry-run

# Force renew
sudo certbot renew --force-renewal

# Restart Nginx after renewal
sudo systemctl restart nginx
```

---

### High Memory Usage

```bash
# Check memory
free -h

# Check process memory
pm2 monit

# Restart services to free memory
pm2 restart all
```

---

## 📊 Monitoring Commands

### System Resources

```bash
# CPU and memory usage
htop

# Disk usage
df -h

# Disk usage by directory
du -sh ~/apps/*

# Network connections
sudo netstat -tulpn | grep LISTEN
```

---

### Application Health

```bash
# Check backend health
curl https://api.servicetextpro.bg/health

# Check if frontend is responding
curl -I https://servicetextpro.bg

# Check WebSocket
curl -I https://api.servicetextpro.bg/socket.io/

# Test database connection
psql -U servicetextpro -d servicetext_pro -c "SELECT 1;"
```

---

## 🔐 Security Commands

### Firewall (UFW)

```bash
# Check firewall status
sudo ufw status

# Allow port
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Deny port
sudo ufw deny 8080/tcp

# Reload firewall
sudo ufw reload
```

---

### Check Failed Login Attempts

```bash
# View failed SSH attempts
sudo tail -f /var/log/auth.log | grep Failed

# Check fail2ban status
sudo fail2ban-client status

# Unban IP
sudo fail2ban-client set sshd unbanip IP_ADDRESS
```

---

## 📦 Backup & Restore

### Database Backup

```bash
# Manual backup
~/backup-db.sh

# List backups
ls -lh ~/backups/

# Restore from backup
psql -U servicetextpro servicetext_pro < ~/backups/db_backup_YYYYMMDD_HHMMSS.sql
```

---

### Full Application Backup

```bash
# Backup everything
cd ~
tar -czf backup_$(date +%Y%m%d).tar.gz apps/ backups/

# Download to local machine (from Windows)
scp servicetextpro@YOUR_SERVER_IP:~/backup_YYYYMMDD.tar.gz C:\Backups\
```

---

## 🌐 DNS & Domain

### Check DNS Propagation

```bash
# Check A record
dig servicetextpro.bg A

# Check from specific DNS server
dig @8.8.8.8 servicetextpro.bg

# Check all records
dig servicetextpro.bg ANY
```

---

## 📱 Mobile App Configuration

When deploying, update mobile app to point to production:

**File**: `ServiceTextPro/src/config/api.ts`

```typescript
export const API_BASE_URL = 'https://api.servicetextpro.bg/api/v1';
export const SOCKET_URL = 'https://api.servicetextpro.bg';
```

---

## 🔄 Environment Variables

### View Current Environment

```bash
# Backend
cat ~/apps/backend/config/.env

# Marketplace
cat ~/apps/marketplace/.env.production
```

---

### Update Environment Variable

```bash
# Edit backend env
nano ~/apps/backend/config/.env

# Edit marketplace env
nano ~/apps/marketplace/.env.production

# Restart services after changes
pm2 restart all
```

---

## 📞 Emergency Contacts

**Hetzner Support**: https://console.hetzner.cloud/  
**Domain Registrar**: [Your registrar support]  
**SSL Issues**: https://letsencrypt.org/docs/

---

## 🎯 Performance Optimization

### Clear PM2 Logs

```bash
pm2 flush
```

---

### Optimize Database

```bash
sudo -u postgres psql servicetext_pro << EOF
VACUUM ANALYZE;
REINDEX DATABASE servicetext_pro;
EOF
```

---

### Clear Nginx Cache

```bash
sudo rm -rf /var/cache/nginx/*
sudo systemctl restart nginx
```

---

## 📈 Scaling Checklist

When you need to scale:

- [ ] Upgrade Hetzner server (CX31 → CX41)
- [ ] Add Redis for caching
- [ ] Migrate to managed PostgreSQL
- [ ] Add load balancer
- [ ] Enable CDN (Cloudflare)
- [ ] Add monitoring (Sentry, UptimeRobot)

---

## ✅ Daily Maintenance Checklist

- [ ] Check `pm2 status` - all services online?
- [ ] Check `df -h` - disk space OK?
- [ ] Check `free -h` - memory OK?
- [ ] Check logs for errors: `pm2 logs --lines 50`
- [ ] Verify site is accessible: https://servicetextpro.bg

---

## 🆘 Emergency Procedures

### Site is Down

```bash
# 1. Check PM2
pm2 status
pm2 restart all

# 2. Check Nginx
sudo systemctl status nginx
sudo systemctl restart nginx

# 3. Check logs
pm2 logs --lines 100
sudo tail -f /var/log/nginx/error.log

# 4. Check database
sudo systemctl status postgresql
```

---

### High CPU Usage

```bash
# 1. Check which process
pm2 monit

# 2. Restart high-usage process
pm2 restart backend

# 3. If persistent, check logs
pm2 logs backend --lines 200
```

---

### Out of Disk Space

```bash
# 1. Check usage
df -h

# 2. Clear PM2 logs
pm2 flush

# 3. Clear old backups
find ~/backups -name "*.sql" -mtime +30 -delete

# 4. Clear Nginx logs
sudo truncate -s 0 /var/log/nginx/*.log
```

---

**💡 Tip**: Bookmark this page for quick reference during deployment and maintenance!

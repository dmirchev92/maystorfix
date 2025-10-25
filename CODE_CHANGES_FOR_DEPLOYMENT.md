# 📝 Code Changes Required for Deployment

Before deploying to production, make these code changes:

---

## 🔧 Backend Changes

### 1. Update CORS Origins

**File**: `D:/newtry1/ServiceTextPro/backend/src/utils/config.ts`

**Current (Line 61):**
```typescript
origin: (process.env.CORS_ORIGIN || 'http://localhost:3000,http://192.168.0.129:3002').split(','),
```

**Change to:**
```typescript
origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://192.168.0.129:3002'],
```

**Why**: This allows environment variable to properly override defaults in production.

---

### 2. Update Socket.IO CORS

**File**: `D:/newtry1/ServiceTextPro/backend/src/server.ts`

Find the Socket.IO initialization section and ensure CORS is configured:

```typescript
this.io = new Server(this.server, {
  cors: {
    origin: config.security.cors.origin,
    credentials: config.security.cors.credentials,
    methods: ['GET', 'POST']
  }
});
```

---

### 3. Add Health Check Endpoint

**File**: `D:/newtry1/ServiceTextPro/backend/src/server.ts`

Add this route before other routes:

```typescript
// Health check endpoint
this.app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: config.app.version 
  });
});
```

---

## 🌐 Marketplace Changes

### 1. Update API Client Base URL

**File**: `D:/newtry1/Marketplace/src/lib/api.ts`

**Current:**
```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.0.129:3000/api/v1';
```

**Keep as is** - This is correct! The environment variable will override in production.

---

### 2. Update Socket.IO Connection

**File**: `D:/newtry1/Marketplace/src/app/providers.tsx`

Find the Socket.IO initialization and ensure it uses environment variable:

```typescript
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://192.168.0.129:3000';

const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling'],
  withCredentials: true,
  autoConnect: true
});
```

---

### 3. Update Chat Token URLs

**File**: `D:/newtry1/ServiceTextPro/backend/src/services/ChatTokenService.ts`

Find the `getChatUrlForUser` method and update:

**Current:**
```typescript
const baseUrl = 'http://192.168.0.129:3002';
```

**Change to:**
```typescript
const baseUrl = process.env.MARKETPLACE_URL || 'http://192.168.0.129:3002';
```

Then add to your production `.env`:
```env
MARKETPLACE_URL=https://servicetextpro.bg
```

---

## 📦 Production Environment Files

### Backend `.env` (Production)

Create: `D:/newtry1/ServiceTextPro/backend/config/.env.production`

```env
# Application
NODE_ENV=production
PORT=3000
BASE_URL=https://api.servicetextpro.bg

# Security
JWT_SECRET=YOUR_GENERATED_SECRET_HERE
JWT_REFRESH_SECRET=YOUR_GENERATED_REFRESH_SECRET_HERE
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ENABLED=true
CORS_ORIGIN=https://servicetextpro.bg,https://www.servicetextpro.bg
CORS_CREDENTIALS=true

# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=servicetext_pro
POSTGRES_USER=servicetextpro
POSTGRES_PASSWORD=YOUR_DB_PASSWORD_HERE
POSTGRES_SSL=false

# Marketplace
MARKETPLACE_URL=https://servicetextpro.bg

# SMS Security
SMS_DAILY_LIMIT=100
SMS_RATE_LIMIT_MAX=10

# GDPR
GDPR_ENABLED=true
DPO_EMAIL=dpo@servicetextpro.bg
```

---

### Marketplace `.env.production`

Create: `D:/newtry1/Marketplace/.env.production`

```env
NEXT_PUBLIC_API_URL=https://api.servicetextpro.bg/api/v1
NEXT_PUBLIC_SOCKET_URL=https://api.servicetextpro.bg
NODE_ENV=production
```

---

## 🔒 Security Hardening

### 1. Add Rate Limiting to Sensitive Endpoints

**File**: `D:/newtry1/ServiceTextPro/backend/src/server.ts`

Add stricter rate limiting for auth endpoints:

```typescript
import rateLimit from 'express-rate-limit';

// Strict rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many authentication attempts, please try again later'
});

// Apply to auth routes
this.app.use('/api/v1/auth/login', authLimiter);
this.app.use('/api/v1/auth/register', authLimiter);
```

---

### 2. Add Helmet Security Headers

Already included in your code, but verify it's enabled:

**File**: `D:/newtry1/ServiceTextPro/backend/src/server.ts`

```typescript
import helmet from 'helmet';

this.app.use(helmet({
  contentSecurityPolicy: false, // Disable if causing issues with frontend
  crossOriginEmbedderPolicy: false
}));
```

---

## 📊 Database Migration

### Create Database Initialization Script

**File**: `D:/newtry1/ServiceTextPro/backend/scripts/init-db.ts`

```typescript
import { SQLiteDatabase } from '../src/models/SQLiteDatabase';

async function initializeDatabase() {
  console.log('🔧 Initializing database...');
  
  const db = new SQLiteDatabase();
  
  // Database will auto-initialize tables
  console.log('✅ Database initialized successfully!');
  
  process.exit(0);
}

initializeDatabase().catch(error => {
  console.error('❌ Database initialization failed:', error);
  process.exit(1);
});
```

**Run on server after deployment:**
```bash
cd ~/apps/backend
npm run build
node dist/scripts/init-db.js
```

---

## 🚀 Build Scripts

### Update Backend package.json

**File**: `D:/newtry1/ServiceTextPro/backend/package.json`

Ensure these scripts exist:

```json
{
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js",
    "dev": "nodemon --exec ts-node src/server.ts",
    "prod": "NODE_ENV=production node dist/server.js"
  }
}
```

---

### Update Marketplace package.json

**File**: `D:/newtry1/Marketplace/package.json`

Ensure these scripts exist:

```json
{
  "scripts": {
    "dev": "next dev -p 3002",
    "build": "next build",
    "start": "next start -p 3002",
    "prod": "NODE_ENV=production next start -p 3002"
  }
}
```

---

## ✅ Pre-Deployment Checklist

Before deploying, verify:

- [ ] All hardcoded IPs (192.168.0.129) replaced with environment variables
- [ ] Production environment files created
- [ ] JWT secrets generated (use `crypto.randomBytes(32).toString('hex')`)
- [ ] Database password is strong
- [ ] CORS origins include your production domain
- [ ] Health check endpoint added
- [ ] Rate limiting configured
- [ ] All dependencies in package.json
- [ ] TypeScript builds without errors (`npm run build`)
- [ ] No console.logs with sensitive data

---

## 🔄 Post-Deployment Testing

After deployment, test:

1. **Health Check**: `curl https://api.servicetextpro.bg/health`
2. **Frontend loads**: Visit https://servicetextpro.bg
3. **User registration**: Create a new account
4. **User login**: Login with credentials
5. **WebSocket connection**: Check browser console for socket connection
6. **SMS functionality**: Test SMS sending from mobile app
7. **Chat functionality**: Test real-time chat
8. **Case creation**: Create and manage cases
9. **Notifications**: Check notification system

---

## 📝 Environment Variable Summary

### Backend Environment Variables (Required)

```env
NODE_ENV=production
PORT=3000
BASE_URL=https://api.servicetextpro.bg
JWT_SECRET=<generated>
JWT_REFRESH_SECRET=<generated>
CORS_ORIGIN=https://servicetextpro.bg,https://www.servicetextpro.bg
POSTGRES_HOST=localhost
POSTGRES_DB=servicetext_pro
POSTGRES_USER=servicetextpro
POSTGRES_PASSWORD=<strong-password>
MARKETPLACE_URL=https://servicetextpro.bg
```

### Marketplace Environment Variables (Required)

```env
NEXT_PUBLIC_API_URL=https://api.servicetextpro.bg/api/v1
NEXT_PUBLIC_SOCKET_URL=https://api.servicetextpro.bg
NODE_ENV=production
```

---

## 🎯 Quick Deployment Commands

**On your Windows machine:**

```powershell
# 1. Build backend
cd D:\newtry1\ServiceTextPro\backend
npm run build

# 2. Build marketplace
cd D:\newtry1\Marketplace
npm run build

# 3. Create deployment packages
# (See DEPLOYMENT_GUIDE.md for compression commands)
```

**On the server:**

```bash
# 1. Deploy backend
cd ~/apps/backend
npm install --production
npm run build
pm2 restart backend

# 2. Deploy marketplace
cd ~/apps/marketplace
npm install --production
npm run build
pm2 restart marketplace

# 3. Check status
pm2 status
```

---

**✅ You're ready to deploy!** Follow the main DEPLOYMENT_GUIDE.md for step-by-step instructions.

# 🔄 Migration Guide: SQLite → PostgreSQL

Complete guide to migrate your ServiceText Pro from SQLite to PostgreSQL.

---

## 📋 **Overview**

**Current**: SQLite database at `D:\newtry1\ServiceTextPro\backend\data\servicetext_pro.db`  
**Target**: PostgreSQL database (local for development, remote for production)

---

## 🎯 **Phase 1: Install PostgreSQL Locally (Development)**

### Step 1.1: Download PostgreSQL

1. **Download**: https://www.postgresql.org/download/windows/
2. **Version**: PostgreSQL 15.x (latest stable)
3. **Run installer**: `postgresql-15.x-windows-x64.exe`

### Step 1.2: Installation Settings

During installation:
- **Installation Directory**: `C:\Program Files\PostgreSQL\15`
- **Data Directory**: `E:\postgre\data` (or your preferred location)
- **Port**: `5432` (default)
- **Locale**: `English, United States`
- **Password**: Choose a strong password (remember this!)

### Step 1.3: Verify Installation

```powershell
# Open PowerShell and test
psql --version
# Should show: psql (PostgreSQL) 15.x

# Add to PATH if not found:
$env:Path += ";C:\Program Files\PostgreSQL\15\bin"
```

---

## 🗄️ **Phase 2: Create PostgreSQL Database**

### Step 2.1: Connect to PostgreSQL

```powershell
# Open PowerShell
psql -U postgres

# Enter the password you set during installation
```

### Step 2.2: Create Database and User

```sql
-- Create database
CREATE DATABASE servicetext_pro;

-- Create user
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'YourStrongPassword123!';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;

-- Connect to the database
\c servicetext_pro

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO servicetextpro;

-- Exit
\q
```

---

## 📦 **Phase 3: Install PostgreSQL Node Package**

```powershell
cd D:\newtry1\ServiceTextPro\backend
npm install pg @types/pg
```

---

## 🔧 **Phase 4: Create PostgreSQL Database Adapter**

I'll create a new PostgreSQL adapter that matches your SQLite structure.

**File**: `D:\newtry1\ServiceTextPro\backend\src\models\PostgreSQLDatabase.ts`

This file will:
- Use the same table structure as SQLite
- Support all your existing queries
- Handle connection pooling
- Provide better performance

---

## 🔄 **Phase 5: Export Data from SQLite**

### Step 5.1: Create Export Script

**File**: `D:\newtry1\ServiceTextPro\backend\scripts\export-sqlite-data.ts`

This script will:
1. Read all data from SQLite
2. Export to JSON files
3. Prepare for PostgreSQL import

### Step 5.2: Run Export

```powershell
cd D:\newtry1\ServiceTextPro\backend
npx ts-node scripts/export-sqlite-data.ts
```

This creates: `data/export/` folder with JSON files

---

## 📥 **Phase 6: Import Data to PostgreSQL**

### Step 6.1: Create Import Script

**File**: `D:\newtry1\ServiceTextPro\backend\scripts\import-to-postgresql.ts`

This script will:
1. Read JSON export files
2. Insert data into PostgreSQL
3. Maintain relationships and IDs

### Step 6.2: Run Import

```powershell
npx ts-node scripts/import-to-postgresql.ts
```

---

## ⚙️ **Phase 7: Update Configuration**

### Step 7.1: Update Environment File

**File**: `D:\newtry1\ServiceTextPro\backend\config\.env`

```env
# Database Configuration
DB_TYPE=postgresql
# DB_TYPE=sqlite  # Comment out or remove

# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=servicetext_pro
POSTGRES_USER=servicetextpro
POSTGRES_PASSWORD=YourStrongPassword123!
POSTGRES_SSL=false
POSTGRES_MAX_CONNECTIONS=20
```

### Step 7.2: Update Database Factory

**File**: `D:\newtry1\ServiceTextPro\backend\src\models\DatabaseFactory.ts`

This will automatically choose PostgreSQL or SQLite based on `DB_TYPE`.

---

## 🔌 **Phase 8: Update Code to Use New Database**

### Step 8.1: Update Imports

Replace all instances of:

```typescript
// OLD
import { SQLiteDatabase } from '../models/SQLiteDatabase';
const db = new SQLiteDatabase();

// NEW
import { DatabaseFactory } from '../models/DatabaseFactory';
const db = DatabaseFactory.getDatabase();
```

### Step 8.2: Update Query Syntax (if needed)

Most queries will work as-is, but some differences:

**SQLite:**
```sql
DATETIME DEFAULT CURRENT_TIMESTAMP
```

**PostgreSQL:**
```sql
TIMESTAMP DEFAULT CURRENT_TIMESTAMP
```

**SQLite:**
```sql
BOOLEAN DEFAULT 0
```

**PostgreSQL:**
```sql
BOOLEAN DEFAULT FALSE
```

---

## ✅ **Phase 9: Testing**

### Step 9.1: Test Database Connection

```powershell
cd D:\newtry1\ServiceTextPro\backend
npm run dev
```

Check logs for:
```
✅ Connected to PostgreSQL database
✅ Database tables initialized
```

### Step 9.2: Test CRUD Operations

1. **Create user** - Register new account
2. **Read data** - Login and view dashboard
3. **Update data** - Modify user profile
4. **Delete data** - Delete a test record

### Step 9.3: Test All Features

- [ ] User registration
- [ ] User login
- [ ] SMS settings
- [ ] Chat functionality
- [ ] Case creation
- [ ] Notifications
- [ ] Reviews/surveys

---

## 🚀 **Phase 10: Production Deployment**

### On Hetzner Server:

```bash
# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Create database
sudo -u postgres psql << EOF
CREATE DATABASE servicetext_pro;
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'ProductionPassword123!';
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;
ALTER DATABASE servicetext_pro OWNER TO servicetextpro;
\q
EOF

# Update .env file
nano ~/apps/backend/config/.env
# Set DB_TYPE=postgresql
# Set PostgreSQL credentials

# Restart backend
pm2 restart backend
```

---

## 📊 **Performance Comparison**

| Feature | SQLite | PostgreSQL |
|---------|--------|------------|
| Concurrent writes | ❌ Limited | ✅ Excellent |
| Max connections | ~10 | ✅ 100+ |
| Data size | Good up to 1GB | ✅ Unlimited |
| Backup/Restore | File copy | ✅ pg_dump/restore |
| Replication | ❌ No | ✅ Yes |
| Production ready | ⚠️ Small scale | ✅ Enterprise |

---

## 🔄 **Rollback Plan**

If something goes wrong:

```env
# In .env file, switch back to SQLite
DB_TYPE=sqlite

# Restart backend
npm run dev  # or pm2 restart backend
```

Your SQLite database is preserved at:
`D:\newtry1\ServiceTextPro\backend\data\servicetext_pro.db`

---

## 📝 **Migration Checklist**

- [ ] Install PostgreSQL locally
- [ ] Create database and user
- [ ] Install pg npm package
- [ ] Create PostgreSQL adapter
- [ ] Export SQLite data
- [ ] Import to PostgreSQL
- [ ] Update .env configuration
- [ ] Update code imports
- [ ] Test all features
- [ ] Backup SQLite database (keep as backup)
- [ ] Deploy to production

---

## 🆘 **Troubleshooting**

### Connection Refused

```powershell
# Check if PostgreSQL is running
Get-Service -Name postgresql*

# Start PostgreSQL
Start-Service postgresql-x64-15
```

### Authentication Failed

```sql
-- Reset password
ALTER USER servicetextpro WITH PASSWORD 'NewPassword123!';
```

### Permission Denied

```sql
-- Grant all permissions
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;
GRANT ALL ON SCHEMA public TO servicetextpro;
GRANT ALL ON ALL TABLES IN SCHEMA public TO servicetextpro;
```

### Port Already in Use

```powershell
# Check what's using port 5432
netstat -ano | findstr :5432

# Change PostgreSQL port in postgresql.conf
# C:\Program Files\PostgreSQL\15\data\postgresql.conf
# port = 5433  # Use different port
```

---

## 💡 **Tips**

1. **Keep SQLite as backup** - Don't delete it until PostgreSQL is stable
2. **Test thoroughly** - Run all features before deploying
3. **Backup before migration** - Copy your SQLite database
4. **Use pgAdmin** - Install pgAdmin for GUI database management
5. **Monitor performance** - Check query performance with EXPLAIN

---

## 🎯 **Next Steps**

After successful migration:

1. **Optimize queries** - Add indexes for better performance
2. **Set up backups** - Automated pg_dump backups
3. **Monitor performance** - Use pg_stat_statements
4. **Plan scaling** - Connection pooling with PgBouncer

---

**Ready to migrate? I'll create all the necessary files for you!**

# 🚀 PostgreSQL Setup - Quick Steps

## Step 1: Open SQL Shell (psql)

1. **Press Windows Key**
2. **Type**: `SQL Shell` or `psql`
3. **Open**: SQL Shell (psql)

---

## Step 2: Connect to PostgreSQL

When prompted, press Enter for defaults, then enter your password:

```
Server [localhost]: (press Enter)
Database [postgres]: (press Enter)
Port [5432]: (press Enter)
Username [postgres]: (press Enter)
Password for user postgres: C58acfd5c!
```

---

## Step 3: Create Database and User

Copy and paste these commands **one by one**:

```sql
CREATE DATABASE servicetext_pro;
```

```sql
CREATE USER servicetextpro WITH ENCRYPTED PASSWORD 'C58acfd5c!';
```

```sql
GRANT ALL PRIVILEGES ON DATABASE servicetext_pro TO servicetextpro;
```

```sql
\c servicetext_pro
```

```sql
GRANT ALL ON SCHEMA public TO servicetextpro;
```

```sql
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO servicetextpro;
```

```sql
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO servicetextpro;
```

---

## Step 4: Verify Setup

```sql
\l
```
(Should show `servicetext_pro` database)

```sql
\du
```
(Should show `servicetextpro` user)

```sql
\q
```
(Exit psql)

---

## ✅ Done!

Your PostgreSQL is now ready. Come back to the IDE and I'll help you switch your backend to use it!

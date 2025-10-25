# SQLite to PostgreSQL Migration Guide for caseController.ts

## Summary
The caseController.ts file has 40+ instances of SQLite-specific code (`db.db.all`, `db.db.get`, `db.db.run`) that need to be converted to PostgreSQL-compatible queries using the DatabaseFactory abstraction.

## Conversion Pattern

### SQLite Pattern (OLD):
```typescript
const result = await new Promise<any>((resolve, reject) => {
  db.db.get('SELECT * FROM table WHERE id = ?', [id], (err, row) => {
    if (err) reject(err);
    else resolve(row);
  });
});
```

### PostgreSQL Pattern (NEW):
```typescript
const result = await db.query('SELECT * FROM table WHERE id = $1', [id]);
const row = result[0]; // Get first row for single result
```

## Key Changes:
1. Replace `?` placeholders with `$1, $2, $3...` (PostgreSQL positional parameters)
2. Replace `db.db.all()` with `await db.query()` (returns array)
3. Replace `db.db.get()` with `await db.query()` then `[0]` (returns first row)
4. Replace `db.db.run()` with `await db.query()` (for INSERT/UPDATE/DELETE)
5. Add `parseInt()` for COUNT results (PostgreSQL returns strings)

## Files to Fix:
- ✅ getCaseStats() - FIXED
- ⚠️ 40+ other functions in caseController.ts - NEEDS FIXING

## Recommendation:
This is a large refactoring task. Consider:
1. Fix critical endpoints first (stats, getCases, acceptCase, completeCase)
2. Test thoroughly after each fix
3. Create a backup before deploying

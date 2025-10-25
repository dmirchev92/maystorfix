const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');

const SQLITE_DB_PATH = path.join(__dirname, '../data/servicetext_pro.db');
const pgPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

async function compareSchemas() {
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH);
  const pgClient = await pgPool.connect();
  
  try {
    const tables = ['service_provider_profiles', 'marketplace_service_cases'];
    
    for (const table of tables) {
      console.log(`\n=== ${table} ===\n`);
      
      // Get SQLite columns
      const sqliteRow = await new Promise((resolve, reject) => {
        sqliteDb.get(`SELECT * FROM ${table} LIMIT 1`, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
      
      const sqliteColumns = sqliteRow ? Object.keys(sqliteRow) : [];
      
      // Get PostgreSQL columns
      const pgResult = await pgClient.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = $1 
        ORDER BY ordinal_position
      `, [table]);
      
      const pgColumns = pgResult.rows.map(r => r.column_name);
      
      console.log('SQLite columns:', sqliteColumns.join(', '));
      console.log('\nPostgreSQL columns:', pgColumns.join(', '));
      
      const missing = sqliteColumns.filter(c => !pgColumns.includes(c));
      const extra = pgColumns.filter(c => !sqliteColumns.includes(c));
      
      if (missing.length > 0) {
        console.log('\n❌ Missing in PostgreSQL:', missing.join(', '));
      }
      if (extra.length > 0) {
        console.log('\n➕ Extra in PostgreSQL:', extra.join(', '));
      }
    }
    
  } finally {
    sqliteDb.close();
    pgClient.release();
    await pgPool.end();
  }
}

compareSchemas().catch(console.error);

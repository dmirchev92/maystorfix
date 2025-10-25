// Migration script: SQLite to PostgreSQL
// Migrates all data from SQLite database to PostgreSQL

const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');

// SQLite database path
const SQLITE_DB_PATH = path.join(__dirname, '../data/servicetext_pro.db');

// PostgreSQL connection
const pgPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

// Tables to migrate (in order to respect foreign keys)
const TABLES = [
  'users',
  'service_provider_profiles',
  'provider_gallery',
  'provider_certificates',
  'chat_tokens',
  'conversations',
  'messages',
  'marketplace_service_cases',
  'case_reviews',
  'notifications',
  'sms_settings',
  'gdpr_consents',
  'gdpr_data_access_log'
];

async function migrateTable(tableName, sqliteDb, pgClient) {
  return new Promise((resolve, reject) => {
    console.log(`\n📦 Migrating table: ${tableName}`);
    
    // Get all rows from SQLite
    sqliteDb.all(`SELECT * FROM ${tableName}`, [], async (err, rows) => {
      if (err) {
        console.log(`⚠️  Table ${tableName} doesn't exist in SQLite, skipping...`);
        resolve(0);
        return;
      }

      if (!rows || rows.length === 0) {
        console.log(`   ℹ️  No data in ${tableName}`);
        resolve(0);
        return;
      }

      console.log(`   Found ${rows.length} rows`);

      try {
        let insertedCount = 0;
        
        for (const row of rows) {
          const columns = Object.keys(row);
          const values = Object.values(row);
          
          // Create placeholders for PostgreSQL ($1, $2, etc.)
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
          const columnNames = columns.join(', ');
          
          const insertQuery = `
            INSERT INTO ${tableName} (${columnNames})
            VALUES (${placeholders})
            ON CONFLICT DO NOTHING
          `;
          
          try {
            await pgClient.query(insertQuery, values);
            insertedCount++;
          } catch (insertErr) {
            // Log but continue with other rows
            if (!insertErr.message.includes('does not exist')) {
              console.log(`   ⚠️  Error inserting row: ${insertErr.message}`);
            }
          }
        }
        
        console.log(`   ✅ Migrated ${insertedCount}/${rows.length} rows`);
        resolve(insertedCount);
        
      } catch (error) {
        console.error(`   ❌ Error migrating ${tableName}:`, error.message);
        resolve(0);
      }
    });
  });
}

async function main() {
  console.log('🚀 Starting SQLite to PostgreSQL migration...\n');
  
  // Connect to SQLite
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH, (err) => {
    if (err) {
      console.error('❌ Error connecting to SQLite:', err.message);
      process.exit(1);
    }
    console.log('✅ Connected to SQLite database');
  });

  // Connect to PostgreSQL
  let pgClient;
  try {
    pgClient = await pgPool.connect();
    console.log('✅ Connected to PostgreSQL database\n');
  } catch (err) {
    console.error('❌ Error connecting to PostgreSQL:', err.message);
    process.exit(1);
  }

  try {
    let totalMigrated = 0;
    
    // Migrate each table
    for (const table of TABLES) {
      const count = await migrateTable(table, sqliteDb, pgClient);
      totalMigrated += count;
    }
    
    console.log(`\n✅ Migration complete! Total rows migrated: ${totalMigrated}`);
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
  } finally {
    // Close connections
    sqliteDb.close();
    pgClient.release();
    await pgPool.end();
    console.log('\n🔒 Database connections closed');
  }
}

// Run migration
main().catch(console.error);

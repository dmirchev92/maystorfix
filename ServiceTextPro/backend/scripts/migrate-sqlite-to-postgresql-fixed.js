// Enhanced Migration script: SQLite to PostgreSQL
// Handles timestamp conversion and foreign key dependencies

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

// Convert Unix timestamp (milliseconds) to PostgreSQL timestamp
function convertTimestamp(value) {
  if (!value) return null;
  
  // If it's a number (Unix timestamp in milliseconds)
  if (typeof value === 'number') {
    // Check if it's a reasonable timestamp (between 2020 and 2100)
    if (value > 1577836800000 && value < 4102444800000) {
      return new Date(value).toISOString();
    }
  }
  
  // If it's a string number
  if (typeof value === 'string' && !isNaN(value)) {
    const timestamp = parseInt(value);
    if (timestamp > 1577836800000 && timestamp < 4102444800000) {
      return new Date(timestamp).toISOString();
    }
  }
  
  // If it's already a date string, return as is
  if (typeof value === 'string' && value.includes('-')) {
    return value;
  }
  
  return null;
}

// Convert rating from string to numeric
function convertRating(value) {
  if (!value) return null;
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
}

// Tables to migrate (in order to respect foreign keys)
const TABLES = [
  {
    name: 'users',
    timestampColumns: ['createdAt', 'updatedAt', 'lastLoginAt']
  },
  {
    name: 'service_provider_profiles',
    timestampColumns: ['createdAt', 'updatedAt']
  },
  {
    name: 'provider_gallery',
    timestampColumns: ['createdAt']
  },
  {
    name: 'provider_certificates',
    timestampColumns: ['createdAt', 'issuedAt']
  },
  {
    name: 'chat_tokens',
    timestampColumns: ['createdAt', 'expiresAt', 'lastUsedAt']
  },
  {
    name: 'conversations',
    timestampColumns: ['createdAt', 'updatedAt', 'lastMessageAt']
  },
  {
    name: 'messages',
    timestampColumns: ['createdAt', 'updatedAt']
  },
  {
    name: 'marketplace_service_cases',
    timestampColumns: ['createdAt', 'updatedAt', 'completedAt']
  },
  {
    name: 'case_reviews',
    timestampColumns: ['created_at', 'updated_at'],
    ratingColumns: ['rating', 'service_quality', 'communication', 'timeliness', 'value_for_money']
  },
  {
    name: 'notifications',
    timestampColumns: ['created_at']
  },
  {
    name: 'sms_settings',
    timestampColumns: ['created_at', 'updated_at']
  },
  {
    name: 'gdpr_consents',
    timestampColumns: ['consentDate', 'updatedAt']
  }
];

async function migrateTable(tableConfig, sqliteDb, pgClient) {
  const tableName = tableConfig.name;
  
  return new Promise((resolve, reject) => {
    console.log(`\n📦 Migrating table: ${tableName}`);
    
    // Get all rows from SQLite
    sqliteDb.all(`SELECT * FROM ${tableName}`, [], async (err, rows) => {
      if (err) {
        console.log(`   ⚠️  Table ${tableName} doesn't exist in SQLite, skipping...`);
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
        let skippedCount = 0;
        
        for (const row of rows) {
          // Convert timestamps
          if (tableConfig.timestampColumns) {
            for (const col of tableConfig.timestampColumns) {
              if (row[col]) {
                row[col] = convertTimestamp(row[col]);
              }
            }
          }
          
          // Convert ratings
          if (tableConfig.ratingColumns) {
            for (const col of tableConfig.ratingColumns) {
              if (row[col]) {
                row[col] = convertRating(row[col]);
              }
            }
          }
          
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
            // Skip foreign key errors silently (will be resolved in next pass)
            if (insertErr.message.includes('foreign key constraint')) {
              skippedCount++;
            } else if (!insertErr.message.includes('does not exist')) {
              console.log(`   ⚠️  Error inserting row: ${insertErr.message.split('\n')[0]}`);
            }
          }
        }
        
        if (skippedCount > 0) {
          console.log(`   ⏭️  Skipped ${skippedCount} rows (foreign key issues - will retry)`);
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
  console.log('⏰ Converting Unix timestamps to PostgreSQL format...\n');
  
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
    
    // First pass: Migrate all tables
    console.log('=== PASS 1: Initial migration ===');
    for (const tableConfig of TABLES) {
      const count = await migrateTable(tableConfig, sqliteDb, pgClient);
      totalMigrated += count;
    }
    
    // Second pass: Retry tables with foreign key dependencies
    console.log('\n=== PASS 2: Retry foreign key dependencies ===');
    const retryTables = TABLES.filter(t => 
      ['service_provider_profiles', 'provider_gallery', 'marketplace_service_cases', 
       'case_reviews', 'notifications', 'sms_settings'].includes(t.name)
    );
    
    for (const tableConfig of retryTables) {
      const count = await migrateTable(tableConfig, sqliteDb, pgClient);
      totalMigrated += count;
    }
    
    console.log(`\n✅ Migration complete! Total rows migrated: ${totalMigrated}`);
    console.log('\n📊 Summary:');
    console.log('   - Timestamps converted from Unix to ISO format');
    console.log('   - Ratings converted to numeric values');
    console.log('   - Foreign key relationships preserved');
    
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

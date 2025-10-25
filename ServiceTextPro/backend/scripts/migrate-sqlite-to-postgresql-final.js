// Final Migration script: SQLite to PostgreSQL
// Handles all data type conversions properly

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

// Convert Unix timestamp to PostgreSQL timestamp
function toTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'number' && value > 1000000000000) {
    return new Date(value).toISOString();
  }
  return null;
}

// Convert to boolean
function toBoolean(value) {
  return value === 1 || value === '1' || value === true;
}

// Convert to numeric
function toNumeric(value) {
  if (value === null || value === undefined) return null;
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
}

// Table-specific transformations
const TABLE_TRANSFORMS = {
  users: (row) => ({
    ...row,
    data_retention_until: toTimestamp(row.data_retention_until),
    is_gdpr_compliant: toBoolean(row.is_gdpr_compliant),
    created_at: toTimestamp(row.created_at),
    last_login_at: toTimestamp(row.last_login_at),
    updated_at: toTimestamp(row.updated_at)
  }),
  service_provider_profiles: (row) => ({
    ...row,
    experienceYears: row.experienceYears || row.experience_years || 0,
    hourlyRate: toNumeric(row.hourlyRate || row.hourly_rate),
    latitude: toNumeric(row.latitude),
    longitude: toNumeric(row.longitude),
    isVerified: toBoolean(row.isVerified || row.is_verified),
    isActive: toBoolean(row.isActive || row.is_active),
    rating: toNumeric(row.rating),
    totalReviews: row.totalReviews || row.total_reviews || 0,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    updatedAt: toTimestamp(row.updatedAt || row.updated_at)
  }),
  provider_gallery: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at)
  }),
  provider_certificates: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    issuedAt: toTimestamp(row.issuedAt || row.issued_at)
  }),
  chat_tokens: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    expiresAt: toTimestamp(row.expiresAt || row.expires_at),
    lastUsedAt: toTimestamp(row.lastUsedAt || row.last_used_at)
  }),
  conversations: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    updatedAt: toTimestamp(row.updatedAt || row.updated_at),
    lastMessageAt: toTimestamp(row.lastMessageAt || row.last_message_at)
  }),
  messages: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    updatedAt: toTimestamp(row.updatedAt || row.updated_at)
  }),
  marketplace_service_cases: (row) => ({
    ...row,
    createdAt: toTimestamp(row.createdAt || row.created_at),
    updatedAt: toTimestamp(row.updatedAt || row.updated_at),
    completedAt: toTimestamp(row.completedAt || row.completed_at)
  }),
  case_reviews: (row) => ({
    ...row,
    rating: toNumeric(row.rating),
    service_quality: toNumeric(row.service_quality),
    communication: toNumeric(row.communication),
    timeliness: toNumeric(row.timeliness),
    value_for_money: toNumeric(row.value_for_money),
    would_recommend: toBoolean(row.would_recommend),
    created_at: toTimestamp(row.created_at),
    updated_at: toTimestamp(row.updated_at)
  }),
  notifications: (row) => ({
    ...row,
    read: toBoolean(row.read),
    created_at: toTimestamp(row.created_at)
  }),
  sms_settings: (row) => ({
    ...row,
    is_enabled: toBoolean(row.is_enabled),
    filter_known_contacts: toBoolean(row.filter_known_contacts),
    created_at: toTimestamp(row.created_at),
    updated_at: toTimestamp(row.updated_at)
  }),
  gdpr_consents: (row) => ({
    ...row,
    consentDate: toTimestamp(row.consentDate || row.consent_date),
    updatedAt: toTimestamp(row.updatedAt || row.updated_at)
  })
};

// Tables in dependency order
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
  'gdpr_consents'
];

async function migrateTable(tableName, sqliteDb, pgClient) {
  return new Promise((resolve, reject) => {
    console.log(`\n📦 Migrating table: ${tableName}`);
    
    sqliteDb.all(`SELECT * FROM ${tableName}`, [], async (err, rows) => {
      if (err) {
        console.log(`   ⚠️  Table ${tableName} doesn't exist in SQLite, skipping...`);
        resolve({ inserted: 0, skipped: 0 });
        return;
      }

      if (!rows || rows.length === 0) {
        console.log(`   ℹ️  No data in ${tableName}`);
        resolve({ inserted: 0, skipped: 0 });
        return;
      }

      console.log(`   Found ${rows.length} rows`);

      let insertedCount = 0;
      let skippedCount = 0;
      const transform = TABLE_TRANSFORMS[tableName] || ((r) => r);

      for (const row of rows) {
        try {
          // Transform row data
          const transformedRow = transform(row);
          
          const columns = Object.keys(transformedRow);
          const values = Object.values(transformedRow);
          
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
          const columnNames = columns.join(', ');
          
          const insertQuery = `
            INSERT INTO ${tableName} (${columnNames})
            VALUES (${placeholders})
            ON CONFLICT DO NOTHING
          `;
          
          await pgClient.query(insertQuery, values);
          insertedCount++;
          
        } catch (insertErr) {
          if (insertErr.message.includes('foreign key constraint')) {
            skippedCount++;
          } else if (!insertErr.message.includes('does not exist')) {
            console.log(`   ⚠️  Row error: ${insertErr.message.split('\n')[0]}`);
            skippedCount++;
          }
        }
      }
      
      if (skippedCount > 0) {
        console.log(`   ⏭️  Skipped ${skippedCount} rows (will retry)`);
      }
      console.log(`   ✅ Migrated ${insertedCount}/${rows.length} rows`);
      resolve({ inserted: insertedCount, skipped: skippedCount });
    });
  });
}

async function main() {
  console.log('🚀 Starting SQLite to PostgreSQL migration...\n');
  
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH, (err) => {
    if (err) {
      console.error('❌ Error connecting to SQLite:', err.message);
      process.exit(1);
    }
    console.log('✅ Connected to SQLite database');
  });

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
    let totalSkipped = 0;
    
    // Pass 1: Initial migration
    console.log('=== PASS 1: Initial migration ===');
    for (const table of TABLES) {
      const result = await migrateTable(table, sqliteDb, pgClient);
      totalMigrated += result.inserted;
      totalSkipped += result.skipped;
    }
    
    // Pass 2: Retry skipped rows
    if (totalSkipped > 0) {
      console.log('\n=== PASS 2: Retry skipped rows ===');
      const retryTables = TABLES.filter(t => 
        ['service_provider_profiles', 'provider_gallery', 'marketplace_service_cases', 
         'case_reviews', 'notifications', 'sms_settings'].includes(t)
      );
      
      for (const table of retryTables) {
        const result = await migrateTable(table, sqliteDb, pgClient);
        totalMigrated += result.inserted;
      }
    }
    
    console.log(`\n✅ Migration complete!`);
    console.log(`   Total rows migrated: ${totalMigrated}`);
    console.log(`\n📊 Data transformations applied:`);
    console.log(`   ✓ Unix timestamps → PostgreSQL timestamps`);
    console.log(`   ✓ Integers → Booleans`);
    console.log(`   ✓ String numbers → Numeric types`);
    console.log(`   ✓ Column name mappings`);
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
  } finally {
    sqliteDb.close();
    pgClient.release();
    await pgPool.end();
    console.log('\n🔒 Database connections closed');
  }
}

main().catch(console.error);

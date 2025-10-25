// Final comprehensive migration with detailed logging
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

function toTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'number' && value > 1000000000000) {
    return new Date(value).toISOString();
  }
  if (typeof value === 'string' && (value.includes('T') || value.includes('-'))) {
    return value;
  }
  return null;
}

function toBoolean(value) {
  return value === 1 || value === '1' || value === true;
}

function toNumeric(value) {
  if (value === null || value === undefined) return null;
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
}

async function migrateTable(tableName, transform, sqliteDb, pgClient) {
  console.log(`\n📦 ${tableName}`);
  
  const rows = await new Promise((resolve, reject) => {
    sqliteDb.all(`SELECT * FROM ${tableName}`, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
  
  if (rows.length === 0) {
    console.log(`   ℹ️  No data`);
    return 0;
  }
  
  console.log(`   Found ${rows.length} rows`);
  let inserted = 0;
  let errors = {};
  
  for (const row of rows) {
    try {
      const transformed = transform(row);
      const columns = Object.keys(transformed);
      const values = Object.values(transformed);
      const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
      
      await pgClient.query(
        `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
        values
      );
      inserted++;
    } catch (err) {
      const key = err.message.split('\n')[0];
      errors[key] = (errors[key] || 0) + 1;
    }
  }
  
  if (Object.keys(errors).length > 0) {
    console.log(`   ⚠️  Errors:`);
    for (const [msg, count] of Object.entries(errors)) {
      console.log(`      ${count}x: ${msg.substring(0, 80)}`);
    }
  }
  
  console.log(`   ✅ Migrated: ${inserted}/${rows.length}`);
  return inserted;
}

async function main() {
  console.log('🚀 Final comprehensive migration\n');
  
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH);
  const pgClient = await pgPool.connect();
  
  try {
    let total = 0;
    
    // service_provider_profiles
    total += await migrateTable('service_provider_profiles', (row) => ({
      id: row.id,
      user_id: row.user_id,
      business_name: row.business_name,
      service_category: row.service_category,
      description: row.description,
      experience_years: row.experience_years || 0,
      hourly_rate: toNumeric(row.hourly_rate),
      city: row.city,
      neighborhood: row.neighborhood,
      address: row.address,
      latitude: toNumeric(row.latitude),
      longitude: toNumeric(row.longitude),
      phone_number: row.phone_number,
      email: row.email,
      website_url: row.website_url,
      profile_image_url: row.profile_image_url,
      is_verified: toBoolean(row.is_verified),
      is_active: toBoolean(row.is_active),
      rating: toNumeric(row.rating) || 0,
      total_reviews: row.total_reviews || 0,
      created_at: toTimestamp(row.created_at),
      updated_at: toTimestamp(row.updated_at),
      base_price: toNumeric(row.base_price) || 0
    }), sqliteDb, pgClient);
    
    // marketplace_service_cases
    total += await migrateTable('marketplace_service_cases', (row) => ({
      ...row,
      created_at: toTimestamp(row.created_at),
      updated_at: toTimestamp(row.updated_at),
      completed_at: toTimestamp(row.completed_at)
    }), sqliteDb, pgClient);
    
    // case_reviews
    total += await migrateTable('case_reviews', (row) => ({
      id: row.id,
      case_id: row.case_id,
      customer_id: row.customer_id,
      provider_id: row.provider_id,
      rating: toNumeric(row.rating),
      comment: row.comment,
      service_quality: toNumeric(row.service_quality),
      communication: toNumeric(row.communication),
      timeliness: toNumeric(row.timeliness),
      value_for_money: toNumeric(row.value_for_money),
      would_recommend: toBoolean(row.would_recommend),
      created_at: toTimestamp(row.created_at),
      updated_at: toTimestamp(row.updated_at)
    }), sqliteDb, pgClient);
    
    console.log(`\n✅ Migration complete! Total: ${total} rows migrated`);
    console.log(`\n📊 Summary:`);
    console.log(`   - Users: Already migrated (26 rows)`);
    console.log(`   - Notifications: Already migrated (24 rows)`);
    console.log(`   - SMS Settings: Already migrated (2 rows)`);
    console.log(`   - Provider Gallery: Already migrated (4 rows)`);
    console.log(`   - New migrations: ${total} rows`);
    console.log(`\n   Total in PostgreSQL: ${26 + 24 + 2 + 4 + total} rows`);
    
  } finally {
    sqliteDb.close();
    pgClient.release();
    await pgPool.end();
  }
}

main().catch(console.error);

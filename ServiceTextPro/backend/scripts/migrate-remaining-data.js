// Migrate remaining data by adding missing columns first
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

async function addMissingColumns(client) {
  console.log('🔧 Adding missing columns...\n');
  
  const alterations = [
    // service_provider_profiles
    { table: 'service_provider_profiles', column: 'base_price', type: 'NUMERIC(10,2) DEFAULT 0' },
    
    // marketplace_service_cases
    { table: 'marketplace_service_cases', column: 'completed_at', type: 'TIMESTAMP' },
    { table: 'marketplace_service_cases', column: 'completion_notes', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'category', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'contact_method', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'images', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'urgency', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'location', type: 'TEXT' },
    { table: 'marketplace_service_cases', column: 'budget', type: 'NUMERIC(10,2)' }
  ];
  
  for (const { table, column, type } of alterations) {
    try {
      await client.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} ${type}`);
      console.log(`✅ Added ${table}.${column}`);
    } catch (err) {
      console.log(`⚠️  ${table}.${column}: ${err.message.split('\n')[0]}`);
    }
  }
}

async function migrateServiceProviderProfiles(sqliteDb, pgClient) {
  console.log('\n📦 Migrating service_provider_profiles...');
  
  const rows = await new Promise((resolve, reject) => {
    sqliteDb.all('SELECT * FROM service_provider_profiles', (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
  
  let inserted = 0;
  let skipped = 0;
  
  for (const row of rows) {
    try {
      await pgClient.query(`
        INSERT INTO service_provider_profiles (
          id, user_id, business_name, service_category, description,
          experience_years, hourly_rate, city, neighborhood, address,
          latitude, longitude, phone_number, email, website_url,
          profile_image_url, is_verified, is_active, rating, total_reviews,
          created_at, updated_at, base_price
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
        ON CONFLICT (id) DO NOTHING
      `, [
        row.id, row.user_id, row.business_name, row.service_category, row.description,
        row.experience_years || 0, toNumeric(row.hourly_rate), row.city, row.neighborhood, row.address,
        toNumeric(row.latitude), toNumeric(row.longitude), row.phone_number, row.email, row.website_url,
        row.profile_image_url, toBoolean(row.is_verified), toBoolean(row.is_active), 
        toNumeric(row.rating) || 0, row.total_reviews || 0,
        toTimestamp(row.created_at), toTimestamp(row.updated_at), toNumeric(row.base_price) || 0
      ]);
      inserted++;
    } catch (err) {
      if (!err.message.includes('foreign key')) {
        console.log(`   ⚠️  ${err.message.split('\n')[0]}`);
      }
      skipped++;
    }
  }
  
  console.log(`   ✅ Migrated ${inserted}/${rows.length} rows (${skipped} skipped)`);
  return inserted;
}

async function migrateMarketplaceCases(sqliteDb, pgClient) {
  console.log('\n📦 Migrating marketplace_service_cases...');
  
  const rows = await new Promise((resolve, reject) => {
    sqliteDb.all('SELECT * FROM marketplace_service_cases', (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
  
  let inserted = 0;
  let skipped = 0;
  
  for (const row of rows) {
    try {
      // Map address to city/neighborhood if not present
      const city = row.city || row.address || '';
      const neighborhood = row.neighborhood || '';
      
      await pgClient.query(`
        INSERT INTO marketplace_service_cases (
          id, service_type, description, preferred_date, preferred_time,
          priority, city, neighborhood, phone, additional_details,
          provider_id, customer_id, customer_name, customer_email, customer_phone,
          provider_name, is_open_case, assignment_type, status, decline_reason,
          created_at, updated_at, completed_at, completion_notes,
          category, contact_method, images, urgency, location, budget
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30)
        ON CONFLICT (id) DO NOTHING
      `, [
        row.id, row.service_type, row.description, row.preferred_date, row.preferred_time,
        row.priority, city, neighborhood, row.phone, row.additional_details,
        row.provider_id, row.customer_id, row.customer_name || '', row.customer_email || '', row.customer_phone || '',
        row.provider_name, row.is_open_case, row.assignment_type, row.status, row.decline_reason,
        toTimestamp(row.created_at), toTimestamp(row.updated_at), toTimestamp(row.completed_at), row.completion_notes,
        row.category, row.contact_method, row.images, row.urgency, row.location, toNumeric(row.budget)
      ]);
      inserted++;
    } catch (err) {
      if (!err.message.includes('foreign key')) {
        console.log(`   ⚠️  ${err.message.split('\n')[0]}`);
      }
      skipped++;
    }
  }
  
  console.log(`   ✅ Migrated ${inserted}/${rows.length} rows (${skipped} skipped)`);
  return inserted;
}

async function migrateCaseReviews(sqliteDb, pgClient) {
  console.log('\n📦 Migrating case_reviews...');
  
  const rows = await new Promise((resolve, reject) => {
    sqliteDb.all('SELECT * FROM case_reviews', (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
  
  let inserted = 0;
  let skipped = 0;
  
  for (const row of rows) {
    try {
      await pgClient.query(`
        INSERT INTO case_reviews (
          id, case_id, customer_id, provider_id, rating, comment,
          service_quality, communication, timeliness, value_for_money,
          would_recommend, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (id) DO NOTHING
      `, [
        row.id, row.case_id, row.customer_id, row.provider_id, toNumeric(row.rating), row.comment,
        toNumeric(row.service_quality), toNumeric(row.communication), toNumeric(row.timeliness), 
        toNumeric(row.value_for_money), toBoolean(row.would_recommend),
        toTimestamp(row.created_at), toTimestamp(row.updated_at)
      ]);
      inserted++;
    } catch (err) {
      if (!err.message.includes('foreign key')) {
        console.log(`   ⚠️  ${err.message.split('\n')[0]}`);
      }
      skipped++;
    }
  }
  
  console.log(`   ✅ Migrated ${inserted}/${rows.length} rows (${skipped} skipped)`);
  return inserted;
}

async function main() {
  console.log('🚀 Migrating remaining SQLite data to PostgreSQL\n');
  
  const sqliteDb = new sqlite3.Database(SQLITE_DB_PATH);
  const pgClient = await pgPool.connect();
  
  try {
    await addMissingColumns(pgClient);
    
    const profiles = await migrateServiceProviderProfiles(sqliteDb, pgClient);
    const cases = await migrateMarketplaceCases(sqliteDb, pgClient);
    const reviews = await migrateCaseReviews(sqliteDb, pgClient);
    
    const total = profiles + cases + reviews;
    
    console.log(`\n✅ Migration complete!`);
    console.log(`\n📊 Final Summary:`);
    console.log(`   - Previously migrated: 56 rows`);
    console.log(`   - Service provider profiles: ${profiles} rows`);
    console.log(`   - Marketplace cases: ${cases} rows`);
    console.log(`   - Case reviews: ${reviews} rows`);
    console.log(`   - New total: ${56 + total} rows`);
    
  } finally {
    sqliteDb.close();
    pgClient.release();
    await pgPool.end();
  }
}

main().catch(console.error);

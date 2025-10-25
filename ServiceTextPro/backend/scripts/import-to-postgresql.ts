// Import JSON Data to PostgreSQL
// This script imports exported JSON data into PostgreSQL database

import { Pool } from 'pg';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../config/.env') });

const exportDir = path.join(process.cwd(), 'data', 'export');

// Create PostgreSQL connection
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'servicetext_pro',
  user: process.env.POSTGRES_USER || 'servicetextpro',
  password: process.env.POSTGRES_PASSWORD,
  ssl: process.env.POSTGRES_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Tables in dependency order (tables with foreign keys come after their references)
const tables = [
  'users',
  'gdpr_consents',
  'business_metrics',
  'service_provider_profiles',
  'provider_gallery',
  'provider_certificates',
  'service_categories',
  'provider_services',
  'provider_reviews',
  'marketplace_inquiries',
  'marketplace_conversations',
  'marketplace_chat_messages',
  'case_templates',
  'service_cases',
  'case_queue',
  'case_assignments',
  'service_provider_identifiers',
  'chat_tokens',
  'chat_sessions',
  'sp_referrals',
  'referral_clicks',
  'referral_rewards',
  'sp_referral_codes',
  'marketplace_service_cases',
  'case_screenshots',
  'sms_settings',
  'notifications'
];

async function importTable(tableName: string): Promise<void> {
  const filePath = path.join(exportDir, `${tableName}.json`);

  // Check if file exists
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  Skipping ${tableName} (no export file found)`);
    return;
  }

  const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  if (data.length === 0) {
    console.log(`⚠️  Skipping ${tableName} (no data to import)`);
    return;
  }

  // Get column names from first row
  const columns = Object.keys(data[0]);
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const columnNames = columns.join(', ');

  const query = `INSERT INTO ${tableName} (${columnNames}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;

  let imported = 0;
  for (const row of data) {
    try {
      const values = columns.map(col => row[col]);
      await pool.query(query, values);
      imported++;
    } catch (err: any) {
      console.error(`   ❌ Error importing row to ${tableName}:`, err.message);
    }
  }

  console.log(`✅ Imported ${imported}/${data.length} rows to ${tableName}`);
}

async function importAll() {
  console.log('🚀 Starting PostgreSQL data import...\n');

  try {
    // Test connection
    await pool.query('SELECT 1');
    console.log('✅ Connected to PostgreSQL database\n');

    for (const table of tables) {
      await importTable(table);
    }

    console.log('\n✅ Import complete!');
  } catch (err) {
    console.error('❌ Import failed:', err);
    throw err;
  } finally {
    await pool.end();
  }
}

importAll()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });

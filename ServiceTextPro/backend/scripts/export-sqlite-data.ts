// Export SQLite Data to JSON
// This script exports all data from SQLite database to JSON files for migration

import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'servicetext_pro.db');
const exportDir = path.join(process.cwd(), 'data', 'export');

// Create export directory
if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening SQLite database:', err);
    process.exit(1);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// Tables to export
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

async function exportTable(tableName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    db.all(`SELECT * FROM ${tableName}`, [], (err, rows) => {
      if (err) {
        // Table might not exist, skip it
        console.log(`⚠️  Skipping ${tableName} (table doesn't exist or error)`);
        resolve();
        return;
      }

      const filePath = path.join(exportDir, `${tableName}.json`);
      fs.writeFileSync(filePath, JSON.stringify(rows, null, 2));
      console.log(`✅ Exported ${rows.length} rows from ${tableName}`);
      resolve();
    });
  });
}

async function exportAll() {
  console.log('🚀 Starting SQLite data export...\n');

  for (const table of tables) {
    await exportTable(table);
  }

  console.log('\n✅ Export complete!');
  console.log(`📁 Data exported to: ${exportDir}`);
  
  db.close();
  process.exit(0);
}

exportAll().catch(err => {
  console.error('❌ Export failed:', err);
  db.close();
  process.exit(1);
});

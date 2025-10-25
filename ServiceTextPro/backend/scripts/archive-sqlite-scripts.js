// Script to archive old SQLite scripts
const fs = require('fs');
const path = require('path');

const backendRoot = path.join(__dirname, '..');
const archiveDir = path.join(__dirname, 'archive');

// Create archive directory if it doesn't exist
if (!fs.existsSync(archiveDir)) {
  fs.mkdirSync(archiveDir, { recursive: true });
  console.log('✅ Created archive directory');
}

// List of SQLite-related scripts to archive
const sqliteScripts = [
  'check-all-databases.js',
  'check-db.js',
  'check-schema.js',
  'check-tables.js',
  'check-table-structure.js',
  'compare-data-databases.js',
  'database-comparison.js',
  'quick-db-check.js',
  'check-all-tables.js', // Old SQLite version
];

console.log('📦 Archiving SQLite scripts...');
console.log('');

let archived = 0;
let notFound = 0;

sqliteScripts.forEach(script => {
  const sourcePath = path.join(backendRoot, script);
  const destPath = path.join(archiveDir, script);
  
  if (fs.existsSync(sourcePath)) {
    try {
      fs.renameSync(sourcePath, destPath);
      console.log(`✅ Archived: ${script}`);
      archived++;
    } catch (err) {
      console.log(`❌ Failed to archive ${script}: ${err.message}`);
    }
  } else {
    console.log(`⚠️  Not found: ${script}`);
    notFound++;
  }
});

console.log('');
console.log('📊 Summary:');
console.log(`   Archived: ${archived} files`);
console.log(`   Not found: ${notFound} files`);
console.log('');
console.log('✅ Archiving complete');
console.log(`📁 Archived files location: ${archiveDir}`);

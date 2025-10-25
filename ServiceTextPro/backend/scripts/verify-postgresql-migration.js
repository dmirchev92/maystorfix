const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

console.log('🔍 POSTGRESQL MIGRATION VERIFICATION');
console.log('='.repeat(60));
console.log('');

// Check .env file
const envPath = path.join(__dirname, '..', '.env');
console.log('📄 Checking .env file...');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  const hasDBType = envContent.includes('DB_TYPE=postgresql');
  const hasPostgresHost = envContent.includes('POSTGRES_HOST=');
  const hasPostgresDB = envContent.includes('POSTGRES_DB=');
  const hasPostgresUser = envContent.includes('POSTGRES_USER=');
  const hasPostgresPassword = envContent.includes('POSTGRES_PASSWORD=');
  
  console.log(`   DB_TYPE=postgresql: ${hasDBType ? '✅' : '❌'}`);
  console.log(`   POSTGRES_HOST: ${hasPostgresHost ? '✅' : '❌'}`);
  console.log(`   POSTGRES_DB: ${hasPostgresDB ? '✅' : '❌'}`);
  console.log(`   POSTGRES_USER: ${hasPostgresUser ? '✅' : '❌'}`);
  console.log(`   POSTGRES_PASSWORD: ${hasPostgresPassword ? '✅' : '❌'}`);
  
  if (hasDBType && hasPostgresHost && hasPostgresDB && hasPostgresUser && hasPostgresPassword) {
    console.log('   ✅ .env file is correctly configured for PostgreSQL');
  } else {
    console.log('   ❌ .env file is missing PostgreSQL configuration');
  }
} else {
  console.log('   ❌ .env file not found');
}

console.log('');

// Test PostgreSQL connection
console.log('🔌 Testing PostgreSQL connection...');
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'servicetext_pro',
  user: process.env.POSTGRES_USER || 'servicetextpro',
  password: process.env.POSTGRES_PASSWORD || 'C58acfd5c!',
});

pool.connect((err, client, release) => {
  if (err) {
    console.log('   ❌ Failed to connect to PostgreSQL');
    console.error('   Error:', err.message);
    pool.end();
    return;
  }
  
  console.log('   ✅ Successfully connected to PostgreSQL');
  
  // Get database info
  client.query('SELECT version()', (err, result) => {
    if (err) {
      console.error('   Error getting version:', err.message);
    } else {
      console.log('   PostgreSQL version:', result.rows[0].version.split(',')[0]);
    }
    
    // List all tables
    client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `, (err, result) => {
      if (err) {
        console.error('   Error listing tables:', err.message);
      } else {
        console.log('');
        console.log('📊 Tables in PostgreSQL database:');
        console.log('   Total tables:', result.rows.length);
        
        if (result.rows.length > 0) {
          result.rows.forEach((row, index) => {
            console.log(`   ${index + 1}. ${row.table_name}`);
          });
        } else {
          console.log('   ⚠️  No tables found - database may need initialization');
        }
      }
      
      release();
      pool.end();
      
      console.log('');
      console.log('='.repeat(60));
      console.log('✅ VERIFICATION COMPLETE');
    });
  });
});

// Check for SQLite references that should be removed
console.log('');
console.log('🔍 Checking for SQLite references...');

const filesToCheck = [
  'src/models/DatabaseFactory.ts',
  'src/models/SQLiteDatabase.ts',
  'package.json'
];

filesToCheck.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const sqliteCount = (content.match(/sqlite/gi) || []).length;
    console.log(`   ${file}: ${sqliteCount} SQLite references`);
  }
});

console.log('');
console.log('💡 RECOMMENDATIONS:');
console.log('   1. Keep DatabaseFactory.ts for abstraction (it\'s good design)');
console.log('   2. Keep SQLiteDatabase.ts for backward compatibility');
console.log('   3. Ensure all scripts use PostgreSQL credentials');
console.log('   4. Update package.json scripts to use PostgreSQL');
console.log('');

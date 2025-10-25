const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// PostgreSQL connection
const pgPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

// SQLite connection
const sqliteDbPath = path.join(__dirname, '../data/servicetext_pro.db');
const sqliteDb = new sqlite3.Database(sqliteDbPath);

async function verifyMigration() {
  console.log('🔍 Starting migration verification...\n');

  try {
    // 1. Compare table counts
    console.log('📊 Comparing table row counts:\n');
    
    const tables = [
      'users',
      'service_provider_profiles',
      'marketplace_service_cases',
      'case_reviews',
      'conversations',
      'messages',
      'notifications',
      'case_declines',
      'case_income'
    ];

    for (const table of tables) {
      try {
        // Get SQLite count
        const sqliteCount = await new Promise((resolve, reject) => {
          sqliteDb.get(`SELECT COUNT(*) as count FROM ${table}`, (err, row) => {
            if (err) {
              if (err.message.includes('no such table')) {
                resolve(0);
              } else {
                reject(err);
              }
            } else {
              resolve(row.count);
            }
          });
        });

        // Get PostgreSQL count
        const pgResult = await pgPool.query(`SELECT COUNT(*) as count FROM ${table}`);
        const pgCount = parseInt(pgResult.rows[0].count);

        const match = sqliteCount === pgCount;
        const icon = match ? '✅' : '❌';
        
        console.log(`${icon} ${table.padEnd(35)} SQLite: ${sqliteCount.toString().padStart(6)} | PostgreSQL: ${pgCount.toString().padStart(6)}`);
        
        if (!match) {
          console.log(`   ⚠️  Difference: ${pgCount - sqliteCount} rows`);
        }
      } catch (error) {
        console.log(`⚠️  ${table.padEnd(35)} Error: ${error.message}`);
      }
    }

    // 2. Check for missing tables in PostgreSQL
    console.log('\n📋 Checking for missing tables:\n');
    
    const sqliteTables = await new Promise((resolve, reject) => {
      sqliteDb.all(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(r => r.name));
        }
      );
    });

    const pgTablesResult = await pgPool.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public'"
    );
    const pgTables = pgTablesResult.rows.map(r => r.tablename);

    const missingInPg = sqliteTables.filter(t => !pgTables.includes(t));
    const extraInPg = pgTables.filter(t => !sqliteTables.includes(t));

    if (missingInPg.length > 0) {
      console.log('❌ Tables in SQLite but missing in PostgreSQL:');
      missingInPg.forEach(t => console.log(`   - ${t}`));
    } else {
      console.log('✅ All SQLite tables exist in PostgreSQL');
    }

    if (extraInPg.length > 0) {
      console.log('\n📌 Extra tables in PostgreSQL (not in SQLite):');
      extraInPg.forEach(t => console.log(`   - ${t}`));
    }

    // 3. Check data types for critical columns
    console.log('\n🔧 Checking critical column types:\n');

    const criticalColumns = [
      { table: 'users', column: 'id', expectedType: 'text' },
      { table: 'users', column: 'email', expectedType: 'text' },
      { table: 'users', column: 'role', expectedType: 'text' },
      { table: 'service_provider_profiles', column: 'rating', expectedType: 'numeric' },
      { table: 'service_provider_profiles', column: 'total_reviews', expectedType: 'integer' },
      { table: 'marketplace_service_cases', column: 'status', expectedType: 'text' },
      { table: 'marketplace_service_cases', column: 'customer_id', expectedType: 'text' },
      { table: 'case_reviews', column: 'would_recommend', expectedType: 'boolean' },
      { table: 'notifications', column: 'data', expectedType: 'jsonb' }
    ];

    for (const { table, column, expectedType } of criticalColumns) {
      try {
        const result = await pgPool.query(`
          SELECT data_type, udt_name 
          FROM information_schema.columns 
          WHERE table_name = $1 AND column_name = $2
        `, [table, column]);

        if (result.rows.length > 0) {
          const actualType = result.rows[0].data_type;
          const match = actualType.includes(expectedType) || result.rows[0].udt_name === expectedType;
          const icon = match ? '✅' : '⚠️';
          console.log(`${icon} ${table}.${column.padEnd(20)} Type: ${actualType}`);
        } else {
          console.log(`❌ ${table}.${column.padEnd(20)} Column not found!`);
        }
      } catch (error) {
        console.log(`❌ ${table}.${column.padEnd(20)} Error: ${error.message}`);
      }
    }

    // 4. Sample data comparison for users table
    console.log('\n👤 Sampling user data:\n');
    
    const sqliteUsers = await new Promise((resolve, reject) => {
      sqliteDb.all('SELECT id, email, role FROM users LIMIT 5', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    for (const user of sqliteUsers) {
      const pgUser = await pgPool.query(
        'SELECT id, email, role FROM users WHERE id = $1',
        [user.id]
      );

      if (pgUser.rows.length > 0) {
        const match = pgUser.rows[0].email === user.email && pgUser.rows[0].role === user.role;
        const icon = match ? '✅' : '❌';
        console.log(`${icon} User: ${user.email.padEnd(30)} Role: ${user.role}`);
      } else {
        console.log(`❌ User: ${user.email.padEnd(30)} NOT FOUND in PostgreSQL`);
      }
    }

    // 5. Check for NULL customer_ids in cases
    console.log('\n🔍 Checking for cases with NULL customer_id:\n');
    
    const nullCustomerIds = await pgPool.query(
      'SELECT COUNT(*) as count FROM marketplace_service_cases WHERE customer_id IS NULL'
    );
    const nullCount = parseInt(nullCustomerIds.rows[0].count);
    
    if (nullCount > 0) {
      console.log(`⚠️  Found ${nullCount} cases with NULL customer_id`);
      
      // Show sample
      const samples = await pgPool.query(
        'SELECT id, service_type, status, created_at FROM marketplace_service_cases WHERE customer_id IS NULL LIMIT 5'
      );
      console.log('\n   Sample cases:');
      samples.rows.forEach(c => {
        console.log(`   - ${c.id.substring(0, 8)}... | ${c.service_type} | ${c.status} | ${c.created_at}`);
      });
    } else {
      console.log('✅ All cases have customer_id set');
    }

    // 6. Check indexes
    console.log('\n📑 Checking indexes:\n');
    
    const indexes = await pgPool.query(`
      SELECT tablename, indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      ORDER BY tablename, indexname
    `);
    
    console.log(`Found ${indexes.rows.length} indexes in PostgreSQL`);
    
    // Group by table
    const indexesByTable = {};
    indexes.rows.forEach(idx => {
      if (!indexesByTable[idx.tablename]) {
        indexesByTable[idx.tablename] = [];
      }
      indexesByTable[idx.tablename].push(idx.indexname);
    });
    
    Object.keys(indexesByTable).sort().forEach(table => {
      console.log(`\n   ${table}:`);
      indexesByTable[table].forEach(idx => {
        console.log(`      - ${idx}`);
      });
    });

    console.log('\n✅ Migration verification complete!\n');

  } catch (error) {
    console.error('❌ Error during verification:', error);
  } finally {
    await pgPool.end();
    sqliteDb.close();
  }
}

verifyMigration().catch(console.error);

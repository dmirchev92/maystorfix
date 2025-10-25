const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

async function createCaseDeclinesTable() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Creating case_declines table...\n');
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS case_declines (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES marketplace_service_cases(id) ON DELETE CASCADE,
        FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(case_id, provider_id)
      )
    `);
    
    console.log('✅ case_declines table created successfully');
    
    // Create indexes for better query performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_case_declines_case ON case_declines(case_id);
    `);
    console.log('✅ Created index on case_id');
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_case_declines_provider ON case_declines(provider_id);
    `);
    console.log('✅ Created index on provider_id');
    
    console.log('\n✅ Case declines table setup complete!');
    
  } catch (error) {
    console.error('❌ Error creating table:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

createCaseDeclinesTable().catch(console.error);

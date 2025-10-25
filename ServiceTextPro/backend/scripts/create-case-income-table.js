const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

async function createCaseIncomeTable() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Creating case_income table...\n');
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS case_income (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        customer_id TEXT,
        amount NUMERIC(10,2) NOT NULL,
        currency TEXT DEFAULT 'BGN',
        payment_method TEXT,
        notes TEXT,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES marketplace_service_cases(id) ON DELETE CASCADE,
        FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
    console.log('✅ case_income table created successfully');
    
    // Create indexes for better query performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_case_income_provider ON case_income(provider_id);
    `);
    console.log('✅ Created index on provider_id');
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_case_income_case ON case_income(case_id);
    `);
    console.log('✅ Created index on case_id');
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_case_income_recorded_at ON case_income(recorded_at);
    `);
    console.log('✅ Created index on recorded_at');
    
    console.log('\n✅ Income tracking table setup complete!');
    
  } catch (error) {
    console.error('❌ Error creating table:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

createCaseIncomeTable().catch(console.error);

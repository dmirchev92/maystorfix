const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: process.env.POSTGRES_PASSWORD || 'password'
});

async function checkCases() {
  try {
    console.log('Connecting to database...');
    
    // Check total cases
    const totalResult = await pool.query('SELECT COUNT(*) as count FROM marketplace_service_cases');
    console.log('\n📊 Total cases:', totalResult.rows[0].count);
    
    // Check unassigned cases
    const unassignedResult = await pool.query('SELECT COUNT(*) as count FROM marketplace_service_cases WHERE provider_id IS NULL');
    console.log('📊 Unassigned cases (provider_id IS NULL):', unassignedResult.rows[0].count);
    
    // Get recent cases
    const casesResult = await pool.query(`
      SELECT 
        id, 
        service_type, 
        status, 
        provider_id,
        customer_id,
        CASE WHEN provider_id IS NULL THEN 'YES' ELSE 'NO' END as is_unassigned,
        created_at 
      FROM marketplace_service_cases 
      ORDER BY created_at DESC 
      LIMIT 10
    `);
    
    console.log('\n📋 Recent 10 cases:');
    console.log('='.repeat(120));
    casesResult.rows.forEach((row, i) => {
      console.log(`${i+1}. ID: ${row.id.substring(0, 8)}... | Type: ${row.service_type} | Status: ${row.status} | Unassigned: ${row.is_unassigned} | Created: ${row.created_at}`);
    });
    
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkCases();

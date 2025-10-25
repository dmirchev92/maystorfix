const { Pool } = require('pg');
const XLSX = require('xlsx');
const path = require('path');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!',
  ssl: false
});

async function exportMigrationReport() {
  console.log('📊 Generating migration report...\n');

  try {
    // Get all tables
    const tablesResult = await pool.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);
    
    const existingTables = tablesResult.rows.map(r => r.tablename);

    // 1. Tables Overview Sheet
    const tablesOverview = [];
    
    const tablesByFeature = {
      'User Management': ['users', 'service_provider_profiles', 'provider_certificates', 'provider_gallery', 'provider_services'],
      'Case Management': ['marketplace_service_cases', 'case_declines', 'case_queue', 'case_screenshots', 'case_assignments'],
      'Chat System': ['marketplace_conversations', 'marketplace_chat_messages', 'chat_tokens', 'chat_sessions'],
      'Reviews & Ratings': ['case_reviews', 'provider_reviews'],
      'Notifications': ['notifications'],
      'Income Tracking': ['case_income'],
      'Referral System': ['sp_referral_codes', 'sp_referrals', 'referral_clicks', 'referral_rewards'],
      'Business Metrics': ['business_metrics'],
      'SMS Settings': ['sms_settings'],
      'Security & GDPR': ['gdpr_consents', 'service_provider_identifiers']
    };

    for (const [feature, tables] of Object.entries(tablesByFeature)) {
      for (const table of tables) {
        const exists = existingTables.includes(table);
        tablesOverview.push({
          'Feature': feature,
          'Table Name': table,
          'Status': exists ? 'EXISTS' : 'MISSING',
          'Ready': exists ? 'YES' : 'NO'
        });
      }
    }

    // 2. Table Details Sheet
    const tableDetails = [];
    
    for (const table of existingTables) {
      // Get row count
      const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${table}`);
      const rowCount = parseInt(countResult.rows[0].count);

      // Get column count
      const columnsResult = await pool.query(`
        SELECT COUNT(*) as count
        FROM information_schema.columns
        WHERE table_name = $1
      `, [table]);
      const columnCount = parseInt(columnsResult.rows[0].count);

      // Get indexes count
      const indexesResult = await pool.query(`
        SELECT COUNT(*) as count
        FROM pg_indexes
        WHERE tablename = $1
      `, [table]);
      const indexCount = parseInt(indexesResult.rows[0].count);

      tableDetails.push({
        'Table Name': table,
        'Row Count': rowCount,
        'Column Count': columnCount,
        'Index Count': indexCount,
        'Has Data': rowCount > 0 ? 'YES' : 'NO'
      });
    }

    // 3. Column Details Sheet
    const columnDetails = [];
    
    const criticalTables = [
      'users',
      'service_provider_profiles',
      'marketplace_service_cases',
      'marketplace_conversations',
      'marketplace_chat_messages',
      'case_reviews',
      'notifications',
      'case_income'
    ];

    for (const table of criticalTables) {
      if (existingTables.includes(table)) {
        const columnsResult = await pool.query(`
          SELECT 
            column_name, 
            data_type, 
            is_nullable,
            column_default
          FROM information_schema.columns
          WHERE table_name = $1
          ORDER BY ordinal_position
        `, [table]);

        for (const col of columnsResult.rows) {
          columnDetails.push({
            'Table': table,
            'Column Name': col.column_name,
            'Data Type': col.data_type,
            'Nullable': col.is_nullable,
            'Default': col.column_default || 'None'
          });
        }
      }
    }

    // 4. Indexes Sheet
    const indexDetails = [];
    
    const indexesResult = await pool.query(`
      SELECT 
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname
    `);

    for (const idx of indexesResult.rows) {
      indexDetails.push({
        'Table': idx.tablename,
        'Index Name': idx.indexname,
        'Definition': idx.indexdef
      });
    }

    // 5. Summary Sheet
    const summary = [
      { 'Metric': 'Total Tables', 'Value': existingTables.length },
      { 'Metric': 'Required Tables', 'Value': Object.values(tablesByFeature).flat().length },
      { 'Metric': 'Missing Tables', 'Value': tablesOverview.filter(t => t.Status === 'MISSING').length },
      { 'Metric': 'Migration Status', 'Value': tablesOverview.every(t => t.Status === 'EXISTS') ? 'COMPLETE' : 'INCOMPLETE' },
      { 'Metric': '', 'Value': '' },
      { 'Metric': 'User Management Tables', 'Value': tablesByFeature['User Management'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['User Management'].length },
      { 'Metric': 'Case Management Tables', 'Value': tablesByFeature['Case Management'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Case Management'].length },
      { 'Metric': 'Chat System Tables', 'Value': tablesByFeature['Chat System'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Chat System'].length },
      { 'Metric': 'Reviews & Ratings Tables', 'Value': tablesByFeature['Reviews & Ratings'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Reviews & Ratings'].length },
      { 'Metric': 'Notifications Tables', 'Value': tablesByFeature['Notifications'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Notifications'].length },
      { 'Metric': 'Income Tracking Tables', 'Value': tablesByFeature['Income Tracking'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Income Tracking'].length },
      { 'Metric': 'Referral System Tables', 'Value': tablesByFeature['Referral System'].filter(t => existingTables.includes(t)).length + '/' + tablesByFeature['Referral System'].length },
    ];

    // Create workbook
    const wb = XLSX.utils.book_new();

    // Add sheets
    const ws1 = XLSX.utils.json_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, ws1, 'Summary');

    const ws2 = XLSX.utils.json_to_sheet(tablesOverview);
    XLSX.utils.book_append_sheet(wb, ws2, 'Tables Overview');

    const ws3 = XLSX.utils.json_to_sheet(tableDetails);
    XLSX.utils.book_append_sheet(wb, ws3, 'Table Details');

    const ws4 = XLSX.utils.json_to_sheet(columnDetails);
    XLSX.utils.book_append_sheet(wb, ws4, 'Column Details');

    const ws5 = XLSX.utils.json_to_sheet(indexDetails);
    XLSX.utils.book_append_sheet(wb, ws5, 'Indexes');

    // Save file
    const outputPath = path.join(__dirname, '../reports/migration-report.xlsx');
    
    // Create reports directory if it doesn't exist
    const fs = require('fs');
    const reportsDir = path.join(__dirname, '../reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    XLSX.writeFile(wb, outputPath);

    console.log('✅ Migration report generated successfully!');
    console.log(`📁 File saved to: ${outputPath}`);
    console.log('\n📊 Report contains:');
    console.log('   - Summary: Overview of migration status');
    console.log('   - Tables Overview: All tables by feature');
    console.log('   - Table Details: Row counts and structure info');
    console.log('   - Column Details: Detailed column information');
    console.log('   - Indexes: All database indexes');

  } catch (error) {
    console.error('❌ Error generating report:', error);
  } finally {
    await pool.end();
  }
}

exportMigrationReport().catch(console.error);

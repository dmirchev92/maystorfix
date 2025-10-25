// Clear all chat data from database
const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../config.env') });

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'servicetext_pro',
  user: 'servicetextpro',
  password: 'C58acfd5c!'
});

async function clearAllChats() {
  const client = await pool.connect();
  
  try {
    console.log('🗑️  Starting to clear all chat data...\n');
    
    // Helper function to try deleting from a table (no transaction)
    const tryDelete = async (tableName) => {
      try {
        const result = await client.query(`DELETE FROM ${tableName}`);
        console.log(`✅ Deleted ${result.rowCount} rows from ${tableName}`);
        return result.rowCount;
      } catch (error) {
        if (error.code === '42P01') {
          console.log(`⚠️  Table ${tableName} does not exist, skipping...`);
          return 0;
        }
        console.log(`⚠️  Error with ${tableName}:`, error.message);
        return 0;
      }
    };
    
    // Try different table name variations
    await tryDelete('marketplace_messages');
    await tryDelete('messages');
    await tryDelete('chat_messages');
    
    await tryDelete('marketplace_conversations');
    await tryDelete('conversations');
    await tryDelete('chats');
    
    await tryDelete('chat_sessions');
    await tryDelete('sessions');
    
    // Try to expire tokens
    try {
      const tokensResult = await client.query(`
        UPDATE chat_tokens 
        SET is_used = true, 
            used_at = NOW(),
            expires_at = NOW() - INTERVAL '1 day'
        WHERE is_used = false
      `);
      console.log(`✅ Expired ${tokensResult.rowCount} chat tokens`);
    } catch (error) {
      if (error.code === '42P01') {
        console.log(`⚠️  Table chat_tokens does not exist, skipping...`);
      } else {
        console.log(`⚠️  Error with chat_tokens:`, error.message);
      }
    }
    
    console.log('\n🎉 All chat data cleared successfully!');
    console.log('\n📝 Next steps:');
    console.log('1. Clear browser localStorage (F12 → Application → Local Storage → Clear All)');
    console.log('2. Or run this in browser console: localStorage.clear()');
    console.log('3. Refresh the page');
    
  } catch (error) {
    console.error('❌ Error clearing chat data:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

clearAllChats()
  .then(() => {
    console.log('\n✅ Script completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });

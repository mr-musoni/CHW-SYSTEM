const db = require('./src/config/database');

async function checkMessagesTable() {
  try {
    console.log('🔍 Checking if messages table exists...\n');

    // Check if table exists
    const tableCheck = await db.query(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'messages'
      );
    `);

    if (tableCheck.rows[0].exists) {
      console.log('✅ Messages table exists\n');

      // Get column info
      const columnsResult = await db.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'messages'
        ORDER BY ordinal_position;
      `);

      console.log('📋 Messages table columns:');
      columnsResult.rows.forEach(col => {
        console.log(`  - ${col.column_name} (${col.data_type})`);
      });

      // Count messages
      const countResult = await db.query('SELECT COUNT(*) FROM messages');
      console.log(`\n📊 Total messages: ${countResult.rows[0].count}`);

    } else {
      console.log('❌ Messages table does NOT exist');
      console.log('\nCreating messages table...');
      
      const createTableSQL = `
        CREATE TABLE IF NOT EXISTS messages (
          message_id SERIAL PRIMARY KEY,
          sender_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
          receiver_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
          referral_id INTEGER REFERENCES referrals(referral_id) ON DELETE CASCADE,
          subject VARCHAR(255),
          content TEXT NOT NULL,
          is_read BOOLEAN DEFAULT FALSE,
          read_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
        CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
        CREATE INDEX IF NOT EXISTS idx_messages_referral ON messages(referral_id);
        CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
        CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
      `;
      
      await db.query(createTableSQL);
      console.log('✅ Messages table created successfully\n');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkMessagesTable().then(() => process.exit(0));

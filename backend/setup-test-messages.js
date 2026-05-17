const db = require('./src/config/database');

async function setupTestMessages() {
  try {
    console.log('🔧 Setting up test messages...\n');

    // Step 1: Clear existing messages
    console.log('Step 1: Clearing existing messages...');
    await db.query('DELETE FROM messages');
    console.log('✅ Cleared\n');

    // Step 2: Create test message from user 1 to user 7
    console.log('Step 2: Creating test message (User 1 -> User 7)...');
    const insertResult = await db.query(
      `INSERT INTO messages (sender_id, receiver_id, subject, content, is_read)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING message_id, created_at`,
      [1, 7, 'Test Message', 'This is a test message to verify the API works', false]
    );
    console.log(`✅ Created message ID: ${insertResult.rows[0].message_id}\n`);

    // Step 3: Create another test message
    console.log('Step 3: Creating another test message (User 4 -> User 7)...');
    const insertResult2 = await db.query(
      `INSERT INTO messages (sender_id, receiver_id, subject, content, is_read)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING message_id, created_at`,
      [4, 7, 'Test Message 2', 'Another test message', true]
    );
    console.log(`✅ Created message ID: ${insertResult2.rows[0].message_id}\n`);

    // Step 4: Verify messages are retrievable
    console.log('Step 4: Verifying messages can be retrieved...');
    const messages = await db.query(
      `SELECT m.message_id,
              m.sender_id,
              m.receiver_id,
              m.subject,
              m.content,
              m.is_read,
              u_sender.name AS sender_name
       FROM messages m
       LEFT JOIN users u_sender ON m.sender_id = u_sender.user_id
       WHERE m.receiver_id = $1
       ORDER BY m.created_at DESC`,
      [7]
    );

    console.log(`✅ Retrieved ${messages.rows.length} messages\n`);
    
    console.log('📋 Messages:');
    messages.rows.forEach((msg, idx) => {
      console.log(`\n  Message ${idx + 1}:`);
      console.log(`    From: ${msg.sender_name}`);
      console.log(`    Subject: ${msg.subject}`);
      console.log(`    Content: ${msg.content}`);
      console.log(`    Read: ${msg.is_read}`);
    });

    console.log('\n✅ Test data created successfully!');
    console.log('   User ID 7 now has 2 test messages');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

setupTestMessages().then(() => process.exit(0));

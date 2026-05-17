const db = require('./src/config/database');
const jwt = require('jsonwebtoken');

async function testMessagesEndpoint() {
  try {
    console.log('🧪 Testing Messages Endpoint\n');

    // Step 1: Check database
    console.log('Step 1: Checking messages table...');
    const messagesCount = await db.query('SELECT COUNT(*) FROM messages');
    console.log(`✅ Found ${messagesCount.rows[0].count} messages in database\n`);

    // Step 2: Create a valid JWT token for user ID 7
    console.log('Step 2: Creating test JWT token for user 7...');
    const token = jwt.sign(
      { user_id: 7, email: 'admin@healthplatform.rw', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    console.log(`✅ Token created: ${token.substring(0, 20)}...\n`);

    // Step 3: Simulate the database queries that the API will run
    console.log('Step 3: Testing database query that API uses...');
    const messages = await db.query(
      `SELECT m.message_id,
              m.referral_id,
              m.sender_id,
              m.receiver_id,
              m.subject,
              m.content,
              m.is_read,
              m.read_at,
              m.created_at,
              m.updated_at,
              COALESCE(u_sender.name, 'Unknown Sender') AS sender_name,
              COALESCE(u_receiver.name, 'Unknown Receiver') AS receiver_name,
              COALESCE(r.referral_number, NULL) AS referral_number,
              COALESCE(p.name, NULL) AS patient_name
       FROM messages m
       LEFT JOIN users u_sender ON m.sender_id = u_sender.user_id
       LEFT JOIN users u_receiver ON m.receiver_id = u_receiver.user_id
       LEFT JOIN referrals r ON m.referral_id = r.referral_id
       LEFT JOIN patients p ON r.patient_id = p.patient_id
       WHERE m.receiver_id = $1
       ORDER BY m.created_at DESC`,
      [7]
    );

    console.log(`✅ Query executed successfully`);
    console.log(`   Returned ${messages.rows.length} messages\n`);

    if (messages.rows.length > 0) {
      console.log('📋 Sample message:');
      const msg = messages.rows[0];
      console.log(`   ID: ${msg.message_id}`);
      console.log(`   From: ${msg.sender_name}`);
      console.log(`   Subject: ${msg.subject}`);
      console.log(`   Is Read: ${msg.is_read}\n`);
    }

    // Step 4: Test unread count
    console.log('Step 4: Testing unread count query...');
    const unreadResult = await db.query(
      `SELECT COUNT(*) as unread_count 
       FROM messages 
       WHERE receiver_id = $1 AND is_read = false`,
      [7]
    );

    const unreadCount = parseInt(unreadResult.rows[0].unread_count);
    console.log(`✅ Found ${unreadCount} unread messages\n`);

    console.log('✅ All database queries work correctly!');
    console.log('\n🎯 Messages API should now work in the frontend');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n📝 Full error:', error);
    process.exit(1);
  }
}

testMessagesEndpoint().then(() => process.exit(0));

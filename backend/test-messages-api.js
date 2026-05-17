const axios = require('axios');
const jwt = require('jsonwebtoken');

const API_URL = 'http://localhost:5000/api';
const JWT_SECRET = '1234asd@#$'; // From .env

async function testMessagesAPI() {
  try {
    console.log('🧪 Testing Messages API End-to-End\n');

    // Create a valid JWT token for user 7 (Admin)
    const token = jwt.sign(
      { user_id: 7, email: 'admin@healthplatform.rw', role: 'admin' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    console.log('Test 1: Get all messages for user 7...');
    try {
      const response = await axios.get(`${API_URL}/messages`, { headers });
      console.log(`✅ Success! Got ${response.data.messages.length} messages`);
      console.log(`   Response format: success=${response.data.success}, messages=${Array.isArray(response.data.messages) ? 'array' : 'not array'}\n`);
      
      if (response.data.messages.length > 0) {
        const msg = response.data.messages[0];
        console.log('   Sample message:');
        console.log(`     - ID: ${msg.message_id}`);
        console.log(`     - From: ${msg.sender_name}`);
        console.log(`     - Subject: ${msg.subject}`);
        console.log(`     - Content: ${msg.content.substring(0, 40)}...`);
        console.log(`     - Is Read: ${msg.is_read}\n`);
      }
    } catch (err) {
      console.error(`❌ Failed:`, err.response?.data || err.message);
    }

    console.log('Test 2: Get unread count for user 7...');
    try {
      const response = await axios.get(`${API_URL}/messages/unread/count`, { headers });
      console.log(`✅ Success! ${response.data.unreadCount} unread messages\n`);
    } catch (err) {
      console.error(`❌ Failed:`, err.response?.data || err.message);
    }

    console.log('Test 3: Send a message from user 7 to user 1...');
    try {
      const response = await axios.post(`${API_URL}/messages`, {
        recipient_id: 1,
        subject: 'Test Reply',
        content: 'This is a test reply message',
        referral_id: null
      }, { headers });
      console.log(`✅ Success! Message sent with ID ${response.data.messageId}\n`);
    } catch (err) {
      console.error(`❌ Failed:`, err.response?.data || err.message);
    }

    console.log('Test 4: Mark message as read...');
    try {
      // Try to mark the first message as read
      const response = await axios.put(`${API_URL}/messages/9/read`, {}, { headers });
      console.log(`✅ Success! Message marked as read\n`);
    } catch (err) {
      console.error(`❌ Failed:`, err.response?.data || err.message);
    }

    console.log('✅ All tests completed!');

  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  }
}

// Wait for server to be ready
setTimeout(testMessagesAPI, 1000);

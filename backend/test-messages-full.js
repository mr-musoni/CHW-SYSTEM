const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

async function testMessagesAPI() {
  try {
    console.log('🧪 Testing Messages API...\n');

    // Step 1: Login to get a valid token
    console.log('Step 1: Logging in to get valid token...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@healthplatform.rw',
      password: 'password123'
    });

    const token = loginResponse.data.token;
    console.log('✅ Login successful, token obtained\n');

    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // Step 2: Get all messages
    console.log('Step 2: Getting all messages...');
    try {
      const messagesResponse = await axios.get(`${API_URL}/messages`, { headers });
      console.log('✅ GET /messages SUCCESS');
      console.log('   Messages:', messagesResponse.data.messages?.length || 0);
    } catch (err) {
      console.error('❌ GET /messages FAILED');
      console.error('   Error:', err.response?.data || err.message);
    }
    console.log('');

    // Step 3: Get unread count
    console.log('Step 3: Getting unread count...');
    try {
      const unreadResponse = await axios.get(`${API_URL}/messages/unread/count`, { headers });
      console.log('✅ GET /messages/unread/count SUCCESS');
      console.log('   Unread count:', unreadResponse.data.unreadCount);
    } catch (err) {
      console.error('❌ GET /messages/unread/count FAILED');
      console.error('   Error:', err.response?.data || err.message);
    }
    console.log('');

    // Step 4: Send a message
    console.log('Step 4: Sending a test message...');
    try {
      const sendResponse = await axios.post(`${API_URL}/messages`, {
        recipient_id: 2,
        subject: 'Test Message',
        content: 'This is a test message from the API',
        referral_id: null
      }, { headers });
      console.log('✅ POST /messages SUCCESS');
      console.log('   Message ID:', sendResponse.data.messageId);
    } catch (err) {
      console.error('❌ POST /messages FAILED');
      console.error('   Error:', err.response?.data || err.message);
    }
    console.log('');

    console.log('✅ All diagnostic tests completed!');

  } catch (error) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  }
}

testMessagesAPI().then(() => process.exit(0));

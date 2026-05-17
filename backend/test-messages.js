const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Test token (you'll need a valid token from logging in)
const testToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxLCJlbWFpbCI6ImhjeHd6QGdtYWlsLmNvbSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTczODk2OTk5M30.BxRh8-TvBfDrK8WdscqZk-dFTL_O5HL-8N0VYSx6DAA';

async function testMessagesAPI() {
  try {
    console.log('🧪 Testing Messages API...\n');

    const headers = {
      Authorization: `Bearer ${testToken}`,
      'Content-Type': 'application/json'
    };

    // Test 1: Get all messages
    console.log('Test 1: Getting all messages...');
    const messagesResponse = await axios.get(`${API_URL}/messages`, { headers });
    console.log('✅ GET /messages:', messagesResponse.data);
    console.log('');

    // Test 2: Get unread count
    console.log('Test 2: Getting unread count...');
    const unreadResponse = await axios.get(`${API_URL}/messages/unread/count`, { headers });
    console.log('✅ GET /messages/unread/count:', unreadResponse.data);
    console.log('');

    // Test 3: Send a message
    console.log('Test 3: Sending a message...');
    const sendResponse = await axios.post(`${API_URL}/messages`, {
      recipient_id: 2,
      subject: 'Test Message',
      content: 'This is a test message',
      referral_id: null
    }, { headers });
    console.log('✅ POST /messages:', sendResponse.data);
    console.log('');

    console.log('✅ All tests passed!');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    process.exit(1);
  }
}

testMessagesAPI();

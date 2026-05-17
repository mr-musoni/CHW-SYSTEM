const fetch = require('node-fetch');

const API_BASE = 'http://localhost:5000/api';

async function testPasswordReset() {
  try {
    console.log('🔐 Testing Password Reset Flow...\n');

    // Test 1: Request password reset
    console.log('1️⃣  Requesting password reset for test@example.com...');
    const step1 = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'musoni.samuel92@gmail.com' })
    });
    const result1 = await step1.json();
    console.log('Response:', result1);
    console.log('Status:', step1.status);

    if (result1.resetCode) {
      console.log(`\n✅ Reset code (dev mode): ${result1.resetCode}\n`);

      // Test 2: Verify and reset password
      console.log('2️⃣  Resetting password with code...');
      const step2 = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'musoni.samuel92@gmail.com',
          code: result1.resetCode,
          newPassword: 'newPassword123'
        })
      });
      const result2 = await step2.json();
      console.log('Response:', result2);
      console.log('Status:', step2.status);

      if (result2.success) {
        console.log('\n✅ Password reset successful!');
      } else {
        console.log('\n❌ Password reset failed:', result2.message);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testPasswordReset();

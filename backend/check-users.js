const db = require('./src/config/database');

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...\n');

    const result = await db.query(`
      SELECT user_id, email, name, role 
      FROM users 
      LIMIT 10
    `);

    if (result.rows.length === 0) {
      console.log('❌ No users found in database');
    } else {
      console.log('✅ Users found:\n');
      result.rows.forEach(user => {
        console.log(`  ID: ${user.user_id}`);
        console.log(`  Email: ${user.email}`);
        console.log(`  Name: ${user.name}`);
        console.log(`  Role: ${user.role}\n`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkUsers().then(() => process.exit(0));

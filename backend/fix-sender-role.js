const db = require('./src/config/database');

async function fixSenderRoleColumn() {
  try {
    console.log('🔧 Making sender_role column nullable...\n');

    // Make sender_role nullable
    await db.query(`
      ALTER TABLE messages
      ALTER COLUMN sender_role DROP NOT NULL
    `);
    console.log('✅ sender_role is now nullable\n');

    console.log('✅ Schema fixed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixSenderRoleColumn().then(() => process.exit(0));

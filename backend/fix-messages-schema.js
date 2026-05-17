const db = require('./src/config/database');

async function fixMessagesSchema() {
  try {
    console.log('🔧 Fixing messages table schema...\n');

    // Step 1: Check current schema
    console.log('Step 1: Checking current schema...');
    const columnsResult = await db.query(`
      SELECT column_name, is_nullable, data_type
      FROM information_schema.columns
      WHERE table_name = 'messages'
      ORDER BY ordinal_position
    `);

    console.log('📋 Current columns:\n');
    columnsResult.rows.forEach(col => {
      const nullable = col.is_nullable === 'YES' ? 'NULLABLE' : 'NOT NULL';
      console.log(`  ${col.column_name.padEnd(20)} ${col.data_type.padEnd(30)} ${nullable}`);
    });

    // Step 2: Make referral_id nullable
    console.log('\nStep 2: Making referral_id nullable...');
    const alterResult = await db.query(`
      ALTER TABLE messages
      ALTER COLUMN referral_id DROP NOT NULL
    `);
    console.log('✅ Updated\n');

    // Step 3: Verify schema changed
    console.log('Step 3: Verifying schema change...');
    const verifyResult = await db.query(`
      SELECT column_name, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'messages' AND column_name = 'referral_id'
    `);

    const referralIdInfo = verifyResult.rows[0];
    console.log(`✅ referral_id is now ${referralIdInfo.is_nullable === 'YES' ? 'NULLABLE' : 'NOT NULL'}\n`);

    console.log('✅ Messages table schema fixed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixMessagesSchema().then(() => process.exit(0));

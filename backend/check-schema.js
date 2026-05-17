const db = require('./src/config/database');

async function checkSchema() {
  try {
    console.log('Checking outcomes table schema...\n');

    const result = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'outcomes'
      ORDER BY ordinal_position
    `);

    console.log('Outcomes table columns:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkSchema();

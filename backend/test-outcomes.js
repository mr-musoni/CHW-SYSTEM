const db = require('./src/config/database');

async function testOutcomes() {
  try {
    console.log('Testing outcomes query...\n');

    // First, check if any outcomes exist
    const countResult = await db.query('SELECT COUNT(*) as count FROM outcomes');
    console.log('Total outcomes in database:', countResult.rows[0].count);

    // List all outcomes with minimal info
    const basicResult = await db.query(`
      SELECT outcome_id, referral_id 
      FROM outcomes 
      LIMIT 5
    `);
    console.log('Sample outcomes:', basicResult.rows);

    // Now try the full query with JOINs
    console.log('\nTesting full JOIN query...\n');
    
    const result = await db.query(
      `SELECT 
        o.outcome_id,
        o.referral_id,
        r.referral_number,
        r.patient_id,
        p.name as patient_name,
        p.age as patient_age,
        f.name as facility_name,
        f.district as facility_district,
        o.diagnosis,
        o.treatment,
        o.medications,
        o.outcome,
        o.follow_up,
        o.notes,
        o.recorded_at,
        o.recorded_by
      FROM outcomes o
      JOIN referrals r ON o.referral_id = r.referral_id
      JOIN patients p ON r.patient_id = p.patient_id
      JOIN facilities f ON r.facility_id = f.facility_id
      ORDER BY o.recorded_at DESC`,
      []
    );

    console.log('Full query successful!');
    console.log('Outcomes found:', result.rows.length);
    console.log('Sample:', result.rows[0]);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

testOutcomes();

const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// RECORD OUTCOME
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { referral_id, diagnosis, treatment, outcome, medications, follow_up, notes } = req.body;

    console.log('📋 Recording outcome for referral:', referral_id);

    const result = await db.query(
      `INSERT INTO outcomes (referral_id, diagnosis, treatment, medications, outcome, follow_up, notes, recorded_by, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING outcome_id`,
      [referral_id, diagnosis, treatment, medications, outcome, follow_up, notes, req.user.user_id]
    );

    console.log('✅ Outcome recorded:', result.rows[0].outcome_id);

    res.json({
      success: true,
      outcome: result.rows[0],
      message: 'Outcome recorded successfully'
    });

  } catch (error) {
    console.error('Error recording outcome:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record outcome'
    });
  }
});

// GET ALL OUTCOMES (FROM ALL REFERRALS)
router.get('/all', authenticateToken, async (req, res) => {
  try {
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

    res.json({
      success: true,
      count: result.rows.length,
      outcomes: result.rows
    });

  } catch (error) {
    console.error('Error fetching all outcomes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch outcomes'
    });
  }
});

// GET OUTCOME FOR SPECIFIC REFERRAL
router.get('/:referralId', authenticateToken, async (req, res) => {
  try {
    const { referralId } = req.params;

    const result = await db.query(
      'SELECT * FROM outcomes WHERE referral_id = $1',
      [referralId]
    );

    res.json({
      success: true,
      outcome: result.rows[0] || null
    });

  } catch (error) {
    console.error('Error fetching outcome:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch outcome'
    });
  }
});

module.exports = router;
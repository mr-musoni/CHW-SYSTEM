const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ============ GET PATIENT BY ID ============
router.get('/:patientId', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;

    const result = await db.query(
      'SELECT * FROM patients WHERE patient_id = $1',
      [patientId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    res.json({
      success: true,
      patient: result.rows[0]
    });

  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patient'
    });
  }
});

// ============ GET PATIENT REFERRALS ============
router.get('/:patientId/referrals', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;

    const result = await db.query(
      `SELECT 
        r.referral_id, r.referral_number, r.status, r.urgency, r.chief_complaint,
        r.clinical_notes, r.created_at, r.updated_at,
        u.name as chw_name,
        f.name as facility_name
       FROM referrals r
       JOIN chws c ON r.chw_id = c.chw_id
       JOIN users u ON c.user_id = u.user_id
       JOIN facilities f ON r.facility_id = f.facility_id
       WHERE r.patient_id = $1
       ORDER BY r.created_at DESC`,
      [patientId]
    );

    res.json({
      success: true,
      referrals: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Error fetching patient referrals:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch referrals'
    });
  }
});

// ============ CREATE PATIENT ============
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, age, gender, phone, village } = req.body;

    // Validate required fields
    if (!name || !age || !gender) {
      return res.status(400).json({
        success: false,
        message: 'Name, age, and gender are required'
      });
    }

    const result = await db.query(
      `INSERT INTO patients (name, age, gender, phone, village)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, age, gender, phone || null, village || null]
    );

    res.status(201).json({
      success: true,
      patient: result.rows[0],
      message: 'Patient created successfully'
    });

  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create patient'
    });
  }
});

module.exports = router;
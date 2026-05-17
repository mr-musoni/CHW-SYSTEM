const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// MIDDLEWARE: Check if user is admin
const checkAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }
  next();
};



// ============ GET ALL REFERRALS ============
router.get('/referrals', authenticateToken, checkAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        r.referral_id, r.referral_number, r.patient_id, r.status, r.urgency, r.chief_complaint,
        p.name as patient_name,
        u.name as chw_name,
        f.name as facility_name,
        r.created_at, r.updated_at
       FROM referrals r
       JOIN patients p ON r.patient_id = p.patient_id
       JOIN chws c ON r.chw_id = c.chw_id
       JOIN users u ON c.user_id = u.user_id
       JOIN facilities f ON r.facility_id = f.facility_id
       ORDER BY r.created_at DESC`
    );

    res.json({
      success: true,
      referrals: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Error fetching referrals:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch referrals'
    });
  }
});

module.exports = router;
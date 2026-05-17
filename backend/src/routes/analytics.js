const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET DASHBOARD DATA FOR HEALTH CENTER
router.get('/dashboard/facility/:facilityId', authenticateToken, async (req, res) => {
  try {
    const { facilityId } = req.params;

    console.log('Fetching analytics for facility:', facilityId);

    // Get today's date at midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get referrals for this facility (today)
    const referralsResult = await db.query(
      `SELECT 
        COUNT(*) as referrals_received,
        SUM(CASE WHEN status = 'acknowledged' THEN 1 ELSE 0 END) as acknowledged,
        SUM(CASE WHEN status = 'at_facility' THEN 1 ELSE 0 END) as patients_attended,
        SUM(CASE WHEN status = 'treated' THEN 1 ELSE 0 END) as outcomes_recorded
      FROM referrals 
      WHERE facility_id = $1 
      AND DATE(created_at) = DATE(NOW())`,
      [facilityId]
    );

    const todayData = referralsResult.rows[0] || {
      referrals_received: 0,
      acknowledged: 0,
      patients_attended: 0,
      outcomes_recorded: 0
    };

    // Get all-time referrals for this facility
    const allTimeResult = await db.query(
      `SELECT 
        COUNT(*) as total_referrals,
        SUM(CASE WHEN status = 'treated' THEN 1 ELSE 0 END) as total_treated,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as total_closed
      FROM referrals 
      WHERE facility_id = $1`,
      [facilityId]
    );

    const allTimeData = allTimeResult.rows[0] || {
      total_referrals: 0,
      total_treated: 0,
      total_closed: 0
    };

    // Get referral status breakdown
    const statusResult = await db.query(
      `SELECT 
        status,
        COUNT(*) as count
      FROM referrals 
      WHERE facility_id = $1
      GROUP BY status`,
      [facilityId]
    );

    const statusBreakdown = {};
    statusResult.rows.forEach(row => {
      statusBreakdown[row.status] = row.count;
    });

    // Get urgency breakdown for today
    const urgencyResult = await db.query(
      `SELECT 
        urgency,
        COUNT(*) as count
      FROM referrals 
      WHERE facility_id = $1 
      AND DATE(created_at) = DATE(NOW())
      GROUP BY urgency`,
      [facilityId]
    );

    const urgencyBreakdown = {};
    urgencyResult.rows.forEach(row => {
      urgencyBreakdown[row.urgency] = row.count;
    });

    // Compile response
    const dashboard = {
      today: {
        referrals_received: parseInt(todayData.referrals_received) || 0,
        acknowledged: parseInt(todayData.acknowledged) || 0,
        patients_attended: parseInt(todayData.patients_attended) || 0,
        outcomes_recorded: parseInt(todayData.outcomes_recorded) || 0
      },
      all_time: {
        total_referrals: parseInt(allTimeData.total_referrals) || 0,
        total_treated: parseInt(allTimeData.total_treated) || 0,
        total_closed: parseInt(allTimeData.total_closed) || 0
      },
      status_breakdown: statusBreakdown,
      urgency_breakdown: urgencyBreakdown
    };

    console.log('Dashboard data:', dashboard);

    res.json({
      success: true,
      dashboard: dashboard,
      facility_id: facilityId
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
});

// GET CHW ANALYTICS
router.get('/dashboard/chw/:chwId', authenticateToken, async (req, res) => {
  try {
    const { chwId } = req.params;

    console.log('Fetching analytics for CHW:', chwId);

    // Get CHW's referrals
    const referralsResult = await db.query(
      `SELECT 
        COUNT(*) as total_referrals,
        SUM(CASE WHEN status = 'treated' THEN 1 ELSE 0 END) as treated,
        SUM(CASE WHEN status = 'acknowledged' THEN 1 ELSE 0 END) as acknowledged,
        SUM(CASE WHEN status = 'sent' OR status = 'created' THEN 1 ELSE 0 END) as pending
      FROM referrals 
      WHERE chw_id = $1`,
      [chwId]
    );

    const data = referralsResult.rows[0] || {
      total_referrals: 0,
      treated: 0,
      acknowledged: 0,
      pending: 0
    };

    const dashboard = {
      total_referrals: parseInt(data.total_referrals) || 0,
      treated: parseInt(data.treated) || 0,
      acknowledged: parseInt(data.acknowledged) || 0,
      pending: parseInt(data.pending) || 0,
      success_rate: data.total_referrals > 0 
        ? Math.round((data.treated / data.total_referrals) * 100) 
        : 0
    };

    res.json({
      success: true,
      dashboard: dashboard,
      chw_id: chwId
    });

  } catch (error) {
    console.error('Error fetching CHW analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics'
    });
  }
});

module.exports = router;
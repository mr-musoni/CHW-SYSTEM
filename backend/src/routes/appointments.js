const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ============ GET APPOINTMENTS ============
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { facilityId, chwId } = req.query;

    console.log('📱 Fetching appointments - facilityId:', facilityId, 'chwId:', chwId);

    let query = `
      SELECT 
        a.appointment_id, 
        a.referral_id, 
        a.appointment_date, 
        a.appointment_time, 
        a.status, 
        a.notes, 
        a.created_at,
        p.name as patient_name, 
        p.patient_id,
        r.referral_number,
        r.facility_id
      FROM appointments a
      JOIN referrals r ON a.referral_id = r.referral_id
      JOIN patients p ON r.patient_id = p.patient_id
    `;
    
    let params = [];
    let paramCount = 1;

    // Filter by facility if provided
    if (facilityId) {
      query += ` WHERE r.facility_id = $${paramCount}`;
      params.push(facilityId);
      paramCount++;
    } 
    // Filter by CHW if provided
    else if (chwId) {
      query += ` WHERE r.chw_id = (SELECT chw_id FROM chws WHERE user_id = $${paramCount})`;
      params.push(chwId);
      paramCount++;
    }

    query += ` ORDER BY a.appointment_date DESC`;

    console.log('Query:', query);
    console.log('Params:', params);

    const result = await db.query(query, params);

    console.log('✅ Found appointments:', result.rows.length);

    res.json({
      success: true,
      appointments: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('❌ Error fetching appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: {
        message: error.message,
        code: error.code
      }
    });
  }
});

// ============ UPDATE APPOINTMENT STATUS ============
router.put('/:appointmentId', authenticateToken, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;

    console.log('📝 Updating appointment:', appointmentId, 'Status:', status);

    // Validate status
    const validStatuses = ['scheduled', 'completed', 'cancelled', 'no_show'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const result = await db.query(
      'UPDATE appointments SET status = $1, updated_at = NOW() WHERE appointment_id = $2 RETURNING *',
      [status, appointmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    console.log('✅ Appointment updated');

    res.json({
      success: true,
      appointment: result.rows[0],
      message: 'Appointment updated successfully'
    });

  } catch (error) {
    console.error('Error updating appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment'
    });
  }
});

// ============ GET APPOINTMENT BY ID ============
router.get('/:appointmentId', authenticateToken, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const result = await db.query(
      `SELECT a.*, p.name as patient_name, r.referral_number
       FROM appointments a
       JOIN referrals r ON a.referral_id = r.referral_id
       JOIN patients p ON r.patient_id = p.patient_id
       WHERE a.appointment_id = $1`,
      [appointmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.json({
      success: true,
      appointment: result.rows[0]
    });

  } catch (error) {
    console.error('Error fetching appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment'
    });
  }
});

module.exports = router;
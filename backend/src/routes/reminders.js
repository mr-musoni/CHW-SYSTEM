// File: backend/src/routes/reminders.js
// Routes for managing patient reminders

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const { sendEmail } = require('../services/emailReminderService');

// ============================================================================
// GET ALL REMINDERS FOR A PATIENT
// ============================================================================

router.get('/:patientId', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;

    // Get appointments
    const appointmentsResult = await db.query(
      `SELECT * FROM appointment_reminders 
       WHERE patient_id = $1 
       ORDER BY appointment_date DESC`,
      [patientId]
    );

    // Get medications
    const medicationsResult = await db.query(
      `SELECT * FROM medication_reminders 
       WHERE patient_id = $1 
       ORDER BY start_date DESC`,
      [patientId]
    );

    // Get vaccinations
    const vaccinationsResult = await db.query(
      `SELECT * FROM vaccination_reminders 
       WHERE patient_id = $1 
       ORDER BY next_dose_date DESC`,
      [patientId]
    );

    return res.status(200).json({
      success: true,
      appointments: appointmentsResult.rows,
      medications: medicationsResult.rows,
      vaccinations: vaccinationsResult.rows
    });

  } catch (error) {
    console.error('Error fetching reminders:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching reminders',
      error: error.message
    });
  }
});

// ============================================================================
// CREATE APPOINTMENT REMINDER
// ============================================================================

router.post('/appointment', authenticateToken, async (req, res) => {
  try {
    const { patient_id, appointment_date, appointment_time, notes } = req.body;

    // Validate
    if (!patient_id || !appointment_date || !appointment_time) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Get patient email
    const patientResult = await db.query(
      'SELECT email, name FROM patients WHERE patient_id = $1',
      [patient_id]
    );

    if (patientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    const patient = patientResult.rows[0];

    // Create reminder
    const result = await db.query(
      `INSERT INTO appointment_reminders (patient_id, appointment_date, appointment_time, notes, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [patient_id, appointment_date, appointment_time, notes || null]
    );

    // Send confirmation email
    const reminderDate = new Date(`${appointment_date}T${appointment_time}`);
    const confirmationEmail = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <h1 style="color: #3b82f6; margin: 0;">📅 Appointment Scheduled</h1>
          
          <p style="color: #666; font-size: 14px; margin: 20px 0;">
            Hello ${patient.name},
          </p>

          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            An appointment has been scheduled for you. You will receive a reminder 24 hours before your appointment.
          </p>

          <div style="background: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <p style="margin: 0; color: #1e40af; font-weight: bold;">📅 Appointment Details</p>
            <p style="margin: 8px 0 0 0; color: #1e40af;">Date: ${reminderDate.toLocaleDateString()}</p>
            <p style="margin: 4px 0 0 0; color: #1e40af;">Time: ${appointment_time}</p>
            ${notes ? `<p style="margin: 4px 0 0 0; color: #1e40af;">Notes: ${notes}</p>` : ''}
          </div>

          <p style="color: #666; font-size: 13px; margin: 20px 0;">
            <strong>What to do:</strong>
            <br/>📱 Check your email for a reminder 24 hours before
            <br/>⏰ Arrive 15 minutes early
            <br/>📋 Bring any necessary medical documents
          </p>

          <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
            HealthLink - Rwanda Health Referral System
          </p>
        </div>
      </div>
    `;

    try {
      await sendEmail(
        patient.email,
        `📅 Appointment Scheduled - ${reminderDate.toLocaleDateString()}`,
        confirmationEmail
      );
    } catch (emailError) {
      console.error('Warning: Could not send appointment confirmation email:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: 'Appointment reminder saved',
      reminder: result.rows[0]
    });

  } catch (error) {
    console.error('Error creating appointment reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating reminder',
      error: error.message
    });
  }
});

// ============================================================================
// CREATE MEDICATION REMINDER
// ============================================================================

router.post('/medication', authenticateToken, async (req, res) => {
  try {
    const { patient_id, medication_name, dosage, frequency, start_date, end_date, reminder_times } = req.body;

    // Validate
    if (!patient_id || !medication_name || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Get patient email
    const patientResult = await db.query(
      'SELECT email, name FROM patients WHERE patient_id = $1',
      [patient_id]
    );

    if (patientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    const patient = patientResult.rows[0];

    // Create reminder
    const result = await db.query(
      `INSERT INTO medication_reminders 
       (patient_id, medication_name, dosage, frequency, start_date, end_date, reminder_times, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [patient_id, medication_name, dosage || null, frequency || 'twice_daily', start_date, end_date, reminder_times]
    );

    // Send confirmation email
    const confirmationEmail = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <h1 style="color: #10b981; margin: 0;">💊 Medication Scheduled</h1>
          
          <p style="color: #666; font-size: 14px; margin: 20px 0;">
            Hello ${patient.name},
          </p>

          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            A medication has been added to your health profile. You will receive reminders at the scheduled times each day.
          </p>

          <div style="background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <p style="margin: 0; color: #065f46; font-weight: bold;">💊 Medication Details</p>
            <p style="margin: 8px 0 0 0; color: #065f46;">Medication: ${medication_name} ${dosage ? '- ' + dosage : ''}</p>
            <p style="margin: 4px 0 0 0; color: #065f46;">Frequency: ${frequency.replace(/_/g, ' ').toUpperCase()}</p>
            <p style="margin: 4px 0 0 0; color: #065f46;">Duration: ${start_date} to ${end_date}</p>
            <p style="margin: 4px 0 0 0; color: #065f46;">Reminders at: ${reminder_times}</p>
          </div>

          <p style="color: #666; font-size: 13px; margin: 20px 0;">
            <strong>Important:</strong>
            <br/>✅ Take medication exactly as prescribed
            <br/>⏰ Set phone alarms to match reminder times
            <br/>📞 Contact your health center if you have side effects
          </p>

          <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
            HealthLink - Rwanda Health Referral System
          </p>
        </div>
      </div>
    `;

    try {
      await sendEmail(
        patient.email,
        `💊 Medication Schedule: ${medication_name}`,
        confirmationEmail
      );
    } catch (emailError) {
      console.error('Warning: Could not send medication confirmation email:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: 'Medication reminder saved',
      reminder: result.rows[0]
    });

  } catch (error) {
    console.error('Error creating medication reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating reminder',
      error: error.message
    });
  }
});

// ============================================================================
// CREATE VACCINATION REMINDER
// ============================================================================

router.post('/vaccination', authenticateToken, async (req, res) => {
  try {
    const { patient_id, vaccine_name, next_dose_date, notes } = req.body;

    // Validate
    if (!patient_id || !vaccine_name || !next_dose_date) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Get patient email
    const patientResult = await db.query(
      'SELECT email, name FROM patients WHERE patient_id = $1',
      [patient_id]
    );

    if (patientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    const patient = patientResult.rows[0];

    // Create reminder
    const result = await db.query(
      `INSERT INTO vaccination_reminders (patient_id, vaccine_name, next_dose_date, notes, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [patient_id, vaccine_name, next_dose_date, notes || null]
    );

    // Send confirmation email
    const doseDate = new Date(next_dose_date);
    const confirmationEmail = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <h1 style="color: #f59e0b; margin: 0;">💉 Vaccination Scheduled</h1>
          
          <p style="color: #666; font-size: 14px; margin: 20px 0;">
            Hello ${patient.name},
          </p>

          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            A vaccination has been scheduled for you. You will receive a reminder 7 days before your scheduled date.
          </p>

          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e; font-weight: bold;">💉 Vaccination Details</p>
            <p style="margin: 8px 0 0 0; color: #92400e;">Vaccine: ${vaccine_name}</p>
            <p style="margin: 4px 0 0 0; color: #92400e;">Scheduled Date: ${doseDate.toLocaleDateString()}</p>
            ${notes ? `<p style="margin: 4px 0 0 0; color: #92400e;">Notes: ${notes}</p>` : ''}
          </div>

          <p style="color: #666; font-size: 13px; margin: 20px 0;">
            <strong>What to expect:</strong>
            <br/>💬 You'll receive a reminder email 7 days before
            <br/>✅ Vaccinations are safe and effective
            <br/>📋 Bring your vaccination card if you have one
          </p>

          <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
            HealthLink - Rwanda Health Referral System
          </p>
        </div>
      </div>
    `;

    try {
      await sendEmail(
        patient.email,
        `💉 Vaccination Scheduled: ${vaccine_name}`,
        confirmationEmail
      );
    } catch (emailError) {
      console.error('Warning: Could not send vaccination confirmation email:', emailError);
    }

    return res.status(201).json({
      success: true,
      message: 'Vaccination reminder saved',
      reminder: result.rows[0]
    });

  } catch (error) {
    console.error('Error creating vaccination reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating reminder',
      error: error.message
    });
  }
});

// ============================================================================
// DELETE APPOINTMENT REMINDER
// ============================================================================

router.delete('/appointment/:reminderId', authenticateToken, async (req, res) => {
  try {
    const { reminderId } = req.params;

    const result = await db.query(
      'DELETE FROM appointment_reminders WHERE reminder_id = $1 RETURNING *',
      [reminderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment reminder deleted'
    });

  } catch (error) {
    console.error('Error deleting appointment reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting reminder',
      error: error.message
    });
  }
});

// ============================================================================
// DELETE MEDICATION REMINDER
// ============================================================================

router.delete('/medication/:reminderId', authenticateToken, async (req, res) => {
  try {
    const { reminderId } = req.params;

    const result = await db.query(
      'DELETE FROM medication_reminders WHERE reminder_id = $1 RETURNING *',
      [reminderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Medication reminder deleted'
    });

  } catch (error) {
    console.error('Error deleting medication reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting reminder',
      error: error.message
    });
  }
});

// ============================================================================
// DELETE VACCINATION REMINDER
// ============================================================================

router.delete('/vaccination/:reminderId', authenticateToken, async (req, res) => {
  try {
    const { reminderId } = req.params;

    const result = await db.query(
      'DELETE FROM vaccination_reminders WHERE reminder_id = $1 RETURNING *',
      [reminderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Vaccination reminder deleted'
    });

  } catch (error) {
    console.error('Error deleting vaccination reminder:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting reminder',
      error: error.message
    });
  }
});

module.exports = router;
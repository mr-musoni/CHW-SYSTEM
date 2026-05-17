const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { sendEmail } = require('../services/emailReminderService');

const router = express.Router();

// Helper function to validate email
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// CREATE REFERRAL
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { patient_id, facility_id, urgency, reason } = req.body;
    const chw_id = req.user.chw_id;

    // VALIDATE
    if (!patient_id || !facility_id || !urgency || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Missing: patient_id, facility_id, urgency, reason'
      });
    }

    // GENERATE REFERRAL NUMBER
    const year = new Date().getFullYear();
    const num = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    const referralNumber = `REF-${year}-${num}`;

    // INSERT INTO DATABASE
    const result = await db.query(
      `INSERT INTO referrals 
       (referral_number, patient_id, chw_id, facility_id, urgency, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'created')
       RETURNING *`,
      [referralNumber, patient_id, chw_id, facility_id, urgency, reason]
    );

    const referral = result.rows[0];

    // RETURN RESPONSE
    res.status(201).json({
      success: true,
      message: 'Referral created',
      referral_id: referral.referral_id,
      referral_number: referral.referral_number,
      status: referral.status,
      created_at: referral.created_at
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// ============================================
// API 2: GET ALL REFERRALS (FROM ALL FACILITIES)
// ============================================
// GET /api/referrals/all - Get all referrals across all facilities

router.get('/all', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        r.referral_id,
        r.referral_number,
        r.patient_id,
        p.name as patient_name,
        p.age as patient_age,
        p.gender as patient_gender,
        p.phone as patient_phone,
        p.village as patient_village,
        c.name as chw_name,
        c.village as chw_village,
        f.facility_id,
        f.name as facility_name,
        f.phone as facility_phone,
        f.district as facility_district,
        f.type as facility_type,
        r.urgency,
        r.chief_complaint,
        r.clinical_notes,
        r.status,
        r.created_at,
        r.updated_at
      FROM referrals r
      JOIN patients p ON r.patient_id = p.patient_id
      JOIN chws c ON r.chw_id = c.chw_id
      JOIN facilities f ON r.facility_id = f.facility_id
      ORDER BY r.created_at DESC`,
      []
    );

    res.json({
      success: true,
      count: result.rows.length,
      referrals: result.rows
    });

  } catch (error) {
    console.error('Error fetching all referrals:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching referrals'
    });
  }
});

// ============================================
// API 3: GET CHW'S REFERRALS (CHW views their referrals)
// ============================================
// GET /api/referrals/chw

// GET CHW'S REFERRALS
router.get('/chw', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;

    console.log('Fetching referrals for user_id:', user_id);

    // Get CHW ID from user
    const chwResult = await db.query(
      'SELECT chw_id, user_id FROM chws WHERE user_id = $1',
      [user_id]
    );

    if (chwResult.rows.length === 0) {
      console.error('CHW not found for user_id:', user_id);
      return res.status(404).json({
        success: false,
        message: 'User is not a registered CHW. Please contact administrator to set up your CHW profile.',
        error_code: 'CHW_NOT_FOUND',
        user_id: user_id
      });
    }

    const chw_id = chwResult.rows[0].chw_id;
    console.log('✓ CHW found:', chw_id);

    // Get all referrals for this CHW
    const result = await db.query(
      `SELECT 
        r.referral_id,
        r.referral_number,
        r.patient_id,
        p.name as patient_name,
        p.age as patient_age,
        p.gender as patient_gender,
        f.name as facility_name,
        r.urgency,
        r.chief_complaint,
        r.clinical_notes,
        r.status,
        r.created_at,
        r.updated_at
      FROM referrals r
      JOIN patients p ON r.patient_id = p.patient_id
      JOIN facilities f ON r.facility_id = f.facility_id
      WHERE r.chw_id = $1
      ORDER BY r.created_at DESC`,
      [chw_id]
    );

    console.log('✓ Found', result.rows.length, 'referrals');

    res.json({
      success: true,
      count: result.rows.length,
      referrals: result.rows
    });

  } catch (error) {
    console.error('Error fetching CHW referrals:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching referrals',
      error: error.message
    });
  }
});

// ============================================
// API 2a: GET FACILITY REFERRALS (Health center staff/admin views referrals)
// ============================================
// GET /api/referrals/facility/:facilityId

router.get('/facility/:facilityId', authenticateToken, async (req, res) => {
  try {
    const { facilityId } = req.params;
    console.log('📋 Fetching referrals for facility:', facilityId);

    // Verify facility exists
    const facilityCheck = await db.query(
      'SELECT facility_id FROM facilities WHERE facility_id = $1',
      [facilityId]
    );

    if (facilityCheck.rows.length === 0) {
      console.warn('⚠️ Facility not found:', facilityId);
      return res.json({
        success: true,
        count: 0,
        referrals: []
      });
    }

    const result = await db.query(
      `SELECT 
        r.referral_id,
        r.referral_number,
        r.patient_id,
        p.name as patient_name,
        p.age as patient_age,
        p.gender as patient_gender,
        f.name as facility_name,
        r.urgency,
        r.chief_complaint,
        r.status,
        r.created_at,
        r.clinical_notes,
        c.name as chw_name
      FROM referrals r
      LEFT JOIN patients p ON r.patient_id = p.patient_id
      LEFT JOIN facilities f ON r.facility_id = f.facility_id
      LEFT JOIN chws c ON r.chw_id = c.chw_id
      WHERE r.facility_id = $1
      ORDER BY r.created_at DESC`,
      [facilityId]
    );

    console.log('✅ Found', result.rows.length, 'referrals for facility:', facilityId);
    
    // Log sample of referral data
    if (result.rows.length > 0) {
      console.log('Sample referral:', result.rows[0]);
    }

    res.json({
      success: true,
      count: result.rows.length,
      referrals: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching facility referrals:', error.message);
    console.error('Stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Server error fetching facility referrals',
      error: process.env.NODE_ENV === 'development' ? {
        message: error.message,
        code: error.code,
        detail: error.detail
      } : undefined
    });
  }
});

// ============================================
// API 3: GET SINGLE REFERRAL DETAILS
// ============================================
// GET /api/referrals/:referral_id

router.get('/:referral_id', authenticateToken, async (req, res) => {
  try {
    const { referral_id } = req.params;

    const result = await db.query(
      `SELECT 
        r.referral_id,
        r.referral_number,
        r.patient_id,
        p.name as patient_name,
        p.age as patient_age,
        p.gender as patient_gender,
        p.phone as patient_phone,
        p.village as patient_village,
        c.name as chw_name,
        c.village as chw_village,
        f.name as facility_name,
        f.phone as facility_phone,
        f.type as facility_type,
        r.urgency,
        r.chief_complaint,
        r.clinical_notes,
        r.status,
        r.created_at,
        r.updated_at
      FROM referrals r
      JOIN patients p ON r.patient_id = p.patient_id
      JOIN chws c ON r.chw_id = c.chw_id
      JOIN facilities f ON r.facility_id = f.facility_id
      WHERE r.referral_id = $1`,
      [referral_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    res.json({
      success: true,
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Error fetching referral:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching referral'
    });
  }
});

// ============================================
// API 4: UPDATE REFERRAL STATUS
// ============================================
// PUT /api/referrals/:referral_id/status
// Body: { status }

router.put('/:referral_id/status', authenticateToken, async (req, res) => {
  try {
    const { referral_id } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['created', 'sent', 'acknowledged', 'at_facility', 'treated', 'closed'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Update referral
    const result = await db.query(
      `UPDATE referrals 
       SET status = $1, updated_at = NOW() 
       WHERE referral_id = $2 
       RETURNING *`,
      [status, referral_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    res.json({
      success: true,
      message: `Status updated to ${status}`,
      referral: {
        referral_id: result.rows[0].referral_id,
        referral_number: result.rows[0].referral_number,
        status: result.rows[0].status,
        updated_at: result.rows[0].updated_at
      }
    });

  } catch (error) {
    console.error('Error updating referral status:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating referral'
    });
  }
});

// ============================================
// API 5: GET REFERRALS FOR A PATIENT
// ============================================
// GET /api/referrals/patient/:patient_id

router.get('/patient/:patient_id', authenticateToken, async (req, res) => {
  try {
    const { patient_id } = req.params;

    const result = await db.query(
      `SELECT 
        r.referral_id,
        r.referral_number,
        p.name as patient_name,
        f.name as facility_name,
        c.name as chw_name,
        r.urgency,
        r.chief_complaint,
        r.status,
        r.created_at
      FROM referrals r
      JOIN patients p ON r.patient_id = p.patient_id
      JOIN facilities f ON r.facility_id = f.facility_id
      JOIN chws c ON r.chw_id = c.chw_id
      WHERE r.patient_id = $1
      ORDER BY r.created_at DESC`,
      [patient_id]
    );

    res.json({
      success: true,
      count: result.rows.length,
      referrals: result.rows
    });

  } catch (error) {
    console.error('Error fetching patient referrals:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching referrals'
    });
  }
});

// ============================================
// API: CREATE REFERRAL WITH PATIENT EMAIL
// ============================================
// POST /api/referrals/create
// Handles patient creation/update with email and referral creation

router.post('/create', authenticateToken, async (req, res) => {
  try {
    const {
      patient_name,
      patient_age,
      patient_gender,
      patient_phone,
      patient_email,
      patient_address,
      facility_id,
      urgency,
      chief_complaint,
      clinical_notes
    } = req.body;

    const user_id = req.user.user_id; // From JWT token

    console.log('Creating referral with patient email:', patient_email);

    // ========== VALIDATE REQUIRED FIELDS ==========
    if (!patient_name || !patient_age || !patient_gender || !facility_id || !urgency || !chief_complaint) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // ========== VALIDATE EMAIL ==========
    if (!patient_email || !isValidEmail(patient_email)) {
      return res.status(400).json({
        success: false,
        message: 'Valid patient email is required'
      });
    }

    // ========== VALIDATE URGENCY ==========
    const validUrgencies = ['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY'];
    if (!validUrgencies.includes(urgency)) {
      return res.status(400).json({
        success: false,
        message: 'Urgency must be LOW, MEDIUM, HIGH, or EMERGENCY'
      });
    }

    // ========== GET CHW ID FROM USER ==========
    const chwResult = await db.query(
      'SELECT chw_id FROM chws WHERE user_id = $1',
      [user_id]
    );

    if (chwResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'User is not a registered CHW'
      });
    }

    const chw_id = chwResult.rows[0].chw_id;

    // ========== CHECK IF PATIENT EXISTS BY PHONE OR EMAIL ==========
    let patientResult = await db.query(
      'SELECT * FROM patients WHERE phone = $1 OR email = $2',
      [patient_phone, patient_email]
    );

    let patientId;

    if (patientResult.rows.length > 0) {
      // Patient exists - update email if needed
      patientId = patientResult.rows[0].patient_id;

      await db.query(
        'UPDATE patients SET email = $1, phone = $2 WHERE patient_id = $3',
        [patient_email, patient_phone || null, patientId]
      );

      console.log(`✅ Updated patient ${patientId} with email: ${patient_email}`);
    } else {
      // Create new patient WITH EMAIL
      const insertResult = await db.query(
        `INSERT INTO patients (name, age, gender, phone, email, village, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING patient_id`,
        [patient_name, patient_age, patient_gender, patient_phone || null, patient_email, patient_address || null]
      );

      patientId = insertResult.rows[0].patient_id;
      console.log(`✅ Created new patient ${patientId} with email: ${patient_email}`);
    }

    // ========== VERIFY FACILITY EXISTS ==========
    const facilityResult = await db.query(
      'SELECT * FROM facilities WHERE facility_id = $1',
      [facility_id]
    );

    if (facilityResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    const facility = facilityResult.rows[0];

    // ========== GENERATE REFERRAL NUMBER ==========
    const year = new Date().getFullYear();
    const randomNum = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    const referralNumber = `REF-${year}-${randomNum}`;

    // ========== CREATE REFERRAL ==========
    const referralResult = await db.query(
      `INSERT INTO referrals 
       (referral_number, patient_id, chw_id, facility_id, urgency, chief_complaint, clinical_notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'sent')
       RETURNING 
         referral_id,
         referral_number,
         patient_id,
         chw_id,
         facility_id,
         urgency,
         status,
         created_at`,
      [referralNumber, patientId, chw_id, facility_id, urgency, chief_complaint, clinical_notes || null]
    );

    const referral = referralResult.rows[0];

    // ========== SEND CONFIRMATION EMAIL TO PATIENT ==========
    const confirmationEmail = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <h1 style="color: #667eea; margin: 0;">📋 Referral Confirmation</h1>

          <p style="color: #666; font-size: 14px; margin: 20px 0;">
            Hello ${patient_name},
          </p>

          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            A health referral has been created for you. You are registered to receive important health reminders via this email address.
          </p>

          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #667eea;">
            <p style="margin: 8px 0;"><strong>Patient Name:</strong> ${patient_name}</p>
            <p style="margin: 8px 0;"><strong>Email:</strong> ${patient_email}</p>
            ${patient_phone ? `<p style="margin: 8px 0;"><strong>Phone:</strong> ${patient_phone}</p>` : ''}
            <p style="margin: 8px 0;"><strong>Referral Number:</strong> ${referralNumber}</p>
            <p style="margin: 8px 0;"><strong>Facility:</strong> ${facility.name}</p>
            <p style="margin: 8px 0;"><strong>Urgency:</strong> ${urgency}</p>
          </div>

          <p style="color: #666; font-size: 14px;">
            <strong>📧 You will receive reminders for:</strong>
          </p>
          <ul style="color: #666; font-size: 14px; margin: 10px 0 0 20px;">
            <li>📅 Appointment reminders (24 hours before)</li>
            <li>💉 Vaccination reminders</li>
            <li>💊 Medication reminders</li>
            <li>🏥 Important health notifications</li>
          </ul>

          <p style="color: #999; font-size: 12px; margin-top: 30px;">
            HealthLink - Rwanda Health Referral System
          </p>
        </div>
      </div>
    `;

    // Send email to patient
    try {
      await sendEmail(
        patient_email,
        '📋 Referral Confirmation - HealthLink',
        confirmationEmail
      );
      console.log(`✅ Confirmation email sent to ${patient_email}`);
    } catch (emailErr) {
      console.error('Error sending email:', emailErr);
      // Don't fail the referral creation if email fails
    }

    // ========== RETURN SUCCESS RESPONSE ==========
    res.status(201).json({
      success: true,
      message: 'Referral created and patient email registered',
      referral: {
        referral_id: referral.referral_id,
        referral_number: referral.referral_number,
        patient_id: patientId,
        facility_name: facility.name,
        urgency: referral.urgency,
        status: referral.status,
        created_at: referral.created_at,
        email_sent: true
      }
    });

  } catch (error) {
    console.error('Error creating referral:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error creating referral',
      error: error.message
    });
  }
});

module.exports = router;
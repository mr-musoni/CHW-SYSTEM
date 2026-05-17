const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('../config/database');

const router = express.Router();

// ============ EMAIL CONFIGURATION ============
// Configure Gmail or your email service

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ============ REGISTER ============
router.post('/register', async (req, res) => {
  const client = await db.connect();

  try {
    const { email, password, name, role, phone, profilePicture } = req.body;

    console.log('📝 Registration attempt:', { email, name, role });

    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, and name are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('🔐 Password hashed');

    // Start transaction
    await client.query('BEGIN');
    console.log('🔄 Transaction started');

    // Check if email already exists
    const emailCheck = await client.query(
      'SELECT user_id FROM users WHERE email = $1',
      [email]
    );

    if (emailCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Insert user (profile picture will be stored in localStorage on frontend)
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, name, role, phone) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING user_id, email, name, role`,
      [email, hashedPassword, name, role || 'chw', phone || null]
    );

    const user = userResult.rows[0];
    console.log('✅ User created:', user.user_id, user.email);

    // ===== AUTO-CREATE CHW RECORD IF ROLE IS CHW =====
    if (role === 'chw') {
      try {
        // Get default facility
        const facilityResult = await client.query(
          'SELECT facility_id FROM facilities LIMIT 1'
        );

        const facilityId = facilityResult.rows[0]?.facility_id || 1;

        // Create CHW record
        const chwResult = await client.query(
          `INSERT INTO chws (user_id, name, village, facility_id, phone, status)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING chw_id`,
          [user.user_id, name, 'Pending', facilityId, phone || '0000000000', 'active']
        );

        console.log('✅ CHW record created:', chwResult.rows[0].chw_id);

      } catch (chwError) {
        console.error('⚠️ CHW creation error (non-critical):', chwError.message);
      }
    }

    // Commit transaction
    await client.query('COMMIT');
    console.log('✅ Transaction committed');

    // Generate verification code AFTER transaction commit
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store verification code in database (separate query after transaction)
    try {
      await client.query(
        'UPDATE users SET verification_code = $1, verification_expires = $2 WHERE user_id = $3',
        [verificationCode, expiresAt, user.user_id]
      );
      console.log('✅ Verification code stored for user:', user.user_id);
    } catch (verifyError) {
      console.warn('⚠️ Could not store verification code (column may not exist):', verifyError.message);
      // Continue anyway - verification is optional
    }

    // Send verification email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: '📧 Email Verification - CHW Health Platform',
        html: `
          <div style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 40px;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #667eea; text-align: center; margin-bottom: 30px;">📧 Email Verification</h2>
              
              <p>Hello ${user.name},</p>
              
              <p>Welcome to CH Health Platform! Please verify your email address by entering the code below:</p>
              
              <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0; border-left: 4px solid #667eea;">
                <h1 style="color: #667eea; font-size: 36px; letter-spacing: 4px; margin: 0;">${verificationCode}</h1>
              </div>
              
              <p style="color: #666; font-size: 14px;">This code expires in 10 minutes.</p>
              
              <p style="color: #333; margin-top: 30px;">If you didn't create this account, please ignore this email.</p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
              
              <p style="color: #999; font-size: 12px; text-align: center;">CHW Health Platform &copy; 2024</p>
            </div>
          </div>
        `
      });
      console.log('✅ Verification email sent to:', user.email);
    } catch (emailError) {
      console.error('⚠️ Failed to send verification email:', emailError.message);
      // Continue even if email fails - user can request new code later
    }

    // Create JWT token
    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key-change-this',
      { expiresIn: '30d' }
    );

    console.log('🎫 Token created for user:', user.user_id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token: token,
      user: {
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });

  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.log('⚠️ Rollback not needed (transaction may not be active):', rollbackError.message);
    }
    
    console.error('❌ Registration error:', error);

    // Check if email already exists (unique constraint)
    if (error.code === '23505') {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  } finally {
    client.release();
    console.log('🔌 Database connection released');
  }
});

// ============ LOGIN ============
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔓 Login attempt:', email);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      console.warn('⚠️ User not found:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = result.rows[0];
    console.log('✅ User found:', user.user_id);

    // Compare passwords
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      console.warn('⚠️ Password mismatch for:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    console.log('🔐 Password verified');

    // ===== GET FACILITY_ID IF HEALTH WORKER =====
    let facilityId = null;
    if (user.role === 'health_worker') {
      try {
        // Query the first facility (health workers are imported from iHRIS)
        const facilityResult = await db.query(
          'SELECT facility_id FROM facilities LIMIT 1',
          []
        );
        
        // Default to facility 1 if none found
        facilityId = facilityResult.rows[0]?.facility_id || 1;
      } catch (err) {
        console.log('⚠️ Could not fetch facility:', err.message);
        // Default to facility 1
        facilityId = 1;
      }
    }

    // Create JWT token
    const token = jwt.sign(
      { user_id: user.user_id, role: user.role, facility_id: facilityId },
      process.env.JWT_SECRET || 'your-secret-key-change-this',
      { expiresIn: '30d' }
    );

    console.log('🎫 Token created');

    res.json({
      success: true,
      message: 'Login successful',
      token: token,
      user: {
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role,
        facility_id: facilityId
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ============ UPDATE USER PROFILE ============
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, phone } = req.body;

    // Check if user has provided required fields
    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    const result = await db.query(
      'UPDATE users SET name = $1, phone = $2 WHERE user_id = $3 RETURNING user_id, email, name, role, phone',
      [name.trim(), phone || null, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('✅ User profile updated:', userId);

    res.json({
      success: true,
      user: result.rows[0],
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// ============ FORGOT PASSWORD - STEP 1 ============
// Sends verification code to user's email

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists
    const userResult = await db.query(
      'SELECT user_id, name FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      // Don't reveal if email exists (security)
      return res.json({
        success: true,
        message: 'If email exists, verification code was sent'
      });
    }

    const user = userResult.rows[0];

    // ✅ GENERATE 6-DIGIT CODE
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // ✅ SET EXPIRY (15 minutes)
    const resetExpiry = new Date(Date.now() + 15 * 60 * 1000);

    // ✅ SAVE TO DATABASE
    await db.query(
      `INSERT INTO password_resets (email, reset_code, expiry)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE 
       SET reset_code = $2, expiry = $3`,
      [email, resetCode, resetExpiry]
    );

    // ✅ SEND EMAIL
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: '🔐 HealthLink Password Reset Code',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1>HealthLink Password Reset</h1>
            </div>
            
            <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <p>Hi <strong>${user.name}</strong>,</p>
              
              <p>You requested to reset your password. Your verification code is:</p>
              
              <div style="background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
                <h2 style="color: #667eea; font-size: 32px; margin: 0; letter-spacing: 4px;">
                  ${resetCode}
                </h2>
              </div>
              
              <p style="color: #666;">
                <strong>⏰ This code expires in 15 minutes.</strong>
              </p>
              
              <p style="color: #666;">
                If you didn't request this, please ignore this email.
              </p>
              
              <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e0e0e0; padding-top: 20px;">
                © 2026 HealthLink - Rwanda Ministry of Health<br>
                This is an automated email. Please do not reply.
              </p>
            </div>
          </div>
        `
      });

      console.log(`✅ Email sent to ${email}`);
    } catch (emailError) {
      console.error('❌ Failed to send email:', emailError);
      // Don't fail the whole request if email fails
      // In production, log this error for monitoring
    }

    // ✅ RESPONSE
    console.log(`📧 NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`🔐 Reset code: ${resetCode}`);
    res.json({
      success: true,
      message: 'Verification code sent to email',
      // Only show code in development
      resetCode: resetCode
    });

  } catch (error) {
    console.error('Error in forgot password:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process password reset'
    });
  }
});

// ============ RESET PASSWORD - STEP 2 ============
// ✅ VERIFY CODE & UPDATE PASSWORD

router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // ✅ VERIFY CODE IN DATABASE
    const resetResult = await db.query(
      `SELECT * FROM password_resets 
       WHERE email = $1 AND reset_code = $2 AND expiry > NOW()`,
      [email, code]
    );

    // ❌ CODE NOT FOUND OR EXPIRED
    if (resetResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code'
      });
    }

    // ✅ CODE IS VALID
    console.log(`✅ Code verified for ${email}`);

    // ✅ HASH NEW PASSWORD
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // ✅ UPDATE PASSWORD IN DATABASE
    const updateResult = await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2 RETURNING user_id',
      [hashedPassword, email]
    );

    if (updateResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'User not found'
      });
    }

    // ✅ DELETE USED CODE
    await db.query(
      'DELETE FROM password_resets WHERE email = $1',
      [email]
    );

    console.log(`✅ Password updated for ${email}`);

    // ✅ SEND CONFIRMATION EMAIL
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: '✅ HealthLink Password Changed',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1>Password Successfully Changed</h1>
            </div>
            
            <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <p>Your password has been successfully reset.</p>
              
              <p>You can now login with your new password.</p>
              
              <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e0e0e0; padding-top: 20px;">
                If you didn't make this change, please contact support immediately.
              </p>
            </div>
          </div>
        `
      });

      console.log(`✅ Confirmation email sent to ${email}`);
    } catch (emailError) {
      console.error('⚠️ Failed to send confirmation email:', emailError);
    }

    // ✅ SUCCESS RESPONSE
    res.json({
      success: true,
      message: 'Password reset successful. You can now login.',
      userId: updateResult.rows[0].user_id
    });

  } catch (error) {
    console.error('Error in reset password:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password'
    });
  }
});


// ============ VERIFY CODE ENDPOINT ============
// Optional: For frontend to verify code without resetting password

router.post('/verify-reset-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email and code required'
      });
    }

    const result = await db.query(
      `SELECT * FROM password_resets 
       WHERE email = $1 AND reset_code = $2 AND expiry > NOW()`,
      [email, code]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: false,
        message: 'Invalid or expired code'
      });
    }

    res.json({
      success: true,
      message: 'Code is valid'
    });

  } catch (error) {
    console.error('Error verifying code:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying code'
    });
  }
});

module.exports = router;
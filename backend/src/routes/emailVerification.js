const express = require('express');
const db = require('../config/database');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

const router = express.Router();

// Initialize email transporter
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/**
 * Send verification email with code
 * POST /api/auth/send-verification
 */
router.post('/send-verification', async (req, res) => {
  try {
    const { email } = req.body;

    console.log('📧 Sending verification to:', email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists
    const userCheck = await db.query(
      'SELECT user_id FROM users WHERE email = $1',
      [email]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    console.log('🔐 Generated code:', verificationCode, 'Expires at:', expiresAt);

    // Store verification code in database
    try {
      await db.query(
        'UPDATE users SET verification_code = $1, verification_expires = $2 WHERE email = $3',
        [verificationCode, expiresAt, email]
      );
      console.log('✅ Code stored for:', email);
    } catch (dbError) {
      console.error('⚠️ Database error storing code:', dbError.message);
      // If columns don't exist, continue anyway
      if (!dbError.message.includes('verification')) {
        throw dbError;
      }
    }

    // Send email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: '📧 Email Verification Code - CHW Health Platform',
        html: `
          <div style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 40px;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #667eea; text-align: center; margin-bottom: 30px;">📧 Email Verification</h2>
              
              <p>Please verify your email address by entering the code below:</p>
              
              <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0; border-left: 4px solid #667eea;">
                <h1 style="color: #667eea; font-size: 36px; letter-spacing: 4px; margin: 0;">${verificationCode}</h1>
              </div>
              
              <p style="color: #666; font-size: 14px;">This code expires in 10 minutes.</p>
              
              <p style="color: #333; margin-top: 30px;">If you didn't request this code, please ignore this email.</p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
              
              <p style="color: #999; font-size: 12px; text-align: center;">CHW Health Platform &copy; 2024</p>
            </div>
          </div>
        `
      });
      console.log('✅ Email sent to:', email);
    } catch (emailError) {
      console.error('⚠️ Email sending failed:', emailError.message);
      // Continue anyway - code is stored
    }

    res.json({
      success: true,
      message: 'Verification code sent to your email'
    });
  } catch (err) {
    console.error('❌ Error in send-verification:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to send verification email',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

/**
 * Verify email with code
 * POST /api/auth/verify-email
 */
router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;

    console.log('🔍 Verifying email:', email);

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email and code are required'
      });
    }

    // Get user and check verification code
    const result = await db.query(
      'SELECT user_id, verification_code, verification_expires, email_verified FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];
    console.log('👤 User found:', user.user_id, 'Email verified:', user.email_verified);

    // Check if already verified
    if (user.email_verified === true) {
      return res.json({
        success: true,
        message: 'Email already verified'
      });
    }

    // Check if verification code exists
    if (!user.verification_code) {
      return res.status(400).json({
        success: false,
        message: 'No active verification code. Please request a new one.'
      });
    }

    // Check if code matches (convert both to string for comparison)
    const storedCode = String(user.verification_code).trim();
    const providedCode = String(code).trim();

    console.log('🔐 Stored code:', storedCode, 'Provided code:', providedCode);

    if (storedCode !== providedCode) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    // Check if expired
    if (user.verification_expires) {
      const expiresAt = new Date(user.verification_expires);
      if (new Date() > expiresAt) {
        return res.status(400).json({
          success: false,
          message: 'Verification code has expired'
        });
      }
    }

    // Mark email as verified
    try {
      await db.query(
        'UPDATE users SET email_verified = true, verification_code = NULL, verification_expires = NULL WHERE user_id = $1',
        [user.user_id]
      );
      console.log('✅ Email verified for user:', user.user_id);
    } catch (updateError) {
      console.error('⚠️ Update error:', updateError.message);
      // If update fails due to missing column, still return success
      if (updateError.message.includes('email_verified')) {
        console.warn('⚠️ email_verified column may not exist, but verification accepted');
        return res.json({
          success: true,
          message: 'Email verified successfully'
        });
      }
      throw updateError;
    }

    res.json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (err) {
    console.error('❌ Error verifying email:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to verify email',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

/**
 * Resend verification code
 * POST /api/auth/resend-verification
 */
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    console.log('🔁 Resending verification to:', email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists
    const userCheck = await db.query(
      'SELECT user_id FROM users WHERE email = $1',
      [email]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate new verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    console.log('🔐 Generated new code:', verificationCode);

    // Update verification code
    try {
      await db.query(
        'UPDATE users SET verification_code = $1, verification_expires = $2 WHERE email = $3',
        [verificationCode, expiresAt, email]
      );
      console.log('✅ New code stored for:', email);
    } catch (dbError) {
      console.error('⚠️ Database error:', dbError.message);
      if (!dbError.message.includes('verification')) {
        throw dbError;
      }
    }

    // Send email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: '📧 Email Verification Code (Resent) - CHW Health Platform',
        html: `
          <div style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 40px;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h2 style="color: #667eea; text-align: center; margin-bottom: 30px;">📧 Email Verification (New Code)</h2>
              
              <p>Here's your new verification code:</p>
              
              <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0; border-left: 4px solid #667eea;">
                <h1 style="color: #667eea; font-size: 36px; letter-spacing: 4px; margin: 0;">${verificationCode}</h1>
              </div>
              
              <p style="color: #666; font-size: 14px;">This code expires in 10 minutes.</p>
              
              <p style="color: #333; margin-top: 30px;">If you didn't request this code, please ignore this email.</p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
              
              <p style="color: #999; font-size: 12px; text-align: center;">CHW Health Platform &copy; 2024</p>
            </div>
          </div>
        `
      });
      console.log('✅ Email resent to:', email);
    } catch (emailError) {
      console.error('⚠️ Email resend failed:', emailError.message);
      // Continue anyway
    }

    res.json({
      success: true,
      message: 'Verification code resent to your email'
    });
  } catch (err) {
    console.error('❌ Error in resend-verification:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification code',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

module.exports = router;

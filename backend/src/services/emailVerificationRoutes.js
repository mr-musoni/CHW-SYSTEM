// 📧 EMAIL VERIFICATION & REMINDER ROUTES
// File: backend/src/routes/emailVerification.js

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { emailReminderService } = require('./emailReminderService');

// ============ SEND VERIFICATION EMAIL ============
// Called after user registration

router.post('/send-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Store code in database with expiry (10 minutes)
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000);

    await req.db.query(
      `INSERT INTO email_verifications (email, code, expires_at, created_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (email) DO UPDATE SET
       code = $2,
       expires_at = $3,
       verified = false`,
      [email, verificationCode, expiryTime]
    );

    // Send verification email
    const emailContent = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #667eea; margin: 0;">📧 Email Verification</h1>
            <p style="color: #666; font-size: 14px; margin-top: 10px;">Verify your HealthLink account</p>
          </div>

          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; border-left: 4px solid #667eea;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Welcome to HealthLink!
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              Please use the following code to verify your email address. This code will expire in 10 minutes.
            </p>

            <div style="background: white; padding: 20px; border-radius: 6px; text-align: center; margin: 20px 0; border: 2px dashed #667eea;">
              <p style="margin: 0; font-size: 12px; color: #999; margin-bottom: 10px;">Verification Code</p>
              <p style="margin: 0; font-size: 36px; font-weight: bold; color: #667eea; font-family: 'Courier New', monospace; letter-spacing: 8px;">
                ${verificationCode}
              </p>
            </div>

            <p style="color: #666; font-size: 14px; margin: 20px 0;">
              <strong>⚠️ Important:</strong> Never share this code with anyone. HealthLink staff will never ask for this code.
            </p>

            <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0; color: #166534; font-size: 14px;">
                ✅ <strong>What's next?</strong> Enter this code on the verification page to activate your account.
              </p>
            </div>
          </div>

          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
            <p style="margin: 8px 0 0 0;">This is an automated email. Please do not reply.</p>
          </div>
        </div>
      </div>
    `;

    const result = await emailReminderService.sendEmail(
      email,
      '📧 HealthLink Email Verification Code',
      emailContent
    );

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'Verification code sent to email'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification email'
      });
    }

  } catch (error) {
    console.error('Error sending verification:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// ============ VERIFY EMAIL ============
// Called when user submits verification code

router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email and code are required'
      });
    }

    // Check if code is valid and not expired
    const result = await req.db.query(
      `SELECT * FROM email_verifications 
       WHERE email = $1 
       AND code = $2 
       AND expires_at > NOW()
       AND verified = false`,
      [email, code]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code'
      });
    }

    // Mark as verified
    await req.db.query(
      `UPDATE email_verifications 
       SET verified = true, verified_at = NOW()
       WHERE email = $1`,
      [email]
    );

    // Update user as email verified
    await req.db.query(
      `UPDATE users 
       SET email_verified = true, email_verified_at = NOW()
       WHERE email = $1`,
      [email]
    );

    // Get user data
    const userResult = await req.db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = userResult.rows[0];

    // Generate JWT token
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    // Send welcome email
    const welcomeEmail = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #10b981; margin: 0;">✅ Welcome to HealthLink!</h1>
          </div>

          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; border-left: 4px solid #10b981;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Hello ${user.name},
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              Your email has been verified successfully! Your account is now fully activated.
            </p>

            <div style="background: white; padding: 15px; border-radius: 4px; margin: 20px 0; border: 1px solid #e0e0e0;">
              <p style="margin: 8px 0; color: #333;"><strong>Account Details:</strong></p>
              <p style="margin: 8px 0; color: #666; font-size: 14px;">Name: ${user.name}</p>
              <p style="margin: 8px 0; color: #666; font-size: 14px;">Email: ${user.email}</p>
              <p style="margin: 8px 0; color: #666; font-size: 14px;">Role: ${user.role === 'chw' ? 'Community Health Worker' : user.role === 'health_worker' ? 'Health Center Staff' : 'Administrator'}</p>
            </div>

            <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0; color: #166534; font-weight: bold;">🎉 You're all set!</p>
              <p style="margin: 0; color: #166534; font-size: 14px; line-height: 1.6;">
                You'll now receive important health reminders via email including:
              </p>
              <ul style="margin: 10px 0 0 20px; padding: 0; color: #166534; font-size: 14px;">
                <li style="margin: 5px 0;">📅 Appointment reminders</li>
                <li style="margin: 5px 0;">💉 Vaccination reminders</li>
                <li style="margin: 5px 0;">💊 Medication reminders</li>
                <li style="margin: 5px 0;">🏥 Important health notifications</li>
              </ul>
            </div>
          </div>

          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
          </div>
        </div>
      </div>
    `;

    await emailReminderService.sendEmail(
      email,
      '✅ Welcome to HealthLink!',
      welcomeEmail
    );

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: token
    });

  } catch (error) {
    console.error('Error verifying email:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// ============ RESEND VERIFICATION CODE ============

router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists
    const userResult = await req.db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already verified
    const user = userResult.rows[0];
    if (user.email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Email already verified'
      });
    }

    // Generate new code and send
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000);

    await req.db.query(
      `UPDATE email_verifications 
       SET code = $1, expires_at = $2, verified = false
       WHERE email = $3`,
      [verificationCode, expiryTime, email]
    );

    // Send email (same template as before)
    const emailContent = `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #667eea; margin: 0;">📧 Email Verification Code</h1>
          </div>

          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; border-left: 4px solid #667eea;">
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
              Here's your new verification code. It will expire in 10 minutes.
            </p>

            <div style="background: white; padding: 20px; border-radius: 6px; text-align: center; margin: 20px 0; border: 2px dashed #667eea;">
              <p style="margin: 0; font-size: 36px; font-weight: bold; color: #667eea; font-family: 'Courier New', monospace; letter-spacing: 8px;">
                ${verificationCode}
              </p>
            </div>

            <p style="color: #666; font-size: 14px;">
              <strong>⚠️</strong> Never share this code with anyone.
            </p>
          </div>

          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
          </div>
        </div>
      </div>
    `;

    const result = await emailReminderService.sendEmail(
      email,
      '📧 New Verification Code',
      emailContent
    );

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'Verification code resent'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification code'
      });
    }

  } catch (error) {
    console.error('Error resending verification:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
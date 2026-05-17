// 📧 ENHANCED REGISTER COMPONENT
// File: src/pages/Register.js
// With email verification and password strength indicator

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/api';
import AppLogo from '../components/AppLogo';
import { FiEye, FiEyeOff, FiCheck, FiX, FiMail, FiLock } from 'react-icons/fi';
import '../styles/Register.css';
import '../styles/PasswordStrength.css';

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'chw'
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationStep, setVerificationStep] = useState(1); // 1=register, 2=verify
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated]);

  // ============ PASSWORD STRENGTH CALCULATOR ============

  const calculatePasswordStrength = (password) => {
    if (!password) return 0;

    let strength = 0;

    // Length check
    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;

    // Lowercase letters
    if (/[a-z]/.test(password)) strength += 15;

    // Uppercase letters
    if (/[A-Z]/.test(password)) strength += 15;

    // Numbers
    if (/\d/.test(password)) strength += 15;

    // Special characters
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 25;

    return Math.min(strength, 100);
  };

  const getPasswordStrengthLevel = (strength) => {
    if (strength < 25) return { level: 'Weak', color: '#ef4444' };
    if (strength < 50) return { level: 'Fair', color: '#f59e0b' };
    if (strength < 75) return { level: 'Good', color: '#f59e0b' };
    if (strength < 90) return { level: 'Strong', color: '#10b981' };
    return { level: 'Very Strong', color: '#059669' };
  };

  // ============ INPUT CHANGE HANDLER ============

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Calculate password strength
    if (name === 'password') {
      const strength = calculatePasswordStrength(value);
      setPasswordStrength(strength);
    }

    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  // ============ VALIDATION FUNCTIONS ============

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateFormData = () => {
    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all required fields');
      return false;
    }

    const trimmedName = formData.name.trim();
    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters long');
      return false;
    }

    if (!validateEmail(formData.email)) {
      setError('Please enter a valid email address');
      return false;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    return true;
  };

  // ============ REGISTRATION HANDLER ============

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateFormData()) {
      return;
    }

    setLoading(true);

    try {
      // Step 1: Register user
      const response = await authService.register(
        formData.email,
        formData.password,
        formData.name,
        formData.role,
        formData.phone
      );

      if (response.data && response.data.success) {
        // Move to email verification step
        setVerificationStep(2);
        setLoading(false);
      } else {
        setError(response.data?.message || 'Registration failed');
        setLoading(false);
      }
    } catch (err) {
      console.error('Registration error:', err);
      const errorMessage = err.response?.data?.message || 'Registration failed';
      setError(errorMessage);
      setLoading(false);
    }
  };

  // ============ EMAIL VERIFICATION HANDLER ============

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setError('');

    if (!verificationCode) {
      setError('Please enter the verification code');
      return;
    }

    if (verificationCode.length !== 6) {
      setError('Verification code must be 6 digits');
      return;
    }

    setVerificationLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          code: verificationCode
        })
      });

      const data = await response.json();

      if (data.success) {
        setEmailVerified(true);
        
        // ✅ EMAIL VERIFIED - Navigate to login page
        setTimeout(() => {
          navigate('/login', { 
            state: { 
              message: '✅ Email verified successfully! Please log in with your credentials.',
              email: formData.email 
            } 
          });
        }, 1500);
      } else {
        setError(data.message || 'Email verification failed');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('Email verification failed. Please try again.');
    } finally {
      setVerificationLoading(false);
    }
  };

  // ============ RESEND VERIFICATION CODE ============

  const handleResendCode = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email })
      });

      const data = await response.json();

      if (data.success) {
        setError('');
        alert('✅ Verification code sent! Check your email.');
      } else {
        setError(data.message || 'Failed to resend code');
      }
    } catch (err) {
      setError('Failed to resend verification code');
    } finally {
      setLoading(false);
    }
  };

  // ============ RENDER STEP 1: REGISTRATION ============

  if (verificationStep === 1) {
    const strengthLevel = getPasswordStrengthLevel(passwordStrength);

    return (
      <div className="register-container">
        <div className="register-left">
          <div className="welcome-content">
            <AppLogo size="lg" variant="full" theme="light" />
            <p className="official-sub">Rwanda Ministry of Health</p>
            <p className="welcome-subtitle">Be part of Rwanda's healthcare revolution</p>
            <div className="welcome-features">
              <div className="feature">
                <span className="feature-icon">✓</span>
                <p>Secure and reliable platform</p>
              </div>
              <div className="feature">
                <span className="feature-icon">✓</span>
                <p>Easy patient referral management</p>
              </div>
              <div className="feature">
                <span className="feature-icon">✓</span>
                <p>Real-time notifications & reminders</p>
              </div>
            </div>
          </div>
        </div>

        <div className="register-right">
          <div className="register-box">
            <div className="register-header">
              <h2>Create Account</h2>
              <p>Fill in the details to get started</p>
            </div>

            {error && (
              <div className="error-message">
                <span>⚠️</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="register-form">
              {/* NAME FIELD */}
              <div className="form-group">
                <label>Full Name *</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>

              {/* EMAIL FIELD */}
              <div className="form-group">
                <label>Email Address *</label>
                <div className="input-wrapper">
                  <FiMail className="input-icon" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="john@example.com"
                    required
                  />
                </div>
                {formData.email && validateEmail(formData.email) && (
                  <p className="helper-text valid">
                    <FiCheck /> Valid email
                  </p>
                )}
              </div>

              {/* PHONE FIELD */}
              <div className="form-group">
                <label>Phone Number (Optional)</label>
                <div className="input-wrapper">
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+250..."
                  />
                </div>
              </div>

              {/* ROLE FIELD */}
              <div className="form-group">
                <label>I am a: *</label>
                <div style={{ backgroundColor: '#f3f4f6', padding: '10px', borderRadius: '6px' }}>
                  <p style={{ margin: '0 0 8px 0', fontWeight: '500' }}>Health Post Worker (CHW)</p>
                  <p style={{ margin: '0', fontSize: '13px', color: '#666' }}>Health Center Workers are provisioned from iHRIS</p>
                </div>
                <input type="hidden" name="role" value="chw" />
              </div>

              {/* PASSWORD FIELD */}
              <div className="form-group">
                <label>Password *</label>
                <div className="input-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>

                {/* PASSWORD STRENGTH INDICATOR */}
                {formData.password && (
                  <div className="password-strength-container">
                    <div className="strength-bar-wrapper">
                      <div
                        className="strength-bar"
                        style={{
                          width: `${passwordStrength}%`,
                          backgroundColor: strengthLevel.color,
                          transition: 'width 0.3s ease'
                        }}
                      ></div>
                    </div>
                    <p className="strength-text" style={{ color: strengthLevel.color }}>
                      Password Strength: <strong>{strengthLevel.level}</strong>
                    </p>

                    {/* PASSWORD REQUIREMENTS */}
                    <div className="password-requirements">
                      <div className={`requirement ${formData.password.length >= 8 ? 'met' : ''}`}>
                        <FiCheck /> At least 8 characters
                      </div>
                      <div className={`requirement ${/[a-z]/.test(formData.password) ? 'met' : ''}`}>
                        <FiCheck /> Lowercase letter (a-z)
                      </div>
                      <div className={`requirement ${/[A-Z]/.test(formData.password) ? 'met' : ''}`}>
                        <FiCheck /> Uppercase letter (A-Z)
                      </div>
                      <div className={`requirement ${/\d/.test(formData.password) ? 'met' : ''}`}>
                        <FiCheck /> Number (0-9)
                      </div>
                      <div className={`requirement ${/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.password) ? 'met' : ''}`}>
                        <FiCheck /> Special character (!@#$...)
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* CONFIRM PASSWORD FIELD */}
              <div className="form-group">
                <label>Confirm Password *</label>
                <div className="input-wrapper">
                  <FiLock className="input-icon" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="password-toggle"
                  >
                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>

                {formData.confirmPassword && (
                  <p className={`helper-text ${formData.password === formData.confirmPassword ? 'valid' : 'invalid'}`}>
                    {formData.password === formData.confirmPassword ? (
                      <><FiCheck /> Passwords match</>
                    ) : (
                      <><FiX /> Passwords do not match</>
                    )}
                  </p>
                )}
              </div>

              {/* SUBMIT BUTTON */}
              <button type="submit" disabled={loading} className="register-btn">
                {loading ? '📧 Sending verification...' : '📧 Create Account & Verify Email'}
              </button>
            </form>

            <div className="register-footer">
              <p>Already have an account? <a href="/login">Sign in here</a></p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============ RENDER STEP 2: EMAIL VERIFICATION ============

  return (
    <div className="register-container">
      <div className="register-left">
        <div className="welcome-content">
          <AppLogo size="lg" variant="full" theme="light" />
          <p className="official-sub">Rwanda Ministry of Health</p>
          <p className="welcome-subtitle">Verify your email to complete registration</p>
          <div className="welcome-features">
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>Email verification ensures account security</p>
            </div>
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>Receive important health notifications</p>
            </div>
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>Automated appointment and health reminders</p>
            </div>
          </div>
        </div>
      </div>

      <div className="register-right">
        <div className="register-box verification-box">
          <div className="register-header">
            <h2>📧 Verify Your Email</h2>
            <p>We sent a verification code to:</p>
            <p className="email-display">{formData.email}</p>
          </div>

          {emailVerified ? (
            <div className="success-message">
              <div className="success-icon">✅</div>
              <h3>Email Verified Successfully!</h3>
              <p>Your email has been verified. Redirecting to login page...</p>
              <div className="loader"></div>
            </div>
          ) : (
            <>
              {error && (
                <div className="error-message">
                  <span>⚠️</span> {error}
                </div>
              )}

              <form onSubmit={handleVerifyEmail} className="register-form">
                {/* VERIFICATION CODE FIELD */}
                <div className="form-group">
                  <label>Verification Code *</label>
                  <p className="helper-text">Check your email for the 6-digit code</p>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength="6"
                      className="verification-input"
                      required
                    />
                  </div>
                  <p className="code-counter">{verificationCode.length}/6</p>
                </div>

                {/* VERIFICATION BUTTON */}
                <button type="submit" disabled={verificationLoading} className="register-btn">
                  {verificationLoading ? '⏳ Verifying...' : '✅ Verify Email'}
                </button>
              </form>

              {/* RESEND CODE SECTION */}
              <div className="verification-footer">
                <p>Didn't receive the code?</p>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={loading}
                  className="resend-btn"
                >
                  {loading ? 'Sending...' : 'Resend Verification Code'}
                </button>
              </div>

              {/* SECURITY NOTE */}
              <div className="security-note">
                <p>🔒 Your email will be verified before account activation. This ensures account security and enables automated health reminders.</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Register;
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { FiArrowLeft, FiMail, FiLock, FiCheckCircle } from 'react-icons/fi';
import '../styles/PasswordReset.css';

function PasswordReset() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmitEmail = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email) {
        setError(t('enterEmail'));
        setLoading(false);
        return;
      }

      const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(t('resetLinkSent'));
        setTimeout(() => {
          setStep(2);
          setSuccess('');
        }, 1500);
      } else {
        setError(data.message || 'Failed to send reset email');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCode = (e) => {
    e.preventDefault();
    setError('');

    if (!code || code.length < 6) {
      setError('Invalid verification code');
      return;
    }

    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!newPassword) {
        setError(t('newPassword') + ' is required');
        setLoading(false);
        return;
      }

      if (newPassword !== confirmPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }

      if (newPassword.length < 6) {
        setError('Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      const response = await fetch('http://localhost:5000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(t('passwordUpdated'));
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setError(data.message || 'Failed to reset password');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="password-reset-page">
      <button 
        onClick={() => navigate('/login')}
        className="reset-back-btn"
      >
        <FiArrowLeft /> {t('back')}
      </button>

      <div className="reset-container">
        <div className="reset-card">
          {/* STEP INDICATOR */}
          <div className="step-indicator">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span>1</span>
            </div>
            <div className={`step-line ${step > 1 ? 'active' : ''}`}></div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span>2</span>
            </div>
            <div className={`step-line ${step > 2 ? 'active' : ''}`}></div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>
              <span>3</span>
            </div>
          </div>

          {/* STEP 1: EMAIL */}
          {step === 1 && (
            <div className="step-content">
              <div className="step-header">
                <div className="step-icon email-icon">
                  <FiMail size={32} />
                </div>
                <h1>{t('resetPassword')}</h1>
                <p>{t('enterEmailReset')}</p>
              </div>

              {error && <div className="error-alert">{error}</div>}
              {success && (
                <div className="success-alert">
                  <FiCheckCircle size={20} />
                  {success}
                </div>
              )}

              <form onSubmit={handleSubmitEmail} className="reset-form">
                <div className="form-group">
                  <label>{t('email')}</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>

                <button type="submit" disabled={loading} className="btn-submit">
                  {loading ? t('loading') : 'Send Reset Link'}
                </button>
              </form>
            </div>
          )}

          {/* STEP 2: CODE */}
          {step === 2 && (
            <div className="step-content">
              <div className="step-header">
                <div className="step-icon code-icon">
                  <span>✓</span>
                </div>
                <h1>{t('passwordReset')}</h1>
                <p>Verification code sent to {email}</p>
              </div>

              {error && <div className="error-alert">{error}</div>}

              <form onSubmit={handleSubmitCode} className="reset-form">
                <div className="form-group">
                  <label>Verification Code</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    maxLength="6"
                    required
                  />
                </div>

                <div className="form-actions">
                  <button 
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn-secondary"
                  >
                    {t('back')}
                  </button>
                  <button type="submit" className="btn-submit">
                    Verify Code
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === 3 && (
            <div className="step-content">
              <div className="step-header">
                <div className="step-icon lock-icon">
                  <FiLock size={32} />
                </div>
                <h1>{t('newPassword')}</h1>
                <p>Create your new password</p>
              </div>

              {error && <div className="error-alert">{error}</div>}
              {success && (
                <div className="success-alert">
                  <FiCheckCircle size={20} />
                  {success}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="reset-form">
                <div className="form-group">
                  <label>{t('newPassword')}</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>{t('confirmPassword')}</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <button type="submit" disabled={loading} className="btn-submit">
                  {loading ? t('loading') : t('resetPassword')}
                </button>
              </form>
            </div>
          )}

          {/* FOOTER */}
          <div className="reset-footer">
            <p>
              Remember your password? <a href="/login">{t('signIn')}</a>
            </p>
          </div>
        </div>
      </div>

      {/* BACKGROUND DECORATION */}
      <div className="reset-bg-decoration">
        <div className="decoration-circle decoration-circle-1"></div>
        <div className="decoration-circle decoration-circle-2"></div>
      </div>
    </div>
  );
}

export default PasswordReset;
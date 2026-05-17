import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLanguage } from '../context/LanguageContext';
import { authService } from '../services/api';
import AppLogo from '../components/AppLogo';
import { FiEye, FiEyeOff, FiGlobe } from 'react-icons/fi';
import '../styles/Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();
  const { t, language, changeLanguage } = useLanguage();

  useEffect(() => {
    if (isAuthenticated) {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role === 'chw') {
        navigate('/chw/dashboard', { replace: true });
      } else if (user.role === 'health_worker') {
        navigate('/health-center/dashboard', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/chw/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password) {
      setError(t('pleaseEnter'));
      setLoading(false);
      return;
    }

    try {
      console.log('🔓 Attempting login for:', email);
      const response = await authService.login(email, password);
      
      console.log('✅ Login response:', response.data);

      if (response.data && response.data.success) {
        const { user, token } = response.data;
        
        if (!user || !user.role) {
          setError('Invalid login response: missing user data');
          setLoading(false);
          return;
        }
        
        console.log('💾 Storing user:', user);
        login(user, token);

        setTimeout(() => {
          if (user.role === 'chw') {
            console.log('🔀 Redirecting to CHW dashboard');
            navigate('/chw/dashboard', { replace: true });
          } else if (user.role === 'health_worker') {
            console.log('🔀 Redirecting to Health Center dashboard');
            navigate('/health-center/dashboard', { replace: true });
          } else if (user.role === 'admin') {
            console.log('🔀 Redirecting to Admin dashboard');
            navigate('/admin/dashboard', { replace: true });
          } else {
            console.log('🔀 Default: Redirecting to CHW dashboard');
            navigate('/chw/dashboard', { replace: true });
          }
        }, 500);

      } else {
        setError(response.data?.message || t('loginFailed'));
      }
    } catch (err) {
      console.error('❌ Login error:', err);
      const errorMsg = err.response?.data?.message || err.message || t('loginFailed');
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };



  const handleLanguageChange = (lang) => {
    changeLanguage(lang);
    setShowLangMenu(false);
  };

  return (
    <div className="login-container">
      {/* LANGUAGE SELECTOR - TOP RIGHT */}
      <div className="language-selector-container">
        <button 
          className="language-toggle"
          onClick={() => setShowLangMenu(!showLangMenu)}
          title="Select Language"
        >
          <FiGlobe size={20} />
          <span className="lang-code">{language.toUpperCase()}</span>
        </button>

        {showLangMenu && (
          <div className="language-menu">
            <button 
              onClick={() => handleLanguageChange('en')}
              className={`lang-option ${language === 'en' ? 'active' : ''}`}
            >
              <span className="lang-flag">🇺🇸</span>
              <span className="lang-name">English</span>
            </button>
            <button 
              onClick={() => handleLanguageChange('fr')}
              className={`lang-option ${language === 'fr' ? 'active' : ''}`}
            >
              <span className="lang-flag">🇫🇷</span>
              <span className="lang-name">Français</span>
            </button>
            <button 
              onClick={() => handleLanguageChange('rw')}
              className={`lang-option ${language === 'rw' ? 'active' : ''}`}
            >
              <span className="lang-flag">🇷🇼</span>
              <span className="lang-name">Kinyarwanda</span>
            </button>
          </div>
        )}
      </div>

      {/* LEFT SIDE */}
      <div className="login-left">
        <div className="welcome-content">
          <div className="logo-section">
            <AppLogo size="lg" variant="full" theme="light" />
            <p className="official-name">Republic of Rwanda | Ministry of Health</p>
          </div>
          <p className="welcome-subtitle">{t('healthSystem')}</p>
          
          <div className="welcome-features">
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>{t('seamlessReferral')}</p>
            </div>
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>{t('realTimeTracking')}</p>
            </div>
            <div className="feature">
              <span className="feature-icon">✓</span>
              <p>{t('enhancedCoordination')}</p>
            </div>
          </div>

          <div className="welcome-footer">
            <p>{t('poweredBy')}</p>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="login-right">
        <div className="login-box">
          <div className="login-header">
            <h2>{t('signIn')}</h2>
            <p>{t('enterEmail')}</p>
          </div>

          {error && (
            <div className="error-message">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label>{t('email')}</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="your@email.com"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>{t('password')}</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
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
            </div>

            <div className="forgot-password">
              <a href="/password-reset">{t('forgotPassword')}</a>
            </div>

            <button type="submit" disabled={loading} className="login-btn">
              {loading ? t('signingIn') : t('signIn')}
            </button>
          </form>



          <div className="login-footer">
            <p>{t('dontHaveAccount')} <a href="/register">{t('registerHere')}</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
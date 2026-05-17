import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLanguage } from '../context/LanguageContext';
import { FiArrowLeft, FiBell, FiLock, FiHelpCircle, FiInfo } from 'react-icons/fi';
import '../styles/SettingsPage.css';

function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t, language, changeLanguage } = useLanguage();

  const [settings, setSettings] = useState({
    notifications: true,
    emailAlerts: true,
    darkMode: false,
    language: language
  });

  const handleToggle = (key) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
    localStorage.setItem('appSettings', JSON.stringify({
      ...settings,
      [key]: !settings[key]
    }));
  };

  const handleLanguageChange = (lang) => {
    changeLanguage(lang);
    setSettings(prev => ({
      ...prev,
      language: lang
    }));
    localStorage.setItem('appSettings', JSON.stringify({
      ...settings,
      language: lang
    }));
  };

  return (
    <div className="settings-page">
      <button 
        onClick={() => navigate(-1)}
        className="btn-back"
      >
        <FiArrowLeft /> {t('back')}
      </button>

      <div className="settings-container">
        <div className="settings-header">
          <h1>⚙️ {t('settings')}</h1>
          <p className="subtitle">{t('manageAccount')}</p>
        </div>

        {/* NOTIFICATIONS SECTION */}
        <div className="settings-section">
          <div className="section-header">
            <FiBell size={24} />
            <h2>{t('notifications')}</h2>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h3>{t('enableNotifications')}</h3>
              <p>Receive updates about referrals and appointments</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="notifications"
                checked={settings.notifications}
                onChange={() => handleToggle('notifications')}
              />
              <label htmlFor="notifications"></label>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h3>{t('emailAlerts')}</h3>
              <p>Get important updates via email</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="emailAlerts"
                checked={settings.emailAlerts}
                onChange={() => handleToggle('emailAlerts')}
                disabled={!settings.notifications}
              />
              <label htmlFor="emailAlerts"></label>
            </div>
          </div>
        </div>

        {/* APPEARANCE SECTION */}
        <div className="settings-section">
          <div className="section-header">
            <FiLock size={24} />
            <h2>{t('appearance')}</h2>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h3>{t('language')}</h3>
              <p>{t('chooseLanguage')}</p>
            </div>
            <div className="language-options">
              <button 
                onClick={() => handleLanguageChange('en')}
                className={`lang-option ${language === 'en' ? 'active' : ''}`}
              >
                English
              </button>
              <button 
                onClick={() => handleLanguageChange('fr')}
                className={`lang-option ${language === 'fr' ? 'active' : ''}`}
              >
                Français
              </button>
              <button 
                onClick={() => handleLanguageChange('rw')}
                className={`lang-option ${language === 'rw' ? 'active' : ''}`}
              >
                Kinyarwanda
              </button>
            </div>
          </div>
        </div>

        {/* ABOUT SECTION */}
        <div className="settings-section">
          <div className="section-header">
            <FiInfo size={24} />
            <h2>{t('about')}</h2>
          </div>

          <div className="about-info">
            <div className="about-item">
              <label>{t('application')}</label>
              <p>HealthLink - Rwanda Health Referral System</p>
            </div>
            <div className="about-item">
              <label>{t('version')}</label>
              <p>1.0.0</p>
            </div>
            <div className="about-item">
              <label>{t('buildDate')}</label>
              <p>{new Date().toLocaleDateString()}</p>
            </div>
            <div className="about-item">
              <label>{t('yourRole')}</label>
              <p>
                {user?.role === 'chw' && t('chw')}
                {user?.role === 'health_worker' && t('healthStaff')}
                {user?.role === 'admin' && t('admin')}
              </p>
            </div>
          </div>
        </div>

        {/* HELP SECTION */}
        <div className="settings-section">
          <div className="section-header">
            <FiHelpCircle size={24} />
            <h2>{t('helpSupport')}</h2>
          </div>

          <div className="help-items">
            <button className="help-btn">
              <span>📖 User Guide</span>
              <span className="arrow">→</span>
            </button>
            <button className="help-btn">
              <span>❓ FAQ</span>
              <span className="arrow">→</span>
            </button>
            <button className="help-btn">
              <span>📧 Contact Support</span>
              <span className="arrow">→</span>
            </button>
            <button className="help-btn">
              <span>🐛 Report Issue</span>
              <span className="arrow">→</span>
            </button>
          </div>
        </div>

        {/* FOOTER */}
        <div className="settings-footer">
          <p>© 2026 HealthLink. All rights reserved.</p>
          <p>Rwanda Ministry of Health</p>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
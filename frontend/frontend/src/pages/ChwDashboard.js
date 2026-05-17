import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { referralService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useLanguage } from '../context/LanguageContext'; // ✅ ADD THIS
import { useNotifications } from '../context/NotificationContext';
import { FiArrowRight, FiCheck, FiClock, FiTrendingUp, FiFileText } from 'react-icons/fi';
import '../styles/DashboardsCommon.css';

function ChwDashboard() {
  // ✅ ADD THIS HOOK
  const { t } = useLanguage();
  const { ingestReferrals } = useNotifications();
  
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { user } = useAuthStore();

  useEffect(() => {
    const fetchReferrals = async () => {
      try {
        setLoading(true);
        setError('');
        
        console.log('👤 Current user:', { role: user?.role, user_id: user?.user_id, name: user?.name });
        console.log('Fetching CHW referrals...');
        const response = await referralService.getChwReferrals();
        
        console.log('Response:', response.data);
        console.log('Referrals count:', response.data.referrals?.length);
        setReferrals(response.data.referrals || []);
        
        console.log('Calling ingestReferrals with:', {
          referralsCount: (response.data.referrals || []).length,
          userRole: user?.role,
          userId: user?.user_id
        });
        ingestReferrals(response.data.referrals || [], user?.role, user?.user_id);
      } catch (err) {
        console.error('Error fetching referrals:', err);
        setError(err.response?.data?.message || t('failedLoadReferrals')); // ✅ USE t()
      } finally {
        setLoading(false);
      }
    };

    fetchReferrals();
  }, []);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await referralService.getChwReferrals();
      setReferrals(response.data.referrals || []);
      ingestReferrals(response.data.referrals || [], user?.role, user?.user_id);
    } catch (err) {
      setError(err.response?.data?.message || t('failedRefresh')); // ✅ USE t()
    } finally {
      setLoading(false);
    }
  };

  // ✅ UPDATE STATS WITH TRANSLATIONS
  const stats = [
    {
      label: t('totalReferrals'), // ✅ TRANSLATED
      value: referrals.length,
      icon: FiFileText,
      color: '#667eea'
    },
    {
      label: t('pending'), // ✅ TRANSLATED
      value: referrals.filter(r => r.status === 'sent' || r.status === 'created').length,
      icon: FiClock,
      color: '#f59e0b'
    },
    {
      label: t('treated'), // ✅ TRANSLATED
      value: referrals.filter(r => r.status === 'treated').length,
      icon: FiCheck,
      color: '#10b981'
    },
    {
      label: t('successRate'), // ✅ TRANSLATED
      value: referrals.length > 0 ? Math.round((referrals.filter(r => r.status === 'treated').length / referrals.length) * 100) + '%' : '0%',
      icon: FiTrendingUp,
      color: '#8b5cf6'
    }
  ];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>{t('loading')}</p> {/* ✅ TRANSLATED */}
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* HEADER */}
      <div className="dashboard-header">
        <div>
          <h1>{t('welcome')}, {user?.name}! 👋</h1> {/* ✅ TRANSLATED */}
          <p className="header-subtitle">{t('referralOverview')}</p> {/* ✅ TRANSLATED */}
        </div>
        <button 
          onClick={() => navigate('/chw/create-referral')}
          className="btn btn-primary btn-large"
        >
          <FiArrowRight /> {t('createReferral')} {/* ✅ TRANSLATED */}
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="error-alert">
          <span>⚠️</span> {error}
        </div>
      )}

      {/* STATS GRID */}
      <div className="stats-grid">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="stat-card">
              <div className="stat-icon" style={{ color: stat.color }}>
                <Icon />
              </div>
              <div className="stat-content">
                <p className="stat-label">{stat.label}</p>
                <p className="stat-value">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* REFERRALS TABLE */}
      <div className="content-card">
        <div className="card-header">
          <h2>{t('myReferrals')}</h2> {/* ✅ TRANSLATED */}
          <button onClick={handleRefresh} className="btn-refresh">
            🔄
          </button>
        </div>

        {referrals.length === 0 ? (
          <div className="empty-state">
            <p className="empty-icon">📋</p>
            <h3>{t('noReferrals')}</h3> {/* ✅ TRANSLATED */}
            <p>{t('createFirstReferral')}</p> {/* ✅ TRANSLATED */}
            <button 
              onClick={() => navigate('/chw/create-referral')}
              className="btn btn-primary"
            >
              {t('createReferral')} {/* ✅ TRANSLATED */}
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="referrals-table">
              <thead>
                <tr>
                  <th>{t('patient')}</th> {/* ✅ TRANSLATED */}
                  <th>{t('facility')}</th> {/* ✅ TRANSLATED */}
                  <th>{t('urgency')}</th> {/* ✅ TRANSLATED */}
                  <th>{t('status')}</th> {/* ✅ TRANSLATED */}
                  <th>{t('date')}</th> {/* ✅ TRANSLATED */}
                  <th>{t('action')}</th> {/* ✅ TRANSLATED */}
                </tr>
              </thead>
              <tbody>
                {referrals.map(ref => (
                  <tr key={ref.referral_id}>
                    <td className="patient-name">{ref.patient_name}</td>
                    <td>{ref.facility_name}</td>
                    <td>
                      <span className={`urgency-badge urgency-${ref.urgency.toLowerCase()}`}>
                        {ref.urgency}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge status-${ref.status}`}>
                        {ref.status.toUpperCase()}
                      </span>
                    </td>
                    <td>{new Date(ref.created_at).toLocaleDateString()}</td>
                    <td>
                      <button 
                        onClick={() => navigate(`/chw/referral/${ref.referral_id}`)}
                        className="btn-small"
                      >
                        {t('view')} {/* ✅ TRANSLATED */}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChwDashboard;
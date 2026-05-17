import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useNotifications } from '../context/NotificationContext';
import { FiBarChart2, FiActivity, FiMapPin } from 'react-icons/fi';
import '../styles/AdminDashboard.css';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { ingestReferrals } = useNotifications();

  const [stats, setStats] = useState({
    totalReferrals: 0,
    totalOutcomes: 0,
    totalFacilities: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch statistics
      const token = localStorage.getItem('token');

      // Get referrals count
      const referralsResponse = await fetch('http://localhost:5000/api/admin/referrals', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const referralsData = await referralsResponse.json();

      // Get facilities count
      const facilitiesResponse = await fetch('http://localhost:5000/api/facilities', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const facilitiesData = await facilitiesResponse.json();

      // Calculate stats
      const allReferrals = referralsData.referrals || [];
      const outcomes = allReferrals.filter(r => r.status === 'treated');

      ingestReferrals(allReferrals, user?.role, user?.user_id);

      setStats({
        totalReferrals: allReferrals.length,
        totalOutcomes: outcomes.length,
        totalFacilities: facilitiesData.count || 0
      });

    } catch (err) {
      console.error('Error fetching stats:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>🛡️ Admin Dashboard</h1>
        <p className="subtitle">System overview and management</p>
      </div>

      {error && <div className="error-message">⚠️ {error}</div>}

      {/* STATS GRID */}
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/admin/referrals')}>
          <div className="stat-icon stat-referrals">
            <FiActivity />
          </div>
          <div className="stat-content">
            <p className="stat-label">Total Referrals</p>
            <p className="stat-value">{stats.totalReferrals}</p>
            <p className="stat-detail">{stats.totalOutcomes} outcomes recorded</p>
          </div>
          <span className="stat-arrow">→</span>
        </div>

        <div className="stat-card" onClick={() => navigate('/admin/facilities')}>
          <div className="stat-icon stat-facilities">
            <FiMapPin />
          </div>
          <div className="stat-content">
            <p className="stat-label">Health Facilities</p>
            <p className="stat-value">{stats.totalFacilities}</p>
            <p className="stat-detail">Across all Rwanda districts</p>
          </div>
          <span className="stat-arrow">→</span>
        </div>

        <div className="stat-card" onClick={() => navigate('/admin/analytics')}>
          <div className="stat-icon stat-analytics">
            <FiBarChart2 />
          </div>
          <div className="stat-content">
            <p className="stat-label">System Analytics</p>
            <p className="stat-value">View</p>
            <p className="stat-detail">Charts & detailed reports</p>
          </div>
          <span className="stat-arrow">→</span>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="quick-actions">
        <h2>⚡ Quick Actions</h2>
        <div className="action-buttons">
          <button 
            onClick={() => navigate('/admin/referrals')}
            className="action-btn action-referrals"
          >
            <span className="action-icon">📋</span>
            <span className="action-label">View All Referrals</span>
          </button>
          <button 
            onClick={() => navigate('/analytics')}
            className="action-btn action-analytics"
          >
            <span className="action-icon">📊</span>
            <span className="action-label">System Analytics</span>
          </button>
        </div>
      </div>

      {/* SYSTEM INFO */}
      <div className="system-info">
        <h2>ℹ️ System Information</h2>
        <div className="info-grid">
          <div className="info-item">
            <label>Application</label>
            <p>HealthLink - Rwanda Health Referral System</p>
          </div>
          <div className="info-item">
            <label>Version</label>
            <p>1.0.0</p>
          </div>
          <div className="info-item">
            <label>Database</label>
            <p>PostgreSQL</p>
          </div>
          <div className="info-item">
            <label>Backend</label>
            <p>Node.js + Express</p>
          </div>
          <div className="info-item">
            <label>Frontend</label>
            <p>React.js</p>
          </div>
          <div className="info-item">
            <label>Last Updated</label>
            <p>{new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
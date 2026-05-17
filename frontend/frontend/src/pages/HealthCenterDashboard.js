import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationContext';
import { referralService, analyticsService, facilityService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiCheckCircle, FiClock, FiUsers, FiBarChart2 } from 'react-icons/fi';
import '../styles/Dashboard.css';

function HealthCenterDashboard() {
  const [referrals, setReferrals] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedReferral, setExpandedReferral] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState(null);
  const [facilitySearchTerm, setFacilitySearchTerm] = useState('');
  const [showFacilityDropdown, setShowFacilityDropdown] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useLanguage();
  const { ingestReferrals } = useNotifications();

  // Get facility_id from localStorage or user store
  const facilityId = (() => {
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    return storedUser?.facility_id || user?.facility_id || 1;
  })();

  console.log('🏥 Using facility ID:', facilityId);
  
  // Initialize facility_id from user or use first available facility
  useEffect(() => {
    setSelectedFacilityId(facilityId);
    fetchFacilities();
  }, [facilityId]);

  // Fetch referrals when facility changes
  useEffect(() => {
    if (selectedFacilityId) {
      fetchData();
    }
  }, [selectedFacilityId]);

  const fetchFacilities = async () => {
    try {
      const response = await facilityService.getAllFacilities();
      setFacilities(response.data.facilities || []);
      console.log('Facilities loaded:', response.data.facilities?.length);
    } catch (err) {
      console.error('Error fetching facilities:', err);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      console.log('Fetching incoming referrals for facility:', selectedFacilityId);

      // Fetch incoming referrals for the selected facility only
      const refResponse = await referralService.getIncomingReferrals(selectedFacilityId);
      console.log('Incoming Referrals for facility:', refResponse.data);
      setReferrals(refResponse.data.referrals || []);
      ingestReferrals(refResponse.data.referrals || [], user?.role, user?.user_id, selectedFacilityId);

      // Fetch analytics
      const dashResponse = await analyticsService.getDashboard(selectedFacilityId);
      console.log('Dashboard:', dashResponse.data);
      setDashboard(dashResponse.data.dashboard);

    } catch (err) {
      console.error('Error fetching data:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to load data';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (referralId) => {
    try {
      await referralService.updateReferralStatus(referralId, 'acknowledged');
      
      const updatedRef = referrals.find(r => r.referral_id === referralId);
      
      setReferrals(referrals.map(ref =>
        ref.referral_id === referralId ? { ...ref, status: 'acknowledged' } : ref
      ));
    } catch (err) {
      setError('Failed to acknowledge: ' + err.message);
    }
  };

  const handlePatientArrived = async (referralId) => {
    try {
      await referralService.updateReferralStatus(referralId, 'at_facility');
      
      const updatedRef = referrals.find(r => r.referral_id === referralId);
      
      setReferrals(referrals.map(ref =>
        ref.referral_id === referralId ? { ...ref, status: 'at_facility' } : ref
      ));
    } catch (err) {
      setError('Failed to update: ' + err.message);
    }
  };

  // Filter facilities based on search term
  const filteredFacilities = facilities.filter(facility =>
    facility.name.toLowerCase().includes(facilitySearchTerm.toLowerCase()) ||
    facility.district.toLowerCase().includes(facilitySearchTerm.toLowerCase())
  );

  const handleSelectFacility = (facilityId) => {
    setSelectedFacilityId(facilityId);
    setFacilitySearchTerm('');
    setShowFacilityDropdown(false);
  };

  const selectedFacilityName = facilities.find(f => f.facility_id === selectedFacilityId)?.name || t('selectFacility');

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>{t('loading')}</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo">🏥</div>
          <h1>{t('dashboard')}</h1>
          {/* Facility Selector with Search */}
          <div className="facility-selector-wrapper">
            <div className="facility-search-box">
              <input
                type="text"
                placeholder={`🔍 ${t('search')}`}
                value={facilitySearchTerm}
                onChange={(e) => {
                  setFacilitySearchTerm(e.target.value);
                  setShowFacilityDropdown(true);
                }}
                onFocus={() => setShowFacilityDropdown(true)}
                className="facility-search-input"
              />
              {selectedFacilityId && (
                <span className="facility-badge">{selectedFacilityName}</span>
              )}
            </div>
            {showFacilityDropdown && (
              <div className="facility-dropdown-list">
                {filteredFacilities.length > 0 ? (
                  filteredFacilities.map(facility => (
                    <div
                      key={facility.facility_id}
                      onClick={() => handleSelectFacility(facility.facility_id)}
                      className={`facility-item ${
                        selectedFacilityId === facility.facility_id ? 'selected' : ''
                      }`}
                    >
                      <div className="facility-item-name">{facility.name}</div>
                      <div className="facility-item-district">{facility.district}</div>
                    </div>
                  ))
                ) : (
                  <div className="facility-item no-results">No facilities found</div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="header-right">
          <div className="user-info">
            <span className="user-name">{user?.name}</span>
            <span className="user-role">{user?.role?.replace('_', ' ')}</span>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          {error}
          <button onClick={() => setError('')} className="close-error">✕</button>
        </div>
      )}

      {/* Stats Section */}
      {dashboard && (
        <section className="stats-section">
          <h2>Today's Overview</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📋</div>
              <div className="stat-content">
                <h3>Referrals Received</h3>
                <p className="stat-number">{dashboard.today?.referrals_received || 0}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">✓</div>
              <div className="stat-content">
                <h3>Acknowledged</h3>
                <p className="stat-number">
                  {dashboard.today?.acknowledged || 0}
                  <span className="stat-percentage">
                    ({dashboard.today?.referrals_received > 0 ? 
                      Math.round((dashboard.today?.acknowledged / dashboard.today?.referrals_received) * 100) 
                      : 0}%)
                  </span>
                </p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">👤</div>
              <div className="stat-content">
                <h3>Patients Attended</h3>
                <p className="stat-number">
                  {dashboard.today?.patients_attended || 0}
                  <span className="stat-percentage">
                    ({dashboard.today?.referrals_received > 0 ? 
                      Math.round((dashboard.today?.patients_attended / dashboard.today?.referrals_received) * 100) 
                      : 0}%)
                  </span>
                </p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>Outcomes Recorded</h3>
                <p className="stat-number">
                  {dashboard.today?.outcomes_recorded || 0}
                  <span className="stat-percentage">
                    ({dashboard.today?.referrals_received > 0 ? 
                      Math.round((dashboard.today?.outcomes_recorded / dashboard.today?.referrals_received) * 100) 
                      : 0}%)
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Referrals Section */}
      <section className="referrals-section">
        <div className="section-header">
          <h2>Incoming Referrals</h2>
          <span className="badge">{referrals.length}</span>
          <button onClick={fetchData} className="btn-refresh">
            🔄 Refresh
          </button>
        </div>

        {referrals.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No referrals yet</h3>
            <p>When referrals are received, they will appear here</p>
          </div>
        ) : (
          <div className="referrals-grid">
            {referrals.map(ref => (
              <div 
                key={ref.referral_id} 
                className={`referral-card urgency-${ref.urgency?.toLowerCase()}`}
              >
                <div className="card-header">
                  <div className="patient-info">
                    <h3>{ref.patient_name}</h3>
                    <span className="referral-number">{ref.referral_number}</span>
                  </div>
                  <div className="badges">
                    <span className={`urgency-badge ${ref.urgency?.toLowerCase()}`}>
                      {ref.urgency}
                    </span>
                    <span className={`status-badge ${ref.status}`}>
                      {ref.status}
                    </span>
                  </div>
                </div>

                <div className="card-body">
                  <div className="info-row">
                    <span className="info-label">Age:</span>
                    <span className="info-value">{ref.patient_age} years</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Complaint:</span>
                    <span className="info-value">{ref.chief_complaint}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">From CHW:</span>
                    <span className="info-value">{ref.chw_name}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Received:</span>
                    <span className="info-value">
                      {new Date(ref.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="card-actions">
                  {ref.status === 'sent' && (
                    <button 
                      onClick={() => handleAcknowledge(ref.referral_id)}
                      className="btn-acknowledge"
                    >
                      ✓ Acknowledge
                    </button>
                  )}
                  
                  {(ref.status === 'acknowledged' || ref.status === 'sent') && (
                    <button 
                      onClick={() => handlePatientArrived(ref.referral_id)}
                      className="btn-arrived"
                    >
                      👤 Patient Arrived
                    </button>
                  )}

                  <button 
                    onClick={() => setExpandedReferral(
                      expandedReferral === ref.referral_id ? null : ref.referral_id
                    )}
                    className="btn-details"
                  >
                    {expandedReferral === ref.referral_id ? '▼ Hide' : '▶ Details'}
                  </button>
                </div>

                {expandedReferral === ref.referral_id && (
                  <div className="expanded-details">
                    <h4>Clinical Notes</h4>
                    <p>{ref.clinical_notes || 'No clinical notes provided'}</p>
                    
                    <div className="extended-actions">
                      {ref.status === 'at_facility' && (
                        <button 
                          onClick={() => navigate(`/health-center/outcome/${ref.referral_id}`)}
                          className="btn-outcome"
                        >
                          📋 Record Outcome
                        </button>
                      )}
                      <button className="btn-message">💬 Send Message</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ADD OUTCOMES TAB */}
      <div className="dashboard-tabs">
        <button 
          onClick={() => navigate('/health-center/outcomes')}
          className="tab-btn"
        >
          <FiCheckCircle /> View All Outcomes
        </button>
      </div>
    </div>
  );
}

export default HealthCenterDashboard;
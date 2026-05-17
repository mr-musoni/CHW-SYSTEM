import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSearch } from 'react-icons/fi';
import '../styles/AdminReferrals.css';

function AdminReferrals() {
  const navigate = useNavigate();
  const [referrals, setReferrals] = useState([]);
  const [filteredReferrals, setFilteredReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchReferrals();
  }, []);

  const fetchReferrals = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/admin/referrals', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      setReferrals(data.referrals || []);
      setFilteredReferrals(data.referrals || []);

    } catch (err) {
      setError('Failed to load referrals: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = referrals.filter(ref => {
      const matchesSearch = 
        ref.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ref.referral_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ref.chw_name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || ref.status === statusFilter;

      return matchesSearch && matchesStatus;
    });

    setFilteredReferrals(filtered);
  }, [searchTerm, statusFilter, referrals]);

  const getStatusBadge = (status) => {
    const badges = {
      created: { label: '📝 Created', color: 'badge-created' },
      sent: { label: '📤 Sent', color: 'badge-sent' },
      acknowledged: { label: '✓ Acknowledged', color: 'badge-acknowledged' },
      at_facility: { label: '🏥 At Facility', color: 'badge-facility' },
      treated: { label: '✅ Treated', color: 'badge-treated' },
      closed: { label: '🔒 Closed', color: 'badge-closed' }
    };
    return badges[status] || { label: status, color: 'badge-default' };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading referrals...</p>
      </div>
    );
  }

  return (
    <div className="admin-referrals-page">
      <button 
        onClick={() => navigate('/admin/dashboard')}
        className="btn-back"
      >
        <FiArrowLeft /> Back to Dashboard
      </button>

      <div className="referrals-container">
        <div className="page-header">
          <h1>📋 All Referrals</h1>
          <p className="subtitle">System-wide referral management</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* SEARCH & FILTERS */}
        <div className="search-section">
          <div className="search-input">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search by patient, referral number, or CHW..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-buttons">
            <button
              className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({referrals.length})
            </button>
            <button
              className={`filter-btn ${statusFilter === 'sent' ? 'active' : ''}`}
              onClick={() => setStatusFilter('sent')}
            >
              Sent ({referrals.filter(r => r.status === 'sent').length})
            </button>
            <button
              className={`filter-btn ${statusFilter === 'at_facility' ? 'active' : ''}`}
              onClick={() => setStatusFilter('at_facility')}
            >
              At Facility ({referrals.filter(r => r.status === 'at_facility').length})
            </button>
            <button
              className={`filter-btn ${statusFilter === 'treated' ? 'active' : ''}`}
              onClick={() => setStatusFilter('treated')}
            >
              Treated ({referrals.filter(r => r.status === 'treated').length})
            </button>
          </div>
        </div>

        {/* REFERRALS TABLE */}
        {filteredReferrals.length === 0 ? (
          <div className="empty-state">
            <p>No referrals found</p>
          </div>
        ) : (
          <div className="referrals-table-container">
            <table className="referrals-table">
              <thead>
                <tr>
                  <th>Referral #</th>
                  <th>Patient</th>
                  <th>From CHW</th>
                  <th>To Facility</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {filteredReferrals.map(ref => {
                  const badge = getStatusBadge(ref.status);
                  return (
                    <tr key={ref.referral_id} onClick={() => navigate(`/chw/referral/${ref.referral_id}`)}>
                      <td className="ref-number">{ref.referral_number}</td>
                      <td className="patient-name">{ref.patient_name}</td>
                      <td>{ref.chw_name}</td>
                      <td>{ref.facility_name}</td>
                      <td>
                        <span className={`urgency-badge urgency-${ref.urgency.toLowerCase()}`}>
                          {ref.urgency}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="date-cell">
                        {new Date(ref.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* SUMMARY */}
        <div className="referrals-summary">
          <p>Showing {filteredReferrals.length} of {referrals.length} referrals</p>
        </div>
      </div>
    </div>
  );
}

export default AdminReferrals;
import React, { useState } from 'react';
import { FiDownload, FiShare2, FiMapPin, FiUser, FiClock, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';

function ReferralTracking({ referrals, patientId }) {
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [shareNotice, setShareNotice] = useState('');

  const getStatusColor = (status) => {
    const colors = {
      'created': '#FFA500',      // Orange
      'sent': '#1E90FF',         // Dodger Blue
      'acknowledged': '#32CD32', // Lime Green
      'at_facility': '#FFD700',  // Gold
      'treated': '#00CED1',      // Dark Turquoise
      'closed': '#90EE90'        // Light Green
    };
    return colors[status] || '#999';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'created': 'Created',
      'sent': 'Sent',
      'acknowledged': 'Acknowledged',
      'at_facility': 'At Facility',
      'treated': 'Treated',
      'closed': 'Closed'
    };
    return labels[status] || status;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleShareReferral = (referral) => {
    const refLink = `${window.location.origin}/referral/${referral.id}/view`;
    navigator.clipboard.writeText(refLink);
    setShareNotice('✓ Referral link copied to clipboard');
    setTimeout(() => setShareNotice(''), 3000);
  };

  const handleDownloadPDF = (referral) => {
    // This would call backend endpoint to generate PDF
    console.log('Downloading referral PDF:', referral.id);
  };

  const getStatusTimeline = (referral) => {
    const timeline = [
      { step: 'created', date: referral.created_at, completed: true },
      { step: 'sent', date: referral.sent_at, completed: !!referral.sent_at },
      { step: 'acknowledged', date: referral.acknowledged_at, completed: !!referral.acknowledged_at },
      { step: 'at_facility', date: referral.facility_visit_date, completed: !!referral.facility_visit_date },
      { step: 'treated', date: referral.treatment_date, completed: !!referral.treatment_date },
      { step: 'closed', date: referral.closed_at, completed: !!referral.closed_at }
    ];
    return timeline;
  };

  if (referrals.length === 0) {
    return (
      <div className="referral-tracking empty">
        <FiAlertCircle className="empty-icon" />
        <p>No referrals yet</p>
        <span>Patient hasn't been referred to any facility</span>
      </div>
    );
  }

  return (
    <div className="referral-tracking">
      {shareNotice && <div className="notification">{shareNotice}</div>}

      <div className="rt-list">
        {referrals.map((ref, idx) => (
          <div key={ref.id} className="referral-card">
            {/* Card Header */}
            <div className="rc-header">
              <div className="rc-title">
                <h3>#{ref.referral_number}</h3>
                <span className={`badge-urgency ${ref.urgency.toLowerCase()}`}>
                  {ref.urgency}
                </span>
              </div>
              <div className="rc-status">
                <span 
                  className="status-badge" 
                  style={{ backgroundColor: getStatusColor(ref.status) }}
                >
                  {getStatusLabel(ref.status)}
                </span>
              </div>
            </div>

            {/* Referral Details */}
            <div className="rc-details">
              <div className="detail-row">
                <FiUser className="icon" />
                <div>
                  <span className="label">Referred by:</span>
                  <span className="value">{ref.chw_name || 'Not specified'}</span>
                </div>
              </div>

              <div className="detail-row">
                <FiMapPin className="icon" />
                <div>
                  <span className="label">Facility:</span>
                  <span className="value">{ref.facility_name}</span>
                </div>
              </div>

              <div className="detail-row">
                <FiClock className="icon" />
                <div>
                  <span className="label">Created:</span>
                  <span className="value">{formatDate(ref.created_at)}</span>
                </div>
              </div>

              {ref.reason && (
                <div className="detail-row">
                  <span className="label">Reason:</span>
                  <p className="reason-text">{ref.reason}</p>
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className="rc-timeline">
              <div className="timeline-header">Status Progress</div>
              <div className="timeline-steps">
                {getStatusTimeline(ref).map((step, idx, arr) => (
                  <div key={step.step} className="timeline-step">
                    <div 
                      className={`step-dot ${step.completed ? 'completed' : ''}`}
                      style={{ 
                        backgroundColor: step.completed ? getStatusColor(step.step) : '#ddd'
                      }}
                    >
                      {step.completed && <FiCheckCircle />}
                    </div>
                    <div className="step-info">
                      <p className="step-name">{getStatusLabel(step.step)}</p>
                      {step.date && (
                        <p className="step-date">{formatDate(step.date)}</p>
                      )}
                    </div>
                    {idx < arr.length - 1 && (
                      <div 
                        className={`step-line ${step.completed ? 'completed' : ''}`}
                        style={{ 
                          backgroundColor: step.completed ? getStatusColor(step.step) : '#ddd'
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="rc-actions">
              <button 
                onClick={() => handleDownloadPDF(ref)}
                className="btn-action download"
              >
                <FiDownload /> Download PDF
              </button>
              <button 
                onClick={() => handleShareReferral(ref)}
                className="btn-action share"
              >
                <FiShare2 /> Share
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ReferralTracking;

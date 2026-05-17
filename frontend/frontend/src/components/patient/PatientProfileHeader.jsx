import React, { useState } from 'react';
import { FiExternalLink, FiRefreshCw, FiCopy, FiAlertCircle } from 'react-icons/fi';

function PatientProfileHeader({ patient, onRefresh }) {
  const [copied, setCopied] = useState(false);

  const copyUPI = () => {
    navigator.clipboard.writeText(patient.upi);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getInitials = () => {
    return patient.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getVerificationStatus = () => {
    // Check if patient email is verified
    return patient.email_verified ? 'Verified' : 'Pending';
  };

  const getRegistrationAge = () => {
    const regDate = new Date(patient.created_at);
    const now = new Date();
    const days = Math.floor((now - regDate) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days} days ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} months ago`;
    const years = Math.floor(months / 12);
    return `${years} years ago`;
  };

  return (
    <div className="patient-profile-header">
      <div className="pph-content">
        {/* Avatar */}
        <div className="pph-avatar">
          <div className="avatar-circle">{getInitials()}</div>
        </div>

        {/* Patient Info */}
        <div className="pph-info">
          <div className="pph-name-row">
            <h1 className="pph-name">{patient.name}</h1>
            <span className={`verification-status ${getVerificationStatus().toLowerCase()}`}>
              {getVerificationStatus() === 'Verified' && '✓'}
              {getVerificationStatus()}
            </span>
          </div>

          {/* UPI */}
          <div className="pph-upi">
            <code>{patient.upi}</code>
            <button onClick={copyUPI} className="btn-copy" title="Copy UPI">
              {copied ? '✓' : <FiCopy />}
            </button>
          </div>

          {/* Key Details */}
          <div className="pph-details-grid">
            <div className="detail-item">
              <span className="detail-label">Age</span>
              <span className="detail-value">{patient.age} years</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Gender</span>
              <span className="detail-value">{patient.gender === 'M' ? 'Male' : 'Female'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Phone</span>
              <span className="detail-value">{patient.phone}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Location</span>
              <span className="detail-value">{patient.village}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Registered</span>
              <span className="detail-value">{getRegistrationAge()}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email</span>
              <span className="detail-value email">{patient.email || 'Not provided'}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pph-actions">
          <button onClick={onRefresh} className="btn-refresh" title="Refresh data">
            <FiRefreshCw /> Refresh
          </button>
        </div>
      </div>

      {/* Security Banner */}
      <div className="pph-security-banner">
        <FiAlertCircle className="banner-icon" />
        <div className="banner-content">
          <p><strong>Data Encryption:</strong> All patient information is encrypted and securely stored in compliance with international privacy standards.</p>
        </div>
      </div>
    </div>
  );
}

export default PatientProfileHeader;

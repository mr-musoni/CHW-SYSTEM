import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { patientService, outcomeService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiArrowLeft, FiCalendar, FiPhone, FiMapPin, FiUser } from 'react-icons/fi';
import '../styles/PatientProfile.css';

function PatientProfile() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [patient, setPatient] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [outcomes, setOutcomes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPatientData();
  }, [patientId]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch patient info
      const patientResponse = await patientService.getPatient(patientId);
      setPatient(patientResponse.data.patient);

      // Fetch referrals for this patient
      const referralsResponse = await patientService.getPatientReferrals(patientId);
      const patientReferrals = referralsResponse.data.referrals || [];
      setReferrals(patientReferrals);

      // Fetch outcomes for each referral
      const outcomesMap = {};
      for (const referral of patientReferrals) {
        try {
          const outcomeResponse = await outcomeService.getOutcome(referral.referral_id);
          if (outcomeResponse.data.outcome) {
            outcomesMap[referral.referral_id] = outcomeResponse.data.outcome;
          }
        } catch (err) {
          console.log('No outcome for referral:', referral.referral_id);
        }
      }
      setOutcomes(outcomesMap);

    } catch (err) {
      console.error('Error fetching patient data:', err);
      setError('Failed to load patient: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getOutcomeColor = (outcome) => {
    const colors = {
      recovered: '#10b981',
      improved: '#f59e0b',
      stable: '#0284c7',
      referred_elsewhere: '#8b5cf6',
      deceased: '#6b7280'
    };
    return colors[outcome] || '#999';
  };

  const getOutcomeIcon = (outcome) => {
    const icons = {
      recovered: '✅',
      improved: '📈',
      stable: '⏸️',
      referred_elsewhere: '🔄',
      deceased: '⚫'
    };
    return icons[outcome] || '❓';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading patient profile...</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="error-page">
        <p>Patient not found</p>
        <button onClick={() => navigate(-1)} className="btn btn-primary">
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="patient-profile-page">
      <button 
        onClick={() => navigate(-1)}
        className="btn-back"
      >
        <FiArrowLeft /> Back
      </button>

      <div className="profile-container">
        {error && <div className="error-message">⚠️ {error}</div>}

        {/* PATIENT HEADER CARD */}
        <div className="patient-header-card">
          <div className="header-avatar">
            <FiUser size={40} />
          </div>

          <div className="header-info">
            <h1>{patient.name}</h1>
            <p className="patient-subtitle">Patient ID: {patient.patient_id}</p>
          </div>

          <div className="header-stats">
            <div className="header-stat">
              <span className="stat-number">{referrals.length}</span>
              <span className="stat-label">Referrals</span>
            </div>
            <div className="header-stat">
              <span className="stat-number">
                {Object.keys(outcomes).length}
              </span>
              <span className="stat-label">Outcomes</span>
            </div>
          </div>
        </div>

        {/* PATIENT DETAILS */}
        <div className="details-section">
          <h2>📋 Patient Information</h2>
          <div className="details-grid">
            <div className="detail-item">
              <label>Age</label>
              <p>{patient.age} years old</p>
            </div>
            <div className="detail-item">
              <label>Gender</label>
              <p>
                {patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : 'Other'}
              </p>
            </div>
            {patient.phone && (
              <div className="detail-item">
                <label>
                  <FiPhone size={16} /> Phone
                </label>
                <p>{patient.phone}</p>
              </div>
            )}
            {patient.village && (
              <div className="detail-item">
                <label>
                  <FiMapPin size={16} /> Village
                </label>
                <p>{patient.village}</p>
              </div>
            )}
            {patient.created_at && (
              <div className="detail-item">
                <label>
                  <FiCalendar size={16} /> Registered
                </label>
                <p>{new Date(patient.created_at).toLocaleDateString()}</p>
              </div>
            )}
          </div>
        </div>

        {/* REFERRAL HISTORY */}
        <div className="history-section">
          <h2>📜 Referral History</h2>

          {referrals.length === 0 ? (
            <div className="empty-state">
              <p>No referrals yet</p>
            </div>
          ) : (
            <div className="referral-timeline">
              {referrals.map((referral, index) => {
                const outcome = outcomes[referral.referral_id];
                return (
                  <div key={referral.referral_id} className="timeline-item">
                    <div className="timeline-marker">
                      <span className="marker-number">{referrals.length - index}</span>
                    </div>

                    <div className="timeline-content">
                      <div className="referral-header">
                        <div>
                          <h3>{referral.referral_number}</h3>
                          <p className="referral-facility">
                            📍 To: {referral.facility_name}
                          </p>
                        </div>
                        <span className={`status-badge status-${referral.status}`}>
                          {referral.status === 'sent' && '📤 Sent'}
                          {referral.status === 'acknowledged' && '✓ Acknowledged'}
                          {referral.status === 'at_facility' && '🏥 At Facility'}
                          {referral.status === 'treated' && '✅ Treated'}
                          {referral.status === 'closed' && '🔒 Closed'}
                        </span>
                      </div>

                      <div className="referral-details">
                        <div className="detail-row">
                          <span className="label">From CHW:</span>
                          <span className="value">{referral.chw_name}</span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Chief Complaint:</span>
                          <span className="value">{referral.chief_complaint}</span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Urgency:</span>
                          <span className={`urgency urgency-${referral.urgency.toLowerCase()}`}>
                            {referral.urgency}
                          </span>
                        </div>
                        <div className="detail-row">
                          <span className="label">Date:</span>
                          <span className="value">
                            {new Date(referral.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {referral.clinical_notes && (
                        <div className="clinical-notes">
                          <strong>Clinical Notes:</strong>
                          <p>{referral.clinical_notes}</p>
                        </div>
                      )}

                      {outcome && (
                        <div className="outcome-box">
                          <div className="outcome-header">
                            <h4>
                              {getOutcomeIcon(outcome.outcome)} Treatment Outcome
                            </h4>
                            <span className="outcome-status">
                              {outcome.outcome.replace(/_/g, ' ').toUpperCase()}
                            </span>
                          </div>

                          <div className="outcome-details">
                            <div className="outcome-item">
                              <label>Diagnosis:</label>
                              <p>{outcome.diagnosis}</p>
                            </div>
                            <div className="outcome-item">
                              <label>Treatment:</label>
                              <p>{outcome.treatment}</p>
                            </div>
                            {outcome.medications && (
                              <div className="outcome-item">
                                <label>Medications:</label>
                                <p>{outcome.medications}</p>
                              </div>
                            )}
                            {outcome.follow_up && (
                              <div className="outcome-item">
                                <label>Follow-up Date:</label>
                                <p>{new Date(outcome.follow_up).toLocaleDateString()}</p>
                              </div>
                            )}
                            {outcome.notes && (
                              <div className="outcome-item">
                                <label>Notes:</label>
                                <p>{outcome.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="timeline-date">
                        Recorded: {new Date(referral.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SUMMARY STATS */}
        <div className="summary-stats">
          <h2>📊 Summary Statistics</h2>
          <div className="stats-grid">
            <div className="summary-stat">
              <p className="stat-value">{referrals.length}</p>
              <p className="stat-label">Total Referrals</p>
            </div>
            <div className="summary-stat">
              <p className="stat-value">
                {Object.keys(outcomes).length}
              </p>
              <p className="stat-label">With Outcomes</p>
            </div>
            <div className="summary-stat">
              <p className="stat-value">
                {referrals.filter(r => r.status === 'treated').length}
              </p>
              <p className="stat-label">Treated</p>
            </div>
            <div className="summary-stat">
              <p className="stat-value">
                {referrals.length > 0 
                  ? Math.round((referrals.filter(r => r.status === 'treated').length / referrals.length) * 100)
                  : 0}%
              </p>
              <p className="stat-label">Treatment Rate</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PatientProfile;
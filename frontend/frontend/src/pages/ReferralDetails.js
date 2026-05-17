import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { referralService, outcomeService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiArrowLeft, FiCheckCircle, FiClock } from 'react-icons/fi';
import '../styles/ReferralDetails.css';

function ReferralDetails() {
  const { referralId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [referral, setReferral] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, [referralId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch referral
      const refResponse = await referralService.getReferral(referralId);
      setReferral(refResponse.data.referral);

      // Fetch outcome if exists
      try {
        const outcomeResponse = await outcomeService.getOutcome(referralId);
        setOutcome(outcomeResponse.data.outcome);
      } catch (err) {
        // Outcome might not exist yet
        console.log('No outcome recorded yet');
      }

    } catch (err) {
      setError('Failed to load referral: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading referral...</p>
      </div>
    );
  }

  if (!referral) {
    return (
      <div className="error-page">
        <p>Referral not found</p>
        <button onClick={() => navigate('/chw/dashboard')} className="btn btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="referral-details-page">
      <button 
        onClick={() => navigate('/chw/dashboard')}
        className="btn btn-back"
      >
        <FiArrowLeft /> Back to Dashboard
      </button>

      <div className="details-container">
        {error && <div className="error-message">⚠️ {error}</div>}

        {/* REFERRAL STATUS */}
        <div className={`status-banner status-${referral.status}`}>
          <span className="status-icon">
            {referral.status === 'treated' ? '✅' : '⏳'}
          </span>
          <div className="status-info">
            <p className="status-label">Current Status</p>
            <p className="status-value">{referral.status.toUpperCase()}</p>
          </div>
        </div>

        {/* REFERRAL HEADER */}
        <div className="details-header">
          <div>
            <h1>
              <button 
                onClick={() => navigate(`/patient/${referral.patient_id}`)}
                className="patient-link"
              >
                {referral.patient_name}
              </button>
            </h1>
            <p className="ref-number">Referral: {referral.referral_number}</p>
          </div>
          <span className={`urgency-badge urgency-${referral.urgency.toLowerCase()}`}>
            {referral.urgency}
          </span>
        </div>

        {/* PATIENT INFORMATION */}
        <section className="info-section">
          <h2>📋 Patient Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Age:</label>
              <p>{referral.patient_age} years</p>
            </div>
            <div className="info-item">
              <label>Gender:</label>
              <p>{referral.patient_gender === 'M' ? 'Male' : referral.patient_gender === 'F' ? 'Female' : 'Other'}</p>
            </div>
            <div className="info-item">
              <label>Phone:</label>
              <p>{referral.patient_phone || 'Not provided'}</p>
            </div>
            <div className="info-item">
              <label>Village:</label>
              <p>{referral.patient_village || 'Not provided'}</p>
            </div>
          </div>
        </section>

        {/* FACILITY INFORMATION */}
        <section className="info-section">
          <h2>🏥 Receiving Facility</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Facility Name:</label>
              <p>{referral.facility_name}</p>
            </div>
            <div className="info-item">
              <label>District:</label>
              <p>{referral.facility_district || 'N/A'}</p>
            </div>
            <div className="info-item">
              <label>Phone:</label>
              <p>{referral.facility_phone || 'N/A'}</p>
            </div>
            <div className="info-item">
              <label>Received Date:</label>
              <p>{new Date(referral.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </section>

        {/* CLINICAL INFORMATION */}
        <section className="info-section">
          <h2>🔬 Clinical Information</h2>
          <div className="clinical-box">
            <div className="clinical-item">
              <label>Chief Complaint:</label>
              <p>{referral.chief_complaint}</p>
            </div>
            <div className="clinical-item">
              <label>Clinical Notes:</label>
              <p>{referral.clinical_notes || 'No notes provided'}</p>
            </div>
          </div>
        </section>

        {/* OUTCOME SECTION */}
        {outcome ? (
          <section className="info-section outcome-section">
            <h2>✅ Treatment Outcome</h2>
            <div className="outcome-card">
              <div className="outcome-status">
                <span className={`outcome-badge outcome-${outcome.outcome}`}>
                  {outcome.outcome === 'recovered' && '✅ Recovered'}
                  {outcome.outcome === 'improved' && '📈 Improved'}
                  {outcome.outcome === 'stable' && '⏸️ Stable'}
                  {outcome.outcome === 'referred_elsewhere' && '🔄 Referred Elsewhere'}
                  {outcome.outcome === 'deceased' && '⚫ Deceased'}
                </span>
                <p className="outcome-date">Recorded: {new Date(outcome.created_at).toLocaleDateString()}</p>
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
                <div className="outcome-item">
                  <label>Medications:</label>
                  <p>{outcome.medications || 'None specified'}</p>
                </div>
                {outcome.follow_up && (
                  <div className="outcome-item">
                    <label>Follow-up Date:</label>
                    <p>{new Date(outcome.follow_up).toLocaleDateString()}</p>
                  </div>
                )}
                {outcome.notes && (
                  <div className="outcome-item">
                    <label>Additional Notes:</label>
                    <p>{outcome.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="info-section">
            <div className="no-outcome">
              <FiClock size={40} />
              <h3>Outcome Not Yet Recorded</h3>
              <p>The health center has not yet recorded the treatment outcome for this referral.</p>
            </div>
          </section>
        )}

        {/* TIMELINE */}
        <section className="info-section">
          <h2>📅 Referral Timeline</h2>
          <div className="timeline">
            <div className="timeline-item completed">
              <span className="timeline-marker">✓</span>
              <div className="timeline-content">
                <p className="timeline-time">{new Date(referral.created_at).toLocaleString()}</p>
                <p className="timeline-event">Referral Created</p>
              </div>
            </div>

            {referral.status !== 'sent' && referral.status !== 'created' && (
              <div className="timeline-item completed">
                <span className="timeline-marker">✓</span>
                <div className="timeline-content">
                  <p className="timeline-time">{new Date(referral.updated_at).toLocaleString()}</p>
                  <p className="timeline-event">Referral Acknowledged</p>
                </div>
              </div>
            )}

            {referral.status !== 'sent' && referral.status !== 'created' && referral.status !== 'acknowledged' && (
              <div className="timeline-item completed">
                <span className="timeline-marker">✓</span>
                <div className="timeline-content">
                  <p className="timeline-time">{new Date(referral.updated_at).toLocaleString()}</p>
                  <p className="timeline-event">Patient Arrived at Facility</p>
                </div>
              </div>
            )}

            {outcome && (
              <div className="timeline-item completed">
                <span className="timeline-marker">✓</span>
                <div className="timeline-content">
                  <p className="timeline-time">{new Date(outcome.created_at).toLocaleString()}</p>
                  <p className="timeline-event">Outcome Recorded - {outcome.outcome}</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ReferralDetails;
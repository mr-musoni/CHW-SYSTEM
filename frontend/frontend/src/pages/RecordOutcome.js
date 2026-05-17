import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { referralService, outcomeService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiArrowLeft, FiCheckCircle, FiClock } from 'react-icons/fi';
import '../styles/RecordOutcome.css';

function RecordOutcome() {
  const { referralId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [referral, setReferral] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    diagnosis: '',
    treatment: '',
    medications: '',
    outcome: 'recovered',
    followUp: '',
    notes: ''
  });

  useEffect(() => {
    fetchReferral();
  }, [referralId]);

  const fetchReferral = async () => {
    try {
      setLoading(true);
      const response = await referralService.getReferral(referralId);
      setReferral(response.data.referral);
    } catch (err) {
      setError('Failed to load referral: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSetReminders = () => {
    navigate(`/health-center/set-reminders/${referral.patient_id}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      // Validate required fields
      if (!formData.diagnosis.trim()) {
        setError('Diagnosis is required');
        setSubmitting(false);
        return;
      }
      if (!formData.treatment.trim()) {
        setError('Treatment is required');
        setSubmitting(false);
        return;
      }
      if (!formData.outcome) {
        setError('Outcome is required');
        setSubmitting(false);
        return;
      }

      console.log('📝 Recording outcome for referral:', referralId);

      // Record outcome
      const outcomeResponse = await outcomeService.recordOutcome(
        referralId,
        formData.diagnosis,
        formData.treatment,
        formData.medications,
        formData.outcome,
        formData.followUp,
        formData.notes
      );

      console.log('✅ Outcome recorded:', outcomeResponse.data);

      // Update referral status to "treated"
      await referralService.updateReferralStatus(referralId, 'treated');
      console.log('✅ Referral status updated to treated');

      setSuccess(`✅ Outcome recorded successfully!\n\nPatient: ${referral.patient_name}\nDiagnosis: ${formData.diagnosis}\nOutcome: ${formData.outcome}`);

      setTimeout(() => {
        navigate('/health-center/dashboard');
      }, 2000);

    } catch (err) {
      console.error('Error recording outcome:', err);
      setError(err.response?.data?.message || 'Failed to record outcome');
    } finally {
      setSubmitting(false);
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
        <button onClick={() => navigate('/health-center/dashboard')} className="btn btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="record-outcome-page">
      <button 
        onClick={() => navigate('/health-center/dashboard')}
        className="btn btn-back"
      >
        <FiArrowLeft /> Back to Dashboard
      </button>

      <div className="outcome-container">
        <h1>📋 Record Patient Outcome</h1>
        <p className="subtitle">Complete the treatment information for this referral</p>

        {error && <div className="error-message">⚠️ {error}</div>}
        {success && <div className="success-message">✓ {success}</div>}

        {/* PATIENT INFO CARD */}
        <div className="patient-card">
          <div className="patient-header">
            <h2>{referral.patient_name}</h2>
            <span className={`urgency-badge urgency-${referral.urgency.toLowerCase()}`}>
              {referral.urgency}
            </span>
          </div>

          <div className="patient-details">
            <div className="detail-item">
              <span className="label">Age:</span>
              <span className="value">{referral.patient_age} years</span>
            </div>
            <div className="detail-item">
              <span className="label">Gender:</span>
              <span className="value">
                {referral.patient_gender === 'M' ? 'Male' : referral.patient_gender === 'F' ? 'Female' : 'Other'}
              </span>
            </div>
            <div className="detail-item">
              <span className="label">Chief Complaint:</span>
              <span className="value">{referral.chief_complaint}</span>
            </div>
            <div className="detail-item">
              <span className="label">From CHW:</span>
              <span className="value">{referral.chw_name}</span>
            </div>
          </div>
        </div>

        {/* OUTCOME FORM */}
        <form onSubmit={handleSubmit} className="outcome-form">
          <div className="form-section">
            <h3>Treatment Information</h3>

            {/* DIAGNOSIS */}
            <div className="form-group">
              <label>Final Diagnosis: *</label>
              <textarea
                name="diagnosis"
                value={formData.diagnosis}
                onChange={handleInputChange}
                placeholder="e.g., Malaria (confirmed by blood test), Type 2 Diabetes"
                rows="3"
                required
              />
              <small>What condition was confirmed/identified?</small>
            </div>

            {/* TREATMENT */}
            <div className="form-group">
              <label>Treatment Given: *</label>
              <textarea
                name="treatment"
                value={formData.treatment}
                onChange={handleInputChange}
                placeholder="e.g., Anti-malaria therapy, Insulin therapy started"
                rows="3"
                required
              />
              <small>What treatment was provided?</small>
            </div>

            {/* MEDICATIONS */}
            <div className="form-group">
              <label>Medications Prescribed:</label>
              <textarea
                name="medications"
                value={formData.medications}
                onChange={handleInputChange}
                placeholder="e.g., Artemether (3 days), Metformin 500mg twice daily"
                rows="3"
              />
              <small>List all medications given</small>
            </div>

            {/* OUTCOME */}
            <div className="form-group">
              <label>Patient Outcome: *</label>
              <div className="outcome-options">
                {[
                  { value: 'recovered', label: '✅ Recovered', icon: '🟢' },
                  { value: 'improved', label: '📈 Improved', icon: '🟡' },
                  { value: 'stable', label: '⏸️ Stable', icon: '🔵' },
                  { value: 'referred_elsewhere', label: '🔄 Referred Elsewhere', icon: '🟠' },
                  { value: 'deceased', label: '⚫ Deceased', icon: '⚫' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, outcome: opt.value }))}
                    className={`outcome-btn ${formData.outcome === opt.value ? 'active' : ''}`}
                  >
                    <span className="outcome-icon">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* FOLLOW-UP */}
            <div className="form-group">
              <label>Follow-up Date:</label>
              <input
                type="date"
                name="followUp"
                value={formData.followUp}
                onChange={handleInputChange}
              />
              <small>When should patient return? (You can schedule an appointment after)</small>
            </div>

            {/* NOTES */}
            <div className="form-group">
              <label>Additional Notes:</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Any other important information..."
                rows="3"
              />
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="form-actions">
            <button 
              type="button"
              onClick={() => navigate('/health-center/dashboard')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={submitting}
              className="btn btn-success btn-large"
            >
              {submitting ? '⏳ Recording...' : '✓ Record Outcome'}
            </button>
          </div>

          {/* SET REMINDERS BUTTON */}
          <div className="form-actions" style={{ marginTop: '20px' }}>
            <button 
              type="button"
              onClick={handleSetReminders}
              className="btn btn-primary"
            >
              <FiClock /> ⏰ Set Reminders for Patient
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RecordOutcome;
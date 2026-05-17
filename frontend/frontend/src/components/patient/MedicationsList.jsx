import React, { useState } from 'react';
import { FiBell, FiDownload, FiAlertCircle, FiX, FiCheck } from 'react-icons/fi';

function MedicationsList({ medications, patientId }) {
  const [remindersEnabled, setRemindersEnabled] = useState({});
  const [notification, setNotification] = useState('');

  const toggleReminder = async (medicationId) => {
    const newState = !remindersEnabled[medicationId];
    setRemindersEnabled(prev => ({ ...prev, [medicationId]: newState }));
    
    try {
      const endpoint = newState ? 'create' : 'delete';
      await fetch(`http://localhost:5000/api/reminders/medication/${endpoint}`, {
        method: newState ? 'POST' : 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          patient_id: patientId,
          medication_id: medicationId,
          reminder_type: 'medication'
        })
      });

      setNotification(
        `✓ Medication reminder ${newState ? 'enabled' : 'disabled'}`
      );
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error('Error toggling reminder:', err);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const isActiveMedication = (med) => {
    return new Date(med.end_date) > new Date();
  };

  const getMedicationStatus = (med) => {
    const endDate = new Date(med.end_date);
    const now = new Date();
    
    if (now > endDate) return 'completed';
    
    const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 3) return 'ending-soon';
    return 'active';
  };

  const downloadPrescription = (medication) => {
    // Call backend to generate PDF
    console.log('Downloading prescription for:', medication.name);
  };

  const activeMedications = medications.filter(m => isActiveMedication(m));
  const pastMedications = medications.filter(m => !isActiveMedication(m));

  if (medications.length === 0) {
    return (
      <div className="medications-list empty">
        <FiAlertCircle className="empty-icon" />
        <p>No medications yet</p>
        <span>Patient hasn't been prescribed any medications</span>
      </div>
    );
  }

  return (
    <div className="medications-list">
      {notification && <div className="notification">{notification}</div>}

      {/* ACTIVE MEDICATIONS */}
      {activeMedications.length > 0 && (
        <div className="medications-section active">
          <h2 className="section-title">
            <FiCheck className="icon-check" /> Active Medications
          </h2>

          <div className="medications-grid">
            {activeMedications.map(med => (
              <div key={med.id} className={`medication-card status-${getMedicationStatus(med)}`}>
                {/* Header */}
                <div className="med-header">
                  <div className="med-title">
                    <h3>{med.name}</h3>
                    <span className={`status-badge ${getMedicationStatus(med)}`}>
                      {getMedicationStatus(med) === 'ending-soon' && '⚠️ Ending soon'}
                      {getMedicationStatus(med) === 'active' && '✓ Active'}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="med-details">
                  <div className="detail-item">
                    <span className="label">Dosage:</span>
                    <span className="value">{med.dosage || 'As prescribed'}</span>
                  </div>

                  <div className="detail-item">
                    <span className="label">Frequency:</span>
                    <span className="value">{med.frequency || 'Not specified'}</span>
                  </div>

                  <div className="detail-item">
                    <span className="label">Prescribed by:</span>
                    <span className="value">{med.prescribed_by || 'Health Worker'}</span>
                  </div>

                  <div className="detail-item">
                    <span className="label">Started:</span>
                    <span className="value">{formatDate(med.start_date)}</span>
                  </div>

                  <div className="detail-item">
                    <span className="label">Ends:</span>
                    <span className="value">{formatDate(med.end_date)}</span>
                  </div>

                  {med.side_effects && (
                    <div className="detail-item warning">
                      <span className="label">⚠️ Side Effects:</span>
                      <p className="value side-effects">{med.side_effects}</p>
                    </div>
                  )}

                  {med.instructions && (
                    <div className="detail-item">
                      <span className="label">Take with:</span>
                      <span className="value">{med.instructions}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="med-actions">
                  <button
                    onClick={() => toggleReminder(med.id)}
                    className={`btn-reminder ${remindersEnabled[med.id] ? 'enabled' : ''}`}
                  >
                    <FiBell />
                    {remindersEnabled[med.id] ? 'Reminder On' : 'Set Reminder'}
                  </button>
                  <button
                    onClick={() => downloadPrescription(med)}
                    className="btn-download"
                  >
                    <FiDownload /> Prescription
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAST MEDICATIONS */}
      {pastMedications.length > 0 && (
        <div className="medications-section past">
          <h2 className="section-title">
            <FiX className="icon-x" /> Completed Medications
          </h2>

          <div className="medications-grid past-medications">
            {pastMedications.map(med => (
              <div key={med.id} className="medication-card completed">
                <div className="med-header">
                  <h3>{med.name}</h3>
                  <span className="status-badge completed">Completed</span>
                </div>

                <div className="med-details compact">
                  <div className="detail-item">
                    <span className="label">Dosage:</span>
                    <span className="value">{med.dosage || 'As prescribed'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Period:</span>
                    <span className="value">
                      {formatDate(med.start_date)} - {formatDate(med.end_date)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEDICATION NOTES */}
      <div className="medications-notes">
        <FiAlertCircle className="icon" />
        <div>
          <h4>Important: Medication Safety</h4>
          <p>• Always take medications exactly as prescribed</p>
          <p>• Don't skip doses or stop medication without consulting your health worker</p>
          <p>• Keep a record of any side effects you experience</p>
          <p>• Store medications in a cool, dry place away from children</p>
        </div>
      </div>
    </div>
  );
}

export default MedicationsList;

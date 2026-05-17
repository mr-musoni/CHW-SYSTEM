import React, { useState } from 'react';
import { FiBell, FiCheckCircle, FiAlertCircle, FiCalendar, FiDownload, FiX } from 'react-icons/fi';

function VaccinesSchedule({ vaccines, patientId }) {
  const [notification, setNotification] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState({});

  const formatDate = (dateString) => {
    if (!dateString) return 'Not scheduled';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getVaccineStatus = (vaccine) => {
    if (vaccine.status === 'completed') return 'completed';
    
    const dueDate = new Date(vaccine.due_date);
    const now = new Date();
    
    if (dueDate < now) return 'overdue';
    
    const daysUntilDue = (dueDate - now) / (1000 * 60 * 60 * 24);
    if (daysUntilDue <= 14) return 'due-soon';
    
    return 'upcoming';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'completed': '✓ Completed',
      'overdue': '⚠️ Overdue',
      'due-soon': '📢 Due Soon',
      'upcoming': '📅 Upcoming'
    };
    return labels[status] || status;
  };

  const getDaysUntilDue = (dateString) => {
    const dueDate = new Date(dateString);
    const now = new Date();
    const days = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
    
    if (days < 0) return `${Math.abs(days)} days overdue`;
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `Due in ${days} days`;
  };

  const toggleReminder = async (vaccineId) => {
    const newState = !reminderEnabled[vaccineId];
    setReminderEnabled(prev => ({ ...prev, [vaccineId]: newState }));

    try {
      const endpoint = newState ? 'create' : 'delete';
      await fetch(`http://localhost:5000/api/reminders/vaccination/${endpoint}`, {
        method: newState ? 'POST' : 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          patient_id: patientId,
          vaccine_id: vaccineId,
          reminder_days_before: 14 // Remind 2 weeks before
        })
      });

      setNotification(
        `✓ Vaccine reminder ${newState ? 'enabled' : 'disabled'} (2 weeks before)`
      );
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error('Error toggling reminder:', err);
    }
  };

  const scheduleVaccine = async (vaccine) => {
    // Would open a modal to schedule
    console.log('Schedule vaccine:', vaccine.id);
  };

  const downloadCertificate = (vaccine) => {
    // Call backend to generate certificate PDF
    console.log('Download vaccination certificate:', vaccine.id);
  };

  const completedVaccines = vaccines.filter(v => getVaccineStatus(v) === 'completed');
  const pendingVaccines = vaccines.filter(v => getVaccineStatus(v) !== 'completed');
  const overdueVaccines = vaccines.filter(v => getVaccineStatus(v) === 'overdue');

  if (vaccines.length === 0) {
    return (
      <div className="vaccines-schedule empty">
        <FiAlertCircle className="empty-icon" />
        <p>No vaccination schedule yet</p>
        <span>Contact your health worker to create a personalized vaccination schedule</span>
      </div>
    );
  }

  return (
    <div className="vaccines-schedule">
      {notification && <div className="notification">{notification}</div>}

      {/* ALERT FOR OVERDUE */}
      {overdueVaccines.length > 0 && (
        <div className="alert alert-overdue">
          <FiAlertCircle className="icon" />
          <div>
            <h3>⚠️ {overdueVaccines.length} Overdue Vaccine{overdueVaccines.length > 1 ? 's' : ''}</h3>
            <p>Please schedule your vaccination as soon as possible</p>
          </div>
        </div>
      )}

      {/* PENDING VACCINES */}
      {pendingVaccines.length > 0 && (
        <div className="vaccines-section pending">
          <h2 className="section-title">
            💉 Vaccination Schedule ({pendingVaccines.length} pending)
          </h2>

          <div className="vaccines-grid">
            {pendingVaccines.map(vaccine => {
              const status = getVaccineStatus(vaccine);
              return (
                <div key={vaccine.id} className={`vaccine-card status-${status}`}>
                  {/* Header */}
                  <div className="vc-header">
                    <h3>{vaccine.vaccine_name}</h3>
                    <span className={`status-badge ${status}`}>
                      {getStatusLabel(status)}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="vc-details">
                    {vaccine.vaccine_code && (
                      <div className="detail-item">
                        <span className="label">Code:</span>
                        <code className="value">{vaccine.vaccine_code}</code>
                      </div>
                    )}

                    <div className="detail-item">
                      <span className="label">Dose:</span>
                      <span className="value">{vaccine.dose_number || 1} of {vaccine.total_doses || 1}</span>
                    </div>

                    <div className="detail-item highlight">
                      <FiCalendar className="icon" />
                      <div>
                        <span className="label">Due Date:</span>
                        <span className="value date">{formatDate(vaccine.due_date)}</span>
                        <span className="countdown">{getDaysUntilDue(vaccine.due_date)}</span>
                      </div>
                    </div>

                    {vaccine.vaccine_type && (
                      <div className="detail-item">
                        <span className="label">Type:</span>
                        <span className="value">{vaccine.vaccine_type}</span>
                      </div>
                    )}

                    {vaccine.notes && (
                      <div className="detail-item">
                        <span className="label">Notes:</span>
                        <p className="value notes">{vaccine.notes}</p>
                      </div>
                    )}

                    {vaccine.precautions && (
                      <div className="detail-item warning">
                        <FiAlertCircle className="icon" />
                        <div>
                          <span className="label">⚠️ Precautions:</span>
                          <p className="value">{vaccine.precautions}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="vc-actions">
                    <button
                      onClick={() => toggleReminder(vaccine.id)}
                      className={`btn-reminder ${reminderEnabled[vaccine.id] ? 'enabled' : ''}`}
                    >
                      <FiBell />
                      {reminderEnabled[vaccine.id] ? '✓ Reminder Set' : 'Set Reminder'}
                    </button>
                    {status === 'overdue' || status === 'due-soon' || status === 'upcoming' ? (
                      <button
                        onClick={() => scheduleVaccine(vaccine)}
                        className="btn-schedule"
                      >
                        Schedule Now
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPLETED VACCINES */}
      {completedVaccines.length > 0 && (
        <div className="vaccines-section completed">
          <h2 className="section-title">
            <FiCheckCircle className="icon" /> Completed Vaccinations ({completedVaccines.length})
          </h2>

          <div className="vaccines-grid completed-list">
            {completedVaccines.map(vaccine => (
              <div key={vaccine.id} className="vaccine-card completed">
                <div className="vc-header">
                  <h3>{vaccine.vaccine_name}</h3>
                  <FiCheckCircle className="icon-check" />
                </div>

                <div className="vc-details compact">
                  <div className="detail-item">
                    <span className="label">Dose:</span>
                    <span className="value">{vaccine.dose_number || 1} of {vaccine.total_doses || 1}</span>
                  </div>

                  <div className="detail-item">
                    <span className="label">Date:</span>
                    <span className="value">{formatDate(vaccine.completed_date || vaccine.due_date)}</span>
                  </div>

                  {vaccine.batch_number && (
                    <div className="detail-item">
                      <span className="label">Batch:</span>
                      <code className="value">{vaccine.batch_number}</code>
                    </div>
                  )}
                </div>

                <div className="vc-actions">
                  <button
                    onClick={() => downloadCertificate(vaccine)}
                    className="btn-certificate"
                  >
                    <FiDownload /> Certificate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VACCINATION GUIDELINES */}
      <div className="vaccination-guidelines">
        <div className="guideline-card">
          <h3>📚 Vaccination Guidelines</h3>
          <ul>
            <li><strong>Before vaccination:</strong> Inform your health worker about any allergies</li>
            <li><strong>After vaccination:</strong> You may experience mild side effects (soreness, fever)</li>
            <li><strong>If symptoms persist:</strong> Contact your health worker immediately</li>
            <li><strong>Keep records:</strong> Save your vaccination certificate</li>
            <li><strong>Boosters:</strong> Follow recommended booster schedule</li>
          </ul>
        </div>

        <div className="guideline-card">
          <h3>🔔 Auto-Reminders</h3>
          <p>Enable reminders to get notified 2 weeks before each vaccination is due.</p>
          <p>All reminders will be sent via SMS and email to help you stay up-to-date.</p>
        </div>
      </div>
    </div>
  );
}

export default VaccinesSchedule;

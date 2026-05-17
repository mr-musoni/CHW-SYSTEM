import React, { useState } from 'react';
import { FiMapPin, FiBell, FiPhone, FiCalendar, FiClock, FiAlertCircle, FiEdit2, FiX } from 'react-icons/fi';

function AppointmentCalendar({ appointments, patientId }) {
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [reminderSettings, setReminderSettings] = useState({});

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAppointmentStatus = (appointment) => {
    const apptDate = new Date(appointment.appointment_date);
    const now = new Date();

    if (appointment.status === 'cancelled') return 'cancelled';
    if (appointment.status === 'completed') return 'completed';
    if (apptDate < now && !appointment.status) return 'missed';
    if (apptDate > now) return 'upcoming';
    return appointment.status || 'unknown';
  };

  const getStatusColor = (status) => {
    const colors = {
      upcoming: '#1E90FF',
      completed: '#32CD32',
      missed: '#FF6347',
      cancelled: '#999',
      unknown: '#FFD700'
    };
    return colors[status] || '#999';
  };

  const getDaysUntilAppointment = (dateString) => {
    const apptDate = new Date(dateString);
    const now = new Date();
    const days = Math.ceil((apptDate - now) / (1000 * 60 * 60 * 24));
    
    if (days < 0) return `${Math.abs(days)} days ago`;
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `in ${days} days`;
  };

  const handleReschedule = (appointment) => {
    // Would open a modal to reschedule
    console.log('Reschedule appointment:', appointment.id);
  };

  const handleCancel = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/appointments/${appointmentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: 'cancelled' })
      });

      if (response.ok) {
        setSelectedAppointment(null);
        // Trigger refresh
        window.location.reload();
      }
    } catch (err) {
      console.error('Error cancelling appointment:', err);
    }
  };

  const setReminder = async (appointmentId, minutesBefore) => {
    try {
      await fetch('http://localhost:5000/api/reminders/appointment/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          patient_id: patientId,
          appointment_id: appointmentId,
          reminder_time: minutesBefore
        })
      });

      setReminderSettings(prev => ({
        ...prev,
        [`${appointmentId}-${minutesBefore}`]: true
      }));
    } catch (err) {
      console.error('Error setting reminder:', err);
    }
  };

  const upcomingAppointments = appointments.filter(
    a => getAppointmentStatus(a) === 'upcoming'
  );
  const pastAppointments = appointments.filter(
    a => ['completed', 'missed', 'cancelled'].includes(getAppointmentStatus(a))
  );

  if (appointments.length === 0) {
    return (
      <div className="appointment-calendar empty">
        <FiCalendar className="empty-icon" />
        <p>No appointments scheduled</p>
        <span>Contact your health worker to schedule an appointment</span>
      </div>
    );
  }

  return (
    <div className="appointment-calendar">
      {/* UPCOMING APPOINTMENTS */}
      {upcomingAppointments.length > 0 && (
        <div className="appointments-section upcoming">
          <h2 className="section-title">📅 Upcoming Appointments</h2>

          <div className="appointments-list">
            {upcomingAppointments.map(appt => (
              <div 
                key={appt.id} 
                className="appointment-card upcoming"
                onClick={() => setSelectedAppointment(appt)}
              >
                {/* Date & Time */}
                <div className="appt-datetime">
                  <div className="date">
                    <FiCalendar className="icon" />
                    <div>
                      <p className="day">{new Date(appt.appointment_date).getDate()}</p>
                      <p className="month">{new Date(appt.appointment_date).toLocaleString('en-US', { month: 'short' })}</p>
                    </div>
                  </div>

                  <div className="time">
                    <FiClock className="icon" />
                    <span>{formatTime(appt.appointment_date)}</span>
                  </div>

                  <div className="countdown">
                    {getDaysUntilAppointment(appt.appointment_date)}
                  </div>
                </div>

                {/* Details */}
                <div className="appt-details">
                  <h3>{appt.appointment_type || 'Check-up'}</h3>
                  
                  {appt.facility_name && (
                    <div className="detail">
                      <FiMapPin className="icon" />
                      <span>{appt.facility_name}</span>
                    </div>
                  )}

                  {appt.health_worker_name && (
                    <div className="detail">
                      <FiPhone className="icon" />
                      <span>With {appt.health_worker_name}</span>
                    </div>
                  )}

                  {appt.notes && (
                    <div className="notes">{appt.notes}</div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="appt-quick-actions">
                  <button 
                    className="btn-small reminder"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReminder(appt.id, 1440); // 24 hours
                    }}
                  >
                    <FiBell /> 24h
                  </button>
                  <button 
                    className="btn-small reminder"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReminder(appt.id, 360); // 6 hours
                    }}
                  >
                    <FiBell /> 6h
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAST APPOINTMENTS */}
      {pastAppointments.length > 0 && (
        <div className="appointments-section past">
          <h2 className="section-title">📋 Appointment History</h2>

          <div className="appointments-grid past">
            {pastAppointments.map(appt => {
              const status = getAppointmentStatus(appt);
              return (
                <div 
                  key={appt.id} 
                  className={`appointment-card ${status}`}
                >
                  <div className="appt-header">
                    <h4>{appt.appointment_type || 'Check-up'}</h4>
                    <span className="status-badge" style={{ backgroundColor: getStatusColor(status) }}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                  </div>

                  <div className="appt-info">
                    <p><strong>{formatDate(appt.appointment_date)}</strong></p>
                    <p>{formatTime(appt.appointment_date)}</p>
                    {appt.facility_name && <p>{appt.facility_name}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DETAILED VIEW MODAL */}
      {selectedAppointment && (
        <div className="appointment-detail-modal">
          <div className="modal-overlay" onClick={() => setSelectedAppointment(null)} />
          
          <div className="modal-content appointment">
            <button 
              className="btn-close"
              onClick={() => setSelectedAppointment(null)}
            >
              <FiX />
            </button>

            <div className="modal-header">
              <h2>{selectedAppointment.appointment_type || 'Appointment'}</h2>
              <span 
                className="status-badge"
                style={{ backgroundColor: getStatusColor(getAppointmentStatus(selectedAppointment)) }}
              >
                {getAppointmentStatus(selectedAppointment).toUpperCase()}
              </span>
            </div>

            <div className="modal-body">
              {/* DateTime */}
              <div className="detail-section">
                <h3>Date & Time</h3>
                <p className="value">
                  <FiCalendar className="icon" />
                  {formatDate(selectedAppointment.appointment_date)} at {formatTime(selectedAppointment.appointment_date)}
                </p>
                <p className="hint">{getDaysUntilAppointment(selectedAppointment.appointment_date)}</p>
              </div>

              {/* Location */}
              {selectedAppointment.facility_name && (
                <div className="detail-section">
                  <h3>Location</h3>
                  <p className="value">
                    <FiMapPin className="icon" />
                    {selectedAppointment.facility_name}
                  </p>
                  {selectedAppointment.google_maps_url && (
                    <a href={selectedAppointment.google_maps_url} target="_blank" rel="noreferrer" className="link-maps">
                      View on Google Maps ↗
                    </a>
                  )}
                </div>
              )}

              {/* Health Worker */}
              {selectedAppointment.health_worker_name && (
                <div className="detail-section">
                  <h3>Health Worker</h3>
                  <p className="value">{selectedAppointment.health_worker_name}</p>
                  {selectedAppointment.health_worker_phone && (
                    <a href={`tel:${selectedAppointment.health_worker_phone}`} className="link-phone">
                      <FiPhone /> Call: {selectedAppointment.health_worker_phone}
                    </a>
                  )}
                </div>
              )}

              {/* Notes */}
              {selectedAppointment.notes && (
                <div className="detail-section">
                  <h3>Notes</h3>
                  <p className="value">{selectedAppointment.notes}</p>
                </div>
              )}

              {/* Auto-Reminders Info */}
              <div className="detail-section reminders-info">
                <h3>📢 Get Reminders Before Appointment</h3>
                <div className="reminder-buttons">
                  <button onClick={() => setReminder(selectedAppointment.id, 1440)} className="btn-reminder">
                    <FiBell /> 24 hours before
                  </button>
                  <button onClick={() => setReminder(selectedAppointment.id, 360)} className="btn-reminder">
                    <FiBell /> 6 hours before
                  </button>
                  <button onClick={() => setReminder(selectedAppointment.id, 60)} className="btn-reminder">
                    <FiBell /> 1 hour before
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="modal-footer">
              {getAppointmentStatus(selectedAppointment) === 'upcoming' && (
                <>
                  <button 
                    onClick={() => handleReschedule(selectedAppointment)}
                    className="btn-action reschedule"
                  >
                    <FiEdit2 /> Reschedule
                  </button>
                  <button 
                    onClick={() => handleCancel(selectedAppointment.id)}
                    className="btn-action cancel"
                  >
                    <FiX /> Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* APPOINTMENT INFO */}
      <div className="appointment-info-box">
        <FiAlertCircle className="icon" />
        <div>
          <h4>Appointment Tips</h4>
          <p>• Arrive 10-15 minutes early</p>
          <p>• Bring any medical records or previous referral documents</p>
          <p>• Write down any questions or concerns you have</p>
          <p>• Ask about follow-up care and medication</p>
        </div>
      </div>
    </div>
  );
}

export default AppointmentCalendar;

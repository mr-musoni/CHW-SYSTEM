// 📅 APPOINTMENT REMINDERS - FRONTEND
// File: src/pages/AppointmentReminders.js

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuthStore } from '../store/authStore';
import { 
  FiCalendar, FiClock, FiBell, FiPhone, FiMail, FiCheck, 
  FiX, FiEdit2, FiAlertCircle, FiTrendingDown 
} from 'react-icons/fi';
import '../styles/AppointmentReminders.css';

function AppointmentReminders() {
  const { t } = useLanguage();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [reminders, setReminders] = useState([]);
  const [noShowReport, setNoShowReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // upcoming, sent, no-show
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [noShowModal, setNoShowModal] = useState(null);

  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [noShowReason, setNoShowReason] = useState('');
  const [followUpAction, setFollowUpAction] = useState('');

  useEffect(() => {
    fetchReminders();
    if (user?.role === 'health_worker') {
      fetchNoShowReport();
    }
  }, []);

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/appointment-reminders/my-reminders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (data.success) {
        setReminders(data.reminders || []);
      }
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNoShowReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/appointment-reminders/no-show-report/facility/${user.facility_id}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      const data = await response.json();
      if (data.success) {
        setNoShowReport(data);
      }
    } catch (error) {
      console.error('Error fetching no-show report:', error);
    }
  };

  const handleSendReminder = async (reminderId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/appointment-reminders/send/${reminderId}`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      const data = await response.json();
      if (data.success) {
        alert(t('reminderSentSuccessfully'));
        fetchReminders();
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      alert(t('failedSendReminder'));
    }
  };

  const handleReschedule = async (appointmentId) => {
    if (!newDate) {
      alert(t('pleaseSelectDate'));
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/appointment-reminders/reschedule/${appointmentId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            newDate,
            newTime: newTime || null,
            reason: rescheduleReason
          })
        }
      );

      const data = await response.json();
      if (data.success) {
        alert(t('appointmentRescheduled'));
        setRescheduleModal(null);
        setNewDate('');
        setNewTime('');
        setRescheduleReason('');
        fetchReminders();
      }
    } catch (error) {
      console.error('Error rescheduling:', error);
      alert(t('failedReschedule'));
    }
  };

  const handleMarkNoShow = async (appointmentId) => {
    if (!noShowReason) {
      alert(t('pleaseProvideReason'));
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/appointment-reminders/no-show/${appointmentId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            reason: noShowReason,
            followUpAction: followUpAction || null
          })
        }
      );

      const data = await response.json();
      if (data.success) {
        alert(t('markedAsNoShow'));
        setNoShowModal(null);
        setNoShowReason('');
        setFollowUpAction('');
        fetchReminders();
        fetchNoShowReport();
      }
    } catch (error) {
      console.error('Error marking no-show:', error);
      alert(t('failedMarkNoShow'));
    }
  };

  const getFilteredReminders = () => {
    if (activeTab === 'upcoming') {
      return reminders.filter(r => !r.reminder_sent && new Date(r.appointment_date) > new Date());
    } else if (activeTab === 'sent') {
      return reminders.filter(r => r.reminder_sent);
    } else if (activeTab === 'no-show') {
      return reminders.filter(r => r.status === 'no-show');
    }
    return reminders;
  };

  const filteredReminders = getFilteredReminders();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>{t('loading')}</p>
      </div>
    );
  }

  return (
    <div className="appointment-reminders-page">
      {/* HEADER */}
      <div className="page-header">
        <h1>📅 {t('appointmentReminders')}</h1>
        <p>{t('manageAppointmentsAndReminders')}</p>
      </div>

      {/* STATISTICS */}
      {noShowReport && (
        <div className="stats-grid">
          <div className="stat-card">
            <FiBell className="stat-icon" />
            <div>
              <p className="stat-label">{t('totalNoShows')}</p>
              <p className="stat-value">{noShowReport.statistics.total_no_shows}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiAlertCircle className="stat-icon" />
            <div>
              <p className="stat-label">{t('uniquePatients')}</p>
              <p className="stat-value">{noShowReport.statistics.unique_patients}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiTrendingDown className="stat-icon" />
            <div>
              <p className="stat-label">{t('last30Days')}</p>
              <p className="stat-value">{noShowReport.statistics.last_30_days}</p>
            </div>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          📅 {t('upcomingAppointments')}
        </button>
        <button
          className={`tab ${activeTab === 'sent' ? 'active' : ''}`}
          onClick={() => setActiveTab('sent')}
        >
          ✅ {t('sentReminders')}
        </button>
        {user?.role === 'health_worker' && (
          <button
            className={`tab ${activeTab === 'no-show' ? 'active' : ''}`}
            onClick={() => setActiveTab('no-show')}
          >
            ❌ {t('noShows')}
          </button>
        )}
      </div>

      {/* REMINDERS LIST */}
      <div className="reminders-container">
        {filteredReminders.length === 0 ? (
          <div className="empty-state">
            <FiBell className="empty-icon" />
            <h3>{t('noReminders')}</h3>
            <p>{t('noRemindersFound')}</p>
          </div>
        ) : (
          filteredReminders.map(reminder => (
            <div key={reminder.reminder_id} className={`reminder-card ${reminder.delivery_status}`}>
              {/* Card Header */}
              <div className="reminder-header">
                <div className="reminder-info">
                  <h3>{reminder.patient_name}</h3>
                  <p className="facility">{reminder.facility_name}</p>
                </div>
                <div className={`status-badge ${reminder.delivery_status}`}>
                  {reminder.delivery_status === 'sent' && '✅ Sent'}
                  {reminder.delivery_status === 'pending' && '⏳ Pending'}
                  {reminder.delivery_status === 'failed' && '❌ Failed'}
                  {reminder.delivery_status === 'partial' && '⚠️ Partial'}
                </div>
              </div>

              {/* Card Details */}
              <div className="reminder-details">
                <div className="detail-row">
                  <FiCalendar className="icon" />
                  <span>{new Date(reminder.appointment_date).toLocaleDateString()}</span>
                </div>
                {reminder.appointment_time && (
                  <div className="detail-row">
                    <FiClock className="icon" />
                    <span>{reminder.appointment_time}</span>
                  </div>
                )}
                <div className="detail-row">
                  <FiBell className="icon" />
                  <span>{reminder.remind_before_hours} {t('hoursBefore')}</span>
                </div>
              </div>

              {/* Reminder Method */}
              <div className="reminder-method">
                {(reminder.reminder_type === 'email' || reminder.reminder_type === 'both') && (
                  <span className="method-badge email">
                    <FiMail /> {t('email')}
                  </span>
                )}
                {(reminder.reminder_type === 'sms' || reminder.reminder_type === 'both') && (
                  <span className="method-badge sms">
                    <FiPhone /> {t('sms')}
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="reminder-actions">
                {activeTab === 'upcoming' && (
                  <>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleSendReminder(reminder.reminder_id)}
                    >
                      <FiBell /> {t('sendNow')}
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => setRescheduleModal(reminder.appointment_id)}
                    >
                      <FiEdit2 /> {t('reschedule')}
                    </button>
                  </>
                )}
                {activeTab === 'upcoming' && new Date(reminder.appointment_date) < new Date() && (
                  <button
                    className="btn btn-danger"
                    onClick={() => setNoShowModal(reminder.appointment_id)}
                  >
                    <FiX /> {t('markNoShow')}
                  </button>
                )}
              </div>

              {/* Sent Info */}
              {reminder.reminder_sent && (
                <div className="sent-info">
                  <p>
                    {t('sentOn')}: {new Date(reminder.sent_at).toLocaleString()}
                  </p>
                  {reminder.sent_via && (
                    <p>{t('sentVia')}: {reminder.sent_via}</p>
                  )}
                  {reminder.error_message && (
                    <p className="error">{t('error')}: {reminder.error_message}</p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* RESCHEDULE MODAL */}
      {rescheduleModal && (
        <div className="modal-overlay" onClick={() => setRescheduleModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>📅 {t('rescheduleAppointment')}</h2>

            <div className="form-group">
              <label>{t('newDate')} *</label>
              <input
                type="date"
                value={newDate}
                onChange={e => setNewDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group">
              <label>{t('newTime')}</label>
              <input
                type="time"
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>{t('reason')}</label>
              <textarea
                value={rescheduleReason}
                onChange={e => setRescheduleReason(e.target.value)}
                placeholder={t('explainReason')}
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={() => handleReschedule(rescheduleModal)}
              >
                {t('confirm')}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setRescheduleModal(null)}
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NO-SHOW MODAL */}
      {noShowModal && (
        <div className="modal-overlay" onClick={() => setNoShowModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2>❌ {t('markAsNoShow')}</h2>

            <div className="form-group">
              <label>{t('reason')} *</label>
              <textarea
                value={noShowReason}
                onChange={e => setNoShowReason(e.target.value)}
                placeholder={t('whyPatientDidNotShow')}
              />
            </div>

            <div className="form-group">
              <label>{t('followUpAction')}</label>
              <textarea
                value={followUpAction}
                onChange={e => setFollowUpAction(e.target.value)}
                placeholder={t('whatActionsTaken')}
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-danger"
                onClick={() => handleMarkNoShow(noShowModal)}
              >
                {t('markNoShow')}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setNoShowModal(null)}
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AppointmentReminders;
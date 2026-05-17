import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiX, FiCheck, FiCalendar, FiClock, FiPlus, FiTrash2 } from 'react-icons/fi';
import api from '../services/api';
import '../styles/SetReminders.css';

function SetReminders() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [patientInfo, setPatientInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('appointment');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  // Appointment Reminder State
  const [appointments, setAppointments] = useState([]);
  const [appointmentForm, setAppointmentForm] = useState({
    appointment_date: '',
    appointment_time: '',
    notes: ''
  });

  // Medication Reminder State
  const [medications, setMedications] = useState([]);
  const [medicationForm, setMedicationForm] = useState({
    medication_name: '',
    dosage: '',
    frequency: 'twice_daily',
    start_date: '',
    end_date: '',
    reminder_times: ['08:00', '20:00']
  });

  // Vaccination Reminder State
  const [vaccinations, setVaccinations] = useState([]);
  const [vaccinationForm, setVaccinationForm] = useState({
    vaccine_name: '',
    next_dose_date: '',
    notes: ''
  });

  useEffect(() => {
    fetchPatientInfo();
    fetchReminders();
  }, [patientId]);

  const fetchPatientInfo = async () => {
    try {
      const response = await api.get(`/patients/${patientId}`);
      setPatientInfo(response.data);
    } catch (err) {
      console.error('Error fetching patient:', err);
      showMessage('Error loading patient information', 'error');
    }
  };

  const fetchReminders = async () => {
    try {
      const response = await api.get(`/reminders/${patientId}`);
      setAppointments(response.data.appointments || []);
      setMedications(response.data.medications || []);
      setVaccinations(response.data.vaccinations || []);
    } catch (err) {
      console.error('Error fetching reminders:', err);
    }
  };

  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(''), 4000);
  };

  // ============ APPOINTMENT HANDLERS ============
  const handleAddAppointment = async () => {
    if (!appointmentForm.appointment_date || !appointmentForm.appointment_time) {
      showMessage('Please fill in all appointment fields', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reminders/appointment', {
        patient_id: patientId,
        appointment_date: appointmentForm.appointment_date,
        appointment_time: appointmentForm.appointment_time,
        notes: appointmentForm.notes
      });

      showMessage('✅ Appointment reminder saved!', 'success');
      setAppointmentForm({ appointment_date: '', appointment_time: '', notes: '' });
      fetchReminders();
    } catch (err) {
      showMessage(err.response?.data?.message || 'Error saving appointment', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAppointment = async (reminderId) => {
    if (window.confirm('Delete this appointment reminder?')) {
      try {
        await api.delete(`/reminders/appointment/${reminderId}`);
        showMessage('Appointment reminder deleted', 'success');
        fetchReminders();
      } catch (err) {
        showMessage('Error deleting reminder', 'error');
      }
    }
  };

  // ============ MEDICATION HANDLERS ============
  const handleAddMedication = async () => {
    if (!medicationForm.medication_name || !medicationForm.start_date || !medicationForm.end_date) {
      showMessage('Please fill in all medication fields', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reminders/medication', {
        patient_id: patientId,
        medication_name: medicationForm.medication_name,
        dosage: medicationForm.dosage,
        frequency: medicationForm.frequency,
        start_date: medicationForm.start_date,
        end_date: medicationForm.end_date,
        reminder_times: medicationForm.reminder_times.join(',')
      });

      showMessage('✅ Medication reminder saved!', 'success');
      setMedicationForm({
        medication_name: '',
        dosage: '',
        frequency: 'twice_daily',
        start_date: '',
        end_date: '',
        reminder_times: ['08:00', '20:00']
      });
      fetchReminders();
    } catch (err) {
      showMessage(err.response?.data?.message || 'Error saving medication', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMedication = async (reminderId) => {
    if (window.confirm('Delete this medication reminder?')) {
      try {
        await api.delete(`/reminders/medication/${reminderId}`);
        showMessage('Medication reminder deleted', 'success');
        fetchReminders();
      } catch (err) {
        showMessage('Error deleting reminder', 'error');
      }
    }
  };

  // ============ VACCINATION HANDLERS ============
  const handleAddVaccination = async () => {
    if (!vaccinationForm.vaccine_name || !vaccinationForm.next_dose_date) {
      showMessage('Please fill in vaccine name and date', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reminders/vaccination', {
        patient_id: patientId,
        vaccine_name: vaccinationForm.vaccine_name,
        next_dose_date: vaccinationForm.next_dose_date,
        notes: vaccinationForm.notes
      });

      showMessage('✅ Vaccination reminder saved!', 'success');
      setVaccinationForm({ vaccine_name: '', next_dose_date: '', notes: '' });
      fetchReminders();
    } catch (err) {
      showMessage(err.response?.data?.message || 'Error saving vaccination', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVaccination = async (reminderId) => {
    if (window.confirm('Delete this vaccination reminder?')) {
      try {
        await api.delete(`/reminders/vaccination/${reminderId}`);
        showMessage('Vaccination reminder deleted', 'success');
        fetchReminders();
      } catch (err) {
        showMessage('Error deleting reminder', 'error');
      }
    }
  };

  // ============ FREQUENCY HELPERS ============
  const getFrequencyTimes = (frequency) => {
    switch (frequency) {
      case 'once_daily':
        return ['08:00'];
      case 'twice_daily':
        return ['08:00', '20:00'];
      case 'thrice_daily':
        return ['08:00', '14:00', '20:00'];
      default:
        return ['08:00', '20:00'];
    }
  };

  const handleFrequencyChange = (e) => {
    const freq = e.target.value;
    setMedicationForm(prev => ({
      ...prev,
      frequency: freq,
      reminder_times: getFrequencyTimes(freq)
    }));
  };

  if (!patientInfo) {
    return <div className="set-reminders-loading">Loading...</div>;
  }

  return (
    <div className="set-reminders-page">
      <div className="set-reminders-container">
        {/* HEADER */}
        <div className="set-reminders-header">
          <div className="header-content">
            <button className="close-btn" onClick={() => navigate(-1)}>
              <FiX size={24} />
            </button>
            <div className="header-info">
              <h1>⏰ Set Reminders</h1>
              <p className="patient-info">
                Patient: <strong>{patientInfo.name}</strong> | Email: <strong>{patientInfo.email}</strong>
              </p>
              <p className="info-text">
                📧 Schedule when reminders should be sent to {patientInfo.email}
              </p>
            </div>
          </div>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className={`message ${messageType}`}>
            {messageType === 'success' ? <FiCheck /> : <FiX />}
            <span>{message}</span>
          </div>
        )}

        {/* TABS */}
        <div className="reminder-tabs">
          <button
            className={`tab ${activeTab === 'appointment' ? 'active' : ''}`}
            onClick={() => setActiveTab('appointment')}
          >
            📅 Appointments
          </button>
          <button
            className={`tab ${activeTab === 'medication' ? 'active' : ''}`}
            onClick={() => setActiveTab('medication')}
          >
            💊 Medications
          </button>
          <button
            className={`tab ${activeTab === 'vaccination' ? 'active' : ''}`}
            onClick={() => setActiveTab('vaccination')}
          >
            💉 Vaccinations
          </button>
        </div>

        {/* APPOINTMENT TAB */}
        {activeTab === 'appointment' && (
          <div className="tab-content">
            <h2>📅 Appointment Reminders</h2>
            <p className="tab-description">
              Set appointment dates. Patient will receive reminder 24 hours before.
            </p>

            <div className="form-section">
              <div className="form-group">
                <label>📅 Appointment Date *</label>
                <div className="input-wrapper">
                  <FiCalendar className="input-icon" />
                  <input
                    type="date"
                    value={appointmentForm.appointment_date}
                    onChange={(e) => setAppointmentForm({...appointmentForm, appointment_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>🕐 Appointment Time *</label>
                <div className="input-wrapper">
                  <FiClock className="input-icon" />
                  <input
                    type="time"
                    value={appointmentForm.appointment_time}
                    onChange={(e) => setAppointmentForm({...appointmentForm, appointment_time: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>📝 Notes (Optional)</label>
                <textarea
                  value={appointmentForm.notes}
                  onChange={(e) => setAppointmentForm({...appointmentForm, notes: e.target.value})}
                  placeholder="e.g., Follow-up visit, bring medical records"
                  rows="3"
                />
              </div>

              <button 
                className="btn btn-primary"
                onClick={handleAddAppointment}
                disabled={loading}
              >
                <FiPlus /> {loading ? 'Saving...' : 'Add Appointment'}
              </button>
            </div>

            {/* APPOINTMENTS LIST */}
            {appointments.length > 0 && (
              <div className="reminders-list">
                <h3>Scheduled Appointments</h3>
                {appointments.map(apt => (
                  <div key={apt.reminder_id} className="reminder-item appointment-item">
                    <div className="reminder-info">
                      <div className="reminder-main">
                        <span className="reminder-icon">📅</span>
                        <div className="reminder-text">
                          <p className="reminder-title">{new Date(apt.appointment_date).toLocaleDateString()} at {apt.appointment_time}</p>
                          {apt.notes && <p className="reminder-notes">{apt.notes}</p>}
                          <p className="reminder-status">
                            {apt.reminder_sent ? '✅ Reminder sent' : '⏳ Waiting to send'}
                          </p>
                        </div>
                      </div>
                      <button 
                        className="delete-btn"
                        onClick={() => handleDeleteAppointment(apt.reminder_id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MEDICATION TAB */}
        {activeTab === 'medication' && (
          <div className="tab-content">
            <h2>💊 Medication Reminders</h2>
            <p className="tab-description">
              Set medications. Patient will receive reminders at scheduled times daily.
            </p>

            <div className="form-section">
              <div className="form-group">
                <label>💊 Medication Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Aspirin, Amoxicillin"
                  value={medicationForm.medication_name}
                  onChange={(e) => setMedicationForm({...medicationForm, medication_name: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>📏 Dosage (e.g., 500mg)</label>
                <input
                  type="text"
                  placeholder="e.g., 500mg, 2 tablets"
                  value={medicationForm.dosage}
                  onChange={(e) => setMedicationForm({...medicationForm, dosage: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>🔄 Frequency *</label>
                <select
                  value={medicationForm.frequency}
                  onChange={handleFrequencyChange}
                >
                  <option value="once_daily">Once daily</option>
                  <option value="twice_daily">Twice daily</option>
                  <option value="thrice_daily">Thrice daily</option>
                </select>
              </div>

              <div className="form-group">
                <label>⏰ Reminder Times</label>
                <div className="reminder-times-display">
                  {medicationForm.reminder_times.map((time, idx) => (
                    <span key={idx} className="time-badge">{time}</span>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>📅 Start Date *</label>
                  <div className="input-wrapper">
                    <FiCalendar className="input-icon" />
                    <input
                      type="date"
                      value={medicationForm.start_date}
                      onChange={(e) => setMedicationForm({...medicationForm, start_date: e.target.value})}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>📅 End Date *</label>
                  <div className="input-wrapper">
                    <FiCalendar className="input-icon" />
                    <input
                      type="date"
                      value={medicationForm.end_date}
                      onChange={(e) => setMedicationForm({...medicationForm, end_date: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <button 
                className="btn btn-primary"
                onClick={handleAddMedication}
                disabled={loading}
              >
                <FiPlus /> {loading ? 'Saving...' : 'Add Medication'}
              </button>
            </div>

            {/* MEDICATIONS LIST */}
            {medications.length > 0 && (
              <div className="reminders-list">
                <h3>Scheduled Medications</h3>
                {medications.map(med => (
                  <div key={med.reminder_id} className="reminder-item medication-item">
                    <div className="reminder-info">
                      <div className="reminder-main">
                        <span className="reminder-icon">💊</span>
                        <div className="reminder-text">
                          <p className="reminder-title">
                            {med.medication_name} {med.dosage ? `- ${med.dosage}` : ''}
                          </p>
                          <p className="reminder-details">
                            {med.frequency.replace(/_/g, ' ').toUpperCase()} · {med.start_date} to {med.end_date}
                          </p>
                          <p className="reminder-times">⏰ {med.reminder_times}</p>
                        </div>
                      </div>
                      <button 
                        className="delete-btn"
                        onClick={() => handleDeleteMedication(med.reminder_id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VACCINATION TAB */}
        {activeTab === 'vaccination' && (
          <div className="tab-content">
            <h2>💉 Vaccination Reminders</h2>
            <p className="tab-description">
              Set vaccination dates. Patient will receive reminder 7 days before.
            </p>

            <div className="form-section">
              <div className="form-group">
                <label>💉 Vaccine Name *</label>
                <input
                  type="text"
                  placeholder="e.g., COVID-19 Pfizer, Tetanus"
                  value={vaccinationForm.vaccine_name}
                  onChange={(e) => setVaccinationForm({...vaccinationForm, vaccine_name: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>📅 Next Dose Date *</label>
                <div className="input-wrapper">
                  <FiCalendar className="input-icon" />
                  <input
                    type="date"
                    value={vaccinationForm.next_dose_date}
                    onChange={(e) => setVaccinationForm({...vaccinationForm, next_dose_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>📝 Notes (Optional)</label>
                <textarea
                  value={vaccinationForm.notes}
                  onChange={(e) => setVaccinationForm({...vaccinationForm, notes: e.target.value})}
                  placeholder="e.g., Booster dose, bring ID"
                  rows="3"
                />
              </div>

              <button 
                className="btn btn-primary"
                onClick={handleAddVaccination}
                disabled={loading}
              >
                <FiPlus /> {loading ? 'Saving...' : 'Add Vaccination'}
              </button>
            </div>

            {/* VACCINATIONS LIST */}
            {vaccinations.length > 0 && (
              <div className="reminders-list">
                <h3>Scheduled Vaccinations</h3>
                {vaccinations.map(vac => (
                  <div key={vac.reminder_id} className="reminder-item vaccination-item">
                    <div className="reminder-info">
                      <div className="reminder-main">
                        <span className="reminder-icon">💉</span>
                        <div className="reminder-text">
                          <p className="reminder-title">{vac.vaccine_name}</p>
                          <p className="reminder-details">
                            Due: {new Date(vac.next_dose_date).toLocaleDateString()}
                          </p>
                          {vac.notes && <p className="reminder-notes">{vac.notes}</p>}
                          <p className="reminder-status">
                            {vac.reminder_sent ? '✅ Reminder sent' : '⏳ Reminder pending'}
                          </p>
                        </div>
                      </div>
                      <button 
                        className="delete-btn"
                        onClick={() => handleDeleteVaccination(vac.reminder_id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* FOOTER */}
        <div className="set-reminders-footer">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <p className="footer-text">
            📧 All reminders will be sent to: <strong>{patientInfo.email}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

export default SetReminders;
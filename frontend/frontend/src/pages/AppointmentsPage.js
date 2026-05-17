import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useNotifications } from '../context/NotificationContext';
import { referralService } from '../services/api';
import { FiArrowLeft, FiPlus, FiCalendar, FiClock, FiCheckCircle } from 'react-icons/fi';
import '../styles/AppointmentsPage.css';

function AppointmentsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { ingestAppointments } = useNotifications();

  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('scheduled');

  const [formData, setFormData] = useState({
    referralId: '',
    appointmentDate: '',
    appointmentTime: '09:00',
    notes: ''
  });

  const [referrals, setReferrals] = useState([]);

  useEffect(() => {
    fetchAppointments();
    fetchReferrals();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      
      console.log('📱 Fetching appointments for user:', storedUser);
      console.log('Facility ID:', storedUser.facility_id);

      let url = 'http://localhost:5000/api/appointments';

      // Add facility ID if health worker
      if (storedUser?.role === 'health_worker' && storedUser?.facility_id) {
        url += `?facilityId=${storedUser.facility_id}`;
        console.log('Using URL:', url);
      }

      const response = await fetch(url, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      const contentType = response.headers.get('content-type');
      console.log('Response content-type:', contentType);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Server returned ${response.status}: ${errorText.substring(0, 100)}`);
      }

      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response received:', text);
        throw new Error(`Expected JSON but received ${contentType}: ${text.substring(0, 100)}`);
      }

      const data = await response.json();
      console.log('✅ Appointments fetched:', data);
      
      setAppointments(data.appointments || []);
      ingestAppointments(data.appointments || [], user?.role, user?.facility_id);
      setFilteredAppointments(data.appointments || []);

    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError('Failed to load appointments: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchReferrals = async () => {
    try {
      console.log('📋 Fetching ALL referrals from all facilities');

      // Get ALL referrals from all facilities
      const response = await referralService.getAllReferrals();
      console.log('✅ All referrals fetched:', response.data.referrals?.length);

      // Show all referrals that are not closed (can schedule appointments for any active referral)
      const eligibleReferrals = (response.data.referrals || []).filter(r => 
        r.status !== 'closed'
      );
      
      console.log('📌 Eligible referrals for appointments:', eligibleReferrals.length);
      setReferrals(eligibleReferrals);

      if (eligibleReferrals.length === 0) {
        console.warn('⚠️ No referrals available for scheduling appointments');
      }

    } catch (err) {
      console.error('❌ Error fetching referrals:', err);
      setError('Failed to load referrals: ' + err.message);
    }
  };

  useEffect(() => {
    let filtered = appointments;

    if (filterStatus !== 'all') {
      filtered = filtered.filter(apt => apt.status === filterStatus);
    }

    setFilteredAppointments(filtered);
  }, [filterStatus, appointments]);

  // Auto-hide success message after 4 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (!formData.referralId) {
        setError('Please select a referral');
        return;
      }
      if (!formData.appointmentDate) {
        setError('Please select a date');
        return;
      }

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/appointments', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          referral_id: formData.referralId,
          appointment_date: formData.appointmentDate,
          appointment_time: formData.appointmentTime,
          notes: formData.notes,
          status: 'scheduled'
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('✅ Appointment scheduled successfully!');
        setError('');
        setShowForm(false);
        setFormData({ referralId: '', appointmentDate: '', appointmentTime: '09:00', notes: '' });
        fetchAppointments();
      } else {
        setError(data.message || 'Failed to create appointment');
      }

    } catch (err) {
      setError('Error creating appointment: ' + err.message);
    }
  };

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/appointments/${appointmentId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();

      if (data.success) {
        fetchAppointments();
      } else {
        alert('Failed to update appointment');
      }

    } catch (err) {
      alert('Error updating appointment: ' + err.message);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: { label: '📅 Scheduled', color: 'badge-scheduled' },
      completed: { label: '✅ Completed', color: 'badge-completed' },
      cancelled: { label: '❌ Cancelled', color: 'badge-cancelled' },
      no_show: { label: '⏭️ No Show', color: 'badge-noshow' }
    };
    return badges[status] || { label: status, color: 'badge-default' };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading appointments...</p>
      </div>
    );
  }

  return (
    <div className="appointments-page">
      <button 
        onClick={() => navigate(-1)}
        className="btn-back"
      >
        <FiArrowLeft /> Back
      </button>

      <div className="appointments-container">
        <div className="page-header">
          <h1>📅 Appointments</h1>
          <p className="subtitle">Manage patient follow-up appointments</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}
        
        {success && (
          <div className="success-message" style={{
            backgroundColor: '#d4edda',
            border: '1px solid #c3e6cb',
            borderRadius: '4px',
            padding: '12px 16px',
            marginBottom: '20px',
            color: '#155724',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            animation: 'slideIn 0.3s ease-in-out'
          }}>
            <FiCheckCircle size={20} style={{ color: '#28a745' }} />
            {success}
          </div>
        )}

        {/* HEADER WITH BUTTON */}
        <div className="header-with-button">
          <div className="filter-buttons">
            <button
              className={`filter-btn ${filterStatus === 'scheduled' ? 'active' : ''}`}
              onClick={() => setFilterStatus('scheduled')}
            >
              📅 Scheduled ({appointments.filter(a => a.status === 'scheduled').length})
            </button>
            <button
              className={`filter-btn ${filterStatus === 'completed' ? 'active' : ''}`}
              onClick={() => setFilterStatus('completed')}
            >
              ✅ Completed ({appointments.filter(a => a.status === 'completed').length})
            </button>
            <button
              className={`filter-btn ${filterStatus === 'cancelled' ? 'active' : ''}`}
              onClick={() => setFilterStatus('cancelled')}
            >
              ❌ Cancelled ({appointments.filter(a => a.status === 'cancelled').length})
            </button>
            <button
              className={`filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
              onClick={() => setFilterStatus('all')}
            >
              All ({appointments.length})
            </button>
          </div>

          {user?.role === 'health_worker' && (
            <button 
              onClick={() => setShowForm(!showForm)}
              className="btn btn-primary btn-new-appointment"
            >
              <FiPlus /> Schedule Appointment
            </button>
          )}
        </div>

        {/* CREATE APPOINTMENT FORM */}
        {showForm && user?.role === 'health_worker' && (
          <div className="form-section">
            <h2>📋 Schedule New Appointment</h2>
            <form onSubmit={handleSubmit} className="appointment-form">
              <div className="form-group">
                <label>Patient Referral: *</label>
                {referrals.length === 0 ? (
                  <div style={{
                    padding: '10px',
                    backgroundColor: '#fff3cd',
                    border: '1px solid #ffc107',
                    borderRadius: '4px',
                    color: '#856404'
                  }}>
                    ⚠️ No referrals available for scheduling. Please check if patients have been referred and treated.
                  </div>
                ) : (
                  <select
                    name="referralId"
                    value={formData.referralId}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">-- Select Referral ({referrals.length} available) --</option>
                    {referrals.map(ref => (
                      <option key={ref.referral_id} value={ref.referral_id}>
                        {ref.patient_name} - {ref.referral_number} ({ref.status})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Appointment Date: *</label>
                  <input
                    type="date"
                    name="appointmentDate"
                    value={formData.appointmentDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Time: *</label>
                  <input
                    type="time"
                    name="appointmentTime"
                    value={formData.appointmentTime}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notes:</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="e.g., Bring recent test results"
                  rows="3"
                />
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Schedule Appointment
                </button>
              </div>
            </form>
          </div>
        )}

        {/* APPOINTMENTS LIST */}
        {filteredAppointments.length === 0 ? (
          <div className="empty-state">
            <FiCalendar size={50} />
            <h3>No appointments</h3>
            <p>{filterStatus === 'all' ? 'No appointments scheduled' : `No ${filterStatus} appointments`}</p>
          </div>
        ) : (
          <div className="appointments-grid">
            {filteredAppointments.map(apt => {
              const badge = getStatusBadge(apt.status);
              return (
                <div key={apt.appointment_id} className="appointment-card">
                  <div className="card-header">
                    <div className="header-info">
                      <h3>{apt.patient_name}</h3>
                      <p className="ref-number">{apt.referral_number}</p>
                    </div>
                    <span className={`badge ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="card-body">
                    <div className="appointment-detail">
                      <FiCalendar className="detail-icon" />
                      <div>
                        <p className="label">Date</p>
                        <p className="value">{new Date(apt.appointment_date).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="appointment-detail">
                      <FiClock className="detail-icon" />
                      <div>
                        <p className="label">Time</p>
                        <p className="value">{apt.appointment_time || 'Not specified'}</p>
                      </div>
                    </div>

                    {apt.notes && (
                      <div className="appointment-detail">
                        <p className="label">Notes</p>
                        <p className="value">{apt.notes}</p>
                      </div>
                    )}
                  </div>

                  {apt.status === 'scheduled' && user?.role === 'health_worker' && (
                    <div className="card-actions">
                      <button
                        onClick={() => handleStatusChange(apt.appointment_id, 'completed')}
                        className="action-btn action-complete"
                      >
                        ✅ Mark Complete
                      </button>
                      <button
                        onClick={() => handleStatusChange(apt.appointment_id, 'cancelled')}
                        className="action-btn action-cancel"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SUMMARY */}
        <div className="appointments-summary">
          <p>Showing {filteredAppointments.length} of {appointments.length} appointments</p>
        </div>
      </div>
    </div>
  );
}

export default AppointmentsPage;
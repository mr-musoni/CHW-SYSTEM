import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { FiArrowLeft, FiEdit2, FiLogOut, FiMail, FiPhone, FiUser } from 'react-icons/fi';
import ConfirmDialog from '../components/ConfirmDialog';
import '../styles/MyProfile.css';

function MyProfile() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  });

  useEffect(() => {
    if (user) {
      setProfile(user);
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || ''
      });
      setLoading(false);
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/auth/${user.user_id}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        }
      );

      const data = await response.json();

      if (data.success) {
        setProfile({...profile, ...formData});
        setEditMode(false);
        setSuccessMessage('Profile updated successfully!');
        setShowSuccessDialog(true);
      } else {
        setError(data.message || 'Failed to update profile');
      }

    } catch (err) {
      setError('Error updating profile: ' + err.message);
    }
  };

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = () => {
    setShowLogoutDialog(false);
    logout();
    navigate('/login');
  };

  const getRoleLabel = (role) => {
    const labels = {
      chw: '👨‍⚕️ Community Health Worker',
      health_worker: '🏥 Health Center Staff',
      admin: '🛡️ Administrator'
    };
    return labels[role] || role;
  };

  const getRoleColor = (role) => {
    const colors = {
      chw: 'role-chw',
      health_worker: 'role-health',
      admin: 'role-admin'
    };
    return colors[role] || 'role-default';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="my-profile-page">
      <button 
        onClick={() => navigate(-1)}
        className="btn-back"
      >
        <FiArrowLeft /> Back
      </button>

      <div className="profile-container">
        <div className="profile-header">
          <h1>👤 My Profile</h1>
          <p className="subtitle">Manage your account settings</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* PROFILE CARD */}
        <div className="profile-card">
          <div className="profile-avatar">
            <FiUser size={50} />
          </div>

          <div className="profile-info">
            <h2>{profile?.name}</h2>
            <span className={`role-badge ${getRoleColor(profile?.role)}`}>
              {getRoleLabel(profile?.role)}
            </span>
          </div>

          <button 
            onClick={() => setEditMode(!editMode)}
            className="edit-btn"
          >
            <FiEdit2 /> {editMode ? 'Cancel' : 'Edit'}
          </button>
        </div>

        {/* EDIT FORM */}
        {editMode ? (
          <div className="edit-section">
            <h2>Edit Profile</h2>
            <form onSubmit={handleSaveProfile} className="edit-form">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  disabled
                />
                <small>Email cannot be changed</small>
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+250..."
                />
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => setEditMode(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="details-section">
            <h2>Profile Details</h2>
            <div className="details-grid">
              <div className="detail-item">
                <label>
                  <FiUser size={16} /> Full Name
                </label>
                <p>{profile?.name}</p>
              </div>

              <div className="detail-item">
                <label>
                  <FiMail size={16} /> Email
                </label>
                <p>{profile?.email}</p>
              </div>

              <div className="detail-item">
                <label>
                  <FiPhone size={16} /> Phone
                </label>
                <p>{profile?.phone || 'Not provided'}</p>
              </div>

              <div className="detail-item">
                <label>Role</label>
                <p>{getRoleLabel(profile?.role)}</p>
              </div>

              <div className="detail-item">
                <label>User ID</label>
                <p>{profile?.user_id}</p>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY SECTION */}
        <div className="security-section">
          <h2>🔒 Security</h2>
          <div className="security-info">
            <p>Password changes coming soon</p>
          </div>
        </div>

        {/* LOGOUT BUTTON */}
        <div className="logout-section">
          <button 
            onClick={handleLogout}
            className="btn btn-logout"
          >
            <FiLogOut /> Logout
          </button>
        </div>
      </div>

      {/* LOGOUT DIALOG */}
      <ConfirmDialog
        isOpen={showLogoutDialog}
        type="warning"
        title="Logout?"
        message="Are you sure you want to logout? You will need to login again to access your account."
        confirmText="Yes, Logout"
        cancelText="Cancel"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />

      {/* SUCCESS DIALOG */}
      <ConfirmDialog
        isOpen={showSuccessDialog}
        type="success"
        title="Success!"
        message={successMessage}
        confirmText="OK"
        cancelText=""
        onConfirm={() => setShowSuccessDialog(false)}
        onCancel={() => setShowSuccessDialog(false)}
      />
    </div>
  );
}

export default MyProfile;
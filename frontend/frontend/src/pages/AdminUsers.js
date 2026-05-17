import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSearch, FiTrash2, FiEdit2 } from 'react-icons/fi';
import '../styles/AdminUsers.css';

function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [newRole, setNewRole] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      setUsers(data.users || []);
      setFilteredUsers(data.users || []);

    } catch (err) {
      setError('Failed to load users: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = users.filter(user => {
      const matchesSearch = 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = roleFilter === 'all' || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });

    setFilteredUsers(filtered);
  }, [searchTerm, roleFilter, users]);

  const handleDeleteUser = async (userId, userName) => {
    setConfirmDelete({ userId, userName });
  };

  const confirmDeleteUser = async () => {
    if (!confirmDelete) return;

    const { userId, userName } = confirmDelete;
    setConfirmDelete(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setUsers(users.filter(u => u.user_id !== userId));
        showNotification('User deleted successfully', 'success');
      } else {
        showNotification('Failed to delete user', 'error');
      }
    } catch (err) {
      showNotification('Error deleting user: ' + err.message, 'error');
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleUpdateRole = async () => {
    if (!editingUser || newRole === editingUser.role) {
      showNotification('No role change detected', 'warning');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/admin/users/${editingUser.user_id}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      const data = await response.json();

      if (response.ok) {
        // Update the users list with the new role
        setUsers(users.map(u => 
          u.user_id === editingUser.user_id ? { ...u, role: newRole } : u
        ));
        setEditingUser(null);
        setShowModal(false);
        showNotification(`User role updated to ${newRole}`, 'success');
      } else {
        showNotification(data.message || 'Failed to update role', 'error');
      }
    } catch (err) {
      showNotification('Error updating role: ' + err.message, 'error');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setNewRole(user.role);
    setShowModal(true);
  };

  const getRoleBadge = (role) => {
    const badges = {
      chw: { label: '👨‍⚕️ CHW', color: 'badge-chw' },
      health_worker: { label: '🏥 Health Worker', color: 'badge-health' },
      admin: { label: '🛡️ Admin', color: 'badge-admin' }
    };
    return badges[role] || { label: role, color: 'badge-default' };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="admin-users-page">
      <button 
        onClick={() => navigate('/admin/dashboard')}
        className="btn-back"
      >
        <FiArrowLeft /> Back to Dashboard
      </button>

      <div className="users-container">
        <div className="page-header">
          <h1>👥 User Management</h1>
          <p className="subtitle">Manage all system users</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* SEARCH & FILTERS */}
        <div className="search-section">
          <div className="search-input">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-buttons">
            <button
              className={`filter-btn ${roleFilter === 'all' ? 'active' : ''}`}
              onClick={() => setRoleFilter('all')}
            >
              All ({users.length})
            </button>
            <button
              className={`filter-btn ${roleFilter === 'chw' ? 'active' : ''}`}
              onClick={() => setRoleFilter('chw')}
            >
              CHWs ({users.filter(u => u.role === 'chw').length})
            </button>
            <button
              className={`filter-btn ${roleFilter === 'health_worker' ? 'active' : ''}`}
              onClick={() => setRoleFilter('health_worker')}
            >
              Health Workers ({users.filter(u => u.role === 'health_worker').length})
            </button>
            <button
              className={`filter-btn ${roleFilter === 'admin' ? 'active' : ''}`}
              onClick={() => setRoleFilter('admin')}
            >
              Admins ({users.filter(u => u.role === 'admin').length})
            </button>
          </div>
        </div>

        {/* USERS TABLE */}
        {filteredUsers.length === 0 ? (
          <div className="empty-state">
            <p>No users found</p>
          </div>
        ) : (
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => {
                  const badge = getRoleBadge(user.role);
                  return (
                    <tr key={user.user_id}>
                      <td className="name-cell">
                        <span className="user-icon">👤</span>
                        {user.name}
                      </td>
                      <td>{user.email}</td>
                      <td>{user.phone || '-'}</td>
                      <td>
                        <span className={`badge ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="date-cell">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="actions-cell">
                        <button 
                          className="action-btn view-btn"
                          onClick={() => handleEditUser(user)}
                          title="View details"
                        >
                          <FiEdit2 />
                        </button>
                        <button 
                          className="action-btn delete-btn"
                          onClick={() => handleDeleteUser(user.user_id, user.name)}
                          title="Delete user"
                        >
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* SUMMARY */}
        <div className="users-summary">
          <p>Showing {filteredUsers.length} of {users.length} users</p>
        </div>
      </div>

      {/* NOTIFICATION TOAST */}
      {notification && (
        <div className={`notification toast-${notification.type}`}>
          {notification.type === 'success' && '✓ '}
          {notification.type === 'error' && '✗ '}
          {notification.type === 'warning' && '⚠️ '}
          {notification.message}
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal-dialog confirmation-modal">
            <div className="modal-header">
              <h3>Confirm Delete</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{confirmDelete.userName}</strong>?</p>
              <p className="modal-warning">This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-danger"
                onClick={confirmDeleteUser}
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showModal && editingUser && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>User Details & Role Management</h3>
              <button 
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <label>Name:</label>
                <span>{editingUser.name}</span>
              </div>
              <div className="detail-row">
                <label>Email:</label>
                <span>{editingUser.email}</span>
              </div>
              <div className="detail-row">
                <label>Phone:</label>
                <span>{editingUser.phone || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <label>Joined:</label>
                <span>{new Date(editingUser.created_at).toLocaleDateString()}</span>
              </div>
              {editingUser.updated_at && (
                <div className="detail-row">
                  <label>Last Updated:</label>
                  <span>{new Date(editingUser.updated_at).toLocaleDateString()}</span>
                </div>
              )}
              <div className="detail-row" style={{ marginTop: '20px', borderTop: '1px solid #e0e0e0', paddingTop: '15px' }}>
                <label>Change Role:</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="role-select"
                  style={{ padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
                >
                  <option value="chw">👨‍⚕️ Health Post Worker</option>
                  <option value="health_worker">🏥 Health Center Worker</option>
                  <option value="admin">🛡️ Administrator</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleUpdateRole}
                style={{ backgroundColor: '#4CAF50', border: 'none', color: 'white', padding: '8px 16px', cursor: 'pointer', borderRadius: '4px' }}
              >
                Update Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
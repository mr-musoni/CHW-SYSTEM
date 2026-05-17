import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useNotifications } from '../context/NotificationContext';
import NavBadge from './NavBadge';
import { 
  FiMenu, FiX, FiHome, FiEdit3, FiEye, FiCheckCircle, FiUsers, 
  FiBarChart2, FiCalendar, FiUser, FiSettings, FiLogOut, FiMessageSquare 
} from 'react-icons/fi';
import ConfirmDialog from './ConfirmDialog';
import '../styles/Sidebar.css';

function Sidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { unreadMessages, newReferrals } = useNotifications();

  const getMenuItems = () => {
    const commonItems = [
      { icon: FiHome, label: 'Dashboard', path: '/chw/dashboard', roles: ['chw'] },
      { icon: FiHome, label: 'Dashboard', path: '/health-center/dashboard', roles: ['health_worker'] },
      { icon: FiHome, label: 'Dashboard', path: '/admin/dashboard', roles: ['admin'] }
    ];

    const chwItems = [
      { icon: FiEdit3, label: 'Create Referral', path: '/chw/create-referral', roles: ['chw'] },
      { icon: FiEye, label: 'My Referrals', path: '/chw/dashboard', roles: ['chw'] }
    ];

    const healthCenterItems = [
      { icon: FiCheckCircle, label: 'Incoming Referrals', path: '/health-center/dashboard', roles: ['health_worker'] },
      { icon: FiCheckCircle, label: 'Outcomes', path: '/health-center/outcomes', roles: ['health_worker'] }
    ];

    const adminItems = [
      { icon: FiBarChart2, label: 'Analytics', path: '/analytics', roles: ['admin', 'health_worker'] }
    ];

    const profileItems = [
      { icon: FiMessageSquare, label: 'Messages', path: '/messages', roles: ['chw', 'health_worker', 'admin'] },
      { icon: FiUser, label: 'My Profile', path: '/profile', roles: ['chw', 'health_worker', 'admin'] },
      { icon: FiSettings, label: 'Settings', path: '/settings', roles: ['chw', 'health_worker', 'admin'] }
    ];

    let items = commonItems;
    if (user?.role === 'chw') items = items.concat(chwItems);
    if (user?.role === 'health_worker') items = items.concat(healthCenterItems);
    if (user?.role === 'admin') items = items.concat(adminItems);
    
    return items.concat(profileItems);
  };

  const menuItems = getMenuItems().filter(item => item.roles.includes(user?.role));

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = () => {
    setShowLogoutDialog(false);
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const getRoleDisplay = (role) => {
    const displays = {
      chw: { emoji: '👨‍⚕️', label: 'CHW' },
      health_worker: { emoji: '🏥', label: 'Health Worker' },
      admin: { emoji: '🛡️', label: 'Admin' }
    };
    return displays[role] || { emoji: '👤', label: 'User' };
  };

  const roleDisplay = getRoleDisplay(user?.role);

  return (
    <>
      {/* MOBILE TOGGLE */}
      <button className="sidebar-toggle" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? <FiX size={24} /> : <FiMenu size={24} />}
      </button>

      {/* SIDEBAR */}
      <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <img src="/chw.jpg" alt="CHW Logo" className="moh-logo" />
          <h1>CHW Health Platform</h1>
          <p>Community Health Workers System</p>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            let badge = null;
            
            // Show badge ONLY for Messages (unread message count)
            if (item.path === '/messages') {
              badge = <NavBadge count={unreadMessages} />;
            }
            
            return (
              <button
                key={idx}
                onClick={() => navigate(item.path)}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <Icon className="nav-icon" />
                <span className="nav-label">{item.label}</span>
                {badge}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button 
            onClick={() => navigate('/profile')}
            className="profile-card"
            title="View my profile"
          >
            <div className="profile-avatar">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="profile-info">
              <p className="profile-name">{user?.name || 'User'}</p>
              <p className="profile-role">
                <span className="role-emoji">{roleDisplay.emoji}</span>
                <span className="role-text">{roleDisplay.label}</span>
              </p>
            </div>
          </button>

          <button 
            onClick={handleLogout}
            className="logout-btn"
            title="Logout"
          >
            <FiLogOut size={20} />
          </button>
        </div>
      </aside>

      {/* OVERLAY FOR MOBILE */}
      {isOpen && <div className="sidebar-overlay" onClick={() => setIsOpen(false)} />}

      {/* LOGOUT CONFIRMATION DIALOG */}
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
    </>
  );
}

export default Sidebar;
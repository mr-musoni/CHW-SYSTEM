// 🔔 NOTIFICATION ICON & DROPDOWN
// File: src/components/NotificationDropdown.jsx

import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiX, FiTrash2, FiCheckCircle } from 'react-icons/fi';
import '../styles/NotificationDropdown.css';

export function NotificationIcon() {
  const { notifications, unreadCount } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  return (
    <div className="notification-container" ref={dropdownRef}>
      {/* NOTIFICATION ICON */}
      <button
        className="notification-icon-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
      >
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* DROPDOWN PANEL */}
      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}

function NotificationDropdown({ notifications, onClose }) {
  const { markAsRead, deleteNotification, clearAll, clearRead } = useNotifications();
  const navigate = useNavigate();

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    
    // Navigate to relevant page based on notification type
    if (notification.referralId) {
      navigate(`/chw/referral/${notification.referralId}`);
      onClose();
    } else if (notification.link) {
      navigate(notification.link);
      onClose();
    }
  };

  const getNotificationIcon = (notification) => {
    switch (notification.type) {
      case 'referral':
        return '📋';
      case 'appointment':
        return '📅';
      case 'outcome':
        return '✅';
      case 'message':
        return '💬';
      case 'alert':
        return '⚠️';
      default:
        return 'ℹ️';
    }
  };

  const getNotificationColor = (notification) => {
    switch (notification.type) {
      case 'referral':
        return 'notification-referral';
      case 'appointment':
        return 'notification-appointment';
      case 'outcome':
        return 'notification-outcome';
      case 'message':
        return 'notification-message';
      case 'alert':
        return 'notification-alert';
      default:
        return 'notification-default';
    }
  };

  return (
    <div className="notification-dropdown">
      {/* HEADER */}
      <div className="dropdown-header">
        <h3>🔔 Notifications</h3>
        <button
          className="close-btn"
          onClick={onClose}
          title="Close"
        >
          <FiX size={18} />
        </button>
      </div>

      {/* NOTIFICATIONS LIST */}
      <div className="notifications-list">
        {notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔔</div>
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map(notification => (
            <div
              key={notification.id}
              className={`notification-item ${!notification.read ? 'unread' : ''} ${getNotificationColor(notification)}`}
            >
              {/* NOTIFICATION CONTENT */}
              <div
                className="notification-content"
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="notification-icon-box">
                  {getNotificationIcon(notification)}
                </div>

                <div className="notification-text">
                  <h4 className="notification-title">
                    {notification.title}
                  </h4>
                  <p className="notification-message">
                    {notification.message}
                  </p>
                  <span className="notification-time">
                    {getTimeAgo(notification.timestamp)}
                  </span>
                </div>

                {!notification.read && (
                  <div className="unread-indicator"></div>
                )}
              </div>

              {/* DELETE BUTTON */}
              <button
                className="delete-notification-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNotification(notification.id);
                }}
                title="Delete"
              >
                <FiX size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* FOOTER ACTIONS */}
      {notifications.length > 0 && (
        <div className="dropdown-footer">
          <button
            className="footer-action-btn"
            onClick={() => clearRead()}
            title="Clear read notifications"
          >
            <FiCheckCircle size={14} /> Clear Read
          </button>
          <button
            className="footer-action-btn danger"
            onClick={() => clearAll()}
            title="Clear all notifications"
          >
            <FiTrash2 size={14} /> Clear All
          </button>
        </div>
      )}
    </div>
  );
}

function getTimeAgo(timestamp) {
  const now = new Date();
  const diff = now - new Date(timestamp);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return new Date(timestamp).toLocaleDateString();
}

export default NotificationIcon;
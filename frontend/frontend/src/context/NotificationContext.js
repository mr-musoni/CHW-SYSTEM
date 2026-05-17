import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load persisted notifications on mount
  useEffect(() => {
    const saved = localStorage.getItem('hl_notifications');
    console.log('📦 Loading saved notifications from localStorage:', saved ? JSON.parse(saved).length + ' items' : 'none');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setNotifications(parsed);
        setUnreadCount(parsed.filter(n => !n.read).length);
        console.log('✅ Loaded notifications:', parsed.length);
      } catch (e) {
        console.error('Failed to parse notifications:', e);
      }
    }
  }, []);

  const persist = (items) => {
    localStorage.setItem('hl_notifications', JSON.stringify(items));
  };

  /**
   * Add a notification
   * @param {object} opts
   * @param {string} opts.type  - 'referral' | 'message' | 'appointment' | 'outcome' | 'system'
   * @param {string} opts.title
   * @param {string} opts.body
   * @param {string} [opts.link]  - route to navigate on click
   * @param {string} [opts.id]    - unique source id (prevents duplicates)
   */
  const addNotification = useCallback((opts) => {
    setNotifications(prev => {
      // Prevent exact duplicates by source id
      if (opts.id && prev.some(n => n.sourceId === opts.id)) return prev;

      const newItem = {
        notifId: `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sourceId: opts.id || null,
        type: opts.type || 'system',
        title: opts.title,
        body: opts.body,
        link: opts.link || null,
        read: false,
        createdAt: new Date().toISOString(),
      };

      console.log('✅ Adding notification:', newItem);
      const updated = [newItem, ...prev].slice(0, 50); // keep latest 50
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, []);

  const markRead = useCallback((notifId) => {
    setNotifications(prev => {
      const updated = prev.map(n =>
        n.notifId === notifId ? { ...n, read: true } : n
      );
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      persist(updated);
      setUnreadCount(0);
      return updated;
    });
  }, []);

  const removeNotification = useCallback((notifId) => {
    setNotifications(prev => {
      const updated = prev.filter(n => n.notifId !== notifId);
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, []);

  const removeMessageNotification = useCallback((messageId) => {
    setNotifications(prev => {
      const updated = prev.filter(n => n.sourceId !== `msg_${messageId}`);
      persist(updated);
      setUnreadCount(updated.filter(n => !n.read).length);
      return updated;
    });
  }, []);

  /**
   * Test function - creates a test notification
   */
  const addTestNotification = useCallback(() => {
    console.log('🧪 Adding test notification');
    addNotification({
      type: 'system',
      title: '🧪 Test Notification',
      body: 'This is a test notification to verify the system is working',
      link: null,
    });
  }, [addNotification]);

  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem('hl_notifications');
  }, []);

  /**
   * Poll backend for new referrals / messages and auto-create notifications.
   * Call this from any dashboard that has the data already fetched.
   */
  const ingestReferrals = useCallback((referrals = [], userRole = 'chw', currentUserId = null, facilityId = null) => {
    console.log('🔔 ingestReferrals called:', { userRole, currentUserId, facilityId, referralsCount: referrals.length });
    console.log('📋 All referrals data:', referrals);
    
    referrals.forEach(ref => {
      console.log('Processing referral:', { 
        id: ref.referral_id,
        status: ref.status, 
        created_by: ref.created_by, 
        currentUserId, 
        facility_id: ref.facility_id,
        facilityId
      });
      
      // CHW: Create notification for all referrals (for testing, then we'll filter)
      if (userRole === 'chw') {
        console.log('✅ CHW - Creating notification for referral:', ref.referral_id);
        addNotification({
          id: `ref_${ref.referral_id}`,
          type: 'referral',
          title: '📋 Referral Update',
          body: `${ref.patient_name} - Status: ${ref.status}`,
          link: `/chw/referral/${ref.referral_id}`,
        });
      }
      // Health Worker: Create notification for new referrals
      else if (userRole === 'health_worker') {
        if (ref.status === 'sent' || ref.status === 'created') {
          console.log('✅ Health Worker - Creating notification for new referral:', ref.referral_id);
          addNotification({
            id: `ref_${ref.referral_id}`,
            type: 'referral',
            title: '📋 New Referral',
            body: `${ref.patient_name} from ${ref.chw_name || 'CHW'}`,
            link: `/health-center/dashboard`,
          });
        }
      }
      // Admin: Create notifications for all referral activities
      else if (userRole === 'admin') {
        console.log('✅ Admin - Creating notification for referral:', ref.referral_id);
        addNotification({
          id: `ref_${ref.referral_id}`,
          type: 'referral',
          title: '📋 Referral: ' + ref.status,
          body: `${ref.patient_name} → ${ref.facility_name}`,
          link: `/admin/referrals`,
        });
      }
    });
  }, [addNotification]);

  const ingestMessages = useCallback((messages = [], currentUserId) => {
    console.log('💬 ingestMessages called:', { currentUserId, messagesCount: messages.length });
    messages.forEach(msg => {
      console.log('Processing message:', { is_read: msg.is_read, receiver_id: msg.receiver_id, currentUserId });
      if (!msg.is_read && msg.receiver_id === currentUserId) {
        console.log('✅ Message notification created');
        addNotification({
          id: `msg_${msg.message_id}`,
          type: 'message',
          title: '💬 New Message',
          body: `From ${msg.sender_name}: ${msg.content?.slice(0, 60)}${msg.content?.length > 60 ? '…' : ''}`,
          link: '/messages',
        });
      }
    });
  }, [addNotification]);

  const ingestAppointments = useCallback((appointments = [], userRole = 'health_worker', facilityId = null) => {
    const today = new Date().toDateString();
    appointments.forEach(appt => {
      const apptDate = new Date(appt.appointment_date).toDateString();
      // Health workers see appointments at their facility
      if (userRole === 'health_worker' && apptDate === today && appt.status !== 'cancelled' && appt.facility_id === facilityId) {
        addNotification({
          id: `appt_${appt.appointment_id}`,
          type: 'appointment',
          title: '📅 Appointment Today',
          body: `${appt.patient_name} at ${appt.appointment_time || 'scheduled time'}`,
          link: '/health-center/appointments',
        });
      }
      // Admin sees all appointments
      else if (userRole === 'admin' && apptDate === today && appt.status !== 'cancelled') {
        addNotification({
          id: `appt_${appt.appointment_id}`,
          type: 'appointment',
          title: '📅 Appointment Today',
          body: `${appt.patient_name} at ${appt.facility_name}`,
          link: '/analytics',
        });
      }
    });
  }, [addNotification]);

  /**
   * Admin-only: New user registered
   */
  const ingestNewUser = useCallback((userRole = 'admin', newUser = null) => {
    console.log('👤 ingestNewUser called:', { userRole, newUser });
    if (userRole === 'admin' && newUser) {
      console.log('✅ New user notification created');
      addNotification({
        id: `user_${newUser.user_id}_${Date.now()}`,
        type: 'system',
        title: '👤 New User Registered',
        body: `${newUser.name} (${newUser.role}) has joined the system`
      });
    }
  }, [addNotification]);

  /**
   * Admin-only: System health alert
   */
  const ingestSystemHealth = useCallback((userRole = 'admin', status = 'healthy', message = '') => {
    if (userRole === 'admin') {
      addNotification({
        id: `health_${Date.now()}`,
        type: 'system',
        title: status === 'healthy' ? '✅ System Healthy' : '⚠️ System Alert',
        body: message || 'System status update',
        link: '/admin/dashboard',
      });
    }
  }, [addNotification]);

  // Calculate unread message count
  const unreadMessages = notifications.filter(n => n.type === 'message' && !n.read).length;
  
  // Calculate new referral count
  const newReferrals = notifications.filter(n => n.type === 'referral' && !n.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      unreadMessages,
      newReferrals,
      addNotification,
      markRead,
      markAllRead,
      removeNotification,
      removeMessageNotification,
      clearAll,
      addTestNotification,
      ingestReferrals,
      ingestMessages,
      ingestAppointments,
      ingestNewUser,
      ingestSystemHealth,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}

export default NotificationContext;
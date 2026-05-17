import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';

/* ─── tiny type → icon map ─────────────────────────────── */
const TYPE_ICON = {
  referral:    '📋',
  message:     '💬',
  appointment: '📅',
  outcome:     '✅',
  system:      '🔔',
};

const TYPE_COLOR = {
  referral:    '#3b82f6',
  message:     '#8b5cf6',
  appointment: '#f59e0b',
  outcome:     '#10b981',
  system:      '#6b7280',
};

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins  < 1)  return 'just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    removeNotification,
    clearAll,
  } = useNotifications();

  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const btnRef   = useRef(null);

  // Debug: log notifications when they change
  useEffect(() => {
    console.log('🔔 NotificationBell updated:', { 
      notificationsCount: notifications.length, 
      unreadCount: unreadCount,
      notifications: notifications.map(n => ({ title: n.title, read: n.read }))
    });
  }, [notifications, unreadCount]);

  /* close on outside click */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target) &&
        btnRef.current   && !btnRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleClickNotif = (notif) => {
    console.log('📌 Notification clicked:', { title: notif.title, link: notif.link });
    markRead(notif.notifId);
    setOpen(false);
    if (notif.link) {
      console.log('🚀 Navigating to:', notif.link);
      navigate(notif.link);
    } else {
      console.warn('⚠️ No link provided for notification:', notif.title);
    }
  };

  return (
    <>
      {/* ─── Bell Button ──────────────────────────────────── */}
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
        style={styles.bellBtn}
      >
        {/* bell SVG */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ width: 22, height: 22, display: 'block' }}
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* badge */}
        {unreadCount > 0 && (
          <span style={styles.badge}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* ripple ring when there are unread */}
        {unreadCount > 0 && <span style={styles.ring} />}
      </button>

      {/* ─── Panel ────────────────────────────────────────── */}
      {open && (
        <div ref={panelRef} style={styles.panel}>
          {/* panel header */}
          <div style={styles.panelHeader}>
            <span style={styles.panelTitle}>Notifications</span>
            <div style={styles.headerActions}>
              {unreadCount > 0 && (
                <button
                  style={styles.headerBtn}
                  onClick={markAllRead}
                  title="Mark all as read"
                >
                  ✓ All read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  style={{ ...styles.headerBtn, color: '#ef4444' }}
                  onClick={clearAll}
                  title="Clear all"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* list */}
          <div style={styles.list}>
            {notifications.length === 0 ? (
              <div style={styles.empty}>
                <span style={{ fontSize: 36 }}>🔔</span>
                <p style={{ margin: '8px 0 0', color: '#9ca3af', fontSize: 13 }}>
                  No notifications yet
                </p>
              </div>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.notifId}
                  style={{
                    ...styles.item,
                    background: notif.read ? 'transparent' : 'rgba(59,130,246,0.06)',
                    borderLeft: `3px solid ${notif.read ? 'transparent' : TYPE_COLOR[notif.type] || '#3b82f6'}`,
                    cursor: notif.link ? 'pointer' : 'default',
                  }}
                  onClick={() => {
                    if (notif.link) handleClickNotif(notif);
                  }}
                  onMouseEnter={(e) => {
                    if (notif.link) {
                      e.currentTarget.style.background = notif.read ? '#f3f4f6' : 'rgba(59,130,246,0.12)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = notif.read ? 'transparent' : 'rgba(59,130,246,0.06)';
                  }}
                >
                  {/* icon */}
                  <div
                    style={{
                      ...styles.itemIcon,
                      background: `${TYPE_COLOR[notif.type] || '#6b7280'}18`,
                    }}
                  >
                    <span style={{ fontSize: 16 }}>
                      {TYPE_ICON[notif.type] || '🔔'}
                    </span>
                  </div>

                  {/* text */}
                  <div
                    style={styles.itemBody}
                  >
                    <p style={styles.itemTitle}>{notif.title}</p>
                    <p style={styles.itemText}>{notif.body}</p>
                    <p style={styles.itemTime}>{timeAgo(notif.createdAt)}</p>
                  </div>

                  {/* dismiss */}
                  <button
                    style={styles.dismissBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeNotification(notif.notifId);
                    }}
                    title="Dismiss"
                  >
                    ✕
                  </button>

                  {/* unread dot */}
                  {!notif.read && <span style={styles.unreadDot} />}
                </div>
              ))
            )}
          </div>

          {/* footer */}
          {notifications.length > 5 && (
            <div style={styles.panelFooter}>
              <span style={{ color: '#9ca3af', fontSize: 12 }}>
                {notifications.length} total · {unreadCount} unread
              </span>
            </div>
          )}
        </div>
      )}

      {/* keyframes injected once */}
      <style>{`
        @keyframes hl-ring-pulse {
          0%   { transform: scale(1);   opacity: 0.6; }
          100% { transform: scale(2.2); opacity: 0;   }
        }
        @keyframes hl-panel-in {
          from { opacity: 0; transform: translateY(-8px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1);     }
        }
      `}</style>
    </>
  );
}

/* ─── Styles ─────────────────────────────────────────────── */
const styles = {
  bellBtn: {
    position: 'relative',
    display:  'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width:  40,
    height: 40,
    border: 'none',
    borderRadius: '50%',
    background: 'transparent',
    cursor: 'pointer',
    color: '#374151',
    transition: 'background 0.15s',
    flexShrink: 0,
  },
  badge: {
    position:   'absolute',
    top:         2,
    right:       2,
    minWidth:   18,
    height:     18,
    padding:    '0 4px',
    borderRadius: 9,
    background: '#ef4444',
    color:      '#fff',
    fontSize:   10,
    fontWeight: 700,
    lineHeight: '18px',
    textAlign:  'center',
    boxShadow:  '0 0 0 2px #fff',
    pointerEvents: 'none',
  },
  ring: {
    position:   'absolute',
    top:         2,
    right:       2,
    width:      18,
    height:     18,
    borderRadius: '50%',
    border:     '2px solid #ef4444',
    animation:  'hl-ring-pulse 1.6s ease-out infinite',
    pointerEvents: 'none',
  },

  /* panel */
  panel: {
    position:   'absolute',
    top:        'calc(100% + 8px)',
    right:       0,
    width:       360,
    maxHeight:   480,
    background: '#ffffff',
    borderRadius: 14,
    boxShadow:  '0 8px 32px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.08)',
    zIndex:      9999,
    display:    'flex',
    flexDirection: 'column',
    overflow:   'hidden',
    animation:  'hl-panel-in 0.18s ease',
    border:     '1px solid rgba(0,0,0,0.07)',
  },
  panelHeader: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '14px 16px 10px',
    borderBottom:   '1px solid #f3f4f6',
    flexShrink:      0,
  },
  panelTitle: {
    fontSize:   15,
    fontWeight: 700,
    color:      '#111827',
  },
  headerActions: {
    display: 'flex',
    gap:      8,
  },
  headerBtn: {
    background: 'none',
    border:     'none',
    cursor:     'pointer',
    fontSize:   12,
    fontWeight: 600,
    color:      '#3b82f6',
    padding:    '2px 6px',
    borderRadius: 6,
  },

  /* list */
  list: {
    overflowY: 'auto',
    flex:       1,
  },
  empty: {
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    padding:        '40px 20px',
  },

  /* item */
  item: {
    display:    'flex',
    alignItems: 'flex-start',
    gap:         10,
    padding:    '12px 14px',
    cursor:     'pointer',
    transition: 'background 0.12s',
    position:   'relative',
    borderBottom: '1px solid #f9fafb',
  },
  itemIcon: {
    width:          36,
    height:         36,
    borderRadius:   10,
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:      0,
  },
  itemBody: {
    flex:    1,
    minWidth: 0,
  },
  itemTitle: {
    margin:     0,
    fontSize:   13,
    fontWeight: 600,
    color:      '#111827',
    whiteSpace: 'nowrap',
    overflow:   'hidden',
    textOverflow: 'ellipsis',
  },
  itemText: {
    margin:   '2px 0 4px',
    fontSize: 12,
    color:    '#6b7280',
    lineHeight: 1.4,
    display:    '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  itemTime: {
    margin:   0,
    fontSize: 11,
    color:    '#9ca3af',
  },
  dismissBtn: {
    background:  'none',
    border:      'none',
    cursor:      'pointer',
    color:       '#d1d5db',
    fontSize:    12,
    padding:    '2px 4px',
    borderRadius: 4,
    flexShrink:   0,
    alignSelf:   'center',
    lineHeight:   1,
  },
  unreadDot: {
    position:   'absolute',
    top:         14,
    right:       38,
    width:        7,
    height:       7,
    borderRadius: '50%',
    background:  '#3b82f6',
  },

  panelFooter: {
    padding:    '8px 16px',
    borderTop:  '1px solid #f3f4f6',
    flexShrink:  0,
    textAlign:  'center',
  },
};
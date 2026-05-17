import React from 'react';

/**
 * NavBadge - Red notification badge for nav links
 * Usage: <NavBadge count={5} />
 */
export function NavBadge({ count }) {
  if (!count || count <= 0) return null;
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#ef4444',
      color: 'white',
      fontSize: count > 9 ? '0.6rem' : '0.7rem',
      fontWeight: 700,
      lineHeight: 1,
      minWidth: count > 9 ? '20px' : '18px',
      height: '18px',
      borderRadius: '9px',
      padding: '0 5px',
      marginLeft: '6px',
      verticalAlign: 'middle',
      boxShadow: '0 1px 4px rgba(239,68,68,0.4)',
      animation: 'badgePulse 2s ease-in-out infinite',
    }}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

/**
 * Example Sidebar/Navbar integration:
 *
 * import { useNotifications } from '../context/NotificationContext';
 * import { NavBadge } from '../components/NavBadge';
 *
 * function Sidebar() {
 *   const { unreadMessages, newReferrals } = useNotifications();
 *   return (
 *     <nav>
 *       <NavLink to="/messages">Messages <NavBadge count={unreadMessages} /></NavLink>
 *       <NavLink to="/chw/dashboard">Referrals <NavBadge count={newReferrals} /></NavLink>
 *     </nav>
 *   );
 * }
 */

export default NavBadge;
import React from 'react';
import '../styles/NavBadge.css';

function NavBadge({ count = 0 }) {
  if (!count || count <= 0) return null;

  return (
    <span className="nav-badge">
      {count > 99 ? '99+' : count}
    </span>
  );
}

export default NavBadge;

import React from 'react';
import Sidebar from './Sidebar';
import NotificationBell from './NotificationBell';
import '../styles/MainLayout.css';

function MainLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'relative' }} className="notification-bell-container">
          <NotificationBell />
        </div>
        {children}
      </main>
    </div>
  );
}

export default MainLayout;
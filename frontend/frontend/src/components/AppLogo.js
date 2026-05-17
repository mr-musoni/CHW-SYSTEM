import React from 'react';
import '../styles/AppLogo.css';

/**
 * AppLogo Component
 * @param {string} size - 'sm' | 'md' | 'lg' (default: 'md')
 * @param {string} variant - 'icon' | 'full' (default: 'full')
 * @param {string} theme - 'light' | 'dark' (default: 'light')
 */
function AppLogo({ size = 'md', variant = 'full', theme = 'light' }) {
  const sizeClass = `logo-${size}`;
  const themeClass = `theme-${theme}`;
  const variantClass = `variant-${variant}`;

  return (
    <div className={`app-logo ${sizeClass} ${themeClass} ${variantClass}`}>
      <img 
        src="/chw.jpg" 
        alt="CHW Health Platform Logo" 
        className="logo-image"
      />
      {variant === 'full' && (
        <div className="logo-text">
          <h2 className="logo-title">CHW Health Platform</h2>
          <p className="logo-subtitle">Community Health Workers System</p>
        </div>
      )}
    </div>
  );
}

export default AppLogo;

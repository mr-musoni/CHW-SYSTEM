import React from 'react';

/**
 * AppLogo - HealthLink Rwanda redesigned logo
 * Props:
 *   size: 'sm' | 'md' | 'lg' (default 'md')
 *   variant: 'full' | 'icon' (default 'full')
 *   theme: 'light' | 'dark' (default 'light')
 */
function AppLogo({ size = 'md', variant = 'full', theme = 'light' }) {
  const sizes = {
    sm: { icon: 28, titleSize: '0.9rem', subtitleSize: '0.6rem', gap: 8 },
    md: { icon: 38, titleSize: '1.15rem', subtitleSize: '0.68rem', gap: 10 },
    lg: { icon: 52, titleSize: '1.5rem', subtitleSize: '0.8rem', gap: 12 },
  };

  const s = sizes[size] || sizes.md;
  const isDark = theme === 'dark';
  const titleColor = isDark ? '#ffffff' : '#111827';
  const subtitleColor = isDark ? 'rgba(255,255,255,0.6)' : '#6b7280';
  const accentColor = '#10b981'; // emerald green — Rwanda health
  const primaryColor = '#1d4ed8'; // deep blue

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: s.gap,
      userSelect: 'none',
    }}>
      {/* SVG Icon Mark */}
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
      >
        {/* Background circle */}
        <circle cx="24" cy="24" r="24" fill={primaryColor} />

        {/* Subtle inner ring */}
        <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

        {/* Cross symbol (health) */}
        <rect x="20" y="11" width="8" height="26" rx="3" fill="white" />
        <rect x="11" y="20" width="26" height="8" rx="3" fill="white" />

        {/* Green pulse dot — life/connection */}
        <circle cx="35" cy="13" r="5" fill={accentColor} />
        <circle cx="35" cy="13" r="3" fill="white" opacity="0.9" />

        {/* Small heartbeat line */}
        <path
          d="M8 30 L11 30 L13 26 L15 34 L17 28 L19 30 L22 30"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {variant === 'full' && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span style={{
            fontSize: s.titleSize,
            fontWeight: 800,
            color: titleColor,
            letterSpacing: '-0.02em',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            Health<span style={{ color: accentColor }}>Link</span>
          </span>
          <span style={{
            fontSize: s.subtitleSize,
            color: subtitleColor,
            fontWeight: 500,
            fontFamily: "'Inter', system-ui, sans-serif",
            marginTop: '2px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}>
            Rwanda · Ministry of Health
          </span>
        </div>
      )}
    </div>
  );
}

export default AppLogo;

/*
 * USAGE EXAMPLES:
 *
 * // In Login.js sidebar — replace <img src="/chw.jpg" />
 * import AppLogo from '../components/AppLogo';
 * <AppLogo size="lg" variant="full" theme="light" />
 *
 * // In navbar (dark background)
 * <AppLogo size="md" variant="full" theme="dark" />
 *
 * // Icon only (favicon-style)
 * <AppLogo size="sm" variant="icon" />
 *
 * ADD THIS CSS GLOBALLY for badge pulse animation:
 * @keyframes badgePulse {
 *   0%, 100% { opacity: 1; }
 *   50% { opacity: 0.75; }
 * }
 */
import React from 'react';
import { 
  Play, 
  Bookmark, 
  Settings, 
  LogOut, 
  LogIn, 
  Sun, 
  Moon, 
  ShieldAlert, 
  Video 
} from 'lucide-react';

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  theme, 
  toggleTheme, 
  user, 
  onLogout, 
  onOpenLogin 
}) {
  return (
    <aside className="glass-panel" style={styles.sidebar}>
      {/* Brand logo */}
      <div style={styles.logoContainer}>
        <div style={styles.logoIconBg}>
          <ShieldAlert size={22} color="#ffffff" />
        </div>
        <div style={styles.logoTextContainer}>
          <span style={styles.logoTitle}>EduShield</span>
          <span style={styles.logoSubtitle}>Learning Portal</span>
        </div>
      </div>

      {/* Navigation Items */}
      <nav style={styles.nav}>
        <button
          style={{
            ...styles.navItem,
            ...(currentTab === 'dashboard' ? styles.activeNavItem : {}),
          }}
          onClick={() => setCurrentTab('dashboard')}
        >
          <Video size={20} />
          <span style={styles.navLabel}>Course Catalog</span>
        </button>

        <button
          style={{
            ...styles.navItem,
            ...(currentTab === 'bookmarks' ? styles.activeNavItem : {}),
          }}
          onClick={() => setCurrentTab('bookmarks')}
        >
          <Bookmark size={20} />
          <span style={styles.navLabel}>My Bookmarks</span>
        </button>

        <button
          style={{
            ...styles.navItem,
            ...(currentTab === 'settings' ? styles.activeNavItem : {}),
          }}
          onClick={() => setCurrentTab('settings')}
        >
          <Settings size={20} />
          <span style={styles.navLabel}>Security Info</span>
        </button>
      </nav>

      {/* Sidebar Footer (Theme toggle and Auth profile) */}
      <div style={styles.footer}>
        {/* Theme Toggle */}
        <button style={styles.themeToggle} onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun size={18} color="#f59e0b" />
              <span style={styles.footerLabel}>Light Mode</span>
            </>
          ) : (
            <>
              <Moon size={18} color="#6366f1" />
              <span style={styles.footerLabel}>Dark Mode</span>
            </>
          )}
        </button>

        <div style={styles.divider}></div>

        {/* User profile action */}
        {user ? (
          <div style={styles.profileContainer}>
            <div style={styles.avatar}>
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div style={styles.profileInfo}>
              <span style={styles.profileName}>{user.name}</span>
              <span style={styles.profileEmail}>{user.email}</span>
            </div>
            <button style={styles.logoutBtn} onClick={onLogout} title="Log Out">
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button className="btn-primary" style={styles.loginBtn} onClick={onOpenLogin}>
            <LogIn size={18} />
            <span style={styles.footerLabel}>Sign In</span>
          </button>
        )}
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    position: 'fixed',
    top: '16px',
    left: '16px',
    bottom: '16px',
    width: '240px',
    borderRadius: '16px',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.5rem 1rem',
    zIndex: 99,
    border: '1px solid var(--border)',
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '2.5rem',
    paddingLeft: '0.5rem',
  },
  logoIconBg: {
    backgroundColor: 'var(--primary)',
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px var(--primary-glow)',
  },
  logoTextContainer: {
    display: 'flex',
    flexDirection: 'column',
  },
  logoTitle: {
    fontSize: '1.15rem',
    fontWeight: '700',
    fontFamily: 'var(--font-heading)',
    lineHeight: 1.1,
  },
  logoSubtitle: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: '500',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    flex: 1,
  },
  navItem: {
    width: '100%',
    padding: '0.85rem 1rem',
    borderRadius: '10px',
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    justifyContent: 'flex-start',
    gap: '1rem',
    fontSize: '0.95rem',
    fontWeight: '500',
    transition: 'all 0.2s',
  },
  activeNavItem: {
    background: 'var(--primary-glow)',
    color: 'var(--primary)',
    borderLeft: '3px solid var(--primary)',
    borderRadius: '10px',
    paddingLeft: 'calc(1rem - 3px)',
  },
  navLabel: {
    whiteSpace: 'nowrap',
  },
  footer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginTop: 'auto',
  },
  themeToggle: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    padding: '0.5rem',
    borderRadius: '8px',
    width: '100%',
    justifyContent: 'flex-start',
    gap: '1rem',
    fontSize: '0.9rem',
    fontWeight: '500',
  },
  footerLabel: {
    fontSize: '0.9rem',
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border)',
    width: '100%',
  },
  profileContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.25rem',
  },
  avatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '0.95rem',
  },
  profileInfo: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  profileName: {
    fontSize: '0.85rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  profileEmail: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    padding: '0.25rem',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtn: {
    width: '100%',
    padding: '0.75rem',
  },
};

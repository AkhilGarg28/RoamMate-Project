import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import ProUpgradeModal from './ProUpgradeModal';

export default function Navbar() {
  const { user, logoutUser } = useUser();
  const location = useLocation();
  
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [showPro, setShowPro] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  
  const [language, setLanguage] = useState(localStorage.getItem('i18nextLng') || 'en');
  
  const dropdownRef = useRef(null);

  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname);
    setShowMobileMenu(false);
    setShowDropdown(false);
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLanguageToggle = (lang) => {
    setLanguage(lang);
    localStorage.setItem('i18nextLng', lang);
    // if i18next is configured globally:
    // i18next.changeLanguage(lang);
  };

  const navLinkClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link';

  const bottomTabClass = ({ isActive }) =>
    isActive ? 'bottom-tab active' : 'bottom-tab';

  return (
    <>
      <style>{`
        .global-navbar {
          position: sticky;
          top: 0.65rem;
          z-index: var(--z-navbar, 1000);
          margin: 0.65rem auto 0;
          width: min(1280px, calc(100% - 1.5rem));
          padding: 0.55rem 0.7rem 0.55rem 1.35rem;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          border-radius: 999px;
          border: 1px solid transparent;
          background: transparent;
          transition: background 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease;
        }

        .global-navbar.scrolled {
          background: rgba(10, 17, 28, 0.7);
          border-color: var(--glass-border);
          backdrop-filter: blur(22px) saturate(1.3);
          -webkit-backdrop-filter: blur(22px) saturate(1.3);
          box-shadow: 0 24px 56px rgba(0, 0, 0, 0.45), var(--glass-highlight);
        }

        [data-theme='light'] .global-navbar.scrolled {
          background: rgba(255, 253, 248, 0.82);
          box-shadow: 0 24px 48px rgba(58, 42, 18, 0.18), var(--glass-highlight);
        }

        .nav-left {
          display: flex;
          align-items: center;
          gap: 2rem;
          min-width: 0;
        }

        .brand-logo {
          font-family: var(--font-display);
          font-style: italic;
          font-size: 1.55rem;
          font-weight: 600;
          letter-spacing: -0.01em;
          text-decoration: none;
          background: linear-gradient(100deg, var(--sand-50) 30%, var(--amber) 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          color: transparent;
          transition: transform 0.35s var(--ease-out-expo);
        }

        [data-theme='light'] .global-navbar.scrolled .brand-logo {
          background: linear-gradient(100deg, #101826 35%, #e85d3d 100%);
          -webkit-background-clip: text;
          background-clip: text;
        }

        .brand-logo:hover {
          transform: translateY(-1px) scale(1.02);
        }

        .nav-desktop-links {
          display: flex;
          align-items: center;
          gap: 0.3rem;
        }

        .global-navbar .nav-link {
          text-decoration: none;
          color: var(--on-surface-variant);
          font-weight: 600;
          font-size: 0.9rem;
          transition: color 0.25s ease, background 0.25s ease;
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.5rem 0.85rem;
          border-radius: 999px;
          position: relative;
          white-space: nowrap;
        }

        .global-navbar .nav-link:hover {
          color: var(--on-surface);
          background: var(--hover-bg);
        }

        .global-navbar .nav-link.active {
          color: var(--amber);
          background: rgba(255, 178, 94, 0.12);
        }

        [data-theme='light'] .global-navbar .nav-link.active {
          color: #c74327;
          background: rgba(232, 93, 61, 0.12);
        }

        .nav-right {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex-shrink: 0;
        }

        .language-toggle {
          display: flex;
          gap: 0.5rem;
          color: var(--on-surface-variant);
          font-size: 0.88rem;
          font-weight: 600;
        }

        .lang-btn {
          background: none;
          border: none;
          color: inherit;
          cursor: pointer;
          padding: 0.2rem 0.3rem;
          border-radius: 8px;
          transition: color 0.2s ease;
        }

        .lang-btn:hover {
          color: var(--on-surface);
        }

        .lang-btn.active {
          color: var(--amber);
          font-weight: 800;
        }

        .user-dropdown-container {
          position: relative;
        }

        .user-avatar-btn {
          background: none;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0;
        }

        .user-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid rgba(255, 178, 94, 0.55);
          transition: transform 0.3s var(--ease-out-expo), box-shadow 0.3s ease;
        }

        .user-avatar-btn:hover .user-avatar {
          transform: scale(1.06);
          box-shadow: 0 0 0 4px rgba(255, 122, 89, 0.2);
        }

        .pro-badge {
          background: var(--sunset-gradient);
          color: #2a1206;
          font-size: 0.6rem;
          padding: 0.14rem 0.45rem;
          border-radius: 999px;
          font-weight: 800;
          letter-spacing: 0.08em;
        }

        .dropdown-menu {
          position: absolute;
          top: calc(100% + 0.7rem);
          right: 0;
          width: 240px;
          background: rgba(10, 17, 28, 0.92);
          backdrop-filter: blur(24px) saturate(1.3);
          -webkit-backdrop-filter: blur(24px) saturate(1.3);
          border: 1px solid var(--glass-border);
          border-radius: 22px;
          box-shadow: var(--shadow-xl);
          padding: 0.5rem;
          display: flex;
          flex-direction: column;
          animation: atlas-dropdown-in 0.35s var(--ease-out-expo);
        }

        [data-theme='light'] .dropdown-menu {
          background: rgba(255, 253, 248, 0.96);
        }

        .dropdown-item {
          padding: 0.68rem 0.85rem;
          color: var(--on-surface);
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.7rem;
          background: none;
          border: none;
          border-radius: 14px;
          width: 100%;
          text-align: left;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.25s var(--ease-out-expo);
        }

        .dropdown-item:hover {
          background: var(--hover-bg);
          transform: translateX(2px);
        }

        .dropdown-divider {
          height: 1px;
          background: var(--glass-border);
          margin: 0.45rem 0.4rem;
        }

        .hamburger-menu {
          display: none;
          background: var(--glass-bg);
          border: 1px solid var(--glass-border);
          color: var(--on-surface);
          width: 42px;
          height: 42px;
          border-radius: 50%;
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }

        .mobile-bottom-nav {
          display: none;
          position: fixed;
          bottom: calc(0.85rem + env(safe-area-inset-bottom, 0px));
          left: 50%;
          transform: translateX(-50%);
          width: min(430px, calc(100% - 1.5rem));
          padding: 0.45rem 0.5rem;
          background: rgba(10, 17, 28, 0.74);
          backdrop-filter: blur(22px) saturate(1.3);
          -webkit-backdrop-filter: blur(22px) saturate(1.3);
          border: 1px solid var(--glass-border);
          border-radius: 28px;
          box-shadow: 0 24px 56px rgba(0, 0, 0, 0.55), var(--glass-highlight);
          z-index: var(--z-navbar, 1000);
        }

        [data-theme='light'] .mobile-bottom-nav {
          background: rgba(255, 253, 248, 0.85);
        }

        .bottom-tab {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--on-surface-variant);
          text-decoration: none;
          gap: 0.25rem;
          position: relative;
          padding: 0.55rem 0;
          border-radius: 20px;
          transition: color 0.25s ease, background 0.25s ease;
        }

        .bottom-tab.active {
          color: #2a1206;
          background: var(--sunset-gradient);
          box-shadow: 0 8px 24px rgba(255, 122, 89, 0.38);
        }

        @media (max-width: 768px) {
          .nav-desktop-links, .desktop-only {
            display: none;
          }
          .hamburger-menu {
            display: flex;
          }
          .mobile-bottom-nav {
            display: flex;
          }
          .global-navbar {
            padding-left: 1.05rem;
          }
        }
`}</style>

      <nav className={`global-navbar ${isScrolled ? 'scrolled' : ''}`}>
        <div className="nav-left">
          <NavLink to="/" className="brand-logo">RoamMate</NavLink>
          
          <div className="nav-desktop-links">
            <NavLink to="/discover" className={navLinkClass}>Discover</NavLink>
            <NavLink to="/experiences" className={navLinkClass}>Experiences</NavLink>
            
            {user && (
              <>
                <NavLink to="/plan" className={navLinkClass}>
                  AI Planner <span style={{fontSize: '0.8rem'}}>✦</span>
                </NavLink>
                <NavLink to="/dashboard" className={navLinkClass}>My Trips</NavLink>
              </>
            )}
          </div>
        </div>

        <div className="nav-right">
          <div className="language-toggle desktop-only">
            <button 
              className={`lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => handleLanguageToggle('en')}
            >
              EN
            </button>
            |
            <button 
              className={`lang-btn ${language === 'hi' ? 'active' : ''}`}
              onClick={() => handleLanguageToggle('hi')}
            >
              हिं
            </button>
          </div>

          <div className="theme-toggle">
            {/* Theme toggle goes here if needed */}
          </div>

          {user && (
            <div className="notifications-bell">
               <span className="material-symbols-outlined" style={{color: 'var(--on-surface-variant)', cursor: 'pointer', fontSize: '1.4rem'}}>notifications</span>
            </div>
          )}

          {user ? (
            <div className="user-dropdown-container" ref={dropdownRef}>
              <button className="user-avatar-btn" onClick={() => setShowDropdown(!showDropdown)}>
                <img 
                  src={user.profilePhoto || `https://ui-avatars.com/api/?name=${user.username}`} 
                  alt="Avatar" 
                  className="user-avatar"
                />
                {user.isPro && <span className="pro-badge">PRO</span>}
              </button>

              {showDropdown && (
                <div className="dropdown-menu">
                  <NavLink to={`/user/${user.id || user._id}`} className="dropdown-item">
                    <span>👤</span> Profile
                  </NavLink>
                  <NavLink to="/passport" className="dropdown-item">
                    <span>🗺️</span> Travel Passport
                  </NavLink>
                  <NavLink to="/quiz" className="dropdown-item">
                    <span>🧬</span> My Travel DNA
                  </NavLink>
                  <NavLink to="/edit-profile?tab=verify" className="dropdown-item">
                    <span>✅</span> Verify Identity
                  </NavLink>
                  
                  <div className="dropdown-divider"></div>

                  {user.isPro ? (
                    <NavLink to="/analytics" className="dropdown-item">
                      <span>📊</span> Trip Analytics
                    </NavLink>
                  ) : (
                    <button className="dropdown-item" onClick={() => setShowPro(true)}>
                      <span>💎</span> Upgrade to Pro
                    </button>
                  )}

                  <div className="dropdown-divider"></div>
                  
                  <button className="dropdown-item" onClick={logoutUser}>
                    <span>🚪</span> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
             <NavLink to="/login" className="nav-link" style={{fontWeight: 600}}>Log In</NavLink>
          )}

          <button className="hamburger-menu" onClick={() => setShowMobileMenu(!showMobileMenu)}>
             <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
      </nav>

      {/* MOBILE BOTTOM NAV */}
      <div className="mobile-bottom-nav">
         <NavLink to="/discover" className={bottomTabClass}>
            <span className="material-symbols-outlined">home</span>
         </NavLink>
         {user && (
           <NavLink to="/plan" className={bottomTabClass}>
              <span className="material-symbols-outlined">auto_awesome</span>
           </NavLink>
         )}
         <NavLink to="/experiences" className={bottomTabClass}>
            <span className="material-symbols-outlined">public</span>
         </NavLink>
         {user && (
           <NavLink to="/dashboard" className={bottomTabClass}>
              <span className="material-symbols-outlined">luggage</span>
           </NavLink>
         )}
         {user && (
           <NavLink to={`/user/${user.id || user._id}`} className={bottomTabClass}>
              <span className="material-symbols-outlined">person</span>
           </NavLink>
         )}
      </div>

      <ProUpgradeModal open={showPro} onClose={() => setShowPro(false)} />
    </>
  );
}

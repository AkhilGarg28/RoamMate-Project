import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
// import { useTheme } from '../context/ThemeContext'; // assuming theme toggle is handled elsewhere or we include a basic one
import ProUpgradeModal from './ProUpgradeModal';
// i18next would normally be imported, if available. We will mock the language click behavior or try to use a global if available
// import i18next from 'i18next';

export default function Navbar() {
  const { user, logoutUser } = useUser();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showPro, setShowPro] = useState(false);
  
  const [language, setLanguage] = useState(localStorage.getItem('i18nextLng') || 'en');
  
  const dropdownRef = useRef(null);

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

  // Close menus on route change
  useEffect(() => {
    setShowMobileMenu(false);
    setShowDropdown(false);
  }, [location]);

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
        :root {
          --color-text-primary: var(--text-color, #ffffff);
          --color-text-secondary: var(--text-muted, #9ca3af);
          --color-bg-navbar: var(--surface-bg, #111827);
          --color-primary: var(--primary-color, #3b82f6);
          --color-border: var(--border-color, #374151);
        }
        
        .global-navbar {
          background-color: var(--color-bg-navbar);
          border-bottom: 1px solid var(--color-border);
          padding: 0 1.5rem;
          height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 50;
        }

        .nav-left {
          display: flex;
          align-items: center;
          gap: 2rem;
        }

        .brand-logo {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--color-primary);
          text-decoration: none;
        }

        .nav-desktop-links {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }

        .nav-link {
          text-decoration: none;
          color: var(--color-text-secondary);
          font-weight: 400;
          font-size: 0.95rem;
          transition: color 0.2s;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          border-bottom: 2px solid transparent;
          padding-bottom: 0.2rem;
        }

        .nav-link:hover {
          color: var(--color-text-primary);
        }

        .nav-link.active {
          color: var(--color-text-primary);
          font-weight: 500;
          border-bottom: 2px solid var(--color-primary);
        }

        .nav-right {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }

        .language-toggle {
          display: flex;
          gap: 0.5rem;
          color: var(--color-text-secondary);
          font-size: 0.9rem;
        }
        
        .lang-btn {
          background: none;
          border: none;
          color: inherit;
          cursor: pointer;
          padding: 0;
        }
        
        .lang-btn.active {
          color: var(--color-text-primary);
          font-weight: bold;
          text-decoration: underline;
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
        }

        .user-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid var(--color-border);
        }
        
        .pro-badge {
          background: linear-gradient(135deg, #F59E0B, #EF4444);
          color: #fff;
          font-size: 0.6rem;
          padding: 0.1rem 0.4rem;
          border-radius: 4px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .dropdown-menu {
          position: absolute;
          top: 120%;
          right: 0;
          width: 220px;
          background: var(--color-bg-navbar);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          padding: 0.5rem 0;
          display: flex;
          flex-direction: column;
        }

        .dropdown-item {
          padding: 0.75rem 1rem;
          color: var(--color-text-primary);
          text-decoration: none;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: none;
          border: none;
          width: 100%;
          text-align: left;
          cursor: pointer;
        }

        .dropdown-item:hover {
          background-color: var(--color-border);
        }

        .dropdown-divider {
          height: 1px;
          background-color: var(--color-border);
          margin: 0.5rem 0;
        }

        .hamburger-menu {
          display: none;
          background: none;
          border: none;
          color: var(--color-text-primary);
          font-size: 1.5rem;
          cursor: pointer;
        }

        .mobile-bottom-nav {
          display: none;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          height: 65px;
          background: var(--color-bg-navbar);
          border-top: 1px solid var(--color-border);
          z-index: 50;
        }

        .bottom-tab {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--color-text-secondary);
          text-decoration: none;
          gap: 0.25rem;
          position: relative;
        }

        .bottom-tab.active {
          color: var(--color-primary);
        }

        .bottom-tab.active::after {
          content: '';
          position: absolute;
          bottom: 6px;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--color-primary);
        }

        @media (max-width: 768px) {
          .nav-desktop-links, .desktop-only {
            display: none;
          }
          .hamburger-menu {
            display: block;
          }
          .mobile-bottom-nav {
            display: flex;
          }
        }
      `}</style>

      <nav className="global-navbar">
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
               <span className="material-symbols-outlined" style={{color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '1.4rem'}}>notifications</span>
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

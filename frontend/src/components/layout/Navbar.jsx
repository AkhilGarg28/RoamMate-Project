import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('roammate_theme') || 'system');
  const navigate = useNavigate();

  // Handle Scroll transparency
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle Theme Logic
  useEffect(() => {
    localStorage.setItem('roammate_theme', theme);
    const applyTheme = () => {
      if (theme === 'system') {
        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      } else {
        document.documentElement.setAttribute('data-theme', theme);
      }
    };

    applyTheme(); // apply immediately

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    mql.addEventListener('change', applyTheme);
    return () => mql.removeEventListener('change', applyTheme);
  }, [theme]);

  const cycleTheme = () => {
    if (theme === 'system') setTheme('light');
    else if (theme === 'light') setTheme('dark');
    else setTheme('system');
  };

  return (
    <nav className={`lp-navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="lp-nav-container">
        {/* Brand Logo */}
        <Link to="/" className="lp-logo">RoamMate</Link>

        {/* Right Side Controls */}
        <div className="lp-nav-actions">
          
          {/* Theme Switcher */}
          <button 
            className="lp-theme-toggle" 
            onClick={cycleTheme} 
            aria-label="Toggle Theme"
            title={`Theme: ${theme}`}
          >
            {theme === 'system' && <span className="material-symbols-outlined">brightness_medium</span>}
            {theme === 'light' && <span className="material-symbols-outlined">light_mode</span>}
            {theme === 'dark' && <span className="material-symbols-outlined">dark_mode</span>}
          </button>

          {/* Auth Routing Buttons */}
          <Link to="/login" className="lp-btn-login">Log In</Link>
          <button 
            onClick={() => navigate('/login')} 
            className="lp-btn-signup"
          >
            Sign Up
          </button>
        </div>
      </div>
    </nav>
  );
}

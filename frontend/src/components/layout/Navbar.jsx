import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();

  // Handle Scroll transparency
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <nav className={`lp-navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="lp-nav-container">
        {/* Brand Logo */}
        <Link to="/" className="lp-logo">RoamMate</Link>

        {/* Right Side Controls */}
        <div className="lp-nav-actions">
          
          {/* Theme Switcher Toggle */}
          <div 
            className={`lp-theme-switch ${resolvedTheme === 'dark' ? 'is-dark' : 'is-light'}`}
            onClick={toggleTheme}
            role="checkbox"
            aria-checked={resolvedTheme === 'dark'}
            tabIndex={0}
            aria-label="Toggle Theme Switch"
            title={`Switch to ${resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleTheme();
              }
            }}
          >
            <div className="lp-theme-switch-track">
              <span className="material-symbols-outlined icon-sun">light_mode</span>
              <span className="material-symbols-outlined icon-moon">dark_mode</span>
            </div>
            <div className="lp-theme-switch-thumb">
              <span className="material-symbols-outlined">
                {resolvedTheme === 'dark' ? 'dark_mode' : 'light_mode'}
              </span>
            </div>
          </div>

          {/* Auth Routing Buttons */}
          <Link to="/login" className="lp-btn-login">Log In</Link>
          <button 
            onClick={() => navigate('/signup')} 
            className="lp-btn-signup"
          >
            Sign Up
          </button>
        </div>
      </div>
    </nav>
  );
}

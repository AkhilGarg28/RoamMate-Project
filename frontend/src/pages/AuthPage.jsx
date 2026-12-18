import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import './AuthPage.css';
import { API_BASE_URL, GOOGLE_CLIENT_ID } from '../config';

const API_URL = `${API_BASE_URL}/api/auth`;

// Load the Google Identity Services script once, shared across mounts.
let googleScriptPromise = null;
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { googleScriptPromise = null; reject(new Error('Failed to load Google sign-in')); };
      document.head.appendChild(script);
    });
  }
  return googleScriptPromise;
}

export default function AuthPage({ onLogin }) {
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(location.pathname !== '/signup');
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { theme, resolvedTheme, themeLabel, cycleTheme } = useTheme();
  const googleButtonRef = useRef(null);

  // Exchange the Google ID token for a RoamMate session.
  const handleGoogleCredential = useCallback(async (response) => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/google`, { credential: response.credential });
      onLogin(res.data.user, res.data.token);
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to server. Is the backend running?');
      } else {
        setError(err.response?.data?.error || 'Google sign-in failed');
      }
    } finally {
      setLoading(false);
    }
  }, [onLogin]);

  // Render the official Google button when a client ID is configured.
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButtonRef.current) return undefined;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !googleButtonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCredential,
        });
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: isLogin ? 'signin_with' : 'signup_with',
          shape: 'pill',
          width: 320,
        });
      })
      .catch(() => { if (!cancelled) setError('Could not load Google sign-in. Check your connection.'); });
    return () => { cancelled = true; };
  }, [handleGoogleCredential, isLogin, resolvedTheme]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const endpoint = isLogin ? '/login' : '/signup';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;
        
      const res = await axios.post(`${API_URL}${endpoint}`, payload);
      onLogin(res.data.user, res.data.token);
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to server. Is the backend running?');
      } else {
        setError(err.response?.data?.error || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  // Sync state if routing changes between /login and /signup
  useEffect(() => {
    setIsLogin(location.pathname !== '/signup');
  }, [location.pathname]);

  return (
    <main className="auth-main-layout">
      
      {/* Full-Screen Dynamic Background */}
      <img 
        src="/images/auth-bg.jpg" 
        alt="Epic Travel Backdrop" 
        className="auth-fullscreen-bg"
      />
      <div className="auth-fullscreen-overlay"></div>

      {/* Theme Toggle Button Top Right */}
      <div className="theme-toggle-container">
        <button className="theme-toggle-btn" onClick={cycleTheme} title={`Current: ${themeLabel}`}>
          {theme === 'system' && <span className="material-symbols-outlined">brightness_medium</span>}
          {theme === 'light' && <span className="material-symbols-outlined">light_mode</span>}
          {theme === 'dark' && <span className="material-symbols-outlined">dark_mode</span>}
        </button>
      </div>

      {/* 3D Centered Container */}
      <div className="auth-3d-wrapper">
        <div className="auth-combined-card glowing-card">
          
          {/* Left Panel: Visual Impact */}
          <div className="auth-card-visual">
            <div className="visual-content-wrapper">
              <div className="auth-tagline">RoamMate Community</div>
              <h1 className="auth-hero-title">Discover The<br/>World Together</h1>
              <p className="auth-hero-subtitle">
                Join thousands of adventurers connecting, planning, and exploring the globe.
              </p>
              
              <div className="auth-stats-container">
                <div className="stat-bubble glowing-item">
                  <div className="stat-bubble-icon">🌍</div>
                  <div className="stat-bubble-text">1.2k+ Destinations</div>
                </div>
                <div className="stat-bubble glowing-item">
                  <div className="stat-bubble-icon">✈️</div>
                  <div className="stat-bubble-text">Daily Trips</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Form Actions */}
          <div className="auth-card-form">
            <div className="form-content-wrapper">
              <div className="mobile-branding">
                <h1>RoamMate</h1>
              </div>
              
              <div className="auth-form-header">
                <h2>{isLogin ? 'Welcome Back' : 'Create an Account'}</h2>
                <p>{isLogin ? 'Enter your details to access your trips.' : 'Start your adventure with a free account.'}</p>
              </div>
              
              <form className="auth-form" onSubmit={handleSubmit}>
                {error && <div className="auth-error-message">{error}</div>}

                {!isLogin && (
                  <div className="input-group">
                    <div className="input-with-icon">
                      <span className="material-symbols-outlined input-icon">person</span>
                      <input 
                        type="text" 
                        id="username" 
                        className="auth-input glowing-input"
                        placeholder="Username"
                        value={formData.username}
                        onChange={e => setFormData({...formData, username: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                )}
                
                <div className="input-group">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">mail</span>
                    <input 
                      type="email" 
                      id="email" 
                      className="auth-input glowing-input"
                      placeholder="Email Address"
                      value={formData.email}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>
                </div>
                
                <div className="input-group">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">lock</span>
                    <input 
                      type="password" 
                      id="password" 
                      className="auth-input glowing-input"
                      placeholder="Password"
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      required
                    />
                  </div>
                  {!isLogin && <p className="input-hint">Must be at least 8 characters long.</p>}
                </div>
                
                {!isLogin && (
                  <div className="checkbox-group">
                    <input type="checkbox" id="terms" required />
                    <label htmlFor="terms">
                      I agree to the <a href="#">Terms of Service</a> & <a href="#">Privacy</a>.
                    </label>
                  </div>
                )}
                
                {/* 3D High Contrast Action Submit */}
                <button type="submit" className="auth-submit-btn glowing-btn" disabled={loading}>
                  {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
                </button>
                
                {GOOGLE_CLIENT_ID && (
                  <>
                    <div className="auth-divider">
                      <span>OR</span>
                    </div>
                    <div
                      ref={googleButtonRef}
                      className="google-signin-button"
                      style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }}
                    />
                  </>
                )}
              </form>
              
              <div className="auth-footer-toggle">
                <p>{isLogin ? "Don't have an adventure profile?" : "Already have an adventure profile?"}</p>
                <button type="button" className="auth-toggle-btn" onClick={() => setIsLogin(!isLogin)}>
                  {isLogin ? 'Sign up for free' : 'Log In to your account'}
                  <span className="toggle-arrow">→</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}

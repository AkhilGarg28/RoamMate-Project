import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import toast, { Toaster } from 'react-hot-toast';
import './AuthPage.css';

const API_URL = 'http://localhost:5000/api/auth';

export default function AuthPage({ onLogin }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(location.pathname !== '/signup');
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null); // 'google' or 'github'
  const { theme, resolvedTheme, themeLabel, cycleTheme } = useTheme();

  // Password strength meter utility
  const checkPasswordStrength = (pass) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const getStrengthLabel = (score) => {
    switch (score) {
      case 1: return { text: 'Weak', color: '#ef4444' };
      case 2: return { text: 'Medium', color: '#f59e0b' };
      case 3: return { text: 'Strong', color: '#10b981' };
      case 4: return { text: 'Very Strong', color: '#06b6d4' };
      default: return { text: '', color: 'transparent' };
    }
  };

  const strengthScore = checkPasswordStrength(formData.password);
  const strengthInfo = getStrengthLabel(strengthScore);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Field validations
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!isLogin && formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!isLogin && !formData.username.trim()) {
      setError('Username cannot be empty.');
      return;
    }

    setLoading(true);
    
    try {
      const endpoint = isLogin ? '/login' : '/signup';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;
        
      const res = await axios.post(`${API_URL}${endpoint}`, payload);
      onLogin(res.data.user, res.data.token);
      toast.success(isLogin ? 'Welcome back to RoamMate!' : 'Adventure profile created successfully!');
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to server. Is the backend running?');
      } else {
        setError(err.response?.data?.error || 'Authentication failed. Please check credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Mock OAuth Login Flow
  const handleSocialLogin = (platform) => {
    setSocialLoading(platform);
    setError('');
    
    setTimeout(async () => {
      try {
        // Create mock login payload
        const res = await axios.post(`${API_URL}/login`, {
          email: `${platform}_tester@roammate.com`,
          password: 'Password123!',
          isMock: true
        });
        
        onLogin(res.data.user, res.data.token);
        toast.success(`Logged in with ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`);
      } catch (err) {
        // If the mock user doesn't exist, register them
        try {
          const regRes = await axios.post(`${API_URL}/signup`, {
            username: `${platform}_adventurer`,
            email: `${platform}_tester@roammate.com`,
            password: 'Password123!',
            isMock: true
          });
          onLogin(regRes.data.user, regRes.data.token);
          toast.success(`Profile created via ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`);
        } catch (regErr) {
          setError(`Social authentication error: ${regErr.response?.data?.error || 'Unknown error'}`);
        }
      } finally {
        setSocialLoading(null);
      }
    }, 1500);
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
          {resolvedTheme === 'dark' ? (
            <span className="material-symbols-outlined">dark_mode</span>
          ) : (
            <span className="material-symbols-outlined">light_mode</span>
          )}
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
                  {!isLogin && formData.password && (
                    <div className="password-strength-meter">
                      <div className="strength-bar-track">
                        <div 
                          className="strength-bar-fill" 
                          style={{ 
                            width: `${(strengthScore / 4) * 100}%`,
                            backgroundColor: strengthInfo.color 
                          }}
                        ></div>
                      </div>
                      <span className="strength-text" style={{ color: strengthInfo.color }}>
                        Security: {strengthInfo.text}
                      </span>
                    </div>
                  )}
                  {!isLogin && !formData.password && (
                    <p className="input-hint">Must be at least 8 characters with numbers & symbols.</p>
                  )}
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
                <button type="submit" className="auth-submit-btn glowing-btn" disabled={loading || socialLoading !== null}>
                  {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
                </button>
                
                <div className="auth-divider">
                  <span>OR</span>
                </div>
                
                <div className="social-auth-grid">
                  <button 
                    type="button" 
                    onClick={() => handleSocialLogin('google')}
                    className="social-auth-btn glowing-social-btn"
                    disabled={loading || socialLoading !== null}
                  >
                    {socialLoading === 'google' ? (
                      <div className="spinner-mini"></div>
                    ) : (
                      <>
                        <svg className="social-icon" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path></svg>
                        <span>Google</span>
                      </>
                    )}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => handleSocialLogin('github')}
                    className="social-auth-btn glowing-social-btn"
                    disabled={loading || socialLoading !== null}
                  >
                    {socialLoading === 'github' ? (
                      <div className="spinner-mini"></div>
                    ) : (
                      <>
                        <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10z"></path></svg>
                        <span className="github-text">GitHub</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
              
              <div className="auth-footer-toggle">
                <p>{isLogin ? "Don't have an adventure profile?" : "Already have an adventure profile?"}</p>
                <button 
                  type="button" 
                  className="auth-toggle-btn" 
                  onClick={() => {
                    setError('');
                    setIsLogin(!isLogin);
                    navigate(isLogin ? '/signup' : '/login');
                  }}
                >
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

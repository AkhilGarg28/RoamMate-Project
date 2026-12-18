import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import toast, { Toaster } from 'react-hot-toast';
import AuthPageCanvas from './AuthPageCanvas';
import { API_BASE_URL } from '../services/apiBase';
import './AuthPage.css';

const API_URL = `${API_BASE_URL}/auth`;

const INTERESTS_PRESETS = [
  '🎒 Backpacking', '🏖️ Beaches', '🏔️ Mountains', '🍜 Foodie', 
  '🏙️ Cities', '📸 Photo', '⛺ Camping', '🏛️ History', 
  '🏄 Adventure', '🚗 Road Trips'
];

const COUNTRIES_PRESETS = [
  'United States', 'United Kingdom', 'Canada', 'Australia', 
  'Germany', 'India', 'Japan', 'Brazil', 'South Africa', 'France'
];

export default function AuthPage({ onLogin }) {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Scene manager state:
  // 0: Scene 1 — World Awakens (Space, Earth rotates, Logo reveal)
  // 1: Scene 2 — Traveler Arrival (Character descends, opens map)
  // 2: Scene 3 — RoamMate Activation (Character taps map)
  // 3: Scene 4/5/6 — Login Card & Interaction (Form active)
  // 4: Scene 7 — Success Transition (Portal opens, Zoom zoom)
  const [sceneState, setSceneState] = useState(0);
  
  const [isLogin, setIsLogin] = useState(location.pathname !== '/signup');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    interests: [],
    preferredDestinations: '',
    country: 'United States'
  });
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null); // 'google', 'apple', 'github'
  const [focusField, setFocusField] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [cardVisible, setCardVisible] = useState(false);
  const [successActive, setSuccessActive] = useState(false);
  
  const { cycleTheme } = useTheme();

  // Track mouse coordinates to feed 3D character neck rotation
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Sync state if routing changes between /login and /signup
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    setIsLogin(location.pathname !== '/signup');
  }

  // Timed Cinematic Sequence Flow
  useEffect(() => {
    // Scene 1: World Awakens. Auto transitions to Scene 2 after 3.2 seconds
    const timer1 = setTimeout(() => {
      setSceneState(1);
    }, 3200);

    // Scene 2: Traveler Arrival. Auto transitions to Scene 3 (Activate Map) after 7 seconds
    const timer2 = setTimeout(() => {
      setSceneState(2);
    }, 7000);

    // Scene 3: Hologram Tapped. Reveals login card after 8.2 seconds
    const timer3 = setTimeout(() => {
      setSceneState(3);
      setCardVisible(true);
    }, 8200);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  const skipIntro = () => {
    setSceneState(3);
    setCardVisible(true);
  };

  // Password strength check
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
      case 1: return { text: 'Weak', color: '#f43f5e' };
      case 2: return { text: 'Medium', color: '#fbbf24' };
      case 3: return { text: 'Strong', color: '#10b981' };
      case 4: return { text: 'Very Strong', color: '#00f0ff' };
      default: return { text: '', color: 'transparent' };
    }
  };

  const strengthScore = checkPasswordStrength(formData.password);
  const strengthInfo = getStrengthLabel(strengthScore);

  // Toggle interest tags
  const toggleInterest = (interest) => {
    const isSelected = formData.interests.includes(interest);
    setFormData({
      ...formData,
      interests: isSelected
        ? formData.interests.filter(i => i !== interest)
        : [...formData.interests, interest]
    });
  };

  // Sparkly hover particles emitter on buttons
  const handleButtonHover = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('span');
      p.className = 'hover-particle';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      
      const angle = Math.random() * Math.PI * 2;
      const distance = 15 + Math.random() * 25;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      
      p.style.setProperty('--tx', `${tx}px`);
      p.style.setProperty('--ty', `${ty}px`);
      
      e.currentTarget.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  };

  // Glowing waves on keypress
  const handleKeyPress = (e) => {
    e.target.classList.add('pulse-active');
    setTimeout(() => {
      e.target.classList.remove('pulse-active');
    }, 400);
  };

  // Real authentication submission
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

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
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
        : {
            username: formData.username,
            email: formData.email,
            password: formData.password,
            name: formData.name,
            interests: formData.interests,
            preferredDestinations: formData.preferredDestinations.split(',').map(d => d.trim()).filter(Boolean),
            country: formData.country
          };
          
      const res = await axios.post(`${API_URL}${endpoint}`, payload);
      
      // TRIGGER CINEMATIC SUCCESS FLOW (Scene 7)
      setCardVisible(false);
      setSceneState(4);
      setSuccessActive(true);
      
      toast.success(isLogin ? 'Welcome back to RoamMate!' : 'Adventure profile created successfully!');

      // Defer state update by 3 seconds for fly-through animation
      setTimeout(() => {
        onLogin(res.data.user, res.data.token);
      }, 3000);
      
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to server. Is the backend running?');
      } else {
        setError(err.response?.data?.error || 'Authentication failed. Please check credentials.');
      }
      setLoading(false);
    }
  };

  // Mock social login flow
  const handleSocialLogin = (platform) => {
    setSocialLoading(platform);
    setError('');
    
    setTimeout(async () => {
      try {
        const res = await axios.post(`${API_URL}/login`, {
          email: `${platform}_tester@roammate.com`,
          password: 'Password123!',
          isMock: true
        });

        // SUCCESS FLOW
        setCardVisible(false);
        setSceneState(4);
        setSuccessActive(true);
        toast.success(`Logged in with ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`);

        setTimeout(() => {
          onLogin(res.data.user, res.data.token);
        }, 3000);
        
      } catch {
        try {
          const regRes = await axios.post(`${API_URL}/signup`, {
            username: `${platform}_adventurer`,
            email: `${platform}_tester@roammate.com`,
            password: 'Password123!',
            name: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Explorer`,
            interests: ['🎒 Backpacking', '🍜 Foodie'],
            country: 'United States',
            isMock: true
          });

          // SUCCESS FLOW
          setCardVisible(false);
          setSceneState(4);
          setSuccessActive(true);
          toast.success(`Profile created via ${platform.charAt(0).toUpperCase() + platform.slice(1)}!`);

          setTimeout(() => {
            onLogin(regRes.data.user, regRes.data.token);
          }, 3000);
        } catch (regErr) {
          setError(`Social authentication error: ${regErr.response?.data?.error || 'Unknown error'}`);
          setSocialLoading(null);
        }
      }
    }, 1500);
  };

  return (
    <main className="auth-main-layout">
      {/* Space 3D R3F Background */}
      <AuthPageCanvas 
        sceneState={sceneState} 
        focusField={focusField} 
        mousePos={mousePos} 
      />

      {/* Cinematic Vignette Overlay */}
      <div className="cinematic-overlay"></div>

      {/* White out Portal Fly-Through Flash Overlay */}
      <div className={`portal-zoom-transition ${successActive ? 'active' : ''}`}></div>

      {/* SCENE 1: World Awakens Logo Reveal */}
      {sceneState === 0 && (
        <div className="intro-reveal-container">
          <h1 className="intro-logo">RoamMate</h1>
          <p className="intro-tagline">Every Journey Begins With One Connection.</p>
        </div>
      )}

      {/* Skip Intro button for instant interaction */}
      {sceneState < 3 && (
        <button 
          onClick={skipIntro}
          className="theme-toggle-btn"
          style={{ position: 'absolute', bottom: '2rem', right: '2rem', zIndex: 60, width: 'auto', borderRadius: '1rem', padding: '0 1rem', fontSize: '0.85rem', fontWeight: 800 }}
          onMouseEnter={handleButtonHover}
        >
          Skip Intro
        </button>
      )}

      {/* Theme cycle control */}
      <div className="theme-toggle-container" style={{ zIndex: 60 }}>
        <button className="theme-toggle-btn" onClick={cycleTheme} title="Switch Theme">
          <span className="material-symbols-outlined">light_mode</span>
        </button>
      </div>

      {/* 3D Glassmorphic Form Card Wrapper */}
      <div className="auth-3d-wrapper">
        <div className={`auth-glass-card ${cardVisible ? 'visible' : ''} ${!isLogin ? 'signup-mode' : ''}`}>
          
          <div className="auth-form-header">
            <h2>{isLogin ? 'Welcome Back Explorer' : 'Begin Your Adventure'}</h2>
            <p>{isLogin ? 'Continue your next adventure.' : 'Set up your traveler DNA profile to find buddy matches.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="auth-error-message">{error}</div>}

            {/* SIGNUP EXPANSION FIELD: Full Name & Username */}
            {!isLogin && (
              <div className="fields-row construction-animate">
                <div className="input-group">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">badge</span>
                    <input 
                      type="text" 
                      id="name" 
                      className="auth-input"
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      onFocus={() => setFocusField('name')}
                      onBlur={() => setFocusField(null)}
                      onKeyPress={handleKeyPress}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">person</span>
                    <input 
                      type="text" 
                      id="username" 
                      className="auth-input"
                      placeholder="Username"
                      value={formData.username}
                      onChange={e => setFormData({...formData, username: e.target.value})}
                      onFocus={() => setFocusField('username')}
                      onBlur={() => setFocusField(null)}
                      onKeyPress={handleKeyPress}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Email Field */}
            <div className="input-group">
              <div className="input-with-icon">
                <span className="material-symbols-outlined input-icon">mail</span>
                <input 
                  type="email" 
                  id="email" 
                  className="auth-input"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  onFocus={() => setFocusField('email')}
                  onBlur={() => setFocusField(null)}
                  onKeyPress={handleKeyPress}
                  required
                />
              </div>
            </div>

            {/* Password Fields */}
            <div className={!isLogin ? "fields-row" : "input-group"}>
              <div className="input-group">
                <div className="input-with-icon">
                  <span className="material-symbols-outlined input-icon">lock</span>
                  <input 
                    type="password" 
                    id="password" 
                    className="auth-input"
                    placeholder="Password"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                    onFocus={() => setFocusField('password')}
                    onBlur={() => setFocusField(null)}
                    onKeyPress={handleKeyPress}
                    required
                  />
                </div>
                {!isLogin && formData.password && (
                  <div className="password-strength-meter construction-animate">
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
                      Strength: {strengthInfo.text}
                    </span>
                  </div>
                )}
              </div>

              {!isLogin && (
                <div className="input-group construction-animate">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">lock_reset</span>
                    <input 
                      type="password" 
                      id="confirmPassword" 
                      className="auth-input"
                      placeholder="Confirm Password"
                      value={formData.confirmPassword}
                      onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                      onFocus={() => setFocusField('confirmPassword')}
                      onBlur={() => setFocusField(null)}
                      onKeyPress={handleKeyPress}
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SIGNUP EXPANSION FIELD: Travel Interests & Country Globe */}
            {!isLogin && (
              <div className="construction-animate" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                <div className="input-group">
                  <div className="interests-title">Travel Interests</div>
                  <div className="interest-tags-grid">
                    {INTERESTS_PRESETS.map((interest) => (
                      <span
                        key={interest}
                        onClick={() => toggleInterest(interest)}
                        className={`interest-tag ${formData.interests.includes(interest) ? 'selected' : ''}`}
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="input-group">
                  <div className="input-with-icon">
                    <span className="material-symbols-outlined input-icon">map</span>
                    <input 
                      type="text" 
                      id="preferredDestinations" 
                      className="auth-input"
                      placeholder="Preferred Destinations (e.g., Tokyo, Rome, Paris)"
                      value={formData.preferredDestinations}
                      onChange={e => setFormData({...formData, preferredDestinations: e.target.value})}
                      onFocus={() => setFocusField('destinations')}
                      onBlur={() => setFocusField(null)}
                      onKeyPress={handleKeyPress}
                    />
                  </div>
                </div>

                {/* Country Miniature Globe Selection */}
                <div className="globe-select-wrapper">
                  <div className="mini-globe-visual"></div>
                  <div className="globe-select-info">
                    <label htmlFor="country">Origin Country</label>
                    <select
                      id="country"
                      className="globe-select"
                      value={formData.country}
                      onChange={e => setFormData({...formData, country: e.target.value})}
                    >
                      {COUNTRIES_PRESETS.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Terms checkbox for signup */}
            {!isLogin && (
              <div className="checkbox-group construction-animate" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: '0.25rem 0' }}>
                <input type="checkbox" id="terms" required />
                <label htmlFor="terms">
                  I agree to the <a href="#terms" onClick={(e) => { e.preventDefault(); toast('RoamMate Terms of Service: Be respectful, travel safely, and verify trip plans with companions.'); }}>Terms of Service</a> and <a href="#privacy" onClick={(e) => { e.preventDefault(); toast('RoamMate Privacy Policy: Your profile and location data are shared only with trips you join.'); }}>Privacy Policy</a>.
                </label>
              </div>
            )}

            {/* Action Buttons */}
            <button 
              type="submit" 
              className="auth-submit-btn" 
              disabled={loading || socialLoading !== null}
              onMouseMove={handleButtonHover}
            >
              {loading ? <div className="spinner-mini" style={{ margin: '0 auto' }}></div> : (isLogin ? 'Sign In' : 'Create Profile')}
            </button>

            <div className="auth-divider">
              <span>OR CONTINUE WITH</span>
            </div>

            {/* Social Oauth Providers grid */}
            <div className="social-auth-grid">
              <button 
                type="button" 
                onClick={() => handleSocialLogin('google')}
                className="social-auth-btn"
                disabled={loading || socialLoading !== null}
                onMouseMove={handleButtonHover}
              >
                {socialLoading === 'google' ? (
                  <div className="spinner-mini"></div>
                ) : (
                  <svg className="social-icon" viewBox="0 0 24 24" width="18" height="18"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path></svg>
                )}
              </button>
              <button 
                type="button" 
                onClick={() => handleSocialLogin('apple')}
                className="social-auth-btn"
                disabled={loading || socialLoading !== null}
                onMouseMove={handleButtonHover}
              >
                {socialLoading === 'apple' ? (
                  <div className="spinner-mini"></div>
                ) : (
                  <svg className="social-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05 1.88-3.08 1.88-1.02 0-1.4-.62-2.58-.62-1.18 0-1.6.62-2.58.62-1.02 0-2.15-.98-3.13-1.88-2-1.85-3.55-5.22-3.55-8.4 0-5.05 3.3-7.72 6.55-7.72 1.02 0 2 .62 2.63.62.63 0 1.65-.62 2.83-.62 1.25 0 4.78.45 5.92 2.1-2.42 1.42-2.03 4.62.38 5.6-2.22 3.28-1.4 6.47-3 8.4zM12.03 5.48c.88-1.08 1.48-2.58 1.32-4.08-1.3.05-2.88.85-3.8 1.93-.82.95-1.55 2.48-1.35 3.95 1.45.12 2.95-.72 3.83-1.8z"></path></svg>
                )}
              </button>
              <button 
                type="button" 
                onClick={() => handleSocialLogin('github')}
                className="social-auth-btn"
                disabled={loading || socialLoading !== null}
                onMouseMove={handleButtonHover}
              >
                {socialLoading === 'github' ? (
                  <div className="spinner-mini"></div>
                ) : (
                  <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24" width="18" height="18"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10z"></path></svg>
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
              onMouseMove={handleButtonHover}
            >
              {isLogin ? 'Sign up for free' : 'Log In to your account'}
              <span className="toggle-arrow">→</span>
            </button>
          </div>

          {isLogin && (
            <button
              type="button"
              className="forgot-password-link"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={() => toast('Password recovery link instructions are sent via your account email or sign in with OAuth above.')}
            >
              Forgot Password?
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

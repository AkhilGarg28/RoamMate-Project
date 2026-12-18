import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import toast, { Toaster } from 'react-hot-toast';
import AuthPageCanvas from './AuthPageCanvas';
import { API_BASE_URL, GOOGLE_CLIENT_ID, wakeServer } from '../services/apiBase';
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
  const [socialLoading, setSocialLoading] = useState(null); // 'google' while Google sign-in is in flight
  const googleButtonRef = useRef(null);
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
      case 1: return { text: 'Weak', color: '#FF7A59' };
      case 2: return { text: 'Medium', color: '#FFB25E' };
      case 3: return { text: 'Strong', color: '#2DD4BF' };
      case 4: return { text: 'Very Strong', color: '#7CF2DC' };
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
          
      let res;
      try {
        res = await axios.post(`${API_URL}${endpoint}`, payload, { timeout: 30000 });
      } catch (firstErr) {
        if (firstErr.response) throw firstErr;
        // Likely the free-tier backend waking from sleep — wait for it, retry once.
        setError('Waking up the server… this can take up to a minute on first load.');
        await wakeServer();
        res = await axios.post(`${API_URL}${endpoint}`, payload, { timeout: 30000 });
        setError('');
      }
      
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
        setError('Still cannot reach the server. Please wait a few seconds and try again.');
      } else {
        setError(err.response?.data?.error || 'Authentication failed. Please check credentials.');
      }
      setLoading(false);
    }
  };

  // Sign in with Google (real Google Identity Services flow).
  // The button only renders when VITE_GOOGLE_CLIENT_ID is configured.
  const handleGoogleCredential = useCallback(async (response) => {
    setSocialLoading('google');
    setError('');
    try {
      const res = await axios.post(`${API_URL}/google`, { credential: response.credential });
      setCardVisible(false);
      setSceneState(4);
      setSuccessActive(true);
      toast.success('Welcome to RoamMate!');
      setTimeout(() => {
        onLogin(res.data.user, res.data.token);
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Google sign-in failed. Please try again.');
      setSocialLoading(null);
    }
  }, [onLogin]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || sceneState < 3) return;
    const renderButton = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
      });
      googleButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 280,
      });
    };
    if (window.google?.accounts?.id) { renderButton(); return; }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = renderButton;
    document.head.appendChild(script);
  }, [sceneState, handleGoogleCredential]);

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
        {/* Cinematic split panel (decorative; form logic unchanged) */}
        <aside className={`auth-cinematic-panel ${cardVisible ? 'visible' : ''}`} aria-hidden="true">
          <img src="/images/auth-bg.jpg" alt="" />
          <div className="auth-cinematic-copy">
            <span className="auth-eyebrow">Midnight Atlas</span>
            <h2>Every journey begins with <em>one connection.</em></h2>
            <p>Verified companions, one shared itinerary, and a horizon worth chasing — matched to your Travel DNA.</p>
            <div className="auth-cinematic-chips">
              <span>94% avg. DNA match</span>
              <span>48+ countries</span>
              <span>24/7 SOS shield</span>
            </div>
          </div>
        </aside>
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

            {GOOGLE_CLIENT_ID && (
              <>
                <div className="auth-divider">
                  <span>OR CONTINUE WITH</span>
                </div>
                <div className="social-auth-grid" style={{ display: 'flex', justifyContent: 'center' }}>
                  {socialLoading === 'google'
                    ? <div className="spinner-mini"></div>
                    : <div ref={googleButtonRef}></div>}
                </div>
              </>
            )}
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

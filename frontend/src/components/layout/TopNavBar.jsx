import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import {
  Compass,
  Menu,
  Sparkles,
  Bell,
  Sun,
  Moon,
  MessageSquare,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import GlobalSearch from '../GlobalSearch';
import i18n from '../../i18n/i18n';
import { API_BASE_URL, getServerBaseUrl } from '../../services/apiBase';
import './TopNavBar.css';

export default function TopNavBar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { resolvedTheme, cycleTheme, themeLabel } = useTheme();

  // Avatar Dropdown
  const [isDropdownOpen, setIsAvatarDropdownOpen] = useState(false);
  const avatarRef = useRef(null);

  // Notification Dropdown
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifTab, setNotifTab] = useState('all');

  // Mobile Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Language state
  const [currentLang, setCurrentLang] = useState(() => localStorage.getItem('locale') || 'en');

  // Pro Upgrade Modal
  const [showProModal, setShowProModal] = useState(false);

  // Scroll-aware glass: deepens once the page moves under the nav
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (avatarRef.current && !avatarRef.current.contains(event.target)) {
        setIsAvatarDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial notifications & initialize Socket.io
  useEffect(() => {
    if (!user) return;
    
    // Fetch via REST
    const fetchNotifs = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        if(!token) return;
        const res = await axios.get(`${API_BASE_URL}/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(res.data);
        setUnreadCount(res.data.filter(n => !n.isRead).length);
      } catch (err) {
        console.error("Failed to load notifications", err);
      }
    };
    fetchNotifs();

    // Socket listeners
    const socket = io(getServerBaseUrl());
    socket.emit('register_user', user.id || user._id);
    
    socket.on('receive_notification', (newNotif) => {
       setNotifications(prev => [newNotif, ...prev]);
       setUnreadCount(prev => prev + 1);
    });

    return () => socket.disconnect();
  }, [user]);

  const handleLogoutClick = () => {
    setIsAvatarDropdownOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('roammate_token');
      localStorage.removeItem('roammate_user');
      navigate('/login');
    }
  };

  const handleNotifAction = async (notifId, actionType, tripId, senderId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      if (actionType === 'accept') {
        await axios.post(`${API_BASE_URL}/notifications/${notifId}/accept`, {}, { headers });
      } else if (actionType === 'reject') {
        await axios.delete(`${API_BASE_URL}/notifications/${notifId}`, { headers });
      } else if (actionType === 'view_profile') {
        setIsNotifOpen(false);
        navigate(`/user/${senderId}`);
        // mark read silently
        await axios.post(`${API_BASE_URL}/notifications/${notifId}/read`, {}, { headers });
      }

      // Optimistically remove from list if resolved
      if (actionType === 'accept' || actionType === 'reject') {
        setNotifications(prev => prev.filter(n => n._id !== notifId));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/notifications/mark-all-read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({...n, isRead: true})));
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  // Helper for human-readable times
  const timeSince = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " mins ago";
    return Math.floor(seconds) + " seconds ago";
  };

  const filteredNotifs = notifications.filter(n => {
    if (notifTab === 'requests') return n.type === 'join_request';
    if (notifTab === 'system') return n.type === 'system' || n.type === 'friend_trip';
    return true; // 'all'
  });

  const handleLanguageChange = (lang) => {
    i18n.setLocale(lang);
    setCurrentLang(lang);
    localStorage.setItem('locale', lang);
  };

  return (
    <>
    <nav className={`top-nav-bar glass-panel ${isScrolled ? 'scrolled' : ''}`}>
      <div className="top-nav-content">
        <div className="nav-brand-group">
          {/* HAMBURGER */}
          <button 
            type="button" 
            className="icon-btn btn-ghost md-hidden hamburger-btn" 
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open Menu"
          >
            <Menu size={20} strokeWidth={1.75} />
          </button>

          <Link to="/" className="nav-brand-link" aria-label="RoamMate Home">
            <span className="nav-logo-badge" aria-hidden="true">
              <Compass size={18} strokeWidth={2} />
            </span>
            <span className="nav-brand">RoamMate</span>
          </Link>

          <nav className="nav-links hidden md-flex" aria-label="Primary Navigation">
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active-link' : ''}`}>Discover Trips</Link>
            <Link to="/create-trip" className={`nav-link ${location.pathname === '/create-trip' ? 'active-link' : ''}`}>Create Trip</Link>
            <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active-link' : ''}`}>My Trips</Link>
            <Link to="/messages" className={`nav-link ${location.pathname === '/messages' ? 'active-link' : ''}`}>My Messenger</Link>
            <Link to="/experiences" className={`nav-link ${location.pathname === '/experiences' ? 'active-link' : ''}`}>Experiences</Link>
            <Link to="/plan" className={`nav-link nav-ai-pill ${location.pathname === '/plan' ? 'active-ai-pill' : ''}`}>
              <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
              <span>AI Planner</span>
            </Link>
          </nav>
        </div>

        <div className="nav-actions">
          <div className="hidden lg-flex nav-search-slot">
            <GlobalSearch />
          </div>

          {/* Language & Currency Pill */}
          <button
            type="button"
            className="lang-pill-btn"
            onClick={() => handleLanguageChange(currentLang === 'en' ? 'hi' : 'en')}
            title="Switch Language (English / Hindi)"
          >
            <span>{currentLang === 'hi' ? 'हिं' : 'EN'}</span>
            <span className="lang-pill-dot">•</span>
            <span>INR</span>
          </button>

          <button
            type="button"
            className="icon-btn nav-control-btn"
            onClick={cycleTheme}
            title={`Current Theme: ${themeLabel}`}
            aria-label={`Switch theme (${themeLabel})`}
          >
            {resolvedTheme === 'dark' ? (
              <Moon size={16} strokeWidth={1.75} />
            ) : (
              <Sun size={16} strokeWidth={1.75} />
            )}
          </button>
          
          {/* Notifications Trigger */}
          <div className="notif-container" ref={notifRef}>
             <button 
                type="button"
                className="icon-btn nav-control-btn notification-btn" 
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                aria-label="Notifications"
             >
               <Bell size={17} strokeWidth={1.75} />
               {unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
             </button>

             {/* NOTIFICATION SIDESHEET / DROPDOWN */}
             {isNotifOpen && (
               <div className="notif-dropdown">
                  <div className="dropdown-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                     <p className="user-name">Notifications</p>
                     <button onClick={markAllAsRead} style={{background: 'none', border:'none', color:'var(--lp-primary)', cursor:'pointer', fontSize:'0.8rem'}}>Mark All Read</button>
                  </div>
                  
                  <div style={{display: 'flex', borderBottom: '1px solid var(--lp-border)'}}>
                    <button onClick={() => setNotifTab('all')} style={{flex:1, padding:'0.5rem', background:'transparent', border:'none', color: notifTab === 'all' ? 'var(--lp-primary)' : 'var(--lp-text-secondary)', borderBottom: notifTab === 'all' ? '2px solid var(--lp-primary)' : 'none', cursor: 'pointer'}}>All</button>
                    <button onClick={() => setNotifTab('requests')} style={{flex:1, padding:'0.5rem', background:'transparent', border:'none', color: notifTab === 'requests' ? 'var(--lp-primary)' : 'var(--lp-text-secondary)', borderBottom: notifTab === 'requests' ? '2px solid var(--lp-primary)' : 'none', cursor: 'pointer'}}>Requests</button>
                    <button onClick={() => setNotifTab('system')} style={{flex:1, padding:'0.5rem', background:'transparent', border:'none', color: notifTab === 'system' ? 'var(--lp-primary)' : 'var(--lp-text-secondary)', borderBottom: notifTab === 'system' ? '2px solid var(--lp-primary)' : 'none', cursor: 'pointer'}}>System</button>
                  </div>

                  {filteredNotifs.length === 0 ? (
                     <div className="no-notifs">No new notifications</div>
                  ) : (
                     <div className="notifs-scroll-area">
                        {filteredNotifs.map(notif => (
                           <div key={notif._id} className={`notif-item ${!notif.isRead ? 'unread' : ''}`}>
                              <img 
                                src={notif.senderId?.profilePhoto || `https://ui-avatars.com/api/?name=${notif.senderId?.username || 'System'}`} 
                                alt="avatar" 
                                className="notif-avatar" 
                              />
                              <div className="notif-body">
                                <p className="notif-msg">{notif.message}</p>
                                <span className="notif-time">{timeSince(notif.createdAt)}</span>
                                
                                {notif.type === 'join_request' && (
                                   <div className="notif-actions">
                                      <button className="n-btn n-accept" onClick={() => handleNotifAction(notif._id, 'accept', notif.tripId)}>Accept</button>
                                      <button className="n-btn n-reject" onClick={() => handleNotifAction(notif._id, 'reject')}>Reject</button>
                                      <button className="n-btn n-view" onClick={() => handleNotifAction(notif._id, 'view_profile', null, notif.senderId?._id)}>Profile</button>
                                   </div>
                                )}
                                
                                {notif.type === 'friend_trip' && (
                                   <div className="notif-actions">
                                      <button className="n-btn n-accept" onClick={() => {
                                        navigate('/messages');
                                        setIsNotifOpen(false);
                                      }}>
                                        <MessageSquare size={14} strokeWidth={1.75} style={{marginRight: '4px', verticalAlign: 'middle'}} />
                                        Go to Chat
                                      </button>
                                   </div>
                                )}
                              </div>
                           </div>
                        ))}
                     </div>
                  )}
               </div>
             )}
          </div>

          <div className="avatar-container" ref={avatarRef}>
            <div className="avatar-wrapper" onClick={() => setIsAvatarDropdownOpen(!isDropdownOpen)}>
              <img 
                src={user?.profilePhoto || "https://ui-avatars.com/api/?name=" + (user?.name || "User")} 
                alt="User avatar" 
                className="avatar-img"
              />
            </div>
            <span className="avatar-online-dot" aria-hidden="true" />

            {isDropdownOpen && (
              <div className="avatar-dropdown">
                <div className="dropdown-header">
                  <p className="user-name">{user?.name || "Traveler"}</p>
                </div>
                <div className="dropdown-divider"></div>
                <Link to="/edit-profile" className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                  <span className="material-symbols-outlined">person</span>
                  Edit Profile
                </Link>
                {(user?.id || user?._id) && (
                  <Link to={`/user/${user?.id || user?._id}`} className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                    <span className="material-symbols-outlined">badge</span>
                    Public Profile
                  </Link>
                )}
                <Link to="/passport" className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                  <span className="material-symbols-outlined">military_tech</span>
                  Travel Passport
                </Link>
                <Link to="/quiz" className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                  <span className="material-symbols-outlined">psychology</span>
                  My Travel DNA
                </Link>
                <Link to="/verify-identity" className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                  <span className="material-symbols-outlined">verified</span>
                  Verify Identity
                </Link>
                {!user?.isPro && (
                  <>
                    <div className="dropdown-divider"></div>
                    <button 
                      className="dropdown-item" 
                      onClick={() => {
                        setIsAvatarDropdownOpen(false);
                        setShowProModal(true);
                      }}
                      style={{ color: 'var(--lp-primary)', fontWeight: '600' }}
                    >
                      <span className="material-symbols-outlined">workspace_premium</span>
                      Upgrade to Pro
                    </button>
                  </>
                )}
                {user?.isPro && (
                  <Link to="/analytics" className="dropdown-item" onClick={() => setIsAvatarDropdownOpen(false)}>
                    <span className="material-symbols-outlined">analytics</span>
                    Trip Analytics
                  </Link>
                )}
                <div className="dropdown-divider"></div>
                <button className="dropdown-item logout-btn" onClick={handleLogoutClick}>
                  <span className="material-symbols-outlined">logout</span>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>

      {/* MOBILE DRAWER OVERLAY */}
      {isDrawerOpen && (
        <div className="mobile-drawer-overlay md-hidden" onClick={() => setIsDrawerOpen(false)}>
          <div className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-header">
              <span className="nav-brand">RoamMate</span>
              <button className="icon-btn btn-ghost close-btn" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="drawer-links">
              <Link to="/" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">home</span> Home / Discover
              </Link>
              <Link to="/create-trip" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">add_circle</span> Create Trip
              </Link>
              <Link to="/dashboard" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">flight_takeoff</span> My Trips
              </Link>
              <Link to="/messages" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">chat</span> Messenger
              </Link>
              <Link to="/plan" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">auto_awesome</span> AI Planner
              </Link>
              <Link to="/experiences" className="drawer-link" onClick={() => setIsDrawerOpen(false)}>
                <span className="material-symbols-outlined">explore</span> Experiences
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM TAB BAR */}
      <div className="mobile-bottom-tabs md-hidden">
        <Link to="/" className={`tab-item ${location.pathname === '/' ? 'active' : ''}`}>
          <span className="material-symbols-outlined">explore</span>
          <span className="tab-label">Discover</span>
        </Link>
        <Link to="/plan" className={`tab-item ${location.pathname === '/plan' ? 'active' : ''}`}>
          <span className="material-symbols-outlined">auto_awesome</span>
          <span className="tab-label">AI Planner</span>
        </Link>
        <Link to="/experiences" className={`tab-item ${location.pathname === '/experiences' ? 'active' : ''}`}>
          <span className="material-symbols-outlined">event</span>
          <span className="tab-label">Experiences</span>
        </Link>
        <Link to="/dashboard" className={`tab-item ${location.pathname === '/dashboard' ? 'active' : ''}`}>
          <span className="material-symbols-outlined">flight_takeoff</span>
          <span className="tab-label">My Trips</span>
        </Link>
        <Link to="/edit-profile" className={`tab-item ${location.pathname === '/edit-profile' ? 'active' : ''}`}>
          <span className="material-symbols-outlined">person</span>
          <span className="tab-label">Profile</span>
        </Link>
      </div>

      {/* PRO UPGRADE MODAL */}
      {showProModal && (
        <div className="modal-backdrop" onClick={() => setShowProModal(false)}>
          <div className="pro-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setShowProModal(false)}>
              <span className="material-symbols-outlined">close</span>
            </button>
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '64px', color: 'var(--lp-primary)' }}>workspace_premium</span>
              <h2 style={{ margin: '1rem 0', color: 'var(--lp-text)' }}>Upgrade to RoamMate Pro</h2>
              <p style={{ color: 'var(--lp-text-secondary)', marginBottom: '1.5rem' }}>
                Unlock premium features and elevate your travel experience
              </p>
              <button 
                onClick={() => {
                  setShowProModal(false);
                  navigate('/subscription');
                }}
                style={{
                  padding: '0.9rem 2.2rem',
                  background: 'linear-gradient(120deg, #ff7a59 0%, #ffb25e 100%)',
                  color: '#2a1206',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: '999px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 12px 34px rgba(255, 122, 89, 0.42)'
                }}
              >
                View Plans
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

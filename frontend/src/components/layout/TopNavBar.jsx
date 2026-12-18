import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useTheme } from '../../context/ThemeContext';
import { API_BASE_URL, SOCKET_URL } from '../../config';
import './TopNavBar.css';

export default function TopNavBar({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, cycleTheme, themeLabel } = useTheme();

  // Avatar Dropdown
  const [isDropdownOpen, setIsAvatarDropdownOpen] = useState(false);
  const avatarRef = useRef(null);

  // Notification Dropdown
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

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
        const res = await axios.get(`${API_BASE_URL}/api/notifications`, {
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
    const socket = io(SOCKET_URL);
    socket.emit('register_user', user.id);
    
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
        await axios.post(`${API_BASE_URL}/api/notifications/${notifId}/accept`, {}, { headers });
      } else if (actionType === 'reject') {
        await axios.delete(`${API_BASE_URL}/api/notifications/${notifId}`, { headers });
      } else if (actionType === 'view_profile') {
        setIsNotifOpen(false);
        navigate(`/user/${senderId}`);
        // mark read silently
        await axios.post(`${API_BASE_URL}/api/notifications/${notifId}/read`, {}, { headers });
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

  return (
    <nav className="top-nav-bar glass-panel shadow-sm">
      <div className="top-nav-content max-w-screen-2xl mx-auto">
        <div className="nav-brand-group">
          <span className="nav-brand text-2xl font-bold tracking-tighter text-blue-700">
            RoamMate
          </span>
          <div className="nav-links hidden md-flex">
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active-link' : ''}`}>Discover Trips</Link>
            <Link to="/create-trip" className={`nav-link ${location.pathname === '/create-trip' ? 'active-link' : ''}`}>Create Trip</Link>
            <Link to="/messages" className={`nav-link ${location.pathname === '/messages' ? 'active-link' : ''}`}>My Messenger</Link>
          </div>
        </div>

        <div className="nav-actions">
          <button className="icon-btn btn-ghost theme-btn" onClick={cycleTheme} title={`Current: ${themeLabel}`}>
            {theme === 'system' && <span className="material-symbols-outlined">brightness_medium</span>}
            {theme === 'light' && <span className="material-symbols-outlined">light_mode</span>}
            {theme === 'dark' && <span className="material-symbols-outlined">dark_mode</span>}
          </button>
          
          {/* Notifications Trigger */}
          <div className="notif-container" ref={notifRef}>
             <button 
                className="icon-btn btn-ghost notification-btn" 
                onClick={() => setIsNotifOpen(!isNotifOpen)}
             >
               <span className="material-symbols-outlined">notifications</span>
               {unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
             </button>

             {/* NOTIFICATION SIDESHEET / DROPDOWN */}
             {isNotifOpen && (
               <div className="notif-dropdown">
                  <div className="dropdown-header">
                     <p className="user-name">Notifications</p>
                  </div>
                  <div className="dropdown-divider"></div>
                  
                  {notifications.length === 0 ? (
                     <div className="no-notifs">No new notifications</div>
                  ) : (
                     <div className="notifs-scroll-area">
                        {notifications.map(notif => (
                           <div key={notif._id} className={`notif-item ${!notif.isRead ? 'unread' : ''}`}>
                              <img 
                                src={notif.senderId?.photoUrl || `https://ui-avatars.com/api/?name=${notif.senderId?.username}`} 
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
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDgWrZSjE_nw-44Z5NUEFGQCjg37QGZHLYH7XwxNjn27fEa_z7YB8mLRTaeTnTNeED7qvZixATqxIpOLFY-dAtDZPkTCIqlvU-RL0RDzJbeik_Eqp8RoJqwkOJUot2bqGmFUxNxufMx8D3PxAz1ii6_9BK-Om0WtGgLL1ONOTHNkr6nMvp7-8FtXWkMePCuk5-8JJpk43r3TZ_UrfyLGMIVEmdZrv-vQIGE_Zp19FstPByetcLnGQoh7Wl7lRfAvgFbGmWXciuo0Q" 
                alt="User avatar" 
                className="avatar-img"
              />
            </div>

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
  );
}

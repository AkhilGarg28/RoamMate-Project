import { Link, useLocation } from 'react-router-dom';
import './BottomNavBar.css';

export default function BottomNavBar() {
  const location = useLocation();

  return (
    <nav className="bottom-nav-bar md-hidden glass-panel" aria-label="Primary">
      <Link 
        to="/" 
        className={`bottom-nav-item ${location.pathname === '/' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">home</span>
        <span className="nav-label">Home</span>
      </Link>
      
      <Link 
        to="/create-trip" 
        className={`bottom-nav-item ${location.pathname === '/create-trip' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">add_circle</span>
        <span className="nav-label">Create</span>
      </Link>
      
      <Link 
        to="/dashboard" 
        className={`bottom-nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon" style={{ fontVariationSettings: location.pathname === '/dashboard' ? "'FILL' 1" : "'FILL' 0" }}>flight_takeoff</span>
        <span className="nav-label">Trips</span>
      </Link>
      
      <Link 
        to="/messages" 
        className={`bottom-nav-item ${location.pathname === '/messages' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon" style={{ fontVariationSettings: location.pathname === '/messages' ? "'FILL' 1" : "'FILL' 0" }}>chat</span>
        <span className="nav-label">Chat</span>
      </Link>
      
      <Link 
        to="/edit-profile" 
        className={`bottom-nav-item ${location.pathname === '/edit-profile' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">account_circle</span>
        <span className="nav-label">Profile</span>
      </Link>
    </nav>
  );
}

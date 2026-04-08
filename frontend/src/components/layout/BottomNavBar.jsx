import { Link, useLocation } from 'react-router-dom';
import './BottomNavBar.css';

export default function BottomNavBar() {
  const location = useLocation();

  return (
    <nav className="bottom-nav-bar md-hidden glass-panel">
      <Link 
        to="/" 
        className={`bottom-nav-item ${location.pathname === '/' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">explore</span>
        <span className="nav-label">Explore</span>
      </Link>
      
      <Link 
        to="/create-trip" 
        className={`bottom-nav-item ${location.pathname === '/create-trip' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">add_circle</span>
        <span className="nav-label">Create</span>
      </Link>
      
      <Link 
        to="/messages" 
        className={`bottom-nav-item ${location.pathname === '/messages' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon" style={{ fontVariationSettings: location.pathname === '/messages' ? "'FILL' 1" : "'FILL' 0" }}>chat</span>
        <span className="nav-label">Messages</span>
      </Link>
      
      <Link 
        to="/profile" 
        className={`bottom-nav-item ${location.pathname === '/profile' ? 'active' : ''}`}
      >
        <span className="material-symbols-outlined nav-icon">account_circle</span>
        <span className="nav-label">Profile</span>
      </Link>
    </nav>
  );
}

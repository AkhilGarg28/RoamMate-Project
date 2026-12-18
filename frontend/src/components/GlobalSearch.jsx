import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Search, Plane, BadgeCheck } from 'lucide-react';
import { API_BASE_URL } from '../services/apiBase';
import './GlobalSearch.css';

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ users: [], trips: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleShortcut);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (val.length < 2) {
      setResults({ users: [], trips: [] });
      setIsOpen(false);
      return;
    }

    setLoading(true);
    setIsOpen(true);

    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/search?q=${encodeURIComponent(val)}`);
        setResults(data);
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  return (
    <div className="global-search-wrapper" ref={wrapperRef}>
      <div className="global-search-input-box">
        <Search size={15} strokeWidth={1.75} className="search-icon" aria-hidden="true" />
        <input 
          ref={inputRef}
          type="text" 
          placeholder="Search trips, destinations..." 
          value={query}
          onChange={handleSearch}
          onFocus={() => { if(query.length >= 2) setIsOpen(true) }}
        />
        {loading ? (
          <span className="search-loading-spinner" />
        ) : (
          <kbd className="global-search-kbd">⌘K</kbd>
        )}
      </div>

      {isOpen && (results.users.length > 0 || results.trips.length > 0) && (
        <div className="global-search-dropdown glass-panel">
          
          {results.trips.length > 0 && (
            <div className="search-section">
              <h4 className="search-section-title">Trips</h4>
              {results.trips.map(trip => (
                <div 
                   key={trip._id} 
                   className="search-item"
                   onClick={() => {
                     setIsOpen(false);
                     setQuery('');
                     navigate(`/?tripId=${trip._id}`); // Simplified: goes to home, possibly handling open modal if needed or standardizing it
                   }}
                >
                  <Plane size={15} strokeWidth={1.75} className="item-icon" aria-hidden="true" />
                  <span>{trip.locationName} <small>({new Date(trip.date).toLocaleDateString()})</small></span>
                </div>
              ))}
            </div>
          )}

          {results.users.length > 0 && (
            <div className="search-section">
              <h4 className="search-section-title">People</h4>
              {results.users.map(user => (
                <div 
                   key={user._id} 
                   className="search-item"
                   onClick={() => {
                     setIsOpen(false);
                     setQuery('');
                     navigate(`/user/${user._id}`);
                   }}
                >
                  <img src={user.profilePhoto || `https://ui-avatars.com/api/?name=${user.username}`} alt="avatar" className="search-avatar" />
                  <div style={{display:'flex', flexDirection:'column'}}>
                    <span>{user.username} {user.isVerified && <BadgeCheck size={14} strokeWidth={2} className="verified-badge" aria-label="Verified" />}</span>
                    <small style={{color:'var(--lp-text-secondary)'}}>{user.name}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      )}
      
      {isOpen && !loading && results.users.length === 0 && results.trips.length === 0 && query.length >= 2 && (
        <div className="global-search-dropdown glass-panel" style={{padding: '1rem', textAlign: 'center', color: 'var(--lp-text-secondary)'}}>
          No results found.
        </div>
      )}
    </div>
  );
}

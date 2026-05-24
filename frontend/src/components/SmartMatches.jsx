import { useState, useEffect } from 'react';
import { getSmartMatches } from '../services/aiService';
import { useNavigate } from 'react-router-dom';
import './SmartMatches.css';

export default function SmartMatches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const result = await getSmartMatches();
      if (result.success) {
        setMatches(result.data);
      }
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  if (loading && matches.length === 0) {
    return (
      <div className="smart-matches-section">
        <div className="matches-header">
          <h2>🎯 Recommended for You</h2>
          <p>AI-powered trip suggestions based on your profile</p>
        </div>
        <div className="loading-state">
          <div className="spinner-large"></div>
          <p>Finding your perfect matches...</p>
        </div>
      </div>
    );
  }

  if (matches.length === 0) {
    return null;
  }

  return (
    <div className="smart-matches-section">
      <div className="matches-header">
        <div>
          <h2>🎯 Recommended for You</h2>
          <p>AI-powered trip suggestions based on your profile</p>
        </div>
        <button 
          onClick={loadMatches} 
          className="btn-refresh"
          disabled={loading}
        >
          <span className="material-symbols-outlined">refresh</span>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="matches-grid">
        {matches.map((match, idx) => (
          <div 
            key={match.tripId} 
            className="match-card"
            onClick={() => navigate(`/itinerary/${match.tripId}`)}
          >
            <div className="match-badge">
              <div className="match-score">{match.matchScore}%</div>
              <span className="match-label">Match</span>
            </div>

            <div className="match-content">
              {match.trip.imageUrl && (
                <div className="match-image">
                  <img src={match.trip.imageUrl} alt={match.trip.title} />
                </div>
              )}

              <div className="match-details">
                <h3>{match.trip.title}</h3>
                <p className="match-location">
                  <span className="material-symbols-outlined">location_on</span>
                  {match.trip.locationName}
                </p>

                <div className="match-info">
                  <span className="info-item">
                    <span className="material-symbols-outlined">calendar_today</span>
                    {new Date(match.trip.date).toLocaleDateString()}
                  </span>
                  <span className="info-item">
                    <span className="material-symbols-outlined">payments</span>
                    {match.trip.budget}
                  </span>
                  <span className="info-item">
                    <span className="material-symbols-outlined">groups</span>
                    {match.trip.membersCount}
                  </span>
                </div>

                <div className="match-reason">
                  <span className="material-symbols-outlined">lightbulb</span>
                  <p>{match.reason}</p>
                </div>

                <div className="match-host">
                  <img 
                    src={match.trip.createdBy?.profilePhoto || `https://ui-avatars.com/api/?name=${match.trip.createdBy?.username || 'Host'}`} 
                    alt={match.trip.createdBy?.username || 'Host'}
                  />
                  <div>
                    <span className="host-name">{match.trip.createdBy?.name || match.trip.createdBy?.username || 'Host'}</span>
                    {match.trip.createdBy?.averageRating > 0 && (
                      <span className="host-rating">
                        Rating {match.trip.createdBy.averageRating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

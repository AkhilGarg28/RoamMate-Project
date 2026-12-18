import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../services/apiBase';
import './TravelPassport.css';

export default function TravelPassport() {
  const [passport, setPassport] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [availableAchievements, setAvailableAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      
      const [passportRes, availableRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/passport/my`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/passport/achievements/available`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (passportRes.data.success) {
        setPassport(passportRes.data.data.passport);
        setAchievements(passportRes.data.data.achievements);
      }

      if (availableRes.data.success) {
        setAvailableAchievements(availableRes.data.data);
      }
    } catch (error) {
      console.error('Fetch data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return <div className="passport-loading">Loading passport...</div>;
  }

  if (!passport) {
    return <div className="passport-error">Failed to load passport</div>;
  }

  const progressToNextLevel = (passport.totalPoints % 100);

  return (
    <div className="travel-passport-page">
      <div className="passport-header">
        <div className="passport-card">
          <div className="passport-avatar">
            <img
              src={passport.userId?.profilePhoto || passport.userId?.photoUrl || `https://ui-avatars.com/api/?name=${passport.userId?.name || 'Traveler'}`}
              alt={passport.userId?.name}
            />
            <div className="level-badge">
              <span className="material-symbols-outlined">military_tech</span>
              Level {passport.level}
            </div>
          </div>
          <div className="passport-info">
            <h2>{passport.userId?.name}</h2>
            <div className="passport-stats">
              <div className="stat-item">
                <span className="stat-value">{passport.totalPoints}</span>
                <span className="stat-label">Points</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{passport.countriesVisited?.length || 0}</span>
                <span className="stat-label">Countries</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{passport.totalTrips}</span>
                <span className="stat-label">Trips</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">{achievements.length}</span>
                <span className="stat-label">Achievements</span>
              </div>
            </div>
            <div className="level-progress">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progressToNextLevel}%` }}
                />
              </div>
              <span className="progress-text">
                {progressToNextLevel}/100 to Level {passport.level + 1}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="passport-tabs">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setActiveTab('achievements')}
        >
          Achievements
        </button>
        <button
          className={`tab-btn ${activeTab === 'countries' ? 'active' : ''}`}
          onClick={() => setActiveTab('countries')}
        >
          Countries
        </button>
      </div>

      <div className="passport-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card">
                <span className="material-symbols-outlined">add_circle</span>
                <div>
                  <h3>{passport.stats?.tripsCreated || 0}</h3>
                  <p>Trips Created</p>
                </div>
              </div>
              <div className="stat-card">
                <span className="material-symbols-outlined">group_add</span>
                <div>
                  <h3>{passport.stats?.tripsJoined || 0}</h3>
                  <p>Trips Joined</p>
                </div>
              </div>
              <div className="stat-card">
                <span className="material-symbols-outlined">rate_review</span>
                <div>
                  <h3>{passport.stats?.reviewsGiven || 0}</h3>
                  <p>Reviews Given</p>
                </div>
              </div>
              <div className="stat-card">
                <span className="material-symbols-outlined">event</span>
                <div>
                  <h3>{passport.stats?.experiencesHosted || 0}</h3>
                  <p>Experiences Hosted</p>
                </div>
              </div>
            </div>

            <div className="recent-achievements">
              <h3>Recent Achievements</h3>
              {achievements.length === 0 ? (
                <p className="no-achievements">No achievements yet. Start exploring!</p>
              ) : (
                <div className="achievements-list">
                  {achievements.slice(0, 6).map(achievement => (
                    <div key={achievement._id} className="achievement-item unlocked">
                      <span className="material-symbols-outlined">{achievement.icon}</span>
                      <div>
                        <h4>{achievement.title}</h4>
                        <p>{achievement.description}</p>
                        <span className="points">+{achievement.points} points</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="achievements-tab">
            <div className="achievements-grid">
              {availableAchievements.map(achievement => (
                <div
                  key={achievement.type}
                  className={`achievement-card ${achievement.unlocked ? 'unlocked' : 'locked'}`}
                >
                  <span className="material-symbols-outlined">{achievement.icon}</span>
                  <h4>{achievement.title}</h4>
                  <p>{achievement.description}</p>
                  <div className="achievement-footer">
                    <span className="points">{achievement.points} points</span>
                    {achievement.unlocked && (
                      <span className="unlocked-badge">
                        <span className="material-symbols-outlined">check_circle</span>
                        Unlocked
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'countries' && (
          <div className="countries-tab">
            <h3>Countries Visited ({passport.countriesVisited?.length || 0})</h3>
            {passport.countriesVisited && passport.countriesVisited.length > 0 ? (
              <div className="countries-grid">
                {passport.countriesVisited.map((country, idx) => (
                  <div key={idx} className="country-card">
                    <span className="material-symbols-outlined">flag</span>
                    <div>
                      <h4>{country.country}</h4>
                      <p>{new Date(country.visitedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-countries">No countries visited yet. Start your journey!</p>
            )}

            <h3 style={{ marginTop: '2rem' }}>Cities Visited ({passport.citiesVisited?.length || 0})</h3>
            {passport.citiesVisited && passport.citiesVisited.length > 0 ? (
              <div className="cities-grid">
                {passport.citiesVisited.map((city, idx) => (
                  <div key={idx} className="city-card">
                    <span className="material-symbols-outlined">location_city</span>
                    <div>
                      <h4>{city.city}</h4>
                      <p>{city.country} • {new Date(city.visitedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-cities">No cities visited yet</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

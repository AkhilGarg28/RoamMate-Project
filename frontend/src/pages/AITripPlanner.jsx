import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateTripPlan, saveTripPlan } from '../services/aiService';
import { getLocalCurrencyInfoSync, formatBudget } from '../utils/currency';
import './AITripPlanner.css';

export default function AITripPlanner() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tripPlan, setTripPlan] = useState(null);
  const [activeTab, setActiveTab] = useState('itinerary');

  const currencyInfo = getLocalCurrencyInfoSync();

  const [formData, setFormData] = useState({
    destination: '',
    days: 3,
    budget: 10000,
    currency: currencyInfo.code,
    currencySymbol: currencyInfo.symbol,
    groupType: 'Solo',
    interests: []
  });

  const interestOptions = [
    'Adventure',
    'Culture',
    'Food',
    'Nature',
    'History',
    'Photography',
    'Shopping',
    'Nightlife',
    'Relaxation'
  ];

  const itineraryDays = Array.isArray(tripPlan?.itinerary) ? tripPlan.itinerary : [];
  const packingList = Array.isArray(tripPlan?.packingList) ? tripPlan.packingList : [];
  const budgetBreakdown = tripPlan?.budgetBreakdown && typeof tripPlan.budgetBreakdown === 'object'
    ? tripPlan.budgetBreakdown
    : {};
  const localTips = Array.isArray(tripPlan?.localTips) ? tripPlan.localTips : [];

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(item => item !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await generateTripPlan(formData);
      if (!result.success) {
        throw new Error(result.error || 'Failed to generate trip plan.');
      }

      setTripPlan(result.data);
    } catch (err) {
      console.error('Failed to generate trip plan:', err);

      // Handle auth/token errors
      const status = err.response?.status;
      if (status === 401 || status === 400 || err.response?.data?.error === 'Invalid token') {
        setError('⚠️ Your session has expired. Please log out and log in again to continue.');
      } else {
        setError(err.response?.data?.error || err.message || 'Failed to generate trip plan. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!tripPlan || saving) return;

    setSaving(true);
    setError('');

    try {
      const result = await saveTripPlan({
        tripPlan,
        destination: formData.destination,
        days: formData.days,
        budget: formData.budget
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to save trip plan.');
      }

      const tripId = result.data?._id;
      navigate(tripId ? `/itinerary/${tripId}` : '/dashboard');
    } catch (err) {
      console.error('Failed to save trip plan:', err);
      setError(err.response?.data?.error || err.message || 'Failed to save trip plan. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ai-planner-layout main-content">
      <div className="ai-planner-container">
        <div className="planner-header">
          <h1>AI Trip Planner</h1>
          <p>Let AI create your perfect itinerary in seconds</p>
        </div>

        {error && (
          <div className="planner-error" role="alert">
            {error}
          </div>
        )}

        {!tripPlan ? (
          <form onSubmit={handleGenerate} className="planner-form">
            <div className="form-group">
              <label>Destination</label>
              <input
                type="text"
                placeholder="e.g., Paris, Bali, Tokyo"
                value={formData.destination}
                onChange={event => setFormData({ ...formData, destination: event.target.value })}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Number of Days</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={formData.days}
                  onChange={event => setFormData({ ...formData, days: Number(event.target.value) || 1 })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Budget ({formData.currencySymbol})</label>
                <input
                  type="number"
                  min="1000"
                  step="1000"
                  value={formData.budget}
                  onChange={event => setFormData({ ...formData, budget: Number(event.target.value) || 0 })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Group Type</label>
                <select
                  value={formData.groupType}
                  onChange={event => setFormData({ ...formData, groupType: event.target.value })}
                >
                  <option value="Solo">Solo</option>
                  <option value="Couple">Couple</option>
                  <option value="Family">Family</option>
                  <option value="Friends">Friends</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Interests (Select all that apply)</label>
              <div className="interests-grid">
                {interestOptions.map(interest => (
                  <button
                    key={interest}
                    type="button"
                    className={`interest-chip ${formData.interests.includes(interest) ? 'active' : ''}`}
                    onClick={() => handleInterestToggle(interest)}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-generate" disabled={loading}>
              {loading ? (
                <>
                  <div className="spinner"></div>
                  Generating...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">auto_awesome</span>
                  Generate Trip Plan
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="trip-plan-result">
            <div className="result-header">
              <div>
                <h2>{tripPlan.tripTitle || tripPlan.title}</h2>
                <p>{tripPlan.summary}</p>
              </div>
              <div className="result-actions">
                <button onClick={() => setTripPlan(null)} className="btn-secondary">
                  <span className="material-symbols-outlined">refresh</span>
                  New Plan
                </button>
                <button onClick={handleSave} className="btn-primary" disabled={saving}>
                  <span className="material-symbols-outlined">save</span>
                  {saving ? 'Saving...' : 'Save Itinerary'}
                </button>
              </div>
            </div>

            <div className="tabs">
              <button
                className={`tab ${activeTab === 'itinerary' ? 'active' : ''}`}
                onClick={() => setActiveTab('itinerary')}
              >
                <span className="material-symbols-outlined">event_note</span>
                Itinerary
              </button>
              <button
                className={`tab ${activeTab === 'packing' ? 'active' : ''}`}
                onClick={() => setActiveTab('packing')}
              >
                <span className="material-symbols-outlined">backpack</span>
                Packing List
              </button>
              <button
                className={`tab ${activeTab === 'budget' ? 'active' : ''}`}
                onClick={() => setActiveTab('budget')}
              >
                <span className="material-symbols-outlined">payments</span>
                Budget
              </button>
              <button
                className={`tab ${activeTab === 'tips' ? 'active' : ''}`}
                onClick={() => setActiveTab('tips')}
              >
                <span className="material-symbols-outlined">lightbulb</span>
                Local Tips
              </button>
            </div>

            <div className="tab-content">
              {activeTab === 'itinerary' && (
                <div className="itinerary-view">
                  {itineraryDays.map((day, dayIndex) => (
                    <div key={`${day.day}-${dayIndex}`} className="day-card">
                      <div className="day-header">
                        <h3>Day {day.day}</h3>
                        <span className="day-theme">{day.theme}</span>
                      </div>
                      <div className="activities-list">
                        {(Array.isArray(day.activities) ? day.activities : []).map((activity, activityIndex) => (
                          <div key={`${activity.time}-${activityIndex}`} className="activity-item">
                            <div className="activity-time">{activity.time}</div>
                            <div className="activity-details">
                              <h4>{activity.activity}</h4>
                              {activity.tip && <p className="activity-tip">{activity.tip}</p>}
                              <span className="activity-cost">
                                {formatBudget(Number(activity.cost) || 0, formData.currency)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'packing' && (
                <div className="packing-view">
                  <div className="packing-grid">
                    {packingList.map((item, index) => (
                      <div key={`${item}-${index}`} className="packing-item">
                        <span className="material-symbols-outlined">check_circle</span>
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'budget' && (
                <div className="budget-view">
                  <div className="budget-breakdown">
                    {Object.entries(budgetBreakdown).map(([category, amount]) => (
                      <div key={category} className="budget-item">
                        <div className="budget-label">
                          {category.charAt(0).toUpperCase() + category.slice(1)}
                        </div>
                        <div className="budget-bar">
                          <div
                            className="budget-fill"
                            style={{
                              width: `${Math.min(100, Math.max(0, ((Number(amount) || 0) / formData.budget) * 100))}%`
                            }}
                          ></div>
                        </div>
                        <div className="budget-amount">
                          {formatBudget(Number(amount) || 0, formData.currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="budget-total">
                    <span>Total Budget</span>
                    <span className="total-amount">
                      {formatBudget(formData.budget, formData.currency)}
                    </span>
                  </div>
                  <div className="best-time">
                    <h4>Best Time to Visit</h4>
                    <p>{tripPlan.bestTimeToVisit}</p>
                  </div>
                </div>
              )}

              {activeTab === 'tips' && (
                <div className="tips-view">
                  {localTips.map((tip, index) => (
                    <div key={`${tip}-${index}`} className="tip-card">
                      <span className="material-symbols-outlined tip-icon">lightbulb</span>
                      <p>{tip}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import TopNavBar from '../components/layout/TopNavBar';
import { toast } from 'react-hot-toast';
import ReviewModal from '../components/modals/ReviewModal';
import './Dashboard.css';

const API_DASHBOARD = 'http://localhost:5000/api/trips/dashboard/me';
const API_TRIPS = 'http://localhost:5000/api/trips';

export default function Dashboard({ user, onLogout }) {
  const [data, setData] = useState({ hosted: [], pendingSent: [], joined: [], incomingRequests: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('hosted');
  const [selectedReviewTrip, setSelectedReviewTrip] = useState(null);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(API_DASHBOARD, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Delete this trip permanently? All messages and requests will be erased.")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.delete(`${API_TRIPS}/${tripId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Trip deleted.");
      fetchDashboard();
    } catch (err) {
      toast.error("Failed to delete trip.");
    }
  };

  const handleRequest = async (tripId, requesterId, action) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_TRIPS}/${tripId}/respond`, {
        requesterId, action
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Request ${action}ed`);
      fetchDashboard();
    } catch (err) {
      toast.error(`Failed to ${action} request.`);
    }
  };

  const handleKeepChatting = async (tripId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`http://localhost:5000/api/messages/prejoin`, 
        { tripId }, 
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      navigate('/messages');
    } catch (err) {
      toast.error('Failed to start chat.');
    }
  };

  const stats = [
    { label: 'Hosted Trips', value: data.hosted.length, icon: 'flight_takeoff', color: '#10B981' },
    { label: 'Pending Requests Sent', value: data.pendingSent.length, icon: 'hourglass_empty', color: '#F59E0B' },
    { label: 'Joined Active', value: data.joined.length, icon: 'groups', color: '#3B82F6' },
    { label: 'Action Required', value: data.incomingRequests.length, icon: 'notifications_active', color: '#EF4444' }
  ];

  return (
    <div className="dashboard-layout">
      <TopNavBar user={user} onLogout={onLogout} />
      <main className="dashboard-main max-w-7xl mx-auto">
        <header className="dashboard-header">
          <h1>My Trips <span>Dashboard</span></h1>
          <p>Manage your hosted adventures, group chats, and joining statuses all in one place.</p>
        </header>

        <section className="stats-grid">
          {stats.map(s => (
            <div key={s.label} className="stat-card glass-panel" style={{ borderTop: `4px solid ${s.color}` }}>
               <span className="material-symbols-outlined stat-icon" style={{ color: s.color }}>{s.icon}</span>
               <div className="stat-info">
                 <h3>{s.value}</h3>
                 <p>{s.label}</p>
               </div>
            </div>
          ))}
        </section>

        <section className="dashboard-content-box glass-panel">
          <nav className="dashboard-tabs">
            {['hosted', 'incoming', 'sent', 'joined'].map(tab => (
              <button 
                key={tab} 
                className={`dash-tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>

          <div className="tab-pane">
            {loading ? (
              <p className="loading-state">Syncing Dashboard...</p>
            ) : (
              <>
                {/* HOSTED TRIPS */}
                {activeTab === 'hosted' && (
                  <div className="card-list">
                    {data.hosted.length === 0 && <p className="empty">You aren't hosting any trips yet.</p>}
                    {data.hosted.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">location_on</span> {trip.locationName}</p>
                            <p><span className="material-symbols-outlined">calendar_today</span> {new Date(trip.date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="trip-actions">
                          <button className="dash-btn primary" onClick={() => navigate(`/itinerary/${trip._id}`)}>Itinerary</button>
                          <button className="dash-btn danger" onClick={() => handleDeleteTrip(trip._id)}>Delete Trip</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* INCOMING REQUESTS */}
                {activeTab === 'incoming' && (
                  <div className="card-list">
                    {data.incomingRequests.length === 0 && <p className="empty">No pending join requests from other travelers.</p>}
                    {data.incomingRequests.map((req, idx) => (
                      <div key={idx} className="dash-req-card">
                        <img src={req.requester?.profilePhoto || `https://ui-avatars.com/api/?name=${req.requester?.username || 'U'}`} alt="avatar" />
                        <div className="req-body">
                          <h4>{req.requester?.username || 'Unknown'} <span style={{fontWeight:'normal', color:'#94A3B8'}}>requested to join</span> {req.tripName}</h4>
                          <p className="req-msg">"{req.message}"</p>
                        </div>
                        <div className="req-btns">
                          <button className="dash-btn accept" onClick={() => handleRequest(req.tripId, req.requester?._id, 'accept')}>Accept</button>
                          <button className="dash-btn reject" onClick={() => handleRequest(req.tripId, req.requester?._id, 'reject')}>Reject</button>
                          <button className="dash-btn primary" onClick={() => handleKeepChatting(req.tripId)}>Chat</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* SENT REQUESTS */}
                {activeTab === 'sent' && (
                  <div className="card-list">
                    {data.pendingSent.length === 0 && <p className="empty">You have no pending outgoing requests.</p>}
                    {data.pendingSent.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">location_on</span> {trip.locationName}</p>
                            <p className="status-badge pending">Status: Pending Approval</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* JOINED TRIPS */}
                {activeTab === 'joined' && (
                  <div className="card-list">
                    {data.joined.length === 0 && <p className="empty">You aren't participating in any active groups yet.</p>}
                    {data.joined.map(trip => (
                      <div key={trip._id} className="dash-trip-card">
                        <div className="trip-card-main">
                          <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=200&fit=crop'} alt="Trip" />
                          <div>
                            <h4>{trip.title || trip.locationName}</h4>
                            <p><span className="material-symbols-outlined">group</span> {trip.acceptedMembers?.length + 1} Members</p>
                            <p className="status-badge accepted">Status: Active Member</p>
                          </div>
                        </div>
                        <div className="trip-actions">
                          {trip.status === 'completed' && (
                            <button className="dash-btn accept" onClick={() => setSelectedReviewTrip(trip)}>Leave a Review</button>
                          )}
                          <button className="dash-btn primary" onClick={() => navigate(`/itinerary/${trip._id}`)}>Itinerary</button>
                          <button className="dash-btn primary" onClick={() => navigate('/messages')}>Go to Chat</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      {selectedReviewTrip && (
        <ReviewModal
          trip={selectedReviewTrip}
          targetUser={selectedReviewTrip.createdBy}
          onClose={() => setSelectedReviewTrip(null)}
        />
      )}
    </div>
  );
}

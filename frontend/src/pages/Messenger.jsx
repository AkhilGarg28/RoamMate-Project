import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ChatMessenger from '../components/ChatMessenger';
import { API_BASE_URL } from '../config';
import './Messenger.css';

const API_URL = `${API_BASE_URL}/api/trips`;

// Trip chats the signed-in user can access: trips they host plus trips
// where their join request was accepted. Pending join requests for trips
// they host are shown in the second tab.
export default function Messenger({ user }) {
  const [activeTab, setActiveTab] = useState('conversations'); // 'conversations' | 'requests'
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTrips = useCallback(async () => {
    try {
      // includeArchived so chats for past trips remain accessible.
      const res = await axios.get(`${API_URL}?includeArchived=true`);
      const mine = res.data.filter((trip) => {
        const hostId = trip.createdBy?._id || trip.createdBy;
        const isHost = hostId === user.id;
        const isMember = (trip.acceptedMembers || []).some(
          (member) => (member?._id || member) === user.id
        );
        return isHost || isMember;
      });
      setTrips(mine);
      setSelectedTrip((prev) => mine.find((t) => t._id === prev?._id) || mine[0] || null);
    } catch (err) {
      console.error(err);
      setError('Could not load your trip conversations. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const pendingRequests = trips
    .filter((trip) => (trip.createdBy?._id || trip.createdBy) === user.id)
    .flatMap((trip) =>
      (trip.pendingRequests || []).map((request) => ({ trip, request }))
    );

  const handleRespond = async (tripId, requesterId, action) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(
        `${API_URL}/${tripId}/respond`,
        { requesterId, action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTrips();
    } catch (err) {
      console.error(err);
      setError('Could not update that join request. Please try again.');
    }
  };

  const visibleTrips = trips.filter((trip) =>
    `${trip.title} ${trip.locationName}`
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="messenger-layout">
      <div className="messenger-container max-w-7xl mx-auto">
        {/* Left Panel: Lists & Controls */}
        <aside className="messenger-sidebar">
          <div className="messenger-tabs glass-panel">
            <button
              className={`msg-tab-btn ${activeTab === 'conversations' ? 'active' : ''}`}
              onClick={() => setActiveTab('conversations')}
            >
              Trip Chats
            </button>
            <button
              className={`msg-tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              Join Requests
              {pendingRequests.length > 0 && (
                <span className="msg-badge">{pendingRequests.length}</span>
              )}
            </button>
          </div>

          {activeTab === 'conversations' && (
            <>
              <div className="msg-search-wrapper">
                <span className="material-symbols-outlined msg-search-icon">search</span>
                <input
                  type="text"
                  placeholder="Search your trips..."
                  className="msg-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="msg-chat-list no-scrollbar">
                {loading && <p className="chat-preview">Loading your trips...</p>}
                {!loading && visibleTrips.length === 0 && (
                  <p className="chat-preview">
                    No trip chats yet. Create a trip or join one from Discover to
                    start chatting.
                  </p>
                )}
                {visibleTrips.map((trip) => (
                  <div
                    key={trip._id}
                    className={`chat-list-item ${selectedTrip?._id === trip._id ? 'active' : ''}`}
                    onClick={() => setSelectedTrip(trip)}
                  >
                    <div className="chat-item-content">
                      <div className="chat-item-header">
                        <h4>{trip.title}</h4>
                        <span className="chat-time">
                          {new Date(trip.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="chat-preview">
                        {trip.locationName}
                        {trip.status === 'archived' ? ' · Archived' : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'requests' && (
            <div className="msg-chat-list no-scrollbar">
              {pendingRequests.length === 0 && (
                <p className="chat-preview">No pending join requests for your trips.</p>
              )}
              {pendingRequests.map(({ trip, request }) => (
                <div key={request._id} className="request-card">
                  <p className="req-name">{request.userId?.username || 'Traveller'}</p>
                  <p className="req-trip">{trip.title} · {trip.locationName}</p>
                  {request.message && <p className="req-msg">“{request.message}”</p>}
                  <div className="req-actions">
                    <button
                      className="btn-accept"
                      onClick={() =>
                        handleRespond(trip._id, request.userId?._id, 'accept')
                      }
                    >
                      Accept
                    </button>
                    <button
                      className="btn-reject"
                      onClick={() =>
                        handleRespond(trip._id, request.userId?._id, 'reject')
                      }
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && <p className="chat-preview">{error}</p>}
        </aside>

        {/* Right Panel: Selected trip chat */}
        <main className="messenger-main">
          {selectedTrip ? (
            <ChatMessenger
              key={selectedTrip._id}
              trip={selectedTrip}
              user={user}
              onClose={() => setSelectedTrip(null)}
            />
          ) : (
            <p className="chat-preview">
              {loading
                ? 'Loading...'
                : 'Select a trip chat to see messages here.'}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

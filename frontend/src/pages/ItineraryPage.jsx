import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import ItineraryBuilder from '../components/ItineraryBuilder';
import { useUser } from '../context/UserContext';
import { API_BASE_URL } from '../services/apiBase';

const getId = (value) => {
  if (!value) return '';
  return String(value._id || value.id || value);
};

export default function ItineraryPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTrip = async () => {
      setLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('roammate_token');
        const response = await axios.get(`${API_BASE_URL}/trips/${tripId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        setTrip(response.data);
      } catch (err) {
        console.error('Failed to load trip:', err);
        setError(err.response?.data?.error || 'Failed to load trip itinerary.');
      } finally {
        setLoading(false);
      }
    };

    fetchTrip();
  }, [tripId]);

  const userId = getId(user);
  const hostId = getId(trip?.createdBy || trip?.host);
  const memberIds = Array.isArray(trip?.acceptedMembers || trip?.members)
    ? (trip.acceptedMembers || trip.members).map(getId)
    : [];
  const isHost = Boolean(userId && hostId && userId === hostId);
  const isMember = Boolean(userId && memberIds.includes(userId));

  return (
    <div className="main-content" style={{ minHeight: '100vh', padding: '2rem' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="btn-secondary"
          style={{ marginBottom: '1rem' }}
        >
          Back to dashboard
        </button>

        {loading && <div className="itinerary-loading">Loading itinerary...</div>}

        {!loading && error && (
          <div className="planner-error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && trip && (
          <>
            <header style={{ marginBottom: '1.5rem' }}>
              <h1 style={{ margin: 0 }}>{trip.title || trip.locationName}</h1>
              <p style={{ marginTop: '0.5rem', color: 'var(--lp-text-secondary, #64748B)' }}>
                {trip.locationName}
              </p>
            </header>

            <ItineraryBuilder tripId={tripId} isHost={isHost} isMember={isMember} />
          </>
        )}
      </div>
    </div>
  );
}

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
    <div className="itinerary-page">
      <div className="itinerary-page-inner">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="btn-secondary"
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
            <header className="itinerary-page-head">
              <h1>{trip.title || trip.locationName}</h1>
              <p>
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

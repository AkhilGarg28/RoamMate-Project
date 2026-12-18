import { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import { toast } from 'react-hot-toast';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { API_BASE_URL } from '../services/apiBase';
import 'react-lazy-load-image-component/src/effects/blur.css';
import TiltCard from './TiltCard';
import './TripListCard.css';

export default function TripListCard({ trip, onSelectTrip }) {
  const { user } = useUser();
  const [isSaved, setIsSaved] = useState(() => Boolean(user?.savedTrips?.includes(trip._id)));

  const handleSaveToggle = async (e) => {
    e.stopPropagation();
    if (!user) return toast.error("Please login to save trips.");
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`${API_BASE_URL}/trips/${trip._id}/save`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsSaved(res.data.isSaved);
      toast.success(res.data.isSaved ? "Saved to wishlist!" : "Removed from wishlist");
    } catch {
      toast.error('Failed to save trip');
    }
  };

  // Safe fallback evaluations
  const budgetVal = trip.budget ? `₹${Number(trip.budget).toLocaleString('en-IN')}` : 'TBD';
  const imageUrl = trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop';
  
  const tripDate = new Date(trip.date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Calculate fields consistently on hash to preserve integrity
  const tripIdStr = trip._id || '000000000000000000000000';
  const durationDays = (parseInt(tripIdStr.substring(0, 8), 16) % 10) + 3; // 3 to 12 days
  const maxSpots = trip.membersCount || 6;
  const joinedCount = trip.acceptedMembers?.length || 1;
  const spotsLeft = Math.max(0, maxSpots - joinedCount);

  // Host Details
  const hostName = trip.createdBy?.username || trip.hostId?.username || 'Explorer';
  const hostAvatar = trip.createdBy?.profilePhoto || trip.hostId?.profilePhoto || `https://ui-avatars.com/api/?name=${hostName}`;

  // Get prime travel style or fallback tag
  const travelStyleTag = trip.tags?.[0] || (trip.tripType === 'Group' ? '🎒 Backpacking' : '🧭 Adventure');

  return (
    <TiltCard maxTilt={6} lift={5} style={{ height: '100%' }}>
    <Motion.div
      className="trip-card glass-panel"
      whileHover={{ y: -3, scale: 1.008 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      {/* Top Image Section */}
      <div className="trip-card-image">
        <LazyLoadImage
          alt={trip.locationName}
          effect="blur"
          src={imageUrl}
          width="100%"
          height="100%"
          wrapperClassName="card-image-loader"
        />
        
        {/* Style Badge */}
        <div className="trip-type-badge">
          {trip.tripType ? (trip.tripType === 'Group' ? '👥 Group' : '👤 Solo') : travelStyleTag}
        </div>
        
        {/* Wishlist Button */}
        <button 
          className="trip-save-btn"
          onClick={handleSaveToggle}
          aria-label={isSaved ? "Remove from saved trips" : "Save trip"}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isSaved ? '"FILL" 1' : '"FILL" 0' }}>
            favorite
          </span>
        </button>

        {/* Spot Indicator Bottom Left */}
        <div className="trip-spots-pill">
          {spotsLeft === 0 ? '🚫 Filled' : `🔥 ${spotsLeft} spot${spotsLeft > 1 ? 's' : ''} left`}
        </div>
      </div>
      
      {/* Content Details */}
      <div className="trip-card-content">
        <div className="trip-header-row">
          <span className="trip-card-location">{trip.locationName}</span>
          <span className="trip-card-duration">⏱️ {durationDays} Days</span>
        </div>

        <h3 className="trip-title" title={trip.title || trip.locationName || 'Trip'}>
          {trip.title ? (trip.title.length > 36 ? `${trip.title.substring(0, 36)}...` : trip.title) : (trip.locationName || 'Unnamed Trip')}
        </h3>
        
        {/* Host Avatar Row */}
        <div className="trip-host-row">
          <img src={hostAvatar} alt={hostName} className="trip-host-avatar" />
          <div className="trip-host-info">
            <span className="trip-host-label">Hosted by</span>
            <span className="trip-host-name">{hostName}</span>
          </div>
        </div>

        {/* Info Grid (Budget & Dates) */}
        <div className="trip-details">
          <div className="trip-detail-item">
            <span className="material-symbols-outlined">payments</span>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="detail-val font-bold">{budgetVal}</span>
              <span className="detail-lbl">total budget</span>
            </div>
          </div>
          <div className="trip-detail-item">
            <span className="material-symbols-outlined">event</span>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="detail-val">{tripDate}</span>
              <span className="detail-lbl">departure</span>
            </div>
          </div>
        </div>
        
        {/* Summary Description */}
        {trip.description && (
          <p className="trip-desc-preview">
            {trip.description.length > 70 ? `${trip.description.substring(0, 70)}...` : trip.description}
          </p>
        )}

        <div className="card-footer-row">
          <span className="members-indicator">
            👥 {joinedCount} traveler{joinedCount > 1 ? 's' : ''} joined
          </span>
          <button 
            className="btn-join-trip primary-gradient"
            onClick={() => onSelectTrip(trip)}
          >
            View Details
          </button>
        </div>
      </div>
    </Motion.div>
    </TiltCard>
  );
}

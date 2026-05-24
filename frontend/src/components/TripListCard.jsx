import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import { toast } from 'react-hot-toast';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import './TripListCard.css';

export default function TripListCard({ trip, onSelectTrip }) {
  const { user } = useUser();
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (user?.savedTrips?.includes(trip._id)) {
      setIsSaved(true);
    }
  }, [user, trip._id]);

  const handleSaveToggle = async (e) => {
    e.stopPropagation();
    if (!user) return toast.error("Please login to save trips.");
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`http://localhost:5000/api/trips/${trip._id}/save`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsSaved(res.data.isSaved);
      toast.success(res.data.isSaved ? "Saved to wishlist!" : "Removed from wishlist");
    } catch (err) {
      toast.error('Failed to save trip');
    }
  };
  // Graceful fallbacks for old DB records without these fields
  const budget = trip.budget ? `$${trip.budget}` : 'TBD';
  const imageUrl = trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop';
  
  const tripDate = new Date(trip.date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <motion.div 
      className="trip-card glass-panel"
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <div className="trip-card-image" style={{position: 'relative', overflow: 'hidden'}}>
        <LazyLoadImage
          alt={trip.locationName}
          effect="blur"
          src={imageUrl}
          width="100%"
          height="100%"
          style={{ objectFit: 'cover' }}
        />
        <div className="trip-type-badge">
          {trip.tripType === 'Group' ? '👥 Group' : '👤 Solo'}
        </div>
        <button 
          className="trip-save-btn glow-card"
          onClick={handleSaveToggle}
          style={{
            position: 'absolute', top: '10px', right: '10px', background: 'rgba(15, 23, 42, 0.6)', 
            border: 'none', borderRadius: '50%', width: '36px', height: '36px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            color: isSaved ? '#EF4444' : '#fff', backdropFilter: 'blur(5px)'
          }}
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: isSaved ? '"FILL" 1' : '"FILL" 0' }}>favorite</span>
        </button>
      </div>
      
      <div className="trip-card-content">
        <h3 className="trip-title">{trip.locationName}</h3>
        <p className="trip-host">Hosted by <span>{trip.hostId?.username || 'Unknown'}</span></p>
        
        <div className="trip-details">
          <div className="trip-detail-item">
            <span className="material-symbols-outlined">payments</span>
            <span>{budget}</span>
          </div>
          <div className="trip-detail-item">
            <span className="material-symbols-outlined">calendar_today</span>
            <span>{tripDate}</span>
          </div>
        </div>
        
        {trip.description && (
          <p className="trip-desc-preview">
            {trip.description.length > 60 ? `${trip.description.substring(0, 60)}...` : trip.description}
          </p>
        )}
        
        <button 
          className="btn-join-trip primary-gradient"
          onClick={() => onSelectTrip(trip)}
        >
          View Details
        </button>
      </div>
    </motion.div>
  );
}

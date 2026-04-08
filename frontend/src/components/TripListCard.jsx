import { motion } from 'framer-motion';
import './TripListCard.css';

export default function TripListCard({ trip, onSelectTrip }) {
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
      <div className="trip-card-image" style={{ backgroundImage: `url(${imageUrl})` }}>
        <div className="trip-type-badge">
          {trip.tripType === 'Group' ? '👥 Group' : '👤 Solo'}
        </div>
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
          View Details & Join
        </button>
      </div>
    </motion.div>
  );
}

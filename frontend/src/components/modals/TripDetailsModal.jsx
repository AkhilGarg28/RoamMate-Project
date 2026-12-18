import React, { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../services/apiBase';
import './TripDetailsModal.css';

export default function TripDetailsModal({ trip, onClose }) {
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [budgetConfidence, setBudgetConfidence] = useState(null);
  const navigate = useNavigate();

  React.useEffect(() => {
    if (trip && trip._id) {
      const fetchConfidence = async () => {
        try {
          const token = localStorage.getItem('roammate_token');
          const res = await axios.get(`${API_BASE_URL}/trips/${trip._id}/budget-confidence`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setBudgetConfidence(res.data);
        } catch (err) {
          console.error("Failed to load budget confidence", err);
        }
      };
      fetchConfidence();
    }
  }, [trip]);

  if (!trip) return null;

  const budget = trip.budget ? `₹${trip.budget.toLocaleString()}` : 'TBD';
  const imageUrl = trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop';
  
  const tripDate = new Date(trip.date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const handleSendRequest = async () => {
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/trips/${trip._id}/request`, 
        { message }, 
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      toast.success('Request sent successfully!');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to send request');
      console.error(err);
      setIsSubmitting(false);
    }
  };

  const handleAskHost = async () => {
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/messages/prejoin`, 
        { tripId: trip._id }, 
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      toast.success('Chat started! Redirecting to messenger...');
      onClose();
      navigate('/messages');
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to start chat');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <Motion.div 
        className="modal-content glass-panel"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close-btn" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="modal-header-image" style={{ backgroundImage: `url(${imageUrl})` }}>
          <div className="host-overlay">
            <img 
              src={trip.createdBy?.profilePhoto || `https://ui-avatars.com/api/?name=${trip.createdBy?.username || 'Host'}`} 
              alt="Host" 
              className="host-avatar" 
            />
            <span className="host-name">Hosted by {trip.createdBy?.username || 'Unknown'}</span>
          </div>
        </div>

        <div className="modal-body">
          <div className="modal-title-row">
            <h2>{trip.title || trip.locationName}</h2>
            <div className={`trip-badge ${trip.tripType === 'Group' ? 'group' : 'solo'}`}>
              {trip.tripType === 'Group' ? '👥 Group' : '👤 Solo'}
            </div>
          </div>
          <p className="modal-location">
            <span className="material-symbols-outlined">location_on</span> {trip.locationName}
          </p>

          <div className="modal-stats">
            <div className="stat-box">
              <span className="material-symbols-outlined">payments</span>
              <span>{budget}</span>
            </div>
            <div className="stat-box">
              <span className="material-symbols-outlined">calendar_today</span>
              <span>{tripDate}</span>
            </div>
            <div className="stat-box">
              <span className="material-symbols-outlined">group</span>
              <span>{trip.membersCount} Members</span>
            </div>
          </div>

          {budgetConfidence && (
            <div style={{background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem'}}>
                <h4 style={{margin:0, display:'flex', alignItems:'center', gap:'0.5rem', color: 'var(--lp-primary)'}}>
                  <span className="material-symbols-outlined">analytics</span> Smart Budget Confidence
                </h4>
                <b style={{color: budgetConfidence.confidence > 70 ? '#10B981' : '#F59E0B'}}>{budgetConfidence.confidence}%</b>
              </div>
              <p style={{margin:0, fontSize: '0.85rem', color: 'var(--lp-text-secondary)'}}>{budgetConfidence.suggestion}</p>
            </div>
          )}

          <div className="modal-description">
            <h3>The Game Plan</h3>
            <p>{trip.description || "No description provided."}</p>
          </div>

          <div className="modal-join-section">
            <label htmlFor="joinMessage">Why you'd be a good travel buddy?</label>
            <textarea 
              id="joinMessage"
              placeholder="Introduce yourself and let the host know why you'd be a great fit!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows="3"
            />
            <div style={{display: 'flex', gap: '1rem'}}>
              <button 
                className="btn-send-request primary-gradient"
                onClick={handleSendRequest}
                disabled={isSubmitting}
                style={{flex: 1}}
              >
                {isSubmitting ? 'Sending...' : 'Send Join Request'}
              </button>
              <button 
                className="btn-ask-host"
                onClick={handleAskHost}
                disabled={isSubmitting}
                style={{
                  flex: 1, 
                  background: 'transparent', 
                  border: '1px solid var(--primary)', 
                  color: 'var(--primary)', 
                  borderRadius: 'var(--radius-md)', 
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Ask Host
              </button>
            </div>
          </div>
        </div>
      </Motion.div>
    </div>
  );
}

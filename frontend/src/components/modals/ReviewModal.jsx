import React, { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL } from '../../services/apiBase';
import './TripDetailsModal.css'; // Inherit modal styles

export default function ReviewModal({ targetUser, trip, onClose }) {
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitReview = async () => {
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/reviews`, {
        targetUserId: targetUser._id || targetUser.id,
        tripId: trip._id,
        rating,
        reviewText
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Review submitted successfully!');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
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
        style={{maxWidth: '450px'}}
      >
        <button className="modal-close-btn" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="modal-body" style={{paddingTop: '2rem'}}>
          <h2 style={{textAlign: 'center', marginBottom: '1rem'}}>Review {targetUser?.username}</h2>
          <p style={{textAlign: 'center', color: 'var(--lp-text-secondary)', marginBottom: '1.5rem'}}>
            How was your trip experience for "{trip?.title || trip?.locationName}"?
          </p>

          <div style={{display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem'}}>
            {[1, 2, 3, 4, 5].map((star) => (
              <span 
                key={star}
                className="material-symbols-outlined"
                style={{
                   cursor: 'pointer', 
                   fontSize: '2rem', 
                   color: star <= rating ? '#F59E0B' : '#334155',
                   transition: 'color 0.2s'
                }}
                onClick={() => setRating(star)}
              >
                star
              </span>
            ))}
          </div>

          <div className="modal-join-section">
            <textarea 
              placeholder="What did you like? Anything they could improve?"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows="4"
              maxLength="500"
            />
            <button 
              className="btn-send-request primary-gradient"
              onClick={handleSubmitReview}
              disabled={isSubmitting}
              style={{marginTop: '1rem'}}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </div>
      </Motion.div>
    </div>
  );
}

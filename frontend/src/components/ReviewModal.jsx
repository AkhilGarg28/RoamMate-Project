import { useState } from 'react';
import StarRating from './StarRating';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL } from '../services/apiBase';
import './ReviewModal.css';

export default function ReviewModal({ trip, reviewee, type, onClose, onSuccess }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    if (!comment.trim()) {
      toast.error('Please write a comment');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/reviews`,
        {
          revieweeId: reviewee._id,
          tripId: trip._id,
          rating,
          comment: comment.trim(),
          type
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success('Review submitted!');
        onSuccess?.();
        onClose();
      }
    } catch (error) {
      console.error('Submit review error:', error);
      toast.error(error.response?.data?.error || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="review-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Rate Your Experience</h2>
          <button onClick={onClose} className="btn-close">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="reviewee-info">
          <img 
            src={reviewee.profilePhoto || reviewee.photoUrl || `https://ui-avatars.com/api/?name=${reviewee.name || reviewee.username || 'User'}`}
            alt={reviewee.name || reviewee.username}
          />
          <div>
            <h3>{reviewee.name}</h3>
            <p>{type === 'host' ? 'Trip Host' : 'Trip Member'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Your Rating</label>
            <StarRating 
              rating={rating} 
              onRate={setRating}
              size="large"
            />
          </div>

          <div className="form-group">
            <label>Your Review</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this person..."
              maxLength={500}
              rows={5}
              required
            />
            <span className="char-count">{comment.length}/500</span>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

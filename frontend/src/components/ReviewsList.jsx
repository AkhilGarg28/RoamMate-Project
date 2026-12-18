import { useState, useEffect, useCallback } from 'react';
import StarRating from './StarRating';
import axios from 'axios';
import { API_BASE_URL } from '../services/apiBase';
import './ReviewsList.css';

export default function ReviewsList({ userId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `${API_BASE_URL}/reviews/user/${userId}?page=${page}&limit=10`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setReviews(response.data.data.reviews);
        setTotalPages(response.data.data.totalPages);
      }
    } catch (error) {
      console.error('Fetch reviews error:', error);
    } finally {
      setLoading(false);
    }
  }, [userId, page]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  if (loading && page === 1) {
    return <div className="reviews-loading">Loading reviews...</div>;
  }

  if (reviews.length === 0) {
    return <div className="reviews-empty">No reviews yet</div>;
  }

  return (
    <div className="reviews-list">
      {reviews.map((review) => (
        <div key={review._id} className="review-card">
          <div className="review-header">
            <img
              src={review.reviewerId?.profilePhoto || review.reviewerId?.photoUrl || `https://ui-avatars.com/api/?name=${review.reviewerId?.name || review.reviewerId?.username || 'Traveler'}`}
              alt={review.reviewerId?.name || review.reviewerId?.username}
              className="reviewer-avatar"
            />
            <div className="reviewer-info">
              <h4>{review.reviewerId?.name || review.reviewerId?.username || 'Traveler'}</h4>
              <div className="review-meta">
                <StarRating rating={review.rating} size="small" readonly />
                <span className="review-date">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <p className="review-comment">{review.comment}</p>

          {review.tripId && (
            <div className="review-trip-tag">
              <span className="material-symbols-outlined">location_on</span>
              <span>{review.tripId.title} • {review.tripId.locationName}</span>
            </div>
          )}
        </div>
      ))}

      {totalPages > 1 && (
        <div className="reviews-pagination">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-pagination"
          >
            Previous
          </button>
          <span className="page-indicator">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="btn-pagination"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

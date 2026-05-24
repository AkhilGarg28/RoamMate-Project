import { useState, useEffect } from 'react';
import StarRating from './StarRating';
import axios from 'axios';
import './ReviewsList.css';

export default function ReviewsList({ userId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchReviews();
  }, [userId, page]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `http://localhost:5000/api/reviews/user/${userId}?page=${page}&limit=10`,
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
  };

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
              src={review.reviewerId?.photoUrl || `https://ui-avatars.com/api/?name=${review.reviewerId?.name}`}
              alt={review.reviewerId?.name}
              className="reviewer-avatar"
            />
            <div className="reviewer-info">
              <h4>{review.reviewerId?.name}</h4>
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

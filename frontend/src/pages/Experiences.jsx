import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL } from '../services/apiBase';
import './Experiences.css';

export default function Experiences() {
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedExperience, setSelectedExperience] = useState(null);

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'cultural', label: 'Cultural' },
    { value: 'food', label: 'Food & Dining' },
    { value: 'nature', label: 'Nature' },
    { value: 'urban', label: 'Urban' },
    { value: 'wellness', label: 'Wellness' },
    { value: 'other', label: 'Other' }
  ];

  const fetchExperiences = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('roammate_token');
      const params = selectedCategory ? `?category=${selectedCategory}` : '';
      
      const response = await axios.get(
        `${API_BASE_URL}/experiences${params}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setExperiences(response.data.data.experiences || []);
      }
    } catch (err) {
      console.error('Fetch experiences error:', err);
      setError('Could not load experiences right now.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchExperiences();
  }, [fetchExperiences]);

  const handleViewDetails = async (experienceId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `${API_BASE_URL}/experiences/${experienceId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setSelectedExperience(response.data.data);
      }
    } catch (err) {
      console.error('Fetch experience error:', err);
      toast.error('Failed to load experience details.');
    }
  };

  const handleBook = async (date, participants) => {
    if (!selectedExperience) return;

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/experiences/${selectedExperience._id}/book`,
        { date, participants },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success('Experience booked successfully!');
        setSelectedExperience(null);
      }
    } catch (err) {
      console.error('Book experience error:', err);
      toast.error(err.response?.data?.error || 'Failed to book experience');
    }
  };

  return (
    <div className="experiences-page">
      <div className="experiences-header">
        <h1>Discover Experiences</h1>
        <p>Book unique local experiences hosted by travelers</p>
      </div>

      <div className="experiences-filters">
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="category-filter"
        >
          {categories.map(cat => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="experiences-loading">Loading experiences...</div>
      ) : error ? (
        <div className="experiences-empty">
          <span className="material-symbols-outlined">error</span>
          <h3>{error}</h3>
          <button onClick={fetchExperiences} className="btn-view-details">Retry</button>
        </div>
      ) : experiences.length === 0 ? (
        <div className="experiences-empty">
          <span className="material-symbols-outlined">explore</span>
          <h3>No experiences found</h3>
          <p>Try adjusting your filters</p>
        </div>
      ) : (
        <div className="experiences-grid">
          {experiences.map(exp => (
            <div key={exp._id} className="experience-card">
              <div className="experience-image">
                {exp.images && exp.images.length > 0 ? (
                  <img src={exp.images[0]} alt={exp.title} />
                ) : (
                  <div className="placeholder-image">
                    <span className="material-symbols-outlined">image</span>
                  </div>
                )}
                {exp.hostId?.isPro && (
                  <div className="pro-badge">
                    <span className="material-symbols-outlined">workspace_premium</span>
                    Pro Host
                  </div>
                )}
              </div>

              <div className="experience-content">
                <div className="experience-category">{exp.category}</div>
                <h3>{exp.title}</h3>
                <p className="experience-description">{exp.description.substring(0, 100)}...</p>

                <div className="experience-meta">
                  <div className="meta-item">
                    <span className="material-symbols-outlined">schedule</span>
                    {exp.duration}h
                  </div>
                  <div className="meta-item">
                    <span className="material-symbols-outlined">group</span>
                    Up to {exp.maxParticipants}
                  </div>
                  <div className="meta-item">
                    <span className="material-symbols-outlined">star</span>
                    {exp.rating > 0 ? exp.rating.toFixed(1) : 'New'}
                  </div>
                </div>

                <div className="experience-footer">
                  <div className="experience-price">
                    <span className="currency">{exp.currency === 'USD' ? '$' : '₹'}</span>
                    <span className="amount">{exp.price}</span>
                    <span className="per-person">/person</span>
                  </div>
                  <button
                    onClick={() => handleViewDetails(exp._id)}
                    className="btn-view-details"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedExperience && (
        <ExperienceModal
          experience={selectedExperience}
          onClose={() => setSelectedExperience(null)}
          onBook={handleBook}
        />
      )}
    </div>
  );
}

function ExperienceModal({ experience, onClose, onBook }) {
  const [selectedDate, setSelectedDate] = useState('');
  const [participants, setParticipants] = useState(1);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedDate) {
      alert('Please select a date');
      return;
    }
    onBook(selectedDate, participants);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="experience-modal" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="btn-close">
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="modal-images">
          {experience.images && experience.images.length > 0 ? (
            <img src={experience.images[0]} alt={experience.title} />
          ) : (
            <div className="placeholder-image">
              <span className="material-symbols-outlined">image</span>
            </div>
          )}
        </div>

        <div className="modal-content">
          <h2>{experience.title}</h2>
          <div className="host-info">
            <img
              src={experience.hostId?.photoUrl || `https://ui-avatars.com/api/?name=${experience.hostId?.name}`}
              alt={experience.hostId?.name}
            />
            <div>
              <strong>Hosted by {experience.hostId?.name}</strong>
              {experience.hostId?.isPro && <span className="pro-tag">Pro</span>}
              <p>{experience.hostId?.averageRating > 0 && `⭐ ${experience.hostId.averageRating.toFixed(1)}`}</p>
            </div>
          </div>

          <p className="full-description">{experience.description}</p>

          <div className="experience-details">
            <div className="detail-item">
              <span className="material-symbols-outlined">schedule</span>
              <div>
                <strong>Duration</strong>
                <p>{experience.duration} hours</p>
              </div>
            </div>
            <div className="detail-item">
              <span className="material-symbols-outlined">group</span>
              <div>
                <strong>Group Size</strong>
                <p>Up to {experience.maxParticipants} people</p>
              </div>
            </div>
            <div className="detail-item">
              <span className="material-symbols-outlined">location_on</span>
              <div>
                <strong>Location</strong>
                <p>{experience.location.name}</p>
              </div>
            </div>
          </div>

          {experience.includedItems && experience.includedItems.length > 0 && (
            <div className="included-section">
              <h4>What's Included</h4>
              <ul>
                {experience.includedItems.map((item, idx) => (
                  <li key={idx}>
                    <span className="material-symbols-outlined">check_circle</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit} className="booking-form">
            <h4>Book This Experience</h4>

            <div className="form-group">
              <label>Select Date</label>
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
              >
                <option value="">Choose a date</option>
                {experience.availableDates?.map((dateSlot, idx) => (
                  <option key={idx} value={dateSlot.date}>
                    {new Date(dateSlot.date).toLocaleDateString()} - {dateSlot.slots - dateSlot.bookedSlots} slots left
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Participants</label>
              <input
                type="number"
                min="1"
                max={experience.maxParticipants}
                value={participants}
                onChange={(e) => setParticipants(parseInt(e.target.value))}
                required
              />
            </div>

            <div className="booking-total">
              <span>Total</span>
              <span className="total-amount">
                {experience.currency === 'USD' ? '$' : '₹'}
                {experience.price * participants}
              </span>
            </div>

            <button type="submit" className="btn-book">
              Book Now
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

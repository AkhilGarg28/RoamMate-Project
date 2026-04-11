import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useUser } from '../../context/UserContext';
import './GroupInfoModal.css';

export default function GroupInfoModal({ tripId, onClose }) {
  const { user } = useUser();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrip = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        const res = await axios.get(`http://localhost:5000/api/trips/${tripId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTrip(res.data);
      } catch (err) {
        console.error("Failed to load group info", err);
        toast.error("Failed to load group details.");
      } finally {
        setLoading(false);
      }
    };
    if (tripId) fetchTrip();
  }, [tripId]);

  const leaveTrip = async () => {
    if (window.confirm("Are you sure you want to leave this chat group? You will be removed from the trip.")) {
       try {
         const token = localStorage.getItem('roammate_token');
         await axios.post(`http://localhost:5000/api/trips/${tripId}/leave`, {}, {
           headers: { Authorization: `Bearer ${token}` }
         });
         toast.success("You have left the trip.");
         onClose();
         window.location.reload(); // Quick reset to clean chat bounds
       } catch (err) {
         toast.error(err.response?.data?.error || "Failed to leave trip");
       }
    }
  };

  if (loading) {
    return (
      <div className="group-info-overlay" onClick={onClose}>
        <div className="group-info-modal" onClick={e => e.stopPropagation()}>
           <h3 style={{color: 'var(--lp-text)'}}>Loading group details...</h3>
        </div>
      </div>
    );
  }

  if (!trip) return null;

  // Aggregate and format all users safely handling host injections
  const allMembers = [trip.createdBy, ...trip.acceptedMembers].filter(Boolean);

  return (
    <div className="group-info-overlay" onClick={onClose}>
      <div className="group-info-modal glass-panel" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="group-info-header">
           <img src={trip.imageUrl || "https://ui-avatars.com/api/?name=" + trip.locationName} alt="Cover" className="group-cover" />
           <div className="group-title-layer">
              <h2>{trip.title || trip.locationName}</h2>
              <p className="subtitle">{trip.locationName}</p>
           </div>
        </div>

        <div className="group-info-body no-scrollbar">
           
           <div className="group-stats-grid">
              <div className="group-stat-box">
                <span className="material-symbols-outlined">calendar_month</span>
                <span>{new Date(trip.date).toLocaleDateString()}</span>
              </div>
              <div className="group-stat-box">
                <span className="material-symbols-outlined">payments</span>
                <span>₹{trip.budget || 0}</span>
              </div>
              <div className="group-stat-box">
                <span className="material-symbols-outlined">groups</span>
                <span>{allMembers.length} Members</span>
              </div>
           </div>

           <div className="group-desc-box">
              <h4>Description</h4>
              <p>{trip.description || 'No description provided.'}</p>
           </div>

           <div className="group-members-section">
              <h4>Group Members</h4>
              <div className="members-list">
                 {allMembers.map(m => (
                    <div key={m._id} className="member-card">
                       <img src={m.profilePhoto || "https://ui-avatars.com/api/?name=" + m.username} alt="User" className="member-avatar" />
                       <div className="member-details">
                          <p className="member-name">{m.name}</p>
                          <p className="member-username">@{m.username}</p>
                          {m.bio && <p className="member-bio">{m.bio}</p>}
                       </div>
                       <div className="member-actions">
                          <Link to={`/user/${m._id}`} className="member-action-btn view">View Profile</Link>
                          {(user._id || user.id) !== m._id && <button className="member-action-btn dm" onClick={() => toast.info('Direct Messaging coming soon!')}>Message</button>}
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Leave Chat Option */}
           <div className="group-action-zone">
              {trip.createdBy._id !== (user._id || user.id) && trip.createdBy !== (user._id || user.id) ? (
                 <button className="btn-danger-outline" onClick={leaveTrip}>
                    Leave Group
                 </button>
              ) : (
                 <p className="info-text">As the host, you cannot leave the trip. You must delete it from your Dashboard.</p>
              )}
           </div>

        </div>
      </div>
    </div>
  );
}

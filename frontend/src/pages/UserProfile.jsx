import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion as Motion } from 'framer-motion';
import TopNavBar from '../components/layout/TopNavBar';
import { toast } from 'react-hot-toast';
import { useUser } from '../context/UserContext';
import ReviewsList from '../components/ReviewsList';
import { API_BASE_URL } from '../services/apiBase';
import './EditProfile.css';
import './UserProfile.css';

const API_USERS = `${API_BASE_URL}/users`;

export default function UserProfile({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setUser } = useUser();
  const currentUserId = user?.id || user?._id;
  const isOwnProfile = Boolean(currentUserId && currentUserId === id);
  const [profile, setProfile] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [activeTab, setActiveTab] = useState('authored');
  const [authoredTrips, setAuthoredTrips] = useState([]);
  const [pendingTrips, setPendingTrips] = useState([]);
  const [joinedTrips, setJoinedTrips] = useState([]);
  const [pastTrips, setPastTrips] = useState([]);
  const [savedTripsList, setSavedTripsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followProcessing, setFollowProcessing] = useState(false);

  const fetchUserData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_USERS}/${id}`);
      setProfile(res.data);

      const tripsRes = await axios.get(`${API_BASE_URL}/trips`);
      const allTrips = Array.isArray(tripsRes.data) ? tripsRes.data : [];

      setAuthoredTrips(allTrips.filter(t => (t.createdBy?._id === id || t.createdBy === id) && t.status !== 'completed'));

      setPendingTrips(allTrips.filter(t =>
        t.pendingRequests?.some(r => r.userId?._id === id || r.userId === id || r === id) && t.status !== 'completed'
      ));

      setJoinedTrips(allTrips.filter(t =>
        t.acceptedMembers?.some(m => m._id === id || m === id) && t.status !== 'completed'
      ));

      setPastTrips(allTrips.filter(t =>
        t.status === 'completed' &&
        (t.createdBy?._id === id || t.createdBy === id || t.acceptedMembers?.some(m => m._id === id || m === id))
      ));

      if (currentUserId) {
        const followingIds = (res.data.followers || []).map(f => f._id || f);
        setIsFollowing(followingIds.includes(currentUserId));

        if (currentUserId === id && res.data.savedTrips) {
          setSavedTripsList(res.data.savedTrips);
        }
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }, [id, currentUserId]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const handleFollowToggle = async () => {
    if (!user) return toast.error("Log in to connect with travelers.");
    try {
      setFollowProcessing(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`${API_USERS}/${id}/follow`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsFollowing(res.data.isFollowing);
      if (res.data.isFollowing) {
         setProfile(prev => ({...prev, followers: [...(prev.followers || []), currentUserId]}));
      } else {
         setProfile(prev => ({...prev, followers: (prev.followers || []).filter(f => f._id !== currentUserId && f !== currentUserId)}));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFollowProcessing(false);
    }
  };

  const handleReportUser = async () => {
    if (!user) return toast.error("Log in to report users.");
    if (!window.confirm("Are you sure you want to report this user to moderation?")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_USERS}/${id}/report`, { reason: 'Inappropriate content' }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('User reported. Our Trust & Safety team will review the account.');
    } catch (err) {
      console.error(err);
      toast.error('Failed to report user.');
    }
  };

  const handleBlockUser = async () => {
    if (!user) return toast.error("Log in to block users.");
    if (!window.confirm("Are you sure you want to block this user?")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_USERS}/${id}/block`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('User blocked.');
      navigate('/');
    } catch (err) {
      console.error(err);
      toast.error('Failed to block user.');
    }
  };

  const handleGoPro = async () => {
    try {
      setIsProcessingPayment(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`${API_BASE_URL}/payments/checkout-session`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.url || res.data.success) {
        toast.success("RoamMate Pro activated!");
        setProfile(prev => ({ ...prev, isPro: true }));
        setUser(prev => prev ? { ...prev, isPro: true } : prev);
        let localUser = JSON.parse(localStorage.getItem('roammate_user') || 'null');
        if (localUser) {
          localUser.isPro = true;
          localStorage.setItem('roammate_user', JSON.stringify(localUser));
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to initiate checkout');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (loading) return <div className="profile-state">Loading profile...</div>;
  if (!profile) return <div className="profile-state">User not found.</div>;

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Are you sure you want to permanently delete this trip?")) return;
    try {
       const token = localStorage.getItem('roammate_token');
       await axios.delete(`${API_BASE_URL}/trips/${tripId}`, {
         headers: { Authorization: `Bearer ${token}` }
       });
       setAuthoredTrips(prev => prev.filter(t => t._id !== tripId));
       toast.success("Trip deleted.");
    } catch (err) {
       console.error(err);
       toast.error("Failed to delete trip");
    }
  };

  const currentTripsList = () => {
    if (activeTab === 'authored') return authoredTrips;
    if (activeTab === 'pending') return pendingTrips;
    if (activeTab === 'joined') return joinedTrips;
    if (activeTab === 'past') return pastTrips;
    if (activeTab === 'saved') return savedTripsList;
    return [];
  };

  const getTabLabel = () => {
    if (activeTab === 'authored') return 'Authored Adventures';
    if (activeTab === 'pending') return 'Pending Requests';
    if (activeTab === 'joined') return 'Joined Adventures';
    if (activeTab === 'past') return 'Past Memories & Trips';
    if (activeTab === 'saved') return 'Wishlist & Saved Trips';
    return '';
  };

  const getConnectionsCount = () => {
     return (profile.following ? profile.following.length : 0) + (profile.followers ? profile.followers.length : 0);
  };

  return (
    <div className="profile-layout">
      <TopNavBar user={user} onLogout={onLogout} />
      
      <main className="profile-main-container profile-main-centered">
        
        {/* PUBLIC PREVIEW CARD */}
        <div className="profile-preview-pane profile-card-pane">
           <Motion.div 
             className="user-profile-card glow-card"
             initial={{ scale: 0.95, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             transition={{ duration: 0.3 }}
           >
              <div className="card-header-bg">
                 {profile.gallery && profile.gallery.length > 0 ? (
                    <img src={profile.gallery[0]} alt="cover" className="cover-img" />
                 ) : (
                    <div className="cover-fallback"></div>
                 )}
              </div>
              
              <div className="card-avatar-wrapper">
                 <img src={profile.profilePhoto || profile.photoUrl || `https://ui-avatars.com/api/?name=${profile.username}`} alt="avatar" className="card-avatar" />
              </div>

              <div className="card-body">
                 <h2 className="card-name">
                   {profile.name || profile.username}
                   {profile.isVerified && <span className="v-badge" title="Verified Traveler">✔️</span>}
                   {profile.isPro && <span className="pro-badge" style={{background: 'linear-gradient(135deg, #F59E0B, #EF4444)', color: 'white', fontSize: '0.6rem', padding: '0.1rem 0.4rem', borderRadius: '4px', verticalAlign: 'middle', marginLeft: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px'}}>PRO</span>}
                 </h2>
                 <p className="card-username">@{profile.username}</p>
                 
                 <div className="profile-counts">
                    <div>
                       <span className="profile-count-num">{profile.tripsCompleted || (authoredTrips.length + joinedTrips.length + pastTrips.length)}</span> Trips
                    </div>
                    <div>
                       <span className="profile-count-num">{getConnectionsCount()}</span> Connections
                    </div>
                 </div>

                 {(profile.totalReviews || profile.reviewCount || 0) > 0 && (
                   <div className="profile-rating">
                      <span className="material-symbols-outlined" style={{fontVariationSettings: '"FILL" 1'}}>star</span>
                      <span className="profile-rating-num">{profile.averageRating ?? profile.avgRating}</span>
                      <span className="profile-rating-count">({profile.totalReviews ?? profile.reviewCount} reviews)</span>
                   </div>
                 )}

                 <p className="card-bio">{profile.bio || "This traveler hasn't written a bio yet."}</p>
                 
                 {isOwnProfile && !profile.isPro && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                       <button 
                         onClick={handleGoPro}
                         disabled={isProcessingPayment}
                         style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)', border: 'none', padding: '0.65rem 1.5rem', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)' }}
                       >
                         <span className="material-symbols-outlined">workspace_premium</span>
                         {isProcessingPayment ? 'Processing...' : 'Upgrade to PRO'}
                       </button>
                    </div>
                 )}

                 {user && !isOwnProfile && (
                    <div className="profile-actions">
                       <button 
                         className={`preview-action-btn ${isFollowing ? '' : 'primary'}`}
                         data-following={isFollowing || undefined}
                         onClick={handleFollowToggle}
                         disabled={followProcessing}
                       >
                         {isFollowing ? 'Connected' : 'Connect'}
                       </button>
                       <button 
                         className="preview-action-btn"
                         
                         onClick={() => navigate('/messages')}
                       >
                         Message
                       </button>
                       <button 
                         className="preview-action-btn danger-icon"
                         onClick={handleReportUser}
                         title="Report User"
                       >
                         <span className="material-symbols-outlined">flag</span>
                       </button>
                       <button 
                         className="preview-action-btn danger-icon"
                         onClick={handleBlockUser}
                         title="Block User"
                       >
                         <span className="material-symbols-outlined">block</span>
                       </button>
                    </div>
                 )}

                 {profile.preferences && (
                     <div className="card-stats">
                       <div className="stat">
                         <span className="material-symbols-outlined">payments</span>
                         <span>{profile.preferences.budget || 'Open'} Budget</span>
                       </div>
                       <div className="stat">
                         <span className="material-symbols-outlined">event_available</span>
                         <span>{profile.preferences.availability || 'Flexible'}</span>
                       </div>
                       <div className="stat">
                         <span className="material-symbols-outlined">mood</span>
                         <span>{profile.preferences.travelStyle || 'Balanced'}</span>
                       </div>
                     </div>
                 )}

                 {profile.preferences && profile.preferences.interests && profile.preferences.interests.length > 0 && (
                   <div className="card-section">
                      <h4>TOP INTERESTS</h4>
                      <div className="card-tags">
                         {profile.preferences.interests.map(i => <span key={i} className="card-tag">{i}</span>)}
                      </div>
                   </div>
                 )}

                 {profile.preferences && profile.preferences.preferredDestinations && profile.preferences.preferredDestinations.length > 0 && (
                   <div className="card-section">
                      <h4>DREAM DESTINATIONS</h4>
                      <div className="card-tags dest-tags">
                         {profile.preferences.preferredDestinations.map(d => (
                           <span key={d} className="card-tag dest"><span className="material-symbols-outlined">location_on</span> {d}</span>
                         ))}
                      </div>
                   </div>
                 )}

                 {profile.gallery && profile.gallery.length > 1 && (
                   <div className="card-section">
                      <h4>GALLERY</h4>
                      <div className="card-gallery-grid-ui">
                         {profile.gallery.slice(1).map((img, idx) => (
                            <img key={idx} src={img} alt="gallery" className="grid-img" />
                         ))}
                      </div>
                   </div>
                 )}
              </div>
           </Motion.div>
        </div>

        {/* TRIPS PANE */}
        <div className="profile-preview-pane profile-trips-pane">
           <div className="profile-tabs" role="tablist">
              <button 
                onClick={() => setActiveTab('authored')} className={`profile-tab ${activeTab === 'authored' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'authored'}>
                Created ({authoredTrips.length})
              </button>
              <button 
                onClick={() => setActiveTab('reviews')} className={`profile-tab ${activeTab === 'reviews' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'reviews'}>
                Reviews ({profile.totalReviews ?? profile.reviewCount ?? 0})
              </button>
              {isOwnProfile && (
                <>
                  <button 
                    onClick={() => setActiveTab('pending')} className={`profile-tab ${activeTab === 'pending' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'pending'}>
                    Pending ({pendingTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('joined')} className={`profile-tab ${activeTab === 'joined' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'joined'}>
                    Joined ({joinedTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('past')} className={`profile-tab ${activeTab === 'past' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'past'}>
                    Past Trips ({pastTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('saved')} className={`profile-tab ${activeTab === 'saved' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'saved'}>
                    Saved ({savedTripsList.length})
                  </button>
                </>
              )}
           </div>

           <h3 className="preview-label">{activeTab === 'reviews' ? 'Traveler Reviews' : getTabLabel()}</h3>
           {activeTab === 'reviews' ? (
              <ReviewsList userId={id} />
           ) : currentTripsList().length === 0 ? (
              <p className="profile-empty">No trips found in this category.</p>
           ) : (
              <div className="profile-trips-list">
                 {currentTripsList().map(trip => (
                    <div key={trip._id} className="glow-card profile-trip-card">
                       <div className="profile-trip-head">
                          <h4>{trip.title || trip.locationName}</h4>
                          {activeTab === 'authored' && isOwnProfile && (
                             <button onClick={() => handleDeleteTrip(trip._id)} className="profile-trip-delete" aria-label="Delete trip">
                                <span className="material-symbols-outlined">delete</span>
                             </button>
                          )}
                       </div>
                       <p className="profile-trip-loc">
                          <span className="material-symbols-outlined">location_on</span>
                          {trip.locationName}
                       </p>
                       <p className="profile-trip-desc">
                          {trip.description?.substring(0, 100) || "No description provided."}...
                       </p>
                       <div className="profile-trip-meta">
                          <span><span className="material-symbols-outlined">calendar_month</span> {new Date(trip.date).toLocaleDateString()}</span>
                          <span><span className="material-symbols-outlined">payments</span> {trip.budget ? `₹${trip.budget}` : 'TBD'}</span>
                       </div>
                    </div>
                 ))}
              </div>
           )}
        </div>

      </main>
    </div>
  );
}

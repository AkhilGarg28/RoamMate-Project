import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import TopNavBar from '../components/layout/TopNavBar';
import { toast } from 'react-hot-toast';
import './EditProfile.css'; // Inheriting the deep dark theme layouts from EditProfile

const API_USERS = 'http://localhost:5000/api/users';

export default function UserProfile({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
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

  useEffect(() => {
    fetchUserData();
  }, [id]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_USERS}/${id}`);
      setProfile(res.data);
      
      const tripsRes = await axios.get('http://localhost:5000/api/trips');
      const allTrips = tripsRes.data;
      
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
      
      if (user) {
         // Check if current user is following this profile
         const followingIds = res.data.followers.map(f => f._id || f);
         setIsFollowing(followingIds.includes(user.id));

         // If looking at our own profile, load our populated savedTrips
         if (user.id === id && res.data.savedTrips) {
           setSavedTripsList(res.data.savedTrips);
         }
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!user) return alert("Log in to connect with travelers.");
    try {
      setFollowProcessing(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`${API_USERS}/${id}/follow`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsFollowing(res.data.isFollowing);
      // Optimistically update counts
      if (res.data.isFollowing) {
         setProfile(prev => ({...prev, followers: [...prev.followers, user.id]}));
      } else {
         setProfile(prev => ({...prev, followers: prev.followers.filter(f => f._id !== user.id && f !== user.id)}));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFollowProcessing(false);
    }
  };

  const handleReportUser = async () => {
    if (!user) return alert("Log in to report users.");
    if (!window.confirm("Are you sure you want to report this user to moderation?")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_USERS}/${id}/report`, { reason: 'Inappropriate content' }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('User reported. Our Trust & Safety team will review the account.');
    } catch (err) {
      console.error(err);
      alert('Failed to report user.');
    }
  };

  const handleBlockUser = async () => {
    if (!user) return alert("Log in to block users.");
    if (!window.confirm("Are you sure you want to block this user?")) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_USERS}/${id}/block`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('User blocked.');
      navigate('/discover');
    } catch (err) {
      console.error(err);
      alert('Failed to block user.');
    }
  };

  const handleGoPro = async () => {
    try {
      setIsProcessingPayment(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`http://localhost:5000/api/payments/checkout-session`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.url) {
        // Mock success redirect
        alert("Redirecting to Stripe Sandbox... (Mocking successful upgrade)");
        setProfile(prev => ({ ...prev, isPro: true }));
        // Just for demo, update localStorage user data visually if needed
        let localUser = JSON.parse(localStorage.getItem('roammate_user'));
        if (localUser) {
          localUser.isPro = true;
          localStorage.setItem('roammate_user', JSON.stringify(localUser));
        }
      }
    } catch {
      toast.error('Failed to initiate checkout');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (loading) return <div style={{padding:'2rem', color:'white'}}>Loading profile...</div>;
  if (!profile) return <div style={{padding:'2rem', color:'white'}}>User not found.</div>;

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Are you sure you want to permanently delete this trip?")) return;
    try {
       const token = localStorage.getItem('roammate_token');
       await axios.delete(`http://localhost:5000/api/trips/${tripId}`, {
         headers: { Authorization: `Bearer ${token}` }
       });
       setAuthoredTrips(prev => prev.filter(t => t._id !== tripId));
    } catch (err) {
       console.error(err);
       alert("Failed to delete trip");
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
      
      <main className="profile-main-container" style={{ justifyContent: 'center' }}>
        
        {/* PUBLIC PREVIEW CARD */}
        <div className="profile-preview-pane" style={{ flex: '0 0 600px' }}>
           <motion.div 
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
                 <img src={profile.photoUrl || `https://ui-avatars.com/api/?name=${profile.username}`} alt="avatar" className="card-avatar" />
              </div>

              <div className="card-body">
                 <h2 className="card-name">
                   {profile.name || profile.username}
                   {profile.isVerified && <span className="v-badge" title="Verified Traveler">✔️</span>}
                   {profile.isPro && <span className="pro-badge" style={{background: 'linear-gradient(135deg, #F59E0B, #EF4444)', color: 'white', fontSize: '0.6rem', padding: '0.1rem 0.4rem', borderRadius: '4px', verticalAlign: 'middle', marginLeft: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px'}}>PRO</span>}
                 </h2>
                 <p className="card-username">@{profile.username}</p>
                 
                 <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '1.5rem', color: '#A0AEC0' }}>
                    <div>
                       <span style={{ color: '#fff', fontWeight: 800 }}>{profile.tripsCompleted || 0}</span> Trips
                    </div>
                    <div>
                       <span style={{ color: '#fff', fontWeight: 800 }}>{getConnectionsCount()}</span> Connections
                    </div>
                 </div>

                 {profile.reviewCount > 0 && (
                   <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: '#F59E0B' }}>
                      <span className="material-symbols-outlined" style={{fontVariationSettings: '"FILL" 1'}}>star</span>
                      <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{profile.avgRating}</span>
                      <span style={{ color: '#94A3B8' }}>({profile.reviewCount} reviews)</span>
                   </div>
                 )}

                 <p className="card-bio">{profile.bio || "This traveler hasn't written a bio yet."}</p>
                 
                 {user && user.id === id && !profile.isPro && (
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

                 {user && user.id !== id && (
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                       <button 
                         className={`preview-action-btn ${isFollowing ? '' : 'primary'}`}
                         style={{ opacity: 1, background: isFollowing ? '#1E293B' : 'linear-gradient(135deg, #3B82F6, #8B5CF6)', color: '#fff', flex: 1 }}
                         onClick={handleFollowToggle}
                         disabled={followProcessing}
                       >
                         {isFollowing ? 'Connected' : 'Connect'}
                       </button>
                       <button 
                         className="preview-action-btn"
                         style={{ opacity: 1, background: '#1E293B', color: '#fff', border: '1px solid #334155', flex: 1 }}
                         onClick={() => navigate('/messages')}
                       >
                         Message
                       </button>
                       <button 
                         className="preview-action-btn"
                         style={{ opacity: 1, background: 'transparent', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '0.5rem', borderRadius: '0.5rem' }}
                         onClick={handleReportUser}
                         title="Report User"
                       >
                         <span className="material-symbols-outlined" style={{fontSize: '1.25rem'}}>flag</span>
                       </button>
                       <button 
                         className="preview-action-btn"
                         style={{ opacity: 1, background: 'transparent', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '0.5rem', borderRadius: '0.5rem' }}
                         onClick={handleBlockUser}
                         title="Block User"
                       >
                         <span className="material-symbols-outlined" style={{fontSize: '1.25rem'}}>block</span>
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
           </motion.div>
        </div>

        {/* TRIPS PANE */}
        <div className="profile-preview-pane" style={{ flex: '1', maxWidth: '600px' }}>
           <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #1E293B', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              <button 
                onClick={() => setActiveTab('authored')}
                style={{ background: 'none', border: 'none', color: activeTab === 'authored' ? '#3B82F6' : '#94A3B8', fontWeight: activeTab === 'authored' ? 'bold' : 'normal', padding: '0.5rem', cursor: 'pointer', borderBottom: activeTab === 'authored' ? '2px solid #3B82F6' : 'none' }}>
                Created ({authoredTrips.length})
              </button>
              {user && user.id === id && (
                <>
                  <button 
                    onClick={() => setActiveTab('pending')}
                    style={{ background: 'none', border: 'none', color: activeTab === 'pending' ? '#3B82F6' : '#94A3B8', fontWeight: activeTab === 'pending' ? 'bold' : 'normal', padding: '0.5rem', cursor: 'pointer', borderBottom: activeTab === 'pending' ? '2px solid #3B82F6' : 'none' }}>
                    Pending ({pendingTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('joined')}
                    style={{ background: 'none', border: 'none', color: activeTab === 'joined' ? '#3B82F6' : '#94A3B8', fontWeight: activeTab === 'joined' ? 'bold' : 'normal', padding: '0.5rem', cursor: 'pointer', borderBottom: activeTab === 'joined' ? '2px solid #3B82F6' : 'none' }}>
                    Joined ({joinedTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('past')}
                    style={{ background: 'none', border: 'none', color: activeTab === 'past' ? '#3B82F6' : '#94A3B8', fontWeight: activeTab === 'past' ? 'bold' : 'normal', padding: '0.5rem', cursor: 'pointer', borderBottom: activeTab === 'past' ? '2px solid #3B82F6' : 'none' }}>
                    Past Trips ({pastTrips.length})
                  </button>
                  <button 
                    onClick={() => setActiveTab('saved')}
                    style={{ background: 'none', border: 'none', color: activeTab === 'saved' ? '#3B82F6' : '#94A3B8', fontWeight: activeTab === 'saved' ? 'bold' : 'normal', padding: '0.5rem', cursor: 'pointer', borderBottom: activeTab === 'saved' ? '2px solid #3B82F6' : 'none', whiteSpace: 'nowrap' }}>
                    Saved ({savedTripsList.length})
                  </button>
                </>
              )}
           </div>

           <h3 className="preview-label">{getTabLabel()}</h3>
           {currentTripsList().length === 0 ? (
              <p style={{color: '#94A3B8'}}>No trips found in this category.</p>
           ) : (
              <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                 {currentTripsList().map(trip => (
                    <div key={trip._id} className="glow-card" style={{display: 'flex', flexDirection: 'column', padding: '1.5rem', background: '#0F172A', borderRadius: '1rem', border: '1px solid #1E293B'}}>
                       <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                          <h4 style={{margin: 0, fontSize: '1.25rem', color: '#fff'}}>{trip.title || trip.locationName}</h4>
                          {activeTab === 'authored' && user && user.id === id && (
                             <button onClick={() => handleDeleteTrip(trip._id)} style={{background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'none', padding: '0.5rem', borderRadius: '8px', cursor: 'pointer', display: 'flex'}}>
                                <span className="material-symbols-outlined" style={{fontSize: '1.2rem'}}>delete</span>
                             </button>
                          )}
                       </div>
                       <p style={{color: '#60A5FA', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem'}}>
                          <span className="material-symbols-outlined" style={{fontSize: '1rem'}}>location_on</span>
                          {trip.locationName}
                       </p>
                       <p style={{color: '#CBD5E1', fontSize: '0.95rem', marginTop: '1rem', lineHeight: 1.5, flex: 1}}>
                          {trip.description?.substring(0, 100) || "No description provided."}...
                       </p>
                       <div style={{marginTop: '1.5rem', display: 'flex', gap: '1rem', color: '#94A3B8', fontSize: '0.85rem'}}>
                          <span><span className="material-symbols-outlined" style={{fontSize:'1rem', verticalAlign:'middle'}}>calendar_month</span> {new Date(trip.date).toLocaleDateString()}</span>
                          <span><span className="material-symbols-outlined" style={{fontSize:'1rem', verticalAlign:'middle'}}>payments</span> {trip.budget ? `₹${trip.budget}` : 'TBD'}</span>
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

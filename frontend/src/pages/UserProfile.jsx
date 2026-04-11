import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import TopNavBar from '../components/layout/TopNavBar';
import './EditProfile.css'; // Inheriting the deep dark theme layouts from EditProfile

const API_USERS = 'http://localhost:5000/api/users';

export default function UserProfile({ user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('authored');
  const [authoredTrips, setAuthoredTrips] = useState([]);
  const [pendingTrips, setPendingTrips] = useState([]);
  const [joinedTrips, setJoinedTrips] = useState([]);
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
      
      setAuthoredTrips(allTrips.filter(t => t.createdBy?._id === id || t.createdBy === id));
      
      setPendingTrips(allTrips.filter(t => 
        t.pendingRequests?.some(r => r.userId?._id === id || r.userId === id || r === id)
      ));
      
      setJoinedTrips(allTrips.filter(t => 
        t.acceptedMembers?.some(m => m._id === id || m === id)
      ));
      
      if (user) {
         // Check if current user is following this profile
         const followingIds = res.data.followers.map(f => f._id || f);
         setIsFollowing(followingIds.includes(user.id));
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

  if (loading) return <div style={{padding:'2rem', color:'white'}}>Loading profile...</div>;
  if (!profile) return <div style={{padding:'2rem', color:'white'}}>User not found.</div>;

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm("Are you sure you want to permanently delete this trip?")) return;
    try {
       const token = localStorage.getItem('roammate_token');
       await axios.delete(`http://localhost:5000/api/trips/${tripId}`, {
         headers: { Authorization: `Bearer ${token}` }
       });
       setUserTrips(prev => prev.filter(t => t._id !== tripId));
    } catch (err) {
       console.error(err);
       alert("Failed to delete trip");
    }
  };

  const currentTripsList = () => {
    if (activeTab === 'authored') return authoredTrips;
    if (activeTab === 'pending') return pendingTrips;
    if (activeTab === 'joined') return joinedTrips;
    return [];
  };

  const getTabLabel = () => {
    if (activeTab === 'authored') return 'Authored Adventures';
    if (activeTab === 'pending') return 'Pending Requests';
    if (activeTab === 'joined') return 'Joined Adventures';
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

                 <p className="card-bio">{profile.bio || "This traveler hasn't written a bio yet."}</p>
                 
                 {user && user.id !== id && (
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                       <button 
                         className={`preview-action-btn ${isFollowing ? '' : 'primary'}`}
                         style={{ opacity: 1, background: isFollowing ? '#1E293B' : 'linear-gradient(135deg, #3B82F6, #8B5CF6)', color: '#fff' }}
                         onClick={handleFollowToggle}
                         disabled={followProcessing}
                       >
                         {isFollowing ? 'Connected' : 'Connect'}
                       </button>
                       <button 
                         className="preview-action-btn"
                         style={{ opacity: 1, background: '#1E293B', color: '#fff', border: '1px solid #334155' }}
                         onClick={() => navigate('/messages')}
                       >
                         Message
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

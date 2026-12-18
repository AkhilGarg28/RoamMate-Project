import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import TopNavBar from '../components/layout/TopNavBar';
import './EditProfile.css';
import { API_BASE_URL } from '../config';

const API_PROFILE = `${API_BASE_URL}/api/users/profile`;
const API_UPLOAD = `${API_BASE_URL}/api/users/upload`;

const INTERESTS_LIST = ['Adventure', 'Trekking', 'Beaches', 'Road Trips', 'Solo Travel', 'Luxury', 'Photography', 'Culture', 'Food', 'Nature'];

export default function EditProfile({ user, onLogout }) {
  const [profile, setProfile] = useState({
    name: '',
    bio: '',
    photoUrl: `https://ui-avatars.com/api/?name=${user?.username || 'User'}`,
    gallery: [],
    tripsCompleted: 0,
    isVerified: false,
    preferences: {
      interests: [],
      budget: '',
      availability: '',
      preferredDestinations: [],
      travelStyle: ''
    }
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  
  const [destInput, setDestInput] = useState('');
  
  // File upload states
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(API_PROFILE, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(prev => ({
        ...prev,
        ...res.data,
        preferences: { ...prev.preferences, ...(res.data.preferences || {}) }
      }));
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    
    const token = localStorage.getItem('roammate_token');
    const res = await axios.post(API_UPLOAD, formData, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data'
      }
    });
    return res.data.url;
  };

  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setIsUploadingPhoto(true);
      const url = await uploadImage(file);
      handleChange('photoUrl', url);
    } catch (err) {
      console.error('Upload failed', err);
      alert('Failed to upload image.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    if (profile.gallery.length + files.length > 5) {
       return alert("You can only have up to 5 pictures in your gallery.");
    }
    
    try {
      setIsUploadingGallery(true);
      const newUrls = await Promise.all(files.map(f => uploadImage(f)));
      handleChange('gallery', [...profile.gallery, ...newUrls]);
    } catch (err) {
      console.error('Gallery upload failed', err);
      alert('Failed to upload some images.');
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleChange = (field, value) => setProfile(prev => ({ ...prev, [field]: value }));
  const handlePrefChange = (field, value) => {
    setProfile(prev => ({ ...prev, preferences: { ...prev.preferences, [field]: value } }));
  };

  const handleInterestToggle = (interest) => {
    const current = profile.preferences.interests;
    if (current.includes(interest)) {
      handlePrefChange('interests', current.filter(i => i !== interest));
    } else {
      handlePrefChange('interests', [...current, interest]);
    }
  };

  const addDestination = () => {
    if (destInput.trim() === '') return;
    const current = profile.preferences.preferredDestinations;
    if (!current.includes(destInput.trim())) {
      handlePrefChange('preferredDestinations', [...current, destInput.trim()]);
    }
    setDestInput('');
  };

  const removeDestination = (dest) => {
    const current = profile.preferences.preferredDestinations;
    handlePrefChange('preferredDestinations', current.filter(d => d !== dest));
  };
  
  const removeGalleryImage = (idx) => {
    handleChange('gallery', profile.gallery.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.put(API_PROFILE, profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage({ type: 'success', text: 'Profile saved successfully!' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to save profile.' });
    }
    setSaving(false);
    setTimeout(() => setMessage(null), 3000);
  };

  if (loading) return <div style={{padding:'2rem', color: 'white'}}>Loading Profile Data...</div>;

  const tripsDone = profile.tripsCompleted || 0;
  const progressPct = Math.min((tripsDone / 5) * 100, 100);

  return (
    <div className="profile-layout">
      <TopNavBar user={{...user, name: profile.name || user.username}} onLogout={onLogout} />
      
      <main className="profile-main-container">
        
        {/* LEFT PANE: FORM */}
        <div className="profile-form-pane scrollable-hidden">
          <div className="form-header">
            <h1>Edit Profile</h1>
            <p>Showcase your true identity & verify your travel status.</p>
          </div>

          {message && (
             <div className={`status-message ${message.type}`}>
               {message.text}
             </div>
          )}

          {/* VERIFICATION SECTION */}
          <section className="form-section verification-section">
            <h2 className="section-title">Verification Progress {profile.isVerified && '✔️'}</h2>
            
            {profile.isVerified ? (
               <div className="verified-card">
                  <span className="material-symbols-outlined badge-icon">check_circle</span>
                  <div className="v-text">
                     <h3>You are Verified 🎉</h3>
                     <p>You have completed 5+ trips! Enjoy boosted rankings and trust across the platform.</p>
                  </div>
               </div>
            ) : (
               <div className="progress-container">
                  <div className="progress-label">
                     <span>Trips Completed: {tripsDone} / 5</span>
                     <span>{progressPct}%</span>
                  </div>
                  <div className="progress-bar-bg">
                     <motion.div 
                        className="progress-bar-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 1 }}
                     />
                  </div>
                  <div className="terms-blurb">
                     <span className="material-symbols-outlined">info</span>
                     <p>Verified members receive higher ranking matching and a trusted traveler badge. Complete trips to fill your bar!</p>
                  </div>
               </div>
            )}
          </section>

          {/* BASIC INFO */}
          <section className="form-section">
            <h2 className="section-title">Basic Info</h2>

            <div className="form-group avatar-upload-group">
              <label>Profile Avatar</label>
              <div className="avatar-upload-ui">
                 <img src={profile.photoUrl} alt="Your Avatar" className="avatar-preview-mini" />
                 <label className="upload-btn primary-hollow">
                   <span className="material-symbols-outlined">photo_camera</span>
                   {isUploadingPhoto ? 'Uploading...' : 'Upload or Take Photo'}
                   <input type="file" accept="image/*" capture="environment" onChange={handleProfilePhotoUpload} hidden disabled={isUploadingPhoto} />
                 </label>
              </div>
            </div>

            <div className="form-group">
              <label>Name</label>
              <input 
                type="text" 
                value={profile.name || ''} 
                onChange={e => handleChange('name', e.target.value)} 
                placeholder="Full real name"
              />
            </div>
            
            <div className="form-group">
              <label>Bio</label>
              <textarea 
                value={profile.bio || ''} 
                onChange={e => handleChange('bio', e.target.value)} 
                placeholder="Share your travel spirit..."
                rows="4"
              />
            </div>
          </section>

          {/* TRAVEL PREFERENCES */}
          <section className="form-section">
            <h2 className="section-title">Travel Preferences</h2>
            
            <div className="form-group">
              <label>Interests</label>
              <div className="tags-container">
                {INTERESTS_LIST.map(interest => {
                  const isActive = profile.preferences.interests.includes(interest);
                  return (
                    <button 
                      key={interest} 
                      className={`tag-btn ${isActive ? 'active' : ''}`}
                      onClick={() => handleInterestToggle(interest)}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label>Dream Destinations</label>
              <div className="input-with-button">
                <input 
                  type="text" 
                  value={destInput} 
                  onChange={e => setDestInput(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && addDestination()}
                  placeholder="e.g. Kyoto, Japan"
                />
                <button className="add-btn" onClick={addDestination}>Add</button>
              </div>
              <div className="pills-container">
                {profile.preferences.preferredDestinations.map(dest => (
                  <span key={dest} className="destination-pill">
                    {dest} 
                    <button onClick={() => removeDestination(dest)}>&times;</button>
                  </span>
                ))}
              </div>
            </div>

            <div className="split-group">
              <div className="form-group">
                <label>Budget Level</label>
                <select 
                  value={profile.preferences.budget} 
                  onChange={e => handlePrefChange('budget', e.target.value)}
                >
                  <option value="">Any Budget</option>
                  <option value="Low">Low / Backpacker</option>
                  <option value="Medium">Medium / Standard</option>
                  <option value="High">High / Luxury</option>
                </select>
              </div>

              <div className="form-group">
                <label>Availability</label>
                <select 
                  value={profile.preferences.availability} 
                  onChange={e => handlePrefChange('availability', e.target.value)}
                >
                  <option value="">Any Time</option>
                  <option value="Weekends">Weekends only</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="Flexible">Flexible</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Travel Personality</label>
              <div className="segment-control">
                {['Introvert', 'Balanced', 'Extrovert'].map(style => (
                  <button 
                    key={style}
                    className={`segment-btn ${profile.preferences.travelStyle === style ? 'active' : ''}`}
                    onClick={() => handlePrefChange('travelStyle', style)}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* GALLERY SECTION */}
          <section className="form-section">
            <h2 className="section-title">Visual Gallery ({profile.gallery.length} / 5)</h2>
            <div className="gallery-upload-box">
               <label className="drag-drop-zone">
                  <span className="material-symbols-outlined">cloud_upload</span>
                  <p>Tap to upload or shoot photos</p>
                  <sub>Max 5 images. Beautiful captures attract beautiful trips.</sub>
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment" 
                    multiple 
                    onChange={handleGalleryUpload} 
                    hidden 
                    disabled={isUploadingGallery || profile.gallery.length >= 5}
                  />
               </label>
            </div>
            
            {isUploadingGallery && <p style={{color: '#3B82F6'}}>Uploading securely...</p>}

            {profile.gallery.length > 0 && (
              <div className="gallery-grid-preview">
                 {profile.gallery.map((img, idx) => (
                   <div key={idx} className="g-thumb-wrapper">
                     <img src={img} alt="preview" />
                     <button className="g-remove" onClick={() => removeGalleryImage(idx)}>
                        <span className="material-symbols-outlined">close</span>
                     </button>
                   </div>
                 ))}
              </div>
            )}
          </section>

          <div className="form-footer">
            <button className="save-btn" onClick={handleSave} disabled={saving}>
              {saving ? 'Synchronizing...' : 'Save Profile Dashboard'}
            </button>
          </div>

        </div>

        {/* RIGHT PANE: LIVE PREVIEW CARD */}
        <div className="profile-preview-pane scrollable-hidden">
           <div className="preview-sticky">
             <h3 className="preview-label">Social Preview</h3>
             
             <motion.div 
               className="user-profile-card glow-card"
               initial={{ scale: 0.95, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               transition={{ duration: 0.3 }}
             >
                <div className="card-header-bg">
                   {profile.gallery.length > 0 ? (
                      <img src={profile.gallery[0]} alt="cover" className="cover-img" />
                   ) : (
                      <div className="cover-fallback"></div>
                   )}
                </div>
                
                <div className="card-avatar-wrapper">
                   <img src={profile.photoUrl} alt="avatar" className="card-avatar" />
                </div>

                <div className="card-body">
                   <h2 className="card-name">
                     {profile.name || user.username} 
                     {profile.isVerified && <span className="v-badge" title="Verified Traveler">✔️</span>}
                   </h2>
                   <p className="card-username">@{user.username}</p>
                   
                   <p className="card-bio">{profile.bio || "No biography provided yet."}</p>
                   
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

                   {profile.preferences.interests.length > 0 && (
                     <div className="card-section">
                        <h4>TOP INTERESTS</h4>
                        <div className="card-tags">
                           {profile.preferences.interests.map(i => <span key={i} className="card-tag">{i}</span>)}
                        </div>
                     </div>
                   )}

                   {profile.preferences.preferredDestinations.length > 0 && (
                     <div className="card-section">
                        <h4>DREAM DESTINATIONS</h4>
                        <div className="card-tags dest-tags">
                           {profile.preferences.preferredDestinations.map(d => (
                             <span key={d} className="card-tag dest"><span className="material-symbols-outlined">location_on</span> {d}</span>
                           ))}
                        </div>
                     </div>
                   )}

                   {profile.gallery.length > 1 && (
                     <div className="card-section">
                        <h4>GALLERY</h4>
                        <div className="card-gallery-grid-ui">
                           {profile.gallery.slice(1).map((img, idx) => (
                              <img key={idx} src={img} alt="gallery" className="grid-img" />
                           ))}
                        </div>
                     </div>
                   )}

                   <button className="preview-action-btn">Connect Request</button>
                </div>
             </motion.div>

           </div>
        </div>

      </main>
    </div>
  );
}

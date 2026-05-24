import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';
import './CreateTrip.css';

// Custom Map Marker styling with Bounce Animation
const markerIcon = new L.DivIcon({
  className: 'custom-leaflet-marker',
  html: `<div class="marker-pin"><span class="material-symbols-outlined">explore</span></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40]
});

const API_URL = 'http://localhost:5000/api/trips';
const UPLOAD_URL = 'http://localhost:5000/api/users/upload';

// Dynamic Map Location Selector
function LocationSelector({ position, setPosition, setTempLocationName }) {
  useMapEvents({
    async click(e) {
      setPosition(e.latlng);
      // Reverse Geocoding Logic
      try {
        const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${e.latlng.lat}&lon=${e.latlng.lng}`);
        if(res.data && res.data.display_name) {
          setTempLocationName(res.data.display_name);
        } else {
          setTempLocationName('Unknown Region (Edit Manually)');
        }
      } catch (err) {
        console.error("Reverse Geo Error:", err);
      }
    },
  });

  return position === null ? null : (
    <Marker position={position} icon={markerIcon}></Marker>
  );
}

// Helper to pan map seamlessly
function MapRefresher({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo([position.lat, position.lng], 13, { animate: true, duration: 1.5 });
  }, [position, map]);
  return null;
}

export default function CreateTrip({ user }) {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    locationName: '',
    date: '',
    title: '',
    description: '',
    membersCount: 1,
    budget: 0,
    imageUrl: ''
  });
  
  const [position, setPosition] = useState(null); // Locked Master coordinates
  const [tempPosition, setTempPosition] = useState(null); // For Map Modal manipulation
  const [tempLocationName, setTempLocationName] = useState('');
  
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [draftLoaded, setDraftLoaded] = useState(false);
  
  const [mapLoading, setMapLoading] = useState(true);

  // Debounce timer ref
  const searchTimeoutRef = useRef(null);
  const mapRef = useRef(null);

  // Fix Leaflet map sizing inside hidden modals
  useEffect(() => {
    if (isMapModalOpen) {
      setMapLoading(true);
      // Wait for modal animation to finish before invalidating size
      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
        }
        setMapLoading(false);
      }, 300);
    }
  }, [isMapModalOpen]);

  // Initialize LocalStorage Draft
  useEffect(() => {
    const draft = localStorage.getItem('roammate_trip_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(parsed.formData || formData);
        if (parsed.position) {
          setPosition(parsed.position);
          setTempPosition(parsed.position); 
        }
        if (parsed.imagePreview) setImagePreview(parsed.imagePreview);
      } catch(e) {
        // ignore
      }
    }
  }, []);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem('roammate_trip_draft', JSON.stringify({ formData, position, imagePreview }));
      toast.success("Draft saved successfully");
    } catch(err) {
      toast.error("Failed to save draft. Try again.");
    }
  };

  // Autocomplete Location Handlers with Debounce
  const handleMapSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    if (val.length > 2) {
      setSearchLoading(true);
      
      // Debounce API call by 300ms
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${val}&limit=5`);
          setSuggestions(res.data);
        } catch (err) {
          console.error("OSM Error:", err);
          setSuggestions([]);
        } finally {
          setSearchLoading(false);
        }
      }, 300);
    } else {
      setSuggestions([]);
      setSearchLoading(false);
    }
  };

  const selectSuggestedLocation = (sug) => {
    const lat = parseFloat(sug.lat);
    const lon = parseFloat(sug.lon);
    setTempPosition({ lat, lng: lon });
    setTempLocationName(sug.display_name);
    setSearchQuery('');
    setSuggestions([]);
    setSearchLoading(false);
  };

  const saveMapLocation = () => {
     if(tempPosition && tempLocationName) {
        setPosition(tempPosition);
        setFormData(prev => ({...prev, locationName: tempLocationName}));
        setIsMapModalOpen(false);
     } else {
        toast.error("Please drop a pin or select a location first!");
     }
  };

  // Image upload block
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Publisher
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    
    if (!position) return setErrorMsg("Destination is required. Please set a location via the map dialog.");
    if (!formData.locationName) return setErrorMsg("Location Name is undefined.");
    if (!formData.title) return setErrorMsg("A Trip Title is required.");
    if (!formData.date) return setErrorMsg("Please select a precise departure date.");
    
    setLoading(true);

    try {
      const token = localStorage.getItem('roammate_token');
      let finalImageUrl = formData.imageUrl;
      
      if (imageFile) {
        const iData = new FormData();
        iData.append('image', imageFile);
        const res = await axios.post(UPLOAD_URL, iData, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        finalImageUrl = res.data.url;
      }
      
      const payload = { 
        ...formData, 
        membersCount: Number(formData.membersCount),
        budget: Number(formData.budget),
        imageUrl: finalImageUrl, 
        coordinates: {
          lat: position?.lat,
          lng: position?.lng
        }
      };
      
      console.log("Trip Data:", payload);
      
      await axios.post(API_URL, payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      
      // Clear persistence cache once truly saved
      localStorage.removeItem('roammate_trip_draft');
      navigate('/');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.response?.data?.error || err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-trip-layout main-content">
      
      {/* ---------------- MAP MODAL OVERLAY ---------------- */}
      <AnimatePresence>
         {isMapModalOpen && (
            <motion.div 
               className="map-modal-backdrop"
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
               <motion.div 
                  className="map-modal-card"
                  initial={{ y: 30, opacity: 0, scale: 0.95 }} 
                  animate={{ y: 0, opacity: 1, scale: 1 }} 
                  exit={{ y: 20, opacity: 0, scale: 0.95 }}
               >
                  <div className="modal-header">
                     <h2>Set Travel Destination</h2>
                     <button className="close-modal-btn" onClick={() => setIsMapModalOpen(false)}>
                        <span className="material-symbols-outlined">close</span>
                     </button>
                  </div>

                  <div style={{position: 'relative', marginBottom: '1rem', width: '100%', zIndex: 2000 }}>
                     <div className="input-with-icon search-input-wrapper">
                        <span className="material-symbols-outlined input-icon">search</span>
                        <input 
                           type="text" 
                           placeholder="Search global destinations..."
                           value={searchQuery} 
                           onChange={handleMapSearch}
                           className="map-search-bar"
                        />
                        {searchLoading && (
                          <div className="search-loading-indicator">
                            <div className="spinner-small"></div>
                          </div>
                        )}
                     </div>
                     {suggestions.length > 0 && (
                        <motion.ul 
                          className="autocomplete-suggestions glass-dropdown"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                           {suggestions.slice(0, 5).map((sug, i) => (
                              <motion.li 
                                key={i} 
                                onClick={() => selectSuggestedLocation(sug)}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                whileHover={{ x: 4 }}
                              >
                                 <span className="material-symbols-outlined">location_on</span>
                                 <div className="sug-text">
                                    <strong>{sug.display_name.split(',')[0]}</strong>
                                    <span>{sug.display_name}</span>
                                 </div>
                              </motion.li>
                           ))}
                        </motion.ul>
                     )}
                  </div>

                  <div className="map-container-wrapper">
                     {mapLoading && (
                        <div className="map-loading-overlay" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F1F5F9', zIndex: 10 }}>
                           <div className="spinner-small" style={{ borderColor: 'rgba(59, 130, 246, 0.3)', borderTopColor: '#3B82F6', width: '30px', height: '30px' }}></div>
                        </div>
                     )}
                     <motion.div 
                        className="map-container"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: mapLoading ? 0 : 1 }}
                        transition={{ duration: 0.5 }}
                     >
                        <MapContainer 
                           center={tempPosition || [20, 0]} 
                           zoom={tempPosition ? 12 : 2} 
                           style={{ height: '100%', width: '100%' }}
                           ref={mapRef}
                        >
                          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                          <LocationSelector position={tempPosition} setPosition={setTempPosition} setTempLocationName={setTempLocationName} />
                          <MapRefresher position={tempPosition} />
                        </MapContainer>
                     </motion.div>
                  </div>

                  <div className="modal-footer">
                     <div className="temp-location-display">
                        <span className="material-symbols-outlined">pin_drop</span>
                        {tempLocationName || "Tap map or search destination"}
                     </div>
                     <button 
                        className="modal-action-btn"
                        disabled={!tempPosition}
                        onClick={saveMapLocation}
                     >
                        Confirm Booking Pin
                     </button>
                  </div>
               </motion.div>
            </motion.div>
         )}
      </AnimatePresence>


      <div className="create-trip-container max-w-6xl mx-auto">
        
        {/* Left Form Panel */}
        <section className="create-form-section">
          <div className="create-header">
            <h1>Design Your Journey</h1>
            <p>Share your vision and find the perfect companions to make it a reality.</p>
          </div>

          <form onSubmit={handleSubmit} className="create-form">
             {errorMsg && <div className="error-box"><span className="material-symbols-outlined">error</span> {errorMsg}</div>}

            <div className="form-group pure-input">
              <label htmlFor="title">Trip Title</label>
              <input 
                type="text" id="title" className="standard-input"
                placeholder="Give your trip a catchy name..."
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                maxLength={50} required 
              />
            </div>

            <div className="form-group">
               <label>Where are we going?</label>
               
               {/* Location Card Display */}
               <div className="destination-trigger-card" onClick={() => setIsMapModalOpen(true)}>
                  <div className="dest-icon-layer"><span className="material-symbols-outlined">public</span></div>
                  <div className="dest-text-layer">
                     {position ? (
                        <>
                           <h4 className="dest-primary-text">{formData.locationName.split(',')[0]}</h4>
                           <p className="dest-secondary-text">{formData.locationName}</p>
                        </>
                     ) : (
                        <>
                           <h4 className="dest-primary-text">Select Location</h4>
                           <p className="dest-secondary-text">Click to Search or Drop Pin</p>
                        </>
                     )}
                  </div>
                  <button type="button" className="dest-edit-btn">Choose on Map</button>
               </div>
            </div>

            <div className="split-form-row">
               <div className="form-group">
                 <label htmlFor="date">Departure Date</label>
                 <div className="input-with-icon">
                   <span className="material-symbols-outlined input-icon">calendar_month</span>
                   <input 
                     type="date" id="date" value={formData.date}
                     onChange={e => setFormData({...formData, date: e.target.value})} required 
                     min={new Date().toISOString().split("T")[0]}
                   />
                 </div>
               </div>

               <div className="form-group">
                 <label>Number of Members</label>
                 <div className="input-with-icon">
                   <span className="material-symbols-outlined input-icon">groups</span>
                   <input 
                     type="number" min="1" max="25"
                     value={formData.membersCount}
                     onChange={e => setFormData({...formData, membersCount: e.target.value === '' ? '' : parseInt(e.target.value, 10)})}
                     required 
                   />
                 </div>
               </div>
               
               <div className="form-group">
                 <label>Budget (₹)</label>
                 <div className="input-with-icon">
                   <span className="material-symbols-outlined input-icon" style={{fontFamily:'sans-serif', fontStyle:'normal', fontWeight: '600'}}>₹</span>
                   <input 
                     type="number" min="0" step="500"
                     value={formData.budget === 0 ? '' : formData.budget}
                     placeholder="e.g. 5000"
                     onChange={e => {
                       const raw = e.target.value;
                       const numOnly = raw.replace(/^0+(?=\d)/, ''); // Strip leading zeros
                       setFormData({...formData, budget: numOnly === '' ? '' : Number(numOnly)});
                     }}
                   />
                 </div>
               </div>
            </div>

            <div className="form-group pure-input">
              <label>Cover Photo</label>
              <label className="drag-drop-zone-compact theme-responsive-box">
                 {imagePreview ? (
                   <div className="upload-preview-wrapper">
                     <img src={imagePreview} alt="preview" className="upload-preview-img" />
                     <div className="upload-overlay">
                       <span className="material-symbols-outlined">edit</span>
                       <span>Change Photo</span>
                     </div>
                   </div>
                 ) : (
                   <>
                     <span className="material-symbols-outlined upload-icon-compact">cloud_upload</span>
                     <div className="upload-text-compact">
                       <p className="upload-txt-compact">Upload Cover Photo</p>
                       <span className="upload-subtxt-compact">JPG, PNG up to 10MB</span>
                     </div>
                   </>
                 )}
                 <input type="file" accept="image/*" onChange={handleImageSelect} hidden />
              </label>
            </div>

            <div className="form-group pure-input">
              <label htmlFor="description">The Game Plan</label>
              <textarea 
                id="description" className="standard-textarea" rows="5" required
                placeholder="What's the vibe? Are we hiking mountains or cafe hopping? Describe your ideal travel companion..."
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
              ></textarea>
            </div>

            <div className="form-actions">
              <div style={{ display: 'flex', gap: '8px' }}>
                 <button type="button" className="btn-cancel" onClick={() => { localStorage.removeItem('roammate_trip_draft'); window.location.reload(); }}>
                   <span className="material-symbols-outlined">delete</span>
                   Clear
                 </button>
                 <button type="button" className="btn-cancel" onClick={handleSaveDraft} style={{ border: '1px solid #E2E8F0', background: 'transparent' }}>
                   Save Draft
                 </button>
              </div>
              <button type="submit" className="btn-publish primary-gradient" disabled={loading}>
                {loading ? (
                  <>
                    <div className="spinner-small"></div>
                    Publishing...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">send</span>
                    Publish Trip
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right Preview Panel */}
        <section className="create-preview-section">
          <div className="preview-sticky">
            <h3 className="preview-label">Live Preview</h3>
            
            <div className="trip-preview-card">
              <div className="preview-map-placeholder">
                 {imagePreview ? (
                    <img src={imagePreview} alt="cover" className="preview-hero-img" />
                 ) : (
                    <>
                       <div className="preview-pulse-layer"></div>
                       <span className="material-symbols-outlined placeholder-icon" style={{zIndex: 5}}>image</span>
                    </>
                 )}
              </div>
              
              <div className="preview-card-content theme-card-body">
                <div className="preview-tags">
                  <span className="tag-type">
                    <span className="material-symbols-outlined">{formData.membersCount > 2 ? 'groups' : 'person'}</span>
                    {formData.membersCount === 1 ? "Solo" : formData.membersCount === 2 ? "Duo" : `Group (${formData.membersCount})`}
                  </span>
                  {formData.budget > 0 && (
                     <span className="tag-budget">₹ {formData.budget.toLocaleString('en-IN')}</span>
                  )}
                  {formData.date && <span className="tag-date">{new Date(formData.date).toLocaleDateString()}</span>}
                </div>
                
                <h4 className="preview-title">{formData.title || 'Your Trip Title'}</h4>
                <p className="preview-location">
                  <span className="material-symbols-outlined">location_on</span>
                  {formData.locationName || 'Destination...'}
                </p>
                
                <p className="preview-desc theme-desc-text">
                  {formData.description || 'Your trip description will appear here...'}
                </p>
                
                <div className="preview-host">
                  <img src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${user?.name || 'You'}`} alt="host" className="host-avatar" />
                  <div className="host-details">
                     <span className="host-name">{user?.name || 'You'} {user?.isVerified && <span title="Verified" className="verified-badge">✔️</span>}</span>
                     <span className="host-username">@{user?.username || 'user'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

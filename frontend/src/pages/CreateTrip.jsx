import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext';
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
const AI_URL = 'http://localhost:5000/api/ai/chat';

// Dynamic Map Location Selector
function LocationSelector({ position, setPosition, setLocationName }) {
  useMapEvents({
    async click(e) {
      setPosition(e.latlng);
      toast.loading('Resolving coordinates...', { id: 'geocoding' });
      try {
        const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${e.latlng.lat}&lon=${e.latlng.lng}`);
        toast.dismiss('geocoding');
        if (res.data && res.data.display_name) {
          const formatted = res.data.display_name.split(',').slice(0, 3).join(',');
          setLocationName(formatted);
          toast.success(`Selected: ${formatted.split(',')[0]}`);
        } else {
          setLocationName('Selected Location');
        }
      } catch (err) {
        toast.dismiss('geocoding');
        console.error("Reverse Geo Error:", err);
      }
    },
  });

  const hasValidCoords = position && typeof position.lat === 'number' && typeof position.lng === 'number' && !isNaN(position.lat) && !isNaN(position.lng);

  return !hasValidCoords ? null : (
    <Marker position={position} icon={markerIcon}></Marker>
  );
}

// Helper to pan map seamlessly
function MapRefresher({ position }) {
  const map = useMap();
  useEffect(() => {
    const hasValidCoords = position && typeof position.lat === 'number' && typeof position.lng === 'number' && !isNaN(position.lat) && !isNaN(position.lng);
    if (hasValidCoords) {
      map.flyTo([position.lat, position.lng], 13, { animate: true, duration: 1.5 });
    }
  }, [position, map]);
  return null;
}

export default function CreateTrip({ user }) {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  
  // Step State for Wizard
  const [step, setStep] = useState(1);
  
  const [formData, setFormData] = useState({
    locationName: '',
    date: '',
    title: '',
    description: '',
    membersCount: 4,
    budget: 5000,
    imageUrl: ''
  });
  
  const [position, setPosition] = useState(null); // Locked Master coordinates
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const searchTimeoutRef = useRef(null);
  const mapRef = useRef(null);

  // Initialize LocalStorage Draft
  useEffect(() => {
    const draft = localStorage.getItem('roammate_trip_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(parsed.formData || formData);
        if (parsed.position && typeof parsed.position.lat === 'number' && typeof parsed.position.lng === 'number' && !isNaN(parsed.position.lat) && !isNaN(parsed.position.lng)) {
          setPosition(parsed.position);
        }
        if (parsed.imagePreview) setImagePreview(parsed.imagePreview);
        if (parsed.step) setStep(parsed.step);
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // Auto-Save Draft to LocalStorage
  useEffect(() => {
    if (formData.title || formData.locationName || position) {
      localStorage.setItem('roammate_trip_draft', JSON.stringify({ 
        formData, 
        position, 
        imagePreview,
        step 
      }));
    }
  }, [formData, position, imagePreview, step]);

  const handleClearDraft = () => {
    localStorage.removeItem('roammate_trip_draft');
    setFormData({
      locationName: '',
      date: '',
      title: '',
      description: '',
      membersCount: 4,
      budget: 5000,
      imageUrl: ''
    });
    setPosition(null);
    setImagePreview(null);
    setStep(1);
    toast.success('Draft cleared!');
  };

  const handlePrevious = () => {
    setStep(prev => Math.max(1, prev - 1));
  };

  // Autocomplete Location Handlers with Debounce
  const handleMapSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    
    if (val.length > 2) {
      setSearchLoading(true);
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
    const pos = { lat, lng: lon };
    setPosition(pos);
    const formatted = sug.display_name.split(',').slice(0, 3).join(',');
    setFormData(prev => ({ ...prev, locationName: formatted }));
    setSearchQuery('');
    setSuggestions([]);
  };

  // AI Description Enhancer via Gemini Assistant
  const handleAIEnhance = async () => {
    if (!formData.locationName) {
      toast.error('Please specify a destination first (Step 1).');
      return;
    }
    setAiGenerating(true);
    toast.loading('Generating immersive travel plan...', { id: 'ai-gen' });

    try {
      const token = localStorage.getItem('roammate_token');
      const promptText = `Generate a compelling, descriptive, and emotionally engaging trip itinerary/game plan description (max 100 words) for a RoamMate travel companion trip. 
      Details:
      - Destination: ${formData.locationName}
      - Vibe tags: ${formData.title ? `'${formData.title}'` : 'Spontaneous exploration'}
      - Members: ${formData.membersCount} adventurers
      - Budget level: ₹${formData.budget}`;

      const res = await axios.post(AI_URL, { message: promptText }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.dismiss('ai-gen');
      if (res.data.success) {
        setFormData(prev => ({ ...prev, description: res.data.data.response }));
        toast.success('Description enriched with AI!');
      } else {
        toast.error('AI was unable to generate description.');
      }
    } catch (err) {
      toast.dismiss('ai-gen');
      console.error(err);
      toast.error('Failed to connect to AI server.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Cover photo selection
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Submit Trip
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    
    if (!position) return setErrorMsg("Destination is required. Drop a map pin.");
    if (!formData.title) return setErrorMsg("A Trip Title is required.");
    if (!formData.date) return setErrorMsg("Departure Date is required.");
    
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
          lat: position.lat,
          lng: position.lng
        }
      };
      
      await axios.post(API_URL, payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      
      localStorage.removeItem('roammate_trip_draft');
      toast.success('Trip published successfully!');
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
      <Toaster position="top-center" />
      
      <div className="create-trip-container max-w-6xl mx-auto">
        {/* Left Form Wizard Panel */}
        <section className="create-form-section glass-panel">
          <div className="create-header">
             <span className="create-small-tag">Step {step} of 3</span>
             <h1>Design Your Journey</h1>
             <p>Configure logistics, select coordinates, and use AI to package your travel plan.</p>
          </div>

          {/* Step Indicator Tracker */}
          <div className="wizard-indicators-bar">
            <div className={`ind-step ${step >= 1 ? 'is-active' : ''}`}>
              <div className="step-num">1</div>
              <span>Destination</span>
            </div>
            <div className="ind-line"></div>
            <div className={`ind-step ${step >= 2 ? 'is-active' : ''}`}>
              <div className="step-num">2</div>
              <span>Logistics</span>
            </div>
            <div className="ind-line"></div>
            <div className={`ind-step ${step >= 3 ? 'is-active' : ''}`}>
              <div className="step-num">3</div>
              <span>Description</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="create-form">
            {errorMsg && <div className="error-box"><span className="material-symbols-outlined">error</span> {errorMsg}</div>}

            <AnimatePresence mode="wait">
              {/* STEP 1: DESTINATION (Map Selector) */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="wizard-step-body"
                >
                  <div className="form-group">
                    <label>Where is the group heading?</label>
                    <div style={{ position: 'relative', width: '100%', marginBottom: '1rem', zIndex: 100 }}>
                      <div className="input-with-icon search-input-wrapper">
                        <span className="material-symbols-outlined input-icon">search</span>
                        <input 
                          type="text" 
                          placeholder="Search city, country..."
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
                        <ul className="autocomplete-suggestions glass-dropdown">
                          {suggestions.slice(0, 4).map((sug, i) => (
                            <li key={i} onClick={() => selectSuggestedLocation(sug)}>
                              <span className="material-symbols-outlined">location_on</span>
                              <div className="sug-text">
                                <strong>{sug.display_name.split(',')[0]}</strong>
                                <span>{sug.display_name}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Inline Leaflet Selector */}
                    <div className="inline-map-wrapper">
                      <MapContainer 
                        center={position && typeof position.lat === 'number' && typeof position.lng === 'number' && !isNaN(position.lat) && !isNaN(position.lng) ? [position.lat, position.lng] : [20, 0]} 
                        zoom={position && typeof position.lat === 'number' && typeof position.lng === 'number' && !isNaN(position.lat) && !isNaN(position.lng) ? 12 : 2} 
                        style={{ height: '100%', width: '100%' }}
                        ref={mapRef}
                        zoomControl={false}
                      >
                        <TileLayer 
                          url={resolvedTheme === 'dark' 
                            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' 
                            : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'} 
                        />
                        <LocationSelector 
                          position={position} 
                          setPosition={setPosition} 
                          setLocationName={(name) => setFormData(prev => ({ ...prev, locationName: name }))} 
                        />
                        <MapRefresher position={position} />
                      </MapContainer>
                    </div>

                    <div className="selected-location-footer-display">
                      <span className="material-symbols-outlined">pin_drop</span>
                      <strong>
                        {formData.locationName || 'Tap on the map or search above to select coordinates'}
                      </strong>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: LOGISTICS (Dates, Members, Budgets, Cover) */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="wizard-step-body"
                >
                  <div className="split-form-row">
                    <div className="form-group">
                      <label htmlFor="date">Departure Date</label>
                      <div className="input-with-icon">
                        <span className="material-symbols-outlined input-icon">calendar_month</span>
                        <input 
                          type="date" 
                          id="date" 
                          value={formData.date}
                          onChange={e => setFormData({ ...formData, date: e.target.value })} 
                          required 
                          min={new Date().toISOString().split("T")[0]}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Group Capacity</label>
                      <div className="input-with-icon">
                        <span className="material-symbols-outlined input-icon">groups</span>
                        <input 
                          type="number" 
                          min="1" 
                          max="25"
                          value={formData.membersCount}
                          onChange={e => setFormData({ ...formData, membersCount: e.target.value === '' ? '' : parseInt(e.target.value, 10) })}
                          required 
                        />
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label>Split Budget (₹)</label>
                      <div className="input-with-icon">
                        <span className="material-symbols-outlined input-icon">payments</span>
                        <input 
                          type="number" 
                          min="0" 
                          step="500"
                          value={formData.budget === 0 ? '' : formData.budget}
                          placeholder="e.g. 8000"
                          onChange={e => setFormData({ ...formData, budget: e.target.value === '' ? '' : Number(e.target.value) })}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Cover Photo Banner</label>
                    <label className="drag-drop-zone-compact">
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
                            <p className="upload-txt-compact">Upload Trip Banner</p>
                            <span className="upload-subtxt-compact">Support JPG, PNG up to 10MB</span>
                          </div>
                        </>
                      )}
                      <input type="file" accept="image/*" onChange={handleImageSelect} hidden />
                    </label>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: GAME PLAN & AI DESCRIPTION */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="wizard-step-body"
                >
                  <div className="form-group">
                    <label htmlFor="title">Trip Title</label>
                    <input 
                      type="text" 
                      id="title" 
                      className="standard-input"
                      placeholder="Title (e.g. Himalayan Summit Trek or Goa Cafe Hopping)"
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      maxLength={50} 
                      required 
                    />
                  </div>

                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <label htmlFor="description">Trip Description & Plan</label>
                      <button 
                        type="button" 
                        onClick={handleAIEnhance}
                        disabled={aiGenerating}
                        className="ai-generator-btn"
                      >
                        <span className="material-symbols-outlined">smart_toy</span>
                        <span>{aiGenerating ? 'AI Writing...' : 'Generate with AI'}</span>
                      </button>
                    </div>
                    <textarea 
                      id="description" 
                      className="standard-textarea" 
                      rows="6" 
                      required
                      placeholder="Detail the itinerary, accommodation ideas, packing lists, and what kind of travel buddy fits best..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    ></textarea>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Bar */}
            <div className="create-wizard-actions">
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="wizard-cancel-btn" onClick={handleClearDraft}>
                  <span className="material-symbols-outlined">delete</span>
                  <span>Clear</span>
                </button>
                
                {step > 1 && (
                  <button type="button" className="wizard-back-btn" onClick={handlePrevious}>
                    <span className="material-symbols-outlined">arrow_back</span>
                    <span>Back</span>
                  </button>
                )}
              </div>

              {step < 3 ? (
                <button 
                  type="button" 
                  disabled={step === 1 && !position}
                  onClick={() => setStep(prev => prev + 1)}
                  className="wizard-next-btn"
                >
                  <span>Next Step</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              ) : (
                <button type="submit" className="wizard-submit-btn" disabled={loading}>
                  {loading ? (
                    <>
                      <div className="spinner-small"></div>
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">send</span>
                      <span>Publish Trip</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right Live Preview Panel */}
        <section className="create-preview-section">
          <div className="preview-sticky">
            <h3 className="preview-label">Live Card Preview</h3>
            
            <div className="trip-preview-card glass-panel">
              <div className="preview-map-placeholder">
                 {imagePreview ? (
                    <img src={imagePreview} alt="cover" className="preview-hero-img" />
                 ) : (
                    <>
                       <div className="preview-pulse-layer"></div>
                       <span className="material-symbols-outlined placeholder-icon" style={{ zIndex: 5 }}>image</span>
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
                
                <h4 className="preview-title">{formData.title || 'Trip Title'}</h4>
                <p className="preview-location">
                  <span className="material-symbols-outlined">location_on</span>
                  {formData.locationName ? formData.locationName.split(',')[0] : 'Destination...'}
                </p>
                
                <p className="preview-desc theme-desc-text">
                  {formData.description || 'Provide details in Step 3 or click "Generate with AI" to fill this area.'}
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

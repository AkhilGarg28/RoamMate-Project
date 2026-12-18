import React, { useState, useEffect, useRef, Suspense } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap, Popup } from 'react-leaflet';
import L from 'leaflet';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { Canvas } from '@react-three/fiber';
import PremiumHeroGlobe from '../components/PremiumHeroGlobe';
import { API_BASE_URL } from '../services/apiBase';
import 'leaflet/dist/leaflet.css';
import './CreateTrip.css';

// Premium pulsing Leaflet Marker pin
const createPremiumPin = () => {
  return new L.DivIcon({
    className: 'custom-leaflet-marker',
    html: `<div class="marker-pin-premium">
             <span class="material-symbols-outlined">explore</span>
             <div class="pin-pulse"></div>
           </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });
};

const createMatePin = () => {
  return new L.DivIcon({
    className: 'custom-leaflet-marker',
    html: `<div class="marker-pin-premium" style="background: linear-gradient(135deg, #FF7A59 0%, #FFB25E 100%); border-color: #FF7A59;">
             <span class="material-symbols-outlined">groups</span>
             <div class="pin-pulse" style="border-color: #FF7A59;"></div>
           </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32]
  });
};

const API_URL = `${API_BASE_URL}/trips`;
const UPLOAD_URL = `${API_BASE_URL}/users/upload`;
const AI_URL = `${API_BASE_URL}/ai/chat`;

const MAP_LAYERS = {
  light: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  dark: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  terrain: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
};

const DESTINATION_IMAGES = {
  bali: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=600&auto=format&fit=crop',
  tokyo: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=600&auto=format&fit=crop',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=600&auto=format&fit=crop',
  swiss: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=600&auto=format&fit=crop',
  santorini: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=600&auto=format&fit=crop',
  rome: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=600&auto=format&fit=crop',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ca1ad?q=80&w=600&auto=format&fit=crop',
  goa: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&auto=format&fit=crop',
  himalaya: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?q=80&w=600&auto=format&fit=crop'
};

const getDestinationImage = (name) => {
  if (!name) return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=600&auto=format&fit=crop';
  const query = name.toLowerCase();
  for (const key in DESTINATION_IMAGES) {
    if (query.includes(key)) {
      return DESTINATION_IMAGES[key];
    }
  }
  return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=600&auto=format&fit=crop';
};

// Weather conditions based on location keywords
const getMockWeather = (name) => {
  if (!name) return { temp: '20°C', icon: 'wb_sunny', desc: 'Clear' };
  const query = name.toLowerCase();
  if (query.includes('swiss') || query.includes('alps') || query.includes('trek')) {
    return { temp: '8°C', icon: 'ac_unit', desc: 'Chilly/Snowy' };
  }
  if (query.includes('london') || query.includes('paris') || query.includes('rain')) {
    return { temp: '16°C', icon: 'thunderstorm', desc: 'Showers' };
  }
  if (query.includes('tokyo')) {
    return { temp: '21°C', icon: 'partly_cloudy_day', desc: 'Mild' };
  }
  return { temp: '29°C', icon: 'wb_sunny', desc: 'Hot & Sunny' };
};

// Simple Markdown parser for AI outputs
function parseMarkdown(text) {
  if (!text) return '';
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  html = html.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
  html = html.replace(/\*(.*)\*/gim, '<em>$1</em>');
  html = html.replace(/^\s*-\s*(.*$)/gim, '<li>$1</li>');
  html = html.replace(/^\s*\*\s*(.*$)/gim, '<li>$1</li>');
  html = html.replace(/\n/gim, '<br />');
  return html;
}

// React-Leaflet handler for coordinate selection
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

  return position ? <Marker position={position} icon={createPremiumPin()} /> : null;
}

// Maps panning smooth animation
function MapRefresher({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
      map.flyTo([position.lat, position.lng], 12, { animate: true, duration: 1.5 });
    }
  }, [position, map]);
  return null;
}

export default function CreateTrip({ user }) {
  const navigate = useNavigate();
  
  // Step State for redesigned 4-step wizard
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

  // Advanced coordinates and visuals
  const [position, setPosition] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  // Map Controls
  const [mapLayer, setMapLayer] = useState('dark');
  const [isHeatmapActive, setIsHeatmapActive] = useState(false);
  const [isClusteringActive, setIsClusteringActive] = useState(true);

  // Custom visual components
  const [transport, setTransport] = useState('Plane');
  const [accommodation, setAccommodation] = useState('Hotel');
  const [highlights, setHighlights] = useState([]);
  const [newHighlight, setNewHighlight] = useState('');
  const [detailsTab, setDetailsTab] = useState('edit');

  // AI Description Enhancer options
  const [showEnhancerMenu, setShowEnhancerMenu] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  // AI Assistant Drawer state
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiAssistantResponse, setAiAssistantResponse] = useState('');
  const [aiAssistantLoading, setAiAssistantLoading] = useState(false);

  // Image Upload state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const searchTimeoutRef = useRef(null);
  const commandPaletteRef = useRef(null);
  const workspaceAnchorRef = useRef(null);

  // Initial Load from Draft LocalStorage
  useEffect(() => {
    const draft = localStorage.getItem('roammate_trip_draft_v2');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(prev => parsed.formData || prev);
        if (parsed.position) setPosition(parsed.position);
        if (parsed.transport) setTransport(parsed.transport);
        if (parsed.accommodation) setAccommodation(parsed.accommodation);
        if (parsed.highlights) setHighlights(parsed.highlights);
        if (parsed.imagePreview) setImagePreview(parsed.imagePreview);
        if (parsed.step) setStep(parsed.step);
      } catch (e) {
        console.error("Draft recovery error", e);
      }
    }
  }, []);

  // Save Draft automatically
  useEffect(() => {
    if (formData.title || formData.locationName || position) {
      localStorage.setItem('roammate_trip_draft_v2', JSON.stringify({
        formData,
        position,
        transport,
        accommodation,
        highlights,
        imagePreview,
        step
      }));
    }
  }, [formData, position, transport, accommodation, highlights, imagePreview, step]);

  const handleClearDraft = () => {
    localStorage.removeItem('roammate_trip_draft_v2');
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
    setTransport('Plane');
    setAccommodation('Hotel');
    setHighlights([]);
    setImagePreview(null);
    setImageFile(null);
    setStep(1);
    toast.success('Workspace cleared!');
  };

  // Keyboard navigation inside Command Palette
  const handleKeyDown = (e) => {
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
        selectSuggestedLocation(suggestions[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsFocused(false);
    }
  };

  const handleMapSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setHighlightedIndex(-1);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (val.length > 2) {
      setSearchLoading(true);
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${val}&limit=5`);
          setSuggestions(res.data);
        } catch (err) {
          console.error("OSM geocode search error:", err);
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
    setPosition({ lat, lng: lon });
    const formatted = sug.display_name.split(',').slice(0, 3).join(',');
    const newImage = getDestinationImage(formatted);

    setFormData(prev => ({
      ...prev,
      locationName: formatted,
      imageUrl: newImage
    }));
    setSearchQuery('');
    setSuggestions([]);
    setIsFocused(false);
    toast.success(`Selected destination: ${formatted.split(',')[0]}`);
  };

  // Preset Trending Suggestions in Command Palette
  const TRENDING_DESTINATIONS = [
    { display_name: 'Bali, Indonesia', lat: -8.4095, lon: 115.1889, flag: '🇮🇩', type: 'Beach' },
    { display_name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, flag: '🇯🇵', type: 'Neon metropolis' },
    { display_name: 'Paris, France', lat: 48.8566, lon: 2.3522, flag: '🇫🇷', type: 'Art & Cafes' },
    { display_name: 'Swiss Alps, Switzerland', lat: 46.5588, lon: 8.5286, flag: '🇨🇭', type: 'Glaciers & Skiing' },
    { display_name: 'Santorini, Greece', lat: 36.3932, lon: 25.4615, flag: '🇬🇷', type: 'Oceanside Sunsets' }
  ];

  // AI Travel Assistant capability mapping
  const runAssistantQuery = async (category) => {
    if (!formData.locationName) {
      toast.error("Set destination in Step 1 first.");
      return;
    }
    setAiDrawerOpen(true);
    setAiAssistantLoading(true);

    let queryText = '';
    switch (category) {
      case 'itinerary':
        queryText = `Generate a detailed day-by-day travel itinerary for ${formData.locationName} for a trip of 4 days. Keep it structured in markdown.`;
        break;
      case 'budget':
        queryText = `Generate a clear budget breakdown and estimates for visiting ${formData.locationName} for a group of ${formData.membersCount || 4} travelers with an estimated total budget of ₹${formData.budget || 5000}. Output as a markdown table.`;
        break;
      case 'attractions':
        queryText = `Provide the top 5 tourist attractions and 3 hidden local gems to explore in ${formData.locationName}. Detail why they are worth visiting in markdown list.`;
        break;
      case 'food':
        queryText = `Recommend the absolute must-try dishes, drinks, food streets, and highly-rated local restaurants in ${formData.locationName}.`;
        break;
      case 'packing':
        queryText = `Create an essential packing list checklist for a trip to ${formData.locationName} including seasonal clothing, gear, and travel documents in markdown format.`;
        break;
      case 'tips':
        queryText = `Give me some essential travel hacks, cultural warnings, local customs, and money-saving hacks for tourists in ${formData.locationName}.`;
        break;
      case 'weather':
        queryText = `Detail weather insights, temperature ranges, best times of year to visit, and clothing suggestions for ${formData.locationName}.`;
        break;
      case 'transit':
        queryText = `Give me a quick guide on the local transit network, ride shares, trains, buses, and getting around easily in ${formData.locationName}.`;
        break;
      case 'emergency':
        queryText = `What are the critical emergency phone numbers (police, medical, ambulance) and tourist assistance help desks for travelers in ${formData.locationName}?`;
        break;
      default:
        queryText = `Give me travel recommendations for ${formData.locationName}.`;
    }

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(AI_URL, { message: queryText }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.success) {
        setAiAssistantResponse(response.data.data.response);
      } else {
        setAiAssistantResponse("AI response could not be parsed properly.");
      }
    } catch (err) {
      console.error(err);
      setAiAssistantResponse("Could not connect to the AI companion. Ensure backend server is running.");
    } finally {
      setAiAssistantLoading(false);
    }
  };

  // AI Description Enhancer with custom tone options
  const handleAIEnhance = async (vibe) => {
    if (!formData.locationName) {
      toast.error('Specify a destination in Step 1 first.');
      return;
    }
    setAiGenerating(true);
    setShowEnhancerMenu(false);
    const toastId = toast.loading(`Generating description in ${vibe} tone...`);

    try {
      const token = localStorage.getItem('roammate_token');
      const promptText = `Rewrite this trip description to sound extremely compelling, engaging, and polished. 
      Vibe/Tone requirement: ${vibe}
      Trip details:
      - Location: ${formData.locationName}
      - Vibe Keywords: ${formData.title ? `'${formData.title}'` : 'exploring local life'}
      - Transport: ${transport}
      - Accommodation: ${accommodation}
      - Highlights: ${highlights.join(', ')}
      Current Draft: ${formData.description || 'Spontaneous adventure with like-minded mates.'}
      Limit output to 120 words max. Output ONLY the rewritten text.`;

      const res = await axios.post(AI_URL, { message: promptText }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.dismiss(toastId);
      if (res.data.success) {
        setFormData(prev => ({ ...prev, description: res.data.data.response }));
        toast.success('Description enhanced successfully!');
      } else {
        toast.error('Failed to enhance description.');
      }
    } catch (err) {
      toast.dismiss(toastId);
      console.error(err);
      toast.error('Connection failed.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Add Highlights to step 3 lists
  const handleAddHighlight = (e) => {
    e.preventDefault();
    if (!newHighlight.trim()) return;
    if (highlights.includes(newHighlight.trim())) {
      toast.error('Highlight already exists.');
      return;
    }
    setHighlights(prev => [...prev, newHighlight.trim()]);
    setNewHighlight('');
  };

  const handleRemoveHighlight = (idx) => {
    setHighlights(prev => prev.filter((_, i) => i !== idx));
  };

  // File Select Image Preview handler
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Apply assistant response directly to the trip description
  const applyAssistantToDescription = () => {
    setFormData(prev => ({ ...prev, description: aiAssistantResponse }));
    setAiDrawerOpen(false);
    toast.success("Applied to description!");
  };

  // Generate mock nearby travelers around map center
  const nearbyMates = position ? [
    { name: 'Aarav Sharma', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav', lat: position.lat + 0.007, lng: position.lng - 0.011, budget: 6000, attractions: 'Sunset views & temples' },
    { name: 'Elena Rostova', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Elena', lat: position.lat - 0.009, lng: position.lng + 0.006, budget: 14000, attractions: 'Sunrise summit & coffee paths' },
    { name: 'Marcus Vance', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus', lat: position.lat + 0.004, lng: position.lng + 0.013, budget: 9500, attractions: 'Surfing & ocean side walk' }
  ] : [];

  // Submit Trip Payload
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 4) {
      setStep(prev => Math.min(prev + 1, 4));
      return;
    }
    setErrorMsg('');
    
    if (!position) return setErrorMsg("Destination is required. Select a coordinate on the map.");
    if (!formData.title) return setErrorMsg("A Trip Title is required.");
    if (!formData.date) return setErrorMsg("Departure Date is required.");
    
    setLoading(true);
    const toastId = toast.loading('Publishing your adventure to RoamMate...');

    try {
      const token = localStorage.getItem('roammate_token');
      let finalImageUrl = formData.imageUrl || getDestinationImage(formData.locationName);
      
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
      
      const enrichedDescription = `${formData.description || ''}
      
      **Highlights:**
      ${highlights.map(h => `- ${h}`).join('\n')}
      
      **Logistics:**
      - Transportation: ${transport}
      - Accommodation: ${accommodation}`;

      const payload = { 
        ...formData, 
        description: enrichedDescription,
        membersCount: Number(formData.membersCount),
        budget: Number(formData.budget),
        imageUrl: finalImageUrl, 
        coordinates: {
          lat: position.lat,
          lng: position.lng
        },
        tags: [transport.toLowerCase(), accommodation.toLowerCase(), 'adventure']
      };
      
      await axios.post(API_URL, payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      
      toast.dismiss(toastId);
      localStorage.removeItem('roammate_trip_draft_v2');
      toast.success('Adventure published successfully!');
      navigate('/');
    } catch (err) {
      toast.dismiss(toastId);
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.response?.data?.error || err.message || 'Something went wrong while publishing.');
    } finally {
      setLoading(false);
    }
  };

  const weather = getMockWeather(formData.locationName);
  const completionProgress = Math.round((step / 4) * 100);

  // Scroll smoothly to workspace
  const handleScrollToWorkspace = () => {
    workspaceAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="create-trip-layout">
      <Toaster position="top-center" />
      
      {/* Aurora visual glow backdrops */}
      <div className="lp-aurora-bg">
        <div className="aurora-element aurora-1"></div>
        <div className="aurora-element aurora-2"></div>
      </div>

      {/* Cinematic Hero Landing */}
      <section className="trip-hero-section">
        <img className="trip-hero-imagery" src="/images/trek-1.jpg" alt="" aria-hidden="true" />
        <div className="hero-globe-canvas">
          <Canvas 
            camera={{ position: [0, 0, 5], fov: 45 }}
            dpr={[1, 1.5]}
            gl={{ antialias: false, powerPreference: "high-performance" }}
          >
            <Suspense fallback={null}>
              <PremiumHeroGlobe />
            </Suspense>
          </Canvas>
        </div>

        <div className="trip-hero-content">
          <Motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            <h1 className="hero-title-premium">
              Craft Your Next <br />
              <span className="gradient-accent">Adventure.</span>
            </h1>
            <p className="hero-subtitle-premium">
              Discover destinations, connect with travelers, and let AI build unforgettable experiences.
            </p>
            <div className="hero-actions-premium">
              <button onClick={handleScrollToWorkspace} className="btn-premium btn-primary-glow">
                <span>Start Planning</span>
                <span className="material-symbols-outlined">explore</span>
              </button>
              <button onClick={() => runAssistantQuery('itinerary')} className="btn-premium btn-secondary-outline">
                <span>Watch Demo</span>
                <span className="material-symbols-outlined">play_circle</span>
              </button>
            </div>
          </Motion.div>
        </div>
      </section>

      {/* Main Form Planning Workspace */}
      <div ref={workspaceAnchorRef} className="trip-workspace-anchor"></div>
      <div className="trip-planning-workspace">
        
        {/* Left Form Section */}
        <section className="glass-premium" style={{ position: 'relative', zIndex: 10 }}>
          
          {/* Stripe onboarding step indicator */}
          <div className="premium-wizard-navigator">
            <div className={`step-indicator-wrapper ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`} onClick={() => setStep(1)}>
              <div className="step-indicator-bubble">
                {step > 1 ? <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>check</span> : '1'}
              </div>
              <span className="step-indicator-label">Destination</span>
            </div>
            
            <div className="indicator-connector-line">
              <div className="indicator-connector-progress" style={{ width: step > 1 ? '100%' : '0%' }}></div>
            </div>

            <div className={`step-indicator-wrapper ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`} onClick={() => position && setStep(2)}>
              <div className="step-indicator-bubble">
                {step > 2 ? <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>check</span> : '2'}
              </div>
              <span className="step-indicator-label">Logistics</span>
            </div>

            <div className="indicator-connector-line">
              <div className="indicator-connector-progress" style={{ width: step > 2 ? '100%' : '0%' }}></div>
            </div>

            <div className={`step-indicator-wrapper ${step === 3 ? 'active' : step > 3 ? 'completed' : ''}`} onClick={() => position && setStep(3)}>
              <div className="step-indicator-bubble">
                {step > 3 ? <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>check</span> : '3'}
              </div>
              <span className="step-indicator-label">Details</span>
            </div>

            <div className="indicator-connector-line">
              <div className="indicator-connector-progress" style={{ width: step > 3 ? '100%' : '0%' }}></div>
            </div>

            <div className={`step-indicator-wrapper ${step === 4 ? 'active' : ''}`} onClick={() => position && setStep(4)}>
              <div className="step-indicator-bubble">4</div>
              <span className="step-indicator-label">Publish</span>
            </div>
          </div>

          <div className="ma-step-progress" aria-hidden="true">
            <div className="ma-step-progress-fill" style={{ width: `${completionProgress}%` }} />
          </div>

          <form onSubmit={handleSubmit}>
            {errorMsg && (
              <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem 1.25rem', borderRadius: '12px', marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                <span className="material-symbols-outlined">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              
              {/* STEP 1: DESTINATION COMMAND CENTER */}
              {step === 1 && (
                <Motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="workspace-step-header">
                    <h2>Choose Your Destination</h2>
                    <p>Search via the command palette center or tap anywhere on the map to pin coords.</p>
                  </div>

                  <div className="command-palette-wrapper" ref={commandPaletteRef}>
                    <div className="command-input-container">
                      <span className="material-symbols-outlined command-input-icon">search</span>
                      <input
                        type="text"
                        placeholder="Where do you want to explore?"
                        className="command-input"
                        value={searchQuery}
                        onChange={handleMapSearch}
                        onFocus={() => setIsFocused(true)}
                        onKeyDown={handleKeyDown}
                      />
                      {searchLoading && <div className="spinner-small"></div>}
                    </div>

                    {isFocused && (
                      <div className="command-dropdown-panel">
                        {suggestions.length > 0 ? (
                          <>
                            <div className="command-category-title">Search Results</div>
                            <ul className="command-list">
                              {suggestions.map((sug, idx) => (
                                <li
                                  key={idx}
                                  className={`command-item ${highlightedIndex === idx ? 'is-selected' : ''}`}
                                  onClick={() => selectSuggestedLocation(sug)}
                                >
                                  <span className="material-symbols-outlined icon">pin_drop</span>
                                  <div className="command-item-details">
                                    <strong>{sug.display_name.split(',')[0]}</strong>
                                    <span>{sug.display_name}</span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <>
                            <div className="command-category-title">Trending Discoveries</div>
                            <ul className="command-list">
                              {TRENDING_DESTINATIONS.map((dest, idx) => (
                                <li
                                  key={idx}
                                  className={`command-item ${highlightedIndex === idx ? 'is-selected' : ''}`}
                                  onClick={() => selectSuggestedLocation({
                                    lat: dest.lat.toString(),
                                    lon: dest.lon.toString(),
                                    display_name: dest.display_name
                                  })}
                                >
                                  <span className="trending-flag">{dest.flag}</span>
                                  <div className="command-item-details">
                                    <strong>{dest.display_name}</strong>
                                    <span>{dest.type}</span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="premium-map-viewport">
                    {/* Dark satellite controls overlay */}
                    <div className="map-glass-controls">
                      <button type="button" onClick={() => setMapLayer('dark')} className={`map-control-btn ${mapLayer === 'dark' ? 'active' : ''}`}>Dark</button>
                      <button type="button" onClick={() => setMapLayer('light')} className={`map-control-btn ${mapLayer === 'light' ? 'active' : ''}`}>Light</button>
                      <button type="button" onClick={() => setMapLayer('satellite')} className={`map-control-btn ${mapLayer === 'satellite' ? 'active' : ''}`}>Satellite</button>
                      <button type="button" onClick={() => setMapLayer('terrain')} className={`map-control-btn ${mapLayer === 'terrain' ? 'active' : ''}`}>Terrain</button>
                    </div>

                    <MapContainer 
                      center={position ? [position.lat, position.lng] : [20, 0]}
                      zoom={position ? 12 : 2}
                      className={mapLayer === 'dark' ? 'osm-dark-map' : ''}
                      style={{ height: '100%', width: '100%', zIndex: 1 }}
                      zoomControl={false}
                    >
                      <TileLayer url={MAP_LAYERS[mapLayer]} />
                      
                      <LocationSelector 
                        position={position}
                        setPosition={setPosition}
                        setLocationName={(name) => {
                          const image = getDestinationImage(name);
                          setFormData(prev => ({ ...prev, locationName: name, imageUrl: image }));
                        }}
                      />
                      
                      <MapRefresher position={position} />

                      {/* Display mock markers if clustering enabled */}
                      {isClusteringActive && position && nearbyMates.map((mate, i) => (
                        <Marker key={i} position={[mate.lat, mate.lng]} icon={createMatePin()}>
                          <Popup className="premium-map-popup">
                            <div className="popup-premium-card">
                              <div className="popup-premium-header">
                                <img src={mate.avatar} alt={mate.name} style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                                <h4>{mate.name}</h4>
                              </div>
                              <div className="popup-premium-stats">
                                <div className="popup-stat">
                                  <span className="material-symbols-outlined">payments</span>
                                  <span>Budget: ₹{mate.budget}</span>
                                </div>
                                <div className="overlay-attractions">{mate.attractions}</div>
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      ))}
                    </MapContainer>

                    {/* Heatmap blur gradient if enabled */}
                    {isHeatmapActive && <div className="heatmap-canvas-overlay"></div>}
                  </div>

                  {/* clustering toggles */}
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                    <button
                      type="button"
                      className={`btn-premium ${isClusteringActive ? 'btn-primary-glow' : 'btn-secondary-outline'}`}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '8px' }}
                      onClick={() => setIsClusteringActive(!isClusteringActive)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>group_work</span>
                      <span>{isClusteringActive ? 'Clustering Active' : 'Enable Clustering'}</span>
                    </button>
                    <button
                      type="button"
                      className={`btn-premium ${isHeatmapActive ? 'btn-primary-glow' : 'btn-secondary-outline'}`}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '8px' }}
                      onClick={() => setIsHeatmapActive(!isHeatmapActive)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>filter_tilt_shift</span>
                      <span>{isHeatmapActive ? 'Heatmap Enabled' : 'Heatmap View'}</span>
                    </button>
                  </div>

                  <div className="premium-location-card">
                    <span className="material-symbols-outlined pin-icon">pin_drop</span>
                    <div>
                      {formData.locationName || 'Tap coordinates on the map or type to locate...'}
                    </div>
                  </div>
                </Motion.div>
              )}

              {/* STEP 2: LOGISTICS FLOW */}
              {step === 2 && (
                <Motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.3 }}
                  className="planner-form-section"
                >
                  <div className="workspace-step-header">
                    <h2>Logistics & Settings</h2>
                    <p>Map out departure dates, capacity metrics, budgets, and visual arrangements.</p>
                  </div>

                  <div className="planner-row-2col">
                    <div className="visual-input-group">
                      <label htmlFor="date">
                        <span className="material-symbols-outlined label-icon">calendar_month</span>
                        Departure Date
                      </label>
                      <div className="premium-datepicker-wrapper">
                        <span className="material-symbols-outlined calendar-icon">date_range</span>
                        <input
                          type="date"
                          id="date"
                          required
                          min={new Date().toISOString().split("T")[0]}
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="visual-input-group">
                      <label>
                        <span className="material-symbols-outlined label-icon">groups</span>
                        Group Capacity
                      </label>
                      <div className="capacity-select-row no-scrollbar">
                        {[1, 2, 4, 6, 8, 10, 15, 20].map((num) => (
                          <div
                            key={num}
                            className={`capacity-bubble ${formData.membersCount === num ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, membersCount: num })}
                          >
                            {num}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="visual-input-group">
                    <label>
                      <span className="material-symbols-outlined label-icon">payments</span>
                      Est. Split Budget (₹)
                    </label>
                    <div className="budget-slider-container">
                      <input
                        type="range"
                        min="1000"
                        max="80000"
                        step="1000"
                        className="custom-range-slider"
                        value={formData.budget}
                        onChange={(e) => setFormData({ ...formData, budget: parseInt(e.target.value) })}
                      />
                      <div className="budget-val-bar">
                        <div className="budget-val-display">
                          ₹{formData.budget.toLocaleString('en-IN')}
                        </div>
                        <div className={`budget-tier-label ${formData.budget <= 8000 ? 'tier-budget' : formData.budget <= 25000 ? 'tier-moderate' : 'tier-luxury'}`}>
                          {formData.budget <= 8000 ? 'Backpacker' : formData.budget <= 25000 ? 'Moderate' : 'Premium Luxury'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="planner-row-2col">
                    <div className="visual-input-group">
                      <label>
                        <span className="material-symbols-outlined label-icon">flight</span>
                        Transport Method
                      </label>
                      <div className="visual-cards-grid">
                        {[
                          { key: 'Plane', icon: 'flight', label: 'Plane' },
                          { key: 'Train', icon: 'train', label: 'Train' },
                          { key: 'Bus', icon: 'directions_bus', label: 'Bus' },
                          { key: 'Car', icon: 'directions_car', label: 'Car' },
                          { key: 'Mixed', icon: 'multiple_stop', label: 'Mixed' }
                        ].map((item) => (
                          <div
                            key={item.key}
                            className={`selection-card ${transport === item.key ? 'selected' : ''}`}
                            onClick={() => setTransport(item.key)}
                          >
                            <span className="material-symbols-outlined card-icon">{item.icon}</span>
                            <span className="card-label">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="visual-input-group">
                      <label>
                        <span className="material-symbols-outlined label-icon">home</span>
                        Accommodation
                      </label>
                      <div className="visual-cards-grid">
                        {[
                          { key: 'Hostel', icon: 'backpack', label: 'Hostel' },
                          { key: 'Hotel', icon: 'apartment', label: 'Hotel' },
                          { key: 'Resort', icon: 'beach_access', label: 'Resort' },
                          { key: 'Airbnb', icon: 'cottage', label: 'Airbnb' },
                          { key: 'Custom', icon: 'home_work', label: 'Custom' }
                        ].map((item) => (
                          <div
                            key={item.key}
                            className={`selection-card ${accommodation === item.key ? 'selected' : ''}`}
                            onClick={() => setAccommodation(item.key)}
                          >
                            <span className="material-symbols-outlined card-icon">{item.icon}</span>
                            <span className="card-label">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="visual-input-group">
                    <label>
                      <span className="material-symbols-outlined label-icon">image</span>
                      Trip Cover Banner Image
                    </label>
                    <label className="drag-drop-zone-premium">
                      {imagePreview ? (
                        <div className="upload-preview-wrapper" style={{ height: '180px' }}>
                          <img src={imagePreview} alt="cover preview" className="upload-preview-img" />
                          <div className="upload-overlay">
                            <span className="material-symbols-outlined">edit</span>
                            <span>Change cover photo</span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="material-symbols-outlined upload-icon">cloud_upload</span>
                          <div className="upload-text-premium">
                            <h5>Upload custom trip banner</h5>
                            <p>Support JPG, PNG, and WebP up to 10MB</p>
                          </div>
                        </>
                      )}
                      <input type="file" accept="image/*" onChange={handleImageSelect} hidden />
                    </label>
                  </div>
                </Motion.div>
              )}

              {/* STEP 3: JOURNEY DETAILS & STORYTELLING */}
              {step === 3 && (
                <Motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.3 }}
                  className="planner-form-section"
                >
                  <div className="workspace-step-header">
                    <h2>Journey Details</h2>
                    <p>Craft a storytelling description, set high points, and let AI shape the text.</p>
                  </div>

                  <div className="visual-input-group">
                    <label htmlFor="title">
                      <span className="material-symbols-outlined label-icon">title</span>
                      Trip Title
                    </label>
                    <input
                      type="text"
                      id="title"
                      placeholder="e.g. Himalayan Summit Trek or Cafe Hopping in Tokyo"
                      className="standard-input"
                      maxLength={50}
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                  </div>

                  <div className="visual-input-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label>
                        <span className="material-symbols-outlined label-icon">menu_book</span>
                        Trip Story / Itinerary
                      </label>
                      
                      {/* AI prompt options popover */}
                      <div className="ai-enhancer-container">
                        <button
                          type="button"
                          disabled={aiGenerating}
                          className="ai-enhance-trigger"
                          onClick={() => setShowEnhancerMenu(!showEnhancerMenu)}
                        >
                          <span className="material-symbols-outlined">smart_toy</span>
                          <span>{aiGenerating ? 'AI writing...' : 'Enhance with AI'}</span>
                        </button>

                        {showEnhancerMenu && (
                          <ul className="ai-enhance-options-menu">
                            <li className="ai-menu-item" onClick={() => handleAIEnhance('Exciting storyteller')}>✨ Exciting Storyteller</li>
                            <li className="ai-menu-item" onClick={() => handleAIEnhance('Luxury Concierge')}>💎 Luxury Concierge</li>
                            <li className="ai-menu-item" onClick={() => handleAIEnhance('Backpacker traveler')}>🎒 Backpacker</li>
                            <li className="ai-menu-item" onClick={() => handleAIEnhance('Short & concise')}>⚡ Short & Concise</li>
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="trip-story-textarea-wrapper">
                      <div className="storytelling-tabs-bar">
                        <button type="button" onClick={() => setDetailsTab('edit')} className={`story-tab-btn ${detailsTab === 'edit' ? 'active' : ''}`}>Edit Story</button>
                        <button type="button" onClick={() => setDetailsTab('preview')} className={`story-tab-btn ${detailsTab === 'preview' ? 'active' : ''}`}>Markdown Preview</button>
                        <button type="button" onClick={() => setDetailsTab('highlights')} className={`story-tab-btn ${detailsTab === 'highlights' ? 'active' : ''}`}>Highlights Planner</button>
                      </div>

                      {detailsTab === 'edit' && (
                        <textarea
                          rows="8"
                          className="standard-textarea"
                          placeholder="Tell your story. Include travel details, who makes a great companion, lodging plans, and style requirements. Supports markdown..."
                          required
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                      )}

                      {detailsTab === 'preview' && (
                        <div className="markdown-preview-pane" dangerouslySetInnerHTML={{ __html: parseMarkdown(formData.description) || '<i>Story preview is empty. Write in the editor to see markdown rendered here.</i>' }}></div>
                      )}

                      {detailsTab === 'highlights' && (
                        <div className="highlights-list-builder">
                          <div className="highlight-entry-row">
                            <input
                              type="text"
                              className="standard-input"
                              placeholder="e.g. Sunrise volcano trek"
                              value={newHighlight}
                              onChange={(e) => setNewHighlight(e.target.value)}
                            />
                            <button type="button" className="btn-premium btn-primary-glow" onClick={handleAddHighlight}>
                              <span className="material-symbols-outlined">add</span>
                            </button>
                          </div>
                          
                          <div className="highlight-chips-container">
                            {highlights.length === 0 ? (
                              <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)' }}>No highlights added yet. Add some above.</span>
                            ) : (
                              highlights.map((h, i) => (
                                <div key={i} className="highlight-chip">
                                  <span>{h}</span>
                                  <span className="material-symbols-outlined remove" onClick={() => handleRemoveHighlight(i)}>close</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Motion.div>
              )}

              {/* STEP 4: REVIEW & CONFIRM */}
              {step === 4 && (
                <Motion.div
                  key="step-4"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.3 }}
                  className="planner-form-section"
                >
                  <div className="workspace-step-header">
                    <h2>Review & Publish</h2>
                    <p>Verify all details before publishing. Your adventure will become discoverable immediately.</p>
                  </div>

                  <div className="success-publish-banner">
                    <span className="material-symbols-outlined success-icon">verified</span>
                    <h4>Ready to Launch</h4>
                    <p>Coordinates confirmed, itinerary structured, and live card generated.</p>
                  </div>

                  <div className="trip-summary-review-list glass-premium" style={{ padding: '1.5rem' }}>
                    <div className="review-summary-row">
                      <span className="lbl">Adventure Title</span>
                      <span className="val">{formData.title || 'Untitled Trip'}</span>
                    </div>
                    <div className="review-summary-row">
                      <span className="lbl">Target Destination</span>
                      <span className="val">{formData.locationName ? formData.locationName.split(',')[0] : 'Not selected'}</span>
                    </div>
                    <div className="review-summary-row">
                      <span className="lbl">Departure Date</span>
                      <span className="val">{formData.date ? new Date(formData.date).toLocaleDateString() : 'Not selected'}</span>
                    </div>
                    <div className="review-summary-row">
                      <span className="lbl">Group Size</span>
                      <span className="val">{formData.membersCount} adventurers</span>
                    </div>
                    <div className="review-summary-row">
                      <span className="lbl">Estimated Split Cost</span>
                      <span className="val">₹{formData.budget.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="review-summary-row">
                      <span className="lbl">Accommodation & Transit</span>
                      <span className="val">{accommodation} • {transport}</span>
                    </div>
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>

            {/* Steps Actions Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '2rem', marginTop: '2rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn-premium btn-danger-outline" onClick={handleClearDraft}>
                  <span className="material-symbols-outlined">delete_sweep</span>
                  <span>Clear Draft</span>
                </button>
                {step > 1 && (
                  <button type="button" className="btn-premium btn-secondary-outline" onClick={() => setStep(prev => prev - 1)}>
                    <span className="material-symbols-outlined">arrow_back</span>
                    <span>Back</span>
                  </button>
                )}
              </div>

              {step < 4 ? (
                <button
                  key="next-step-btn"
                  type="button"
                  disabled={step === 1 && !position}
                  className="btn-premium btn-primary-glow"
                  onClick={() => setStep(prev => prev + 1)}
                >
                  <span>Next Step</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              ) : (
                <button key="publish-trip-btn" type="submit" disabled={loading} className="btn-premium btn-primary-glow">
                  {loading ? (
                    <>
                      <div className="spinner-small"></div>
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">send</span>
                      <span>Publish Adventure</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Right Sticky Preview Column */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="trip-preview-sticky-wrap">
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)', marginBottom: '1.25rem' }}>Live Trip Preview</h3>
            
            <div className="trip-preview-card-premium">
              <div className="preview-glow-ring"></div>
              
              <div className="preview-hero-frame">
                <img
                  src={imagePreview || formData.imageUrl || getDestinationImage(formData.locationName)}
                  alt="destination hero preview"
                  className="preview-hero-img-premium"
                />
                <div className="preview-hero-dark-overlay"></div>
                
                <div className="preview-meter-overlay">
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem', color: '#2DD4BF' }}>donut_large</span>
                  <span className="meter-pct">{completionProgress}% Ready</span>
                </div>

                <div className="preview-weather-badge">
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>{weather.icon}</span>
                  <span>{weather.temp} • {weather.desc}</span>
                </div>
              </div>

              <div className="preview-body-premium">
                <div className="preview-meta-row">
                  <span className="preview-meta-badge group-cap">
                    <span className="material-symbols-outlined">groups</span>
                    <span>{formData.membersCount === 1 ? 'Solo' : formData.membersCount === 2 ? 'Duo' : `Group (${formData.membersCount})`}</span>
                  </span>
                  <span className="preview-meta-badge budget-cap">
                    <span className="material-symbols-outlined">payments</span>
                    <span>₹{formData.budget.toLocaleString('en-IN')}</span>
                  </span>
                  {formData.date && (
                    <span className="preview-meta-badge date-cap">
                      <span className="material-symbols-outlined">calendar_today</span>
                      <span>{new Date(formData.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                    </span>
                  )}
                </div>

                <h4 className="preview-title-premium">{formData.title || 'Adventure Title'}</h4>
                <p className="preview-location-premium">
                  <span className="material-symbols-outlined loc-icon">location_on</span>
                  <span>{formData.locationName ? formData.locationName.split(',')[0] : 'Select Destination...'}</span>
                </p>

                <p className="preview-desc-premium">
                  {formData.description || 'Define your trip story, packing recommendations, and expectations to fill this card.'}
                </p>

                <div className="preview-subgrid">
                  <div className="preview-subgrid-item">
                    <span className="material-symbols-outlined icon">flight</span>
                    <div>
                      <span className="lbl">Transit</span>
                      <span className="val">{transport}</span>
                    </div>
                  </div>
                  <div className="preview-subgrid-item">
                    <span className="material-symbols-outlined icon">home</span>
                    <div>
                      <span className="lbl">Lodging</span>
                      <span className="val">{accommodation}</span>
                    </div>
                  </div>
                </div>

                <div className="preview-host-premium">
                  <img
                    src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${user?.name || 'You'}`}
                    alt="Host profile avatar"
                    className="host-avatar-premium"
                  />
                  <div className="host-info-premium">
                    <span className="host-name-premium">
                      <span>{user?.name || 'You'}</span>
                      {user?.isVerified && <span className="material-symbols-outlined verified-check" style={{ fontSize: '1rem' }}>verified</span>}
                    </span>
                    <span className="host-username-premium">@{user?.username || 'user'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Floating AI Travel Assistant Action Button */}
      <div className="ai-assistant-toggle-btn" onClick={() => setAiDrawerOpen(!aiDrawerOpen)}>
        <span className="material-symbols-outlined">smart_toy</span>
      </div>

      {/* Sliding AI Travel Assistant Drawer */}
      <div className={`ai-assistant-drawer ${aiDrawerOpen ? 'open' : ''}`}>
        <div className="ai-drawer-header">
          <h3>
            <span className="material-symbols-outlined star-icon">auto_awesome</span>
            <span>AI Travel Assistant</span>
          </h3>
          <button className="ai-close-btn" onClick={() => setAiDrawerOpen(false)}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="ai-drawer-scroll-body no-scrollbar">
          <p className="ai-drawer-intro">
            Select a travel metric below. Our AI companion will instantly inspect the selected destination, budget limits, and travelers to create suggestions.
          </p>

          <div className="ai-actions-grid">
            {[
              { id: 'itinerary', label: 'Create Itinerary', icon: 'calendar_month' },
              { id: 'budget', label: 'Smart Budgeting', icon: 'payments' },
              { id: 'attractions', label: 'Suggest Attractions', icon: 'tour' },
              { id: 'food', label: 'Food Crawls', icon: 'restaurant' },
              { id: 'packing', label: 'Packing List', icon: 'inventory' },
              { id: 'tips', label: 'Travel Hacks', icon: 'lightbulb' },
              { id: 'weather', label: 'Weather Forecast', icon: 'thermostat' },
              { id: 'transit', label: 'Transit Guide', icon: 'commute' },
              { id: 'emergency', label: 'Emergency Info', icon: 'emergency' }
            ].map((act) => (
              <div key={act.id} className="ai-action-btn-card" onClick={() => runAssistantQuery(act.id)}>
                <span className="material-symbols-outlined btn-icon">{act.icon}</span>
                <span className="btn-label">{act.label}</span>
              </div>
            ))}
          </div>

          <div className="ai-output-viewport">
            {aiAssistantLoading ? (
              <div className="ai-thinking-state">
                <div className="thinking-pulse-loader">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255,255,255,0.4)' }}>AI Companion is thinking...</span>
              </div>
            ) : aiAssistantResponse ? (
              <div className="ai-response-rendered">
                <div dangerouslySetInnerHTML={{ __html: parseMarkdown(aiAssistantResponse) }} />
                
                <div className="ai-response-actions">
                  <button type="button" className="btn-premium btn-secondary-outline" onClick={applyAssistantToDescription}>
                    Apply to Description
                  </button>
                  <button type="button" className="btn-premium btn-primary-glow" style={{ padding: '0.45rem 1rem' }} onClick={() => {
                    navigator.clipboard.writeText(aiAssistantResponse);
                    toast.success("Copied to clipboard!");
                  }}>
                    Copy Text
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', fontWeight: 600 }}>
                Response will render here after clicking a tool.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

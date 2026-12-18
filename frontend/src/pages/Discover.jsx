import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  SlidersHorizontal,
  Map as MapIcon,
  LayoutGrid,
  X,
  CloudOff,
  Compass,
  SearchX,
  Sparkles,
} from 'lucide-react';
import MapArea from '../components/MapArea';
import TripListCard from '../components/TripListCard';
import TopNavBar from '../components/layout/TopNavBar';
import SearchBar from '../components/SearchBar';
import { useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { getLocalCurrencyInfoSync } from '../utils/currency';
import SidebarFilters from '../components/filters/SidebarFilters';
import TripDetailsModal from '../components/modals/TripDetailsModal';
import { API_BASE_URL } from '../services/apiBase';
import { Toaster } from 'react-hot-toast';
import './Discover.css';

const API_URL = `${API_BASE_URL}/trips`;

export default function Discover({ user, onLogout }) {
  const [trips, setTrips] = useState([]);
  const [recommendedTrips, setRecommendedTrips] = useState([]);
  const [isMapView, setIsMapView] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedModalTrip, setSelectedModalTrip] = useState(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  // Filters State
  const currencyInfo = getLocalCurrencyInfoSync();
  const maxBudgetValue = currencyInfo.code === 'INR' ? 100000 : 2000;
  
  const [filters, setFilters] = useState({
    destination: '',
    budget: [0, maxBudgetValue],
    duration: [1, 30],
    tripType: '', // Group or Solo
    startDate: '',
    endDate: '',
    travelStyle: '',
    groupSize: [1, 20],
    transportation: '',
    accommodation: '',
    preset: ''
  });

  const fetchTrips = useCallback(async (location = null) => {
    try {
      setLoadingTrips(true);
      setFetchError('');
      let url = API_URL;
      if (location) {
        url += `?lat=${location.lat}&lng=${location.lng}&radius=300`;
      }
      const res = await axios.get(url);
      setTrips(Array.isArray(res.data) ? res.data : []);
      
      if (user) {
        const token = localStorage.getItem('roammate_token');
        let recUrl = `${API_URL}/recommended`;
        if (location) {
          recUrl += `?lat=${location.lat}&lng=${location.lng}`;
        }
        const recRes = await axios.get(recUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecommendedTrips(Array.isArray(recRes.data) ? recRes.data : []);
      }
    } catch (err) {
      console.error(err);
      setFetchError('Unable to load trips right now. Please check your connection.');
    } finally {
      setLoadingTrips(false);
    }
  }, [user]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setUserLocation(loc);
          fetchTrips(loc);
        },
        (error) => {
          console.warn("Geolocation denied or error:", error);
          fetchTrips();
        }
      );
    } else {
      fetchTrips();
    }
  }, [fetchTrips]);

  // Open trip details modal automatically when navigated via GlobalSearch (/?tripId=...)
  useEffect(() => {
    const tripIdParam = searchParams.get('tripId');
    if (tripIdParam && trips.length > 0) {
      const match = trips.find(t => t._id === tripIdParam);
      if (match) {
        setSelectedModalTrip(match);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, trips, setSearchParams]);

  const handleSelectTrip = (trip) => {
    setSelectedModalTrip(trip);
  };

  const handleSuggestionsChange = (results) => {
    setSuggestions(results);
  };

  const handleSelectSuggestion = (suggestion) => {
    setSearchQuery(suggestion.displayName);
    setSearchedLocation(suggestion);
    setSuggestions([]);
    if (!isMapView) setIsMapView(true);
    fetchTrips({ lat: suggestion.lat, lng: suggestion.lng });
  };

  const handleCloseDropdown = () => {
    setSuggestions([]);
  };

  // Real-time matching filter logic
  const displayedTrips = trips.filter(trip => {
    // 1. Destination filter
    if (filters.destination) {
      const dest = filters.destination.toLowerCase();
      const match = trip.locationName?.toLowerCase().includes(dest) || 
                    trip.title?.toLowerCase().includes(dest);
      if (!match) return false;
    }

    // 2. Trip Type / Structure (supports explicit tripType, Group Trip -> Group, or descriptive tags)
    if (filters.tripType) {
      const effectiveType = trip.tripType || ((trip.membersCount || 1) > 1 ? 'Group' : 'Solo');
      const normalized = filters.tripType.toLowerCase();
      if (normalized === 'group trip' || normalized === 'group') {
        if (effectiveType.toLowerCase() !== 'group') return false;
      } else if (normalized === 'solo') {
        if (effectiveType.toLowerCase() !== 'solo') return false;
      } else {
        const tagMatch = trip.tags?.some(tag => tag.toLowerCase().includes(normalized.replace(/s$/, ''))) ||
                         trip.description?.toLowerCase().includes(normalized.replace(/s$/, ''));
        if (effectiveType.toLowerCase() !== normalized && !tagMatch) return false;
      }
    }
    
    // 3. Budget Range
    if (trip.budget && Array.isArray(filters.budget)) {
      const b = parseFloat(trip.budget);
      if (b < filters.budget[0] || b > filters.budget[1]) return false;
    }

    // 4. Duration Range (hash-based consistent representation: 3 to 12 days)
    const tripDuration = (parseInt(trip._id.substring(0, 8), 16) % 10) + 3;
    if (filters.duration && Array.isArray(filters.duration)) {
      if (tripDuration < filters.duration[0] || tripDuration > filters.duration[1]) return false;
    }

    // 5. Group Size Range (hash-based consistent representation: 4 to 12)
    const maxGroupSize = (parseInt(trip._id.substring(8, 16), 16) % 8) + 4;
    if (filters.groupSize && Array.isArray(filters.groupSize)) {
      if (maxGroupSize < filters.groupSize[0] || maxGroupSize > filters.groupSize[1]) return false;
    }

    // 6. Travel Style keyword lookup
    if (filters.travelStyle) {
      const styleName = filters.travelStyle.replace(/[^\w\s]/g, '').trim().toLowerCase();
      const hasStyle = trip.tags?.some(tag => tag.toLowerCase().includes(styleName)) || 
                       trip.description?.toLowerCase().includes(styleName);
      if (!hasStyle) return false;
    }

    // 7. Transportation keyword lookup
    if (filters.transportation) {
      const transName = filters.transportation.replace(/[^\w\s]/g, '').trim().toLowerCase();
      const hasTrans = trip.description?.toLowerCase().includes(transName) || 
                       trip.tags?.some(tag => tag.toLowerCase().includes(transName));
      if (!hasTrans) return false;
    }

    // 8. Accommodation keyword lookup
    if (filters.accommodation) {
      const accomName = filters.accommodation.replace(/[^\w\s]/g, '').trim().toLowerCase();
      const hasAccom = trip.description?.toLowerCase().includes(accomName) || 
                       trip.tags?.some(tag => tag.toLowerCase().includes(accomName));
      if (!hasAccom) return false;
    }
    
    // 9. Timeline check
    if (filters.startDate && new Date(trip.date) < new Date(filters.startDate)) return false;
    if (filters.endDate && new Date(trip.date) > new Date(filters.endDate)) return false;
    
    // 10. Normal Search
    if (searchQuery && !isMapView && !searchedLocation) {
       return trip.locationName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              trip.title?.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const handleLocateMe = () => {
    if (userLocation) {
      setSearchedLocation(null);
      fetchTrips(userLocation);
    } else {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
            setUserLocation(loc);
            fetchTrips(loc);
          }
        );
      }
    }
  };

  return (
    <div className="discover-layout">
      <TopNavBar user={user} onLogout={onLogout} />

      <div className="discover-content">
        <main className={`discover-main ${isMapView ? 'is-map-view' : 'is-list-view'}`}>
          
          {/* Immersive Midnight Atlas header */}
          <header className="discover-hero">
            <span className="discover-hero-eyebrow">Live Network</span>
            <h1>Where to <em>next?</em></h1>
            <p>Crews are forming right now — matched by Travel DNA, verified for trust, synced on one itinerary.</p>
            <span className="discover-hero-count">
              <strong>{displayedTrips.length}</strong>
              {displayedTrips.length === 1 ? 'trip open for mates' : 'trips open for mates'}
            </span>
          </header>

          {/* FLOATING / TOP CONTROLS OVERLAY */}
          <div className="discover-top-controls-container glass-panel">
            <div className="top-controls-content">
              <div className="top-spacer hidden md:block"></div>
              
              {/* Search Bar (Center) */}
              <div className="search-center-wrapper">
                <SearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  suggestions={suggestions}
                  onSelect={handleSelectSuggestion}
                  onSuggestionsChange={handleSuggestionsChange}
                  onClose={handleCloseDropdown}
                  isLoading={false}
                />
              </div>

              {/* Toggles (Right) */}
              <div className="toggle-right-wrapper">
                {/* Mobile Filter Toggle */}
                <button
                  type="button"
                  className="mobile-filter-btn md-hidden"
                  onClick={() => setIsFilterDrawerOpen(true)}
                >
                  <SlidersHorizontal size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Filters</span>
                </button>

                <div className="glass-view-toggle">
                  <button 
                    type="button"
                    className={`toggle-btn ${isMapView ? 'active' : ''}`}
                    onClick={() => setIsMapView(true)}
                  >
                    <MapIcon size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Map</span>
                  </button>
                  <button 
                    type="button"
                    className={`toggle-btn ${!isMapView ? 'active' : ''}`}
                    onClick={() => setIsMapView(false)}
                  >
                    <LayoutGrid size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>List</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="discover-split-layout">
            <div className="discover-inner-shell">
              
              {/* RECOMMENDED FOR YOU - ONLY VISIBLE IN LIST VIEW */}
              {!isMapView && user && recommendedTrips.length > 0 && (
                <div className="recommended-strip-section">
                  <h3 className="recommended-strip-title">
                    <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>Recommended for You</span>
                  </h3>
                  <div className="no-scrollbar recommended-strip-scroll">
                    {recommendedTrips.map(trip => (
                       <div style={{minWidth: '320px', flex: '0 0 auto'}} key={trip._id}>
                         <TripListCard trip={trip} onSelectTrip={handleSelectTrip} />
                       </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="discover-dynamic-area-split" style={{flex: 1, display: 'flex'}}>
                
                {/* Floating / Sticky sidebar filters for Desktop */}
                <SidebarFilters filters={filters} setFilters={setFilters} />

                {/* DYNAMIC CONTENT AREA - MAP/LIST SWITCH */}
                <div className="discover-stage-area">
                  <AnimatePresence mode="wait">
                    {isMapView ? (
                      <Motion.div 
                        key="map"
                        initial={{ opacity: 0, scale: 0.99 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.99 }}
                        transition={{ duration: 0.25 }}
                        className="map-wrapper"
                      >
                        <MapArea 
                          trips={displayedTrips} 
                          onSelectTrip={handleSelectTrip} 
                          searchedLocation={searchedLocation} 
                          userLocation={userLocation}
                          onLocateMe={handleLocateMe}
                        />
                        <div className="map-gradient-overlay pointer-events-none"></div>

                        {/* Search Location recommendations */}
                        <AnimatePresence>
                          {searchedLocation && (
                            <Motion.div 
                              className="trip-details-panel glass-panel"
                              initial={{ x: 50, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: 50, opacity: 0 }}
                            >
                              <div className="panel-header">
                                Nearby Trips
                                <button className="close-panel-btn" onClick={() => setSearchedLocation(null)} aria-label="Close nearby trips">
                                   <X size={18} strokeWidth={1.75} />
                                </button>
                              </div>
                              <div className="nearby-trips-list">
                                {displayedTrips.length === 0 ? (
                                   <p style={{ color: 'var(--lp-text-secondary)' }}>No nearby trips match your criteria.</p>
                                ) : (
                                   displayedTrips.map(trip => (
                                     <TripListCard key={trip._id} trip={trip} onSelectTrip={handleSelectTrip} />
                                   ))
                                )}
                              </div>
                            </Motion.div>
                          )}
                        </AnimatePresence>
                      </Motion.div>
                    ) : (
                      <Motion.div 
                        key="list"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="list-wrapper"
                      >
                        {fetchError ? (
                          <div className="empty-state">
                            <CloudOff size={44} strokeWidth={1.5} color="#FF7A59" />
                            <h2>Could not load trips</h2>
                            <p>{fetchError}</p>
                            <button type="button" className="btn-join-trip primary-gradient" style={{ marginTop: '1rem' }} onClick={() => fetchTrips()}>
                              Retry
                            </button>
                          </div>
                        ) : loadingTrips && trips.length === 0 ? (
                          <div className="empty-state" aria-busy="true">
                            <Compass size={44} strokeWidth={1.5} color="#2DD4BF" />
                            <h2>Loading trips...</h2>
                            <div className="trip-skeleton-grid" aria-hidden="true">
                              {[0, 1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="trip-skeleton">
                                  <div className="trip-skeleton-media" />
                                  <div className="trip-skeleton-lines">
                                    <div className="trip-skeleton-line" />
                                    <div className="trip-skeleton-line short" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : displayedTrips.length === 0 ? (
                          <div className="empty-state">
                             <SearchX size={44} strokeWidth={1.5} color="#9AA7B8" />
                             <h2>No trips found.</h2>
                             <p>Try adjusting your search or filters.</p>
                          </div>
                        ) : (
                          <div className="trip-grid">
                            {displayedTrips.map((trip, index) => (
                              <Motion.div
                                key={trip._id}
                                className="trip-grid-item"
                                initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-40px' }}
                                transition={{ duration: 0.55, delay: Math.min(index % 6, 5) * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
                              >
                                <TripListCard trip={trip} onSelectTrip={handleSelectTrip} />
                              </Motion.div>
                            ))}
                          </div>
                        )}
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* MOBILE COLLAPSIBLE FILTER DRAWER */}
      <AnimatePresence>
        {isFilterDrawerOpen && (
          <div className="mobile-filter-drawer-overlay" onClick={() => setIsFilterDrawerOpen(false)}>
            <Motion.div 
              className="mobile-filter-drawer-content"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="drawer-close-row">
                <button className="close-drawer-btn" onClick={() => setIsFilterDrawerOpen(false)} aria-label="Close filters">
                  <X size={16} strokeWidth={1.75} />
                </button>
              </div>
              <SidebarFilters filters={filters} setFilters={setFilters} />
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedModalTrip && (
          <TripDetailsModal 
            trip={selectedModalTrip} 
            onClose={() => setSelectedModalTrip(null)} 
          />
        )}
      </AnimatePresence>

      <Toaster position="bottom-center" />
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import MapArea from '../components/MapArea';
import TripListCard from '../components/TripListCard';
import TopNavBar from '../components/layout/TopNavBar';
import SearchBar from '../components/SearchBar';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalCurrencyInfoSync } from '../utils/currency';
import SidebarFilters from '../components/filters/SidebarFilters';
import TripDetailsModal from '../components/modals/TripDetailsModal';
import { Toaster } from 'react-hot-toast';
import './Discover.css';

const API_URL = 'http://localhost:5000/api/trips';

export default function Discover({ user, onLogout }) {
  const [trips, setTrips] = useState([]);
  const [recommendedTrips, setRecommendedTrips] = useState([]);
  const [isMapView, setIsMapView] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [selectedModalTrip, setSelectedModalTrip] = useState(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  
  const navigate = useNavigate();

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

  useEffect(() => {
    // 1. Ask for Geolocation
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
  }, []);

  const fetchTrips = async (location = searchedLocation || userLocation) => {
    try {
      let url = API_URL;
      if (location) {
        url += `?lat=${location.lat}&lng=${location.lng}&radius=300`;
      }
      const res = await axios.get(url);
      setTrips(res.data);
      
      if (user) {
        const token = localStorage.getItem('roammate_token');
        let recUrl = `${API_URL}/recommended`;
        if (location) {
          recUrl += `?lat=${location.lat}&lng=${location.lng}`;
        }
        const recRes = await axios.get(recUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecommendedTrips(recRes.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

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

    // 2. Trip Type structure
    if (filters.tripType && trip.tripType !== filters.tripType) return false;
    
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
        <main className="discover-main">
          
          {/* STATIC TOP SECTION */}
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
                  isLoading={isLoadingSuggestions}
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
                  <span className="material-symbols-outlined">filter_list</span>
                  Filters
                </button>

                <div className="glass-view-toggle">
                  <button 
                    type="button"
                    className={`toggle-btn ${isMapView ? 'active' : ''}`}
                    onClick={() => setIsMapView(true)}
                  >
                    <span className="material-symbols-outlined">map</span> Map
                  </button>
                  <button 
                    type="button"
                    className={`toggle-btn ${!isMapView ? 'active' : ''}`}
                    onClick={() => setIsMapView(false)}
                  >
                    <span className="material-symbols-outlined">grid_view</span> List
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="discover-split-layout">
            <div style={{display: 'flex', flexDirection: 'column', flex: 1, width: '100%', height: '100%'}}>
              
              {/* RECOMMENDED FOR YOU - ONLY VISIBLE IN LIST VIEW */}
              {!isMapView && user && recommendedTrips.length > 0 && (
                <div style={{ marginBottom: '1.5rem', padding: '1.5rem 1.5rem 0' }}>
                  <h3 style={{fontSize: '1.3rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--lp-text-primary)'}}>✨ Recommended for You</h3>
                  <div className="no-scrollbar" style={{display: 'flex', overflowX: 'auto', gap: '1rem', paddingBottom: '0.5rem'}}>
                    {recommendedTrips.map(trip => (
                       <div style={{minWidth: '320px', flex: '0 0 auto'}} key={trip._id}>
                         <TripListCard trip={trip} onSelectTrip={handleSelectTrip} />
                       </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="discover-dynamic-area-split" style={{flex: 1, display: 'flex'}}>
                
                {/* Sticky Inline sidebar filters for Desktop */}
                <SidebarFilters filters={filters} setFilters={setFilters} />

                {/* DYNAMIC CONTENT AREA - MAP/LIST SWITCH */}
                <div style={{flex: 1, position: 'relative', display: 'flex', width: '100%', height: '100%', overflow: 'hidden'}}>
                  <AnimatePresence mode="wait">
                    {isMapView ? (
                      <motion.div 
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
                        />
                        <div className="map-gradient-overlay pointer-events-none"></div>
                        
                        <button className="locate-me-btn glass-panel" onClick={handleLocateMe} title="Center Map on Me">
                          <span className="material-symbols-outlined">my_location</span>
                        </button>

                        {/* Search Location recommendations */}
                        <AnimatePresence>
                          {searchedLocation && (
                            <motion.div 
                              className="trip-details-panel glass-panel"
                              initial={{ x: 50, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: 50, opacity: 0 }}
                            >
                              <div className="panel-header">
                                Nearby Trips
                                <button className="close-panel-btn" onClick={() => setSearchedLocation(null)}>
                                   <span className="material-symbols-outlined">close</span>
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
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    ) : (
                      <motion.div 
                        key="list"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="list-wrapper"
                      >
                        {displayedTrips.length === 0 ? (
                          <div className="empty-state">
                             <span className="material-symbols-outlined" style={{ fontSize: '48px', color: 'var(--lp-text-secondary)' }}>search_off</span>
                             <h2>No trips found.</h2>
                             <p>Try adjusting your search or filters.</p>
                          </div>
                        ) : (
                          <div className="trip-grid">
                            {displayedTrips.map(trip => (
                              <TripListCard key={trip._id} trip={trip} onSelectTrip={handleSelectTrip} />
                            ))}
                          </div>
                        )}
                      </motion.div>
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
            <motion.div 
              className="mobile-filter-drawer-content"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="drawer-close-row">
                <button className="close-drawer-btn" onClick={() => setIsFilterDrawerOpen(false)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <SidebarFilters filters={filters} setFilters={setFilters} />
            </motion.div>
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

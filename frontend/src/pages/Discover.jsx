import { useState, useEffect } from 'react';
import axios from 'axios';
import MapArea from '../components/MapArea';
import TripListCard from '../components/TripListCard';
import TopNavBar from '../components/layout/TopNavBar';
import SearchBar from '../components/SearchBar';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalCurrencyInfoSync, formatBudget } from '../utils/currency';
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
  const navigate = useNavigate();

  // Filters State
  const currencyInfo = getLocalCurrencyInfoSync();
  const maxBudgetValue = currencyInfo.code === 'INR' ? 100000 : 2000;
  const [filters, setFilters] = useState({
    budget: [0, maxBudgetValue],
    tripType: '', // Group or Solo
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    // 1. Ask for Geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setUserLocation(loc);
          // Wait for location to fetch
          fetchTrips(loc);
        },
        (error) => {
          console.warn("Geolocation denied or error:", error);
          fetchTrips(); // Fetch all without location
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

  const applyFilters = () => {
    // In a real app, this would hit the backend with query params
    fetchTrips();
    alert("Filters applied!");
  };

  // Filter trips for list view based on type/budget locally if needed, for UX we just show all if no complex filter logic
  const displayedTrips = trips.filter(trip => {
    if (filters.tripType && trip.tripType !== filters.tripType) return false;
    
    // Ensure we are filtering trips based on budget range [min, max]
    if (trip.budget && Array.isArray(filters.budget)) {
      const b = parseFloat(trip.budget);
      if (b < filters.budget[0] || b > filters.budget[1]) return false;
    }
    
    // Timeline filtering
    if (filters.startDate && new Date(trip.date) < new Date(filters.startDate)) return false;
    if (filters.endDate && new Date(trip.date) > new Date(filters.endDate)) return false;
    
    // Simple text search fallback if search bar is used without pressing enter
    if (searchQuery && !isMapView && !searchedLocation) {
       return trip.locationName?.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const handleLocateMe = () => {
    if (userLocation) {
      setSearchedLocation(null);
      fetchTrips(userLocation);
    } else {
      alert("Locating... If you haven't granted permission, please allow location access.");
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
        {/* MAIN AREA */}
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

              {/* View Toggles (Right) */}
              <div className="toggle-right-wrapper">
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
              {/* RECOMMENDED FOR YOU */}
              {user && recommendedTrips.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <h3 style={{fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--lp-text)'}}>✨ Recommended for You</h3>
                  <div className="no-scrollbar" style={{display: 'flex', overflowX: 'auto', gap: '1rem', paddingBottom: '0.5rem'}}>
                    {recommendedTrips.map(trip => (
                       <div style={{minWidth: '280px', flex: '0 0 auto'}} key={trip._id}>
                         <TripListCard trip={trip} onSelectTrip={handleSelectTrip} />
                       </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="discover-dynamic-area-split" style={{flex: 1, display: 'flex'}}>
                <SidebarFilters filters={filters} setFilters={setFilters} />

                {/* DYNAMIC CONTENT AREA - SPLIT MAP/LIST */}
                <div style={{flex: 1, position: 'relative', display: 'flex', width: '100%', height: '100%'}}>
                <AnimatePresence mode="wait">
              {isMapView ? (
                <motion.div 
                  key="map"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3 }}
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

                  {/* Right Panel for Nearby Trips when Searched Location exists */}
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
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3 }}
                  className="list-wrapper"
                >
                  {displayedTrips.length === 0 ? (
                    <div className="empty-state">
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

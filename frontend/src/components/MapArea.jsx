import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, Polyline } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatBudget } from '../utils/currency';
import { useTheme } from '../context/ThemeContext';

// Fix for default marker icon in leaflet under webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom price bubble marker representing Airbnb-like tag pins
const createCustomMarker = (trip) => {
  const budget = trip.budget ? `$${trip.budget}` : 'TBD';
  const html = `
    <div class="custom-map-price-tag" style="
      background: var(--lp-bg-card, #ffffff);
      color: var(--lp-text-primary, #0f172a);
      font-weight: 800;
      font-size: 12px;
      padding: 5px 10px;
      border-radius: 20px;
      border: 2px solid var(--lp-accent, #3b82f6);
      box-shadow: 0 4px 12px rgba(0,0,0,0.12);
      white-space: nowrap;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
    ">
      <span>📍</span>
      <span>${budget}</span>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-leaflet-pin-container',
    iconSize: [64, 28],
    iconAnchor: [32, 14],
    popupAnchor: [0, -14]
  });
};

// "You Are Here" Marker with Blue Pulsing Dot
const createUserMarker = () => {
  const html = `
    <div style="
      background-color: #3b82f6;
      width: 18px; height: 18px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 10px rgba(59, 130, 246, 0.8);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    ">
    </div>
    <div style="
      background-color: rgba(59, 130, 246, 0.25);
      width: 36px; height: 36px;
      border-radius: 50%;
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      animation: pulse 2.2s infinite;
    "></div>
  `;
  return L.divIcon({ html, className: 'user-location-pin', iconSize: [36, 36] });
};

// Simple dot marker for searched location
const createSearchedMarker = () => {
  const html = `
    <div style="
      background-color: #ef4444;
      width: 14px; height: 14px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.8);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    ">
    </div>
  `;
  return L.divIcon({ html, className: 'search-location-pin', iconSize: [20, 20] });
};

function MapController({ center, zoom = 4, autoFitBounds, trips, userLocation }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.lat !== undefined && center.lng !== undefined) {
      map.flyTo([center.lat, center.lng], zoom, { animate: true, duration: 1.5 });
    } else if (autoFitBounds && trips.length > 0) {
      const bounds = L.latLngBounds(trips.map(t => [t.coordinates.lat, t.coordinates.lng]));
      if (userLocation) bounds.extend([userLocation.lat, userLocation.lng]);
      map.fitBounds(bounds, { padding: [50, 50], animate: true, duration: 1.5 });
    } else if (userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], 9, { animate: true });
    }
  }, [center, zoom, map, autoFitBounds, trips, userLocation]);
  return null;
}

function MapArea({ trips, onSelectTrip, searchedLocation, userLocation }) {
  const defaultPosition = [30.0, 10.0];
  const { resolvedTheme } = useTheme();

  const tileUrl = resolvedTheme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

  return (
    <div className="map-container" style={{ height: '100%', minHeight: '500px', width: '100%', position: 'relative', zIndex: 1, borderRadius: 'inherit' }}>
      <MapContainer center={defaultPosition} zoom={3} style={{ height: '100%', width: '100%', zIndex: 1 }} zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url={tileUrl}
        />
        
        <MapController 
          center={searchedLocation} 
          zoom={10} 
          trips={trips} 
          userLocation={userLocation}
          autoFitBounds={!searchedLocation} 
        />

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserMarker()}>
            <Popup className="premium-popup"><b>You are here</b></Popup>
          </Marker>
        )}

        {searchedLocation && (
          <>
            <Marker position={[searchedLocation.lat, searchedLocation.lng]} icon={createSearchedMarker()}>
               <Popup className="premium-popup"><b>Searched Location</b></Popup>
            </Marker>
            <Circle 
               center={[searchedLocation.lat, searchedLocation.lng]} 
               pathOptions={{ fillColor: '#38bdf8', color: '#38bdf8', weight: 1, fillOpacity: 0.1 }}
               radius={300 * 1000} // 300km radius matching backend default search
            />
          </>
        )}

        {/* Route overlay connections from user to trips */}
        {userLocation && trips.map(trip => (
          <Polyline 
            key={`route-${trip._id}`}
            positions={[
              [userLocation.lat, userLocation.lng],
              [trip.coordinates.lat, trip.coordinates.lng]
            ]}
            pathOptions={{ 
              color: '#3b82f6', 
              weight: 1.5, 
              dashArray: '6, 8', 
              opacity: 0.35 
            }}
          />
        ))}

        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={50}
        >
          {trips.map(trip => {
            const budget = trip.budget ? formatBudget(trip.budget) : 'TBD';
            const tripDate = new Date(trip.date).toLocaleDateString(undefined, {
              month: 'short', day: 'numeric', year: 'numeric'
            });
            const durationDays = (parseInt(trip._id.substring(0, 8), 16) % 10) + 3;

            return (
              <Marker 
                key={trip._id} 
                position={[trip.coordinates.lat, trip.coordinates.lng]}
                icon={createCustomMarker(trip)}
              >
                <Popup className="premium-popup">
                  <div style={{ textAlign: 'left', width: '220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <img 
                      src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=400&fit=crop'} 
                      alt="Trip" 
                      style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '8px', marginBottom: '4px' }} 
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--lp-accent, #3b82f6)', textTransform: 'uppercase' }}>
                        {trip.tripType === 'Group' ? '👥 Group' : '👤 Solo'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--lp-text-secondary)' }}>⏱️ {durationDays} Days</span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: 'var(--lp-text-primary)' }}>
                      {trip.locationName}
                    </h3>
                    <p style={{ margin: 0, color: 'var(--lp-text-secondary)', fontSize: '0.8rem' }}>
                      {tripDate} • <b style={{ color: 'var(--lp-text-primary)' }}>{budget}</b>
                    </p>
                    <button 
                      onClick={() => onSelectTrip(trip)}
                      className="primary-gradient"
                      style={{
                        color: 'white', border: 'none', padding: '8px 16px',
                        borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer',
                        width: '100%', marginTop: '4px', fontSize: '0.85rem',
                        boxShadow: '0 4px 10px rgba(59, 130, 246, 0.2)'
                      }}
                    >
                      Explore Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}

export default MapArea;

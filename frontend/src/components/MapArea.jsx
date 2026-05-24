import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl, Circle } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatBudget } from '../utils/currency';

// Fix for default marker icon in leaflet under webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom DOM Marker
const createCustomMarker = (trip) => {
  const isGroup = trip.tripType === 'Group';
  const html = `
    <div style="
      background: var(--lp-gradient-primary, linear-gradient(135deg, #3b82f6 0%, #6366f1 100%));
      width: 36px; height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid white;
      box-shadow: 0 5px 15px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
    ">
       <span style="transform: rotate(45deg); color: white; font-size: 16px;">
         ${isGroup ? '👥' : '👤'}
       </span>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-leaflet-pin',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });
};

// "You Are Here" Marker with Blue Dot
const createUserMarker = () => {
  const html = `
    <div style="
      background-color: #3b82f6;
      width: 20px; height: 20px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 10px rgba(59, 130, 246, 0.8);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    ">
    </div>
    <div style="
      background-color: rgba(59, 130, 246, 0.2);
       width: 40px; height: 40px;
      border-radius: 50%;
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      animation: pulse 2s infinite;
    "></div>
  `;
  return L.divIcon({ html, className: 'user-location-pin', iconSize: [40, 40] });
};

// Simple dot marker for searched location
const createSearchedMarker = () => {
  const html = `
    <div style="
      background-color: var(--lp-accent, #ef4444);
      width: 16px; height: 16px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.8);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    ">
    </div>
  `;
  return L.divIcon({ html, className: 'search-location-pin', iconSize: [24, 24] });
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
      map.flyTo([userLocation.lat, userLocation.lng], 10, { animate: true });
    }
  }, [center, zoom, map, autoFitBounds, trips, userLocation]);
  return null;
}

function MapArea({ trips, onSelectTrip, searchedLocation, userLocation }) {
  // Center roughly on Europe/World initially
  const defaultPosition = [48.8566, 2.3522];

  return (
    <div className="map-container" style={{ height: '100%', width: '100%', minHeight: '500px', position: 'relative', zIndex: 1, borderRadius: 'inherit' }}>
      <MapContainer center={defaultPosition} zoom={4} style={{ height: '100%', width: '100%', zIndex: 1 }} zoomControl={false}>
        <LayersControl position="topright">
          <LayersControl.BaseLayer name="Street / Labels View" checked>
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite View">
            <TileLayer
              attribution='&copy; Esri'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>
        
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
               pathOptions={{ fillColor: '#ef4444', color: '#ef4444', weight: 1, fillOpacity: 0.1 }}
               radius={300 * 1000} // 300km radius matching backend default search
            />
          </>
        )}

        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={50}
        >
          {trips.map(trip => {
            const budget = trip.budget ? formatBudget(trip.budget) : 'TBD';
            const tripDate = new Date(trip.date).toLocaleDateString();
            return (
              <Marker 
                key={trip._id} 
                position={[trip.coordinates.lat, trip.coordinates.lng]}
                icon={createCustomMarker(trip)}
              >
                <Popup className="premium-popup">
                  <div style={{ textAlign: 'center' }}>
                    <img src={trip.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=400&fit=crop'} alt="Trip" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} />
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>{trip.locationName}</h3>
                    <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: '0.9rem' }}>
                      {tripDate} • <b>{budget}</b>
                    </p>
                    <button 
                      onClick={() => onSelectTrip(trip)}
                      style={{
                        background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                        color: 'white', border: 'none', padding: '8px 16px',
                        borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer',
                        width: '100%', marginTop: '5px'
                      }}
                    >
                      View Details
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

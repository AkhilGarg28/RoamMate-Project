import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, Polyline } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Plus,
  Minus,
  Crosshair,
  Layers,
  Star,
  Clock,
  Users,
  User,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { formatBudget } from '../utils/currency';
import { useTheme } from '../context/ThemeContext';

// Fix for default marker icon in leaflet under webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const FALLBACK_TRIP_IMAGE =
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=600&fit=crop';

const TILE_LAYERS = {
  dark: {
    label: 'Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  },
  light: {
    label: 'Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getShortCityLabel(locationName) {
  const raw = String(locationName || 'Trip').split(',')[0].trim();
  return raw.length > 14 ? `${raw.slice(0, 13)}…` : raw;
}

// Floating dark-glass pill marker with circular destination thumbnail + city + price
const createCustomMarker = (trip, isSelected = false) => {
  const budget = trip.budget ? formatBudget(trip.budget, 'INR') : 'TBD';
  const city = escapeHtml(getShortCityLabel(trip.locationName || trip.title));
  const thumb = escapeHtml(trip.imageUrl || FALLBACK_TRIP_IMAGE);

  const html = `
    <div class="roammate-map-pill ${isSelected ? 'is-selected' : ''}">
      <img src="${thumb}" alt="${city}" class="roammate-pin-thumb" />
      <span class="roammate-pin-text">${city} <span class="roammate-pin-dot">•</span> ${escapeHtml(budget)}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-pin-container',
    iconSize: [148, 34],
    iconAnchor: [74, 17],
    popupAnchor: [0, -18],
  });
};

const createUserMarker = () => {
  const html = `
    <div style="
      background-color: #0A84FF;
      width: 16px; height: 16px;
      border-radius: 50%;
      border: 2.5px solid white;
      box-shadow: 0 0 12px rgba(10, 132, 255, 0.9);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    "></div>
    <div style="
      background-color: rgba(10, 132, 255, 0.28);
      width: 34px; height: 34px;
      border-radius: 50%;
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      animation: pulse 2.2s infinite;
    "></div>
  `;
  return L.divIcon({ html, className: 'user-location-pin', iconSize: [34, 34] });
};

const createSearchedMarker = () => {
  const html = `
    <div style="
      background-color: #ef4444;
      width: 14px; height: 14px;
      border-radius: 50%;
      border: 2.5px solid white;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.85);
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
    "></div>
  `;
  return L.divIcon({ html, className: 'search-location-pin', iconSize: [20, 20] });
};

function MapController({ center, zoom = 4, autoFitBounds, trips, userLocation }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.lat !== undefined && center.lng !== undefined) {
      map.flyTo([center.lat, center.lng], zoom, { animate: true, duration: 1.4 });
    } else if (autoFitBounds && trips.length > 0) {
      const bounds = L.latLngBounds(trips.map((t) => [t.coordinates.lat, t.coordinates.lng]));
      if (userLocation) bounds.extend([userLocation.lat, userLocation.lng]);
      map.fitBounds(bounds, { padding: [70, 70], animate: true, duration: 1.4 });
    } else if (userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], 9, { animate: true });
    }
  }, [center, zoom, map, autoFitBounds, trips, userLocation]);
  return null;
}

function MapFloatingControls({
  userLocation,
  onLocateMe,
  mapStyle,
  onCycleStyle,
  is3D,
  onToggle3D,
}) {
  const map = useMap();

  const handleRecenter = () => {
    if (onLocateMe) {
      onLocateMe();
    }
    if (userLocation?.lat !== undefined && userLocation?.lng !== undefined) {
      map.flyTo([userLocation.lat, userLocation.lng], 10, { animate: true, duration: 1 });
    }
  };

  const handleToggle3D = () => {
    const next = !is3D;
    onToggle3D(next);
    if (next && map.getZoom() < 7) {
      map.setZoom(Math.min(11, map.getZoom() + 2), { animate: true });
    }
  };

  return (
    <div className="map-floating-controls" role="group" aria-label="Map Controls">
      <div className="map-control-group">
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => map.zoomIn()}
          title="Zoom In"
          aria-label="Zoom In"
        >
          <Plus size={16} strokeWidth={1.75} />
        </button>
        <div className="map-ctrl-divider" />
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => map.zoomOut()}
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <Minus size={16} strokeWidth={1.75} />
        </button>
        <div className="map-ctrl-divider" />
        <button
          type="button"
          className={`map-ctrl-btn map-ctrl-3d ${is3D ? 'is-active' : ''}`}
          onClick={handleToggle3D}
          aria-pressed={is3D}
          title="Toggle Perspective Elevation"
        >
          3D
        </button>
      </div>

      <div className="map-control-group">
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={handleRecenter}
          title="Center Map on Me"
          aria-label="Center Map on Me"
        >
          <Crosshair size={16} strokeWidth={1.75} />
        </button>
        <div className="map-ctrl-divider" />
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={onCycleStyle}
          title={`Map Layer: ${TILE_LAYERS[mapStyle].label}`}
          aria-label={`Switch Map Layer (${TILE_LAYERS[mapStyle].label})`}
        >
          <Layers size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

function getPseudoRating(tripId) {
  const hash = parseInt(String(tripId || 'a').slice(-4), 16) || 42;
  return (4.6 + (hash % 4) * 0.1).toFixed(1);
}

function getPreviewTravelers(trip) {
  const creatorName = trip.creator?.name || trip.creator?.username || 'Alex';
  const baseAvatars = [
    trip.creator?.profilePhoto ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(creatorName)}&background=0A84FF&color=fff`,
    'https://ui-avatars.com/api/?name=Maya+K&background=334155&color=fff',
    'https://ui-avatars.com/api/?name=Rohan+S&background=1e293b&color=fff',
  ];
  const count = Math.min(3, Math.max(1, trip.membersCount || 2));
  return baseAvatars.slice(0, count);
}

function MapArea({ trips, onSelectTrip, searchedLocation, userLocation, onLocateMe }) {
  const defaultPosition = [30.0, 10.0];
  const { resolvedTheme } = useTheme();
  const [styleOverride, setStyleOverride] = useState(null);
  const [is3D, setIs3D] = useState(false);
  const [activePinTrip, setActivePinTrip] = useState(null);

  const activeLayerKey = styleOverride || (resolvedTheme === 'dark' ? 'dark' : 'light');
  const currentLayer = TILE_LAYERS[activeLayerKey];

  const handleCycleStyle = () => {
    const order = ['dark', 'light', 'satellite'];
    const nextIdx = (order.indexOf(activeLayerKey) + 1) % order.length;
    setStyleOverride(order[nextIdx]);
  };

  return (
    <div
      className={`map-container ${is3D ? 'is-3d-perspective' : ''}`}
      style={{
        height: '100%',
        minHeight: '500px',
        width: '100%',
        position: 'relative',
        zIndex: 1,
        borderRadius: 'inherit',
      }}
    >
      <MapContainer
        center={defaultPosition}
        zoom={3}
        className={`roammate-leaflet-canvas ${activeLayerKey === 'dark' ? 'dark-matter-canvas' : ''}`}
        style={{ height: '100%', width: '100%', zIndex: 1 }}
        zoomControl={false}
      >
        <TileLayer attribution={currentLayer.attribution} url={currentLayer.url} />

        <MapController
          center={searchedLocation}
          zoom={10}
          trips={trips}
          userLocation={userLocation}
          autoFitBounds={!searchedLocation}
        />

        <MapFloatingControls
          userLocation={userLocation}
          onLocateMe={onLocateMe}
          mapStyle={activeLayerKey}
          onCycleStyle={handleCycleStyle}
          is3D={is3D}
          onToggle3D={setIs3D}
        />

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserMarker()}>
            <Popup className="premium-popup">
              <b>You are here</b>
            </Popup>
          </Marker>
        )}

        {searchedLocation && (
          <>
            <Marker
              position={[searchedLocation.lat, searchedLocation.lng]}
              icon={createSearchedMarker()}
            >
              <Popup className="premium-popup">
                <b>Searched Location</b>
              </Popup>
            </Marker>
            <Circle
              center={[searchedLocation.lat, searchedLocation.lng]}
              pathOptions={{
                fillColor: '#0A84FF',
                color: '#0A84FF',
                weight: 1,
                fillOpacity: 0.1,
              }}
              radius={300 * 1000}
            />
          </>
        )}

        {userLocation &&
          trips.map((trip) => (
            <Polyline
              key={`route-${trip._id}`}
              positions={[
                [userLocation.lat, userLocation.lng],
                [trip.coordinates.lat, trip.coordinates.lng],
              ]}
              pathOptions={{
                color: '#0A84FF',
                weight: 1.5,
                dashArray: '6, 8',
                opacity: 0.35,
              }}
            />
          ))}

        <MarkerClusterGroup chunkedLoading maxClusterRadius={50}>
          {trips.map((trip) => (
            <Marker
              key={trip._id}
              position={[trip.coordinates.lat, trip.coordinates.lng]}
              icon={createCustomMarker(trip, activePinTrip?._id === trip._id)}
              eventHandlers={{
                click: () => setActivePinTrip(trip),
              }}
            />
          ))}
        </MarkerClusterGroup>
      </MapContainer>

      {/* Floating Apple Maps-style Trip Preview Card */}
      {activePinTrip && (
        <div className="map-floating-trip-card" role="dialog" aria-label="Selected Trip Preview">
          <div className="map-card-media">
            <img
              src={activePinTrip.imageUrl || FALLBACK_TRIP_IMAGE}
              alt={activePinTrip.locationName || activePinTrip.title || 'Trip destination'}
            />
            <div className="map-card-media-gradient" />
            <div className="map-card-media-top">
              <span className="map-card-type-pill">
                {activePinTrip.tripType === 'Group' ? (
                  <Users size={12} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <User size={12} strokeWidth={2} aria-hidden="true" />
                )}
                <span>{activePinTrip.tripType || 'Group'}</span>
              </span>
              <button
                type="button"
                className="map-card-close"
                onClick={() => setActivePinTrip(null)}
                aria-label="Close trip preview"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>
            <span className="map-card-duration-pill tabular-nums">
              <Clock size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>{(parseInt(activePinTrip._id.substring(0, 8), 16) % 10) + 3} Days</span>
            </span>
          </div>

          <div className="map-card-body">
            <div className="map-card-title-row">
              <div>
                <h4>{activePinTrip.title || activePinTrip.locationName}</h4>
                <p className="map-card-subtitle">{activePinTrip.locationName}</p>
              </div>
              <span className="map-card-rating tabular-nums">
                <Star size={12} fill="#facc15" color="#facc15" aria-hidden="true" />
                <span>{getPseudoRating(activePinTrip._id)}</span>
              </span>
            </div>

            <div className="map-card-meta-row">
              <div className="map-card-avatars" aria-label="Travelers joined">
                {getPreviewTravelers(activePinTrip).map((src, idx) => (
                  <img key={idx} src={src} alt="Traveler" className="map-card-avatar" />
                ))}
                <span className="map-card-joined-count tabular-nums">
                  {activePinTrip.membersCount || 2} joined
                </span>
              </div>
              <div className="map-card-price tabular-nums">
                <strong>
                  {activePinTrip.budget ? formatBudget(activePinTrip.budget, 'INR') : 'TBD'}
                </strong>
                <span>/ person</span>
              </div>
            </div>

            <button
              type="button"
              className="map-card-cta"
              onClick={() => onSelectTrip(activePinTrip)}
            >
              <span>View Itinerary</span>
              <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MapArea;

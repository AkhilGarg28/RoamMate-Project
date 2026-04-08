import { useState, useEffect } from 'react';
import { X, MapPin } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function LocationPicker({ position, setPosition }) {
  const map = useMap();
  
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);

  return position === null ? null : (
    <Marker position={position} />
  );
}

function TripForm({ onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    locationName: '',
    date: '',
    tripType: 'Group',
    description: ''
  });
  const [position, setPosition] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!position) {
      alert("Please select a location on the map by dropping a pin.");
      return;
    }
    const payload = {
      ...formData,
      coordinates: {
        lat: position.lat,
        lng: position.lng
      }
    };
    onSubmit(payload);
  };

  const handleCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => alert('Unable to retrieve your location')
      );
    } else {
      alert('Geolocation is not supported by your browser');
    }
  };

  return (
    <div className="glass-panel" style={{ width: '500px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
      <button 
        type="button"
        onClick={onClose}
        style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', color: 'white', cursor: 'pointer', zIndex: 1000 }}
      >
        <X size={24} />
      </button>
      
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--secondary)' }}>Plan a New Trip</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Destination Name</label>
          <input 
            type="text" 
            className="form-control" 
            placeholder="e.g., Paris, France"
            required
            value={formData.locationName}
            onChange={e => setFormData({...formData, locationName: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Select Location</label>
          <div style={{ marginBottom: '0.8rem' }}>
            <button type="button" className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleCurrentLocation}>
              <MapPin size={16} /> Use My Current Location
            </button>
          </div>
          <div style={{ height: '200px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
            <MapContainer center={[48.8566, 2.3522]} zoom={3} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; Esri'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
              <LocationPicker position={position} setPosition={setPosition} />
            </MapContainer>
          </div>
          {!position && <small style={{ color: 'var(--danger)', marginTop: '4px', display: 'block' }}>* Drop a pin by clicking on the map</small>}
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <input 
            type="date" 
            className="form-control" 
            required
            value={formData.date}
            onChange={e => setFormData({...formData, date: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Trip Type</label>
          <select 
            className="form-control" 
            value={formData.tripType}
            onChange={e => setFormData({...formData, tripType: e.target.value})}
          >
            <option value="Group">Group</option>
            <option value="Solo">Solo (Host + 1 Companion)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Description (Optional)</label>
          <textarea 
            className="form-control" 
            rows="3"
            placeholder="What's the plan?"
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
          ></textarea>
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Post Trip</button>
      </form>
    </div>
  );
}

export default TripForm;

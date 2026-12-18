import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './SOSButton.css';

export default function SOSButton({ tripId }) {
  const [isActive, setIsActive] = useState(false);
  const [emergencyId, setEmergencyId] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const locationIntervalRef = useRef(null);

  const getUserId = () => {
    const token = localStorage.getItem('roammate_token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.id || payload._id || payload.userId;
    }
    return null;
  };

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
      } else {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              lat: position.coords.latitude,
              lng: position.coords.longitude
            });
          },
          (error) => reject(error)
        );
      }
    });
  };

  const startLocationTracking = useCallback((eId) => {
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
    }
    locationIntervalRef.current = setInterval(async () => {
      try {
        const location = await getCurrentLocation();
        const token = localStorage.getItem('roammate_token');

        await axios.put(
          `${API_BASE_URL}/emergency/${eId}/location`,
          {
            lat: location.lat,
            lng: location.lng
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
      } catch (error) {
        console.error('Update location error:', error);
      }
    }, 30000);
  }, []);

  useEffect(() => {
    let active = true;
    const newSocket = io(getServerBaseUrl());
    const intervalRef = locationIntervalRef;

    const loadActive = async () => {
      try {
        const token = localStorage.getItem('roammate_token');
        if (!token) return;
        const response = await axios.get(`${API_BASE_URL}/emergency/active`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (active && response.data.success && response.data.data.length > 0) {
          const userEmergency = response.data.data.find(e => e.userId?._id === getUserId());
          if (userEmergency) {
            setIsActive(true);
            setEmergencyId(userEmergency._id);
            startLocationTracking(userEmergency._id);
          }
        }
      } catch (error) {
        console.error('Check active emergency error:', error);
      }
    };

    loadActive();

    return () => {
      active = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      newSocket.disconnect();
    };
  }, [startLocationTracking]);

  const handleTriggerSOS = async () => {
    try {
      const location = await getCurrentLocation();
      const token = localStorage.getItem('roammate_token');

      const response = await axios.post(
        `${API_BASE_URL}/emergency/trigger`,
        {
          tripId: tripId || null,
          lat: location.lat,
          lng: location.lng,
          message: message || 'Emergency! I need help!'
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setIsActive(true);
        setEmergencyId(response.data.data._id);
        setShowConfirm(false);
        setMessage('');
        startLocationTracking(response.data.data._id);
        toast.success('SOS alert sent to your emergency contacts!');
      }
    } catch (error) {
      console.error('Trigger SOS error:', error);
      toast.error(error.response?.data?.error || 'Failed to trigger SOS. Please try again.');
    }
  };

  const handleResolve = async (status) => {
    if (!confirm(`Mark this emergency as ${status}?`)) return;

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/emergency/${emergencyId}/resolve`,
        { status },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setIsActive(false);
        setEmergencyId(null);
        if (locationIntervalRef.current) {
          clearInterval(locationIntervalRef.current);
          locationIntervalRef.current = null;
        }
        toast.success('Emergency resolved');
      }
    } catch (error) {
      console.error('Resolve emergency error:', error);
      toast.error(error.response?.data?.error || 'Failed to resolve emergency');
    }
  };

  if (isActive) {
    return (
      <div className="sos-active">
        <div className="sos-active-indicator">
          <span className="material-symbols-outlined pulse">emergency</span>
          <div>
            <strong>SOS Active</strong>
            <p>Your location is being shared with emergency contacts</p>
          </div>
        </div>
        <div className="sos-actions">
          <button
            onClick={() => handleResolve('resolved')}
            className="btn-resolve"
          >
            Mark as Resolved
          </button>
          <button
            onClick={() => handleResolve('false_alarm')}
            className="btn-false-alarm"
          >
            False Alarm
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        className="sos-button"
        title="Emergency SOS"
      >
        <span className="material-symbols-outlined">emergency</span>
        <span>SOS</span>
      </button>

      {showConfirm && (
        <div className="modal-backdrop" onClick={() => setShowConfirm(false)}>
          <div className="sos-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sos-modal-header">
              <span className="material-symbols-outlined">emergency</span>
              <h2>Trigger Emergency SOS</h2>
            </div>

            <p className="sos-warning">
              This will immediately alert your emergency contacts and share your location.
              Only use in real emergencies.
            </p>

            <div className="form-group">
              <label>Message (optional)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your emergency..."
                maxLength={500}
                rows={4}
              />
            </div>

            <div className="sos-modal-actions">
              <button
                onClick={() => setShowConfirm(false)}
                className="btn-cancel"
              >
                Cancel
              </button>
              <button
                onClick={handleTriggerSOS}
                className="btn-trigger-sos"
              >
                <span className="material-symbols-outlined">emergency</span>
                Trigger SOS
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

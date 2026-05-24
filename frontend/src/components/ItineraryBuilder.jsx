import { useState, useEffect } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './ItineraryBuilder.css';

const SOCKET_URL = getServerBaseUrl();

export default function ItineraryBuilder({ tripId, isHost, isMember }) {
  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [socket, setSocket] = useState(null);

  const [formData, setFormData] = useState({
    day: 1,
    time: '',
    activity: '',
    location: '',
    cost: 0,
    notes: ''
  });

  useEffect(() => {
    fetchItinerary();

    // Setup socket
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.emit('join_trip', tripId);

    newSocket.on('itinerary_updated', (data) => {
      if (data.tripId === tripId) {
        fetchItinerary();
      }
    });

    return () => {
      newSocket.emit('leave_trip', tripId);
      newSocket.disconnect();
    };
  }, [tripId]);

  const fetchItinerary = async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `${API_BASE_URL}/itinerary/${tripId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setItinerary(response.data.data);
      }
    } catch (error) {
      console.error('Fetch itinerary error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateItinerary = async (totalDays) => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/itinerary`,
        { tripId, totalDays },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setItinerary(response.data.data);
      }
    } catch (error) {
      console.error('Create itinerary error:', error);
      alert(error.response?.data?.error || 'Failed to create itinerary');
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.post(
        `${API_BASE_URL}/itinerary/${tripId}/items`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setItinerary(response.data.data);
        setShowAddForm(false);
        resetForm();
      }
    } catch (error) {
      console.error('Add item error:', error);
      alert(error.response?.data?.error || 'Failed to add item');
    }
  };

  const handleUpdateItem = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.put(
        `${API_BASE_URL}/itinerary/${tripId}/items/${editingItem._id}`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setItinerary(response.data.data);
        setEditingItem(null);
        resetForm();
      }
    } catch (error) {
      console.error('Update item error:', error);
      alert(error.response?.data?.error || 'Failed to update item');
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!confirm('Delete this item?')) return;

    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.delete(
        `${API_BASE_URL}/itinerary/${tripId}/items/${itemId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setItinerary(response.data.data);
      }
    } catch (error) {
      console.error('Delete item error:', error);
      alert(error.response?.data?.error || 'Failed to delete item');
    }
  };

  const startEdit = (item) => {
    setEditingItem(item);
    setFormData({
      day: item.day,
      time: item.time,
      activity: item.activity,
      location: item.location || '',
      cost: item.cost || 0,
      notes: item.notes || ''
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      day: 1,
      time: '',
      activity: '',
      location: '',
      cost: 0,
      notes: ''
    });
  };

  const cancelForm = () => {
    setShowAddForm(false);
    setEditingItem(null);
    resetForm();
  };

  const groupByDay = () => {
    if (!itinerary || !itinerary.items) return {};

    return itinerary.items.reduce((acc, item) => {
      if (!acc[item.day]) {
        acc[item.day] = [];
      }
      acc[item.day].push(item);
      return acc;
    }, {});
  };

  if (loading) {
    return <div className="itinerary-loading">Loading itinerary...</div>;
  }

  if (!itinerary) {
    return (
      <div className="itinerary-empty">
        <span className="material-symbols-outlined">event_note</span>
        <h3>No Itinerary Yet</h3>
        <p>Create an itinerary to plan your trip day by day</p>
        {(isHost || isMember) && (
          <button
            onClick={() => {
              const days = prompt('How many days is this trip?');
              if (days && !isNaN(days) && days > 0) {
                handleCreateItinerary(parseInt(days));
              }
            }}
            className="btn-primary"
          >
            Create Itinerary
          </button>
        )}
      </div>
    );
  }

  const itemsByDay = groupByDay();

  return (
    <div className="itinerary-builder">
      <div className="itinerary-header">
        <h2>Trip Itinerary</h2>
        {(isHost || isMember) && !showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="btn-add-item"
          >
            <span className="material-symbols-outlined">add</span>
            Add Activity
          </button>
        )}
      </div>

      {showAddForm && (
        <form
          onSubmit={editingItem ? handleUpdateItem : handleAddItem}
          className="itinerary-form"
        >
          <h3>{editingItem ? 'Edit Activity' : 'Add Activity'}</h3>

          <div className="form-row">
            <div className="form-group">
              <label>Day</label>
              <input
                type="number"
                min="1"
                max={itinerary.totalDays}
                value={formData.day}
                onChange={(e) => setFormData({ ...formData, day: parseInt(e.target.value) })}
                required
              />
            </div>

            <div className="form-group">
              <label>Time</label>
              <input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Activity</label>
            <input
              type="text"
              value={formData.activity}
              onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
              placeholder="e.g., Visit Eiffel Tower"
              maxLength={200}
              required
            />
          </div>

          <div className="form-group">
            <label>Location (optional)</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g., Champ de Mars, Paris"
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label>Estimated Cost (optional)</label>
            <input
              type="number"
              min="0"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
            />
          </div>

          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Any additional notes..."
              maxLength={300}
              rows={3}
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={cancelForm} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingItem ? 'Update' : 'Add'} Activity
            </button>
          </div>
        </form>
      )}

      <div className="itinerary-days">
        {Array.from({ length: itinerary.totalDays }, (_, i) => i + 1).map((day) => (
          <div key={day} className="day-section">
            <h3 className="day-header">
              <span className="material-symbols-outlined">calendar_today</span>
              Day {day}
            </h3>

            {itemsByDay[day] && itemsByDay[day].length > 0 ? (
              <div className="day-items">
                {itemsByDay[day]
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .map((item) => (
                    <div key={item._id} className="itinerary-item">
                      <div className="item-time">{item.time}</div>
                      <div className="item-content">
                        <h4>{item.activity}</h4>
                        {item.location && (
                          <p className="item-location">
                            <span className="material-symbols-outlined">location_on</span>
                            {item.location}
                          </p>
                        )}
                        {item.cost > 0 && (
                          <p className="item-cost">
                            <span className="material-symbols-outlined">payments</span>
                            ${item.cost}
                          </p>
                        )}
                        {item.notes && <p className="item-notes">{item.notes}</p>}
                        <p className="item-meta">
                          Added by {item.addedBy?.name || 'Unknown'}
                        </p>
                      </div>
                      {(isHost || isMember) && (
                        <div className="item-actions">
                          <button
                            onClick={() => startEdit(item)}
                            className="btn-icon"
                            title="Edit"
                          >
                            <span className="material-symbols-outlined">edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item._id)}
                            className="btn-icon btn-danger"
                            title="Delete"
                          >
                            <span className="material-symbols-outlined">delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ) : (
              <p className="day-empty">No activities planned for this day</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

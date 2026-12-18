import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useUser } from '../context/UserContext';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './MemoryBoard.css';

export default function MemoryBoard() {
  const { tripId } = useParams();
  const { user } = useUser();
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState(tripId || '');
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [caption, setCaption] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [commentText, setCommentText] = useState({});

  const currentUserId = user?.id || user?._id;
  const serverBase = getServerBaseUrl();

  const fetchTrips = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(`${API_BASE_URL}/trips/dashboard/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const combined = [...(res.data?.hosted || []), ...(res.data?.joined || [])];
      setTrips(combined);
      if (combined.length > 0) {
        setSelectedTripId(prev => prev || combined[0]._id);
      }
    } catch {
      toast.error('Failed to load trips for memories');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMemories = useCallback(async (tripId) => {
    if (!tripId) {
      setMemories([]);
      return;
    }
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(`${API_BASE_URL}/memories/trip/${tripId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMemories(res.data?.data || []);
    } catch {
      toast.error('Failed to load memories');
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  useEffect(() => {
    if (selectedTripId) {
      fetchMemories(selectedTripId);
    }
  }, [selectedTripId, fetchMemories]);

  const handleCreateMemory = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    if (!caption.trim() && !mediaFile) {
      toast.error('Add a caption or select an image/video');
      return;
    }
    try {
      setSubmitting(true);
      const token = localStorage.getItem('roammate_token');
      const formData = new FormData();
      formData.append('tripId', selectedTripId);
      formData.append('type', mediaFile ? (mediaFile.type.startsWith('video') ? 'video' : 'photo') : 'note');
      formData.append('caption', caption);
      if (mediaFile) formData.append('media', mediaFile);

      const res = await axios.post(`${API_BASE_URL}/memories`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.data) {
        setMemories(prev => [res.data.data, ...prev]);
        setCaption('');
        setMediaFile(null);
        toast.success('Memory posted!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post memory');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (memoryId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/memories/${memoryId}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchMemories(selectedTripId);
    } catch {
      toast.error('Failed to update like');
    }
  };

  const handleComment = async (memoryId) => {
    const text = (commentText[memoryId] || '').trim();
    if (!text) return;
    try {
      const token = localStorage.getItem('roammate_token');
      const res = await axios.post(`${API_BASE_URL}/memories/${memoryId}/comment`, { text }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMemories(prev => prev.map(m => (m._id === memoryId ? res.data.data : m)));
      setCommentText(prev => ({ ...prev, [memoryId]: '' }));
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleDelete = async (memoryId) => {
    if (!window.confirm('Delete this memory?')) return;
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.delete(`${API_BASE_URL}/memories/${memoryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMemories(prev => prev.filter(m => m._id !== memoryId));
      toast.success('Memory deleted');
    } catch {
      toast.error('Failed to delete memory');
    }
  };

  return (
    <div className="memory-board-page">
     <div className="memory-board-inner">
      <header className="memory-board-head">
        <div>
          <h1>Trip Memory Board</h1>
          <p>Capture and share highlights with your travel crew.</p>
        </div>
        {trips.length > 0 && (
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="memory-trip-select"
          >
            {trips.map(t => (
              <option key={t._id} value={t._id}>{t.title || t.locationName}</option>
            ))}
          </select>
        )}
      </header>

      {loading ? (
        <p className="memory-loading">Loading your trips...</p>
      ) : trips.length === 0 ? (
        <div className="memory-empty">
          Join or host a trip first to start posting shared memories.
        </div>
      ) : (
        <>
          <form onSubmit={handleCreateMemory} className="memory-composer">
            <textarea
              rows={2}
              placeholder="Share a favorite moment from this trip..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <div className="memory-composer-actions">
              <label className="memory-attach">
                <span className="material-symbols-outlined">add_photo_alternate</span>
                <span>{mediaFile ? mediaFile.name : 'Attach photo or video'}</span>
                <input type="file" accept="image/*,video/*" hidden onChange={(e) => setMediaFile(e.target.files?.[0] || null)} />
              </label>
              <button type="submit" disabled={submitting} className="dash-btn primary">
                {submitting ? 'Posting...' : 'Post Memory'}
              </button>
            </div>
          </form>

          {memories.length === 0 ? (
            <p className="memory-empty">No memories shared for this trip yet.</p>
          ) : (
            <div className="memory-masonry">
              {memories.map(m => (
                <article key={m._id} className="memory-polaroid">
                  <div className="memory-polaroid-head">
                    <strong>{m.userId?.name || m.userId?.username || 'Traveler'}</strong>
                    {(m.userId?._id === currentUserId || m.userId === currentUserId) && (
                      <button type="button" onClick={() => handleDelete(m._id)} className="memory-delete">Delete</button>
                    )}
                  </div>
                  {m.mediaUrl && (
                    <img src={`${serverBase}${m.mediaUrl}`} alt={m.caption || 'Trip memory'} />
                  )}
                  {m.caption && <p className="memory-caption">{m.caption}</p>}
                  <div className="memory-meta">
                    <button type="button" onClick={() => handleLike(m._id)} className="memory-like">
                      ❤️ {m.likes?.length || 0}
                    </button>
                    <span>💬 {m.comments?.length || 0}</span>
                  </div>
                  <div className="memory-comment-row">
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={commentText[m._id] || ''}
                      onChange={(e) => setCommentText(prev => ({ ...prev, [m._id]: e.target.value }))}
                    />
                    <button type="button" onClick={() => handleComment(m._id)} className="dash-btn">Send</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
     </div>
    </div>
  );
}

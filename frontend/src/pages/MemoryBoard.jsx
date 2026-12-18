import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useUser } from '../context/UserContext';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';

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
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', color: 'var(--lp-text)' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0 }}>Trip Memory Board</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--lp-text-secondary)' }}>Capture and share highlights with your travel crew.</p>
        </div>
        {trips.length > 0 && (
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid var(--lp-border)', background: 'var(--lp-card)', color: 'var(--lp-text)' }}
          >
            {trips.map(t => (
              <option key={t._id} value={t._id}>{t.title || t.locationName}</option>
            ))}
          </select>
        )}
      </header>

      {loading ? (
        <p>Loading your trips...</p>
      ) : trips.length === 0 ? (
        <div style={{ padding: '2rem', borderRadius: '12px', background: 'var(--lp-card)', border: '1px solid var(--lp-border)' }}>
          Join or host a trip first to start posting shared memories.
        </div>
      ) : (
        <>
          <form onSubmit={handleCreateMemory} style={{ padding: '1.25rem', borderRadius: '12px', background: 'var(--lp-card)', border: '1px solid var(--lp-border)', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <textarea
              rows={2}
              placeholder="Share a favorite moment from this trip..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--lp-border)', background: 'var(--lp-bg)', color: 'var(--lp-text)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid var(--lp-border)', background: 'var(--lp-bg)', color: 'var(--lp-text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>add_photo_alternate</span>
                <span>{mediaFile ? mediaFile.name : 'Attach photo or video'}</span>
                <input type="file" accept="image/*,video/*" hidden onChange={(e) => setMediaFile(e.target.files?.[0] || null)} />
              </label>
              <button type="submit" disabled={submitting} className="dash-btn primary">
                {submitting ? 'Posting...' : 'Post Memory'}
              </button>
            </div>
          </form>

          {memories.length === 0 ? (
            <p style={{ color: 'var(--lp-text-secondary)' }}>No memories shared for this trip yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {memories.map(m => (
                <article key={m._id} style={{ padding: '1rem', borderRadius: '12px', background: 'var(--lp-card)', border: '1px solid var(--lp-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{m.userId?.name || m.userId?.username || 'Traveler'}</strong>
                    {(m.userId?._id === currentUserId || m.userId === currentUserId) && (
                      <button type="button" onClick={() => handleDelete(m._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>Delete</button>
                    )}
                  </div>
                  {m.mediaUrl && (
                    <img src={`${serverBase}${m.mediaUrl}`} alt={m.caption || 'Trip memory'} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: '8px' }} />
                  )}
                  {m.caption && <p style={{ margin: 0 }}>{m.caption}</p>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem', color: 'var(--lp-text-secondary)' }}>
                    <button type="button" onClick={() => handleLike(m._id)} style={{ background: 'none', border: 'none', color: 'var(--lp-accent)', cursor: 'pointer', padding: 0 }}>
                      ❤️ {m.likes?.length || 0}
                    </button>
                    <span>💬 {m.comments?.length || 0}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={commentText[m._id] || ''}
                      onChange={(e) => setCommentText(prev => ({ ...prev, [m._id]: e.target.value }))}
                      style={{ flex: 1, padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid var(--lp-border)', background: 'var(--lp-bg)', color: 'var(--lp-text)' }}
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
  );
}

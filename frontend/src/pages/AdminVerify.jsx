import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';

export default function AdminVerify() {
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectReasons, setRejectReasons] = useState({});

  const fetchPending = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('roammate_token');
      const res = await axios.get(`${API_BASE_URL}/verification/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVerifications(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load pending verifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleApprove = async (verificationId) => {
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/verification/${verificationId}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Verification approved');
      setVerifications(prev => prev.filter(v => v._id !== verificationId));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve');
    }
  };

  const handleReject = async (verificationId) => {
    const reason = (rejectReasons[verificationId] || '').trim();
    if (!reason) {
      toast.error('Please enter a rejection reason');
      return;
    }
    try {
      const token = localStorage.getItem('roammate_token');
      await axios.post(`${API_BASE_URL}/verification/${verificationId}/reject`, { reason }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Verification rejected');
      setVerifications(prev => prev.filter(v => v._id !== verificationId));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reject');
    }
  };

  const serverBase = getServerBaseUrl();

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', color: 'var(--lp-text)' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>Admin Verification Queue</h1>
      <p style={{ color: 'var(--lp-text-secondary)', marginBottom: '1.5rem' }}>
        Review pending traveler identity submissions.
      </p>

      {loading ? (
        <p>Loading pending submissions...</p>
      ) : error ? (
        <div style={{ padding: '1.25rem', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)' }}>
          <strong>Access restricted:</strong> {error}
        </div>
      ) : verifications.length === 0 ? (
        <div style={{ padding: '2rem', borderRadius: '12px', background: 'var(--lp-card)', border: '1px solid var(--lp-border)' }}>
          All pending verifications have been reviewed.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {verifications.map(v => (
            <div key={v._id} style={{ padding: '1.25rem', borderRadius: '12px', background: 'var(--lp-card)', border: '1px solid var(--lp-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0 }}>{v.userId?.name || v.userId?.username || 'Traveler'}</h3>
                  <p style={{ margin: '0.25rem 0', color: 'var(--lp-text-secondary)' }}>
                    {v.userId?.email} • {v.idType} ({v.idNumber || 'masked'})
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button type="button" onClick={() => handleApprove(v._id)} className="dash-btn accept">Approve</button>
                  <button type="button" onClick={() => handleReject(v._id)} className="dash-btn reject">Reject</button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {v.frontImageUrl && (
                  <a href={`${serverBase}${v.frontImageUrl}`} target="_blank" rel="noreferrer" style={{ color: 'var(--lp-accent)' }}>View Front ID</a>
                )}
                {v.backImageUrl && (
                  <a href={`${serverBase}${v.backImageUrl}`} target="_blank" rel="noreferrer" style={{ color: 'var(--lp-accent)' }}>View Back ID</a>
                )}
                {v.selfieUrl && (
                  <a href={`${serverBase}${v.selfieUrl}`} target="_blank" rel="noreferrer" style={{ color: 'var(--lp-accent)' }}>View Selfie</a>
                )}
              </div>
              <input
                type="text"
                placeholder="Rejection reason (required if rejecting)"
                value={rejectReasons[v._id] || ''}
                onChange={(e) => setRejectReasons(prev => ({ ...prev, [v._id]: e.target.value }))}
                style={{ marginTop: '0.75rem', width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid var(--lp-border)', background: 'var(--lp-bg)', color: 'var(--lp-text)' }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

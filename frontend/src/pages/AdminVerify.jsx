import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL, getServerBaseUrl } from '../services/apiBase';
import './AdminVerify.css';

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
    <div className="admin-verify-page">
     <div className="admin-verify-inner">
      <h1>Admin Verification Queue</h1>
      <p className="admin-verify-sub">
        Review pending traveler identity submissions.
      </p>

      {loading ? (
        <p className="admin-verify-state">Loading pending submissions...</p>
      ) : error ? (
        <div className="admin-verify-error">
          <strong>Access restricted:</strong> {error}
        </div>
      ) : verifications.length === 0 ? (
        <div className="admin-verify-state">
          All pending verifications have been reviewed.
        </div>
      ) : (
        <div className="admin-verify-list">
          {verifications.map(v => (
            <div key={v._id} className="admin-verify-card">
              <div className="admin-verify-card-head">
                <div>
                  <h3>{v.userId?.name || v.userId?.username || 'Traveler'}</h3>
                  <p className="admin-verify-meta">
                    {v.userId?.email} • {v.idType} ({v.idNumber || 'masked'})
                  </p>
                </div>
                <div className="admin-verify-actions">
                  <button type="button" onClick={() => handleApprove(v._id)} className="dash-btn accept">Approve</button>
                  <button type="button" onClick={() => handleReject(v._id)} className="dash-btn reject">Reject</button>
                </div>
              </div>
              <div className="admin-verify-links">
                {v.frontImageUrl && (
                  <a href={`${serverBase}${v.frontImageUrl}`} target="_blank" rel="noreferrer">View Front ID</a>
                )}
                {v.backImageUrl && (
                  <a href={`${serverBase}${v.backImageUrl}`} target="_blank" rel="noreferrer">View Back ID</a>
                )}
                {v.selfieUrl && (
                  <a href={`${serverBase}${v.selfieUrl}`} target="_blank" rel="noreferrer">View Selfie</a>
                )}
              </div>
              <input
                type="text"
                placeholder="Rejection reason (required if rejecting)"
                value={rejectReasons[v._id] || ''}
                onChange={(e) => setRejectReasons(prev => ({ ...prev, [v._id]: e.target.value }))}
                className="admin-verify-reason"
              />
            </div>
          ))}
        </div>
      )}
     </div>
    </div>
  );
}

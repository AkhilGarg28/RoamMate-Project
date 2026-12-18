import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { API_BASE_URL } from '../services/apiBase';
import './VerificationForm.css';

export default function VerificationForm() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    idType: 'passport',
    idNumber: '',
    frontImage: null,
    backImage: null,
    selfie: null
  });

  const [previews, setPreviews] = useState({
    frontImage: null,
    backImage: null,
    selfie: null
  });

  const fetchStatus = useCallback(async () => {
    try {
      const token = localStorage.getItem('roammate_token');
      const response = await axios.get(
        `${API_BASE_URL}/verification/status`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setStatus(response.data.data);
      }
    } catch (error) {
      console.error('Fetch status error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleFileChange = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, [field]: file }));

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviews(prev => ({ ...prev, [field]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.frontImage || !formData.selfie) {
      toast.error('Front image and selfie are required');
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('roammate_token');
      const data = new FormData();
      data.append('idType', formData.idType);
      data.append('idNumber', formData.idNumber);
      data.append('frontImage', formData.frontImage);
      if (formData.backImage) {
        data.append('backImage', formData.backImage);
      }
      data.append('selfie', formData.selfie);

      const response = await axios.post(
        `${API_BASE_URL}/verification/submit`,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (response.data.success) {
        toast.success('Verification submitted successfully!');
        fetchStatus();
      }
    } catch (error) {
      console.error('Submit verification error:', error);
      toast.error(error.response?.data?.error || 'Failed to submit verification');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="verification-loading">Loading...</div>;
  }

  if (status && status.status === 'approved') {
    return (
      <div className="verification-status verified">
        <span className="material-symbols-outlined">verified</span>
        <h3>You are Verified!</h3>
        <p>Your identity has been verified successfully.</p>
      </div>
    );
  }

  if (status && status.status === 'pending') {
    return (
      <div className="verification-status pending">
        <span className="material-symbols-outlined">pending</span>
        <h3>Verification Pending</h3>
        <p>Your verification is under review. We'll notify you once it's processed.</p>
        <p className="submitted-date">
          Submitted on {new Date(status.submittedAt).toLocaleDateString()}
        </p>
      </div>
    );
  }

  return (
    <div className="verification-form-container">
      <div className="verification-header">
        <span className="material-symbols-outlined">shield</span>
        <h2>Verify Your Identity</h2>
        <p>Help us keep RoamMate safe by verifying your identity</p>
      </div>

      {status && status.status === 'rejected' && (
        <div className="rejection-notice">
          <span className="material-symbols-outlined">error</span>
          <div>
            <strong>Previous verification was rejected</strong>
            <p>Reason: {status.rejectionReason}</p>
            <p>Please submit again with correct information.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="verification-form">
        <div className="form-group">
          <label htmlFor="idType">ID Type</label>
          <select
            id="idType"
            value={formData.idType}
            onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
            required
          >
            <option value="passport">Passport</option>
            <option value="drivers_license">Driver's License</option>
            <option value="national_id">National ID</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="idNumber">ID Number</label>
          <input
            id="idNumber"
            type="text"
            value={formData.idNumber}
            onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
            placeholder="Enter your ID number"
            required
          />
        </div>

        <div className="form-group">
          <label>Front of ID *</label>
          <div className="file-upload">
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => handleFileChange(e, 'frontImage')}
              required
              id="frontImage"
            />
            <label htmlFor="frontImage" className="file-label">
              {previews.frontImage ? (
                <img src={previews.frontImage} alt="Front preview" />
              ) : (
                <>
                  <span className="material-symbols-outlined">upload</span>
                  <span>Upload Front Image</span>
                </>
              )}
            </label>
          </div>
        </div>

        <div className="form-group">
          <label>Back of ID (optional)</label>
          <div className="file-upload">
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => handleFileChange(e, 'backImage')}
              id="backImage"
            />
            <label htmlFor="backImage" className="file-label">
              {previews.backImage ? (
                <img src={previews.backImage} alt="Back preview" />
              ) : (
                <>
                  <span className="material-symbols-outlined">upload</span>
                  <span>Upload Back Image</span>
                </>
              )}
            </label>
          </div>
        </div>

        <div className="form-group">
          <label>Selfie with ID *</label>
          <div className="file-upload">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'selfie')}
              required
              id="selfie"
            />
            <label htmlFor="selfie" className="file-label">
              {previews.selfie ? (
                <img src={previews.selfie} alt="Selfie preview" />
              ) : (
                <>
                  <span className="material-symbols-outlined">photo_camera</span>
                  <span>Upload Selfie</span>
                </>
              )}
            </label>
          </div>
          <p className="help-text">Take a selfie holding your ID next to your face</p>
        </div>

        <div className="privacy-notice">
          <span className="material-symbols-outlined">lock</span>
          <p>Your information is encrypted and will only be used for verification purposes.</p>
        </div>

        <button type="submit" className="btn-submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit for Verification'}
        </button>
      </form>
    </div>
  );
}

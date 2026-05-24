import axios from 'axios';
import { API_BASE_URL } from './apiBase';

const API_URL = `${API_BASE_URL}/ai`;

// Get auth token
const getAuthHeader = () => {
  const token = localStorage.getItem('roammate_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Generate AI trip plan
export const generateTripPlan = async (planData) => {
  const response = await axios.post(`${API_URL}/plan-trip`, planData, {
    headers: getAuthHeader()
  });
  return response.data;
};

// Save AI trip plan
export const saveTripPlan = async (tripPlanData) => {
  const response = await axios.post(`${API_URL}/save-plan`, tripPlanData, {
    headers: getAuthHeader()
  });
  return response.data;
};

// Get smart trip matches
export const getSmartMatches = async () => {
  const response = await axios.post(`${API_URL}/match-trips`, {}, {
    headers: getAuthHeader()
  });
  return response.data;
};

export default {
  generateTripPlan,
  saveTripPlan,
  getSmartMatches
};

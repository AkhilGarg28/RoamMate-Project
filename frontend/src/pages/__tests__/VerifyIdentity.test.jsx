import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VerifyIdentity from '../VerifyIdentity';
import axios from 'axios';

// Mock axios
vi.mock('axios');

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(() => 'mock-token'),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

describe('VerifyIdentity Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the verification form when not verified', async () => {
    // Mock API response for status check
    axios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { status: 'not_submitted' }
      }
    });

    render(
      <BrowserRouter>
        <VerifyIdentity />
      </BrowserRouter>
    );

    // Wait for loading to complete and check if form elements are present
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).toBeNull();
    });

    // Check if form elements are present
    expect(screen.getByText('Verify Your Identity')).toBeTruthy();
    expect(screen.getByLabelText(/ID Type/i)).toBeTruthy();
    expect(screen.getByLabelText(/ID Number/i)).toBeTruthy();
  });

  it('shows verified status when user is already verified', async () => {
    // Mock API response for verified status
    axios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { status: 'approved' }
      }
    });

    render(
      <BrowserRouter>
        <VerifyIdentity />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('You are Verified!')).toBeTruthy();
    });
  });

  it('shows pending status when verification is under review', async () => {
    // Mock API response for pending status
    axios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { 
          status: 'pending',
          submittedAt: new Date().toISOString()
        }
      }
    });

    render(
      <BrowserRouter>
        <VerifyIdentity />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Verification Pending')).toBeTruthy();
    });
  });

  it('shows rejection notice when verification was rejected', async () => {
    // Mock API response for rejected status
    axios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: { 
          status: 'rejected',
          rejectionReason: 'Document not clear'
        }
      }
    });

    render(
      <BrowserRouter>
        <VerifyIdentity />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Previous verification was rejected')).toBeTruthy();
      expect(screen.getByText(/Document not clear/i)).toBeTruthy();
    });
  });
});

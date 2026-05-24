// Feature: roammate-ui-fixes
// Bug condition exploration test for Verify Identity component

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BrowserRouter } from 'react-router-dom';
import axios from 'axios';
import VerificationForm from '../../components/VerificationForm';
import { readFileSync } from 'fs';
import { join } from 'path';

// ---------------------------------------------------------------------------
// Task 1.3: Test Bug 3: Verify Identity component not rendering
// ---------------------------------------------------------------------------

describe('Task 1.3: Bug Condition - Verify Identity component not rendering', () => {
  beforeEach(() => {
    // Mock localStorage with valid token
    const mockToken = 'valid-test-token-12345';
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => {
      if (key === 'roammate_token') return mockToken;
      return null;
    });
    
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('EXPLORATION TEST: Verify Identity route should exist in App.jsx', () => {
    /**
     * **Validates: Requirements 1.3, 2.3**
     * 
     * This is a BUG CONDITION EXPLORATION test.
     * 
     * EXPECTED OUTCOME: This test SHOULD FAIL on unfixed code.
     * The failure confirms the bug exists: /verify-identity route doesn't exist
     * in App.jsx routing configuration.
     * 
     * DO NOT attempt to fix the code when this test fails.
     * Document the counterexample and move to the next task.
     * 
     * After the fix is implemented (Task 5), this test should PASS.
     */

    // Read App.jsx file content
    const appFilePath = join(process.cwd(), 'src', 'App.jsx');
    const appFileContent = readFileSync(appFilePath, 'utf-8');

    // Bug Condition: User authenticated with valid token, navigates to /verify-identity route
    // Expected Behavior: Route exists in App.jsx
    // Current Behavior (BUG): Route doesn't exist in App.jsx
    
    // Assert: App.jsx should contain a route for /verify-identity
    expect(appFileContent).toMatch(/path=["']\/verify-identity["']/);
    
    // Assert: App.jsx should import or reference VerificationForm or VerifyIdentity component
    const hasVerificationImport = 
      appFileContent.includes('VerificationForm') || 
      appFileContent.includes('VerifyIdentity');
    expect(hasVerificationImport).toBe(true);
    
    // Counterexample documentation:
    // If this test fails, it means:
    // "Verify Identity route (/verify-identity) not found in App.jsx - route definition is missing"
  });

  it('EXPLORATION TEST: VerificationForm component should render with form fields', async () => {
    /**
     * **Validates: Requirements 1.3, 2.3**
     * 
     * This test verifies that the VerificationForm component itself works correctly
     * when rendered. The main bug is the missing route, but we also verify the
     * component is functional.
     */

    // Mock successful API response for verification status (no existing verification)
    const mockStatusResponse = {
      success: true,
      data: null // No existing verification
    };

    vi.spyOn(axios, 'get').mockResolvedValue({ data: mockStatusResponse });

    // Render the VerificationForm component directly
    render(
      <BrowserRouter>
        <VerificationForm />
      </BrowserRouter>
    );

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    }, { timeout: 3000 });
    
    // Assert: Component should render the header
    expect(screen.getByText('Verify Your Identity')).toBeInTheDocument();
    
    // Assert: Component should display the description
    expect(screen.getByText(/Help us keep RoamMate safe by verifying your identity/i)).toBeInTheDocument();
    
    // Assert: Component should render ID Type dropdown (using text content)
    expect(screen.getByText('ID Type')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    
    // Assert: Component should render ID Number input (using placeholder)
    expect(screen.getByPlaceholderText('Enter your ID number')).toBeInTheDocument();
    
    // Assert: Component should render Front of ID upload
    expect(screen.getByText('Front of ID *')).toBeInTheDocument();
    
    // Assert: Component should render Selfie upload
    expect(screen.getByText('Selfie with ID *')).toBeInTheDocument();
    
    // Assert: Component should render submit button
    expect(screen.getByRole('button', { name: /Submit for Verification/i })).toBeInTheDocument();
    
    // Assert: Component should make API call to check verification status
    expect(axios.get).toHaveBeenCalledWith(
      'http://localhost:5000/api/verification/status',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-test-token-12345'
        })
      })
    );
  });

  it('EXPLORATION TEST: VerificationForm should display pending status correctly', async () => {
    /**
     * **Validates: Requirements 1.3, 2.3**
     * 
     * This test verifies that when a user has a pending verification,
     * the component should display the pending status instead of the form.
     */

    // Mock API response with pending verification
    const mockPendingResponse = {
      success: true,
      data: {
        _id: 'verification123',
        userId: 'user123',
        status: 'pending',
        idType: 'passport',
        idNumber: 'AB1234567',
        submittedAt: new Date('2024-01-15').toISOString()
      }
    };

    vi.spyOn(axios, 'get').mockResolvedValue({ data: mockPendingResponse });

    // Render the VerificationForm component
    render(
      <BrowserRouter>
        <VerificationForm />
      </BrowserRouter>
    );

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    }, { timeout: 3000 });

    // Assert: Component should show pending status
    expect(screen.getByText('Verification Pending')).toBeInTheDocument();
    
    // Assert: Component should show pending message
    expect(screen.getByText(/Your verification is under review/i)).toBeInTheDocument();
    
    // Assert: Component should NOT show the form
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('EXPLORATION TEST: VerificationForm should display approved status correctly', async () => {
    /**
     * **Validates: Requirements 1.3, 2.3**
     * 
     * This test verifies that when a user is already verified,
     * the component should display the verified badge.
     */

    // Mock API response with approved verification
    const mockApprovedResponse = {
      success: true,
      data: {
        _id: 'verification123',
        userId: 'user123',
        status: 'approved',
        idType: 'passport',
        idNumber: 'AB1234567',
        submittedAt: new Date('2024-01-15').toISOString(),
        reviewedAt: new Date('2024-01-16').toISOString()
      }
    };

    vi.spyOn(axios, 'get').mockResolvedValue({ data: mockApprovedResponse });

    // Render the VerificationForm component
    render(
      <BrowserRouter>
        <VerificationForm />
      </BrowserRouter>
    );

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    }, { timeout: 3000 });

    // Assert: Component should show verified status
    expect(screen.getByText('You are Verified!')).toBeInTheDocument();
    
    // Assert: Component should show success message
    expect(screen.getByText(/Your identity has been verified successfully/i)).toBeInTheDocument();
    
    // Assert: Component should NOT show the form
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});

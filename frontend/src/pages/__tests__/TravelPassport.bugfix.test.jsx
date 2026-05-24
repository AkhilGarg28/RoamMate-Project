// Feature: roammate-ui-fixes
// Bug condition exploration test for Travel Passport component

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import axios from 'axios';
import TravelPassport from '../TravelPassport';

// ---------------------------------------------------------------------------
// Task 1.2: Test Bug 2: Travel Passport component not rendering
// ---------------------------------------------------------------------------

describe('Task 1.2: Bug Condition - Travel Passport component not rendering', () => {
  beforeEach(() => {
    // Mock localStorage with valid token
    const mockToken = 'valid-test-token-12345';
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => {
      if (key === 'roammate_token') return mockToken;
      return null;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('EXPLORATION TEST: Travel Passport component should render with user stats and achievements', async () => {
    /**
     * **Validates: Requirements 1.2, 2.2**
     * 
     * This is a BUG CONDITION EXPLORATION test.
     * 
     * EXPECTED OUTCOME: This test SHOULD FAIL on unfixed code.
     * The failure confirms the bug exists: Travel Passport component doesn't render
     * or shows error, or the API endpoint returns 404/500.
     * 
     * DO NOT attempt to fix the code when this test fails.
     * Document the counterexample and move to the next task.
     * 
     * After the fix is implemented (Task 4), this test should PASS.
     */

    // Mock successful API responses
    const mockPassportData = {
      success: true,
      data: {
        passport: {
          userId: {
            _id: 'user123',
            name: 'Test User',
            photoUrl: 'https://example.com/photo.jpg'
          },
          level: 5,
          totalPoints: 450,
          countriesVisited: [
            { country: 'India', visitedAt: new Date('2024-01-15') },
            { country: 'USA', visitedAt: new Date('2024-02-20') }
          ],
          citiesVisited: [
            { city: 'Mumbai', country: 'India', visitedAt: new Date('2024-01-15') },
            { city: 'New York', country: 'USA', visitedAt: new Date('2024-02-20') }
          ],
          totalTrips: 12,
          stats: {
            tripsCreated: 8,
            tripsJoined: 4,
            reviewsGiven: 15,
            experiencesHosted: 3
          }
        },
        achievements: [
          {
            _id: 'ach1',
            title: 'First Trip',
            description: 'Created your first trip',
            icon: 'flight_takeoff',
            points: 50
          },
          {
            _id: 'ach2',
            title: 'Explorer',
            description: 'Visited 5 countries',
            icon: 'explore',
            points: 100
          }
        ]
      }
    };

    const mockAvailableAchievements = {
      success: true,
      data: [
        {
          type: 'first_trip',
          title: 'First Trip',
          description: 'Created your first trip',
          icon: 'flight_takeoff',
          points: 50,
          unlocked: true
        },
        {
          type: 'explorer',
          title: 'Explorer',
          description: 'Visited 5 countries',
          icon: 'explore',
          points: 100,
          unlocked: true
        },
        {
          type: 'social_butterfly',
          title: 'Social Butterfly',
          description: 'Join 10 trips',
          icon: 'group',
          points: 75,
          unlocked: false
        }
      ]
    };

    // Mock axios.get to return successful responses
    vi.spyOn(axios, 'get').mockImplementation((url) => {
      if (url.includes('/api/passport/my')) {
        return Promise.resolve({ data: mockPassportData });
      }
      if (url.includes('/api/passport/achievements/available')) {
        return Promise.resolve({ data: mockAvailableAchievements });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });

    // Render the TravelPassport component
    render(<TravelPassport />);

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Loading passport...')).not.toBeInTheDocument();
    }, { timeout: 3000 });

    // Bug Condition: User authenticated with valid token, navigates to /passport route
    // Expected Behavior: Component renders with user stats and achievements
    // Current Behavior (BUG): Component fails to render, shows error, or API returns 404
    
    // Assert: Component should render user name
    expect(screen.getByText('Test User')).toBeInTheDocument();
    
    // Assert: Component should display level
    expect(screen.getByText(/Level 5/i)).toBeInTheDocument();
    
    // Assert: Component should display total points
    expect(screen.getByText('450')).toBeInTheDocument();
    
    // Assert: Component should display countries count (use more specific query)
    const statItems = screen.getAllByText('2');
    expect(statItems.length).toBeGreaterThan(0); // Should have at least one "2"
    
    // Assert: Component should display trips count
    expect(screen.getByText('12')).toBeInTheDocument();
    
    // Assert: Component should display achievements count
    const achievementsElements = screen.getAllByText(/Achievements/i);
    expect(achievementsElements.length).toBeGreaterThan(0);
    
    // Assert: Component should render achievement titles
    expect(screen.getByText('First Trip')).toBeInTheDocument();
    expect(screen.getByText('Explorer')).toBeInTheDocument();
    
    // Counterexample documentation:
    // If this test fails, it means one of the following:
    // 1. "Travel Passport route returns 404 or component crashes"
    // 2. "API endpoint /api/passport/my doesn't exist or returns error"
    // 3. "Component renders but doesn't display user stats correctly"
    // 4. "Component renders but doesn't display achievements"
    // 5. "Authentication fails and component shows error state"
  });

  it('EXPLORATION TEST: Travel Passport should handle API errors gracefully', async () => {
    /**
     * **Validates: Requirements 1.2, 2.2**
     * 
     * This test verifies that when the API fails, the component should
     * show an appropriate error message instead of crashing.
     * 
     * Current bug: Component may crash or show blank screen on API error
     */

    // Mock axios.get to return error
    vi.spyOn(axios, 'get').mockRejectedValue(new Error('Network error'));

    // Render the TravelPassport component
    render(<TravelPassport />);

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Loading passport...')).not.toBeInTheDocument();
    }, { timeout: 3000 });

    // Assert: Component should show error message (not crash)
    // This will FAIL if component crashes or shows blank screen
    expect(screen.getByText('Failed to load passport')).toBeInTheDocument();
    
    // Counterexample: "Travel Passport component crashes on API error instead of showing error message"
  });

  it('EXPLORATION TEST: Travel Passport should make correct API calls with authentication', async () => {
    /**
     * **Validates: Requirements 1.2, 2.2**
     * 
     * This test verifies that the component makes the correct API calls
     * with proper authentication headers.
     * 
     * Current bug: API calls may be missing or authentication may fail
     */

    const mockGet = vi.spyOn(axios, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {
          passport: {
            userId: { _id: 'user123', name: 'Test User' },
            level: 1,
            totalPoints: 0,
            countriesVisited: [],
            citiesVisited: [],
            totalTrips: 0,
            stats: {}
          },
          achievements: []
        }
      }
    });

    // Render the TravelPassport component
    render(<TravelPassport />);

    // Wait for API calls to complete
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalled();
    }, { timeout: 3000 });

    // Assert: Should call /api/passport/my with correct auth header
    expect(mockGet).toHaveBeenCalledWith(
      'http://localhost:5000/api/passport/my',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-test-token-12345'
        })
      })
    );

    // Assert: Should call /api/passport/achievements/available with correct auth header
    expect(mockGet).toHaveBeenCalledWith(
      'http://localhost:5000/api/passport/achievements/available',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-test-token-12345'
        })
      })
    );

    // Counterexample: "Travel Passport component doesn't make API calls or uses wrong endpoints"
  });
});

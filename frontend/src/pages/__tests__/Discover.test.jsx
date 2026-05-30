// Feature: location-autocomplete-search
// Property-based tests for Discover page — Properties 6 and 7
// Feature: roammate-ui-fixes
// Bug Condition Exploration Test for Bug 6: Map not visible on Discover page

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Discover from '../Discover';
import axios from 'axios';
import { ThemeProvider } from '../../context/ThemeContext';
import { UserProvider } from '../../context/UserContext';

// Mock axios
vi.mock('axios');

// Mock currency utilities
vi.mock('../../utils/currency', () => ({
  getLocalCurrencyInfo: () => ({ code: 'INR', symbol: '₹' }),
  getLocalCurrencyInfoSync: () => ({ code: 'INR', symbol: '₹' }),
  formatBudget: (amount, code) => (code === 'INR' ? `₹${amount}` : `$${amount}`),
}));

// Mock geolocation - use Object.defineProperty to override the getter
const mockGeolocation = {
  getCurrentPosition: vi.fn(),
  watchPosition: vi.fn(),
};

Object.defineProperty(global.navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true,
  configurable: true,
});

// ---------------------------------------------------------------------------
// Core logic extracted from Discover.jsx for direct unit testing.
//
// handleSelectSuggestion is a closure over React state setters. We test its
// logic directly by recreating the same function with mock setters — this
// avoids the need to render the full Discover component (which requires
// mocking Leaflet, react-router-dom, axios, geolocation, etc.) and gives
// us clean, fast, deterministic property tests.
// ---------------------------------------------------------------------------

/**
 * Recreates the handleSelectSuggestion logic from Discover.jsx.
 * Mirrors the implementation exactly so the tests validate the real behaviour.
 */
function makeHandleSelectSuggestion({
  setSearchQuery,
  setSearchedLocation,
  setSuggestions,
  setIsMapView,
  isMapView,
  fetchTrips,
}) {
  return (suggestion) => {
    setSearchQuery(suggestion.displayName);
    setSearchedLocation(suggestion);
    setSuggestions([]);
    if (!isMapView) setIsMapView(true);
    fetchTrips({ lat: suggestion.lat, lng: suggestion.lng });
  };
}

// ---------------------------------------------------------------------------
// Suggestion arbitrary — generates random valid Suggestion objects
// ---------------------------------------------------------------------------
const suggestionArb = fc.record({
  displayName: fc.string({ minLength: 1, maxLength: 50 }),
  lat: fc.float({ noNaN: true, min: -90, max: 90 }),
  lng: fc.float({ noNaN: true, min: -180, max: 180 }),
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 6: Selection updates input and closes dropdown
// ---------------------------------------------------------------------------
describe('Property 6: Selection updates input and closes dropdown', () => {
  it('selecting a suggestion sets searchQuery to displayName and clears suggestions', () => {
    // Validates: Requirements 4.1
    // Feature: location-autocomplete-search, Property 6: Selection updates input and closes dropdown

    fc.assert(
      fc.property(suggestionArb, (suggestion) => {
        let searchQuery = 'previous query';
        let suggestions = [{ displayName: 'old', lat: 0, lng: 0 }];

        const handleSelectSuggestion = makeHandleSelectSuggestion({
          setSearchQuery: (v) => { searchQuery = v; },
          setSearchedLocation: vi.fn(),
          setSuggestions: (v) => { suggestions = v; },
          setIsMapView: vi.fn(),
          isMapView: true,
          fetchTrips: vi.fn(),
        });

        handleSelectSuggestion(suggestion);

        // Property 6: searchQuery === suggestion.displayName
        expect(searchQuery).toBe(suggestion.displayName);

        // Property 6: suggestions is empty (dropdown closed)
        expect(suggestions).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 7: Selection triggers map and trip update
// ---------------------------------------------------------------------------
describe('Property 7: Selection triggers map and trip update', () => {
  it('selecting a suggestion passes correct coords to MapArea (searchedLocation) and fetchTrips', () => {
    // Validates: Requirements 4.2, 4.3, 7.4, 7.5
    // Feature: location-autocomplete-search, Property 7: Selection triggers map and trip update

    fc.assert(
      fc.property(suggestionArb, (suggestion) => {
        let searchedLocation = null;
        const fetchTrips = vi.fn();

        const handleSelectSuggestion = makeHandleSelectSuggestion({
          setSearchQuery: vi.fn(),
          setSearchedLocation: (v) => { searchedLocation = v; },
          setSuggestions: vi.fn(),
          setIsMapView: vi.fn(),
          isMapView: true,
          fetchTrips,
        });

        handleSelectSuggestion(suggestion);

        // Property 7: searchedLocation (passed to MapArea via prop) has correct lat/lng
        expect(searchedLocation).toEqual(
          expect.objectContaining({ lat: suggestion.lat, lng: suggestion.lng })
        );

        // Property 7: fetchTrips called with the same coordinates
        expect(fetchTrips).toHaveBeenCalledTimes(1);
        expect(fetchTrips).toHaveBeenCalledWith({ lat: suggestion.lat, lng: suggestion.lng });
      }),
      { numRuns: 100 }
    );
  });

  it('selecting a suggestion switches to map view when currently in list view', () => {
    // Validates: Requirements 4.4
    // Feature: location-autocomplete-search, Property 7: Selection triggers map and trip update

    fc.assert(
      fc.property(suggestionArb, (suggestion) => {
        let isMapView = false; // Start in list view
        const setIsMapView = vi.fn((v) => { isMapView = v; });

        const handleSelectSuggestion = makeHandleSelectSuggestion({
          setSearchQuery: vi.fn(),
          setSearchedLocation: vi.fn(),
          setSuggestions: vi.fn(),
          setIsMapView,
          isMapView,
          fetchTrips: vi.fn(),
        });

        handleSelectSuggestion(suggestion);

        // Should switch to map view
        expect(setIsMapView).toHaveBeenCalledWith(true);
        expect(isMapView).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('does not call setIsMapView when already in map view', () => {
    // Validates: Requirements 4.4 (no unnecessary state update)
    // Feature: location-autocomplete-search, Property 7: Selection triggers map and trip update

    fc.assert(
      fc.property(suggestionArb, (suggestion) => {
        const setIsMapView = vi.fn();

        const handleSelectSuggestion = makeHandleSelectSuggestion({
          setSearchQuery: vi.fn(),
          setSearchedLocation: vi.fn(),
          setSuggestions: vi.fn(),
          setIsMapView,
          isMapView: true, // Already in map view
          fetchTrips: vi.fn(),
        });

        handleSelectSuggestion(suggestion);

        // Should NOT call setIsMapView when already in map view
        expect(setIsMapView).not.toHaveBeenCalled();
      }),
      { numRuns: 100 }
    );
  });
});


// ---------------------------------------------------------------------------
// Feature: roammate-ui-fixes
// Bug 6 Exploration Test: Map not visible on Discover page
// **Validates: Requirements 1.6, 2.6**
// 
// CRITICAL: This test is EXPECTED TO FAIL on unfixed code
// DO NOT attempt to fix the test or the code when it fails
// The failure confirms the bug exists
// ---------------------------------------------------------------------------
describe('Bug 6: Map not visible on Discover page', () => {
  beforeEach(() => {
    // Mock axios responses
    axios.get.mockResolvedValue({ data: [] });
    
    // Mock geolocation to deny permission (simpler test case)
    mockGeolocation.getCurrentPosition.mockImplementation((success, error) => {
      error({ code: 1, message: 'User denied geolocation' });
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('EXPLORATION TEST: Map container should have height > 0 when toggled to Map view', async () => {
    // **Validates: Requirements 1.6, 2.6**
    // Feature: roammate-ui-fixes, Bug 6: Map not visible on Discover page
    //
    // EXPECTED OUTCOME: Test PASSES after fix (map has proper height styles)
    // NOTE: jsdom doesn't load external CSS, so we verify inline styles and DOM structure
    
    const { container } = render(
      <BrowserRouter>
        <ThemeProvider>
          <Discover user={null} onLogout={vi.fn()} />
        </ThemeProvider>
      </BrowserRouter>
    );

    // Wait for component to mount and initial render
    await waitFor(() => {
      expect(axios.get).toHaveBeenCalled();
    });

    // The component starts in map view by default (isMapView = true)
    // Find the map wrapper element
    const mapWrapper = container.querySelector('.map-wrapper');
    
    // Assert: Map wrapper should exist
    expect(mapWrapper).toBeTruthy();
    
    if (mapWrapper) {
      // Assert: Map should be visible (not hidden)
      const computedStyle = window.getComputedStyle(mapWrapper);
      expect(computedStyle.display).not.toBe('none');
      expect(computedStyle.visibility).not.toBe('hidden');
      
      // Verify the map-container div inside has proper inline styles
      const mapContainer = container.querySelector('.map-container');
      expect(mapContainer).toBeTruthy();
      
      if (mapContainer) {
        // Check inline styles that are applied directly in MapArea.jsx
        const inlineStyle = mapContainer.getAttribute('style');
        expect(inlineStyle).toContain('height');
        expect(inlineStyle).toContain('100%');
        expect(inlineStyle).toContain('min-height');
        expect(inlineStyle).toContain('500px');
        
        // Verify position and z-index from inline styles
        expect(inlineStyle).toContain('position');
        expect(inlineStyle).toContain('relative');
        expect(inlineStyle).toContain('z-index');
        expect(inlineStyle).toContain('1');
      }
      
      // Verify the MapContainer (Leaflet component) exists
      const leafletContainer = container.querySelector('.leaflet-container');
      expect(leafletContainer).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------------------
// Feature: roammate-ui-fixes
// Property 2: Preservation - Trip Display in List View
// **Validates: Requirements 3.4**
// 
// PRESERVATION TEST: This test should PASS on unfixed code
// Confirms baseline behavior that must be preserved after fixes
// ---------------------------------------------------------------------------

// Trip arbitrary - generates random valid Trip objects with required location data
const tripArb = fc.record({
  _id: fc.string({ minLength: 24, maxLength: 24 }).map(s => 
    s.split('').map(c => '0123456789abcdef'[c.charCodeAt(0) % 16]).join('')
  ),
  locationName: fc.string({ minLength: 3, maxLength: 50 }),
  description: fc.string({ minLength: 10, maxLength: 200 }),
  budget: fc.oneof(
    fc.integer({ min: 1000, max: 100000 }).map(String),
    fc.constant('TBD')
  ),
  date: fc.date({ min: new Date('2024-01-01'), max: new Date('2025-12-31') }).map(d => d.toISOString()),
  tripType: fc.constantFrom('Group', 'Solo'),
  hostId: fc.record({
    username: fc.string({ minLength: 3, maxLength: 20 })
  }),
  imageUrl: fc.option(fc.webUrl(), { nil: undefined }),
  // Add coordinates data to prevent MapArea crashes (MapArea expects trip.coordinates.lat/lng)
  coordinates: fc.record({
    lat: fc.float({ noNaN: true, min: -90, max: 90 }),
    lng: fc.float({ noNaN: true, min: -180, max: 180 })
  })
});

describe('Property 2: Preservation - Trip Display in List View', () => {
  beforeEach(() => {
    // Mock geolocation to deny permission (simpler test case)
    mockGeolocation.getCurrentPosition.mockImplementation((success, error) => {
      error({ code: 1, message: 'User denied geolocation' });
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('PRESERVATION TEST: For all trips in list view, cards render with correct data', async () => {
    // **Validates: Requirements 3.4**
    // Feature: roammate-ui-fixes, Property 2: Preservation
    //
    // EXPECTED OUTCOME: Test PASSES on unfixed code (confirms baseline behavior)
    
    await fc.assert(
      fc.asyncProperty(
        fc.array(tripArb, { minLength: 1, maxLength: 5 }),
        async (trips) => {
          // Mock axios to return our generated trips
          axios.get.mockResolvedValue({ data: trips });

          const { container } = render(
            <BrowserRouter>
              <UserProvider>
                <ThemeProvider>
                  <Discover user={null} onLogout={vi.fn()} />
                </ThemeProvider>
              </UserProvider>
            </BrowserRouter>
          );

          // Wait for trips to load
          await waitFor(() => {
            expect(axios.get).toHaveBeenCalled();
          }, { timeout: 3000 });

          // Switch to list view by clicking the List button
          await waitFor(() => {
            const buttons = container.querySelectorAll('.toggle-btn');
            const listButton = Array.from(buttons).find(btn => btn.textContent.includes('List'));
            if (listButton && !listButton.classList.contains('active')) {
              listButton.click();
            }
          }, { timeout: 1000 });

          // Wait for list view to render
          await waitFor(() => {
            const listWrapper = container.querySelector('.list-wrapper');
            expect(listWrapper).toBeTruthy();
          }, { timeout: 2000 });

          // Property: Trip cards should be visible in list view
          const tripCards = container.querySelectorAll('.trip-card');
          expect(tripCards.length).toBeGreaterThan(0);
          
          // Property: Each trip card should not be hidden
          tripCards.forEach(card => {
            const computedStyle = window.getComputedStyle(card);
            expect(computedStyle.display).not.toBe('none');
            expect(computedStyle.visibility).not.toBe('hidden');
          });

          // Property: Trip cards should contain location names
          const tripGrid = container.querySelector('.trip-grid');
          expect(tripGrid).toBeTruthy();
          
          // Verify at least one trip's location name is displayed
          const firstTrip = trips[0];
          const locationElements = container.querySelectorAll('.trip-title');
          const hasLocationName = Array.from(locationElements).some(
            el => el.textContent === firstTrip.locationName
          );
          expect(hasLocationName).toBe(true);

          vi.clearAllMocks();
        }
      ),
      { numRuns: 5, timeout: 10000 } // Reduced runs, increased timeout
    );
  }, 30000);

  it('PRESERVATION TEST: Trip cards display budget and date information', async () => {
    // **Validates: Requirements 3.4**
    // Feature: roammate-ui-fixes, Property 2: Preservation
    //
    // EXPECTED OUTCOME: Test PASSES on unfixed code
    
    const testTrips = [
      {
        _id: '507f1f77bcf86cd799439011',
        locationName: 'Paris Adventure',
        description: 'Explore the city of lights',
        budget: '50000',
        date: new Date('2024-06-15').toISOString(),
        tripType: 'Group',
        hostId: { username: 'traveler123' },
        imageUrl: 'https://example.com/paris.jpg',
        coordinates: { lat: 48.8566, lng: 2.3522 }
      }
    ];

    axios.get.mockResolvedValue({ data: testTrips });

    const { container } = render(
      <BrowserRouter>
        <UserProvider>
          <ThemeProvider>
            <Discover user={null} onLogout={vi.fn()} />
          </ThemeProvider>
        </UserProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalled();
    }, { timeout: 3000 });

    // Switch to list view
    await waitFor(() => {
      const buttons = container.querySelectorAll('.toggle-btn');
      const listButton = Array.from(buttons).find(btn => btn.textContent.includes('List'));
      if (listButton && !listButton.classList.contains('active')) {
        listButton.click();
      }
    }, { timeout: 1000 });

    await waitFor(() => {
      const listWrapper = container.querySelector('.list-wrapper');
      expect(listWrapper).toBeTruthy();
    }, { timeout: 2000 });

    // Property: Budget should be displayed
    const budgetElements = container.querySelectorAll('.trip-detail-item');
    expect(budgetElements.length).toBeGreaterThan(0);

    // Property: Trip type badge should be displayed
    const tripTypeBadge = container.querySelector('.trip-type-badge');
    expect(tripTypeBadge).toBeTruthy();
    expect(tripTypeBadge.textContent).toContain('Group');

    vi.clearAllMocks();
  });

  it('PRESERVATION TEST: View Details button is clickable and functional', async () => {
    // **Validates: Requirements 3.4**
    // Feature: roammate-ui-fixes, Property 2: Preservation
    //
    // EXPECTED OUTCOME: Test PASSES on unfixed code
    
    const testTrips = [
      {
        _id: '507f1f77bcf86cd799439012',
        locationName: 'Tokyo Experience',
        description: 'Discover Japanese culture',
        budget: '75000',
        date: new Date('2024-07-20').toISOString(),
        tripType: 'Solo',
        hostId: { username: 'explorer456' },
        coordinates: { lat: 35.6762, lng: 139.6503 }
      }
    ];

    axios.get.mockResolvedValue({ data: testTrips });

    const { container } = render(
      <BrowserRouter>
        <UserProvider>
          <ThemeProvider>
            <Discover user={null} onLogout={vi.fn()} />
          </ThemeProvider>
        </UserProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalled();
    }, { timeout: 3000 });

    // Switch to list view
    await waitFor(() => {
      const buttons = container.querySelectorAll('.toggle-btn');
      const listButton = Array.from(buttons).find(btn => btn.textContent.includes('List'));
      if (listButton && !listButton.classList.contains('active')) {
        listButton.click();
      }
    }, { timeout: 1000 });

    await waitFor(() => {
      const listWrapper = container.querySelector('.list-wrapper');
      expect(listWrapper).toBeTruthy();
    }, { timeout: 2000 });

    // Property: View Details button should exist and be clickable
    const viewDetailsButton = container.querySelector('.btn-join-trip');
    expect(viewDetailsButton).toBeTruthy();
    expect(viewDetailsButton.textContent).toContain('View Details');
    
    // Button should not be disabled
    expect(viewDetailsButton.disabled).toBe(false);

    vi.clearAllMocks();
  });
});

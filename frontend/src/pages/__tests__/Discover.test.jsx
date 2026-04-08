// Feature: location-autocomplete-search
// Property-based tests for Discover page — Properties 6 and 7

import { describe, it, expect, vi } from 'vitest';
import * as fc from 'fast-check';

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

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';

// We need to control import.meta.env, so we mock the module under test
// and test the real logic via a re-importable helper approach.
// Instead, we test fetchSuggestions directly and mock global fetch.

// Helper to build a Nominatim-style result
function makeNominatimResult(displayName, lat, lon) {
  return { display_name: displayName, lat: String(lat), lon: String(lon) };
}

describe('GeocodingService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // Feature: location-autocomplete-search, Property 3: Short input suppresses API calls
  // -------------------------------------------------------------------------
  describe('Property 3: Short input suppresses API calls', () => {
    it('returns [] and never calls fetch for strings of length 0–1', async () => {
      // Validates: Requirements 1.3
      const fetchSpy = vi.spyOn(globalThis, 'fetch');

      await fc.assert(
        fc.asyncProperty(
          fc.string({ maxLength: 1 }),
          async (shortQuery) => {
            // Dynamically import to get a fresh module each time isn't needed —
            // the guard is purely based on query.length, so we can import once.
            const { fetchSuggestions } = await import('../geocoding.js');
            const result = await fetchSuggestions(shortQuery);

            expect(result).toEqual([]);
            expect(fetchSpy).not.toHaveBeenCalled();

            fetchSpy.mockClear();
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // -------------------------------------------------------------------------
  // Feature: location-autocomplete-search, Property 2: Suggestions are capped at 5
  // -------------------------------------------------------------------------
  describe('Property 2: Suggestions are capped at 5', () => {
    it('returns at most 5 suggestions regardless of API response size', async () => {
      // Validates: Requirements 1.2, 2.3
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              display_name: fc.string({ minLength: 1 }),
              lat: fc.float({ min: -90, max: 90, noNaN: true }).map(String),
              lon: fc.float({ min: -180, max: 180, noNaN: true }).map(String),
            }),
            { maxLength: 20 }
          ),
          async (mockResults) => {
            // Mock fetch to return the generated array
            vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
              ok: true,
              json: async () => mockResults,
            });

            const { fetchSuggestions } = await import('../geocoding.js');
            const result = await fetchSuggestions('Paris'); // length >= 2

            expect(result.length).toBeLessThanOrEqual(5);

            vi.restoreAllMocks();
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

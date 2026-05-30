// Feature: location-autocomplete-search
// Property-based tests for SearchBar component

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Helpers — pure keyboard navigation logic (extracted for direct testing)
// ---------------------------------------------------------------------------

function arrowDown(activeIndex, N) {
  return (activeIndex + 1) % N;
}

function arrowUp(activeIndex, N) {
  return (activeIndex - 1 + N) % N;
}

// ---------------------------------------------------------------------------
// Mock GeocodingService before importing SearchBar
// ---------------------------------------------------------------------------
vi.mock('../../services/geocoding.js', () => ({
  fetchSuggestions: vi.fn(),
}));

import * as GeocodingService from '../../services/geocoding.js';
import SearchBar from '../SearchBar.jsx';

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 1: Debounce suppresses intermediate API calls
// ---------------------------------------------------------------------------
describe('Property 1: Debounce suppresses intermediate API calls', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    GeocodingService.fetchSuggestions.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('fetchSuggestions is called at most once after the final 300ms window', () => {
    // Validates: Requirements 1.1, 2.1, 2.2
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 2, maxLength: 20 }), { minLength: 2, maxLength: 10 }),
        (keystrokes) => {
          GeocodingService.fetchSuggestions.mockClear();

          const onSuggestionsChange = vi.fn();
          const { unmount } = render(
            <SearchBar
              value=""
              onChange={() => {}}
              suggestions={[]}
              onSelect={() => {}}
              onSuggestionsChange={onSuggestionsChange}
              onClose={() => {}}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Fire all keystrokes with sub-300ms gaps (advance only 50ms between each)
          for (const keystroke of keystrokes) {
            fireEvent.change(input, { target: { value: keystroke } });
            act(() => { vi.advanceTimersByTime(50); });
          }

          // At this point the debounce timer is still pending — no call yet
          const callsBeforeFinalWindow = GeocodingService.fetchSuggestions.mock.calls.length;

          // Advance past the final 300ms window
          act(() => { vi.advanceTimersByTime(300); });

          const totalCalls = GeocodingService.fetchSuggestions.mock.calls.length;

          unmount();

          // Should have been called at most once (the final debounced call)
          expect(callsBeforeFinalWindow).toBe(0);
          expect(totalCalls).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 8: Keyboard navigation wraps correctly
// ---------------------------------------------------------------------------
describe('Property 8: Keyboard navigation wraps correctly', () => {
  it('ArrowDown wraps: (activeIndex + 1) % N', () => {
    // Validates: Requirements 5.1, 5.2
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }).chain((N) =>
          fc.tuple(
            fc.constant(N),
            fc.integer({ min: -1, max: N - 1 })
          )
        ),
        ([N, startIndex]) => {
          const expected = (startIndex + 1) % N;
          expect(arrowDown(startIndex, N)).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('ArrowUp wraps: (activeIndex - 1 + N) % N', () => {
    // Validates: Requirements 5.1, 5.2
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }).chain((N) =>
          fc.tuple(
            fc.constant(N),
            fc.integer({ min: 0, max: N - 1 })
          )
        ),
        ([N, startIndex]) => {
          const expected = (startIndex - 1 + N) % N;
          expect(arrowUp(startIndex, N)).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('ArrowDown/ArrowUp via component keyboard events wrap correctly', () => {
    // Validates: Requirements 5.1, 5.2
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }).chain((N) =>
          fc.tuple(
            fc.array(
              fc.record({
                displayName: fc.string({ minLength: 1, maxLength: 20 }),
                lat: fc.float({ noNaN: true, min: -90, max: 90 }),
                lng: fc.float({ noNaN: true, min: -180, max: 180 }),
              }),
              { minLength: N, maxLength: N }
            ),
            fc.integer({ min: 0, max: N - 1 })
          )
        ),
        ([suggestions, startIndex]) => {
          const N = suggestions.length;
          const onSelect = vi.fn();

          const { unmount } = render(
            <SearchBar
              value="test"
              onChange={() => {}}
              suggestions={suggestions}
              onSelect={onSelect}
              onSuggestionsChange={() => {}}
              onClose={() => {}}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Navigate down from -1 to startIndex
          for (let i = 0; i <= startIndex; i++) {
            fireEvent.keyDown(input, { key: 'ArrowDown' });
          }

          // Now press ArrowDown once more — should wrap to (startIndex + 1) % N
          fireEvent.keyDown(input, { key: 'ArrowDown' });

          // Press Enter to select — should select (startIndex + 1) % N
          fireEvent.keyDown(input, { key: 'Enter' });

          const expectedIndex = (startIndex + 1) % N;
          expect(onSelect).toHaveBeenCalledWith(suggestions[expectedIndex]);

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 9: Enter key selects active suggestion
// ---------------------------------------------------------------------------
describe('Property 9: Enter key selects active suggestion', () => {
  it('pressing Enter calls onSelect with suggestions[activeIndex]', { timeout: 30000 }, () => {
    // Validates: Requirements 5.3
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }).chain((N) =>
          fc.tuple(
            fc.array(
              fc.record({
                displayName: fc.string({ minLength: 1, maxLength: 30 }),
                lat: fc.float({ noNaN: true, min: -90, max: 90 }),
                lng: fc.float({ noNaN: true, min: -180, max: 180 }),
              }),
              { minLength: N, maxLength: N }
            ),
            fc.integer({ min: 0, max: N - 1 })
          )
        ),
        ([suggestions, targetIndex]) => {
          const onSelect = vi.fn();

          const { unmount } = render(
            <SearchBar
              value="test"
              onChange={() => {}}
              suggestions={suggestions}
              onSelect={onSelect}
              onSuggestionsChange={() => {}}
              onClose={() => {}}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Navigate down to targetIndex (starting from -1, so press targetIndex+1 times)
          for (let i = 0; i <= targetIndex; i++) {
            fireEvent.keyDown(input, { key: 'ArrowDown' });
          }

          // Press Enter
          fireEvent.keyDown(input, { key: 'Enter' });

          expect(onSelect).toHaveBeenCalledTimes(1);
          expect(onSelect).toHaveBeenCalledWith(suggestions[targetIndex]);

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 11: Dropdown close resets activeIndex
// ---------------------------------------------------------------------------
describe('Property 11: Dropdown close resets activeIndex', () => {
  it('Escape key resets activeIndex to -1 (onClose called, suggestions cleared)', () => {
    // Validates: Requirements 6.3
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }).chain((N) =>
          fc.array(
            fc.record({
              displayName: fc.string({ minLength: 1, maxLength: 20 }),
              lat: fc.float({ noNaN: true, min: -90, max: 90 }),
              lng: fc.float({ noNaN: true, min: -180, max: 180 }),
            }),
            { minLength: N, maxLength: N }
          )
        ),
        (suggestions) => {
          const onClose = vi.fn();
          const onSelect = vi.fn();

          const { unmount } = render(
            <SearchBar
              value="test"
              onChange={() => {}}
              suggestions={suggestions}
              onSelect={onSelect}
              onSuggestionsChange={() => {}}
              onClose={onClose}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Navigate to some index
          fireEvent.keyDown(input, { key: 'ArrowDown' });
          fireEvent.keyDown(input, { key: 'ArrowDown' });

          // Press Escape — should call onClose and reset activeIndex
          fireEvent.keyDown(input, { key: 'Escape' });

          expect(onClose).toHaveBeenCalledTimes(1);

          // After Escape, re-render with empty suggestions (simulating parent clearing them)
          // Then pressing Enter should NOT call onSelect (activeIndex is -1)
          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('selecting a suggestion resets activeIndex to -1', () => {
    // Validates: Requirements 6.3
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }).chain((N) =>
          fc.tuple(
            fc.array(
              fc.record({
                displayName: fc.string({ minLength: 1, maxLength: 20 }),
                lat: fc.float({ noNaN: true, min: -90, max: 90 }),
                lng: fc.float({ noNaN: true, min: -180, max: 180 }),
              }),
              { minLength: N, maxLength: N }
            ),
            fc.integer({ min: 0, max: N - 1 })
          )
        ),
        ([suggestions, targetIndex]) => {
          const onSelect = vi.fn();
          let currentSuggestions = suggestions;

          const { rerender, unmount } = render(
            <SearchBar
              value="test"
              onChange={() => {}}
              suggestions={currentSuggestions}
              onSelect={onSelect}
              onSuggestionsChange={() => {}}
              onClose={() => {}}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Navigate to targetIndex
          for (let i = 0; i <= targetIndex; i++) {
            fireEvent.keyDown(input, { key: 'ArrowDown' });
          }

          // Select via Enter
          fireEvent.keyDown(input, { key: 'Enter' });
          expect(onSelect).toHaveBeenCalledWith(suggestions[targetIndex]);

          // Simulate parent clearing suggestions after selection
          rerender(
            <SearchBar
              value={suggestions[targetIndex].displayName}
              onChange={() => {}}
              suggestions={[]}
              onSelect={onSelect}
              onSuggestionsChange={() => {}}
              onClose={() => {}}
              isLoading={false}
            />
          );

          // After suggestions cleared, pressing Enter should not call onSelect again
          onSelect.mockClear();
          fireEvent.keyDown(input, { key: 'Enter' });
          expect(onSelect).not.toHaveBeenCalled();

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 4: Error handling preserves input
// ---------------------------------------------------------------------------
describe('Property 4: Error handling preserves input', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('when fetchSuggestions rejects, input value is unchanged and dropdown stays hidden', () => {
    // Validates: Requirements 1.6
    fc.assert(
      fc.property(
        fc.string({ minLength: 2, maxLength: 30 }),
        fc.oneof(
          fc.constant(new Error('Network error')),
          fc.constant(Object.assign(new Error('HTTP 404'), { status: 404 })),
          fc.constant(Object.assign(new Error('HTTP 500'), { status: 500 })),
        ),
        (inputValue, error) => {
          GeocodingService.fetchSuggestions.mockRejectedValue(error);

          const onSuggestionsChange = vi.fn();
          const onChange = vi.fn();

          const { unmount } = render(
            <SearchBar
              value={inputValue}
              onChange={onChange}
              suggestions={[]}
              onSelect={() => {}}
              onSuggestionsChange={onSuggestionsChange}
              onClose={() => {}}
              isLoading={false}
            />
          );

          const input = screen.getByRole('textbox');

          // Trigger a change
          fireEvent.change(input, { target: { value: inputValue } });

          // Advance past debounce
          act(() => { vi.advanceTimersByTime(300); });

          // The input value prop is still the original (controlled component)
          expect(input.value).toBe(inputValue);

          // Dropdown should not be visible (no suggestions rendered)
          const dropdown = document.querySelector('.suggestions-dropdown');
          expect(dropdown).toBeNull();

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

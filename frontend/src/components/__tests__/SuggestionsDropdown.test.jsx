import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import * as fc from 'fast-check';
import SuggestionsDropdown from '../SuggestionsDropdown.jsx';

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 5: Suggestion rendering includes required elements
// ---------------------------------------------------------------------------
describe('Property 5: Suggestion rendering includes required elements', () => {
  it('each rendered suggestion item contains 📍 and the displayName', () => {
    // Validates: Requirements 3.6
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            displayName: fc.string({ minLength: 1 }),
            lat: fc.float({ noNaN: true }),
            lng: fc.float({ noNaN: true }),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (suggestions) => {
          const { unmount } = render(
            <SuggestionsDropdown
              suggestions={suggestions}
              activeIndex={-1}
              onSelect={() => {}}
            />
          );

          suggestions.forEach((suggestion) => {
            // Each displayName should appear in the document
            const items = screen.getAllByText((content, element) => {
              return (
                element?.className?.includes('suggestion-item') &&
                element?.textContent?.includes('📍') &&
                element?.textContent?.includes(suggestion.displayName)
              );
            });
            expect(items.length).toBeGreaterThanOrEqual(1);
          });

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Feature: location-autocomplete-search, Property 10: Active index highlights correct item
// ---------------------------------------------------------------------------
describe('Property 10: Active index highlights correct item', () => {
  it('exactly one item has the suggestion-active class at the given activeIndex', () => {
    // Validates: Requirements 5.5
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            displayName: fc.string({ minLength: 1 }),
            lat: fc.float({ noNaN: true }),
            lng: fc.float({ noNaN: true }),
          }),
          { minLength: 1, maxLength: 10 }
        ).chain((suggestions) =>
          fc.tuple(
            fc.constant(suggestions),
            fc.integer({ min: 0, max: suggestions.length - 1 })
          )
        ),
        ([suggestions, activeIndex]) => {
          const { container, unmount } = render(
            <SuggestionsDropdown
              suggestions={suggestions}
              activeIndex={activeIndex}
              onSelect={() => {}}
            />
          );

          const activeItems = container.querySelectorAll('.suggestion-active');
          expect(activeItems.length).toBe(1);

          // Verify it's the correct item
          const allItems = container.querySelectorAll('.suggestion-item');
          expect(allItems[activeIndex].classList.contains('suggestion-active')).toBe(true);

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

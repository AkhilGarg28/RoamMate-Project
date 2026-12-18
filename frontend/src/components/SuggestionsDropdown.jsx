import { AnimatePresence, motion as Motion } from 'framer-motion';

/**
 * SuggestionsDropdown — pure presentational component.
 * Props:
 *   suggestions  {Array<{ displayName, lat, lng }>}
 *   activeIndex  {number}  — index of keyboard-highlighted item (-1 = none)
 *   onSelect     {Function} — called with the selected Suggestion object
 */
export default function SuggestionsDropdown({ suggestions, activeIndex, onSelect }) {
  return (
    <AnimatePresence>
      <Motion.div
        key="suggestions-dropdown"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{
          enter: { duration: 0.15 },
          exit: { duration: 0.1 },
          duration: 0.15,
        }}
        className="suggestions-dropdown"
      >
        <ul className="suggestions-list" role="listbox">
          {suggestions.length === 0 ? (
            <li className="suggestion-no-results" aria-disabled="true">
              No results found
            </li>
          ) : (
            suggestions.map((suggestion, index) => (
              <li
                key={`${suggestion.displayName}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`suggestion-item${index === activeIndex ? ' suggestion-active' : ''}`}
                onMouseDown={(e) => {
                  // Use mousedown to fire before blur on the input
                  e.preventDefault();
                  onSelect(suggestion);
                }}
              >
                <span className="suggestion-icon">📍</span>
                <span className="suggestion-text">{suggestion.displayName}</span>
              </li>
            ))
          )}
        </ul>
      </Motion.div>
    </AnimatePresence>
  );
}

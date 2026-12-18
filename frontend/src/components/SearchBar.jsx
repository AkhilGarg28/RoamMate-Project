import { useState, useRef, useEffect } from 'react';
import { Search } from 'lucide-react';
import * as GeocodingService from '../services/geocoding.js';
import SuggestionsDropdown from './SuggestionsDropdown.jsx';
import './SearchBar.css';

/**
 * SearchBar — search input with debounced autocomplete.
 *
 * Props:
 *   value               {string}   — controlled input value
 *   onChange            {Function} — called with new string on each keystroke
 *   suggestions         {Array}    — current suggestion list (managed by parent)
 *   onSelect            {Function} — called with a Suggestion object when user selects one
 *   onSuggestionsChange {Function} — called with fetched suggestions array after debounce
 *   onClose             {Function} — called when dropdown should close (Escape / click-outside)
 *   isLoading           {boolean}  — show spinner instead of Go button
 */
export default function SearchBar({
  value,
  onChange,
  suggestions,
  onSelect,
  onSuggestionsChange,
  onClose,
  isLoading,
}) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const [prevSuggestions, setPrevSuggestions] = useState(suggestions);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  // Reset activeIndex when dropdown closes (suggestions become empty)
  if (prevSuggestions !== suggestions) {
    setPrevSuggestions(suggestions);
    if (!suggestions || suggestions.length === 0) {
      setActiveIndex(-1);
    }
  }

  // Click-outside detection
  useEffect(() => {
    function handleMouseDown(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        onClose?.();
      }
    }
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [onClose]);

  function handleInputChange(e) {
    const query = e.target.value;
    onChange(query);

    // Clear any pending debounce
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.length < 2) {
      // Immediately clear suggestions for short input
      onSuggestionsChange?.([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const results = await GeocodingService.fetchSuggestions(query);
      onSuggestionsChange?.(results);
    }, 300);
  }

  function handleKeyDown(e) {
    const N = suggestions?.length ?? 0;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (N === 0) return;
      setActiveIndex((prev) => (prev + 1) % N);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (N === 0) return;
      setActiveIndex((prev) => (prev - 1 + N) % N);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < N) {
        handleSelect(suggestions[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      setActiveIndex(-1);
      onClose?.();
    }
  }

  function handleSelect(suggestion) {
    setActiveIndex(-1);
    onSelect?.(suggestion);
  }

  const showDropdown = suggestions && (suggestions.length > 0);

  return (
    <div className="search-bar-wrapper" ref={wrapperRef}>
      <div className="glass-search-bar">
        <Search size={16} strokeWidth={1.75} className="search-icon" aria-hidden="true" />
        <span className="search-prefix-label">Where to?</span>
        <span className="search-divider" aria-hidden="true" />
        <input
          type="text"
          placeholder="Destination • Dates • Guests • Budget"
          className="quick-search-input"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          autoComplete="off"
        />
        <button
          type="button"
          className="search-action-btn primary-gradient"
          disabled={isLoading}
          aria-label={isLoading ? 'Loading suggestions' : 'Search'}
        >
          {isLoading ? <span className="search-loading-spinner" /> : 'Go'}
        </button>
      </div>

      {showDropdown && (
        <SuggestionsDropdown
          suggestions={suggestions}
          activeIndex={activeIndex}
          onSelect={handleSelect}
        />
      )}
    </div>
  );
}

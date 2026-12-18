import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import {
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  MapPin,
  Plane,
  TrainFront,
  Car,
  Ship,
  Building2,
  Home,
  BedDouble,
  Tent,
  Backpack,
  Sparkles,
  Landmark,
  Utensils,
  Mountain,
} from 'lucide-react';
import { getLocalCurrencyInfoSync } from '../../utils/currency';
import './SidebarFilters.css';

const QUICK_CITIES = ['Agra', 'Mathura', 'Delhi', 'Alwar'];

const DURATION_PRESETS = [
  { label: '2–5 Days', range: [2, 5] },
  { label: '1 Week', range: [6, 9] },
  { label: '2+ Weeks', range: [14, 30] },
];

const TRIP_STRUCTURES = [
  { value: '', label: 'Any' },
  { value: 'Solo', label: 'Solo' },
  { value: 'Group Trip', label: 'Group Trip' },
  { value: 'Couples', label: 'Couples' },
  { value: 'Family', label: 'Family' },
  { value: 'Adventure', label: 'Adventure' },
];

const TRANSPORTS = [
  { value: 'Flight', label: 'Flight', icon: Plane },
  { value: 'Train', label: 'Train', icon: TrainFront },
  { value: 'Car', label: 'Car', icon: Car },
  { value: 'Cruise', label: 'Cruise', icon: Ship },
];

const ACCOMMODATIONS = [
  { value: 'Hotel', label: 'Hotel', icon: Building2 },
  { value: 'Airbnb', label: 'Airbnb', icon: Home },
  { value: 'Hostel', label: 'Hostel', icon: BedDouble },
  { value: 'Campsite', label: 'Campsite', icon: Tent },
];

const TRAVEL_STYLES = [
  { value: 'Backpacking', label: 'Backpacking', icon: Backpack },
  { value: 'Luxury', label: 'Luxury', icon: Sparkles },
  { value: 'City', label: 'City', icon: Landmark },
  { value: 'Foodie', label: 'Foodie', icon: Utensils },
  { value: 'Adventure', label: 'Adventure', icon: Mountain },
];

function AccordionSection({ title, count = 0, isOpen, onToggle, rightLabel = null, children }) {
  return (
    <div className="filter-accordion-block">
      <button
        type="button"
        className="accordion-header"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span className="accordion-title">
          {title}
          {count > 0 && <span className="section-badge">{count}</span>}
        </span>
        <span className="accordion-right">
          {rightLabel && <span className="accordion-meta-label tabular-nums">{rightLabel}</span>}
          <ChevronDown
            size={15}
            strokeWidth={1.75}
            className={`accordion-icon ${isOpen ? 'open' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <Motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="accordion-content">
              {children}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SidebarFilters({ filters, setFilters }) {
  const currencyInfo = getLocalCurrencyInfoSync();

  const ABS_MIN = 0;
  const ABS_MAX = currencyInfo.code === 'INR' ? 100000 : 2000;
  const stepValue = currencyInfo.code === 'INR' ? 500 : 50;

  const [sections, setSections] = useState({
    destination: true,
    budget: true,
    duration: true,
    transportation: true,
    accommodation: true,
    tripType: true,
    groupSize: true,
    timeline: false,
    travelStyle: false,
  });

  const [localBudget, setLocalBudget] = useState(filters.budget || [ABS_MIN, ABS_MAX]);
  const [minInput, setMinInput] = useState(localBudget[0].toString());
  const [maxInput, setMaxInput] = useState(localBudget[1].toString());

  const [localDuration, setLocalDuration] = useState(filters.duration || [1, 30]);
  const [localGroupSize, setLocalGroupSize] = useState(filters.groupSize || [1, 20]);
  const [localTripType, setLocalTripType] = useState(filters.tripType || '');
  const [localTravelStyle, setLocalTravelStyle] = useState(filters.travelStyle || '');
  const [localTransportation, setLocalTransportation] = useState(filters.transportation || '');
  const [localAccommodation, setLocalAccommodation] = useState(filters.accommodation || '');

  const [localDates, setLocalDates] = useState({
    startDate: filters.startDate || '',
    endDate: filters.endDate || '',
    preset: filters.preset || '',
  });
  const [showCustomDate, setShowCustomDate] = useState(filters.preset === 'Custom Dates');

  const [prevFilters, setPrevFilters] = useState(filters);
  if (prevFilters !== filters) {
    setPrevFilters(filters);
    if (!filters.budget || (filters.budget[0] === ABS_MIN && filters.budget[1] === ABS_MAX)) {
      setLocalBudget([ABS_MIN, ABS_MAX]);
      setMinInput(ABS_MIN.toString());
      setMaxInput(ABS_MAX.toString());
    }
    if (!filters.duration || (filters.duration[0] === 1 && filters.duration[1] === 30)) {
      setLocalDuration([1, 30]);
    }
    if (!filters.groupSize || (filters.groupSize[0] === 1 && filters.groupSize[1] === 20)) {
      setLocalGroupSize([1, 20]);
    }
    setLocalTripType(filters.tripType || '');
    setLocalTravelStyle(filters.travelStyle || '');
    setLocalTransportation(filters.transportation || '');
    setLocalAccommodation(filters.accommodation || '');
    setLocalDates({
      startDate: filters.startDate || '',
      endDate: filters.endDate || '',
      preset: filters.preset || '',
    });
    setShowCustomDate(filters.preset === 'Custom Dates');
  }

  const toggleSection = (sec) => {
    setSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const getActiveCount = () => {
    let count = 0;
    if (filters.destination) count++;
    if (filters.budget && (filters.budget[0] !== ABS_MIN || filters.budget[1] !== ABS_MAX)) count++;
    if (filters.duration && (filters.duration[0] !== 1 || filters.duration[1] !== 30)) count++;
    if (filters.tripType) count++;
    if (filters.startDate || filters.endDate) count++;
    if (filters.travelStyle) count++;
    if (filters.groupSize && (filters.groupSize[0] !== 1 || filters.groupSize[1] !== 20)) count++;
    if (filters.transportation) count++;
    if (filters.accommodation) count++;
    return count;
  };

  const activeCount = getActiveCount();

  const handleDestinationChange = (e) => {
    setFilters((prev) => ({ ...prev, destination: e.target.value }));
  };

  const handleQuickCityToggle = (city) => {
    const next = filters.destination?.toLowerCase() === city.toLowerCase() ? '' : city;
    setFilters((prev) => ({ ...prev, destination: next }));
  };

  const handleSliderChange = (vals) => {
    setLocalBudget(vals);
    setMinInput(vals[0].toString());
    setMaxInput(vals[1].toString());
    setFilters((prev) => ({ ...prev, budget: vals }));
  };

  const handleBudgetInputBlur = () => {
    const minSafe = Math.max(ABS_MIN, Math.min(parseInt(minInput, 10) || 0, ABS_MAX));
    const maxSafe = Math.max(minSafe, Math.min(parseInt(maxInput, 10) || ABS_MAX, ABS_MAX));
    const finalBudget = [minSafe, maxSafe];

    setMinInput(minSafe.toString());
    setMaxInput(maxSafe.toString());
    setLocalBudget(finalBudget);
    setFilters((prev) => ({ ...prev, budget: finalBudget }));
  };

  const handleDurationChange = (vals) => {
    setLocalDuration(vals);
    setFilters((prev) => ({ ...prev, duration: vals }));
  };

  const handleDurationPreset = (range) => {
    const isSame = localDuration[0] === range[0] && localDuration[1] === range[1];
    const nextRange = isSame ? [1, 30] : range;
    setLocalDuration(nextRange);
    setFilters((prev) => ({ ...prev, duration: nextRange }));
  };

  const handleGroupSizeChange = (vals) => {
    setLocalGroupSize(vals);
    setFilters((prev) => ({ ...prev, groupSize: vals }));
  };

  const handleTripTypeSelect = (type) => {
    setLocalTripType(type);
    setFilters((prev) => ({ ...prev, tripType: type }));
  };

  const handleTravelStyleSelect = (style) => {
    const selected = localTravelStyle === style ? '' : style;
    setLocalTravelStyle(selected);
    setFilters((prev) => ({ ...prev, travelStyle: selected }));
  };

  const handleTransportSelect = (transport) => {
    const selected = localTransportation === transport ? '' : transport;
    setLocalTransportation(selected);
    setFilters((prev) => ({ ...prev, transportation: selected }));
  };

  const handleAccommodationSelect = (accom) => {
    const selected = localAccommodation === accom ? '' : accom;
    setLocalAccommodation(selected);
    setFilters((prev) => ({ ...prev, accommodation: selected }));
  };

  const handlePresetSelect = (preset) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    let start = '';
    let end = '';

    if (preset === 'This Month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      setShowCustomDate(false);
    } else if (preset === 'This Summer') {
      start = `${currentYear}-06-01`;
      end = `${currentYear}-08-31`;
      setShowCustomDate(false);
    } else if (preset === 'This Winter') {
      start = `${currentYear}-12-01`;
      end = `${currentYear + 1}-02-28`;
      setShowCustomDate(false);
    } else if (preset === 'Custom Dates') {
      setShowCustomDate(true);
      start = localDates.startDate;
      end = localDates.endDate;
    }

    if (preset !== 'Custom Dates') {
      setFilters((prev) => ({ ...prev, startDate: start, endDate: end, preset }));
      setLocalDates({ startDate: start, endDate: end, preset });
    } else {
      setLocalDates({ startDate: start, endDate: end, preset });
    }
  };

  const handleCustomDateChange = (field, value) => {
    const newDates = { ...localDates, [field]: value };
    setLocalDates(newDates);
    setFilters((prev) => ({
      ...prev,
      startDate: newDates.startDate,
      endDate: newDates.endDate,
      preset: 'Custom Dates',
    }));
  };

  const clearAll = () => {
    setFilters({
      destination: '',
      budget: [ABS_MIN, ABS_MAX],
      duration: [1, 30],
      tripType: '',
      startDate: '',
      endDate: '',
      travelStyle: '',
      groupSize: [1, 20],
      transportation: '',
      accommodation: '',
      preset: '',
    });
    setLocalBudget([ABS_MIN, ABS_MAX]);
    setMinInput(ABS_MIN.toString());
    setMaxInput(ABS_MAX.toString());
    setLocalDuration([1, 30]);
    setLocalGroupSize([1, 20]);
    setLocalTripType('');
    setLocalTravelStyle('');
    setLocalTransportation('');
    setLocalAccommodation('');
    setLocalDates({ startDate: '', endDate: '', preset: '' });
    setShowCustomDate(false);
  };

  return (
    <aside className="sidebar-filters-container glass-panel" aria-label="Trip Filters">
      <div className="sidebar-filters-header">
        <div className="sidebar-header-title">
          <SlidersHorizontal size={16} strokeWidth={1.75} className="sidebar-header-icon" aria-hidden="true" />
          <h2>Filters</h2>
          {activeCount > 0 && <span className="filter-count-badge tabular-nums">{activeCount}</span>}
        </div>
        <button type="button" className="clear-all-btn" onClick={clearAll}>
          <RotateCcw size={12} strokeWidth={1.75} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="filters-sections-scrollable">
        {/* Destination */}
        <AccordionSection
          isOpen={sections.destination}
          onToggle={() => toggleSection('destination')}
          title="Destination"
          count={filters.destination ? 1 : 0}
        >
          <div className="filter-input-wrapper">
            <MapPin size={15} strokeWidth={1.75} className="input-icon-mini" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search city or region..."
              value={filters.destination}
              onChange={handleDestinationChange}
              className="filter-destination-input"
            />
          </div>
          <div className="quick-city-pills">
            {QUICK_CITIES.map((city) => {
              const isSelected = filters.destination?.toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  className={`quick-city-pill ${isSelected ? 'active' : ''}`}
                  onClick={() => handleQuickCityToggle(city)}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </AccordionSection>

        {/* Budget */}
        <AccordionSection
          isOpen={sections.budget}
          onToggle={() => toggleSection('budget')}
          title="Budget Range"
          count={filters.budget && (filters.budget[0] !== ABS_MIN || filters.budget[1] !== ABS_MAX) ? 1 : 0}
        >
          <div className="budget-pills-header">
            <span className="budget-pill-badge tabular-nums">
              {currencyInfo.symbol}{Number(localBudget[0]).toLocaleString()}
            </span>
            <span className="budget-pill-badge tabular-nums">
              {currencyInfo.symbol}{Number(localBudget[1]).toLocaleString()}
            </span>
          </div>

          <div className="budget-slider-stage">
            <svg
              className="budget-histogram-svg"
              viewBox="0 0 260 38"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="budgetCurveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0A84FF" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#0A84FF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path
                d="M0 37 C24 35, 42 18, 66 20 C90 22, 108 6, 134 9 C160 12, 178 24, 206 16 C228 10, 245 28, 260 37 L260 38 L0 38 Z"
                fill="url(#budgetCurveFill)"
              />
              <path
                d="M0 37 C24 35, 42 18, 66 20 C90 22, 108 6, 134 9 C160 12, 178 24, 206 16 C228 10, 245 28, 260 37"
                fill="none"
                stroke="rgba(10, 132, 255, 0.45)"
                strokeWidth="1.4"
              />
            </svg>
            <div className="rc-slider-wrapper-sidebar">
              <Slider
                range
                min={ABS_MIN}
                max={ABS_MAX}
                step={stepValue}
                value={localBudget}
                onChange={handleSliderChange}
                allowCross={false}
              />
            </div>
          </div>

          <div className="budget-inputs-row">
            <div className="b-input-container">
              <label>Min</label>
              <div className="cur-wrapper">
                <span>{currencyInfo.symbol}</span>
                <input
                  type="number"
                  className="tabular-nums"
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  onBlur={handleBudgetInputBlur}
                />
              </div>
            </div>
            <div className="b-separator">—</div>
            <div className="b-input-container">
              <label>Max</label>
              <div className="cur-wrapper">
                <span>{currencyInfo.symbol}</span>
                <input
                  type="number"
                  className="tabular-nums"
                  value={maxInput}
                  onChange={(e) => setMaxInput(e.target.value)}
                  onBlur={handleBudgetInputBlur}
                />
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Duration */}
        <AccordionSection
          isOpen={sections.duration}
          onToggle={() => toggleSection('duration')}
          title="Trip Duration"
          rightLabel={`${localDuration[0]}–${localDuration[1]} Nights`}
          count={filters.duration && (filters.duration[0] !== 1 || filters.duration[1] !== 30) ? 1 : 0}
        >
          <div className="duration-presets-row">
            {DURATION_PRESETS.map((preset) => {
              const active =
                localDuration[0] === preset.range[0] && localDuration[1] === preset.range[1];
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`duration-pill ${active ? 'active' : ''}`}
                  onClick={() => handleDurationPreset(preset.range)}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="rc-slider-wrapper-sidebar">
            <Slider
              range
              min={1}
              max={30}
              step={1}
              value={localDuration}
              onChange={handleDurationChange}
              allowCross={false}
            />
          </div>
          <div className="slider-range-labels tabular-nums">
            <span>{localDuration[0]} Night{localDuration[0] > 1 ? 's' : ''}</span>
            <span>{localDuration[1]} Nights</span>
          </div>
        </AccordionSection>

        {/* Transportation (Segmented Control) */}
        <AccordionSection
          isOpen={sections.transportation}
          onToggle={() => toggleSection('transportation')}
          title="Transportation"
          count={filters.transportation ? 1 : 0}
        >
          <div className="transport-segmented">
            {TRANSPORTS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={localTransportation === item.value}
                className={`transport-seg-btn ${localTransportation === item.value ? 'active' : ''}`}
                onClick={() => handleTransportSelect(item.value)}
              >
                <item.icon size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Accommodation (4-col Icon Cards) */}
        <AccordionSection
          isOpen={sections.accommodation}
          onToggle={() => toggleSection('accommodation')}
          title="Accommodation"
          count={filters.accommodation ? 1 : 0}
        >
          <div className="accommodation-grid">
            {ACCOMMODATIONS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={localAccommodation === item.value}
                className={`accom-card ${localAccommodation === item.value ? 'active' : ''}`}
                onClick={() => handleAccommodationSelect(item.value)}
              >
                <item.icon size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Trip Structure */}
        <AccordionSection
          isOpen={sections.tripType}
          onToggle={() => toggleSection('tripType')}
          title="Trip Structure"
          count={filters.tripType ? 1 : 0}
        >
          <div className="group-chips-container">
            {TRIP_STRUCTURES.map(({ value, label }) => (
              <button
                key={label}
                type="button"
                className={`g-chip ${localTripType === value ? 'active' : ''}`}
                onClick={() => handleTripTypeSelect(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Max Group Size */}
        <AccordionSection
          isOpen={sections.groupSize}
          onToggle={() => toggleSection('groupSize')}
          title="Max Group Size"
          rightLabel={`${localGroupSize[0]} - ${localGroupSize[1]} Members`}
          count={filters.groupSize && (filters.groupSize[0] !== 1 || filters.groupSize[1] !== 20) ? 1 : 0}
        >
          <div className="rc-slider-wrapper-sidebar">
            <Slider
              range
              min={1}
              max={20}
              step={1}
              value={localGroupSize}
              onChange={handleGroupSizeChange}
              allowCross={false}
            />
          </div>
        </AccordionSection>

        {/* Dates & Seasons */}
        <AccordionSection
          isOpen={sections.timeline}
          onToggle={() => toggleSection('timeline')}
          title="Dates & Seasons"
          count={filters.startDate || filters.endDate ? 1 : 0}
        >
          <div className="timeline-grid">
            {['This Month', 'This Summer', 'This Winter'].map((preset) => (
              <button
                key={preset}
                type="button"
                className={`t-preset-btn ${localDates.preset === preset ? 'active' : ''}`}
                onClick={() => handlePresetSelect(preset)}
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              className={`t-preset-btn ${showCustomDate ? 'active' : ''}`}
              onClick={() => handlePresetSelect('Custom Dates')}
            >
              Choose Dates
            </button>
          </div>

          <AnimatePresence>
            {showCustomDate && (
              <Motion.div
                className="custom-date-flyout"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div className="date-field">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={localDates.startDate}
                    onChange={(e) => handleCustomDateChange('startDate', e.target.value)}
                  />
                </div>
                <div className="date-field">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={localDates.endDate}
                    onChange={(e) => handleCustomDateChange('endDate', e.target.value)}
                  />
                </div>
              </Motion.div>
            )}
          </AnimatePresence>
        </AccordionSection>

        {/* Travel Style */}
        <AccordionSection
          isOpen={sections.travelStyle}
          onToggle={() => toggleSection('travelStyle')}
          title="Travel Style"
          count={filters.travelStyle ? 1 : 0}
        >
          <div className="group-chips-container">
            {TRAVEL_STYLES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`g-chip g-chip-icon ${localTravelStyle === item.value ? 'active' : ''}`}
                onClick={() => handleTravelStyleSelect(item.value)}
              >
                <item.icon size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </AccordionSection>
      </div>
    </aside>
  );
}

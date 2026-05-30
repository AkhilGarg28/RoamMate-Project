import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { getLocalCurrencyInfo } from '../../utils/currency';
import './SidebarFilters.css';

const TRAVEL_STYLES = ['🎒 Backpacking', '🏖️ Luxury', '🏙️ City', '🍜 Foodie', '⛰️ Adventure'];
const TRANSPORTS = ['✈️ Flight', '🚊 Train', '🚗 Car', '🚢 Cruise'];
const ACCOMMODATIONS = ['🏨 Hotel', '🛖 Hostel', '🏡 Airbnb', '⛺ Campsite'];

export default function SidebarFilters({ filters, setFilters }) {
  const currencyInfo = getLocalCurrencyInfo();
  
  const ABS_MIN = 0;
  const ABS_MAX = currencyInfo.code === 'INR' ? 100000 : 2000;
  const stepValue = currencyInfo.code === 'INR' ? 500 : 50;

  // Accordion Expand/Collapse States
  const [sections, setSections] = useState({
    destination: true,
    budget: true,
    duration: false,
    tripType: true,
    timeline: false,
    travelStyle: false,
    groupSize: false,
    transportation: false,
    accommodation: false
  });

  // Local Filter States (syncs to global filters state)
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
    preset: filters.preset || '' 
  });
  const [showCustomDate, setShowCustomDate] = useState(filters.preset === 'Custom Dates');

  // Sync back local states if filters are reset from parent
  useEffect(() => {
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
      preset: filters.preset || ''
    });
    setShowCustomDate(filters.preset === 'Custom Dates');
  }, [filters, ABS_MAX]);

  const toggleSection = (sec) => {
    setSections(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  // --- Filter Count logic ---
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

  // --- Handlers ---
  const handleDestinationChange = (e) => {
    setFilters(prev => ({ ...prev, destination: e.target.value }));
  };

  const handleSliderChange = (vals) => {
    setLocalBudget(vals);
    setMinInput(vals[0].toString());
    setMaxInput(vals[1].toString());
    setFilters(prev => ({ ...prev, budget: vals }));
  };

  const handleBudgetInputBlur = () => {
    const minSafe = Math.max(ABS_MIN, Math.min(parseInt(minInput) || 0, ABS_MAX));
    const maxSafe = Math.max(minSafe, Math.min(parseInt(maxInput) || ABS_MAX, ABS_MAX));
    const finalBudget = [minSafe, maxSafe];
    
    setMinInput(minSafe.toString());
    setMaxInput(maxSafe.toString());
    setLocalBudget(finalBudget);
    setFilters(prev => ({ ...prev, budget: finalBudget }));
  };

  const handleDurationChange = (vals) => {
    setLocalDuration(vals);
    setFilters(prev => ({ ...prev, duration: vals }));
  };

  const handleGroupSizeChange = (vals) => {
    setLocalGroupSize(vals);
    setFilters(prev => ({ ...prev, groupSize: vals }));
  };

  const handleTripTypeSelect = (type) => {
    setLocalTripType(type);
    setFilters(prev => ({ ...prev, tripType: type }));
  };

  const handleTravelStyleSelect = (style) => {
    const selected = localTravelStyle === style ? '' : style;
    setLocalTravelStyle(selected);
    setFilters(prev => ({ ...prev, travelStyle: selected }));
  };

  const handleTransportSelect = (transport) => {
    const selected = localTransportation === transport ? '' : transport;
    setLocalTransportation(selected);
    setFilters(prev => ({ ...prev, transportation: selected }));
  };

  const handleAccommodationSelect = (accom) => {
    const selected = localAccommodation === accom ? '' : accom;
    setLocalAccommodation(selected);
    setFilters(prev => ({ ...prev, accommodation: selected }));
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
      setFilters(prev => ({ ...prev, startDate: start, endDate: end, preset }));
      setLocalDates({ startDate: start, endDate: end, preset });
    } else {
      setLocalDates({ startDate: start, endDate: end, preset });
    }
  };

  const handleCustomDateChange = (field, value) => {
    const newDates = { ...localDates, [field]: value };
    setLocalDates(newDates);
    setFilters(prev => ({ ...prev, startDate: newDates.startDate, endDate: newDates.endDate, preset: 'Custom Dates' }));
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
      preset: ''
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

  // Section Accordion Component Helper
  const AccordionSection = ({ id, title, count = 0, children }) => {
    const isOpen = sections[id];
    return (
      <div className="filter-accordion-block">
        <button 
          type="button" 
          className="accordion-header" 
          onClick={() => toggleSection(id)}
        >
          <span className="accordion-title">
            {title}
            {count > 0 && <span className="section-badge">{count}</span>}
          </span>
          <span className={`material-symbols-outlined accordion-icon ${isOpen ? 'open' : ''}`}>
            expand_more
          </span>
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              style={{ overflow: 'hidden' }}
            >
              <div className="accordion-content">
                {children}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="sidebar-filters-container glass-panel">
      
      <div className="sidebar-filters-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h2>Filters</h2>
          {activeCount > 0 && <span className="filter-count-badge">{activeCount}</span>}
        </div>
        <button type="button" className="clear-all-btn" onClick={clearAll}>Reset Filters</button>
      </div>

      <div className="filters-sections-scrollable">
        {/* Destination */}
        <AccordionSection 
          id="destination" 
          title="Destination" 
          count={filters.destination ? 1 : 0}
        >
          <div className="filter-input-wrapper">
            <span className="material-symbols-outlined input-icon-mini">location_on</span>
            <input 
              type="text" 
              placeholder="Search country or city..." 
              value={filters.destination} 
              onChange={handleDestinationChange}
              className="filter-destination-input"
            />
          </div>
        </AccordionSection>

        {/* Budget */}
        <AccordionSection 
          id="budget" 
          title="Budget Range"
          count={filters.budget && (filters.budget[0] !== ABS_MIN || filters.budget[1] !== ABS_MAX) ? 1 : 0}
        >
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
          <div className="budget-inputs-row">
            <div className="b-input-container">
              <label>Min</label>
              <div className="cur-wrapper">
                <span>{currencyInfo.symbol}</span>
                <input 
                  type="number" 
                  value={minInput} 
                  onChange={e => setMinInput(e.target.value)} 
                  onBlur={handleBudgetInputBlur}
                />
              </div>
            </div>
            <div className="b-separator">-</div>
            <div className="b-input-container">
              <label>Max</label>
              <div className="cur-wrapper">
                <span>{currencyInfo.symbol}</span>
                <input 
                  type="number" 
                  value={maxInput} 
                  onChange={e => setMaxInput(e.target.value)}
                  onBlur={handleBudgetInputBlur}
                />
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Duration */}
        <AccordionSection 
          id="duration" 
          title="Trip Duration"
          count={filters.duration && (filters.duration[0] !== 1 || filters.duration[1] !== 30) ? 1 : 0}
        >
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
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--lp-text-secondary)' }}>
            <span>{localDuration[0]} Night{localDuration[0] > 1 ? 's' : ''}</span>
            <span>{localDuration[1]} Nights</span>
          </div>
        </AccordionSection>

        {/* Group Type */}
        <AccordionSection 
          id="tripType" 
          title="Trip Structure"
          count={filters.tripType ? 1 : 0}
        >
          <div className="group-chips-container">
            {['', 'Solo', 'Group'].map((type) => (
              <button 
                key={type}
                type="button"
                className={`g-chip ${localTripType === type ? 'active' : ''}`}
                onClick={() => handleTripTypeSelect(type)}
              >
                {type === '' ? 'Any Structure' : type}
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Timeline */}
        <AccordionSection 
          id="timeline" 
          title="Dates & Seasons"
          count={filters.startDate || filters.endDate ? 1 : 0}
        >
          <div className="timeline-grid">
            <button 
              type="button"
              className={`t-preset-btn ${localDates.preset === 'This Month' ? 'active' : ''}`} 
              onClick={() => handlePresetSelect('This Month')}
            >
              This Month
            </button>
            <button 
              type="button"
              className={`t-preset-btn ${localDates.preset === 'This Summer' ? 'active' : ''}`} 
              onClick={() => handlePresetSelect('This Summer')}
            >
              This Summer
            </button>
            <button 
              type="button"
              className={`t-preset-btn ${localDates.preset === 'This Winter' ? 'active' : ''}`} 
              onClick={() => handlePresetSelect('This Winter')}
            >
              This Winter
            </button>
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
              <motion.div 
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
              </motion.div>
            )}
          </AnimatePresence>
        </AccordionSection>

        {/* Travel Style */}
        <AccordionSection 
          id="travelStyle" 
          title="Travel Style"
          count={filters.travelStyle ? 1 : 0}
        >
          <div className="group-chips-container">
            {TRAVEL_STYLES.map((style) => (
              <button 
                key={style}
                type="button"
                className={`g-chip ${localTravelStyle === style ? 'active' : ''}`}
                onClick={() => handleTravelStyleSelect(style)}
              >
                {style}
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Group Size */}
        <AccordionSection 
          id="groupSize" 
          title="Max Group Size"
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
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--lp-text-secondary)' }}>
            <span>{localGroupSize[0]} Member{localGroupSize[0] > 1 ? 's' : ''}</span>
            <span>{localGroupSize[1]} Members</span>
          </div>
        </AccordionSection>

        {/* Transportation */}
        <AccordionSection 
          id="transportation" 
          title="Transportation"
          count={filters.transportation ? 1 : 0}
        >
          <div className="group-chips-container">
            {TRANSPORTS.map((transport) => (
              <button 
                key={transport}
                type="button"
                className={`g-chip ${localTransportation === transport ? 'active' : ''}`}
                onClick={() => handleTransportSelect(transport)}
              >
                {transport}
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Accommodation */}
        <AccordionSection 
          id="accommodation" 
          title="Accommodation"
          count={filters.accommodation ? 1 : 0}
        >
          <div className="group-chips-container">
            {ACCOMMODATIONS.map((accom) => (
              <button 
                key={accom}
                type="button"
                className={`g-chip ${localAccommodation === accom ? 'active' : ''}`}
                onClick={() => handleAccommodationSelect(accom)}
              >
                {accom}
              </button>
            ))}
          </div>
        </AccordionSection>
      </div>

    </div>
  );
}

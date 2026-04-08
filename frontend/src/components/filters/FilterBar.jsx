import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { getLocalCurrencyInfo, formatBudget } from '../../utils/currency';
import './FilterBar.css';

export default function FilterBar({ filters, setFilters }) {
  const [activeDropdown, setActiveDropdown] = useState(null);
  const containerRef = useRef(null);

  const currencyInfo = getLocalCurrencyInfo();
  // Ensure strict min max bounds
  const ABS_MIN = 0;
  const ABS_MAX = currencyInfo.code === 'INR' ? 100000 : 2000;
  const stepValue = currencyInfo.code === 'INR' ? 500 : 50;

  // BUDGET STATE
  const [localBudget, setLocalBudget] = useState(filters.budget || [ABS_MIN, ABS_MAX]);
  // Use string inputs for real-time typing
  const [minInput, setMinInput] = useState(localBudget[0].toString());
  const [maxInput, setMaxInput] = useState(localBudget[1].toString());

  // TRIP TYPE STATE
  const [localTripType, setLocalTripType] = useState(filters.tripType || '');
  
  // DATES STATE
  const [localDates, setLocalDates] = useState({
    startDate: filters.startDate || '',
    endDate: filters.endDate || '',
    preset: filters.preset || '' 
  });
  const [showCustomDate, setShowCustomDate] = useState(filters.preset === 'Custom Dates');

  // Sync props to local on open
  useEffect(() => {
    if (activeDropdown === 'budget') {
      const b = filters.budget || [ABS_MIN, ABS_MAX];
      setLocalBudget(b);
      setMinInput(b[0].toString());
      setMaxInput(b[1].toString());
    }
    if (activeDropdown === 'group') setLocalTripType(filters.tripType || '');
    if (activeDropdown === 'dates') {
      setLocalDates({ 
        startDate: filters.startDate, 
        endDate: filters.endDate,
        preset: filters.preset || ''
      });
      setShowCustomDate(filters.preset === 'Custom Dates');
    }
  }, [activeDropdown]);

  // Click outside modal to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (name) => {
    setActiveDropdown((prev) => (prev === name ? null : name));
  };

  // --- Budget Handlers ---
  const handleSliderChange = (vals) => {
    setLocalBudget(vals);
    setMinInput(vals[0].toString());
    setMaxInput(vals[1].toString());
  };

  const handleMinInputChange = (e) => {
    setMinInput(e.target.value);
    const val = parseInt(e.target.value) || 0;
    // Don't clamp strictly until blur to allow erasing zero, but map valid to slider
    if (val >= ABS_MIN && val <= localBudget[1]) {
      setLocalBudget([val, localBudget[1]]);
    }
  };

  const handleMaxInputChange = (e) => {
    setMaxInput(e.target.value);
    const val = parseInt(e.target.value) || 0;
    if (val >= localBudget[0] && val <= ABS_MAX) {
      setLocalBudget([localBudget[0], val]);
    }
  };

  const applyBudget = () => {
    // strict clamp
    const minSafe = Math.max(ABS_MIN, Math.min(parseInt(minInput)||0, ABS_MAX));
    const maxSafe = Math.max(minSafe, Math.min(parseInt(maxInput)||ABS_MAX, ABS_MAX));
    const finalBudget = [minSafe, maxSafe];
    
    setFilters({ ...filters, budget: finalBudget });
    setActiveDropdown(null);
  };

  const clearBudget = () => {
    const defaultBudget = [ABS_MIN, ABS_MAX];
    setLocalBudget(defaultBudget);
    setMinInput(ABS_MIN.toString());
    setMaxInput(ABS_MAX.toString());
    setFilters({ ...filters, budget: defaultBudget });
    setActiveDropdown(null);
  };

  // --- Group Handlers ---
  const applyGroup = () => {
    setFilters({ ...filters, tripType: localTripType });
    setActiveDropdown(null);
  };

  const clearGroup = () => {
    setLocalTripType('');
    setFilters({ ...filters, tripType: '' });
    setActiveDropdown(null);
  };

  // --- Dates Handlers ---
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
      end = `${currentYear+1}-02-28`;
      setShowCustomDate(false);
    } else if (preset === 'Custom Dates') {
      setShowCustomDate(true);
      start = localDates.startDate;
      end = localDates.endDate;
    }
    
    // Auto-apply logic if it's a preset
    if (preset !== 'Custom Dates') {
       setFilters({ ...filters, startDate: start, endDate: end, preset });
       setActiveDropdown(null);
    } else {
       setLocalDates({ startDate: start, endDate: end, preset });
    }
  };

  const applyDates = () => {
    setFilters({ ...filters, startDate: localDates.startDate, endDate: localDates.endDate, preset: 'Custom Dates' });
    setActiveDropdown(null);
  };

  const clearDates = () => {
    setLocalDates({ startDate: '', endDate: '', preset: '' });
    setFilters({ ...filters, startDate: '', endDate: '', preset: '' });
    setActiveDropdown(null);
  };

  // --- Displays ---
  const budgetDisplay = filters.budget && (filters.budget[0] > ABS_MIN || filters.budget[1] < ABS_MAX)
    ? `${currencyInfo.symbol}${filters.budget[0]} - ${currencyInfo.symbol}${filters.budget[1]}`
    : 'Budget';
    
  const groupDisplay = filters.tripType ? filters.tripType : 'Any Type';
  let dateDisplay = 'Timeline';
  if (filters.preset && filters.preset !== 'Custom Dates') {
    dateDisplay = filters.preset;
  } else if (filters.startDate || filters.endDate) {
    if (filters.startDate && filters.endDate) dateDisplay = `${filters.startDate} .. ${filters.endDate}`;
    else if (filters.startDate) dateDisplay = `From ${filters.startDate}`;
    else dateDisplay = `Until ${filters.endDate}`;
  }

  return (
    <div className="filter-bar-container" ref={containerRef}>
      
      {/* ====== BUDGET PILL ====== */}
      <div className="filter-pill">
        <button 
          className={`pill-btn ${activeDropdown === 'budget' || budgetDisplay !== 'Budget' ? 'active' : ''}`}
          onClick={() => toggleDropdown('budget')}
        >
          {budgetDisplay}
          <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>expand_more</span>
        </button>
        
        <AnimatePresence>
          {activeDropdown === 'budget' && (
            <motion.div 
              className="filter-dropdown"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="dropdown-header">Price range ({currencyInfo.code})</div>
              
              <div className="rc-slider-wrapper" style={{ margin: '2rem 0' }}>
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

              <div className="budget-display">
                <div className="budget-input-box">
                  <label>Minimum</label>
                  <div className="currency-input-wrap">
                    <span className="currency-symbol">{currencyInfo.symbol}</span>
                    <input type="number" value={minInput} onChange={handleMinInputChange} min={ABS_MIN} max={localBudget[1]} />
                  </div>
                </div>
                <div style={{ color: 'var(--lp-text-secondary)', marginTop: '1.5rem' }}>-</div>
                <div className="budget-input-box">
                  <label>Maximum</label>
                  <div className="currency-input-wrap">
                    <span className="currency-symbol">{currencyInfo.symbol}</span>
                    <input type="number" value={maxInput} onChange={handleMaxInputChange} min={localBudget[0]} max={ABS_MAX} />
                  </div>
                </div>
              </div>
              
              <div className="dropdown-footer">
                <button className="btn-clear" onClick={clearBudget}>Clear</button>
                <button className="btn-apply" onClick={applyBudget}>Apply</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ====== GROUP TYPE PILL ====== */}
      <div className="filter-pill">
        <button 
          className={`pill-btn ${activeDropdown === 'group' || filters.tripType ? 'active' : ''}`}
          onClick={() => toggleDropdown('group')}
        >
          {groupDisplay}
          <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>expand_more</span>
        </button>
        
        <AnimatePresence>
          {activeDropdown === 'group' && (
            <motion.div 
              className="filter-dropdown" style={{ minWidth: '320px' }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="dropdown-header">Trip type</div>
              
              <div className="group-options">
                <div className={`group-option ${localTripType === '' ? 'selected' : ''}`} onClick={() => setLocalTripType('')}>
                   <div className="group-text">
                     <h4>Any type</h4>
                     <p>Both solo adventurers and group expeditions</p>
                   </div>
                </div>
                <div className={`group-option ${localTripType === 'Solo' ? 'selected' : ''}`} onClick={() => setLocalTripType('Solo')}>
                   <div className="group-icon">👤</div>
                   <div className="group-text">
                     <h4>Solo</h4>
                     <p>Find individuals looking for a travel buddy</p>
                   </div>
                </div>
                <div className={`group-option ${localTripType === 'Group' ? 'selected' : ''}`} onClick={() => setLocalTripType('Group')}>
                   <div className="group-icon">👥</div>
                   <div className="group-text">
                     <h4>Group</h4>
                     <p>Join an existing organized group trip</p>
                   </div>
                </div>
              </div>

              <div className="dropdown-footer">
                <button className="btn-clear" onClick={clearGroup}>Clear</button>
                <button className="btn-apply" onClick={applyGroup}>Apply</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ====== TIMELINE PILL ====== */}
      <div className="filter-pill">
        <button 
          className={`pill-btn ${activeDropdown === 'dates' || dateDisplay !== 'Timeline' ? 'active' : ''}`}
          onClick={() => toggleDropdown('dates')}
        >
          {dateDisplay}
          <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>expand_more</span>
        </button>
        
        <AnimatePresence>
          {activeDropdown === 'dates' && (
            <motion.div 
              className="filter-dropdown" style={{ minWidth: '360px' }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="dropdown-header">Timeline</div>
              
              <div className="preset-grid">
                <button className={`preset-btn ${localDates.preset === 'This Month' ? 'active' : ''}`} onClick={() => handlePresetSelect('This Month')}>This Month</button>
                <button className={`preset-btn ${localDates.preset === 'This Summer' ? 'active' : ''}`} onClick={() => handlePresetSelect('This Summer')}>This Summer</button>
                <button className={`preset-btn ${localDates.preset === 'This Winter' ? 'active' : ''}`} onClick={() => handlePresetSelect('This Winter')}>This Winter</button>
                <button className={`preset-btn ${showCustomDate ? 'active' : ''}`} onClick={() => handlePresetSelect('Custom Dates')}>Choose Date</button>
              </div>

              {showCustomDate && (
                <motion.div 
                  className="date-selector-container"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  <div className="date-picker-row">
                      <label>Start Date</label>
                      <input 
                        type="date"
                        value={localDates.startDate}
                        onChange={(e) => setLocalDates({...localDates, startDate: e.target.value})}
                      />
                  </div>
                  <div className="date-picker-row">
                      <label>End Date</label>
                      <input 
                        type="date"
                        value={localDates.endDate}
                        onChange={(e) => setLocalDates({...localDates, endDate: e.target.value})}
                      />
                  </div>
                </motion.div>
              )}

              <div className="dropdown-footer">
                <button className="btn-clear" onClick={clearDates}>Clear</button>
                <button className="btn-apply" onClick={applyDates}>Apply</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}

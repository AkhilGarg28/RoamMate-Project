import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { getLocalCurrencyInfo } from '../../utils/currency';
import './SidebarFilters.css';

export default function SidebarFilters({ filters, setFilters }) {
  const currencyInfo = getLocalCurrencyInfo();
  // Ensure strict min max bounds
  const ABS_MIN = 0;
  const ABS_MAX = currencyInfo.code === 'INR' ? 100000 : 2000;
  const stepValue = currencyInfo.code === 'INR' ? 500 : 50;

  // BUDGET LOCAL STATE
  const [localBudget, setLocalBudget] = useState(filters.budget || [ABS_MIN, ABS_MAX]);
  const [minInput, setMinInput] = useState(localBudget[0].toString());
  const [maxInput, setMaxInput] = useState(localBudget[1].toString());

  // TRIP TYPE STATE
  const [localTripType, setLocalTripType] = useState(filters.tripType || '');
  
  // DATES LOCAL STATE
  const [localDates, setLocalDates] = useState({
    startDate: filters.startDate || '',
    endDate: filters.endDate || '',
    preset: filters.preset || '' 
  });
  const [showCustomDate, setShowCustomDate] = useState(filters.preset === 'Custom Dates');

  // Prop sync when filters are cleared globally
  useEffect(() => {
    if (!filters.budget || filters.budget[1] === ABS_MAX && filters.budget[0] === ABS_MIN) {
       setLocalBudget([ABS_MIN, ABS_MAX]);
       setMinInput(ABS_MIN.toString());
       setMaxInput(ABS_MAX.toString());
    }
  }, [filters.budget, ABS_MAX]);

  // --- Budget Handlers ---
  const handleSliderChange = (vals) => {
    setLocalBudget(vals);
    setMinInput(vals[0].toString());
    setMaxInput(vals[1].toString());
    
    // Automatically apply (debounce could be added, but sliders usually feel best when live or on blur)
    setFilters(prev => ({ ...prev, budget: vals }));
  };

  const handleMinInputChange = (e) => {
    setMinInput(e.target.value);
  };
  
  const handleMaxInputChange = (e) => {
    setMaxInput(e.target.value);
  };

  const handleBudgetInputBlur = () => {
    const minSafe = Math.max(ABS_MIN, Math.min(parseInt(minInput)||0, ABS_MAX));
    const maxSafe = Math.max(minSafe, Math.min(parseInt(maxInput)||ABS_MAX, ABS_MAX));
    const finalBudget = [minSafe, maxSafe];
    
    setMinInput(minSafe.toString());
    setMaxInput(maxSafe.toString());
    setLocalBudget(finalBudget);
    setFilters(prev => ({ ...prev, budget: finalBudget }));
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
  
  // --- Group Handlers ---
  const handleGroupSelect = (type) => {
     setLocalTripType(type);
     setFilters(prev => ({ ...prev, tripType: type }));
  };

  const clearAll = () => {
     setFilters({
        budget: [ABS_MIN, ABS_MAX],
        tripType: '',
        startDate: '',
        endDate: '',
        preset: ''
     });
     setLocalTripType('');
     setShowCustomDate(false);
     setLocalDates({ startDate: '', endDate: '', preset: '' });
  };

  return (
    <div className="sidebar-filters-container glass-panel scrollable-hidden">
      
      <div className="sidebar-filters-header">
         <h2>Filters</h2>
         <button className="clear-all-btn" onClick={clearAll}>Clear All</button>
      </div>

      <div className="filter-block">
         <h3>Budget Range</h3>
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
                   onChange={handleMinInputChange} 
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
                   onChange={handleMaxInputChange}
                   onBlur={handleBudgetInputBlur}
                 />
               </div>
            </div>
         </div>
      </div>

      <div className="filter-block">
         <h3>Group Type</h3>
         <div className="group-chips-container">
            <button 
               className={`g-chip ${localTripType === '' ? 'active' : ''}`}
               onClick={() => handleGroupSelect('')}
            >
               Any Type
            </button>
            <button 
               className={`g-chip ${localTripType === 'Solo' ? 'active' : ''}`}
               onClick={() => handleGroupSelect('Solo')}
            >
               Solo
            </button>
            <button 
               className={`g-chip ${localTripType === 'Group' ? 'active' : ''}`}
               onClick={() => handleGroupSelect('Group')}
            >
               Group
            </button>
         </div>
      </div>

      <div className="filter-block">
         <h3>Timeline</h3>
         <div className="timeline-grid">
            <button 
               className={`t-preset-btn ${localDates.preset === 'This Month' ? 'active' : ''}`} 
               onClick={() => handlePresetSelect('This Month')}
            >
               This Month
            </button>
            <button 
               className={`t-preset-btn ${localDates.preset === 'This Summer' ? 'active' : ''}`} 
               onClick={() => handlePresetSelect('This Summer')}
            >
               This Summer
            </button>
            <button 
               className={`t-preset-btn ${localDates.preset === 'This Winter' ? 'active' : ''}`} 
               onClick={() => handlePresetSelect('This Winter')}
            >
               This Winter
            </button>
            <button 
               className={`t-preset-btn ${showCustomDate ? 'active' : ''}`} 
               onClick={() => handlePresetSelect('Custom Dates')}
            >
               Choose Date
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
      </div>

    </div>
  );
}

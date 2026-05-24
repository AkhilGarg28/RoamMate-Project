/**
 * Gets the localized currency information based on user location.
 * Uses multiple detection methods:
 * 1. Browser geolocation API (if available and permitted)
 * 2. Timezone detection as fallback
 * 3. Defaults to INR for India, USD for others
 * 
 * @returns {Promise<{symbol: string, code: string, formatting: object}>} Currency information
 */
export const getLocalCurrencyInfo = async () => {
  try {
    // Try geolocation API first (most accurate)
    if (navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 5000,
            maximumAge: 300000 // Cache for 5 minutes
          });
        });
        
        // Approximate India's geographic bounds
        const { latitude, longitude } = position.coords;
        const isInIndia = (
          latitude >= 8.0 && latitude <= 37.0 &&
          longitude >= 68.0 && longitude <= 97.0
        );
        
        if (isInIndia) {
          return { 
            symbol: '₹', 
            code: 'INR',
            formatting: { locale: 'en-IN', currency: 'INR' }
          };
        }
      } catch (geoError) {
        console.warn('Geolocation failed, trying timezone detection:', geoError.message);
      }
    }
    
    // Fallback to timezone detection
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === 'Asia/Calcutta' || timeZone === 'Asia/Kolkata') {
      return { 
        symbol: '₹', 
        code: 'INR',
        formatting: { locale: 'en-IN', currency: 'INR' }
      };
    }
  } catch (e) {
    console.warn('Currency detection failed, defaulting to USD:', e);
  }
  
  // Default to USD for all other cases
  return { 
    symbol: '$', 
    code: 'USD',
    formatting: { locale: 'en-US', currency: 'USD' }
  };
};

/**
 * Synchronous version of getLocalCurrencyInfo for immediate use.
 * Uses only timezone detection (no geolocation).
 * 
 * @returns {{symbol: string, code: string, formatting: object}} Currency information
 */
export const getLocalCurrencyInfoSync = () => {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === 'Asia/Calcutta' || timeZone === 'Asia/Kolkata') {
      return { 
        symbol: '₹', 
        code: 'INR',
        formatting: { locale: 'en-IN', currency: 'INR' }
      };
    }
  } catch (e) {
    console.warn('Timezone detection failed, defaulting to USD:', e);
  }
  
  return { 
    symbol: '$', 
    code: 'USD',
    formatting: { locale: 'en-US', currency: 'USD' }
  };
};

/**
 * Formats a budget amount with the proper currency symbol and thousand separators.
 * 
 * @param {number} amount - The amount to format
 * @param {string} currencyCode - Currency code ('INR' or 'USD')
 * @returns {string} Formatted budget string (e.g., "₹10,000" or "$10,000")
 */
export const formatBudget = (amount, currencyCode = 'USD') => {
  const symbol = currencyCode === 'INR' ? '₹' : '$';
  const locale = currencyCode === 'INR' ? 'en-IN' : 'en-US';
  
  // Using toLocaleString to add proper thousand separators
  const formattedAmount = Number(amount).toLocaleString(locale);
  
  return `${symbol}${formattedAmount}`;
};

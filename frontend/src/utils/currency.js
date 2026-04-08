/**
 * Gets the localized currency symbol based on user's timezone or locale.
 * Returns ₹ for India, and $ for all other countries.
 */
export const getLocalCurrencyInfo = () => {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === 'Asia/Calcutta' || timeZone === 'Asia/Kolkata') {
      return { symbol: '₹', code: 'INR' };
    }
  } catch (e) {
    console.warn("Timezone detection failed, defaulting to USD", e);
  }
  return { symbol: '$', code: 'USD' };
};

/**
 * Helper to format a budget value with the correct local currency symbol.
 */
export const formatBudget = (value) => {
  const { symbol } = getLocalCurrencyInfo();
  // Using toLocaleString to add commas
  return `${symbol}${Number(value).toLocaleString()}`;
};

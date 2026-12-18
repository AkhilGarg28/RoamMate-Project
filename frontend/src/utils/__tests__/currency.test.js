import { describe, it, expect, vi } from 'vitest';
import { getLocalCurrencyInfo, getLocalCurrencyInfoSync, formatBudget } from '../currency.js';

describe('Currency Utility Functions', () => {
  describe('getLocalCurrencyInfoSync', () => {
    it('should return INR for Asia/Kolkata timezone', () => {
      // Mock Intl.DateTimeFormat to return Indian timezone
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => ({
        resolvedOptions: () => ({ timeZone: 'Asia/Kolkata' })
      }));

      const result = getLocalCurrencyInfoSync();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');
      expect(result.formatting.locale).toBe('en-IN');
      expect(result.formatting.currency).toBe('INR');

      // Restore original
      Intl.DateTimeFormat = originalDateTimeFormat;
    });

    it('should return INR for Asia/Calcutta timezone', () => {
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => ({
        resolvedOptions: () => ({ timeZone: 'Asia/Calcutta' })
      }));

      const result = getLocalCurrencyInfoSync();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');

      Intl.DateTimeFormat = originalDateTimeFormat;
    });

    it('should return INR for non-Indian timezones since INR is the default', () => {
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => ({
        resolvedOptions: () => ({ timeZone: 'America/New_York' })
      }));

      const result = getLocalCurrencyInfoSync();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');
      expect(result.formatting.locale).toBe('en-IN');
      expect(result.formatting.currency).toBe('INR');

      Intl.DateTimeFormat = originalDateTimeFormat;
    });

    it('should default to INR on error', () => {
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => {
        throw new Error('Timezone detection failed');
      });

      const result = getLocalCurrencyInfoSync();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');

      Intl.DateTimeFormat = originalDateTimeFormat;
    });
  });

  describe('formatBudget', () => {
    it('should format INR amounts with ₹ symbol and proper separators', () => {
      expect(formatBudget(10000, 'INR')).toBe('₹10,000');
      expect(formatBudget(100000, 'INR')).toBe('₹1,00,000');
      expect(formatBudget(5000, 'INR')).toBe('₹5,000');
    });

    it('should format USD amounts with $ symbol and proper separators', () => {
      expect(formatBudget(10000, 'USD')).toBe('$10,000');
      expect(formatBudget(100000, 'USD')).toBe('$100,000');
      expect(formatBudget(5000, 'USD')).toBe('$5,000');
    });

    it('should default to INR when no currency code provided', () => {
      expect(formatBudget(10000)).toBe('₹10,000');
    });

    it('should handle small amounts correctly', () => {
      expect(formatBudget(100, 'INR')).toBe('₹100');
      expect(formatBudget(999, 'USD')).toBe('$999');
    });

    it('should handle large amounts correctly', () => {
      expect(formatBudget(1000000, 'INR')).toBe('₹10,00,000');
      expect(formatBudget(1000000, 'USD')).toBe('$1,000,000');
    });
  });

  describe('getLocalCurrencyInfo (async)', () => {
    it('should fallback to timezone detection when geolocation is unavailable', async () => {
      // In test environment, geolocation is typically unavailable
      // The function should fallback to timezone detection
      
      // Mock timezone to be Indian
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => ({
        resolvedOptions: () => ({ timeZone: 'Asia/Kolkata' })
      }));

      const result = await getLocalCurrencyInfo();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');

      Intl.DateTimeFormat = originalDateTimeFormat;
    });

    it('should default to INR when timezone is non-Indian', async () => {
      // Mock timezone to be non-Indian
      const originalDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = vi.fn(() => ({
        resolvedOptions: () => ({ timeZone: 'America/Los_Angeles' })
      }));

      const result = await getLocalCurrencyInfo();
      
      expect(result.symbol).toBe('₹');
      expect(result.code).toBe('INR');

      Intl.DateTimeFormat = originalDateTimeFormat;
    });
  });
});

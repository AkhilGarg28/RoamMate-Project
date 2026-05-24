import en from './en.json';
import es from './es.json';
import hi from './hi.json';

const translations = {
  en,
  es,
  hi
};

class I18n {
  constructor() {
    this.locale = localStorage.getItem('locale') || 'en';
    this.fallbackLocale = 'en';
  }

  setLocale(locale) {
    if (translations[locale]) {
      this.locale = locale;
      localStorage.setItem('locale', locale);
      window.dispatchEvent(new Event('localechange'));
    }
  }

  getLocale() {
    return this.locale;
  }

  t(key, params = {}) {
    const keys = key.split('.');
    let value = translations[this.locale];

    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        value = undefined;
        break;
      }
    }

    // Fallback to English if translation not found
    if (value === undefined) {
      value = translations[this.fallbackLocale];
      for (const k of keys) {
        if (value && typeof value === 'object') {
          value = value[k];
        } else {
          value = key; // Return key if not found
          break;
        }
      }
    }

    // Replace parameters
    if (typeof value === 'string' && Object.keys(params).length > 0) {
      Object.keys(params).forEach(param => {
        value = value.replace(`{${param}}`, params[param]);
      });
    }

    return value || key;
  }
}

export default new I18n();

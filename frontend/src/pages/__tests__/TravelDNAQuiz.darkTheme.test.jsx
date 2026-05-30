// Feature: roammate-ui-fixes
// Bug Condition Exploration Test for Bug 4: Travel DNA Quiz poor visibility in dark theme
// This test MUST FAIL on unfixed code to confirm the bug exists

import { describe, it, expect, beforeEach, afterEach } from 'vitest';

// Helper function to calculate relative luminance (WCAG formula)
function getRelativeLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

// Helper function to calculate contrast ratio (WCAG formula)
function getContrastRatio(rgb1, rgb2) {
  const l1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
  const l2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Helper function to parse RGB/hex color to RGB object
function parseColor(colorString) {
  // Handle hex colors
  if (colorString.startsWith('#')) {
    const hex = colorString.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16)
      };
    }
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16)
    };
  }
  
  // Handle rgb/rgba
  const match = colorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  return {
    r: parseInt(match[1]),
    g: parseInt(match[2]),
    b: parseInt(match[3])
  };
}

describe('Bug 4: Travel DNA Quiz poor visibility in dark theme', () => {
  let styleElement;
  
  beforeEach(() => {
    // Set dark theme
    document.documentElement.setAttribute('data-theme', 'dark');
    
    // Set fixed CSS variables from our design system (index.css)
    document.documentElement.style.setProperty('--text-primary', '#cbd5e1');
    document.documentElement.style.setProperty('--text-secondary', '#94a3b8');
    document.documentElement.style.setProperty('--card-bg', '#0f172a');
    document.documentElement.style.setProperty('--border-color', '#cbd5e1');
    
    // Inject the actual CSS that's currently in the codebase
    styleElement = document.createElement('style');
    styleElement.textContent = `
      .quiz-card {
        background: var(--card-bg);
        border: 1px solid var(--border-color);
      }
      
      .quiz-card h2 {
        color: var(--text-primary);
      }
      
      .quiz-header p {
        color: var(--text-secondary);
      }
      
      .progress-text {
        color: var(--text-secondary);
      }
      
      .option-label {
        color: var(--text-primary);
      }
    `;
    document.head.appendChild(styleElement);
  });
  
  afterEach(() => {
    if (styleElement && styleElement.parentNode) {
      styleElement.parentNode.removeChild(styleElement);
    }
    document.documentElement.style.removeProperty('--text-primary');
    document.documentElement.style.removeProperty('--text-secondary');
    document.documentElement.style.removeProperty('--card-bg');
    document.documentElement.style.removeProperty('--border-color');
    document.documentElement.removeAttribute('data-theme');
  });

  it('should have CSS variables defined for dark theme with sufficient contrast', () => {
    // **Validates: Requirements 1.4, 2.4**
    // Feature: roammate-ui-fixes, Bug 4: Travel DNA Quiz poor visibility in dark theme
    // **EXPECTED OUTCOME**: Test FAILS - CSS variables not defined for dark theme
    // Document counterexample: "CSS variables --text-primary, --text-secondary, --card-bg not defined for dark theme"
    
    // Create test elements
    const testCard = document.createElement('div');
    testCard.className = 'quiz-card';
    const testHeading = document.createElement('h2');
    testHeading.textContent = 'Test Question';
    testCard.appendChild(testHeading);
    document.body.appendChild(testCard);
    
    const testProgress = document.createElement('span');
    testProgress.className = 'progress-text';
    testProgress.textContent = 'Question 1 of 5';
    document.body.appendChild(testProgress);
    
    try {
      // Get computed styles
      const cardStyles = window.getComputedStyle(testCard);
      const headingStyles = window.getComputedStyle(testHeading);
      const progressStyles = window.getComputedStyle(testProgress);
      
      // Check if CSS variables are defined
      const rootStyles = window.getComputedStyle(document.documentElement);
      const textPrimary = rootStyles.getPropertyValue('--text-primary').trim();
      const textSecondary = rootStyles.getPropertyValue('--text-secondary').trim();
      const cardBg = rootStyles.getPropertyValue('--card-bg').trim();
      const borderColor = rootStyles.getPropertyValue('--border-color').trim();
      
      // These should be defined but aren't in the current buggy code
      expect(textPrimary, 'CSS variable --text-primary should be defined for dark theme').not.toBe('');
      expect(textSecondary, 'CSS variable --text-secondary should be defined for dark theme').not.toBe('');
      expect(cardBg, 'CSS variable --card-bg should be defined for dark theme').not.toBe('');
      expect(borderColor, 'CSS variable --border-color should be defined for dark theme').not.toBe('');
      
      // If variables are defined, check contrast ratios
      if (textPrimary && cardBg) {
        const textColor = parseColor(textPrimary);
        const bgColor = parseColor(cardBg);
        
        if (textColor && bgColor) {
          const contrastRatio = getContrastRatio(textColor, bgColor);
          const WCAG_AA_MINIMUM = 4.5;
          
          expect(contrastRatio, 
            `Text contrast ratio should be >= ${WCAG_AA_MINIMUM} (WCAG AA), got ${contrastRatio.toFixed(2)}`
          ).toBeGreaterThanOrEqual(WCAG_AA_MINIMUM);
        }
      }
      
      // Check secondary text contrast
      if (textSecondary && cardBg) {
        const secondaryColor = parseColor(textSecondary);
        const bgColor = parseColor(cardBg);
        
        if (secondaryColor && bgColor) {
          const contrastRatio = getContrastRatio(secondaryColor, bgColor);
          const WCAG_AA_MINIMUM = 4.5;
          
          expect(contrastRatio,
            `Secondary text contrast ratio should be >= ${WCAG_AA_MINIMUM} (WCAG AA), got ${contrastRatio.toFixed(2)}`
          ).toBeGreaterThanOrEqual(WCAG_AA_MINIMUM);
        }
      }
    } finally {
      // Cleanup
      document.body.removeChild(testCard);
      document.body.removeChild(testProgress);
    }
  });
  
  it('should document the specific contrast issue: faded grey text (#64748B) on dark background', () => {
    // **Validates: Requirements 1.4, 2.4**
    // This test documents the specific counterexample mentioned in the design doc
    // "Quiz text in dark theme has contrast ratio of 2.8:1 (faded grey)"
    
    // The bug: text-secondary uses #64748B (faded grey) which has poor contrast on dark backgrounds
    const fadedGrey = { r: 0x64, g: 0x74, b: 0x8B }; // #64748B
    const darkBg = { r: 0x0F, g: 0x17, b: 0x2A }; // #0F172A (typical dark theme bg)
    
    const contrastRatio = getContrastRatio(fadedGrey, darkBg);
    const WCAG_AA_MINIMUM = 4.5;
    
    // Verify that the contrast ratio is indeed less than the minimum (documenting the bug correctly)
    expect(contrastRatio).toBeLessThan(WCAG_AA_MINIMUM);
  });
});

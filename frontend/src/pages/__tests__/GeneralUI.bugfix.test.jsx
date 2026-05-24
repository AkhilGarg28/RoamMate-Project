// Feature: roammate-ui-fixes
// Bug 8 Exploration Test: General UI issues

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BrowserRouter } from 'react-router-dom';
import { UserProvider } from '../../context/UserContext';
import { ThemeProvider } from '../../context/ThemeContext';

// Import pages to test
import LandingPage from '../LandingPage';
import Discover from '../Discover';
import Dashboard from '../Dashboard';
import AITripPlanner from '../AITripPlanner';

// Mock axios
vi.mock('axios');

// Mock react-router-dom navigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Helper to render with providers
const renderWithProviders = (component, { user = null, theme = 'light' } = {}) => {
  const mockUserContext = {
    user,
    setUser: vi.fn(),
    logoutUser: vi.fn(),
  };

  const mockThemeContext = {
    theme,
    toggleTheme: vi.fn(),
  };

  return render(
    <BrowserRouter>
      <UserProvider value={mockUserContext}>
        <ThemeProvider value={mockThemeContext}>
          {component}
        </ThemeProvider>
      </UserProvider>
    </BrowserRouter>
  );
};

// Helper to check if elements overlap
const checkElementsOverlap = (element1, element2) => {
  const rect1 = element1.getBoundingClientRect();
  const rect2 = element2.getBoundingClientRect();

  return !(
    rect1.right < rect2.left ||
    rect1.left > rect2.right ||
    rect1.bottom < rect2.top ||
    rect1.top > rect2.bottom
  );
};

// Helper to get computed style
const getComputedStyleValue = (element, property) => {
  return window.getComputedStyle(element).getPropertyValue(property);
};

describe('Bug 8 Exploration: General UI issues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('EXPECTED TO FAIL: Navbar should not overlap with page content', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if the navbar overlaps with the main content area
    // EXPECTED OUTCOME: Test FAILS (navbar overlaps content)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const { container } = renderWithProviders(<LandingPage />, { user: mockUser });

    await waitFor(() => {
      const navbar = container.querySelector('.global-navbar, .top-nav-bar, nav');
      expect(navbar).toBeInTheDocument();
    });

    const navbar = container.querySelector('.global-navbar, .top-nav-bar, nav');
    const mainContent = container.querySelector('.main-content, .landing-hero, .hero-section, .lp-hero, section');

    if (navbar && mainContent) {
      const navbarRect = navbar.getBoundingClientRect();
      const contentRect = mainContent.getBoundingClientRect();

      // Check if navbar overlaps with content
      // EXPECTED TO FAIL: Content should start below navbar but might overlap
      const overlaps = checkElementsOverlap(navbar, mainContent);
      
      // Content should start after navbar ends (with proper padding-top)
      expect(contentRect.top).toBeGreaterThanOrEqual(navbarRect.bottom);
      expect(overlaps).toBe(false);
    }
  });

  it('EXPECTED TO FAIL: Main content should have proper spacing under navbar', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if there is proper padding-top on main content areas
    // EXPECTED OUTCOME: Test FAILS (blank space or no padding)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const { container } = renderWithProviders(<Dashboard />, { user: mockUser });

    await waitFor(() => {
      const mainContent = container.querySelector('.dashboard-container, .dashboard-layout, .main-content, main');
      expect(mainContent).toBeInTheDocument();
    });

    const mainContent = container.querySelector('.dashboard-container, .dashboard-layout, .main-content, main');

    if (mainContent) {
      const paddingTop = getComputedStyleValue(mainContent, 'padding-top');
      const paddingValue = parseInt(paddingTop) || 0;

      // EXPECTED TO FAIL: Should have padding-top of at least 70-80px for navbar
      // But might have 0 or incorrect value
      expect(paddingValue).toBeGreaterThanOrEqual(70);
    }
  });

  it('EXPECTED TO FAIL: Theme consistency across components', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if components use CSS variables for theming
    // EXPECTED OUTCOME: Test FAILS (hardcoded colors, inconsistent theme)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    // Test in dark theme
    const { container } = renderWithProviders(<Discover />, { 
      user: mockUser, 
      theme: 'dark' 
    });

    await waitFor(() => {
      const page = container.querySelector('.discover-page, .discover-container, .discover-layout');
      expect(page).toBeInTheDocument();
    });

    // Check if root element has dark theme attribute
    const rootElement = document.documentElement;
    const themeAttribute = rootElement.getAttribute('data-theme');

    // EXPECTED TO FAIL: Theme attribute might not be set or components don't respect it
    expect(themeAttribute).toBe('dark');

    // Check if components use CSS variables
    const cards = container.querySelectorAll('.trip-card, .card, .experience-card');
    
    if (cards.length > 0) {
      const firstCard = cards[0];
      const backgroundColor = getComputedStyleValue(firstCard, 'background-color');
      const textColor = getComputedStyleValue(firstCard, 'color');

      // EXPECTED TO FAIL: Colors might be hardcoded instead of using CSS variables
      // In dark theme, background should be dark and text should be light
      // This is a simplified check - actual values depend on CSS variable definitions
      expect(backgroundColor).not.toBe('rgb(255, 255, 255)'); // Should not be pure white in dark theme
    }
  });

  it('EXPECTED TO FAIL: Glass blur effects should not make text unreadable', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if glass morphism effects have proper opacity and blur
    // EXPECTED OUTCOME: Test FAILS (text unreadable due to excessive blur/low opacity)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const { container } = renderWithProviders(<AITripPlanner />, { user: mockUser });

    await waitFor(() => {
      const page = container.querySelector('.ai-trip-planner, .planner-container, .ai-planner-layout, .ai-planner-container');
      expect(page).toBeInTheDocument();
    });

    // Find elements with glass morphism (backdrop-filter)
    const allElements = container.querySelectorAll('*');
    const glassElements = Array.from(allElements).filter(el => {
      const backdropFilter = getComputedStyleValue(el, 'backdrop-filter');
      return backdropFilter && backdropFilter !== 'none';
    });

    if (glassElements.length > 0) {
      glassElements.forEach(element => {
        const backdropFilter = getComputedStyleValue(element, 'backdrop-filter');
        const backgroundColor = getComputedStyleValue(element, 'background-color');

        // Extract blur value from backdrop-filter (e.g., "blur(16px)")
        const blurMatch = backdropFilter.match(/blur\((\d+)px\)/);
        if (blurMatch) {
          const blurValue = parseInt(blurMatch[1]);
          
          // EXPECTED TO FAIL: Blur might be too high (>10px makes text hard to read)
          expect(blurValue).toBeLessThanOrEqual(10);
        }

        // Extract opacity from background-color (rgba)
        const rgbaMatch = backgroundColor.match(/rgba?\([\d\s,]+,\s*([\d.]+)\)/);
        if (rgbaMatch) {
          const opacity = parseFloat(rgbaMatch[1]);
          
          // EXPECTED TO FAIL: Opacity might be too low (<0.8 makes text hard to read)
          expect(opacity).toBeGreaterThanOrEqual(0.8);
        }
      });
    }
  });

  it('EXPECTED TO FAIL: Z-index management should prevent overlapping', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if z-index values are properly managed
    // EXPECTED OUTCOME: Test FAILS (elements overlap due to z-index conflicts)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const { container } = renderWithProviders(<Discover />, { user: mockUser });

    await waitFor(() => {
      const page = container.querySelector('.discover-page, .discover-container, .discover-layout');
      expect(page).toBeInTheDocument();
    });

    const navbar = container.querySelector('.global-navbar, .top-nav-bar, nav');
    const modals = container.querySelectorAll('.modal, [role="dialog"]');
    const dropdowns = container.querySelectorAll('.dropdown-menu, .dropdown');

    // Check navbar z-index
    if (navbar) {
      const navbarZIndex = parseInt(getComputedStyleValue(navbar, 'z-index')) || 0;
      
      // EXPECTED TO FAIL: Navbar should have z-index around 1000
      expect(navbarZIndex).toBeGreaterThanOrEqual(50);
    }

    // Check modals have higher z-index than navbar
    if (modals.length > 0 && navbar) {
      const navbarZIndex = parseInt(getComputedStyleValue(navbar, 'z-index')) || 0;
      modals.forEach(modal => {
        const modalZIndex = parseInt(getComputedStyleValue(modal, 'z-index')) || 0;
        
        // EXPECTED TO FAIL: Modals should have higher z-index than navbar
        expect(modalZIndex).toBeGreaterThan(navbarZIndex);
      });
    }

    // Check dropdowns have appropriate z-index
    if (dropdowns.length > 0 && navbar) {
      const navbarZIndex = parseInt(getComputedStyleValue(navbar, 'z-index')) || 0;
      dropdowns.forEach(dropdown => {
        const dropdownZIndex = parseInt(getComputedStyleValue(dropdown, 'z-index')) || 0;
        
        // EXPECTED TO FAIL: Dropdowns should have z-index between navbar and modals
        expect(dropdownZIndex).toBeGreaterThan(navbarZIndex);
      });
    }
  });

  it('EXPECTED TO FAIL: Responsive layouts should not have overlapping elements', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if elements overlap on different screen sizes
    // EXPECTED OUTCOME: Test FAILS (elements overlap on mobile/tablet)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const { container } = renderWithProviders(<Dashboard />, { user: mockUser });

    await waitFor(() => {
      const page = container.querySelector('.dashboard-container, .dashboard, .dashboard-layout');
      expect(page).toBeInTheDocument();
    });

    // Simulate mobile viewport
    global.innerWidth = 375;
    global.innerHeight = 667;
    window.dispatchEvent(new Event('resize'));

    await waitFor(() => {
      // Wait for responsive changes to apply
    }, { timeout: 500 });

    // Check for overlapping elements
    const allElements = container.querySelectorAll('.card, .button, .input, .trip-card');
    const overlappingPairs = [];

    for (let i = 0; i < allElements.length; i++) {
      for (let j = i + 1; j < allElements.length; j++) {
        if (checkElementsOverlap(allElements[i], allElements[j])) {
          overlappingPairs.push([allElements[i], allElements[j]]);
        }
      }
    }

    // EXPECTED TO FAIL: Should have no overlapping elements
    expect(overlappingPairs.length).toBe(0);

    // Reset viewport
    global.innerWidth = 1024;
    global.innerHeight = 768;
    window.dispatchEvent(new Event('resize'));
  });

  it('EXPECTED TO FAIL: All pages should have consistent spacing', async () => {
    // Validates: Requirements 1.8, 2.8
    // This test checks if all pages have consistent spacing patterns
    // EXPECTED OUTCOME: Test FAILS (inconsistent spacing across pages)

    const mockUser = {
      id: '123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const pages = [
      { component: <LandingPage />, name: 'Landing' },
      { component: <Discover />, name: 'Discover' },
      { component: <Dashboard />, name: 'Dashboard' },
    ];

    const spacingValues = [];

    for (const page of pages) {
      const { container, unmount } = renderWithProviders(page.component, { user: mockUser });

      await waitFor(() => {
        const mainContent = container.querySelector('.main-content, .page-container, main, [class*="container"]');
        if (mainContent) {
          const paddingTop = getComputedStyleValue(mainContent, 'padding-top');
          spacingValues.push({
            page: page.name,
            paddingTop: parseInt(paddingTop) || 0,
          });
        }
      });

      unmount();
    }

    // EXPECTED TO FAIL: All pages should have similar padding-top values
    // Check if variance is within acceptable range (±20px)
    if (spacingValues.length > 1) {
      const paddingValues = spacingValues.map(s => s.paddingTop);
      const maxPadding = Math.max(...paddingValues);
      const minPadding = Math.min(...paddingValues);
      const variance = maxPadding - minPadding;

      // EXPECTED TO FAIL: Variance should be small (consistent spacing)
      expect(variance).toBeLessThanOrEqual(20);
    }
  });
});

import React, { useRef, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import HeroScrollCanvas from '../components/HeroScrollCanvas';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useTheme } from '../context/ThemeContext';
import Lenis from 'lenis';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LandingPage.css';

gsap.registerPlugin(ScrollTrigger);

// Custom Leaflet pulse icon creation
const createPulseIcon = (color = '#FF7A59') => {
  return L.divIcon({
    className: 'custom-pulse-icon',
    html: `<div class="pulse-marker" style="background-color: ${color}; box-shadow: 0 0 10px ${color}">
             <div class="pulse-ring" style="border-color: ${color}"></div>
           </div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

// Map controller to handle smooth flyTo panning
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && typeof map?.flyTo === 'function') {
      map.flyTo(center, zoom, {
        animate: true,
        duration: 1.5,
        easeLinearity: 0.25
      });
    }
  }, [center, zoom, map]);
  return null;
}

// Magnetic Button Wrapper for smooth desktop cursor interaction
const Magnetic = ({ children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const isFinePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    const onMouseMove = (e) => {
      const { clientX, clientY } = e;
      const { left, top, width, height } = element.getBoundingClientRect();
      const x = clientX - (left + width / 2);
      const y = clientY - (top + height / 2);

      gsap.to(element, {
        x: x * 0.28,
        y: y * 0.28,
        duration: 0.3,
        ease: 'power2.out'
      });
    };

    const onMouseLeave = () => {
      gsap.to(element, {
        x: 0,
        y: 0,
        duration: 0.55,
        ease: 'elastic.out(1, 0.35)'
      });
    };

    element.addEventListener('mousemove', onMouseMove);
    element.addEventListener('mouseleave', onMouseLeave);

    return () => {
      element.removeEventListener('mousemove', onMouseMove);
      element.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <span ref={ref} style={{ display: 'inline-flex' }}>
      {children}
    </span>
  );
};

// Available locations for the interactive map
const MAP_LOCATIONS = [
  { name: 'Tokyo, Japan', short: 'Tokyo', coords: [35.6762, 139.6503], trips: 14, tags: ['Neon Lights', 'Temples', 'Food'] },
  { name: 'Paris, France', short: 'Paris', coords: [48.8566, 2.3522], trips: 8, tags: ['Art', 'Cafes', 'History'] },
  { name: 'Bali, Indonesia', short: 'Bali', coords: [-8.4095, 115.1889], trips: 22, tags: ['Surfing', 'Temples', 'Nature'] },
  { name: 'Reykjavik, Iceland', short: 'Reykjavik', coords: [64.1466, -21.9426], trips: 5, tags: ['Glaciers', 'Northern Lights', 'Trekking'] },
  { name: 'Sydney, Australia', short: 'Sydney', coords: [-33.8688, 151.2093], trips: 11, tags: ['Beaches', 'Opera House', 'Coastal Walk'] },
  { name: 'New York, USA', short: 'New York', coords: [40.7128, -74.0060], trips: 19, tags: ['Urban', 'Broadway', 'Central Park'] }
];

const DNA_ARCHETYPES = [
  {
    id: 'adrenaline',
    badge: '92% Match',
    avatar: '🔥',
    title: 'The Adrenaline Junkie',
    description: 'High-altitude passes, surf breaks, skydiving. You chase big horizons and shared summit energy.',
    risk: 95,
    pace: 'High Tempo'
  },
  {
    id: 'slow',
    badge: '87% Match',
    avatar: '🌿',
    title: 'Slow Traveler',
    description: 'Sunrise trains, local coffee rituals, unhurried trails. You bond deeply with people and places.',
    risk: 35,
    pace: 'Mindful Flow'
  },
  {
    id: 'culture',
    badge: '78% Match',
    avatar: '🏛️',
    title: 'Culture Curator',
    description: 'Night food markets, historic quarters, architecture walks. Every stop has a story.',
    risk: 60,
    pace: 'Curated Explorer'
  }
];

export default function LandingPage() {
  const containerRef = useRef(null);
  const cursorRef = useRef(null);
  const cursorFollowerRef = useRef(null);
  const mapSectionRef = useRef(null);
  const lenisRef = useRef(null);
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();

  // Interactive AI planner tab state
  const [activePlannerTab, setActivePlannerTab] = useState('itinerary');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [mapCenter, setMapCenter] = useState([22, 12]);
  const [mapZoom, setMapZoom] = useState(2);
  const [selectedTripInfo, setSelectedTripInfo] = useState(null);
  const [selectedDnaId, setSelectedDnaId] = useState('slow');

  // Community Chat Bubbles simulation
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'Alex', text: 'Hey crew! Ready for the Manali ridge trek next weekend? 🏔️', time: '10:30 AM' }
  ]);
  const [isTyping, setIsTyping] = useState(true);
  const [quickReplied, setQuickReplied] = useState(false);

  // Unified 240Hz Lenis + GSAP ticker + zero-allocation quickTo cursor
  useEffect(() => {
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lenis = null;
    let tickerCallback = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        lerp: 0.085,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.6,
        smoothWheel: true,
        syncTouch: true
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.lagSmoothing(0);
      tickerCallback = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
    }

    const cursor = cursorRef.current;
    const follower = cursorFollowerRef.current;
    const isFinePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;

    let cursorX = null;
    let cursorY = null;
    let followerX = null;
    let followerY = null;

    if (cursor && follower && isFinePointer) {
      gsap.set([cursor, follower], { xPercent: -50, yPercent: -50, force3D: true });
      cursorX = gsap.quickTo(cursor, 'x', { duration: 0.04, ease: 'power3.out' });
      cursorY = gsap.quickTo(cursor, 'y', { duration: 0.04, ease: 'power3.out' });
      followerX = gsap.quickTo(follower, 'x', { duration: 0.16, ease: 'power3.out' });
      followerY = gsap.quickTo(follower, 'y', { duration: 0.16, ease: 'power3.out' });
    }

    const onMouseMove = (e) => {
      if (cursorX && followerX) {
        cursorX(e.clientX);
        cursorY(e.clientY);
        followerX(e.clientX);
        followerY(e.clientY);
      }
    };

    if (isFinePointer) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }

    const hoverTargets = document.querySelectorAll(
      'a, button, [role="button"], .lp-theme-switch, .map-search-item, .planner-tab, .dna-card'
    );
    const onMouseEnter = () => {
      if (cursor && follower) {
        cursor.classList.add('cursor-hover');
        follower.classList.add('follower-hover');
      }
    };
    const onMouseLeave = () => {
      if (cursor && follower) {
        cursor.classList.remove('cursor-hover');
        follower.classList.remove('follower-hover');
      }
    };

    if (isFinePointer) {
      hoverTargets.forEach((target) => {
        target.addEventListener('mouseenter', onMouseEnter);
        target.addEventListener('mouseleave', onMouseLeave);
      });
    }

    return () => {
      if (tickerCallback) gsap.ticker.remove(tickerCallback);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
      if (isFinePointer) {
        window.removeEventListener('mousemove', onMouseMove);
        hoverTargets.forEach((target) => {
          target.removeEventListener('mouseenter', onMouseEnter);
          target.removeEventListener('mouseleave', onMouseLeave);
        });
      }
    };
  }, []);

  // Simulate community chat message stream
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setIsTyping(false);
      setChatMessages((prev) => [
        ...prev,
        { id: 2, sender: 'Sophia', text: 'Stoked! Crampons packed. Are we catching sunrise at the ridge? 🌅', time: '10:32 AM' }
      ]);
    }, 2800);

    const timer2 = setTimeout(() => {
      setIsTyping(true);
    }, 5200);

    const timer3 = setTimeout(() => {
      setIsTyping(false);
      setChatMessages((prev) => [
        ...prev,
        { id: 3, sender: 'Liam', text: 'Just synced the AI route & split SUV costs in the ledger. Clear skies ahead! ☀️', time: '10:35 AM' }
      ]);
    }, 7600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  // GSAP hero typography + ScrollTrigger editorial parallax choreography
  useGSAP(
    () => {
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;

      gsap.from('.hero-char-reveal span', {
        y: 80,
        rotateZ: 2.5,
        stagger: 0.08,
        duration: 0.95,
        ease: 'power4.out'
      });

      gsap.utils.toArray('.bento-card img').forEach((imgEl) => {
        gsap.fromTo(
          imgEl,
          { scale: 1.09, yPercent: -5 },
          {
            scale: 1.02,
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: imgEl.closest('.bento-card'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65
            }
          }
        );
      });

      gsap.utils.toArray('.showcase-header, .planner-text-side, .map-header, .dna-section .section-header, .cta-content').forEach((block) => {
        gsap.fromTo(
          block,
          { y: 36, opacity: 0.15, clipPath: 'inset(0 0 14% 0)' },
          {
            y: 0,
            opacity: 1,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: {
              trigger: block,
              start: 'top 86%',
              once: true
            }
          }
        );
      });
    },
    { scope: containerRef }
  );

  // Native IntersectionObserver entrance polish for lower sections (safe fallback: always visible)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const targets = document.querySelectorAll('.bento-card, .planner-hologram-box, .map-interactive-container, .dna-card');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            gsap.fromTo(
              entry.target,
              { y: 24, opacity: 0.35 },
              { y: 0, opacity: 1, duration: 0.65, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Midnight Atlas 3D tilt on destination / DNA cards (fine pointer only)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const cards = document.querySelectorAll('.bento-card, .dna-card');
    const cleanups = [];
    cards.forEach((card) => {
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotateY: px * 7, rotateX: py * -7, transformPerspective: 900, duration: 0.45, ease: 'power2.out' });
      };
      const onLeave = () => gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
      cleanups.push(() => { card.removeEventListener('mousemove', onMove); card.removeEventListener('mouseleave', onLeave); });
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.trim() === '') {
      setSearchResults([]);
    } else {
      const filtered = MAP_LOCATIONS.filter(
        (loc) =>
          loc.name.toLowerCase().includes(query.toLowerCase()) ||
          loc.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
      );
      setSearchResults(filtered);
    }
  };

  const selectLocation = (loc) => {
    setMapCenter(loc.coords);
    setMapZoom(6);
    setSearchQuery(loc.name);
    setSearchResults([]);
    setSelectedTripInfo(loc);
  };

  const resetMapWorld = () => {
    setMapCenter([22, 12]);
    setMapZoom(2);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedTripInfo(null);
  };

  const scrollToLiveMap = () => {
    if (mapSectionRef.current) {
      if (lenisRef.current && typeof lenisRef.current.scrollTo === 'function') {
        lenisRef.current.scrollTo(mapSectionRef.current, { offset: -16, duration: 1.25 });
      } else {
        mapSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handlePreviewReply = (replyText) => {
    if (quickReplied) return;
    setQuickReplied(true);
    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: 'You (Preview)', text: replyText, time: 'Just now', isSelf: true }
    ]);
  };

  return (
    <div className="lp-main-wrapper" ref={containerRef}>
      <Navbar />

      {/* Custom Mouse Cursor (Desktop fine pointer only) */}
      <div className="custom-cursor" ref={cursorRef} />
      <div className="custom-cursor-follower" ref={cursorFollowerRef} />

      {/* SECTION 1: 240FPS APPLE-STYLE CANVAS SCROLL HERO */}
      <HeroScrollCanvas
        onNavigateLogin={() => navigate('/login')}
        onExploreMap={scrollToLiveMap}
        MagneticWrapper={Magnetic}
        lenisRef={lenisRef}
      />

      {/* Destination marquee */}
      <div className="lp-marquee" aria-hidden="true">
        <div className="lp-marquee-track">
          {[0, 1].map((dup) => (
            <span key={dup} style={{ display: 'contents' }}>
              {MAP_LOCATIONS.map((loc) => (
                <span key={`${dup}-${loc.short}`} className="lp-marquee-item">{loc.name}</span>
              ))}
              <span className="lp-marquee-item">Manali, India</span>
              <span className="lp-marquee-item">Santorini, Greece</span>
            </span>
          ))}
        </div>
      </div>

      {/* SECTION 2: EDITORIAL MANIFESTO & BENTO ADVENTURE SHOWCASE */}
      <section className="adventure-showcase">
        <div className="section-inner">
          <div className="showcase-header">
            <span className="accent-tag">Why RoamMate</span>
            <h2 className="showcase-title">Adventure becomes better together.</h2>
            <p className="showcase-subtitle">
              Don&apos;t just explore destinations. Connect with people who want to explore them with you—matched by pace, verified for trust, and synced on one itinerary.
            </p>
          </div>

          <div className="bento-grid">
            {/* Large Hero Bento Card */}
            <article className="bento-card bento-featured">
              <img src="/images/dest_mountains.png" alt="Himalayan ridge trekking squad" loading="lazy" />
              <div className="bento-scrim" />
              <div className="bento-badge">
                <span className="bento-dot" />
                <span>18 Active Alpine Crews</span>
              </div>
              <div className="bento-content">
                <span className="card-category">High-Altitude &amp; Trail</span>
                <h3>Summit Crews, Not Solo Risks</h3>
                <p>Join vetted trekkers heading up the same ridges with shared gear checklists, SOS safety beacons, and route sync.</p>
              </div>
            </article>

            {/* Right top wide card */}
            <article className="bento-card bento-wide">
              <img src="/images/dest_beaches.png" alt="Coastal surf squad" loading="lazy" />
              <div className="bento-scrim" />
              <div className="bento-content">
                <span className="card-category">Ocean &amp; Coast</span>
                <h3>Surf &amp; Escape</h3>
                <p>Catch rolling breaks and split beachfront villas with coast lovers.</p>
              </div>
            </article>

            {/* Bottom two cards */}
            <article className="bento-card">
              <img src="/images/dest_cities.png" alt="Tokyo neon night exploration" loading="lazy" />
              <div className="bento-scrim" />
              <div className="bento-content">
                <span className="card-category">Metropolis</span>
                <h3>Neon Exploration</h3>
                <p>Traverse night markets and hidden alleyways with local-minded travelers.</p>
              </div>
            </article>

            <article className="bento-card">
              <img src="/images/air-activity.png" alt="Extreme skydiving crew" loading="lazy" />
              <div className="bento-scrim" />
              <div className="bento-content">
                <span className="card-category">Adrenaline</span>
                <h3>Sky Diving Crew</h3>
                <p>Cross bucket-list leaps off together and capture shared Passport stamps.</p>
              </div>
            </article>
          </div>

          {/* Key Platform Metrics Strip */}
          <div className="lp-metrics-strip">
            <div className="metric-item">
              <strong>94%</strong>
              <span>Avg. DNA Match Score</span>
            </div>
            <div className="metric-divider" />
            <div className="metric-item">
              <strong>48+</strong>
              <span>Countries With Active Trips</span>
            </div>
            <div className="metric-divider" />
            <div className="metric-item">
              <strong>100%</strong>
              <span>Real-Time Socket.IO Sync</span>
            </div>
            <div className="metric-divider" />
            <div className="metric-item">
              <strong>24/7</strong>
              <span>SOS &amp; ID Verification Shield</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-how">
        <span className="accent-tag">How It Works</span>
        <div className="lp-how-grid">
          {[
            ['01', 'Match by Travel DNA', 'Tell us your pace, budget and risk appetite — we rank verified companions who travel the way you do.'],
            ['02', 'Plan on one itinerary', 'AI drafts the route, splits the costs fairly, and keeps every mate synced in real time.'],
            ['03', 'Roam, together', 'Chat, pin stops, share SOS beacons and collect Passport stamps as the trip unfolds.']
          ].map(([num, title, body]) => (
            <article key={num} className="lp-how-card">
              <div className="lp-how-num">{num}</div>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 3: AI TRAVEL PLANNER */}
      <section className="planner-showcase">
        <div className="planner-grid">
          <div className="planner-text-side">
            <span className="accent-tag">AI Co-Pilot</span>
            <h2>Futuristic AI Itinerary Planner</h2>
            <p>
              Skip the spreadsheet coordination. Our AI organizes custom travel routes, calculates fair splits, and maps out hourly schedules based on group consensus.
            </p>

            <div className="planner-tabs" role="tablist" aria-label="AI Planner Capabilities">
              <button
                role="tab"
                aria-selected={activePlannerTab === 'budget'}
                className={`planner-tab ${activePlannerTab === 'budget' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('budget')}
              >
                Smart Budgeting
              </button>
              <button
                role="tab"
                aria-selected={activePlannerTab === 'itinerary'}
                className={`planner-tab ${activePlannerTab === 'itinerary' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('itinerary')}
              >
                Instant Route
              </button>
              <button
                role="tab"
                aria-selected={activePlannerTab === 'recommend'}
                className={`planner-tab ${activePlannerTab === 'recommend' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('recommend')}
              >
                Matches &amp; Vibes
              </button>
            </div>

            <div className="planner-cta-inline">
              <button onClick={() => navigate('/login')} className="inline-link-btn">
                <span>Generate your custom itinerary</span>
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>

          <div className="planner-visual-side">
            <div className="planner-hologram-box">
              <div className="holo-grid" />

              <AnimatePresence mode="wait">
                {activePlannerTab === 'budget' && (
                  <Motion.div
                    key="budget"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.35 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">payments</span>
                      <div>
                        <h3>Group Split Budget</h3>
                        <small>Auto-balanced across 4 mates</small>
                      </div>
                    </div>
                    <div className="holo-body">
                      <div className="budget-progress-bar">
                        <div className="bar-fill" style={{ width: '74%' }} />
                      </div>
                      <div className="budget-item">
                        <span>Alpine Cabin &amp; SUV Split</span>
                        <strong>₹3,400 / person</strong>
                      </div>
                      <div className="budget-item">
                        <span>Trail Permits &amp; Food Pool</span>
                        <strong>₹1,450 / person</strong>
                      </div>
                      <div className="budget-badge">
                        <span>Saving 18% via Group Booking Split</span>
                      </div>
                    </div>
                  </Motion.div>
                )}

                {activePlannerTab === 'itinerary' && (
                  <Motion.div
                    key="itinerary"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.35 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">route</span>
                      <div>
                        <h3>AI Recommended Path</h3>
                        <small>Synced to everyone&apos;s Passport</small>
                      </div>
                    </div>
                    <div className="holo-body">
                      <ul className="route-list">
                        <li>
                          <div className="route-dot active" />
                          <span><strong>Day 1:</strong> Manali Old Town meetup &amp; gear check</span>
                        </li>
                        <li>
                          <div className="route-dot active" />
                          <span><strong>Day 2:</strong> Ridge ascent &amp; pine camp sunset</span>
                        </li>
                        <li>
                          <div className="route-dot" />
                          <span><strong>Day 3:</strong> Valley highway descent &amp; riverside cafes</span>
                        </li>
                      </ul>
                    </div>
                  </Motion.div>
                )}

                {activePlannerTab === 'recommend' && (
                  <Motion.div
                    key="recommend"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.35 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">groups</span>
                      <div>
                        <h3>AI Smart Matches</h3>
                        <small>Ranked by Travel DNA</small>
                      </div>
                    </div>
                    <div className="holo-body">
                      <div className="match-card">
                        <div className="match-avatar">🧗</div>
                        <div className="match-detail">
                          <h4>Kenji Sato</h4>
                          <span>94% Ridge &amp; Photography Match</span>
                        </div>
                        <span className="match-verified">Verified</span>
                      </div>
                      <div className="match-card">
                        <div className="match-avatar">🎒</div>
                        <div className="match-detail">
                          <h4>Sofia Lin</h4>
                          <span>89% Slow Culture Match</span>
                        </div>
                        <span className="match-verified">Verified</span>
                      </div>
                    </div>
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE WORLD MAP */}
      <section id="live-map" ref={mapSectionRef} className="map-section">
        <div className="map-section-header">
          <span className="accent-tag">Live Network</span>
          <h2>Explore Connected Trips Globally</h2>
          <p>Discover squads forming right now. Click a hub or search by destination and vibe to inspect active departures.</p>

          <div className="map-search-wrapper">
            <span className="material-symbols-outlined search-icon">search</span>
            <input
              type="text"
              placeholder="Search by city or tag (e.g. Surfing, Tokyo...)"
              value={searchQuery}
              onChange={handleSearchChange}
              className="map-search-input"
              aria-label="Search global trip destinations"
            />
            {searchResults.length > 0 && (
              <ul className="map-search-suggestions">
                {searchResults.map((loc, i) => (
                  <li key={i} onClick={() => selectLocation(loc)} className="map-search-item">
                    <strong>{loc.name}</strong> — {loc.trips} active trips
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="map-quick-pills" role="group" aria-label="Quick destination hubs">
            <button
              type="button"
              onClick={resetMapWorld}
              className={`map-pill ${!selectedTripInfo ? 'is-active' : ''}`}
            >
              All Hubs
            </button>
            {MAP_LOCATIONS.map((loc) => (
              <button
                key={loc.short}
                type="button"
                onClick={() => selectLocation(loc)}
                className={`map-pill ${selectedTripInfo?.name === loc.name ? 'is-active' : ''}`}
              >
                {loc.short}
              </button>
            ))}
          </div>
        </div>

        <div className="map-interactive-container">
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            zoomControl={false}
            scrollWheelZoom={false}
            className="leaflet-map-element"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapController center={mapCenter} zoom={mapZoom} />

            {MAP_LOCATIONS.map((loc, index) => (
              <Marker
                key={index}
                position={loc.coords}
                icon={createPulseIcon(resolvedTheme === 'dark' ? '#FF7A59' : '#E85D3D')}
                eventHandlers={{
                  click: () => {
                    setSelectedTripInfo(loc);
                    setMapCenter(loc.coords);
                    setMapZoom(5);
                  }
                }}
              >
                <Popup className="custom-map-popup">
                  <div className="popup-box">
                    <h4>{loc.name}</h4>
                    <p>{loc.trips} active squads matching this week.</p>
                    <div className="popup-tags">
                      {loc.tags.map((t, idx) => (
                        <span key={idx} className="popup-tag">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {selectedTripInfo && (
            <div className="map-detail-drawer">
              <div className="drawer-header">
                <h4>{selectedTripInfo.name}</h4>
                <button
                  onClick={() => setSelectedTripInfo(null)}
                  className="drawer-close-btn"
                  aria-label="Close destination details"
                >
                  &times;
                </button>
              </div>
              <p>Join {selectedTripInfo.trips} group trips currently open for mates.</p>
              <div className="drawer-tags">
                {selectedTripInfo.tags.map((t, i) => (
                  <span key={i} className="tag">
                    #{t}
                  </span>
                ))}
              </div>
              <button onClick={() => navigate('/login')} className="drawer-action-btn">
                View Trips
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: COMMUNITY & MESSENGER */}
      <section className="community-showcase">
        <div className="community-grid">
          <div className="chat-visual-panel">
            <div className="chat-container-mock">
              <div className="chat-header-mock">
                <div className="active-dots" />
                <h4>Alpine Ascent Crew 🏔️</h4>
                <span>4 Active</span>
              </div>

              <div className="chat-body-mock">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble-anim chat-bubble-mock ${msg.isSelf ? 'is-self' : ''}`}
                  >
                    <span className="chat-bubble-sender">{msg.sender}</span>
                    <p className="chat-bubble-text">{msg.text}</p>
                    <span className="chat-bubble-time">{msg.time}</span>
                  </div>
                ))}

                {isTyping && (
                  <div className="chat-typing-indicator" aria-label="Someone is typing">
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>

              <div className="chat-quick-bar">
                {!quickReplied ? (
                  <>
                    <button
                      type="button"
                      className="chat-quick-chip"
                      onClick={() => handlePreviewReply('Count me in for the ridge! 🎒')}
                    >
                      Count me in! 🎒
                    </button>
                    <button
                      type="button"
                      className="chat-quick-chip"
                      onClick={() => handlePreviewReply('Drop the AI route link 📍')}
                    >
                      Share route 📍
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="chat-quick-cta"
                    onClick={() => navigate('/login')}
                  >
                    Open full encrypted messenger →
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="community-text-panel">
            <span className="accent-tag">Real-Time Crew Chat</span>
            <h2>Coordinate together without the noise</h2>
            <p>
              Form squads instantly. Discuss gear checks, align accommodation splits, and pin itinerary stops inside real-time Socket.IO group rooms.
            </p>
            <div className="community-benefits">
              <div className="benefit-item">
                <span className="material-symbols-outlined icon">forum</span>
                <div>
                  <h4>Auto-Created Trip Rooms</h4>
                  <p>Every departure spins up a dedicated crew chat the moment you match.</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="material-symbols-outlined icon">map</span>
                <div>
                  <h4>Live Itinerary &amp; Expense Sync</h4>
                  <p>Route updates, group polls, and fair cost splits live right next to messages.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: TRAVEL DNA PROFILE */}
      <section className="dna-section">
        <div className="dna-header-text">
          <span className="accent-tag">Travel Matching</span>
          <h2>
            Calculate Compatibility in <span style={{ whiteSpace: 'nowrap' }}>Real-Time</span>
          </h2>
          <p>
            Complete our Travel DNA assessment to match adventure speed, morning routines, and budget style with verified companions.
          </p>

          <div className="dna-filter-pills" role="group" aria-label="Preview Travel DNA archetypes">
            {DNA_ARCHETYPES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`dna-pill ${selectedDnaId === item.id ? 'is-active' : ''}`}
                onClick={() => setSelectedDnaId(item.id)}
              >
                <span>{item.avatar}</span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="dna-showcase-grid">
          {DNA_ARCHETYPES.map((item) => {
            const isHighlighted = selectedDnaId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedDnaId(item.id)}
                className={`dna-card ${isHighlighted ? 'highlight-card' : ''}`}
              >
                <div className="dna-badge">{item.badge}</div>
                <div className="dna-avatar">{item.avatar}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className="dna-stat-bar">
                  <div className="dna-stat-labels">
                    <span>Risk Appetite</span>
                    <strong>{item.pace}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${item.risk}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: FINAL CTA & CINEMATIC ENDING */}
      <section className="final-cta">
        <div className="cta-globe-glow" />
        <div className="cta-content">
          <span className="accent-tag">Ready For Departure</span>
          <h2 className="cta-heading">Your next adventure starts here.</h2>
          <p className="cta-subheading">
            Sign up today, unlock your Travel DNA, and connect with companions heading to the same horizon.
          </p>

          <div className="cta-buttons">
            <Magnetic>
              <button onClick={() => navigate('/signup')} className="cta-btn final-btn-primary">
                <span>Join RoamMate</span>
                <span className="material-symbols-outlined">person_add</span>
              </button>
            </Magnetic>
            <Magnetic>
              <button onClick={() => navigate('/login')} className="cta-btn final-btn-secondary">
                <span>Explore Trips</span>
                <span className="material-symbols-outlined">travel_explore</span>
              </button>
            </Magnetic>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="footer-links-grid">
          <div className="footer-brand">
            <h3>RoamMate</h3>
            <p>Don&apos;t just explore destinations. Connect with people who want to explore them with you.</p>
          </div>
          <div className="footer-link-group">
            <h4>Explore</h4>
            <Link to="/login">Find Matches</Link>
            <Link to="/login">Global Trips</Link>
            <Link to="/login">AI Planner</Link>
          </div>
          <div className="footer-link-group">
            <h4>Community</h4>
            <Link to="/login">Shared Stories</Link>
            <Link to="/login">Safety Guidelines</Link>
            <Link to="/login">FAQ</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 RoamMate. Designed for adventurers. All rights reserved.</p>
          <div className="footer-legal">
            <Link to="/login">Privacy Policy</Link>
            <Link to="/login">Terms of Use</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

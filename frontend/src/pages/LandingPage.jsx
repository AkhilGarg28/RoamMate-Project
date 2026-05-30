import React, { useRef, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import MapGlobe from '../components/MapGlobe';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useTheme } from '../context/ThemeContext';
import Lenis from 'lenis';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LandingPage.css';

gsap.registerPlugin(ScrollTrigger);

// Custom Leaflet pulse icon creation
const createPulseIcon = (color = '#38bdf8') => {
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
    if (center) {
      map.flyTo(center, zoom, {
        animate: true,
        duration: 1.5,
        easeLinearity: 0.25
      });
    }
  }, [center, zoom, map]);
  return null;
}

// Magnetic Button Wrapper for smooth elite mouse interaction
const Magnetic = ({ children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const onMouseMove = (e) => {
      const { clientX, clientY } = e;
      const { left, top, width, height } = element.getBoundingClientRect();
      const x = clientX - (left + width / 2);
      const y = clientY - (top + height / 2);
      
      // Pull towards cursor by 35% of offset
      gsap.to(element, { 
        x: x * 0.35, 
        y: y * 0.35, 
        duration: 0.3, 
        ease: "power2.out" 
      });
    };

    const onMouseLeave = () => {
      gsap.to(element, { 
        x: 0, 
        y: 0, 
        duration: 0.6, 
        ease: "elastic.out(1, 0.3)" 
      });
    };

    element.addEventListener('mousemove', onMouseMove);
    element.addEventListener('mouseleave', onMouseLeave);

    return () => {
      element.removeEventListener('mousemove', onMouseMove);
      element.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return React.cloneElement(children, {
    ref: (el) => {
      ref.current = el;
      if (typeof children.ref === 'function') {
        children.ref(el);
      } else if (children.ref && typeof children.ref === 'object') {
        children.ref.current = el;
      }
    }
  });
};

// Available locations for the map interactive search
const MAP_LOCATIONS = [
  { name: 'Tokyo, Japan', coords: [35.6762, 139.6503], trips: 14, tags: ['Neon Lights', 'Temples', 'Food'] },
  { name: 'Paris, France', coords: [48.8566, 2.3522], trips: 8, tags: ['Art', 'Cafes', 'History'] },
  { name: 'Bali, Indonesia', coords: [-8.4095, 115.1889], trips: 22, tags: ['Surfing', 'Temples', 'Nature'] },
  { name: 'Reykjavik, Iceland', coords: [64.1466, -21.9426], trips: 5, tags: ['Glaciers', 'Northern Lights', 'Trekking'] },
  { name: 'Sydney, Australia', coords: [-33.8688, 151.2093], trips: 11, tags: ['Beaches', 'Opera House', 'Coastal Walk'] },
  { name: 'New York, USA', coords: [40.7128, -74.0060], trips: 19, tags: ['Urban', 'Broadway', 'Central Park'] }
];

export default function LandingPage() {
  const containerRef = useRef(null);
  const cursorRef = useRef(null);
  const cursorFollowerRef = useRef(null);
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();

  // Interactive AI planner tab state
  const [activePlannerTab, setActivePlannerTab] = useState('itinerary');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [mapCenter, setMapCenter] = useState([20, 0]);
  const [mapZoom, setMapZoom] = useState(2);
  const [selectedTripInfo, setSelectedTripInfo] = useState(null);

  // Community Chat Bubbles simulation
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'Alex', text: 'Hey guys! Ready for the Alpine trek next weekend? 🏔️', time: '10:30 AM' },
  ]);
  const [isTyping, setIsTyping] = useState(true);

  // Travel DNA score states
  const [compatibilityScores, setCompatibilityScores] = useState({
    adventure: 85,
    culture: 60,
    chill: 45
  });

  // Handle Lenis smooth scroll and custom cursor logic
  useEffect(() => {
    // 1. Lenis Smooth Scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 2
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Sync with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
    ScrollTrigger.scrollerProxy(document.body, {
      scrollTop(value) {
        if (arguments.length) {
          lenis.scrollTo(value);
        }
        return lenis.scroll;
      },
      getBoundingClientRect() {
        return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
      }
    });

    // 2. Custom Cursor Move
    const cursor = cursorRef.current;
    const follower = cursorFollowerRef.current;

    const onMouseMove = (e) => {
      if (cursor && follower) {
        gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.05, ease: "power2.out" });
        gsap.to(follower, { x: e.clientX, y: e.clientY, duration: 0.25, ease: "power2.out" });
      }
    };

    window.addEventListener('mousemove', onMouseMove);

    // Cursor hover effects on links/buttons
    const hoverTargets = document.querySelectorAll('a, button, [role="button"], .lp-theme-switch, .map-search-item, .planner-tab');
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

    hoverTargets.forEach(target => {
      target.addEventListener('mouseenter', onMouseEnter);
      target.addEventListener('mouseleave', onMouseLeave);
    });

    return () => {
      lenis.destroy();
      window.removeEventListener('mousemove', onMouseMove);
      hoverTargets.forEach(target => {
        target.removeEventListener('mouseenter', onMouseEnter);
        target.removeEventListener('mouseleave', onMouseLeave);
      });
    };
  }, []);

  // Simulate community chat message stream
  useEffect(() => {
    let timer1, timer2, timer3;

    timer1 = setTimeout(() => {
      setIsTyping(false);
      setChatMessages(prev => [
        ...prev,
        { id: 2, sender: 'Sophia', text: 'Stoked! Backpack is packed. Are we doing the sunrise peak? 🌅', time: '10:32 AM' }
      ]);
    }, 3000);

    timer2 = setTimeout(() => {
      setIsTyping(true);
    }, 5500);

    timer3 = setTimeout(() => {
      setIsTyping(false);
      setChatMessages(prev => [
        ...prev,
        { id: 3, sender: 'Liam', text: 'Absolutely! I brought the AI planning route. Weather looks clean! ☀️', time: '10:35 AM' }
      ]);
    }, 8000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  // GSAP animations for storytelling scrolling
  useGSAP(() => {
    // Reveal Hero typography masking
    gsap.from(".hero-char-reveal span", {
      y: 120,
      rotateZ: 4,
      stagger: 0.15,
      duration: 1.2,
      ease: "power4.out"
    });

    gsap.from(".lp-hero-subtitle", {
      opacity: 0,
      y: 30,
      duration: 1,
      delay: 0.6,
      ease: "power2.out"
    });

    gsap.from(".lp-hero-ctas", {
      opacity: 0,
      y: 20,
      duration: 1,
      delay: 0.8,
      ease: "power2.out"
    });

    // 1. Parallax Mountains showcase
    const mountainTl = gsap.timeline({
      scrollTrigger: {
        trigger: ".adventure-showcase",
        start: "top bottom",
        end: "bottom top",
        scrub: true
      }
    });

    mountainTl.to(".parallax-bg-mountains", { yPercent: 30, ease: "none" }, 0)
              .to(".parallax-mid-trek", { yPercent: 12, ease: "none" }, 0)
              .to(".parallax-foreground", { yPercent: 0, ease: "none" }, 0)
              .to(".showcase-title", { yPercent: -40, opacity: 0.8, ease: "none" }, 0);

    // Staggered reveal of destination cards
    gsap.from(".adventure-card", {
      y: 150,
      opacity: 0,
      stagger: 0.25,
      duration: 1,
      scrollTrigger: {
        trigger: ".adventure-cards-grid",
        start: "top 80%",
        end: "bottom 50%",
        scrub: 1
      }
    });

    // 2. Holographic Planner reveal
    gsap.from(".planner-hologram-box", {
      scale: 0.9,
      opacity: 0,
      rotateY: 25,
      duration: 1.5,
      scrollTrigger: {
        trigger: ".planner-showcase",
        start: "top 70%",
        end: "top 30%",
        scrub: 1
      }
    });

    // 3. Map overlay fade in
    gsap.from(".map-interactive-container", {
      y: 100,
      opacity: 0,
      duration: 1,
      scrollTrigger: {
        trigger: ".map-section",
        start: "top 75%",
        end: "top 40%",
        scrub: 1
      }
    });

    // 4. Community Chats bubble reveals
    gsap.from(".chat-bubble-anim", {
      opacity: 0,
      x: -40,
      stagger: 0.3,
      duration: 0.8,
      scrollTrigger: {
        trigger: ".community-showcase",
        start: "top 70%",
        end: "top 30%",
        scrub: 1
      }
    });

    // 5. Travel DNA Quiz cards reveal
    gsap.from(".dna-card", {
      opacity: 0,
      scale: 0.85,
      rotateX: -15,
      stagger: 0.2,
      scrollTrigger: {
        trigger: ".dna-section",
        start: "top 80%",
        end: "top 40%",
        scrub: 1
      }
    });

    // 6. Expanding globe in final CTA
    gsap.from(".cta-globe-glow", {
      scale: 0.5,
      opacity: 0,
      duration: 1.5,
      scrollTrigger: {
        trigger: ".final-cta",
        start: "top 85%",
        end: "top 50%",
        scrub: 1
      }
    });

  }, { scope: containerRef });

  // Handle Search in Map location list
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.trim() === '') {
      setSearchResults([]);
    } else {
      const filtered = MAP_LOCATIONS.filter(loc => 
        loc.name.toLowerCase().includes(query.toLowerCase()) ||
        loc.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
      );
      setSearchResults(filtered);
    }
  };

  // Click on a search suggestion
  const selectLocation = (loc) => {
    setMapCenter(loc.coords);
    setMapZoom(6);
    setSearchQuery(loc.name);
    setSearchResults([]);
    setSelectedTripInfo(loc);
  };

  return (
    <div className="lp-main-wrapper" ref={containerRef}>
      <Navbar />

      {/* Custom Mouse Cursor */}
      <div className="custom-cursor" ref={cursorRef}></div>
      <div className="custom-cursor-follower" ref={cursorFollowerRef}></div>

      {/* 3D Wireframe Globe Layer behind Hero */}
      <div className="lp-hero-canvas-container">
        <Canvas 
          camera={{ position: [0, 0, 5], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{ antialias: false, powerPreference: "high-performance" }}
        >
          <Suspense fallback={null}>
            <MapGlobe />
          </Suspense>
        </Canvas>
      </div>

      {/* SECTION 1: cinematic hero */}
      <section className="hero-section">
        <div className="hero-noise-overlay"></div>
        <div className="hero-content-wrapper">
          <div className="hero-heading-container">
            <h1 className="hero-title hero-char-reveal">
              <span>Find</span> <span>Your</span> <span>Next</span>
            </h1>
            <h1 className="hero-title hero-char-reveal gradient-heading">
              <span>Travel</span> <span>Mate.</span>
            </h1>
          </div>
          
          <p className="lp-hero-subtitle">
            Plan, explore, connect, and travel together with like-minded adventurers. Let AI plan the logistics while you create the connections.
          </p>

          <div className="lp-hero-ctas">
            <Magnetic>
              <button onClick={() => navigate('/login')} className="cta-btn cta-primary">
                <span>Start Exploring</span>
                <span className="material-symbols-outlined">explore</span>
              </button>
            </Magnetic>
            <Magnetic>
              <button onClick={() => navigate('/login')} className="cta-btn cta-secondary">
                <span>Plan with AI</span>
                <span className="material-symbols-outlined">smart_toy</span>
              </button>
            </Magnetic>
          </div>
        </div>

        {/* Cinematic Scroll Indicator */}
        <div className="scroll-indicator">
          <span className="scroll-text">Scroll to Explore</span>
          <div className="scroll-mouse">
            <div className="scroll-wheel"></div>
          </div>
        </div>
      </section>

      {/* SECTION 2: ADVENTURE SHOWCASE (Parallax Depth) */}
      <section className="adventure-showcase">
        <div className="parallax-bg-mountains" style={{ backgroundImage: "url('/images/dest_mountains.png')" }}></div>
        <div className="parallax-mid-trek" style={{ backgroundImage: "url('/images/trek-1.jpg')" }}></div>
        <div className="parallax-foreground"></div>
        
        <div className="showcase-content">
          <h2 className="showcase-title">Adventure becomes better together.</h2>
        </div>

        <div className="adventure-cards-section">
          <div className="adventure-cards-grid">
            <div className="adventure-card">
              <div className="card-image-box">
                <img src="/images/dest_beaches.png" alt="Tropical surfing" loading="lazy" />
              </div>
              <div className="card-info">
                <span className="card-category">Ocean Thrills</span>
                <h3>Surf & Escape</h3>
                <p>Catch rolling breaks and coordinate local stays with coast lovers.</p>
              </div>
            </div>

            <div className="adventure-card">
              <div className="card-image-box">
                <img src="/images/dest_cities.png" alt="Cyberpunk neon alley" loading="lazy" />
              </div>
              <div className="card-info">
                <span className="card-category">Metropolis</span>
                <h3>Neon Exploration</h3>
                <p>Traverse cyberpunk alleyways and sample night markets together.</p>
              </div>
            </div>

            <div className="adventure-card">
              <div className="card-image-box">
                <img src="/images/air-activity.png" alt="Extreme sports skydiving" loading="lazy" />
              </div>
              <div className="card-info">
                <span className="card-category">Adrenaline</span>
                <h3>Sky Diving Crew</h3>
                <p>Push your limits alongside a high-flying squad of skydivers.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: AI TRAVEL PLANNER */}
      <section className="planner-showcase">
        <div className="planner-grid">
          <div className="planner-text-side">
            <span className="accent-tag">AI Planner</span>
            <h2>Futuristic AI Itinerary Planner</h2>
            <p>
              Skip the spreadsheet coordination. Our AI organizes custom travel routes, calculates fair splits, and maps out hourly schedules based on group consensus.
            </p>

            <div className="planner-tabs">
              <button 
                className={`planner-tab ${activePlannerTab === 'budget' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('budget')}
              >
                Smart Budgeting
              </button>
              <button 
                className={`planner-tab ${activePlannerTab === 'itinerary' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('itinerary')}
              >
                Instant Route
              </button>
              <button 
                className={`planner-tab ${activePlannerTab === 'recommend' ? 'active' : ''}`}
                onClick={() => setActivePlannerTab('recommend')}
              >
                Matches & Vibes
              </button>
            </div>
          </div>

          <div className="planner-visual-side">
            <div className="planner-hologram-box">
              <div className="holo-grid"></div>
              
              <AnimatePresence mode="wait">
                {activePlannerTab === 'budget' && (
                  <motion.div 
                    key="budget"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.4 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">payments</span>
                      <h3>Group Split Budget</h3>
                    </div>
                    <div className="holo-body">
                      <div className="budget-progress-bar">
                        <div className="bar-fill" style={{ width: '70%' }}></div>
                      </div>
                      <div className="budget-item">
                        <span>Est. Accommodations</span>
                        <strong>$340 / person</strong>
                      </div>
                      <div className="budget-item">
                        <span>Group Food Pool</span>
                        <strong>$150 / person</strong>
                      </div>
                      <div className="budget-badge">
                        <span>Saving 15% with Group Booking rate</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activePlannerTab === 'itinerary' && (
                  <motion.div 
                    key="itinerary"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.4 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">route</span>
                      <h3>AI Recommended Path</h3>
                    </div>
                    <div className="holo-body">
                      <ul className="route-list">
                        <li>
                          <div className="route-dot active"></div>
                          <span><strong>Day 1:</strong> Tokyo Central neon tour & ramen crawl</span>
                        </li>
                        <li>
                          <div className="route-dot"></div>
                          <span><strong>Day 2:</strong> Bullet train to Kyoto ancient shrines</span>
                        </li>
                        <li>
                          <div className="route-dot"></div>
                          <span><strong>Day 3:</strong> Bamboo forest morning trek</span>
                        </li>
                      </ul>
                    </div>
                  </motion.div>
                )}

                {activePlannerTab === 'recommend' && (
                  <motion.div 
                    key="recommend"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.4 }}
                    className="holo-card"
                  >
                    <div className="holo-header">
                      <span className="material-symbols-outlined">groups</span>
                      <h3>AI Smart Matches</h3>
                    </div>
                    <div className="holo-body">
                      <div className="match-card">
                        <div className="match-avatar">👨‍🚀</div>
                        <div className="match-detail">
                          <h4>Kenji Sato</h4>
                          <span>92% Adventure Match</span>
                        </div>
                      </div>
                      <div className="match-card">
                        <div className="match-avatar">👩‍🎨</div>
                        <div className="match-detail">
                          <h4>Sofia Lin</h4>
                          <span>88% Culture Match</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE WORLD MAP */}
      <section className="map-section">
        <div className="map-section-header">
          <span className="accent-tag">Live Network</span>
          <h2>Explore Connected Trips Globally</h2>
          <p>Find real trips happening right now. Select a trip or query location interests to explore matching squads.</p>
          
          {/* Map Search input */}
          <div className="map-search-wrapper">
            <span className="material-symbols-outlined search-icon">search</span>
            <input 
              type="text" 
              placeholder="Search by city or tag (e.g. Surfing, Tokyo...)" 
              value={searchQuery}
              onChange={handleSearchChange}
              className="map-search-input"
            />
            {searchResults.length > 0 && (
              <ul className="map-search-suggestions">
                {searchResults.map((loc, i) => (
                  <li 
                    key={i} 
                    onClick={() => selectLocation(loc)}
                    className="map-search-item"
                  >
                    <strong>{loc.name}</strong> - {loc.trips} active trips
                  </li>
                ))}
              </ul>
            )}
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
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url={resolvedTheme === 'dark' 
                ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' 
                : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'}
            />
            
            <MapController center={mapCenter} zoom={mapZoom} />

            {/* Glowing trip pins */}
            {MAP_LOCATIONS.map((loc, index) => (
              <Marker 
                key={index} 
                position={loc.coords} 
                icon={createPulseIcon(resolvedTheme === 'dark' ? '#38bdf8' : '#0058bb')}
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
                      {loc.tags.map((t, idx) => <span key={idx} className="popup-tag">#{t}</span>)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Quick detail drawer card */}
          {selectedTripInfo && (
            <div className="map-detail-drawer">
              <div className="drawer-header">
                <h4>{selectedTripInfo.name}</h4>
                <button onClick={() => setSelectedTripInfo(null)} className="drawer-close-btn">&times;</button>
              </div>
              <p>Join {selectedTripInfo.trips} group trips currently planned.</p>
              <div className="drawer-tags">
                {selectedTripInfo.tags.map((t, i) => <span key={i} className="tag">#{t}</span>)}
              </div>
              <button onClick={() => navigate('/login')} className="drawer-action-btn">View Trips</button>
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
                <div className="active-dots"></div>
                <h4>Alpine Ascent Crew 🏔️</h4>
                <span>4 Active</span>
              </div>
              
              <div className="chat-body-mock">
                {chatMessages.map(msg => (
                  <div key={msg.id} className="chat-bubble-anim chat-bubble-mock">
                    <span className="chat-bubble-sender">{msg.sender}</span>
                    <p className="chat-bubble-text">{msg.text}</p>
                    <span className="chat-bubble-time">{msg.time}</span>
                  </div>
                ))}

                {isTyping && (
                  <div className="chat-typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="community-text-panel">
            <span className="accent-tag">Group Chat</span>
            <h2>Coordinate together in real-time</h2>
            <p>
              Form groups instantly. Discuss gear checks, align accommodation budgets, and share location details via encrypted real-time chat widgets.
            </p>
            <div className="community-benefits">
              <div className="benefit-item">
                <span className="material-symbols-outlined icon">forum</span>
                <div>
                  <h4>Instant Group Chats</h4>
                  <p>Auto-generated secure groups for every shared trip.</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="material-symbols-outlined icon">map</span>
                <div>
                  <h4>Interactive Itinerary Sync</h4>
                  <p>Pins routes and locations right inside the chat window.</p>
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
          <h2>Calculate Compatibility in Real-time</h2>
          <p>Complete our Travel DNA assessment to match interests, adventure speed, and budget preferences with other mates.</p>
        </div>

        <div className="dna-showcase-grid">
          <div className="dna-card">
            <div className="dna-badge">92% Match</div>
            <div className="dna-avatar">🔥</div>
            <h3>The Adrenaline Junkie</h3>
            <p>Skydiving, deep-sea diving, mountaineering. You prefer to walk on the edge.</p>
            <div className="dna-stat-bar">
              <span>Risk Appetite</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: '95%' }}></div>
              </div>
            </div>
          </div>

          <div className="dna-card highlight-card">
            <div className="dna-badge">87% Match</div>
            <div className="dna-avatar">🌿</div>
            <h3>Slow Traveler</h3>
            <p>Local cafes, reading in public parks, train rides. You prefer connecting deeply with the land.</p>
            <div className="dna-stat-bar">
              <span>Risk Appetite</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: '30%' }}></div>
              </div>
            </div>
          </div>

          <div className="dna-card">
            <div className="dna-badge">78% Match</div>
            <div className="dna-avatar">🏛️</div>
            <h3>Culture Curator</h3>
            <p>Art galleries, archaeological digs, historical tours. You explore with a guide book.</p>
            <div className="dna-stat-bar">
              <span>Risk Appetite</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: '60%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: FINAL CTA & CINEMATIC ENDING */}
      <section className="final-cta">
        <div className="cta-globe-glow"></div>
        <div className="cta-content">
          <h2 className="cta-heading">Your next adventure starts here.</h2>
          <p className="cta-subheading">Sign up today, build your Travel DNA, and matching with travel mates takes seconds.</p>
          
          <div className="cta-buttons">
            <Magnetic>
              <button onClick={() => navigate('/login')} className="cta-btn final-btn-primary">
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
            <p>Connecting the world, one shared adventure at a time.</p>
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
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Use</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

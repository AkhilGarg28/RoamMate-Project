import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import './LandingPage.css';

export default function LandingPage() {
  
  // Custom Hook Setup for Parallax Arrays
  // ----------------------------------------------------
  
  // Hero Reference
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  // Slow pan background up completely differently than text
  const heroBgY = useTransform(heroScroll, [0, 1], ["0%", "50%"]);
  // Push text down and dissolve
  const heroTextY = useTransform(heroScroll, [0, 1], ["0%", "150%"]);
  const heroOpacity = useTransform(heroScroll, [0, 0.8], [1, 0]);

  // Section 2: Trekking Depth
  const trekRef = useRef(null);
  const { scrollYProgress: trekScroll } = useScroll({
    target: trekRef,
    offset: ["start end", "end start"]
  });
  
  // Deep tracking illusion
  const trekImg1Y = useTransform(trekScroll, [0, 1], [150, -150]);
  const trekImg2Y = useTransform(trekScroll, [0, 1], [300, -300]); 

  // Section 3: Water Sports
  const waterRef = useRef(null);
  const { scrollYProgress: waterScroll } = useScroll({
    target: waterRef,
    offset: ["start end", "end start"]
  });
  
  const waterImg1Y = useTransform(waterScroll, [0, 1], [-150, 150]); 
  const waterImg2Y = useTransform(waterScroll, [0, 1], [-300, 300]);

  // View Triggers for springing elements
  const mapRef = useRef(null);
  const mapInView = useInView(mapRef, { once: false, amount: 0.3 });

  const chatRef = useRef(null);
  const chatInView = useInView(chatRef, { once: false, amount: 0.4 });

  return (
    <div className="lp-main">
      <Navbar />

      {/* 🏔️ SECTION 1: HERO PARALLAX */}
      <section ref={heroRef} className="lp-section lp-hero">
        <motion.img 
          src="/images/hero-bg.jpg" 
          alt="Adventure with friends in the mountains" 
          className="lp-hero-bg"
          style={{ y: heroBgY }}
        />
        <div className="lp-hero-overlay" />
        
        <motion.div 
          className="lp-container lp-hero-content"
          style={{ y: heroTextY, opacity: heroOpacity }}
        >
          <h1 className="lp-hero-title">Find Your Perfect<br/>RoamMate</h1>
          <p className="lp-hero-subtitle">
            Find RoamMates, explore trips, and connect in real-time. Adventure awaits when you never walk alone.
          </p>
        </motion.div>
      </section>

      {/* 🥾 SECTION 2: TREKKING & DEPTH */}
      <section ref={trekRef} className="lp-section">
        <div className="lp-container">
          <div className="lp-content-split">
            <motion.div 
              className="lp-text-block"
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              viewport={{ once: false, amount: 0.3 }}
            >
              <h2>Conquer The<br/>Unknown.</h2>
              <p>Match with travelers who share your pace, your vibe, and your ultimate destination list. Whether you're scaling the Alps or backpacking through Asia, discover your crew.</p>
            </motion.div>
            
            <div className="lp-visual-block">
              <motion.img 
                src="/images/trek-1.jpg" 
                alt="Trekking" 
                className="lp-image-primary"
                style={{ y: trekImg1Y }}
              />
              <motion.img 
                src="/images/air-activity.png" 
                alt="Hot air balloons in the sky" 
                className="lp-image-secondary"
                style={{ y: trekImg2Y }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 🏄‍♂️ SECTION 3: WATER SPORTS (Reverse Layout) */}
      <section ref={waterRef} className="lp-section">
        <div className="lp-container">
          <div className="lp-content-split reverse">
            <motion.div 
              className="lp-text-block"
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              viewport={{ once: false, amount: 0.3 }}
            >
              <h2>Ride The Waves<br/>Together.</h2>
              <p>Looking for a surfing partner in Bali or a kayaking team in Norway? Match with specialists and thrill-seekers globally based on your passions.</p>
            </motion.div>
            
            <div className="lp-visual-block">
              <motion.img 
                src="/images/surf-1.jpg" 
                alt="Surfing" 
                className="lp-image-primary"
                style={{ y: waterImg1Y }}
              />
              <motion.img 
                src="/images/kayak-1.jpg" 
                alt="Kayaking adventure" 
                className="lp-image-secondary"
                style={{ y: waterImg2Y }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 🗺️ SECTION 4: MAP & DISCOVERY */}
      <section ref={mapRef} className="lp-section lp-map-section">
        <div className="lp-container">
           <motion.div 
              className="lp-text-block"
              style={{ textAlign: 'center', marginBottom: '4rem' }}
              initial={{ opacity: 0, y: 50 }}
              animate={mapInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <h2>World-Class Discovery</h2>
              <p style={{ maxWidth: '650px', margin: '0 auto' }}>Navigate interactive global maps powered by cutting-edge technology. Discover hosted trips directly plotted on the globe.</p>
            </motion.div>
            
            <motion.div 
              className="lp-map-ui-mock"
              initial={{ opacity: 0, scale: 0.9, rotateX: 15 }}
              animate={mapInView ? { opacity: 1, scale: 1, rotateX: 0 } : { opacity: 0, scale: 0.9, rotateX: 15 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} 
            >
              <div className="lp-map-overlay" />
              
              {/* Animated Map Pins */}
              <motion.div className="lp-pin lp-pin-1" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 0.4, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-2" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 0.6, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-3" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 0.8, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-4" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 1.0, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-5" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 1.2, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-6" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 1.4, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-7" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 1.6, type: 'spring', bounce: 0.6 }} />
              <motion.div className="lp-pin lp-pin-8" initial={{ y: -80, opacity: 0 }} animate={mapInView ? { y: 0, opacity: 1 } : {}} transition={{ delay: 1.8, type: 'spring', bounce: 0.6 }} />
              
            </motion.div>
        </div>
      </section>

      {/* 💬 SECTION 5: REAL-TIME CHAT */}
      <section ref={chatRef} className="lp-section">
        <div className="lp-container">
          <div className="lp-content-split">
            <div className="lp-visual-block" style={{ height: 'auto' }}>
              <div className="lp-chat-mockup">
                
                <motion.div 
                  className="lp-chat-bubble lp-bubble-left"
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={chatInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                  transition={{ type: "spring", duration: 0.6, delay: 0.2 }}
                >
                  Hey! I noticed you're heading to Tokyo in May too! 🏔️
                </motion.div>
                
                <motion.div 
                  className="lp-chat-bubble lp-bubble-right"
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={chatInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                  transition={{ type: "spring", duration: 0.6, delay: 1.2 }}
                >
                  Yes I am! Planning to hike Mt. Fuji. Have you sorted out the permits?
                </motion.div>
                
                <motion.div 
                  className="lp-chat-bubble lp-bubble-left"
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={chatInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                  transition={{ type: "spring", duration: 0.6, delay: 2.2 }}
                >
                  Actually no. Let's team up? Two heads are better than one! 🤝
                </motion.div>

              </div>
            </div>

            <motion.div 
              className="lp-text-block"
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              viewport={{ once: false, amount: 0.3 }}
            >
              <h2>Coordinate<br/>In Real-Time.</h2>
              <p>Instant messaging powered by low-latency websockets. Form groups, share itineraries, and make vital plans before you even step on the plane.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 🏁 SECTION 6: FOOTER */}
      <footer className="lp-footer">
        <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, ease: "easeOut" }}
           viewport={{ once: true }}
        >
          <h2>Ready to pack?</h2>
          <Link to="/signup" className="lp-footer-cta">Get Started Free</Link>
        </motion.div>

        <div className="lp-footer-links">
          <span>© 2026 RoamMate. All rights reserved.</span>
          <span><Link to="/" style={{color:'inherit', textDecoration: 'none'}}>Terms of Service</Link></span>
          <span><Link to="/" style={{color:'inherit', textDecoration: 'none'}}>Privacy Policy</Link></span>
          <span><Link to="/" style={{color:'inherit', textDecoration: 'none'}}>Contact Support</Link></span>
        </div>
      </footer>

    </div>
  );
}

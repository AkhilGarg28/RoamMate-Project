import React, { useEffect, useRef, useState } from 'react';
import './HeroScrollCanvas.css';

const PART_A_COUNT = 43;
const PART_B_COUNT = 34;

const padFrame = (index) => String(index).padStart(4, '0');

const buildFrameList = (folder, count) =>
  Array.from({ length: count }, (_, idx) => `/frames/${folder}/frame_${padFrame(idx + 1)}.webp`);

const PART_A_URLS = buildFrameList('part-a', PART_A_COUNT);
const PART_B_URLS = buildFrameList('part-b', PART_B_COUNT);

const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
const PassthroughMagnetic = ({ children }) => children;
const smoothStep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const isFrameReady = (frame) => {
  if (!frame) return false;
  if (typeof ImageBitmap !== 'undefined' && frame instanceof ImageBitmap) {
    return frame.width > 0 && frame.height > 0;
  }
  return Boolean(frame.complete && frame.naturalWidth > 0);
};

const getFrameDimensions = (frame) => {
  if (typeof ImageBitmap !== 'undefined' && frame instanceof ImageBitmap) {
    return { w: frame.width, h: frame.height };
  }
  return { w: frame.naturalWidth || 1600, h: frame.naturalHeight || 900 };
};

/**
 * Draw an Image or pre-decoded ImageBitmap using object-fit: cover math with zero GC churn.
 */
function drawCoverFrame(ctx, frame, width, height, alpha = 1) {
  if (!isFrameReady(frame) || alpha <= 0.002) return;
  const { w: frameW, h: frameH } = getFrameDimensions(frame);
  if (frameW === 0 || frameH === 0) return;

  const imgRatio = frameW / frameH;
  const canvasRatio = width / height;

  let drawWidth;
  let drawHeight;
  let offsetX;
  let offsetY;

  if (canvasRatio > imgRatio) {
    drawWidth = width;
    drawHeight = width / imgRatio;
    offsetX = 0;
    offsetY = (height - drawHeight) * 0.5;
  } else {
    drawHeight = height;
    drawWidth = height * imgRatio;
    offsetX = (width - drawWidth) * 0.5;
    offsetY = 0;
  }

  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha;
  ctx.drawImage(frame, offsetX, offsetY, drawWidth, drawHeight);
  ctx.globalAlpha = prevAlpha;
}

/**
 * Find the closest decoded frame near targetIdx along with its index so adjacent sub-frame blending stays seamless.
 */
function findNearestLoadedEntry(frames, targetIdx) {
  if (isFrameReady(frames[targetIdx])) return { frame: frames[targetIdx], index: targetIdx };

  for (let offset = 1; offset < frames.length; offset += 1) {
    const prevIdx = targetIdx - offset;
    if (prevIdx >= 0 && isFrameReady(frames[prevIdx])) {
      return { frame: frames[prevIdx], index: prevIdx };
    }
    const nextIdx = targetIdx + offset;
    if (nextIdx < frames.length && isFrameReady(frames[nextIdx])) {
      return { frame: frames[nextIdx], index: nextIdx };
    }
  }
  return null;
}

/**
 * Draw continuous sub-frame optical cross-dissolve between floor & ceil frames so 240Hz displays render unique interpolated frames on every refresh.
 */
function drawInterpolatedSegment(ctx, frames, continuousIdx, width, height, segmentAlpha = 1) {
  if (segmentAlpha <= 0.002) return;
  const maxIdx = frames.length - 1;
  const clamped = clamp(continuousIdx, 0, maxIdx);
  const floorIdx = Math.floor(clamped);
  const ceilIdx = Math.min(maxIdx, floorIdx + 1);
  const frac = clamped - floorIdx;

  const floorEntry = findNearestLoadedEntry(frames, floorIdx);
  if (!floorEntry) return;

  drawCoverFrame(ctx, floorEntry.frame, width, height, segmentAlpha);

  if (frac > 0.01 && ceilIdx !== floorEntry.index && isFrameReady(frames[ceilIdx])) {
    drawCoverFrame(ctx, frames[ceilIdx], width, height, segmentAlpha * frac);
  }
}

export default function HeroScrollCanvas({ onNavigateLogin, onExploreMap, MagneticWrapper, lenisRef }) {
  const runwayRef = useRef(null);
  const stickyRef = useRef(null);
  const canvasRef = useRef(null);
  const progressFillRef = useRef(null);

  const partAImagesRef = useRef([]);
  const partBImagesRef = useRef([]);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const renderedProgressRef = useRef(-1);
  const isInViewRef = useRef(true);
  const rafIdRef = useRef(null);
  const lastFrameTimeRef = useRef(0);
  const lastChapterRef = useRef(0);
  const metricsRef = useRef({ top: 0, maxScroll: 1, cssWidth: 1280, cssHeight: 720, dpr: 1, ctx: null });

  const [activeChapter, setActiveChapter] = useState(0);
  const [loadPercent, setLoadPercent] = useState(0);
  const [firstFrameReady, setFirstFrameReady] = useState(false);

  const Magnetic = MagneticWrapper || PassthroughMagnetic;

  useEffect(() => {
    let isCancelled = false;
    isInViewRef.current = true;
    rafIdRef.current = null;
    renderedProgressRef.current = -1;
    lastFrameTimeRef.current = 0;
    const totalFrames = PART_A_COUNT + PART_B_COUNT;
    let loadedCount = 0;

    partAImagesRef.current = new Array(PART_A_COUNT);
    partBImagesRef.current = new Array(PART_B_COUNT);

    const markLoaded = () => {
      if (isCancelled) return;
      loadedCount += 1;
      setLoadPercent(Math.round((loadedCount / totalFrames) * 100));
    };

    const syncCanvasMetrics = () => {
      const canvas = canvasRef.current;
      const runway = runwayRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = canvas.clientWidth || window.innerWidth || 1280;
      const cssHeight = canvas.clientHeight || window.innerHeight || 720;
      const targetW = Math.max(1, Math.floor(cssWidth * dpr));
      const targetH = Math.max(1, Math.floor(cssHeight * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = metricsRef.current.ctx || canvas.getContext('2d', { alpha: false, desynchronized: true });
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }

      const runwayTop = runway ? runway.getBoundingClientRect().top + window.scrollY : 0;
      const maxScroll = runway ? Math.max(1, runway.offsetHeight - window.innerHeight) : 1;

      metricsRef.current = {
        top: runwayTop,
        maxScroll,
        cssWidth,
        cssHeight,
        dpr,
        ctx
      };
    };

    const renderFrame = (progress, force = false) => {
      if (!force && Math.abs(renderedProgressRef.current - progress) < 0.00012) {
        return;
      }
      const { ctx } = metricsRef.current;
      if (!ctx) {
        syncCanvasMetrics();
        if (!metricsRef.current.ctx) return;
      }

      const activeCtx = metricsRef.current.ctx;
      const w = metricsRef.current.cssWidth;
      const h = metricsRef.current.cssHeight;
      renderedProgressRef.current = progress;

      // Segment timeline:
      // 0.00 -> 0.50: Part A (Himalayan ridge trekkers) with continuous sub-frame dissolve
      // 0.44 -> 0.56: Extended silk crossfade cleanly bridging the cut window
      // 0.50 -> 1.00: Part B (Top-down snowy road, SUV & glacial river)
      const partANorm = clamp(progress / 0.5, 0, 1);
      const partBNorm = clamp((progress - 0.5) / 0.5, 0, 1);
      const floatIdxA = partANorm * (PART_A_COUNT - 1);
      const floatIdxB = partBNorm * (PART_B_COUNT - 1);

      const crossfadeAlpha = smoothStep(0.44, 0.56, progress);

      if (crossfadeAlpha <= 0.002) {
        drawInterpolatedSegment(activeCtx, partAImagesRef.current, floatIdxA, w, h, 1);
      } else if (crossfadeAlpha >= 0.998) {
        drawInterpolatedSegment(activeCtx, partBImagesRef.current, floatIdxB, w, h, 1);
      } else {
        drawInterpolatedSegment(activeCtx, partAImagesRef.current, floatIdxA, w, h, 1);
        drawInterpolatedSegment(activeCtx, partBImagesRef.current, floatIdxB, w, h, crossfadeAlpha);

        const mistAlpha = Math.sin(crossfadeAlpha * Math.PI) * 0.16;
        if (mistAlpha > 0.004) {
          activeCtx.fillStyle = `rgba(2, 6, 23, ${mistAlpha.toFixed(3)})`;
          activeCtx.fillRect(0, 0, w, h);
        }
      }
    };

    const loadImage = (url, targetArr, index, isPriority = false) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        if (isPriority) {
          img.fetchPriority = 'high';
        }
        img.onload = async () => {
          if (isCancelled) {
            resolve();
            return;
          }
          let storedFrame = img;
          try {
            if (typeof img.decode === 'function') {
              await img.decode();
            }
            if (!isCancelled && typeof createImageBitmap === 'function') {
              storedFrame = await createImageBitmap(img);
            }
          } catch {
            storedFrame = img;
          }

          if (isCancelled) {
            if (typeof ImageBitmap !== 'undefined' && storedFrame instanceof ImageBitmap) {
              storedFrame.close();
            }
            resolve();
            return;
          }

          targetArr[index] = storedFrame;
          if (isPriority && !isCancelled) {
            setFirstFrameReady(true);
            syncCanvasMetrics();
            renderFrame(currentProgressRef.current, true);
          }
          markLoaded();
          resolve();
        };
        img.onerror = () => {
          markLoaded();
          resolve();
        };
        img.src = url;
      });

    const updateDomChoreography = (p) => {
      const stickyEl = stickyRef.current;
      if (stickyEl) {
        stickyEl.style.setProperty('--hero-progress', p.toFixed(5));
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleY(${Math.max(0.04, p).toFixed(5)})`;
      }

      const nextChapter = p < 0.38 ? 0 : p < 0.72 ? 1 : 2;
      if (nextChapter !== lastChapterRef.current) {
        lastChapterRef.current = nextChapter;
        setActiveChapter(nextChapter);
      }
    };

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (now) => {
      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;

      if (prefersReducedMotion || Math.abs(diff) < 0.00018) {
        currentProgressRef.current = target;
        renderFrame(target);
        updateDomChoreography(target);
        rafIdRef.current = null;
        lastFrameTimeRef.current = 0;
        return;
      }

      // Frame-rate independent exponential damping so 60Hz, 120Hz, and 240Hz share identical fluid inertia
      const prevTime = lastFrameTimeRef.current || now - 4.16;
      const dt = clamp((now - prevTime) / 1000, 0.001, 0.05);
      lastFrameTimeRef.current = now;

      const dampAlpha = 1 - Math.exp(-12.5 * dt);
      const next = current + diff * dampAlpha;
      currentProgressRef.current = next;
      renderFrame(next);
      updateDomChoreography(next);

      if (isInViewRef.current) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
        lastFrameTimeRef.current = 0;
      }
    };

    const startLoop = () => {
      if (!rafIdRef.current && isInViewRef.current) {
        lastFrameTimeRef.current = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      const { top, maxScroll } = metricsRef.current;
      const scrollY = window.scrollY;
      const viewportBottom = scrollY + window.innerHeight;
      const inView = viewportBottom > top && scrollY < top + maxScroll + window.innerHeight;
      isInViewRef.current = inView;
      const raw = clamp((scrollY - top) / maxScroll, 0, 1);
      targetProgressRef.current = raw;
      if (inView) {
        startLoop();
      }
    };

    const handleResize = () => {
      syncCanvasMetrics();
      handleScroll();
      renderFrame(currentProgressRef.current, true);
    };

    // Progressive batch preloader: Frame 1 immediate, remaining 76 frames decoded cleanly in parallel
    const preloadRemaining = async () => {
      const queue = [
        ...PART_A_URLS.slice(1).map((url, idx) => ({ url, arr: partAImagesRef.current, index: idx + 1 })),
        ...PART_B_URLS.map((url, idx) => ({ url, arr: partBImagesRef.current, index: idx }))
      ];

      const CONCURRENCY = 8;
      let cursor = 0;
      const worker = async () => {
        while (cursor < queue.length && !isCancelled) {
          const item = queue[cursor];
          cursor += 1;
          await loadImage(item.url, item.arr, item.index, false);
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    };

    let idleTimerId = null;
    const scheduleRemainingPreload = () => {
      if (isCancelled) return;
      idleTimerId = window.setTimeout(() => {
        if (!isCancelled) preloadRemaining();
      }, 90);
    };

    syncCanvasMetrics();
    loadImage(PART_A_URLS[0], partAImagesRef.current, 0, true).then(() => {
      if (isCancelled) return;
      if (document.readyState === 'complete') {
        scheduleRemainingPreload();
      } else {
        window.addEventListener('load', scheduleRemainingPreload, { once: true });
        idleTimerId = window.setTimeout(scheduleRemainingPreload, 400);
      }
    });

    handleResize();
    updateDomChoreography(currentProgressRef.current);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined' && runwayRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInViewRef.current = Boolean(entry?.isIntersecting);
          if (isInViewRef.current) {
            handleScroll();
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(runwayRef.current);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && stickyRef.current) {
      resizeObserver = new ResizeObserver(() => {
        syncCanvasMetrics();
        renderFrame(currentProgressRef.current, true);
      });
      resizeObserver.observe(stickyRef.current);
    }

    return () => {
      isCancelled = true;
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('load', scheduleRemainingPreload);
      if (idleTimerId) window.clearTimeout(idleTimerId);
      if (observer) observer.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (typeof ImageBitmap !== 'undefined') {
        [...partAImagesRef.current, ...partBImagesRef.current].forEach((f) => {
          if (f instanceof ImageBitmap) f.close();
        });
      }
    };
  }, []);

  const jumpToProgress = (targetFraction) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    const destinationY = runwayTop + maxScroll * targetFraction;
    if (lenisRef?.current && typeof lenisRef.current.scrollTo === 'function') {
      lenisRef.current.scrollTo(destinationY, { duration: 1.15 });
    } else {
      window.scrollTo({
        top: destinationY,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section
      ref={runwayRef}
      className="hero-section hero-scroll-runway"
      aria-label="RoamMate Alpine Expedition Scroll Experience"
    >
      <div
        ref={stickyRef}
        className="hero-sticky-viewport"
        data-chapter={activeChapter}
      >
        {/* Instant poster fallback while frame 0001 decodes */}
        <div
          className={`hero-poster-fallback ${firstFrameReady ? 'is-hidden' : ''}`}
          style={{ backgroundImage: "url('/frames/part-a/frame_0001.webp')" }}
          aria-hidden="true"
        />

        {/* 60fps Hardware-Accelerated Scroll Canvas */}
        <canvas ref={canvasRef} className="hero-sequence-canvas" aria-hidden="true" />

        {/* Multi-stop editorial contrast scrims */}
        <div className="hero-canvas-scrim" aria-hidden="true" />
        <div className="hero-bottom-fade" aria-hidden="true" />

        {/* Subtle preload hairline (only visible during initial buffer) */}
        {loadPercent < 98 && (
          <div className="hero-preload-bar" aria-hidden="true">
            <div className="hero-preload-fill" style={{ width: `${loadPercent}%` }} />
          </div>
        )}

        {/* CHAPTER 1: HERO OPENING (0% - 38%) */}
        <div className={`hero-chapter hero-chapter-1 ${activeChapter === 0 ? 'is-active' : 'is-exiting'}`}>
          <div className="hero-content-wrapper">
            <div className="hero-eyebrow-pill">
              <span className="eyebrow-pulse" />
              <span>MANALI RIDGE • 3,420M • LIVE EXPEDITIONS</span>
            </div>

            <div className="hero-heading-container">
              <h1 className="hero-title hero-char-reveal">
                <span>Find</span> <span>Your</span> <span>Next</span>
              </h1>
              <h1 className="hero-title hero-char-reveal gradient-heading">
                <span>Travel</span> <span>Mate.</span>
              </h1>
            </div>

            <p className="lp-hero-subtitle">
              Don&apos;t just explore destinations. Connect with people who want to explore them with you.
            </p>

            <div className="lp-hero-ctas">
              <Magnetic>
                <button onClick={onNavigateLogin} className="cta-btn cta-primary">
                  <span>Start Exploring</span>
                  <span className="material-symbols-outlined">explore</span>
                </button>
              </Magnetic>
              <Magnetic>
                <button onClick={onNavigateLogin} className="cta-btn cta-secondary">
                  <span>Plan with AI</span>
                  <span className="material-symbols-outlined">smart_toy</span>
                </button>
              </Magnetic>
            </div>

            <div className="hero-trust-strip">
              <div className="hero-trust-avatars" aria-hidden="true">
                <span>AR</span>
                <span>SL</span>
                <span>KM</span>
              </div>
              <span>12,400+ verified travelers forming squads across 48 countries</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => jumpToProgress(0.52)}
            className="scroll-indicator"
            aria-label="Scroll to descend the ridge"
          >
            <span className="scroll-text">Scroll to Descend</span>
            <div className="scroll-mouse">
              <div className="scroll-wheel" />
            </div>
          </button>
        </div>

        {/* CHAPTER 2: MID-AIR TRANSITION / TRAVEL DNA (40% - 70%) */}
        <div className={`hero-chapter hero-chapter-2 ${activeChapter === 1 ? 'is-active' : ''}`}>
          <div className="hero-editorial-glass">
            <span className="chapter-tag">02 / TRAVEL DNA MATCHING</span>
            <h2>Same summit. Same pace.</h2>
            <p>
              RoamMate pairs hikers, road-trippers, and slow explorers by risk appetite, budget comfort, and daily rhythm—before anyone books a ticket.
            </p>
            <div className="hero-telemetry-chips">
              <span className="telemetry-chip">
                <span className="material-symbols-outlined">verified_user</span>
                ID Verified Crew
              </span>
              <span className="telemetry-chip">
                <span className="material-symbols-outlined">hub</span>
                94% DNA Compatibility
              </span>
              <span className="telemetry-chip">
                <span className="material-symbols-outlined">payments</span>
                Fair Split Ledger
              </span>
            </div>
          </div>
        </div>

        {/* CHAPTER 3: VALLEY ROAD & GLACIAL RIVER (72% - 100%) */}
        <div className={`hero-chapter hero-chapter-3 ${activeChapter === 2 ? 'is-active' : ''}`}>
          <div className="hero-valley-lower-third">
            <div className="valley-copy">
              <span className="chapter-tag">03 / LIVE CONVOY &amp; AI ROUTE SYNC</span>
              <h2>One route. Zero spreadsheet chaos.</h2>
              <p>
                From ridge trails to winding valley highways—track live Leaflet routes, sync AI itineraries, and chat with your crew in real time.
              </p>
            </div>
            <div className="valley-actions">
              <button onClick={onExploreMap} className="cta-btn cta-primary">
                <span>Explore Live Map</span>
                <span className="material-symbols-outlined">south</span>
              </button>
              <button onClick={onNavigateLogin} className="cta-btn cta-secondary">
                <span>Build Your Squad</span>
                <span className="material-symbols-outlined">group_add</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT-EDGE ELEVATION PROGRESS RAIL */}
        <aside className="hero-progress-rail" aria-label="Story chapters">
          <div className="rail-track">
            <div ref={progressFillRef} className="rail-fill" />
          </div>
          <div className="rail-stops">
            <button
              type="button"
              onClick={() => jumpToProgress(0)}
              aria-label="Jump to Chapter 1: Ridge"
              className={`rail-stop ${activeChapter === 0 ? 'is-active' : ''}`}
            >
              <span className="rail-dot" />
              <span className="rail-label">01 Ridge</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToProgress(0.52)}
              aria-label="Jump to Chapter 2: DNA Matching"
              className={`rail-stop ${activeChapter === 1 ? 'is-active' : ''}`}
            >
              <span className="rail-dot" />
              <span className="rail-label">02 DNA</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToProgress(0.88)}
              aria-label="Jump to Chapter 3: Valley Route"
              className={`rail-stop ${activeChapter === 2 ? 'is-active' : ''}`}
            >
              <span className="rail-dot" />
              <span className="rail-label">03 Valley</span>
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

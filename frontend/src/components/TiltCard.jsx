import { useCallback, useRef } from 'react';

/**
 * TiltCard — pointer-driven 3D tilt wrapper (Midnight Atlas).
 *
 * Renders a div that leans toward the cursor with a soft perspective
 * rotation and settles back on leave. Disabled for touch pointers and
 * when the user prefers reduced motion, so it never fights scrolling
 * or accessibility settings.
 *
 * Usage:
 *   <TiltCard className="glass-card" maxTilt={7}>…</TiltCard>
 */
export default function TiltCard({
  children,
  className = '',
  maxTilt = 7,
  lift = 6,
  style,
  ...rest
}) {
  const ref = useRef(null);
  const frame = useRef(null);

  const motionAllowed = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handleMove = useCallback(
    (event) => {
      const el = ref.current;
      if (!el || !motionAllowed()) return;
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el.style.transform =
          `perspective(1100px) rotateX(${(-py * maxTilt).toFixed(2)}deg) ` +
          `rotateY(${(px * maxTilt).toFixed(2)}deg) translateY(-${lift}px)`;
      });
    },
    [maxTilt, lift]
  );

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (frame.current) cancelAnimationFrame(frame.current);
    el.style.transform = '';
  }, []);

  return (
    <div
      ref={ref}
      className={`tilt-card ${className}`.trim()}
      style={{ transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)', ...style }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      {children}
    </div>
  );
}

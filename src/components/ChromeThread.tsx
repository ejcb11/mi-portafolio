import React, { useEffect, useRef } from 'react';

const SAMPLES = 480;
const NECK = 260;
const PINCH = 180;
const SEGMENTS = 36;

/**
 * A drop of liquid chrome that stretches out of the hero figure, pinches off and falls down the
 * page as the user scrolls; scrolling back up reels it into the figure again. It lives between section backgrounds and section content: sections marked with
 * `data-thread-cover` sit above it, so the drop dives behind them and resurfaces below.
 */
export const ChromeThread: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const main = svg?.parentElement;
    if (!svg || !main) return;

    const measure = svg.querySelector<SVGPathElement>('[data-thread-route]');
    const glintPath = svg.querySelector<SVGPathElement>('[data-thread-glint]');
    const shapes = Array.from(svg.querySelectorAll<SVGPathElement>('[data-thread-shape]'));
    const beads = Array.from(svg.querySelectorAll<SVGCircleElement>('[data-thread-bead]'));
    if (!measure || !glintPath) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let table: { y: number; length: number }[] = [];
    let totalLength = 0;
    let startY = 0;
    let drop = 0;
    let headRadius = 0;
    let stretch = 1;
    let stretchVelocity = 0;
    let agitation = 0;
    let phase = 0;
    let current = 0;
    let frame = 0;

    const build = () => {
      const width = main.clientWidth;
      const height = main.offsetHeight;
      const mainTop = main.getBoundingClientRect().top;
      const viewport = window.innerHeight;
      const narrow = width < 640;
      const edge = narrow ? 0.1 : 0.06;
      headRadius = narrow ? 9 : 15;
      drop = narrow ? 120 : 200;

      const source = main.querySelector<HTMLElement>('[data-thread-source]');
      const sourceRect = source?.getBoundingClientRect();
      const points: [number, number][] = [
        sourceRect
          ? [sourceRect.left + sourceRect.width / 2, sourceRect.top - mainTop + sourceRect.height / 2]
          : [width / 2, 0],
      ];

      // One bend per ~0.7 viewport of visible section, alternating page sides.
      let side = points[0][0] > width / 2 ? 1 : 0;
      for (const section of Array.from(main.children)) {
        if (section === (svg as Element) || section.hasAttribute('data-thread-cover')) continue;
        const rect = section.getBoundingClientRect();
        const top = rect.top - mainTop;
        const bends = Math.max(1, Math.round(rect.height / (viewport * 0.7)));
        for (let i = 0; i < bends; i++) {
          const y = top + (rect.height * (i + 0.5)) / bends;
          if (y <= points[points.length - 1][1] + 120) continue;
          side = 1 - side;
          points.push([width * (side ? 1 - edge : edge), y]);
        }
      }
      points.push([width / 2, height]);

      let d = `M ${points[0][0]} ${points[0][1]}`;
      for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        const midY = (y0 + y1) / 2;
        d += ` C ${x0} ${midY}, ${x1} ${midY}, ${x1} ${y1}`;
      }

      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.style.height = `${height}px`;
      measure.setAttribute('d', d);

      totalLength = measure.getTotalLength();
      table = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const length = (totalLength * i) / SAMPLES;
        table.push({ y: measure.getPointAtLength(length).y, length });
      }
      startY = points[0][1];
      current = targetLength();
      draw();
    };

    // The tip trails the reader at ~62% of the viewport once it has left the hero figure.
    const targetLength = () => {
      const viewport = window.innerHeight;
      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const scrolled = window.scrollY;
      const release = Math.min(scrolled / (viewport * 0.8), 1);
      const y = scrolled - mainTop + startY + (viewport * 0.62 - startY) * release;

      let low = 0;
      let high = table.length - 1;
      if (!table.length || y <= table[0].y) return 0;
      if (y >= table[high].y) return totalLength;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (table[mid].y < y) low = mid;
        else high = mid;
      }
      const a = table[low];
      const b = table[high];
      return a.length + ((y - a.y) / (b.y - a.y || 1)) * (b.length - a.length);
    };

    const draw = () => {
      // The strand stretches out of the figure up to NECK, then pinches off: its tail leaves the
      // figure and the strand contracts into a falling drop of length `drop * stretch`.
      const pinch = Math.min(Math.max((current - NECK) / PINCH, 0), 1);
      const free = drop * stretch;
      const visible = Math.min(current, free + (NECK - free) * (1 - pinch) ** 2);
      const tail = current - visible;
      if (visible < 2) {
        shapes.forEach((shape) => shape.setAttribute('d', ''));
        glintPath.setAttribute('d', '');
        beads.forEach((bead) => bead.setAttribute('r', '0'));
        return;
      }

      // Volume is kept: a stretched drop gets thinner, a squashed one fatter.
      const radius = headRadius / Math.sqrt(stretch);
      const left: string[] = [];
      const right: string[] = [];
      const glint: string[] = [];
      let previous = measure.getPointAtLength(tail);
      let lastRadius = radius;
      for (let i = 0; i <= SEGMENTS; i++) {
        const u = i / SEGMENTS;
        const point = measure.getPointAtLength(tail + visible * u);
        const next = i < SEGMENTS ? measure.getPointAtLength(tail + visible * (u + 1 / SEGMENTS)) : point;
        const tx = next.x - previous.x;
        const ty = next.y - previous.y;
        const norm = Math.hypot(tx, ty) || 1;
        const nx = -ty / norm;
        const ny = tx / norm;

        // Attached: wide root melting out of the figure, thin neck, heavy tip.
        const attached = 1.5 * (1 - u) ** 3 + 0.2 + 0.8 * u ** 4;
        // Free: teardrop tapering to a point at the tail.
        const teardrop = 0.08 + 0.92 * u ** 1.7;
        const ripple = 1 + 0.22 * agitation * Math.sin(u * 9 - phase) * (1 - u * 0.5);
        const r = radius * (attached + (teardrop - attached) * pinch) * ripple;

        left.push(`${(point.x + nx * r).toFixed(1)} ${(point.y + ny * r).toFixed(1)}`);
        right.push(`${(point.x - nx * r).toFixed(1)} ${(point.y - ny * r).toFixed(1)}`);
        if (u > 0.3) {
          glint.push(`${(point.x + nx * r * 0.45).toFixed(1)} ${(point.y + ny * r * 0.45).toFixed(1)}`);
        }
        previous = point;
        lastRadius = r;
      }

      const cap = lastRadius.toFixed(1);
      const outline = `M ${left.join(' L ')} A ${cap} ${cap} 0 0 0 ${right[SEGMENTS]} L ${right
        .reverse()
        .join(' L ')} Z`;
      shapes.forEach((shape) => shape.setAttribute('d', outline));
      glintPath.setAttribute('d', glint.length > 1 ? `M ${glint.join(' L ')}` : '');
      glintPath.style.strokeWidth = `${radius * 0.16}px`;

      // Beads shed by the tail once the drop is free; they merge back while it is attached.
      beads.forEach((bead, i) => {
        const at = tail - radius * (3.2 + i * 3.4) * (0.6 + 0.4 * stretch);
        const size = pinch * radius * (0.34 - i * 0.12) * (1 + 0.3 * agitation * Math.sin(phase + i * 2));
        if (at <= 0 || size <= 0) {
          bead.setAttribute('r', '0');
          return;
        }
        const point = measure.getPointAtLength(at);
        bead.setAttribute('cx', point.x.toFixed(1));
        bead.setAttribute('cy', point.y.toFixed(1));
        bead.setAttribute('r', size.toFixed(1));
      });
    };

    const tick = () => {
      const delta = targetLength() - current;
      const step = reducedMotion ? delta : delta * 0.14;
      current += step;

      if (reducedMotion) {
        draw();
        frame = 0;
        return;
      }

      // Underdamped spring: the drop stretches with speed and squashes back when it stops.
      const speed = Math.min(Math.abs(step) / 34, 1);
      stretchVelocity = (stretchVelocity + (1 + speed * 0.9 - stretch) * 0.16) * 0.8;
      stretch += stretchVelocity;
      agitation += (Math.max(speed, Math.min(Math.abs(stretchVelocity) * 12, 1)) - agitation) * 0.12;
      phase += 0.22;
      draw();

      const settled =
        Math.abs(delta) < 0.5 &&
        Math.abs(stretch - 1) < 0.004 &&
        Math.abs(stretchVelocity) < 0.002 &&
        agitation < 0.02;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    build();
    const resizeObserver = new ResizeObserver(build);
    resizeObserver.observe(main);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      preserveAspectRatio="none"
      className="chrome-thread absolute top-0 left-0 w-full z-[1] pointer-events-none overflow-visible"
    >
      <defs>
        <linearGradient id="chrome-thread-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a2440" />
          <stop offset="0.3" stopColor="#c9c2e8" />
          <stop offset="0.5" stopColor="#3b3261" />
          <stop offset="0.7" stopColor="#b9a8ff" />
          <stop offset="1" stopColor="#e9ecf5" />
        </linearGradient>
        <radialGradient id="chrome-thread-drop" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#b9a8ff" />
          <stop offset="0.7" stopColor="#2a2440" />
          <stop offset="1" stopColor="#0c0b12" />
        </radialGradient>
      </defs>
      <path data-thread-route fill="none" stroke="none" />
      <path data-thread-shape className="chrome-thread-shadow" />
      <path data-thread-shape className="chrome-thread-body" fill="url(#chrome-thread-body)" />
      <path data-thread-glint className="chrome-thread-glint" />
      <circle data-thread-bead className="chrome-thread-bead" fill="url(#chrome-thread-drop)" />
      <circle data-thread-bead className="chrome-thread-bead" fill="url(#chrome-thread-drop)" />
    </svg>
  );
};

import React, { useEffect, useRef } from 'react';

const SAMPLES = 480;
const NECK = 260;
const PINCH = 180;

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

    const strokes = Array.from(svg.querySelectorAll<SVGPathElement>('path'));
    const head = svg.querySelector<SVGGElement>('[data-thread-head]');
    const measure = strokes[0];
    if (!measure || !head) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let table: { y: number; length: number }[] = [];
    let totalLength = 0;
    let startY = 0;
    let drop = 0;
    let current = 0;
    let frame = 0;

    const build = () => {
      const width = main.clientWidth;
      const height = main.offsetHeight;
      const mainTop = main.getBoundingClientRect().top;
      const viewport = window.innerHeight;
      const narrow = width < 640;
      const edge = narrow ? 0.1 : 0.06;
      const thickness = narrow ? 5 : 11;
      drop = narrow ? 110 : 190;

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
      svg.style.setProperty('--thread-width', `${thickness}px`);
      head.style.setProperty('--thread-head', `${thickness * 1.25}px`);
      strokes.forEach((stroke) => stroke.setAttribute('d', d));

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
      // figure and the strand contracts into a falling drop of length `drop`.
      const pinch = Math.min(Math.max((current - NECK) / PINCH, 0), 1);
      const visible = Math.min(current, drop + (NECK - drop) * (1 - pinch) ** 2);
      const tail = current - visible;
      strokes.forEach((stroke) => {
        stroke.style.strokeDasharray = `${visible} ${totalLength}`;
        stroke.style.strokeDashoffset = `${-tail}`;
      });
      const tip = measure.getPointAtLength(current);
      head.setAttribute('transform', `translate(${tip.x} ${tip.y})`);
      head.style.opacity = current > 4 ? '1' : '0';
    };

    const tick = () => {
      const target = targetLength();
      const delta = target - current;
      if (reducedMotion || Math.abs(delta) < 0.5) {
        current = target;
        draw();
        frame = 0;
        return;
      }
      current += delta * 0.14;
      draw();
      frame = requestAnimationFrame(tick);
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
      <path className="chrome-thread-shadow" />
      <path className="chrome-thread-rim" />
      <path className="chrome-thread-body" stroke="url(#chrome-thread-body)" />
      <path className="chrome-thread-glint" />
      <g data-thread-head style={{ opacity: 0 }}>
        <circle className="chrome-thread-drop" fill="url(#chrome-thread-drop)" />
      </g>
    </svg>
  );
};

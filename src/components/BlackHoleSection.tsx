import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BLACK_HOLE_FRAGMENT, BLACK_HOLE_VERTEX } from './ui/blackHoleShader';

const QUALITY_SCALES = [1, 0.8, 0.62, 0.48];

export const BlackHoleSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const container = mountRef.current;
    if (!section || !container) return;

    const isMobile = window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const uniforms = {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uFlare: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uCamBasis: { value: new THREE.Matrix3() },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: BLACK_HOLE_VERTEX,
      fragmentShader: BLACK_HOLE_FRAGMENT,
      defines: { STEPS: isMobile ? 90 : 150 },
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(geometry, material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const camera = new THREE.Camera();

    let quality = isMobile ? 1 : 0;
    const applySize = () => {
      const ratio = Math.min(window.devicePixelRatio, 1.25) * QUALITY_SCALES[quality];
      renderer.setPixelRatio(ratio);
      renderer.setSize(container.clientWidth, container.clientHeight, false);
      renderer.getDrawingBufferSize(uniforms.uResolution.value);
    };
    applySize();

    let pointerX = 0;
    let pointerY = 0;
    let orbit = 0;
    let lift = 0;
    let isVisible = true;
    let needsFrame = true;
    let flare = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
      pointerY = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
      needsFrame = true;
    };
    const handleResize = () => {
      applySize();
      needsFrame = true;
    };
    const handleScroll = () => {
      needsFrame = true;
    };
    const handleClick = () => {
      if (!reducedMotion) flare = 0.0001;
    };
    section.addEventListener('click', handleClick);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const worldUp = new THREE.Vector3();

    const updateCamera = () => {
      const rect = section.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const progress = THREE.MathUtils.clamp((viewport - rect.top) / (viewport + rect.height), 0, 1);

      // Scrolling dives towards the hole and rises above the disk.
      const distance = THREE.MathUtils.lerp(23, 12.5, progress);
      const elevation = THREE.MathUtils.lerp(0.05, 0.2, progress) + lift * 0.08;
      const azimuth = 0.6 + orbit * 0.35;
      uniforms.uCamPos.value.set(
        Math.cos(elevation) * Math.sin(azimuth) * distance,
        Math.sin(elevation) * distance,
        Math.cos(elevation) * Math.cos(azimuth) * distance
      );

      forward.copy(uniforms.uCamPos.value).negate().normalize();
      worldUp.set(Math.sin(-0.16), Math.cos(-0.16), 0);
      right.crossVectors(forward, worldUp).normalize();
      up.crossVectors(right, forward);
      uniforms.uCamBasis.value.set(
        right.x, up.x, forward.x,
        right.y, up.y, forward.y,
        right.z, up.z, forward.z
      );
    };

    let animationFrameId = 0;
    let lastTime = performance.now();
    let slowFrames = 0;
    let sampledFrames = 0;

    const animate = (currentTime: number = performance.now()) => {
      if (!isVisible) {
        animationFrameId = 0;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);

      const frameMs = currentTime - lastTime;
      lastTime = currentTime;

      if (reducedMotion) {
        if (!needsFrame) return;
        needsFrame = false;
        uniforms.uTime.value = 12;
      } else {
        uniforms.uTime.value += Math.min(frameMs, 100) * 0.001;
        orbit += (pointerX - orbit) * 0.04;
        lift += (pointerY - lift) * 0.04;
        if (flare > 0) {
          flare += Math.min(frameMs, 100) * 0.0008;
          if (flare >= 1) flare = 0;
        }
        uniforms.uFlare.value = flare;

        // Adaptive quality: drop resolution while frames stay above ~24 ms.
        sampledFrames += 1;
        if (frameMs > 24) slowFrames += 1;
        if (sampledFrames >= 45) {
          if (slowFrames > 22 && quality < QUALITY_SCALES.length - 1) {
            quality += 1;
            applySize();
          }
          sampledFrames = 0;
          slowFrames = 0;
        }
      }

      updateCamera();
      renderer.render(scene, camera);
    };

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !animationFrameId) {
          lastTime = performance.now();
          sampledFrames = 0;
          slowFrames = 0;
          needsFrame = true;
          animationFrameId = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(section);
    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      visibilityObserver.disconnect();
      section.removeEventListener('click', handleClick);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-thread-cover
      className="relative z-[2] w-full h-[520px] sm:h-[640px] lg:h-[820px] bg-black border-b border-dark-border overflow-hidden select-none cursor-pointer"
    >
      <div ref={mountRef} aria-hidden="true" className="absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-dark-bg to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-dark-bg via-dark-bg/70 to-transparent pointer-events-none" />

      <div className="absolute inset-x-0 bottom-0 z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pb-8 sm:pb-12 pointer-events-none">
        <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.3em] text-neon mb-3">
          Shader en tiempo real // Haz clic
        </p>
        <h2 className="font-syne font-black text-[clamp(1.35rem,5.6vw,2.2rem)] sm:text-5xl lg:text-6xl text-white tracking-tight uppercase leading-[1.05]">
          SISTEMAS REACTIVOS &
          <br />
          <span className="inline-block pr-1 text-transparent bg-clip-text bg-gradient-to-r from-neon via-white to-zinc-400">
            ARQUITECTURA DIGITAL
          </span>
        </h2>
      </div>
    </section>
  );
};

export default BlackHoleSection;

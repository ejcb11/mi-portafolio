import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Hero3DProps {
  onLoaded?: () => void;
}

const NOISE_GLSL = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uHover;
uniform vec3 uPointer;

vec4 lqPermute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 lqTaylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float lqNoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = lqPermute(lqPermute(lqPermute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0)) +
    i.y + vec4(0.0, i1.y, i2.y, 1.0)) +
    i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = lqTaylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

vec3 lqDisplace(vec3 p) {
  vec3 n = normalize(p);
  float t = uTime;
  float d = lqNoise(n * 0.85 + vec3(0.0, t * 0.2, t * 0.14)) * 0.3;
  d += lqNoise(n * 1.9 - vec3(t * 0.26, 0.0, t * 0.16)) * 0.05;
  float near = smoothstep(0.55, 1.0, dot(n, uPointer));
  d += uHover * near * (0.22 + 0.07 * sin(dot(n, uPointer) * 34.0 - t * 5.0));
  return p + n * d * uAmp;
}
`;

// Procedural light studio, baked into an environment map (no HDR asset to download).
const buildStudioEnvironment = (renderer: THREE.WebGLRenderer) => {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x101114);
  const disposables: { dispose: () => void }[] = [];
  const channels = getComputedStyle(document.documentElement).getPropertyValue('--neon').trim().split(/\s+/);
  const accent = new THREE.Color(`rgb(${channels.join(',')})`).getHex();

  const panel = (
    color: number,
    intensity: number,
    size: [number, number],
    position: [number, number, number]
  ) => {
    const geometry = new THREE.PlaneGeometry(size[0], size[1]);
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.set(color).multiplyScalar(intensity);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
    disposables.push(geometry, material);
  };

  panel(0xffffff, 7, [12, 6], [0, 8, 3]);
  panel(accent, 10, [3, 10], [-8, 1, 3]);
  panel(accent, 5, [8, 1.5], [3, -7, 5]);
  panel(0x5a8cff, 6, [3, 9], [8, 0, -2]);
  panel(0xffffff, 3, [5, 5], [3, 3, 9]);
  panel(0xffffff, 2.5, [12, 3], [0, -2, -9]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(studio, 0.06);
  pmrem.dispose();
  disposables.forEach((item) => item.dispose());
  return target;
};

const QUALITY_SCALES = [1, 0.8, 0.65, 0.5];

export const Hero3D: React.FC<Hero3DProps> = ({ onLoaded }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    const basePixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75);
    let quality = 0;
    renderer.setPixelRatio(basePixelRatio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const environment = buildStudioEnvironment(renderer);
    scene.environment = environment.texture;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // LIQUID CHROME BODY
    const uniforms = {
      uTime: { value: 0 },
      uAmp: { value: 1 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector3(0, 0, 1) },
    };

    const liquidGeometry = new THREE.IcosahedronGeometry(1.25, isMobile ? 28 : 56);
    const liquidMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      iridescence: 0.55,
      iridescenceIOR: 1.6,
      iridescenceThicknessMinimum: 120,
      iridescenceThicknessMaximum: 520,
      envMapIntensity: 1.25,
    });
    liquidMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${NOISE_GLSL}`)
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          vec3 lqN = normalize(position);
          vec3 lqT = normalize(cross(lqN, abs(lqN.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
          vec3 lqB = cross(lqN, lqT);
          float lqR = length(position);
          vec3 lqPos = lqDisplace(position);
          vec3 lqPosT = lqDisplace(normalize(lqN + lqT * 0.012) * lqR);
          vec3 lqPosB = lqDisplace(normalize(lqN + lqB * 0.012) * lqR);
          vec3 objectNormal = normalize(cross(lqPosT - lqPos, lqPosB - lqPos));
          if (dot(objectNormal, lqN) < 0.0) objectNormal = -objectNormal;
          `
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = lqPos;');
    };
    const liquidMesh = new THREE.Mesh(liquidGeometry, liquidMaterial);
    rootGroup.add(liquidMesh);

    // CHROME DROPLETS
    const dropletGeometry = new THREE.SphereGeometry(1, 48, 48);
    const dropletMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1,
      roughness: 0.03,
      envMapIntensity: 1.25,
    });
    const droplets = [
      { radius: 0.2, orbit: 2.05, speed: 0.42, phase: 0.4, tilt: 0.5 },
      { radius: 0.12, orbit: 1.85, speed: -0.6, phase: 2.3, tilt: -0.9 },
      { radius: 0.3, orbit: 2.2, speed: 0.27, phase: 4.1, tilt: 1.3 },
      { radius: 0.08, orbit: 2.35, speed: 0.75, phase: 5.4, tilt: -0.3 },
      { radius: 0.15, orbit: 1.95, speed: -0.34, phase: 1.2, tilt: 2.1 },
    ].map((config) => {
      const mesh = new THREE.Mesh(dropletGeometry, dropletMaterial);
      mesh.scale.setScalar(config.radius);
      rootGroup.add(mesh);
      return { mesh, ...config };
    });

    const placeDroplets = (time: number) => {
      droplets.forEach(({ mesh, orbit, speed, phase, tilt }) => {
        const angle = time * speed + phase;
        const x = Math.cos(angle) * orbit;
        const z = Math.sin(angle) * orbit;
        mesh.position.set(
          x * Math.cos(tilt),
          x * Math.sin(tilt) + Math.sin(time * 0.9 + phase) * 0.12,
          z
        );
      });
    };

    // POINTER
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hitSphere = new THREE.Sphere(new THREE.Vector3(), 1.55);
    const hitPoint = new THREE.Vector3();
    const pointerTarget = new THREE.Vector3(0, 0, 1);
    let hoverTarget = 0;
    let parallaxX = 0;
    let parallaxY = 0;
    let isVisible = true;
    let needsFrame = true;

    const handlePointerMove = (e: PointerEvent) => {
      if (!isVisible) return;
      const rect = container.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      parallaxX = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
      parallaxY = (e.clientY / (window.innerHeight || 1)) * 2 - 1;

      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectSphere(hitSphere, hitPoint)) {
        hoverTarget = 1;
      } else {
        hoverTarget = 0;
      }
      needsFrame = true;
    };
    const handlePointerLeave = () => {
      hoverTarget = 0;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    const handleResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      needsFrame = true;
    };
    window.addEventListener('resize', handleResize, { passive: true });

    // ANIMATION LOOP
    let animationFrameId = 0;
    let lastTime = performance.now();
    let elapsed = reducedMotion ? 4 : 0;
    let intro = reducedMotion ? 1 : 0;
    let slowFrames = 0;
    let sampledFrames = 0;

    const animate = (currentTime: number = performance.now()) => {
      if (!isVisible) {
        animationFrameId = 0;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);

      const frameMs = currentTime - lastTime;
      const delta = Math.min(frameMs * 0.001, 0.1);
      lastTime = currentTime;

      if (reducedMotion) {
        if (!needsFrame) return;
        needsFrame = false;
      } else {
        elapsed += delta;
        intro = Math.min(1, intro + delta * 0.7);
        rootGroup.rotation.y += (parallaxX * 0.5 - rootGroup.rotation.y) * 0.05;
        rootGroup.rotation.x += (parallaxY * 0.35 - rootGroup.rotation.x) * 0.05;
        liquidMesh.rotation.y += delta * 0.12;
        uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * 0.08;
        if (hoverTarget) {
          // Re-project every frame: the mesh keeps spinning under a still cursor.
          pointerTarget.copy(hitPoint);
          liquidMesh.worldToLocal(pointerTarget).normalize();
        }
        uniforms.uPointer.value.lerp(pointerTarget, 0.12).normalize();

        // Adaptive quality: drop resolution while frames stay above ~24 ms.
        sampledFrames += 1;
        if (frameMs > 24) slowFrames += 1;
        if (sampledFrames >= 45) {
          if (slowFrames > 22 && quality < QUALITY_SCALES.length - 1) {
            quality += 1;
            renderer.setPixelRatio(basePixelRatio * QUALITY_SCALES[quality]);
          }
          sampledFrames = 0;
          slowFrames = 0;
        }
      }

      const eased = 1 - Math.pow(1 - intro, 3);
      rootGroup.scale.setScalar(0.6 + eased * 0.4);
      uniforms.uAmp.value = 2.4 - eased * 1.4;
      uniforms.uTime.value = elapsed;
      placeDroplets(elapsed);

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
      { threshold: 0.05 }
    );
    visibilityObserver.observe(container);

    animationFrameId = requestAnimationFrame(animate);

    if (onLoaded) {
      onLoaded();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      visibilityObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      environment.dispose();
      liquidGeometry.dispose();
      liquidMaterial.dispose();
      dropletGeometry.dispose();
      dropletMaterial.dispose();
      renderer.dispose();
    };
  }, [onLoaded]);

  return (
    <div
      aria-hidden="true"
      data-thread-source
      className="relative w-full h-[250px] sm:h-[460px] lg:h-[620px] flex items-center justify-center select-none overflow-visible"
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full flex items-center justify-center overflow-visible" />
    </div>
  );
};

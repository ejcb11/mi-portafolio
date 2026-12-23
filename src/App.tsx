import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Preloader } from './components/Preloader';
import { Hero } from './components/Hero';
import { BlackHoleSection } from './components/BlackHoleSection';
import { MarqueeTicker } from './components/MarqueeTicker';
import { PerspectiveScroll } from './components/PerspectiveScroll';
import { TelemetryStats } from './components/TelemetryStats';
import { Projects } from './components/Projects';
import { SkillsCarousel } from './components/SkillsCarousel';
import { PodiumTimeline } from './components/PodiumTimeline';
import { ShowreelSection } from './components/ShowreelSection';
import { Footer } from './components/Footer';
import { CustomCursor } from './components/CustomCursor';
import { ChromeThread } from './components/ChromeThread';
import { ScrollExperience } from './components/ScrollExperience';

export function App() {
  const [loading, setLoading] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen bg-dark-bg text-white selection:bg-neon selection:text-black">
      {/* Interactive Custom Cursor */}
      <CustomCursor />

      {/* Intro Preloader screen */}
      {loading && <Preloader onComplete={() => setLoading(false)} />}

      {/* Dynamic Top Navigation Bar */}
      <Navbar />
      <ScrollExperience />

      <main className="relative">
        {/* Integrated Hero: Typography + 3D WebGL Core */}
        <Hero />

        {/* Real-time black hole shader */}
        <BlackHoleSection />

        {/* Tech ribbon ticker */}
        <MarqueeTicker />

        {/* 3D Perspective Text Scroll Manifesto */}
        <PerspectiveScroll />

        {/* Academic & Performance Highlights */}
        <TelemetryStats />

        {/* Selected Projects */}
        <Projects />

        {/* Dynamic Accordion Skills Deck */}
        <SkillsCarousel />

        {/* Academic & Professional Journey */}
        <PodiumTimeline />

        {/* 15s Motion Graphics Showreel (Classic Player, 75% Window Width) */}
        <ShowreelSection />
        <ChromeThread />
      </main>

      {/* Footer */}
      <Footer />
    </div>
    </MotionConfig>
  );
}

export default App;

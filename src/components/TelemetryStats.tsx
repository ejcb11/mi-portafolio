import React from 'react';
import { motion } from 'framer-motion';
import { TextAnimation } from './ui/staggerText';

export const TelemetryStats: React.FC = () => {
  return (
    <section id="experience" className="py-20 sm:py-24 bg-dark-bg relative border-b border-dark-border overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
          
          {/* LEFT: PERFIL PROFESIONAL & FORMACIÓN */}
          <div className="w-full lg:w-7/12 flex flex-col justify-center">
            
            {/* Title with slightly slower StaggerText animation */}
            <h2 className="font-syne font-black text-[clamp(1.28rem,5.4vw,1.875rem)] sm:text-4xl md:text-5xl text-white tracking-tight uppercase leading-[1.12] mb-8 pr-1">
              <TextAnimation divideBy="word" delay={0.1}>
                PERFIL PROFESIONAL & FORMACIÓN
              </TextAnimation>
            </h2>

            {/* Main bio paragraph */}
            <div className="font-space text-zinc-300 text-base sm:text-lg leading-relaxed mb-10 max-w-2xl">
              <TextAnimation divideBy="word" delay={0.2}>
                Software Developer y Full Stack enfocado en producto. TSU en Informática y estudiante del último año de Ingeniería en Informática en la UPTAIET. Construyo aplicaciones web y móviles de alto impacto, participo activamente en hackathons y comunidades tecnológicas, e integro flujos modernos asistidos por IA.
              </TextAnimation>
            </div>

            {/* Clean flowing text sections (without banners or boxes) */}
            <div className="space-y-7 max-w-2xl">
              <div>
                <h3 className="font-syne font-bold text-lg sm:text-xl text-neon tracking-tight mb-2">
                  <TextAnimation divideBy="word" delay={0.3}>
                    UPTAIET • TSU Graduado & Ingeniería en Informática
                  </TextAnimation>
                </h3>
                <p className="font-space text-sm sm:text-base text-zinc-400 leading-relaxed">
                  <TextAnimation divideBy="word" delay={0.38}>
                    Formación universitaria rigurosa enfocada en análisis de sistemas, algoritmos, arquitectura de software, bases de datos relacionales y metodologías ágiles de ingeniería.
                  </TextAnimation>
                </p>
              </div>

              <div>
                <h3 className="font-syne font-bold text-lg sm:text-xl text-white tracking-tight mb-2">
                  <TextAnimation divideBy="word" delay={0.46}>
                    Desarrollo Full Stack & Mobile • React 19, Flutter & Supabase
                  </TextAnimation>
                </h3>
                <p className="font-space text-sm sm:text-base text-zinc-400 leading-relaxed">
                  <TextAnimation divideBy="word" delay={0.54}>
                    Creación de ecosistemas operativos completos: interfaces web modulares de carga instantánea (Lighthouse 100/100), aplicaciones móviles multiplataforma con integración QR y persistencia de datos en tiempo real.
                  </TextAnimation>
                </p>
              </div>

              <div>
                <h3 className="font-syne font-bold text-lg sm:text-xl text-white tracking-tight mb-2">
                  <TextAnimation divideBy="word" delay={0.62}>
                    Hackathons & Comunidad Tech • Innova, DevFest Caracas & Devin AI
                  </TextAnimation>
                </h3>
                <p className="font-space text-sm sm:text-base text-zinc-400 leading-relaxed">
                  <TextAnimation divideBy="word" delay={0.7}>
                    Participación activa en la Hackathon Innova, DevFest Caracas (GDG) y el evento de Devin AI organizado por Cognition, combinando desarrollo intensivo, networking técnico y herramientas de ingeniería con agentes de IA.
                  </TextAnimation>
                </p>
              </div>

              <div>
                <h3 className="font-syne font-bold text-lg sm:text-xl text-white tracking-tight mb-2">
                  <TextAnimation divideBy="word" delay={0.78}>
                    Certificaciones & Estándares • Anthropic AI, Ciberseguridad IBM & Inglés B1
                  </TextAnimation>
                </h3>
                <p className="font-space text-sm sm:text-base text-zinc-400 leading-relaxed">
                  <TextAnimation divideBy="word" delay={0.86}>
                    Certificado internacional en Anthropic AI Fluency y Ciberseguridad por IBM y Banco Santander, aplicando estándares de código seguro, rendimiento optimizado y comunicación técnica en inglés intermedio (B1).
                  </TextAnimation>
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT: EDITORIAL MONOCHROME DEVELOPER PHOTO */}
          <div className="w-full lg:w-5/12 flex items-center justify-center">
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[360px] sm:max-w-[420px] lg:max-w-[450px] p-2.5 sm:p-3"
            >
              {/* Subtle tactical neon corner brackets */}
              <span className="pointer-events-none absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-neon/80" />
              <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t border-r border-zinc-700" />
              <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b border-l border-zinc-700" />
              <span className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-neon/80" />

              {/* Chamfered editorial frame matched to exact 749x1024 photo proportions */}
              <div className="relative bg-dark-card border border-dark-border/90 cut-corner-tl-br overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
                <div className="relative aspect-[749/1024] w-full overflow-hidden bg-[#0b0c0f]">
                  <img
                    src="/profile/eduardo_dev.jpg"
                    alt="Eduardo Contreras programando en evento tecnológico"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center contrast-[1.06] brightness-[0.97] block"
                  />
                  {/* Subtle edge vignette to integrate seamlessly with dark background */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-bg/75 via-transparent to-black/20" />
                </div>

                {/* Editorial metadata footer bar */}
                <div className="px-4 py-3 bg-dark-surface/95 border-t border-dark-border/80 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tracking-wider">
                  <div className="flex items-center gap-2 text-zinc-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-neon shrink-0" />
                    <span className="font-bold">EJCB // DEV IN ACTION</span>
                  </div>
                  <span className="text-zinc-400">INNOVA · GDG · COGNITION</span>
                </div>
              </div>
            </motion.div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default TelemetryStats;

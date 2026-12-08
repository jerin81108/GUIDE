import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  Accessibility,
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  Eye,
  Hand,
  MessageSquare,
  Move,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { TranslationKeys } from '../../i18n/en';
import { PriceWallShatter } from './PriceWallShatter';
import { useLandingCapabilities } from './useLandingCapabilities';

gsap.registerPlugin(ScrollTrigger);

const LazyShaderGradientBg = lazy(() => import('./ShaderGradientBg'));
const LazyHeroVisuals = lazy(() => import('./HeroVisuals'));
const LazyPipeline3DFlow = lazy(() => import('./Pipeline3DFlow'));

interface LandingPageProps {
  t: TranslationKeys;
  onLaunchDemo: () => void;
  onLaunchWebcam: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  t,
  onLaunchDemo,
  onLaunchWebcam,
}) => {
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const { lowPowerActive, userLowPower, setUserLowPower } = useLandingCapabilities();

  // Track mouse gently for Particle Face Mesh & GLSL Shader uniforms
  useEffect(() => {
    if (lowPowerActive) return;
    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current = {
        x: e.clientX / Math.max(1, window.innerWidth),
        y: e.clientY / Math.max(1, window.innerHeight),
      };
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [lowPowerActive]);

  // Lenis smooth scroll synced with GSAP ScrollTrigger (landing page ONLY; never on Control Screen)
  useEffect(() => {
    if (lowPowerActive) return;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [lowPowerActive]);

  const cardMotion = lowPowerActive
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.45 },
        whileHover: { y: -4 },
      };

  const pillarIcons = [Move, Eye, MessageSquare];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Custom GLSL Flowing Gradient Noise Shader Background (or calm CSS fallback) */}
      {!lowPowerActive ? (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-br from-[#060b18] via-[#0c1430] to-[#060b18]"
            />
          }
        >
          <LazyShaderGradientBg mouseRef={mouseRef} />
        </Suspense>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(139,92,246,0.14),_transparent_50%)] bg-[#060b18]"
        />
      )}

      <main className="mx-auto max-w-7xl space-y-24 px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
        {/* 1. HERO SECTION */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            {...(lowPowerActive
              ? {}
              : {
                  initial: { opacity: 0, y: 20 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.5 },
                })}
            className="space-y-6 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-4 py-1.5 text-xs font-bold text-cyan-300 backdrop-blur">
                <Sparkles className="h-4 w-4" />
                {t.appName} · $0 Assistive Control
              </span>

              <button
                type="button"
                onClick={() => setUserLowPower((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/80 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-cyan-400"
              >
                <Zap className="h-3.5 w-3.5 text-violet-400" />
                <span>{userLowPower ? t.landing.lowPowerOn : t.landing.lowPowerOff}</span>
              </button>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl">
              {t.home.title}
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-slate-300">
              {t.home.subtitle}
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <button
                type="button"
                onClick={onLaunchDemo}
                className="flex min-h-[58px] items-center gap-3 rounded-2xl bg-cyan-400 px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.35)] transition hover:bg-cyan-300"
              >
                <Play className="h-5 w-5" />
                <span>{t.home.launchDemo}</span>
              </button>

              <button
                type="button"
                onClick={onLaunchWebcam}
                className="flex min-h-[58px] items-center gap-3 rounded-2xl border-2 border-violet-400/70 bg-violet-500/15 px-6 py-3.5 text-base font-bold text-violet-100 backdrop-blur transition hover:bg-violet-500/25"
              >
                <Camera className="h-5 w-5" />
                <span>{t.landing.launchWebcam}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t.home.privacyNote}</span>
            </div>
          </motion.div>

          <div className="lg:col-span-6">
            {!lowPowerActive ? (
              <Suspense
                fallback={
                  <div className="flex h-[380px] items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/50 text-sm text-slate-400">
                    Loading 3D Face Mesh...
                  </div>
                }
              >
                <LazyHeroVisuals mouseRef={mouseRef} enableSpline />
              </Suspense>
            ) : (
              <div className="flex h-[320px] flex-col items-center justify-center rounded-3xl border border-cyan-500/30 bg-slate-900/60 p-8 text-center">
                <Cpu className="mb-3 h-12 w-12 text-cyan-300" />
                <p className="text-lg font-bold text-white">Low-Power Visual Mode</p>
                <p className="mt-1 text-sm text-slate-400">
                  3D canvases paused to save battery & respect reduced motion.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 2. PROBLEM: Animated Price Wall that shatters */}
        <section className="space-y-6">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-rose-400">
              {t.landing.problemTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t.landing.problemTitle}
            </h2>
            <p className="text-base leading-relaxed text-slate-300">
              {t.landing.problemBody}
            </p>
          </div>
          <PriceWallShatter
            wallLabel={t.landing.priceWallLabel}
            shatterBtnLabel={t.landing.shatterBtn}
            revealedText={t.landing.shatteredReveal}
            lowPower={lowPowerActive}
          />
        </section>

        {/* 3. INSIGHT */}
        <motion.section
          {...cardMotion}
          className="rounded-3xl border border-cyan-500/25 bg-slate-900/55 p-8 backdrop-blur-xl sm:p-10"
        >
          <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            {t.landing.insightTag}
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
            {t.landing.insightTitle}
          </h2>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-300">
            {t.landing.insightBody}
          </p>
        </motion.section>

        {/* 4. MOVE / HOLD / SPEAK */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
              {t.landing.pillarsTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t.landing.pillarsTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {t.landing.pillars.map((pillar, idx) => {
              const Icon = pillarIcons[idx] ?? Hand;
              return (
                <motion.div
                  key={pillar.title}
                  {...cardMotion}
                  className="rounded-3xl border border-slate-800 bg-slate-900/60 p-7 backdrop-blur-xl transition hover:border-cyan-400/50"
                >
                  <div className="mb-4 inline-flex rounded-2xl border border-cyan-400/30 bg-cyan-500/15 p-3 text-cyan-300">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white">{pillar.title}</h3>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-violet-300">
                    {pillar.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {pillar.body}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* 5. LIVE DEMO */}
        <motion.section
          {...cardMotion}
          className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-violet-500/35 bg-gradient-to-r from-cyan-950/50 via-slate-900/75 to-violet-950/50 p-8 backdrop-blur-xl md:flex-row md:items-center"
        >
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-300">
              {t.landing.demoTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white">{t.landing.demoTitle}</h2>
            <p className="text-sm leading-relaxed text-slate-300">{t.landing.demoBody}</p>
          </div>
          <button
            type="button"
            onClick={onLaunchDemo}
            className="flex min-h-[58px] shrink-0 items-center gap-3 rounded-2xl bg-cyan-400 px-7 py-3.5 text-base font-extrabold text-slate-950 hover:bg-cyan-300"
          >
            <span>{t.home.launchDemo}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </motion.section>

        {/* 6. ACCESSIBILITY MODES */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              {t.landing.modesTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t.landing.modesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.landing.modesList.map((item) => (
              <motion.div
                key={item}
                {...cardMotion}
                className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur"
              >
                <Accessibility className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-200">{item}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 7. PRIVACY */}
        <motion.section
          {...cardMotion}
          className="rounded-3xl border border-emerald-500/35 bg-emerald-950/20 p-8 backdrop-blur-xl"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                {t.landing.privacyTag}
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                {t.landing.privacyTitle}
              </h2>
              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-slate-300">
                {t.landing.privacyBody}
              </p>
            </div>
          </div>
        </motion.section>

        {/* 8. PIPELINE (3D animated flow) */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
              {t.landing.pipelineTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t.landing.pipelineTitle}
            </h2>
          </div>

          {!lowPowerActive ? (
            <Suspense
              fallback={
                <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
                  Loading 3D Pipeline...
                </div>
              }
            >
              <LazyPipeline3DFlow stages={t.landing.pipelineStages} />
            </Suspense>
          ) : (
            <div className="grid grid-cols-2 gap-3 rounded-3xl border border-slate-800 bg-slate-900/60 p-5 sm:grid-cols-3 lg:grid-cols-6">
              {t.landing.pipelineStages.map((stage, idx) => (
                <div
                  key={stage}
                  className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-center text-xs font-bold text-slate-200"
                >
                  <span className="block font-mono text-cyan-400">0{idx + 1}</span>
                  <span>{stage}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 9. ROADMAP */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              {t.landing.roadmapTag}
            </span>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t.landing.roadmapTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {t.landing.roadmap.map((item) => (
              <motion.div
                key={item.phase}
                {...cardMotion}
                className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-xl"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {item.phase}
                </span>
                <h3 className="mt-3 text-xl font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

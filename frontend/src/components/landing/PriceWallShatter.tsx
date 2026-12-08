import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Hammer, Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const PRICE_BRICKS = [
  '$1,200 Eye Tracker',
  '$2,400 IR Camera Bar',
  '$3,500 Medical Mount',
  '$4,000 Dedicated Tablet',
  '$950 Calibration License',
  '$1,800 Switch Interface',
  '$600 Proprietary Cable',
  '$2,900 Clinic Lock-In',
  '$1,500 Support Plan',
  '$3,200 Gaze Rig',
  '$1,100 Head Mouse Pro',
  '$2,100 AAC Terminal',
];

interface PriceWallShatterProps {
  wallLabel: string;
  shatterBtnLabel: string;
  revealedText: string;
  lowPower: boolean;
}

export const PriceWallShatter: React.FC<PriceWallShatterProps> = ({
  wallLabel,
  shatterBtnLabel,
  revealedText,
  lowPower,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const brickRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [shattered, setShattered] = useState(false);

  const triggerShatter = (immediate = false) => {
    setShattered(true);
    if (lowPower || immediate) {
      brickRefs.current.forEach((el, idx) => {
        if (!el) return;
        const angle = ((idx % 4) - 1.5) * 18;
        el.style.transform = `translate3d(${(idx % 2 === 0 ? -1 : 1) * 40}px, 28px, 0) rotate(${angle}deg) scale(0.82)`;
        el.style.opacity = '0.16';
      });
      return;
    }

    brickRefs.current.forEach((el, idx) => {
      if (!el) return;
      const dirX = (idx % 4 - 1.5) * 110;
      const dirY = (Math.floor(idx / 4) - 1) * 75 + 40;
      const rot = ((idx * 37) % 60) - 30;
      gsap.to(el, {
        x: dirX,
        y: dirY,
        rotation: rot,
        opacity: 0.14,
        scale: 0.78,
        duration: 0.85,
        ease: 'power3.out',
      });
    });
  };

  useEffect(() => {
    if (lowPower || !containerRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top 68%',
        once: true,
        onEnter: () => triggerShatter(false),
      });
    }, containerRef);

    return () => ctx.revert();
  }, [lowPower]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-3xl border border-rose-500/30 bg-slate-950/75 p-6 backdrop-blur-xl sm:p-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-rose-200">
          {wallLabel}
        </span>
        {!shattered && (
          <button
            type="button"
            onClick={() => triggerShatter(false)}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30"
          >
            <Hammer className="h-4 w-4" />
            <span>{shatterBtnLabel}</span>
          </button>
        )}
      </div>

      {/* Price bricks */}
      <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PRICE_BRICKS.map((label, idx) => (
          <div
            key={label}
            ref={(el) => {
              brickRefs.current[idx] = el;
            }}
            className="rounded-2xl border border-rose-400/25 bg-gradient-to-br from-rose-950/60 to-slate-900/90 px-3 py-4 text-center text-xs font-bold text-rose-200 shadow-lg sm:text-sm"
          >
            {label}
          </div>
        ))}

        {/* Revealed $0 core behind the shattered wall */}
        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            shattered ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        >
          <div className="flex items-center gap-3 rounded-2xl border-2 border-cyan-400 bg-[#060b18]/95 px-6 py-4 text-center shadow-[0_0_45px_rgba(34,211,238,0.4)]">
            <Sparkles className="h-6 w-6 shrink-0 text-cyan-300" />
            <span className="text-lg font-extrabold text-white sm:text-2xl">
              {revealedText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

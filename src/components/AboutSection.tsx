import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ChevronDown, Flame } from 'lucide-react';
import { ABOUT_STORY } from '../data/shopData';
import type { JumpTarget } from './Navbar';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  onJumpTo: (target: JumpTarget) => void;
  onScrollToY: (y: number, duration?: number) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const CHAPTERS = ABOUT_STORY.chapters;
const CHAPTER_COUNT = CHAPTERS.length;

export function AboutSection({ onJumpTo, onScrollToY }: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);

  // 3D spatial depth refs updated at 60fps via compositor-only transforms
  const floorGridRef = useRef<HTMLDivElement | null>(null);
  const deckGroupRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const innerImgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const floatBadgeRefs = useRef<Array<HTMLElement | null>>([]);
  const glowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Real-time smoothed scroll & pointer tracking refs
  const progressRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const smoothPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeChapterRef = useRef<number>(0);

  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Scroll smoothly to any of the 3 3D chapters when clicked
  const handleSelectChapter = useCallback(
    (idx: number) => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;
      const clampedIdx = Math.max(0, Math.min(CHAPTER_COUNT - 1, idx));
      const runway = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
      // Land cleanly inside the dwell zone of each chapter (0.08, 0.50, 0.90)
      const targetFraction =
        clampedIdx === 0 ? 0.06 : clampedIdx === 1 ? 0.5 : 0.92;
      const targetY = sectionEl.offsetTop + runway * targetFraction;
      onScrollToY(targetY, 1.0);
    },
    [onScrollToY],
  );

  // GSAP ScrollTrigger pinned 3D story runway
  useEffect(() => {
    const triggerEl = sectionRef.current;
    const pinnedEl = pinnedRef.current;
    if (!triggerEl || !pinnedEl) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: triggerEl,
        start: 'top top',
        end: 'bottom bottom',
        pin: pinnedEl,
        anticipatePin: 1,
        scrub: 0.5,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          const nextIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
          if (nextIdx !== activeChapterRef.current) {
            activeChapterRef.current = nextIdx;
            setActiveChapterIdx(nextIdx);
          }
        },
      });
    }, triggerEl);

    // Ensure accurate pin offsets below CinematicScrollStage
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, []);

  // 60fps butter-damped 3D depth-stack choreography + pointer parallax
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId = 0;
    let smoothP = progressRef.current;
    let lastTime = performance.now();

    const animate3DStage = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = now / 1000;

      const pDamp = prefersReduced ? 1 : 1 - Math.exp(-8.5 * dt);
      const ptrDamp = prefersReduced ? 1 : 1 - Math.exp(-5.0 * dt);

      smoothP += (progressRef.current - smoothP) * pDamp;
      smoothPointerRef.current.x +=
        (pointerRef.current.x - smoothPointerRef.current.x) * ptrDamp;
      smoothPointerRef.current.y +=
        (pointerRef.current.y - smoothPointerRef.current.y) * ptrDamp;

      const p = smoothP;
      const px = smoothPointerRef.current.x;
      const py = smoothPointerRef.current.y;

      // Update slim hairline scroll progress bar inside chapter selector
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${clamp01(p).toFixed(4)})`;
      }

      // Continuous chapter cursor (0 .. 2) with subtle cinematic dwell at each chapter center
      const rawCursor = clamp01((p - 0.04) / 0.88) * (CHAPTER_COUNT - 1);
      const seg = Math.min(CHAPTER_COUNT - 2, Math.floor(rawCursor));
      const frac = rawCursor - seg;
      const dwellFrac = lerp(frac, smoothstep(0.14, 0.86, frac), 0.45);
      const cursor = rawCursor >= CHAPTER_COUNT - 1 ? CHAPTER_COUNT - 1 : seg + dwellFrac;

      // Rotate the 3D perspective floor ring subtly in sync with story depth
      if (floorGridRef.current) {
        const ringSpin = -cursor * 48 + px * 5;
        floorGridRef.current.style.transform = `perspective(1000px) rotateX(76deg) rotateZ(${ringSpin.toFixed(
          2,
        )}deg)`;
      }

      // Gentle whole-deck 3D interactive stage tilt responding to mouse position
      if (deckGroupRef.current) {
        const deckRotY = prefersReduced ? 0 : px * 6.5;
        const deckRotX = prefersReduced ? 0 : -py * 4.5;
        deckGroupRef.current.style.transform = `perspective(1400px) rotateX(${deckRotX.toFixed(
          2,
        )}deg) rotateY(${deckRotY.toFixed(2)}deg)`;
      }

      const isCompact = window.innerWidth < 640;

      // Animate each of the 3 documentary photo monoliths along a true 3D depth spiral
      CHAPTERS.forEach((_, idx) => {
        const cardEl = cardRefs.current[idx];
        const imgEl = innerImgRefs.current[idx];
        const badgeEl = floatBadgeRefs.current[idx];
        const glowEl = glowRefs.current[idx];

        // delta = 0 (center front hero), +1 (waiting behind-right in Z), -1 (swept past camera front-left)
        const delta = idx - cursor;
        const absD = Math.abs(delta);
        const focusWeight = clamp01(1 - absD);

        const idleBob = prefersReduced
          ? 0
          : Math.sin(tSec * 1.35 + idx * 1.9) * (3.5 + focusWeight * 3);

        let xPx = 0;
        let yPx = 0;
        let zPx = 0;
        let rotY = 0;
        let rotX = 0;
        let rotZ = 0;
        let scale = 1;
        let opacity = 1;
        let blurPx = 0;
        let brightness = 1;

        if (delta >= 0) {
          // Active (0) -> Upcoming behind in 3D Z-space (+1, +2)
          const d = Math.min(2, delta);
          xPx = d * (isCompact ? 26 : 64);
          yPx = d * (isCompact ? 14 : 22) + idleBob;
          zPx = -d * 185;
          rotY = -d * 17 + (prefersReduced ? 0 : px * 5.5 * focusWeight);
          rotX = d * 3.5 + (prefersReduced ? 0 : -py * 4.5 * focusWeight);
          rotZ = d * 2.2;
          scale = lerp(1, 0.84, Math.min(1, d * 0.68));
          opacity = d <= 1 ? lerp(1, 0.56, d) : lerp(0.56, 0.22, d - 1);
          blurPx = d > 0.18 ? Math.min(3.6, (d - 0.18) * 2.6) : 0;
          brightness = lerp(1, 0.58, Math.min(1, d * 0.85));
        } else {
          // Outgoing chapter sweeps dramatically past the camera toward front-left in 3D space
          const d = Math.min(1.5, -delta);
          const easeOut = smoothstep(0, 1, Math.min(1, d));
          xPx = -easeOut * (isCompact ? 76 : 138);
          yPx = -easeOut * 34 + idleBob;
          zPx = easeOut * 165;
          rotY = easeOut * 22;
          rotX = -easeOut * 7;
          rotZ = -easeOut * 4.5;
          scale = lerp(1, 1.09, easeOut);
          opacity = 1 - smoothstep(0.18, 0.92, d);
          blurPx = easeOut * 6.5;
          brightness = lerp(1, 0.72, easeOut);
        }

        if (cardEl) {
          const zIndex =
            delta < -0.45 ? 5 : Math.round((2 - Math.min(2, absD)) * 20) + 10;
          cardEl.style.zIndex = String(zIndex);
          cardEl.style.opacity = opacity.toFixed(3);
          cardEl.style.pointerEvents =
            delta >= -0.25 && delta <= 1.35 ? 'auto' : 'none';
          cardEl.style.transform = `translate3d(${xPx.toFixed(1)}px, ${yPx.toFixed(
            1,
          )}px, ${zPx.toFixed(1)}px) rotateX(${rotX.toFixed(
            2,
          )}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(
            2,
          )}deg) scale(${scale.toFixed(3)})`;
          cardEl.style.filter =
            blurPx > 0.15 || brightness < 0.98
              ? `blur(${blurPx.toFixed(1)}px) brightness(${brightness.toFixed(2)})`
              : 'none';
        }

        // Internal photo depth counter-parallax (creates authentic 3D window diorama depth)
        if (imgEl && !prefersReduced) {
          const parX = -px * 10 * focusWeight - delta * 8;
          const parY = -py * 7 * focusWeight;
          imgEl.style.transform = `translate3d(${parX.toFixed(1)}px, ${parY.toFixed(
            1,
          )}px, 0) scale(1.07)`;
        }

        // Elevated 3D caption/stat plane floating slightly off the glass surface
        if (badgeEl) {
          const liftZ = 34 * focusWeight;
          const shiftX = prefersReduced ? 0 : px * 8 * focusWeight;
          const shiftY = prefersReduced ? 0 : py * 5 * focusWeight;
          badgeEl.style.opacity = smoothstep(0.35, 0.92, focusWeight).toFixed(3);
          badgeEl.style.transform = `translate3d(${shiftX.toFixed(
            1,
          )}px, ${shiftY.toFixed(1)}px, ${liftZ.toFixed(1)}px)`;
        }

        // Warm ember rim backlight pulsing softly behind the active 3D frame
        if (glowEl) {
          const glowOpacity = focusWeight * 0.72;
          glowEl.style.opacity = glowOpacity.toFixed(3);
        }
      });

      rafId = requestAnimationFrame(animate3DStage);
    };

    rafId = requestAnimationFrame(animate3DStage);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  const activeChapter = CHAPTERS[activeChapterIdx] ?? CHAPTERS[0];

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-labelledby="about-heading"
      className="relative z-20 h-[330vh] w-full bg-[#0E0A08] border-t border-[#F5EFEA]/10"
    >
      {/* Pinned 100vh 3D Culinary Craft Stage */}
      <div
        ref={pinnedRef}
        className="relative h-screen w-full overflow-hidden bg-[#0E0A08]"
      >
        {/* Subtle Warm Foundry Ambient Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_72%_46%,rgba(232,106,23,0.16)_0%,rgba(201,51,38,0.06)_36%,rgba(14,10,8,0)_68%)]"
        />

        {/* Tilted 3D Perspective Foundry Floor Ring beneath the 3D Deck */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center lg:justify-end lg:pr-[10%] translate-y-24 sm:translate-y-28"
        >
          <div
            ref={floorGridRef}
            className="relative h-[320px] w-[320px] sm:h-[480px] sm:w-[480px] lg:h-[580px] lg:w-[580px] rounded-full border border-[#F4B41A]/15 shadow-[0_0_70px_rgba(232,106,23,0.1)_inset] will-change-transform"
          >
            <div className="absolute inset-9 rounded-full border border-dashed border-[#F5EFEA]/10" />
            <div className="absolute inset-20 rounded-full border border-[#E86A17]/12" />
            {CHAPTERS.map((ch, idx) => {
              const ang = (idx / CHAPTER_COUNT) * Math.PI * 2;
              const leftPct = 50 + Math.sin(ang) * 50;
              const topPct = 50 + Math.cos(ang) * 50;
              return (
                <span
                  key={`about-ring-node-${ch.index}`}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-[#E86A17]/80 shadow-[0_0_12px_rgba(244,180,26,0.9)]"
                />
              );
            })}
          </div>
        </div>

        {/* Main 100vh Layout Shell */}
        <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col justify-between px-5 sm:px-8 pt-[76px] sm:pt-[86px] pb-5 sm:pb-7">
          {/* Center 2-Column 3D Editorial Stage */}
          <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
            {/* Left Column: Synchronized Narrative & Interactive 3D Chapter Selector */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] sm:text-xs tracking-[0.16em] text-[#E86A17]">
                <span>{ABOUT_STORY.eyebrow}</span>
                <span aria-hidden="true" className="text-[#A89B91]/50">
                  ·
                </span>
                <span className="text-[#A89B91]">Est. 2019 · Arts District</span>
              </div>

              <h2
                id="about-heading"
                className="mt-1.5 font-display text-[clamp(2.15rem,3.9vw,3.45rem)] leading-[0.94] tracking-[0.05em] text-[#F5EFEA] text-balance"
              >
                {ABOUT_STORY.headline}
              </h2>

              {/* Interactive 3-Step Chapter Switcher + Continuous Progress Filament */}
              <div className="mt-4 sm:mt-5">
                <div
                  role="tablist"
                  aria-label="Our story chapters"
                  className="flex items-center gap-5 sm:gap-6"
                >
                  {CHAPTERS.map((chapter, idx) => {
                    const isActive = idx === activeChapterIdx;
                    return (
                      <button
                        key={chapter.index}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleSelectChapter(idx)}
                        className={`group inline-flex items-baseline gap-1.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E86A17] ${
                          isActive
                            ? 'text-[#F5EFEA]'
                            : 'text-[#A89B91] hover:text-[#F5EFEA]'
                        }`}
                      >
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive
                              ? 'text-[#F4B41A]'
                              : 'text-[#E86A17]/65 group-hover:text-[#F4B41A]'
                          }`}
                        >
                          {chapter.index}
                        </span>
                        <span>{chapter.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1 h-[2px] w-full max-w-sm bg-[#F5EFEA]/10 overflow-hidden">
                  <div
                    ref={progressBarRef}
                    style={{ transform: 'scaleX(0)' }}
                    className="h-full w-full origin-left bg-gradient-to-r from-[#C93326] via-[#E86A17] to-[#F4B41A] will-change-transform"
                  />
                </div>
              </div>

              {/* Active 3D Chapter Editorial Copy */}
              <div
                key={activeChapter.index}
                className="mt-4 sm:mt-6 space-y-2.5 sm:space-y-3"
              >
                <p className="font-mono text-[11px] tracking-[0.12em] text-[#F4B41A]">
                  {activeChapter.kicker}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl leading-[0.96] tracking-[0.04em] text-[#F5EFEA]">
                  {activeChapter.title}
                </h3>
                <p className="max-w-md text-xs sm:text-sm md:text-[15px] leading-relaxed text-[#D7CCC4]">
                  {activeChapter.description}
                </p>
              </div>

              {/* Action Controls */}
              <div className="mt-5 sm:mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onJumpTo('showcase')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E86A17] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0E0A08] hover:bg-[#F4B41A] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B41A]"
                >
                  <span>Explore Burgers</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpTo('visit')}
                  className="inline-flex items-center gap-1.5 py-2 text-xs sm:text-sm font-medium text-[#C9BEB6] hover:text-[#F4B41A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E86A17]"
                >
                  <span>Hours &amp; Location</span>
                </button>
              </div>
            </div>

            {/* Right Column: Interactive 3D Floating Documentary Depth Stack */}
            <div className="lg:col-span-7 relative flex items-center justify-center h-[34vh] sm:h-[44vh] lg:h-[58vh] min-h-[240px] max-h-[540px]">
              <div
                ref={deckGroupRef}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative flex h-full w-full max-w-[600px] items-center justify-center will-change-transform"
              >
                {CHAPTERS.map((chapter, idx) => {
                  const hasError = Boolean(imgErrors[chapter.index]);
                  const isActive = idx === activeChapterIdx;

                  return (
                    <div
                      key={chapter.index}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      onClick={() => {
                        if (!isActive) {
                          handleSelectChapter(idx);
                        }
                      }}
                      style={{
                        transformStyle: 'preserve-3d',
                        opacity: idx === 0 ? 1 : 0.4,
                      }}
                      className={`absolute inset-y-2 sm:inset-y-4 w-[86%] sm:w-[88%] will-change-transform ${
                        isActive ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      {/* Warm Ember Backlight Glow Behind Active 3D Frame */}
                      <div
                        ref={(el) => {
                          glowRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        style={{
                          opacity: idx === 0 ? 0.65 : 0,
                          background: `radial-gradient(circle at 50% 50%, ${chapter.accentColor}44 0%, rgba(232,106,23,0.12) 45%, rgba(14,10,8,0) 74%)`,
                        }}
                        className="pointer-events-none absolute -inset-8 -z-10 rounded-3xl blur-2xl"
                      />

                      {/* 3D Framed Documentary Photograph */}
                      <figure className="relative h-full w-full overflow-hidden rounded-xl bg-[#140F0C] border border-[#F5EFEA]/15 shadow-[0_32px_70px_rgba(0,0,0,0.82)]">
                        {!hasError ? (
                          <img
                            ref={(el) => {
                              innerImgRefs.current[idx] = el;
                            }}
                            src={chapter.image}
                            alt={chapter.imageAlt}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({
                                ...prev,
                                [chapter.index]: true,
                              }))
                            }
                            style={{ transform: 'scale(1.07)' }}
                            className="h-full w-full object-cover object-center select-none will-change-transform"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_50%,#3A1C0E_0%,#140F0C_75%)] px-6 text-center">
                            <Flame
                              className="h-8 w-8 text-[#E86A17]"
                              aria-hidden="true"
                            />
                            <span className="font-display text-2xl tracking-[0.06em] text-[#F5EFEA]">
                              {chapter.title}
                            </span>
                          </div>
                        )}

                        {/* Measured Contrast Scrim for Floating 3D Foreground Layer */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0A08]/92 via-[#0E0A08]/18 to-transparent"
                        />

                        {/* Depth-Elevated 3D Foreground Stat & Caption Layer */}
                        <figcaption
                          ref={(el) => {
                            floatBadgeRefs.current[idx] = el;
                          }}
                          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 will-change-transform"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] tabular-nums tracking-[0.14em] text-[#F4B41A]">
                              {chapter.index} / 0{CHAPTER_COUNT}
                            </p>
                            <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#F5EFEA] truncate">
                              {chapter.caption}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-display text-2xl sm:text-3xl leading-none tracking-[0.04em] tabular-nums text-[#F4B41A]">
                              {chapter.statValue}
                            </p>
                            <p className="mt-0.5 hidden sm:block text-[11px] text-[#C9BEB6]">
                              {chapter.statLabel}
                            </p>
                          </div>
                        </figcaption>
                      </figure>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Hairline Quantitative Craft Standards Strip + Scroll Hint */}
          <div className="shrink-0 border-t border-[#F5EFEA]/10 pt-3.5 sm:pt-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6">
              <dl className="grid flex-1 grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2.5">
                {ABOUT_STORY.metrics.map((metric) => {
                  const isHighlighted = metric.chapterIdx === activeChapterIdx;
                  return (
                    <div
                      key={metric.label}
                      className="flex flex-col transition-opacity duration-200"
                      style={{ opacity: isHighlighted ? 1 : 0.62 }}
                    >
                      <dt className="font-display text-xl sm:text-2xl leading-none tracking-[0.04em] tabular-nums text-[#F4B41A]">
                        {metric.value}
                      </dt>
                      <dd className="mt-0.5 text-[11px] sm:text-xs text-[#C9BEB6] truncate">
                        {metric.label}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              <div className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-[#A89B91] whitespace-nowrap shrink-0 pb-0.5">
                <span>
                  {activeChapterIdx < CHAPTER_COUNT - 1
                    ? 'Scroll for next chapter'
                    : 'Keep scrolling to Visit'}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[#E86A17]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

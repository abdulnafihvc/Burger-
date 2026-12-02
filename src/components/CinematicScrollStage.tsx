import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import {
  BURGER_SHOWCASE_CATALOG,
  FLOATING_BURGER_IMAGES,
  HERO_BURGER_IMAGE,
  HERO_PLATE_IMAGE,
  MENU_ITEMS,
  SHOP_INFO,
  SHOP_INTERIOR_IMAGE,
  type CartEntry,
  type ShowcaseBurgerId,
} from '../data/shopData';
import type { ProcessedBurgerAssets } from '../utils/cutoutProcessor';
import { AtmosphereCanvas } from './AtmosphereCanvas';
import type { JumpTarget } from './Navbar';

gsap.registerPlugin(ScrollTrigger);

export type StageAct = 'hero' | 'showcase' | 'layers' | 'dive' | 'shop';

interface CinematicScrollStageProps {
  stageRef: React.RefObject<HTMLDivElement | null>;
  assets: ProcessedBurgerAssets | null;
  cart: CartEntry[];
  selectedBurgerId: ShowcaseBurgerId;
  onSelectBurger: (id: ShowcaseBurgerId) => void;
  onInspectBurger: (id: ShowcaseBurgerId) => void;
  onAddBurger: (id: ShowcaseBurgerId) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onOpenCart: () => void;
  onJumpTo: (target: JumpTarget) => void;
  onJumpToProgress?: (fraction: number) => void;
  onActiveActChange?: (act: StageAct) => void;
}

const CHAPTERS: Array<{ id: StageAct; label: string }> = [
  { id: 'hero', label: 'Hero' },
  { id: 'showcase', label: 'Burgers' },
  { id: 'dive', label: 'Dive In' },
  { id: 'shop', label: 'The Shop' },
];

/** Scroll progress bounds for the 3D circular orbital carousel (Act II) */
const ORBIT_SCROLL_START = 0.22;
const ORBIT_SCROLL_END = 0.585;

function getOrbitFractionForIndex(idx: number): number {
  const maxIdx = Math.max(1, BURGER_SHOWCASE_CATALOG.length - 1);
  return (
    ORBIT_SCROLL_START +
    (idx / maxIdx) * (ORBIT_SCROLL_END - ORBIT_SCROLL_START)
  );
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function gaussianPulse(x: number, center: number, sigma: number): number {
  const d = (x - center) / sigma;
  return Math.exp(-d * d);
}

/**
 * Scroll-driven gravity drop & 3-bounce elastic jumping landing physics onto the stoneware plate.
 * Progress window: p in [0.00, 0.215]
 */
function evaluateBurgerPlateDrop(p: number) {
  const seatedYVh = 4.2;

  // 1. Vertical position above the plate surface (in vh; negative = higher in air)
  let burgerYVh = seatedYVh;
  let airHeightVh = 0; // height above the seated plate surface (>= 0)
  let airborneStretch = 0;
  let tiltZ = 0;

  if (p < 0.022) {
    // Anticipation lift upward from hero resting pose toward the top of frame
    const u = smoothstep(0.0, 0.022, p);
    burgerYVh = lerp(-3.0, -18.5, u);
    airHeightVh = seatedYVh - burgerYVh;
    airborneStretch = u * 0.03;
    tiltZ = lerp(0, -3.5, u);
  } else if (p < 0.062) {
    // Gravity free-fall accelerating straight down onto the plate
    const u = clamp01((p - 0.022) / 0.04);
    const fall = u * u;
    burgerYVh = lerp(-18.5, seatedYVh, fall);
    airHeightVh = Math.max(0, seatedYVh - burgerYVh);
    airborneStretch = Math.sin(u * Math.PI) * 0.065;
    tiltZ = lerp(-3.5, 0, fall);
  } else if (p < 0.102) {
    // Bounce #1: Big elastic jump high off the stoneware plate
    const u = clamp01((p - 0.062) / 0.04);
    const arc = 4 * u * (1 - u);
    airHeightVh = 17.5 * arc;
    burgerYVh = seatedYVh - airHeightVh;
    airborneStretch = Math.sin(u * Math.PI) * 0.06;
    tiltZ = Math.sin(u * Math.PI) * 5.8;
  } else if (p < 0.13) {
    // Bounce #2: Crisp medium-height cheerful hop
    const u = clamp01((p - 0.102) / 0.028);
    const arc = 4 * u * (1 - u);
    airHeightVh = 8.4 * arc;
    burgerYVh = seatedYVh - airHeightVh;
    airborneStretch = Math.sin(u * Math.PI) * 0.038;
    tiltZ = -Math.sin(u * Math.PI) * 3.4;
  } else if (p < 0.148) {
    // Bounce #3: Quick lively settle hop
    const u = clamp01((p - 0.13) / 0.018);
    const arc = 4 * u * (1 - u);
    airHeightVh = 2.9 * arc;
    burgerYVh = seatedYVh - airHeightVh;
    airborneStretch = Math.sin(u * Math.PI) * 0.018;
    tiltZ = Math.sin(u * Math.PI) * 1.4;
  } else {
    // Proudly seated on the plate
    burgerYVh = seatedYVh;
    airHeightVh = 0;
  }

  // 2. Smooth impact squash-and-stretch pulses right on each touchdown (0.062, 0.102, 0.130)
  const hit1 = gaussianPulse(p, 0.062, 0.0068);
  const hit2 = gaussianPulse(p, 0.102, 0.0052);
  const hit3 = gaussianPulse(p, 0.13, 0.0042);

  const squash = Math.min(0.16, hit1 * 0.155 + hit2 * 0.095 + hit3 * 0.048);
  const scaleX = 1 + squash - airborneStretch * 0.65;
  const scaleY = 1 - squash + airborneStretch;

  // 3. Plate response: subtle cushion recoil dip + warm impact rim ripple
  const plateRecoilPx = hit1 * 10 + hit2 * 5.5 + hit3 * 2.5;
  const impactRingPower = clamp01(hit1 + hit2 * 0.6 + hit3 * 0.3);
  const impactRingScale =
    hit1 > 0.08
      ? lerp(0.75, 1.38, smoothstep(0.058, 0.078, p))
      : hit2 > 0.08
        ? lerp(0.8, 1.24, smoothstep(0.098, 0.114, p))
        : 0.9;

  return {
    burgerYVh,
    airHeightVh,
    scaleX,
    scaleY,
    tiltZ,
    plateRecoilPx,
    impactRingPower,
    impactRingScale,
  };
}

export function CinematicScrollStage({
  stageRef,
  assets,
  cart,
  selectedBurgerId,
  onSelectBurger,
  onInspectBurger,
  onAddBurger,
  onUpdateQty,
  onOpenCart,
  onJumpTo,
  onJumpToProgress,
  onActiveActChange,
}: CinematicScrollStageProps) {
  const pinnedRef = useRef<HTMLDivElement | null>(null);

  // Continuous backdrop refs
  const shopBackdropWrapRef = useRef<HTMLDivElement | null>(null);
  const shopImageRef = useRef<HTMLImageElement | null>(null);
  const backdropScrimRef = useRef<HTMLDivElement | null>(null);

  // Act I: Hero Drop & Bouncy Plate Landing refs
  const heroOverlayRef = useRef<HTMLDivElement | null>(null);
  const heroStageGroupRef = useRef<HTMLDivElement | null>(null);
  const heroBurgerWrapRef = useRef<HTMLDivElement | null>(null);
  const heroShadowRef = useRef<HTMLDivElement | null>(null);
  const heroPlateWrapRef = useRef<HTMLDivElement | null>(null);
  const plateImpactRingRef = useRef<HTMLDivElement | null>(null);
  const dropHintRef = useRef<HTMLDivElement | null>(null);

  // Act II: 3D Rotating Circular Orbital Carousel refs
  const arcSectionRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<HTMLDivElement | null>(null);
  const arcCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arcBurgerImgRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arcShadowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arcGlowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const arcLabelRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Act III: Interactive Selected Burger Exploded Layers & 3D Hero Item refs
  const explodedStackRef = useRef<HTMLDivElement | null>(null);
  const hero3dItemRef = useRef<HTMLDivElement | null>(null);
  const layerElRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const explodedHeaderRef = useRef<HTMLDivElement | null>(null);

  // Act IV: Dive & Shop Walk-In refs
  const diveVignetteRef = useRef<HTMLDivElement | null>(null);
  const diveTextRef = useRef<HTMLDivElement | null>(null);
  const shopCopyWrapRef = useRef<HTMLDivElement | null>(null);
  const shopCopyRef = useRef<HTMLDivElement | null>(null);

  // Real-time continuous animation state refs
  const scrollProgressRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const smoothPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoveredArcIdxRef = useRef<number>(-1);
  const arcHoverMixRef = useRef<number[]>(
    BURGER_SHOWCASE_CATALOG.map(() => 0),
  );
  const currentSpreadRef = useRef<number>(0);
  const switchPulseRef = useRef<number>(1);
  const activeProfileRef = useRef(BURGER_SHOWCASE_CATALOG[0]);
  const selectedBurgerIdRef = useRef<ShowcaseBurgerId>(selectedBurgerId);

  const [interiorImgError, setInteriorImgError] = useState(false);

  // Discrete React UI states
  const [activeAct, setActiveAct] = useState<StageAct>('hero');
  const [isArcInteractive, setIsArcInteractive] = useState<boolean>(false);
  const [activeOrbitIdx, setActiveOrbitIdx] = useState<number>(0);
  const [hoveredArcIdx, setHoveredArcIdx] = useState<number>(-1);
  const [displaySpreadPct, setDisplaySpreadPct] = useState<number>(0);
  const [activeLayerIdx, setActiveLayerIdx] = useState<number>(-1);
  const [hoveredLayerIdx, setHoveredLayerIdx] = useState<number>(-1);
  const [divePhraseIndex, setDivePhraseIndex] = useState<number>(0);

  const activeActRef = useRef<StageAct>('hero');
  const isArcInteractiveRef = useRef<boolean>(false);
  const activeOrbitIdxRef = useRef<number>(0);
  const activeLayerIdxRef = useRef<number>(-1);
  const displaySpreadPctRef = useRef<number>(0);
  const divePhraseIdxRef = useRef<number>(0);
  const onActiveActChangeRef = useRef(onActiveActChange);
  onActiveActChangeRef.current = onActiveActChange;
  const onSelectBurgerRef = useRef(onSelectBurger);
  onSelectBurgerRef.current = onSelectBurger;

  const selectedProfile = useMemo(
    () =>
      BURGER_SHOWCASE_CATALOG.find((b) => b.id === selectedBurgerId) ??
      BURGER_SHOWCASE_CATALOG[0],
    [selectedBurgerId],
  );

  // Keep refs synced & pulse layers cleanly when switching burgers
  useEffect(() => {
    const prevId = selectedBurgerIdRef.current;
    selectedBurgerIdRef.current = selectedBurgerId;
    activeProfileRef.current = selectedProfile;

    if (prevId !== selectedBurgerId) {
      switchPulseRef.current = 0.22;
      setHoveredLayerIdx(-1);
    }
  }, [selectedBurgerId, selectedProfile]);

  // Unified 60fps butter-damped animation loop driving all 5 cinematic acts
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
    let smoothP = 0;
    let lastTime = performance.now();

    const animateStage = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = now / 1000;

      // Snappy yet silky exponential damping so every scroll bounce feels crisp & responsive
      const scrollDamp = prefersReduced ? 1 : 1 - Math.exp(-9.5 * dt);
      const ptrDamp = prefersReduced ? 1 : 1 - Math.exp(-5.2 * dt);
      const hoverDamp = prefersReduced ? 1 : 1 - Math.exp(-10 * dt);
      const spreadDamp = prefersReduced ? 1 : 1 - Math.exp(-9.5 * dt);

      smoothP += (scrollProgressRef.current - smoothP) * scrollDamp;
      smoothPointerRef.current.x +=
        (pointerRef.current.x - smoothPointerRef.current.x) * ptrDamp;
      smoothPointerRef.current.y +=
        (pointerRef.current.y - smoothPointerRef.current.y) * ptrDamp;

      if (switchPulseRef.current < 0.999) {
        switchPulseRef.current +=
          (1 - switchPulseRef.current) * (1 - Math.exp(-7.5 * dt));
      } else {
        switchPulseRef.current = 1;
      }

      const p = smoothP;
      const px = smoothPointerRef.current.x;
      const py = smoothPointerRef.current.y;

      // Narrative phase curves across the 980vh pinned runway
      const heroOutT = smoothstep(0.155, 0.19, p);
      const arcInT = smoothstep(0.17, 0.22, p);
      const arcOutT = smoothstep(0.595, 0.645, p);
      const arcAlpha = arcInT * (1 - arcOutT);

      const layersFadeIn = smoothstep(0.62, 0.665, p);
      const scrollSpread = smoothstep(0.635, 0.725, p);
      const diveOverallT = smoothstep(0.815, 0.93, p);
      const shopFocusT = smoothstep(0.84, 0.945, p);
      const walkInT = smoothstep(0.92, 1.0, p);

      // Smooth scroll-driven layer spread in Act III
      const isLayerRegion = p >= 0.615 && p <= 0.82;
      currentSpreadRef.current +=
        (scrollSpread - currentSpreadRef.current) * spreadDamp;
      const effectiveSpread = clamp01(
        currentSpreadRef.current * switchPulseRef.current,
      );

      const nextPct = Math.round(effectiveSpread * 100);
      if (
        isLayerRegion &&
        Math.abs(nextPct - displaySpreadPctRef.current) >= 1
      ) {
        displaySpreadPctRef.current = nextPct;
        setDisplaySpreadPct(nextPct);
      }

      // ------------------------------------------------------------------
      // 0. CONTINUOUS SHOP INTERIOR BACKDROP (Rack-Focus Continuity)
      // ------------------------------------------------------------------
      const bgImg = shopImageRef.current;
      const bgWrap = shopBackdropWrapRef.current;
      if (bgImg && bgWrap) {
        const midSoften = smoothstep(0.17, 0.27, p) * (1 - shopFocusT);
        const bgOpacity = lerp(
          lerp(0.58, 0.34, midSoften),
          1.0,
          shopFocusT,
        );
        const bgBlur = lerp(lerp(4.5, 8.5, midSoften), 0, shopFocusT);
        const bgScale =
          1.04 + arcInT * 0.02 + shopFocusT * 0.06 + walkInT * 0.08;

        const parX = prefersReduced ? 0 : -px * 14 * (1 - walkInT * 0.65);
        const parY = prefersReduced ? 0 : -py * 8 * (1 - walkInT * 0.65);
        const walkY = lerp(0, -18, walkInT);

        bgWrap.style.opacity = bgOpacity.toFixed(3);
        bgImg.style.transform = `translate3d(${parX.toFixed(1)}px, ${(
          parY + walkY
        ).toFixed(1)}px, 0) scale(${bgScale.toFixed(3)})`;
        bgImg.style.filter =
          bgBlur > 0.15 ? `blur(${bgBlur.toFixed(1)}px)` : 'none';
      }

      if (backdropScrimRef.current) {
        const scrimOpacity = lerp(0.88, 0.6, shopFocusT);
        backdropScrimRef.current.style.opacity = scrimOpacity.toFixed(3);
      }

      // ------------------------------------------------------------------
      // 1. ACT I — SCROLL-DRIVEN BURGER DROP & BOUNCY PLATE LANDING (0.00 -> 0.215)
      // ------------------------------------------------------------------
      const heroGroup = heroStageGroupRef.current;
      const heroWrap = heroBurgerWrapRef.current;
      const plateWrap = heroPlateWrapRef.current;
      const shadowEl = heroShadowRef.current;
      const ringEl = plateImpactRingRef.current;

      if (heroGroup && heroWrap && plateWrap) {
        const stageOpacity = 1 - heroOutT;

        if (stageOpacity > 0.005) {
          heroGroup.style.visibility = 'visible';
          heroGroup.style.opacity = stageOpacity.toFixed(3);
          const exitDropY = heroOutT * 46;
          const exitScale = lerp(1, 0.9, heroOutT);
          heroGroup.style.transform = `translate3d(0, ${exitDropY.toFixed(
            1,
          )}px, 0) scale(${exitScale.toFixed(3)})`;

          const drop = prefersReduced
            ? {
                burgerYVh: lerp(-3, 4.2, smoothstep(0.01, 0.12, p)),
                airHeightVh: lerp(7.2, 0, smoothstep(0.01, 0.12, p)),
                scaleX: 1,
                scaleY: 1,
                tiltZ: 0,
                plateRecoilPx: 0,
                impactRingPower: 0,
                impactRingScale: 1,
              }
            : evaluateBurgerPlateDrop(p);

          // Gentle idle levitation only when hovering at scroll 0%
          const idleWeight = 1 - smoothstep(0.0, 0.025, p);
          const idleFloatPx = prefersReduced
            ? 0
            : Math.sin(tSec * 1.6) * 6.5 * idleWeight;
          const swayY = prefersReduced
            ? 0
            : Math.sin(tSec * 0.78) * 7.5 * (0.35 + idleWeight * 0.65);

          const rotY = swayY + px * 13;
          const rotX = -py * 6 - 1.5;

          // Burger transform (origin-bottom keeps bottom bun planted cleanly during squash)
          heroWrap.style.transform = `translate3d(0, calc(${drop.burgerYVh.toFixed(
            2,
          )}vh + ${idleFloatPx.toFixed(
            1,
          )}px), 0) perspective(1400px) rotateX(${rotX.toFixed(
            2,
          )}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${drop.tiltZ.toFixed(
            2,
          )}deg) scale3d(${drop.scaleX.toFixed(3)}, ${drop.scaleY.toFixed(
            3,
          )}, 1)`;

          // Plate rises smoothly into landing frame and recoils softly on every bounce impact
          const plateEnterT = smoothstep(0.0, 0.05, p);
          const plateYVh = lerp(24.5, 19.2, plateEnterT);
          const plateScale = lerp(0.9, 1.03, plateEnterT) + drop.plateRecoilPx * 0.0028;
          const plateOpacity = lerp(0.84, 1.0, plateEnterT);
          const plateRotX = -py * 3;
          const plateRotY = px * 5;

          plateWrap.style.opacity = plateOpacity.toFixed(3);
          plateWrap.style.transform = `translate3d(0, calc(${plateYVh.toFixed(
            2,
          )}vh + ${drop.plateRecoilPx.toFixed(
            1,
          )}px), 0) perspective(1400px) rotateX(${plateRotX.toFixed(
            2,
          )}deg) rotateY(${plateRotY.toFixed(2)}deg) scale(${plateScale.toFixed(
            3,
          )})`;

          // Dynamic contact shadow nested directly on the stoneware plate center
          if (shadowEl) {
            const heightNorm = clamp01(drop.airHeightVh / 22);
            const shScaleX = lerp(1.06, 0.56, heightNorm) * drop.scaleX;
            const shScaleY = lerp(1.0, 0.65, heightNorm);
            const shOpacity = lerp(0.92, 0.24, heightNorm);
            shadowEl.style.opacity = shOpacity.toFixed(3);
            shadowEl.style.transform = `scale(${shScaleX.toFixed(
              3,
            )}, ${shScaleY.toFixed(3)})`;
          }

          // Subtle warm golden impact shock-ring across the plate rim on touchdown
          if (ringEl) {
            ringEl.style.opacity = (drop.impactRingPower * 0.72).toFixed(3);
            ringEl.style.transform = `scale(${drop.impactRingScale.toFixed(
              3,
            )}, ${(drop.impactRingScale * 0.36).toFixed(3)})`;
          }

          // Crisp brief caption as the burger lands & bounces onto the plate (0.045 -> 0.165)
          if (dropHintRef.current) {
            const captionIn = smoothstep(0.045, 0.068, p);
            const captionOut = 1 - smoothstep(0.148, 0.175, p);
            const captionAlpha = captionIn * captionOut;
            dropHintRef.current.style.opacity = captionAlpha.toFixed(3);
            dropHintRef.current.style.transform = `translate3d(0, ${lerp(
              14,
              0,
              captionIn,
            ).toFixed(1)}px, 0)`;
          }
        } else {
          heroGroup.style.opacity = '0';
          heroGroup.style.visibility = 'hidden';
          if (dropHintRef.current) {
            dropHintRef.current.style.opacity = '0';
          }
        }
      }

      // ------------------------------------------------------------------
      // 2. ACT II — 3D ROTATING CIRCULAR ORBITAL CAROUSEL (0.17 -> 0.645)
      //    All 6 menu items orbit smoothly one by one around a 3D circular ring
      // ------------------------------------------------------------------
      const arcEl = arcSectionRef.current;
      if (arcEl) {
        const arcVisible = arcAlpha > 0.005;
        arcEl.style.visibility = arcVisible ? 'visible' : 'hidden';
        arcEl.style.opacity = arcAlpha.toFixed(3);

        if (arcVisible) {
          const hoveredIdx = hoveredArcIdxRef.current;
          const totalItems = BURGER_SHOWCASE_CATALOG.length;

          // Map scroll progress cleanly to continuous orbital index (0 -> 5) with subtle dwell per item
          const orbitNorm = clamp01(
            (p - ORBIT_SCROLL_START) / (ORBIT_SCROLL_END - ORBIT_SCROLL_START),
          );
          const rawIdx = orbitNorm * (totalItems - 1);
          const seg = Math.min(totalItems - 2, Math.floor(rawIdx));
          const frac = rawIdx - seg;
          const dwellFrac = lerp(frac, smoothstep(0.1, 0.9, frac), 0.42);
          const orbitIdx = rawIdx >= totalItems - 1 ? totalItems - 1 : seg + dwellFrac;

          // Responsive orbital horizontal radius so 3 front items sit generously spaced
          const vw = window.innerWidth;
          const radiusX =
            vw >= 1280
              ? Math.min(vw * 0.32, 430)
              : vw >= 768
                ? Math.min(vw * 0.35, 340)
                : vw * 0.42;
          const radiusY = vw >= 768 ? 44 : 30;

          // Rotate the subtle floor orbital ring disc in exact sync with the items
          if (orbitRingRef.current) {
            const ringDeg = -(orbitIdx / totalItems) * 360;
            const ringScale = lerp(0.84, 1, arcInT) * lerp(1, 1.12, arcOutT);
            orbitRingRef.current.style.transform = `perspective(950px) rotateX(75deg) rotateZ(${ringDeg.toFixed(
              2,
            )}deg) scale(${ringScale.toFixed(3)})`;
          }

          BURGER_SHOWCASE_CATALOG.forEach((burger, idx) => {
            const cardEl = arcCardRefs.current[idx];
            const imgWrapEl = arcBurgerImgRefs.current[idx];
            const sShadowEl = arcShadowRefs.current[idx];
            const glowEl = arcGlowRefs.current[idx];
            const labelEl = arcLabelRefs.current[idx];

            // Signed circular delta around the 6-slot ring (-3 .. +3)
            let delta = idx - orbitIdx;
            while (delta > totalItems / 2) delta -= totalItems;
            while (delta < -totalItems / 2) delta += totalItems;

            const theta = (delta / totalItems) * Math.PI * 2;
            const sinT = Math.sin(theta);
            const cosT = Math.cos(theta);
            const frontness = (cosT + 1) * 0.5; // 1 = front-center, 0.75 = ±60° sides, 0 = dead back

            const isHovered = hoveredIdx === idx && cosT > 0.15;
            const isFrontCenter = Math.abs(delta) < 0.45;
            const targetMix = isHovered ? 1 : isFrontCenter ? 0.55 : 0;
            arcHoverMixRef.current[idx] =
              (arcHoverMixRef.current[idx] ?? 0) +
              (targetMix - (arcHoverMixRef.current[idx] ?? 0)) * hoverDamp;
            const mix = arcHoverMixRef.current[idx];

            // Entry & Exit choreography
            const entryLift = (1 - arcInT) * (54 + (1 - frontness) * 36);
            const exitLift = -arcOutT * 34;
            const exitZoom =
              arcOutT * (burger.id === selectedBurgerIdRef.current ? 0.18 : -0.12);

            // 3D circular orbital coordinates
            const xPx = sinT * radiusX;
            const yPx = cosT * radiusY - 22 + entryLift + exitLift - mix * 10;
            const orbitScale =
              lerp(0.42, 1.06, Math.pow(frontness, 1.32)) +
              (isHovered ? 0.07 : 0) +
              exitZoom;

            // Natural 3D floating motion + circular turn facing the ring
            const phase = idx * 1.15;
            const bobY = prefersReduced
              ? 0
              : Math.sin(tSec * 1.48 + phase) * (5 + frontness * 4);
            const swayY = prefersReduced
              ? 0
              : Math.sin(tSec * 0.78 + phase * 0.6) * 5.5;
            const orbitRotY =
              -sinT * 24 +
              swayY * (0.4 + frontness * 0.6) +
              px * (6 + frontness * 10);
            const rotX = -py * (4 + frontness * 5) - mix * 1.5;

            // Atmospheric depth: front 3 are crisp & bright, back 3 softly recede around the back of the circle
            const itemOpacity =
              frontness >= 0.6
                ? lerp(0.84, 1.0, smoothstep(0.6, 1.0, frontness))
                : lerp(0.16, 0.48, smoothstep(0.0, 0.6, frontness));
            const depthBlur =
              frontness < 0.58 ? lerp(4.2, 0, smoothstep(0.0, 0.58, frontness)) : 0;
            const depthBright =
              frontness < 0.65 ? lerp(0.55, 1.0, smoothstep(0.0, 0.65, frontness)) : 1;

            if (cardEl) {
              const zOrder = Math.round(frontness * 40) + (isHovered ? 12 : 0);
              cardEl.style.zIndex = String(zOrder);
              cardEl.style.opacity = itemOpacity.toFixed(3);
              cardEl.style.pointerEvents =
                cosT > 0.18 && isArcInteractiveRef.current ? 'auto' : 'none';
              cardEl.style.transform = `translate3d(${xPx.toFixed(
                1,
              )}px, ${yPx.toFixed(1)}px, 0) scale(${orbitScale.toFixed(3)})`;
              cardEl.style.filter =
                depthBlur > 0.2 || depthBright < 0.98
                  ? `blur(${depthBlur.toFixed(1)}px) brightness(${depthBright.toFixed(2)})`
                  : 'none';
            }

            if (imgWrapEl) {
              imgWrapEl.style.transform = `perspective(1100px) translate3d(0, ${bobY.toFixed(
                1,
              )}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${orbitRotY.toFixed(
                2,
              )}deg)`;
            }

            if (sShadowEl) {
              const shadowScale = (1 - bobY * 0.008) * lerp(0.75, 1.06, frontness);
              const shadowOpacity = clamp01(lerp(0.25, 0.85, frontness) - bobY * 0.012);
              sShadowEl.style.transform = `scale(${shadowScale.toFixed(3)})`;
              sShadowEl.style.opacity = shadowOpacity.toFixed(3);
            }

            if (glowEl) {
              const glowPower = lerp(0.04, 0.82, Math.pow(frontness, 2.2) * (0.65 + mix * 0.35));
              glowEl.style.opacity = glowPower.toFixed(3);
              glowEl.style.transform = `scale(${lerp(0.85, 1.18, mix).toFixed(3)})`;
            }

            // Show floating title/price cleanly on the front 3 items; hide on back-orbiting items
            if (labelEl) {
              const labelAlpha = smoothstep(0.56, 0.78, frontness);
              labelEl.style.opacity = labelAlpha.toFixed(3);
            }
          });
        }
      }

      // ------------------------------------------------------------------
      // 3. ACT III & IV — SELECTED ITEM EXPLODED LAYERS / 3D HERO -> FIRST-PERSON DIVE
      // ------------------------------------------------------------------
      const stackEl = explodedStackRef.current;
      if (stackEl) {
        const stackVisible = p > 0.61 && p < 0.965;
        stackEl.style.visibility = stackVisible ? 'visible' : 'hidden';

        if (stackVisible) {
          const profile = activeProfileRef.current;
          const entryScale = lerp(0.86, 1, layersFadeIn);

          if (profile.presentation === 'hero3d') {
            const heroItemEl = hero3dItemRef.current;
            if (heroItemEl) {
              const bobPx = prefersReduced ? 0 : Math.sin(tSec * 1.45) * 8;
              const swayY = prefersReduced ? 0 : Math.sin(tSec * 0.78) * 11;
              const rotY = swayY + px * 16 * (1 - diveOverallT);
              const rotX = -py * 8 * (1 - diveOverallT);

              const localDive = smoothstep(0.815, 0.93, p);
              const divePower = Math.pow(localDive, 1.65);
              const scale =
                entryScale *
                lerp(0.92, 1.06, effectiveSpread) *
                lerp(1, 3.6, divePower);
              const blurPx =
                localDive > 0.3 ? ((localDive - 0.3) / 0.7) * 14 : 0;
              const passOpacity =
                localDive > 0.58 ? 1 - smoothstep(0.58, 0.95, localDive) : 1;

              heroItemEl.style.opacity = (layersFadeIn * passOpacity).toFixed(3);
              heroItemEl.style.transform = `translate3d(0, ${bobPx.toFixed(
                1,
              )}px, 0) perspective(1200px) rotateX(${rotX.toFixed(
                2,
              )}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
              heroItemEl.style.filter =
                blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
            }
          } else {
            const layers = profile.layers;
            const n = layers.length;

            layers.forEach((layer, idx) => {
              const el = layerElRefs.current[`${profile.id}-${layer.key}`];
              if (!el) return;

              const u = n > 1 ? idx / (n - 1) : 0.5;
              const restYVh = lerp(-13.5, 11.5, u);
              const explodedYVh = lerp(-31.5, 25.0, u);
              const baseYVh = lerp(restYVh, explodedYVh, effectiveSpread);

              const phase = idx * 0.72;
              const floatPx = prefersReduced
                ? 0
                : Math.sin(tSec * 1.55 + phase) *
                  4.2 *
                  (0.25 + effectiveSpread * 0.75);

              const rotY =
                (prefersReduced
                  ? 0
                  : Math.sin(tSec * 0.82 + phase * 0.6) * 9.5) *
                  effectiveSpread +
                px * 13 * (1 - diveOverallT) +
                effectiveSpread * (idx % 2 === 0 ? 1 : -1) * 5.5;
              const rotX = -py * 6.5 * (1 - diveOverallT) + effectiveSpread * 4.5;
              const tiltDeg = (idx % 2 === 0 ? -1 : 1) * (2.0 + (idx % 3) * 0.55);
              const rotZ = tiltDeg * effectiveSpread * (1 - diveOverallT * 0.4);

              // Staggered First-Person Dive (0.815 -> 0.955)
              const layerDiveStart = 0.815 + u * 0.088;
              const layerDiveEnd = layerDiveStart + 0.085;
              const localDive = smoothstep(layerDiveStart, layerDiveEnd, p);
              const divePower = Math.pow(localDive, 1.65);

              const preApproach = smoothstep(0.795, 0.86, p) * 0.2;
              const scale =
                entryScale * (1 + preApproach) * lerp(1, 4.35, divePower);

              const diveDirX = (idx % 2 === 0 ? -1 : 1) * (24 + (idx % 3) * 6);
              const diveDirY = lerp(-38, 38, u);
              const diveX = diveDirX * divePower;
              const diveY = diveDirY * divePower;

              const blurPx =
                localDive > 0.3 ? ((localDive - 0.3) / 0.7) * 14 : 0;
              const passOpacity =
                localDive > 0.6 ? 1 - smoothstep(0.6, 0.96, localDive) : 1;
              const finalOpacity = layersFadeIn * passOpacity;

              el.style.opacity = finalOpacity.toFixed(3);
              el.style.transform = `translate3d(${diveX.toFixed(2)}vw, calc(${(
                baseYVh + diveY
              ).toFixed(2)}vh + ${floatPx.toFixed(
                1,
              )}px), 0) perspective(1200px) rotateX(${rotX.toFixed(
                2,
              )}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(
                2,
              )}deg) scale(${scale.toFixed(3)})`;
              el.style.filter =
                blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
            });
          }
        }
      }

      rafId = requestAnimationFrame(animateStage);
    };

    rafId = requestAnimationFrame(animateStage);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  // GSAP ScrollTrigger pinned choreography across 980vh runway
  useEffect(() => {
    const triggerEl = stageRef.current;
    const pinnedEl = pinnedRef.current;
    if (!triggerEl || !pinnedEl) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: triggerEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          pin: pinnedEl,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            scrollProgressRef.current = p;

            const nextAct: StageAct =
              p < 0.185
                ? 'hero'
                : p < 0.635
                  ? 'showcase'
                  : p < 0.82
                    ? 'layers'
                    : p < 0.925
                      ? 'dive'
                      : 'shop';

            if (nextAct !== activeActRef.current) {
              activeActRef.current = nextAct;
              setActiveAct(nextAct);
              onActiveActChangeRef.current?.(nextAct);
            }

            const nextArcInteractive = p >= 0.17 && p <= 0.64;
            if (nextArcInteractive !== isArcInteractiveRef.current) {
              isArcInteractiveRef.current = nextArcInteractive;
              setIsArcInteractive(nextArcInteractive);
            }

            // Track which of the 6 items is currently centered in the 3D orbital circle
            const orbitNorm = clamp01(
              (p - ORBIT_SCROLL_START) / (ORBIT_SCROLL_END - ORBIT_SCROLL_START),
            );
            const nextOrbitIdx = Math.round(
              orbitNorm * (BURGER_SHOWCASE_CATALOG.length - 1),
            );
            if (nextOrbitIdx !== activeOrbitIdxRef.current) {
              activeOrbitIdxRef.current = nextOrbitIdx;
              setActiveOrbitIdx(nextOrbitIdx);
              if (p >= 0.17 && p <= 0.64) {
                const centeredItem = BURGER_SHOWCASE_CATALOG[nextOrbitIdx];
                if (centeredItem) {
                  onSelectBurgerRef.current(centeredItem.id);
                }
              }
            }

            // Focus individual ingredient progressively during Act III
            const layerCount = activeProfileRef.current.layers.length;
            if (p >= 0.63 && p <= 0.82) {
              const norm = clamp01((p - 0.645) / 0.155);
              const focusIdx = Math.min(
                layerCount - 1,
                Math.floor(norm * layerCount),
              );
              if (focusIdx !== activeLayerIdxRef.current) {
                activeLayerIdxRef.current = focusIdx;
                setActiveLayerIdx(focusIdx);
              }
            } else if (activeLayerIdxRef.current !== -1) {
              activeLayerIdxRef.current = -1;
              setActiveLayerIdx(-1);
            }

            // Dive narrative beats (0.82 -> 0.925)
            const nextDivePhrase = p < 0.855 ? 0 : p < 0.892 ? 1 : 2;
            if (nextDivePhrase !== divePhraseIdxRef.current) {
              divePhraseIdxRef.current = nextDivePhrase;
              setDivePhraseIndex(nextDivePhrase);
            }
          },
        },
      });

      // 1. Hero title & scroll hint glide gently up/out right as the drop begins (0 -> 4.5)
      if (heroOverlayRef.current) {
        tl.to(
          heroOverlayRef.current,
          { opacity: 0, y: -36, duration: 4.5, ease: 'power2.inOut' },
          0.3,
        );
      }

      // 2. Exploded Layers editorial header (62.5 -> 82)
      if (explodedHeaderRef.current) {
        tl.fromTo(
          explodedHeaderRef.current,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 3.8, ease: 'power2.out' },
          62.5,
        ).to(
          explodedHeaderRef.current,
          { opacity: 0, y: -16, duration: 3.2, ease: 'power2.in' },
          79.5,
        );
      }

      // 3. First-Person Dive tunnel vignette & narrative beats (82 -> 92.5)
      if (diveVignetteRef.current) {
        tl.fromTo(
          diveVignetteRef.current,
          { opacity: 0, scale: 0.94 },
          { opacity: 1, scale: 1.08, duration: 7.5, ease: 'power2.in' },
          82,
        ).to(
          diveVignetteRef.current,
          { opacity: 0, scale: 1.18, duration: 4.5, ease: 'power2.out' },
          89.5,
        );
      }

      if (diveTextRef.current) {
        tl.fromTo(
          diveTextRef.current,
          { opacity: 0, scale: 0.95 },
          { opacity: 1, scale: 1, duration: 3.2, ease: 'power2.out' },
          82.5,
        ).to(
          diveTextRef.current,
          { opacity: 0, scale: 1.12, duration: 3.8, ease: 'power2.in' },
          89.8,
        );
      }

      // 4. Shop Interior Walk-In Editorial Copy Reveal (92 -> 100)
      if (shopCopyWrapRef.current) {
        tl.fromTo(
          shopCopyWrapRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 4, ease: 'power2.out' },
          92,
        );
      }

      if (shopCopyRef.current) {
        tl.fromTo(
          shopCopyRef.current,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 5, ease: 'power2.out' },
          93,
        );
      }
    }, triggerEl);

    return () => ctx.revert();
  }, [stageRef]);

  const divePhrases = [
    {
      kicker: `Entering ${selectedProfile.name}`,
      title: 'THROUGH OAK-SEARED CRUST & VELVET MELT',
    },
    {
      kicker: 'Inside every layer',
      title: 'SAVORY CHAR, CRISP TEXTURE & HOUSE EMULSION',
    },
    {
      kicker: 'Follow the smoke',
      title: 'STEPPING INTO THE EMBER & BUN KITCHEN',
    },
  ];

  const layers = selectedProfile.layers;
  const focusedIdx =
    hoveredLayerIdx >= 0
      ? hoveredLayerIdx
      : activeLayerIdx >= 0 && activeLayerIdx < layers.length
        ? activeLayerIdx
        : 0;
  const activeMobileLayer = layers[focusedIdx] ?? layers[0];

  const activeOrbitBurger =
    BURGER_SHOWCASE_CATALOG[activeOrbitIdx] ?? BURGER_SHOWCASE_CATALOG[0];
  const activeOrbitMenuMatch = MENU_ITEMS.find(
    (m) => m.id === activeOrbitBurger.id,
  );
  const activeOrbitQty =
    cart.find((entry) => entry.item.id === activeOrbitBurger.id)?.quantity ?? 0;

  const handleSelectFromArc = (id: ShowcaseBurgerId) => {
    onInspectBurger(id);
  };

  const handleRotateToIndex = (targetIdx: number) => {
    const total = BURGER_SHOWCASE_CATALOG.length;
    const wrapped = ((targetIdx % total) + total) % total;
    onJumpToProgress?.(getOrbitFractionForIndex(wrapped));
  };

  const calloutsVisible = activeAct === 'layers' && displaySpreadPct >= 14;

  return (
    <section
      ref={stageRef}
      id="cinematic-stage"
      aria-label="Interactive Photorealistic Burger Journey"
      className="relative w-full h-[980vh] bg-[#0E0A08]"
    >
      {/* Pinned 100vh Viewport */}
      <div
        ref={pinnedRef}
        className="relative h-screen w-full overflow-hidden bg-[#0E0A08]"
      >
        {/* ============================================================
            CONTINUOUS SHOP INTERIOR BACKDROP (z-0)
            Visible softly behind Hero & 3D Arc, then racks razor-sharp
            into the full Shop Walk-In after diving through the layers.
           ============================================================ */}
        <div
          ref={shopBackdropWrapRef}
          style={{ opacity: 0.58 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden will-change-transform"
        >
          {!interiorImgError ? (
            <img
              ref={shopImageRef}
              src={SHOP_INTERIOR_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setInteriorImgError(true)}
              style={{ transform: 'scale(1.04)', filter: 'blur(4.5px)' }}
              className="h-full w-full object-cover object-center will-change-transform"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(circle_at_60%_50%,#3A1C0E_0%,#18100C_55%,#0E0A08_100%)]" />
          )}
        </div>

        {/* Measured Contrast & Vignette Scrim over Shop Backdrop */}
        <div
          ref={backdropScrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_center,rgba(14,10,8,0.18)_0%,rgba(14,10,8,0.6)_62%,rgba(14,10,8,0.92)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#0E0A08]/88 via-transparent to-[#0E0A08]/94"
        />

        {/* Warm Atmospheric Studio Backlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center"
        >
          <div className="animate-ember-glow h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(232,106,23,0.22)_0%,rgba(201,51,38,0.08)_44%,rgba(14,10,8,0)_72%)]" />
        </div>

        {/* Real-Time Oak Smoke & Ember Motes Canvas */}
        <AtmosphereCanvas progressRef={scrollProgressRef} />

        {/* ============================================================
            ACT I: SCROLL-DRIVEN GRAVITY DROP & BOUNCY PLATE LANDING (0% - 21%)
           ============================================================ */}
        <div
          ref={heroStageGroupRef}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center will-change-transform"
        >
          {/* Photorealistic Matte Stoneware Serving Plate */}
          <div
            ref={heroPlateWrapRef}
            style={{ transform: 'translate3d(0, 24.5vh, 0) scale(0.9)' }}
            className="absolute z-10 flex items-center justify-center will-change-transform"
          >
            {/* Subtle warm ember impact shock-ring radiating along the ceramic rim on touchdown */}
            <div
              ref={plateImpactRingRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute h-[240px] w-[240px] sm:h-[320px] sm:w-[320px] rounded-full border-2 border-[#F4B41A]/70 shadow-[0_0_28px_rgba(232,106,23,0.55)] will-change-transform"
            />

            <img
              src={assets?.plateUrl || HERO_PLATE_IMAGE}
              alt="Handcrafted dark matte stoneware serving plate with warm bronze rim"
              referrerPolicy="no-referrer"
              className="w-[min(540px,88vw)] max-h-[24vh] object-contain select-none drop-shadow-[0_30px_42px_rgba(0,0,0,0.94)]"
              style={
                !assets?.plateUrl
                  ? {
                      maskImage:
                        'radial-gradient(ellipse 76% 62% at 50% 50%, black 60%, transparent 100%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 76% 62% at 50% 50%, black 60%, transparent 100%)',
                    }
                  : undefined
              }
            />

            {/* Dynamic Contact Shadow directly on the stoneware dish center */}
            <div
              ref={heroShadowRef}
              aria-hidden="true"
              className="absolute top-[42%] h-7 sm:h-9 w-[54%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.96)_0%,rgba(0,0,0,0.52)_50%,rgba(0,0,0,0)_78%)] will-change-transform"
            />
          </div>

          {/* Photorealistic Hero Burger falling & bouncing elastically onto the plate */}
          <div
            ref={heroBurgerWrapRef}
            style={{
              transformOrigin: '50% 92%',
              transform: 'translate3d(0, -3vh, 0)',
            }}
            className="absolute z-20 flex items-center justify-center will-change-transform"
          >
            <img
              src={assets?.heroUrl || HERO_BURGER_IMAGE}
              alt="Signature EMBER & BUN double-seared smashburger with toasted sesame brioche bun, melted aged cheddar, crisp butterhead lettuce, and smoky ember sauce"
              referrerPolicy="no-referrer"
              className="h-[min(39vh,365px)] w-auto max-w-[78vw] object-contain select-none drop-shadow-[0_26px_42px_rgba(0,0,0,0.9)]"
              style={
                !assets?.heroUrl
                  ? {
                      maskImage:
                        'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                    }
                  : undefined
              }
            />
          </div>
        </div>

        {/* Brief Plated Landing Caption during the Bounce-to-Plate moment (4.5% - 17%) */}
        <div
          ref={dropHintRef}
          style={{ opacity: 0 }}
          aria-hidden="true"
          className="pointer-events-none absolute top-20 inset-x-0 z-20 flex flex-col items-center px-6 text-center will-change-transform"
        >
          <p className="font-mono text-[11px] sm:text-xs tracking-[0.22em] text-[#F4B41A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Hot Off The Live-Oak Grill
          </p>
          <h2 className="mt-1 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.94] tracking-[0.06em] text-[#F5EFEA] drop-shadow-[0_6px_22px_rgba(0,0,0,0.95)]">
            FRESHLY SMASHED · PLATED TO ORDER
          </h2>
        </div>

        {/* Hero Editorial Title & Scroll Cue (0% - 4.5%) */}
        <div
          ref={heroOverlayRef}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between pt-20 pb-5 px-6 text-center"
        >
          <div className="max-w-3xl">
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.24em] text-[#F4B41A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              Live-Oak Smashburgers · Arts District
            </p>
            <h1 className="mt-1 font-display text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.9] tracking-[0.07em] text-[#F5EFEA] drop-shadow-[0_10px_28px_rgba(0,0,0,0.95)]">
              {SHOP_INFO.brandName}
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#E5DAD2] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
              {SHOP_INFO.tagline}
            </p>
          </div>

          <div
            className={`flex flex-col items-center gap-1.5 ${
              activeAct === 'hero' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => onJumpTo('showcase')}
              className="group inline-flex flex-col items-center gap-1 text-xs font-medium tracking-[0.2em] text-[#E5DAD2] hover:text-[#F4B41A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E86A17]"
            >
              <span>Scroll to drop &amp; taste</span>
              <ChevronDown
                className="animate-scroll-cue h-5 w-5 text-[#E86A17]"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* ============================================================
            ACT II: 3D ROTATING CIRCULAR ORBITAL CAROUSEL (17% - 64%)
            Scroll rotates all 6 menu items one by one in a 3D circular ring
           ============================================================ */}
        <div
          ref={arcSectionRef}
          style={{ visibility: 'hidden', opacity: 0 }}
          aria-hidden={!isArcInteractive}
          className={`absolute inset-0 z-30 flex flex-col justify-between pt-[72px] sm:pt-20 pb-5 sm:pb-6 px-4 sm:px-8 lg:pr-24 ${
            isArcInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Act II Editorial Header */}
          <div className="mx-auto max-w-2xl text-center shrink-0">
            <p className="font-mono text-[11px] sm:text-xs tracking-[0.22em] text-[#F4B41A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              Burgers · {String(activeOrbitIdx + 1).padStart(2, '0')} /{' '}
              {String(BURGER_SHOWCASE_CATALOG.length).padStart(2, '0')}
            </p>
            <h2 className="mt-1 font-display text-[clamp(1.85rem,4vw,3.2rem)] leading-[0.94] tracking-[0.06em] text-[#F5EFEA] drop-shadow-[0_6px_22px_rgba(0,0,0,0.92)]">
              THE EMBER &amp; BUN BURGERS
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#D7CCC4] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              Scroll to rotate one by one around the ring · Click center item to
              inspect inside
            </p>
          </div>

          {/* Unified 3D Rotating Circular Orbital Stage (Desktop & Mobile) */}
          <div className="relative flex-1 w-full max-w-[1240px] mx-auto flex items-center justify-center overflow-visible">
            {/* Tilted 3D Perspective Circular Track Ring rotating in lockstep */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center translate-y-16 sm:translate-y-20"
            >
              <div
                ref={orbitRingRef}
                className="relative h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] lg:h-[680px] lg:w-[680px] rounded-full border border-[#F4B41A]/20 shadow-[0_0_60px_rgba(232,106,23,0.12)_inset] will-change-transform"
              >
                <div className="absolute inset-8 rounded-full border border-dashed border-[#F5EFEA]/10" />
                {BURGER_SHOWCASE_CATALOG.map((item, idx) => {
                  const angle = (idx / BURGER_SHOWCASE_CATALOG.length) * Math.PI * 2;
                  const leftPct = 50 + Math.sin(angle) * 50;
                  const topPct = 50 + Math.cos(angle) * 50;
                  return (
                    <span
                      key={`node-${item.id}`}
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-[#E86A17]/75 shadow-[0_0_12px_rgba(244,180,26,0.9)]"
                    />
                  );
                })}
              </div>
            </div>

            {/* 6 Orbiting Photorealistic 3D Menu Items */}
            {BURGER_SHOWCASE_CATALOG.map((burger, idx) => {
              const isFront = idx === activeOrbitIdx;
              const isHovered = hoveredArcIdx === idx;
              const src =
                assets?.burgers[burger.id] ?? FLOATING_BURGER_IMAGES[burger.id];

              return (
                <div
                  key={burger.id}
                  ref={(el) => {
                    arcCardRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => {
                    hoveredArcIdxRef.current = idx;
                    setHoveredArcIdx(idx);
                  }}
                  onMouseLeave={() => {
                    hoveredArcIdxRef.current = -1;
                    setHoveredArcIdx(-1);
                  }}
                  className="group absolute flex flex-col items-center text-center w-[220px] sm:w-[270px] lg:w-[300px] will-change-transform"
                >
                  {/* Warm Ember Backlight Aura per Item */}
                  <div
                    ref={(el) => {
                      arcGlowRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-56 w-56 rounded-full will-change-transform"
                    style={{
                      opacity: 0.2,
                      background: `radial-gradient(circle, ${burger.accentColor}58 0%, rgba(232,106,23,0.18) 44%, rgba(14,10,8,0) 74%)`,
                    }}
                  />

                  {/* Clickable 3D Floating Cutout: Center opens 3D breakdown, Side rotates to center */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isFront) {
                        handleSelectFromArc(burger.id);
                      } else {
                        handleRotateToIndex(idx);
                      }
                    }}
                    aria-label={
                      isFront
                        ? `Open ${burger.name} in 3D`
                        : `Rotate ${burger.name} to front`
                    }
                    className="relative z-10 flex flex-col items-center w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4B41A]"
                  >
                    <div
                      ref={(el) => {
                        arcBurgerImgRefs.current[idx] = el;
                      }}
                      className="relative z-10 flex h-[min(31vh,265px)] w-full items-center justify-center will-change-transform"
                    >
                      <img
                        src={src}
                        alt={burger.name}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-[92%] object-contain select-none drop-shadow-[0_26px_36px_rgba(0,0,0,0.92)]"
                        style={
                          !assets?.burgers[burger.id]
                            ? {
                                maskImage:
                                  'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                                WebkitMaskImage:
                                  'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                              }
                            : undefined
                        }
                      />
                    </div>

                    {/* Grounded 3D Pedestal Contact Shadow */}
                    <div
                      ref={(el) => {
                        arcShadowRefs.current[idx] = el;
                      }}
                      aria-hidden="true"
                      className="relative -mt-2 flex items-center justify-center will-change-transform"
                    >
                      <div className="h-5 w-40 sm:w-48 rounded-full border border-[#F4B41A]/20 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.92)_0%,rgba(232,106,23,0.16)_56%,rgba(0,0,0,0)_80%)]" />
                    </div>

                    {/* Clean Floating Side Label (shown on side front items, hidden on back items & front-center) */}
                    <div
                      ref={(el) => {
                        arcLabelRefs.current[idx] = el;
                      }}
                      className={`mt-2 transition-opacity duration-200 ${
                        isFront ? 'opacity-0 pointer-events-none' : ''
                      }`}
                    >
                      {!isFront && (
                        <>
                          <p className="font-mono text-[11px] tabular-nums tracking-[0.1em] text-[#D7CCC4]">
                            <span style={{ color: burger.accentColor }}>
                              {burger.tag}
                            </span>
                            <span className="mx-1 text-[#A89B91]/60">·</span>
                            <span className="text-[#F5EFEA]">
                              ${burger.price.toFixed(2)}
                            </span>
                          </p>
                          <p
                            className={`mt-0.5 font-display text-lg sm:text-xl leading-none tracking-[0.04em] transition-colors ${
                              isHovered
                                ? 'text-[#F4B41A]'
                                : 'text-[#F5EFEA]/90 group-hover:text-[#F4B41A]'
                            }`}
                          >
                            {burger.name}
                          </p>
                        </>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Focused Front-Center Item Spotlight HUD + Circular Orbit Controls */}
          <div className="relative z-40 mx-auto w-full max-w-2xl shrink-0 flex flex-col items-center text-center">
            <div className="flex items-center justify-center gap-3 sm:gap-5 w-full">
              <button
                type="button"
                aria-label="Rotate to previous item"
                onClick={() => handleRotateToIndex(activeOrbitIdx - 1)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#18120F]/95 border border-[#F5EFEA]/15 text-[#F5EFEA] hover:border-[#F4B41A] hover:text-[#F4B41A] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1 max-w-md">
                <p className="font-mono text-xs tabular-nums tracking-[0.12em] text-[#D7CCC4]">
                  <span style={{ color: activeOrbitBurger.accentColor }}>
                    {activeOrbitBurger.tag}
                  </span>
                  <span className="mx-1.5 text-[#A89B91]/60">·</span>
                  <span className="text-[#F5EFEA]">
                    ${activeOrbitBurger.price.toFixed(2)}
                  </span>
                  <span className="mx-1.5 text-[#A89B91]/60">·</span>
                  <span>
                    {activeOrbitMenuMatch?.weightOrSize ?? 'Double 180g'}
                  </span>
                </p>
                <h3 className="mt-0.5 font-display text-2xl sm:text-4xl leading-[0.95] tracking-[0.05em] text-[#F5EFEA] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
                  {activeOrbitBurger.name}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#C9BEB6] line-clamp-1">
                  {activeOrbitBurger.subtitle}
                </p>
              </div>

              <button
                type="button"
                aria-label="Rotate to next item"
                onClick={() => handleRotateToIndex(activeOrbitIdx + 1)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#18120F]/95 border border-[#F5EFEA]/15 text-[#F5EFEA] hover:border-[#F4B41A] hover:text-[#F4B41A] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Direct Add / Qty + Open 3D Actions */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {activeOrbitQty === 0 ? (
                <button
                  type="button"
                  onClick={() => onAddBurger(activeOrbitBurger.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18120F]/95 border border-[#F5EFEA]/20 px-4 py-2 text-xs sm:text-sm font-semibold text-[#F5EFEA] hover:bg-[#E86A17] hover:text-[#0E0A08] hover:border-[#E86A17] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add · ${activeOrbitBurger.price.toFixed(2)}</span>
                </button>
              ) : (
                <div className="inline-flex items-center rounded-lg bg-[#140F0C]/95 border border-[#E86A17]/55">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(activeOrbitBurger.id, -1)}
                    aria-label={`Remove one ${activeOrbitBurger.name}`}
                    className="flex h-9 w-9 items-center justify-center text-[#F5EFEA] hover:text-[#E86A17] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-[#F4B41A]">
                    {activeOrbitQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(activeOrbitBurger.id, 1)}
                    aria-label={`Add one more ${activeOrbitBurger.name}`}
                    className="flex h-9 w-9 items-center justify-center text-[#F5EFEA] hover:text-[#F4B41A] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleSelectFromArc(activeOrbitBurger.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E86A17] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0E0A08] hover:bg-[#F4B41A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open 3D View</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#F4B41A] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Bag ({cart.reduce((sum, entry) => sum + entry.quantity, 0)})
                  </span>
                </button>
              )}
            </div>

            {/* 6-Item Circular Ring Step Dots + Scroll Cue */}
            <div className="mt-3 flex items-center justify-center gap-4 text-[11px] font-medium tracking-[0.14em] text-[#A89B91]">
              <div
                className="inline-flex items-center gap-1.5"
                role="group"
                aria-label="Orbiting 3D menu items"
              >
                {BURGER_SHOWCASE_CATALOG.map((item, idx) => {
                  const active = idx === activeOrbitIdx;
                  return (
                    <button
                      key={`dot-${item.id}`}
                      type="button"
                      aria-label={`Rotate to ${item.name}`}
                      onClick={() => handleRotateToIndex(idx)}
                      className="py-1.5 px-0.5 cursor-pointer"
                    >
                      <span
                        className={`block h-[3px] rounded-full transition-all duration-200 ${
                          active
                            ? 'w-7 bg-[#E86A17]'
                            : 'w-2.5 bg-[#F5EFEA]/25 hover:bg-[#F4B41A]/70'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5">
                <span>
                  {activeOrbitIdx < BURGER_SHOWCASE_CATALOG.length - 1
                    ? 'Scroll to rotate next'
                    : 'Keep scrolling to inspect build'}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[#E86A17]"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </div>

        {/* ============================================================
            ACT III & IV: SELECTED ITEM EXPLODED LAYERS OR 3D HERO BREAKDOWN
            (48%-75% -> First-Person Dive 75%-91%)
           ============================================================ */}
        <div
          ref={explodedStackRef}
          style={{ visibility: 'hidden' }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          {selectedProfile.presentation === 'hero3d' ? (
            <div
              ref={hero3dItemRef}
              style={{ opacity: 0 }}
              className="relative flex flex-col items-center justify-center will-change-transform"
            >
              <img
                src={
                  assets?.burgers[selectedProfile.id] ??
                  FLOATING_BURGER_IMAGES[selectedProfile.id]
                }
                alt={selectedProfile.name}
                referrerPolicy="no-referrer"
                className="h-[min(48vh,430px)] w-auto max-w-[78vw] object-contain select-none drop-shadow-[0_28px_46px_rgba(0,0,0,0.92)]"
                style={
                  !assets?.burgers[selectedProfile.id]
                    ? {
                        maskImage:
                          'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                        WebkitMaskImage:
                          'radial-gradient(ellipse 68% 66% at 50% 50%, black 60%, transparent 100%)',
                      }
                    : undefined
                }
              />
              <div
                aria-hidden="true"
                className="-mt-3 h-6 w-56 rounded-full border border-[#F4B41A]/20 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.92)_0%,rgba(232,106,23,0.16)_56%,rgba(0,0,0,0)_80%)]"
              />
            </div>
          ) : (
            layers.map((layer, idx) => {
              const compositeKey = `${selectedProfile.id}-${layer.key}`;
              const layerSrc = assets?.layers[layer.spriteId];
              const zOrder = 24 - idx;
              const isHighlighted =
                activeAct === 'layers' && hoveredLayerIdx === idx;

              return (
                <div
                  key={compositeKey}
                  ref={(el) => {
                    if (el) {
                      layerElRefs.current[compositeKey] = el;
                    } else {
                      delete layerElRefs.current[compositeKey];
                    }
                  }}
                  style={{
                    zIndex: zOrder,
                    opacity: 0,
                    width: `min(${Math.round(
                      layer.widthScale * 330,
                    )}px, ${Math.round(layer.widthScale * 70)}vw)`,
                  }}
                  className="absolute flex items-center justify-center will-change-transform"
                >
                  {layerSrc && (
                    <img
                      src={layerSrc}
                      alt={layer.name}
                      referrerPolicy="no-referrer"
                      className={`max-h-[13.5vh] w-full object-contain select-none transition-transform duration-200 ${
                        isHighlighted
                          ? 'scale-[1.06] drop-shadow-[0_18px_28px_rgba(232,106,23,0.45)]'
                          : 'drop-shadow-[0_18px_24px_rgba(0,0,0,0.88)]'
                      }`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Act III Editorial Header (Selected Best-Selling Item Identity + Back to All Menu Items) */}
        <div
          ref={explodedHeaderRef}
          style={{ opacity: 0 }}
          className={`absolute top-[74px] left-5 sm:left-10 z-30 max-w-[270px] sm:max-w-[310px] ${
            activeAct === 'layers' ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => onJumpTo('showcase')}
            className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-[#D7CCC4] hover:text-[#F4B41A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E86A17]" aria-hidden="true" />
            <span>Back to Burgers</span>
          </button>
          <p className="font-mono text-[11px] sm:text-xs tabular-nums text-[#E86A17]">
            Burgers · {selectedProfile.tag}
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-4xl leading-[0.94] tracking-[0.05em] text-[#F5EFEA] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            {selectedProfile.name}
          </h2>
          <p className="mt-1 hidden sm:block text-xs leading-snug text-[#C9BEB6] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {selectedProfile.subtitle}
          </p>
        </div>

        {/* Desktop Left/Right Staggered Callouts */}
        <div
          aria-hidden={!calloutsVisible}
          className={`absolute inset-0 z-20 hidden md:block transition-opacity duration-300 ${
            calloutsVisible
              ? 'opacity-100 pointer-events-none'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          {layers.map((layer, idx) => {
            const n = layers.length;
            const u = n > 1 ? idx / (n - 1) : 0.5;
            const isLeft = idx % 2 === 0;
            // Start left callouts cleanly below the top-left Best Selling header so nothing overlaps
            const topPct = isLeft ? lerp(34, 78, u) : lerp(18, 76, u);
            const indexLabel = String(idx + 1).padStart(2, '0');
            const revealThreshold = Math.round((idx / n) * 45) + 12;
            const isVisible =
              calloutsVisible && displaySpreadPct >= revealThreshold;
            const isFocused = idx === focusedIdx;

            return (
              <div
                key={`${selectedProfile.id}-callout-${layer.key}`}
                onMouseEnter={() => setHoveredLayerIdx(idx)}
                onMouseLeave={() => setHoveredLayerIdx(-1)}
                style={{
                  top: `${topPct.toFixed(1)}%`,
                  transform: `translateY(-50%) translateX(${
                    isVisible ? 0 : isLeft ? -18 : 18
                  }px)`,
                  opacity: isVisible ? (isFocused ? 1 : 0.72) : 0,
                }}
                className={`absolute flex items-center gap-3.5 transition-all duration-300 ease-out ${
                  calloutsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                } ${
                  isLeft
                    ? 'left-6 xl:left-14 flex-row text-right'
                    : 'right-28 xl:right-36 flex-row-reverse text-left'
                }`}
              >
                <div className="w-56 xl:w-68">
                  <div
                    className={`flex items-baseline gap-2 ${
                      isLeft ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span
                      className="font-mono text-[11px] tabular-nums"
                      style={{ color: layer.accentColor }}
                    >
                      {indexLabel}
                    </span>
                    <span className="font-display text-lg xl:text-xl tracking-[0.06em] text-[#F5EFEA] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                      {layer.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-snug text-[#D7CCC4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {layer.note}
                  </p>
                </div>

                <div className="flex items-center">
                  <span
                    className="block h-px w-8 xl:w-14 transition-colors duration-300"
                    style={{
                      backgroundColor: isFocused
                        ? layer.accentColor
                        : 'rgba(245, 239, 234, 0.3)',
                    }}
                  />
                  <span
                    className="block h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isFocused
                        ? layer.accentColor
                        : 'rgba(245, 239, 234, 0.5)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Focused Ingredient Readout */}
        <div
          className={`pointer-events-none absolute bottom-6 left-4 right-4 z-20 md:hidden transition-all duration-300 ${
            activeAct === 'layers' && activeMobileLayer
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4'
          }`}
        >
          {activeMobileLayer && (
            <div className="rounded-xl bg-[#140F0C]/95 border border-[#F5EFEA]/12 px-4 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-xl tracking-[0.05em] text-[#F5EFEA]">
                  {activeMobileLayer.name}
                </h3>
                <span
                  className="font-mono text-[11px] tabular-nums"
                  style={{ color: activeMobileLayer.accentColor }}
                >
                  {String(focusedIdx + 1).padStart(2, '0')} /{' '}
                  {String(layers.length).padStart(2, '0')}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#C9BEB6]">
                {activeMobileLayer.note}
              </p>
            </div>
          )}
        </div>

        {/* ============================================================
            ACT IV-A: FIRST-PERSON DIVE TUNNEL OVERLAY (75% - 90%)
           ============================================================ */}
        <div
          ref={diveVignetteRef}
          style={{ opacity: 0 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_center,rgba(232,106,23,0)_24%,rgba(232,106,23,0.16)_65%,rgba(14,10,8,0.85)_100%)]"
        />

        <div
          ref={diveTextRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end pb-14 sm:pb-20 px-6 text-center"
        >
          <p className="font-mono text-xs tracking-[0.2em] text-[#F4B41A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            {divePhrases[divePhraseIndex].kicker}
          </p>
          <h2 className="mt-2 max-w-2xl font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-[0.98] tracking-[0.06em] text-[#F5EFEA] drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)]">
            {divePhrases[divePhraseIndex].title}
          </h2>
        </div>

        {/* ============================================================
            ACT IV-B: SHOP INTERIOR EDITORIAL COPY & CTA (90% - 100%)
           ============================================================ */}
        <div
          ref={shopCopyWrapRef}
          style={{ opacity: 0 }}
          className={`absolute inset-0 z-30 ${
            activeAct === 'shop' ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div
            ref={shopCopyRef}
            style={{ opacity: 0 }}
            className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-[1280px] px-5 sm:px-8 pb-10 sm:pb-14"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-xs font-medium tracking-[0.2em] text-[#F4B41A]">
                  Welcome Inside · 418 Mercer Foundry Alley
                </p>
                <h2 className="mt-2 font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.95] tracking-[0.05em] text-[#F5EFEA] drop-shadow-[0_6px_22px_rgba(0,0,0,0.85)]">
                  PULL UP TO THE LIVE-OAK GRILL
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#E2D8D0] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                  Every patty is smashed to order on seasoned cast iron inches from
                  our butcher-block counter, bathed in warm pendant light and oak
                  smoke.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D7CCC4]">
                  <span>Open Live-Oak Kitchen</span>
                  <span aria-hidden="true">·</span>
                  <span>Butcher-Block Counter</span>
                  <span aria-hidden="true">·</span>
                  <span>Late-Night Service</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            DISCREET RIGHT-EDGE CHAPTER NAVIGATION RAIL (Desktop)
           ============================================================ */}
        <nav
          aria-label="Story chapters"
          className="hidden lg:flex flex-col items-end gap-3.5 absolute right-6 top-1/2 -translate-y-1/2 z-30"
        >
          {CHAPTERS.map((ch) => {
            const isActive =
              ch.id === 'showcase'
                ? activeAct === 'showcase' || activeAct === 'layers'
                : activeAct === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onJumpTo(ch.id)}
                className="group flex items-center gap-2.5 py-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E86A17]"
              >
                <span
                  className={`text-[11px] font-medium tracking-[0.14em] transition-colors ${
                    isActive
                      ? 'text-[#F5EFEA]'
                      : 'text-[#A89B91]/65 group-hover:text-[#F5EFEA]'
                  }`}
                >
                  {ch.label}
                </span>
                <span
                  className={`block h-[2px] transition-all duration-200 ${
                    isActive
                      ? 'w-7 bg-[#E86A17]'
                      : 'w-3.5 bg-[#F5EFEA]/30 group-hover:w-5 group-hover:bg-[#F4B41A]'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}

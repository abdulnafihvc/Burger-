import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AboutSection } from './components/AboutSection';
import { CartDrawer } from './components/CartDrawer';
import {
  CinematicScrollStage,
  type StageAct,
} from './components/CinematicScrollStage';
import {
  Navbar,
  type JumpTarget,
  type NavSection,
} from './components/Navbar';
import { VisitFooter } from './components/VisitFooter';
import {
  MENU_ITEMS,
  type CartEntry,
  type MenuItem,
  type ShowcaseBurgerId,
} from './data/shopData';
import {
  buildTransparentBurgerAssets,
  type ProcessedBurgerAssets,
} from './utils/cutoutProcessor';

gsap.registerPlugin(ScrollTrigger);

const STORAGE_KEY = 'ember_bun_cart_v1';

function loadInitialCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ id: string; quantity: number }>;
    if (!Array.isArray(parsed)) return [];
    const entries: CartEntry[] = [];
    for (const row of parsed) {
      const found = MENU_ITEMS.find((m) => m.id === row.id);
      if (found && typeof row.quantity === 'number' && row.quantity > 0) {
        entries.push({
          item: found,
          quantity: Math.min(20, Math.floor(row.quantity)),
        });
      }
    }
    return entries;
  } catch {
    return [];
  }
}

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [selectedBurgerId, setSelectedBurgerId] =
    useState<ShowcaseBurgerId>('ember-classic');
  const [burgerAssets, setBurgerAssets] =
    useState<ProcessedBurgerAssets | null>(null);
  const [cart, setCart] = useState<CartEntry[]>(() => loadInitialCart());
  const [customerNote, setCustomerNote] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [stageAct, setStageAct] = useState<StageAct>('hero');
  const [belowStageSection, setBelowStageSection] = useState<
    'about' | 'visit' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const inspectLockUntilRef = useRef<number>(0);

  useEffect(() => {
    const checkBelowStageSections = () => {
      const visitEl = document.getElementById('visit');
      const aboutEl = document.getElementById('about');
      const threshold = window.innerHeight * 0.55;

      if (visitEl && visitEl.getBoundingClientRect().top < threshold) {
        setBelowStageSection('visit');
      } else if (aboutEl && aboutEl.getBoundingClientRect().top < threshold) {
        setBelowStageSection('about');
      } else {
        setBelowStageSection(null);
      }
    };
    checkBelowStageSections();
    window.addEventListener('scroll', checkBelowStageSections, { passive: true });
    window.addEventListener('resize', checkBelowStageSections, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkBelowStageSections);
      window.removeEventListener('resize', checkBelowStageSections);
    };
  }, []);

  const activeNavSection: NavSection = belowStageSection
    ? belowStageSection
    : stageAct === 'showcase' || stageAct === 'layers'
      ? 'burgers'
      : stageAct === 'dive' || stageAct === 'shop'
        ? 'shop'
        : 'hero';

  // Build transparent studio cutout sprites progressively (Hero + Plate first, then carousel & layers)
  useEffect(() => {
    let cancelled = false;
    let built: ProcessedBurgerAssets | null = null;

    buildTransparentBurgerAssets(
      (snapshot) => {
        if (cancelled) return;
        built = snapshot;
        setBurgerAssets(snapshot);
      },
      () => cancelled,
    )
      .then((finalAssets) => {
        if (cancelled) {
          finalAssets.dispose();
          return;
        }
        built = finalAssets;
        setBurgerAssets(finalAssets);
      })
      .catch((err) => {
        console.warn('Cutout processing fell back to studio assets:', err);
      });

    return () => {
      cancelled = true;
      built?.dispose();
    };
  }, []);

  // Sync cart to localStorage
  useEffect(() => {
    try {
      const compact = cart.map((c) => ({ id: c.item.id, quantity: c.quantity }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Initialize silky Lenis smooth scrolling integrated with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const lenis = new Lenis({
      duration: prefersReduced ? 0.1 : 1.25,
      easing: (t) => 1 - Math.pow(1 - t, 3.6),
      smoothWheel: !prefersReduced,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const handleScroll = () => ScrollTrigger.update();
    lenis.on('scroll', handleScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', handleScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis scroll when Cart Drawer is open
  useEffect(() => {
    if (isCartOpen) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [isCartOpen]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const handleAddToCart = useCallback(
    (item: MenuItem) => {
      setCart((prev) => {
        const existing = prev.find((e) => e.item.id === item.id);
        if (existing) {
          return prev.map((e) =>
            e.item.id === item.id
              ? { ...e, quantity: Math.min(20, e.quantity + 1) }
              : e,
          );
        }
        return [...prev, { item, quantity: 1 }];
      });
      showToast(`Added ${item.name} to bag`);
    },
    [showToast],
  );

  const handleAddBurgerById = useCallback(
    (burgerId: ShowcaseBurgerId) => {
      const found = MENU_ITEMS.find((m) => m.id === burgerId);
      if (found) {
        handleAddToCart(found);
      }
    },
    [handleAddToCart],
  );

  const handleUpdateQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) =>
          e.item.id === itemId
            ? { ...e, quantity: Math.min(20, e.quantity + delta) }
            : e,
        )
        .filter((e) => e.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((e) => e.item.id !== itemId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const scrollToStageFraction = useCallback((fraction: number, duration = 1.05) => {
    const lenis = lenisRef.current;
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const scrollableRunway = Math.max(
      1,
      stageEl.offsetHeight - window.innerHeight,
    );
    const targetY = stageEl.offsetTop + scrollableRunway * fraction;
    if (lenis) {
      lenis.start();
      lenis.scrollTo(targetY, { duration, force: true });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  const smoothScrollToY = useCallback((y: number, duration = 1.15) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.start();
      lenis.scrollTo(y, { duration, force: true });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }, []);

  // Smooth chapter / section navigation via Lenis
  const handleJumpTo = useCallback(
    (target: JumpTarget) => {
      if (target === 'hero') {
        smoothScrollToY(0);
        return;
      }

      if (
        target === 'showcase' ||
        target === 'layers' ||
        target === 'dive' ||
        target === 'shop'
      ) {
        const fraction =
          target === 'showcase'
            ? 0.22
            : target === 'layers'
              ? 0.735
              : target === 'dive'
                ? 0.865
                : 0.965;
        scrollToStageFraction(fraction, 1.15);
        return;
      }

      const sectionEl = document.getElementById(target);
      if (sectionEl) {
        // Pin #about right at its top edge so 3D Chapter 01 aligns cleanly
        const offset = target === 'about' ? 0 : 56;
        smoothScrollToY(sectionEl.offsetTop - offset);
      }
    },
    [scrollToStageFraction, smoothScrollToY],
  );

  // Sync currently centered orbiting burger during manual scroll without overriding explicit "Open 3D View" clicks
  const handleCarouselSelect = useCallback((burgerId: ShowcaseBurgerId) => {
    if (performance.now() < inspectLockUntilRef.current) return;
    setSelectedBurgerId(burgerId);
  }, []);

  // Select any burger from the 3D carousel and glide straight into its exploded layers
  const handleInspectBurger = useCallback(
    (burgerId: ShowcaseBurgerId) => {
      inspectLockUntilRef.current = performance.now() + 1400;
      setSelectedBurgerId(burgerId);
      handleJumpTo('layers');
    },
    [handleJumpTo],
  );

  const totalItems = cart.reduce((sum, e) => sum + e.quantity, 0);

  return (
    <div className="min-h-screen bg-[#0E0A08] text-[#F5EFEA]">
      <Navbar
        totalItems={totalItems}
        activeSection={activeNavSection}
        onOpenCart={() => setIsCartOpen(true)}
        onJumpTo={handleJumpTo}
      />

      <main>
        {/* Acts I–IV: Hero Drop -> Rotating Burgers -> Selected Breakdown -> Dive & Shop Walk-In */}
        <CinematicScrollStage
          stageRef={stageRef}
          assets={burgerAssets}
          cart={cart}
          selectedBurgerId={selectedBurgerId}
          onSelectBurger={handleCarouselSelect}
          onInspectBurger={handleInspectBurger}
          onAddBurger={handleAddBurgerById}
          onUpdateQty={handleUpdateQty}
          onOpenCart={() => setIsCartOpen(true)}
          onJumpTo={handleJumpTo}
          onJumpToProgress={scrollToStageFraction}
          onActiveActChange={setStageAct}
        />

        {/* 3D Scroll-Driven Editorial Kitchen Story & Craft Standards */}
        <AboutSection onJumpTo={handleJumpTo} onScrollToY={smoothScrollToY} />
      </main>

      {/* Location, Opening Hours, Contact & Direct WhatsApp */}
      <VisitFooter
        cart={cart}
        customerNote={customerNote}
        onJumpTop={() => handleJumpTo('hero')}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Slide-Over Interactive Cart & WhatsApp Order Composer */}
      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        customerNote={customerNote}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onChangeNote={setCustomerNote}
        onBrowseMenu={() => handleJumpTo('showcase')}
      />

      {/* Subtle Non-Blocking Add-to-Bag Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-4 rounded-lg bg-[#18120F] border border-[#E86A17]/40 px-4 py-3 text-sm text-[#F5EFEA] shadow-xl"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setIsCartOpen(true);
            }}
            className="font-semibold text-[#F4B41A] hover:underline whitespace-nowrap cursor-pointer"
          >
            View Bag
          </button>
        </div>
      )}
    </div>
  );
}

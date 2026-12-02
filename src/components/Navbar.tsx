import { useEffect, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SHOP_INFO } from '../data/shopData';

export type JumpTarget =
  | 'hero'
  | 'showcase'
  | 'layers'
  | 'dive'
  | 'shop'
  | 'about'
  | 'visit';

export type NavSection = 'hero' | 'burgers' | 'shop' | 'about' | 'visit';

interface NavbarProps {
  totalItems: number;
  activeSection: NavSection;
  onOpenCart: () => void;
  onJumpTo: (target: JumpTarget) => void;
}

const NAV_ITEMS: Array<{
  id: Exclude<NavSection, 'hero'>;
  index: string;
  label: string;
  target: JumpTarget;
}> = [
  { id: 'burgers', index: '01', label: 'Burgers', target: 'showcase' },
  { id: 'shop', index: '02', label: 'The Shop', target: 'shop' },
  { id: 'about', index: '03', label: 'About', target: 'about' },
  { id: 'visit', index: '04', label: 'Visit', target: 'visit' },
];

export function Navbar({
  totalItems,
  activeSection,
  onOpenCart,
  onJumpTo,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const syncScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 24);

      if (progressBarRef.current) {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const pct = Math.max(0, Math.min(1, y / maxScroll));
        progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'h-[62px] bg-[#0E0A08]/84 backdrop-blur-md border-b border-[#F5EFEA]/10 shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
          : 'h-[70px] bg-gradient-to-b from-[#0E0A08]/92 via-[#0E0A08]/55 to-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8">
        {/* Zone 1: Brand Wordmark with subtle warm ember accent */}
        <button
          type="button"
          onClick={() => onJumpTo('hero')}
          className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E86A17]"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rotate-45 bg-[#E86A17] shadow-[0_0_10px_rgba(232,106,23,0.9)] transition-transform duration-300 group-hover:scale-125 group-hover:bg-[#F4B41A]"
          />
          <span className="font-display text-2xl sm:text-[27px] leading-none tracking-[0.13em] text-[#F5EFEA] group-hover:text-[#F4B41A] transition-colors">
            {SHOP_INFO.brandName}
          </span>
        </button>

        {/* Zone 2: Editorial Single-Line Navigation Links with live active indicator */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-9"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpTo(item.target)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative inline-flex items-baseline gap-2 py-2 text-sm font-medium tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E86A17] ${
                  isActive
                    ? 'text-[#F5EFEA]'
                    : 'text-[#B4A79D] hover:text-[#F5EFEA]'
                }`}
              >
                <span
                  className={`font-mono text-[10px] tabular-nums transition-colors ${
                    isActive
                      ? 'text-[#F4B41A]'
                      : 'text-[#E86A17]/65 group-hover:text-[#F4B41A]'
                  }`}
                >
                  {item.index}
                </span>
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left bg-gradient-to-r from-[#E86A17] to-[#F4B41A] transition-transform duration-300 ${
                    isActive
                      ? 'scale-x-100'
                      : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Compact Mobile Quick Links (< md) */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center gap-3.5 text-xs font-medium tracking-[0.06em]"
        >
          <button
            type="button"
            onClick={() => onJumpTo('showcase')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'burgers'
                ? 'text-[#F4B41A]'
                : 'text-[#C9BEB6] hover:text-[#F5EFEA]'
            }`}
          >
            Burgers
          </button>
          <button
            type="button"
            onClick={() => onJumpTo('about')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'about'
                ? 'text-[#F4B41A]'
                : 'text-[#C9BEB6] hover:text-[#F5EFEA]'
            }`}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onJumpTo('visit')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'visit'
                ? 'text-[#F4B41A]'
                : 'text-[#C9BEB6] hover:text-[#F5EFEA]'
            }`}
          >
            Visit
          </button>
        </nav>

        {/* Zone 3: Elevated Primary Order Bag Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="group inline-flex items-center gap-2 rounded-lg bg-[#E86A17] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#0E0A08] shadow-[0_6px_20px_rgba(232,106,23,0.28)] hover:bg-[#F4B41A] hover:shadow-[0_8px_24px_rgba(244,180,26,0.35)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B41A]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Order Bag</span>
            <span
              className={`inline-flex min-w-[20px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                totalItems > 0
                  ? 'bg-[#0E0A08] text-[#F4B41A]'
                  : 'bg-[#0E0A08]/15 text-[#0E0A08]'
              }`}
            >
              {totalItems}
            </span>
          </button>
        </div>
      </div>

      {/* Hairline Continuous Scroll Progress Filament */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#F5EFEA]/5 overflow-hidden"
      >
        <div
          ref={progressBarRef}
          style={{ transform: 'scaleX(0)' }}
          className="h-full w-full origin-left bg-gradient-to-r from-[#C93326] via-[#E86A17] to-[#F4B41A] will-change-transform"
        />
      </div>
    </header>
  );
}

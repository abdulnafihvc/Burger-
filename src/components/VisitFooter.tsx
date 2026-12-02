import { ArrowUp, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  SHOP_INFO,
  buildWhatsAppOrderText,
  buildWhatsAppUrl,
  type CartEntry,
} from '../data/shopData';

interface VisitFooterProps {
  cart: CartEntry[];
  customerNote: string;
  onJumpTop: () => void;
  onOpenCart: () => void;
}

export function VisitFooter({
  cart,
  customerNote,
  onJumpTop,
  onOpenCart,
}: VisitFooterProps) {
  const directWhatsAppUrl = buildWhatsAppUrl(
    buildWhatsAppOrderText(cart, customerNote),
  );

  return (
    <footer
      id="visit"
      aria-labelledby="visit-heading"
      className="relative z-20 bg-[#120D0A] border-t border-[#F5EFEA]/10"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Location, Contact & WhatsApp Direct Action */}
          <div className="lg:col-span-7">
            <p className="font-mono text-xs tracking-[0.18em] text-[#E86A17]">
              04 · Visit the Foundry
            </p>
            <h2
              id="visit-heading"
              className="mt-2 font-display text-[clamp(2.5rem,4.5vw,3.75rem)] leading-[0.95] tracking-[0.05em] text-[#F5EFEA]"
            >
              FIND US BY THE OAK SMOKE
            </h2>
            <p className="mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-[#A89B91]">
              Walk-in counter seating all day and late-night smash window on Fridays
              and Saturdays. Skip the line by sending your bag ahead on WhatsApp.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F4B41A]">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Location</span>
                </div>
                <p className="text-sm font-medium text-[#F5EFEA]">
                  {SHOP_INFO.addressLine1}
                </p>
                <p className="text-sm text-[#A89B91]">
                  {SHOP_INFO.addressLine2}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F4B41A]">
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Direct Line</span>
                </div>
                <p className="font-mono text-sm tabular-nums text-[#F5EFEA]">
                  {SHOP_INFO.phoneDisplay}
                </p>
                <a
                  href={`mailto:${SHOP_INFO.email}`}
                  className="inline-flex items-center gap-1.5 text-sm text-[#A89B91] hover:text-[#F5EFEA] transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{SHOP_INFO.email}</span>
                </a>
              </div>
            </div>

            {/* Primary WhatsApp Action Row */}
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#E86A17] px-6 py-3 text-sm font-semibold text-[#0E0A08] hover:bg-[#F4B41A] transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B41A]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Order on WhatsApp</span>
              </a>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#18120F] border border-[#F5EFEA]/15 px-5 py-3 text-sm font-medium text-[#F5EFEA] hover:border-[#F4B41A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Edit Bag ({cart.reduce((s, e) => s + e.quantity, 0)})</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Opening Hours Table */}
          <div className="lg:col-span-5 rounded-xl bg-[#18120F] border border-[#F5EFEA]/10 p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F4B41A]">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Opening Hours</span>
            </div>
            <h3 className="mt-2 font-display text-3xl tracking-[0.05em] text-[#F5EFEA]">
              GRILL SCHEDULE
            </h3>

            <dl className="mt-6 divide-y divide-[#F5EFEA]/10">
              {SHOP_INFO.hours.map((row) => (
                <div
                  key={row.days}
                  className="flex items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <dt className="font-medium text-[#F5EFEA]">{row.days}</dt>
                  <dd className="font-mono text-xs sm:text-sm tabular-nums text-[#C9BEB6]">
                    {row.time}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-6 text-xs leading-relaxed text-[#A89B91]">
              Kitchen fires up 15 minutes before doors open. Last smash order taken
              15 minutes prior to close.
            </p>
          </div>
        </div>

        {/* Quiet Copyright & Back to Top Bar */}
        <div className="mt-16 pt-8 border-t border-[#F5EFEA]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A89B91]">
          <p>
            © {new Date().getFullYear()} {SHOP_INFO.brandName}. All rights reserved.
          </p>
          <button
            type="button"
            onClick={onJumpTop}
            className="inline-flex items-center gap-1.5 text-[#A89B91] hover:text-[#F5EFEA] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildWhatsAppOrderText,
  buildWhatsAppUrl,
  type CartEntry,
} from '../data/shopData';

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartEntry[];
  customerNote: string;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onChangeNote: (note: string) => void;
  onBrowseMenu: () => void;
}

export function CartDrawer({
  isOpen,
  cart,
  customerNote,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onChangeNote,
  onBrowseMenu,
}: CartDrawerProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'unavailable'>('idle');
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Move focus into the drawer when opened and close cleanly on Escape
  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const subtotal = cart.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0,
  );
  const totalCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const orderText = buildWhatsAppOrderText(cart, customerNote);
  const whatsappUrl = buildWhatsAppUrl(orderText);

  const handleCopySummary = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(orderText);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2400);
    } catch {
      setCopyStatus('unavailable');
      window.setTimeout(() => setCopyStatus('idle'), 3000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Dimmed Backdrop */}
      <button
        type="button"
        aria-label="Close order bag"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 cursor-default"
      />

      {/* Slide-Over Panel */}
      <div
        data-lenis-prevent
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#140F0C] border-l border-[#F5EFEA]/12 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#F5EFEA]/10 px-6 py-5">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="cart-drawer-title"
              className="font-display text-3xl tracking-[0.05em] text-[#F5EFEA]"
            >
              YOUR ORDER BAG
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A89B91]">
              ({totalCount})
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#A89B91] hover:bg-[#221A15] hover:text-[#F5EFEA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B41A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1E1612] border border-[#F5EFEA]/10 text-[#E86A17]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-display text-2xl tracking-[0.05em] text-[#F5EFEA]">
              YOUR BAG IS EMPTY
            </h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#A89B91]">
              Add smashburgers, paprika fries, or a toasted marshmallow shake to
              build your WhatsApp kitchen order.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBrowseMenu();
              }}
              className="mt-6 rounded-lg bg-[#E86A17] px-5 py-2.5 text-sm font-semibold text-[#0E0A08] hover:bg-[#F4B41A] transition-colors cursor-pointer"
            >
              Browse Burgers
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Itemized List */}
              <ul className="divide-y divide-[#F5EFEA]/10">
                {cart.map(({ item, quantity }) => (
                  <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className={`h-16 w-16 shrink-0 rounded-lg object-cover ${item.objectPosition ?? 'object-center'} bg-[#0E0A08]`}
                    />
                    <div className="flex flex-1 flex-col min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-sm text-[#F5EFEA] truncate">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#A89B91] hover:text-[#C93326] transition-colors p-1 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-md bg-[#0E0A08] border border-[#F5EFEA]/12">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            aria-label={`Decrease ${item.name} quantity`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5EFEA] hover:text-[#E86A17] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-[#F5EFEA]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            aria-label={`Increase ${item.name} quantity`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5EFEA] hover:text-[#F4B41A] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="font-mono text-sm font-semibold tabular-nums text-[#F4B41A]">
                          ${(item.price * quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Kitchen Note */}
              <div className="pt-2">
                <label
                  htmlFor="kitchen-note"
                  className="block text-xs font-medium text-[#C9BEB6]"
                >
                  Kitchen instructions (optional)
                </label>
                <textarea
                  id="kitchen-note"
                  rows={2}
                  value={customerNote}
                  onChange={(e) => onChangeNote(e.target.value)}
                  placeholder="No onions, extra smoky ember sauce, pickup at 7:30 PM..."
                  className="mt-2 w-full rounded-lg bg-[#0E0A08] border border-[#F5EFEA]/15 px-3.5 py-2.5 text-sm text-[#F5EFEA] placeholder:text-[#A89B91]/55 focus:border-[#E86A17] focus:outline-none"
                />
              </div>

              {/* Pre-Filled WhatsApp Message Preview */}
              <div className="rounded-lg bg-[#0E0A08] border border-[#F5EFEA]/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#A89B91]">
                    WhatsApp message preview
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs text-[#A89B91] hover:text-[#C93326] transition-colors cursor-pointer"
                  >
                    Clear bag
                  </button>
                </div>
                <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#D7CCC4]">
                  {orderText}
                </pre>
              </div>
            </div>

            {/* Sticky Checkout Footer */}
            <div className="border-t border-[#F5EFEA]/10 bg-[#18120F] px-6 py-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#A89B91]">Estimated Subtotal</span>
                <span className="font-mono text-xl font-semibold tabular-nums text-[#F5EFEA]">
                  ${subtotal.toFixed(2)}
                </span>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#E86A17] px-5 py-3 text-sm font-semibold text-[#0E0A08] hover:bg-[#F4B41A] transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B41A]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send Order on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopySummary}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#221A15] border border-[#F5EFEA]/12 px-4 py-2.5 text-xs font-medium text-[#F5EFEA] hover:border-[#F4B41A]/50 transition-colors cursor-pointer"
              >
                {copyStatus === 'copied' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#F4B41A]" aria-hidden="true" />
                    <span className="text-[#F4B41A]">Order summary copied</span>
                  </>
                ) : copyStatus === 'unavailable' ? (
                  <span className="text-[#E86A17]">
                    Select &amp; copy message preview above
                  </span>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy order text instead</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

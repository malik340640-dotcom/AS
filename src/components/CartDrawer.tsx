import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatPKR } from '../lib/formatters';
import type { CartItem, PackOption } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onChangePackSize: (cartItemId: string, packOption: PackOption) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onChangePackSize,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose}>
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Shopping Cart"
            className="w-full max-w-md h-full bg-[#120D0A] border-l border-[#F6C177]/15 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F58220]/15 border border-[#F58220]/30 flex items-center justify-center text-[#F58220]">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#FAF5EE]">Your Basket</h2>
                  <p className="text-xs text-[#A99886] tabular-nums">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'} selected
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#FAF5EE] hover:border-[#F58220] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4 space-y-5">
                  <div className="w-20 h-20 rounded-3xl bg-[#1E1612] border border-[#F6C177]/15 flex items-center justify-center text-[#F6C177]/70">
                    <ShoppingBag className="w-9 h-9" />
                  </div>
                  <div className="space-y-2 max-w-xs">
                    <h3 className="font-display text-xl font-semibold text-[#FAF5EE]">
                      Your basket is empty
                    </h3>
                    <p className="text-sm text-[#A99886] leading-relaxed">
                      Explore homemade Finger Fish, Lahori Kababs, Crispy Nuggets, and Sweet Cookies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm hover:brightness-110 transition-all cursor-pointer"
                  >
                    Browse Frozen Menu
                  </button>
                </div>
              ) : (
                items.map((item) => {
                  const lineTotal = item.unitPrice * item.quantity;
                  return (
                    <div
                      key={item.cartItemId}
                      className="glass-card rounded-2xl p-3.5 space-y-3 border border-white/10"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="w-18 h-18 rounded-xl object-cover shrink-0 bg-[#1B130F]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-base font-semibold text-[#FAF5EE] truncate">
                              {item.productName}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.cartItemId)}
                              aria-label={`Remove ${item.productName}`}
                              className="p-1.5 rounded-lg text-[#A99886] hover:text-[#FCA5A5] hover:bg-white/5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="text-xs text-[#A99886] mt-0.5 font-mono-num">
                            {formatPKR(item.unitPrice)} / pack
                          </div>

                          {/* Inline Pack Size Selector */}
                          {item.availablePackOptions.length > 1 ? (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {item.availablePackOptions.map((opt) => {
                                const active = opt.label === item.packSize;
                                return (
                                  <button
                                    key={opt.label}
                                    type="button"
                                    onClick={() => onChangePackSize(item.cartItemId, opt)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[#F58220]/20 border-[#F58220] text-[#FAF5EE]'
                                        : 'bg-white/5 border-white/10 text-[#A99886] hover:text-[#FAF5EE]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="text-xs text-[#F6C177] mt-1">Pack: {item.packSize}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/8">
                        <div className="flex items-center gap-1.5 bg-[#1B130F] border border-white/10 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#FAF5EE] hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-num w-7 text-center text-sm font-semibold text-[#FAF5EE]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#FAF5EE] hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="font-mono-num text-base font-bold text-[#F58220]">
                          {formatPKR(lineTotal)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {items.length > 0 && (
              <div className="p-5 border-t border-white/10 bg-[#17110E] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between text-[#C7B8A6]">
                    <span>Subtotal ({totalCount} items)</span>
                    <span className="font-mono-num text-[#FAF5EE]">{formatPKR(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#C7B8A6]">
                    <span>Delivery (Saddar Cantt &amp; Lahore)</span>
                    <span className="text-xs text-[#F6C177]">Confirmed at dispatch</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                    <span className="font-semibold text-[#FAF5EE]">Estimated Total</span>
                    <span className="font-mono-num text-xl font-bold text-[#F58220]">
                      {formatPKR(subtotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#F58220]/25 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

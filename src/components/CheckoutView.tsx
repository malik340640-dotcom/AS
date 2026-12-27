import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingBag,
  User,
} from 'lucide-react';
import { WHATSAPP_NUMBERS } from '../data/initialCatalog';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatPKR,
  validatePakistanPhone,
} from '../lib/formatters';
import { submitWebsiteOrder } from '../lib/storeService';
import type { CartItem, GuestOrderReceipt } from '../types';

interface CheckoutViewProps {
  items: CartItem[];
  onBackToStore: () => void;
  onOrderConfirmed: (receipt: GuestOrderReceipt) => void;
}

export function CheckoutView({
  items,
  onBackToStore,
  onOrderConfirmed,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedWaId, setSelectedWaId] = useState<string>(WHATSAPP_NUMBERS[0].id);

  const [formErrors, setFormErrors] = useState<{
    customerName?: string;
    phone?: string;
    address?: string;
  }>({});
  const [submitError, setSubmitError] = useState('');
  const [submittingWebsite, setSubmittingWebsite] = useState(false);
  const [whatsappOpenedInfo, setWhatsappOpenedInfo] = useState<string | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const activeWa =
    WHATSAPP_NUMBERS.find((w) => w.id === selectedWaId) || WHATSAPP_NUMBERS[0];

  const validateFields = (): boolean => {
    const errors: { customerName?: string; phone?: string; address?: string } = {};
    if (customerName.trim().length < 2) {
      errors.customerName = 'Please enter your full name (at least 2 characters).';
    }
    const phoneCheck = validatePakistanPhone(phone);
    if (!phoneCheck.valid) {
      errors.phone = phoneCheck.error || 'Enter a valid phone number.';
    }
    if (address.trim().length < 5) {
      errors.address = 'Please enter your complete delivery address in Lahore.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const whatsappMessage = buildWhatsAppOrderMessage({
    customerName: customerName || 'Guest Customer',
    phone: phone || 'Not entered',
    address: address || 'Saddar Cantt, Lahore',
    notes,
    items,
    totalAmount: subtotal,
  });

  const whatsappUrl = buildWhatsAppUrl(activeWa.international, whatsappMessage);

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setSubmitError('');
    if (!validateFields()) {
      e.preventDefault();
      setWhatsappOpenedInfo(null);
      return;
    }
    // Allow native anchor navigation in new tab, and record honest guidance
    setWhatsappOpenedInfo(
      `WhatsApp opened to ${activeWa.display} with your complete order. Please press Send in WhatsApp so our team can confirm your order.`,
    );
  };

  const handleWebsiteOrderSubmit = async () => {
    setSubmitError('');
    setWhatsappOpenedInfo(null);
    if (!validateFields()) return;
    if (items.length === 0 || submittingWebsite) return;

    setSubmittingWebsite(true);
    try {
      const receipt = await submitWebsiteOrder({
        customerName,
        phone,
        address,
        notes,
        items,
        orderChannel: 'website',
      });
      onOrderConfirmed(receipt);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not place your order right now. Please try WhatsApp ordering above.';
      setSubmitError(msg);
    } finally {
      setSubmittingWebsite(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1C1410] border border-[#F6C177]/20 flex items-center justify-center text-[#F6C177]">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#FAF5EE]">Your basket is empty</h2>
        <p className="text-sm text-[#C7B8A6]">Add frozen food items before checking out.</p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm cursor-pointer"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-14 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#C7B8A6] hover:text-[#FAF5EE] hover:bg-white/5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Shopping</span>
        </button>
        <div className="text-xs text-[#F6C177]">Guest Checkout · No Login Required</div>
      </div>

      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF5EE]">
          Complete Your Order
        </h1>
        <p className="text-sm sm:text-base text-[#C7B8A6]">
          Enter your delivery details below, then send directly via WhatsApp or place your order on the website.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery Details & Two Ordering Methods */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Details Form */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#FAF5EE]">
              1. Delivery Details
            </h2>

            <div className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="checkout-name" className="block text-sm font-medium text-[#EDE5DA]">
                  Customer Name <span className="text-[#F58220]">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#A99886] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="checkout-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (formErrors.customerName) setFormErrors({ ...formErrors, customerName: undefined });
                    }}
                    placeholder="e.g. Ayesha Siddiqui"
                    maxLength={100}
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18120F] border border-white/12 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                </div>
                {formErrors.customerName && (
                  <p className="text-xs text-[#FCA5A5]">{formErrors.customerName}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label htmlFor="checkout-phone" className="block text-sm font-medium text-[#EDE5DA]">
                  Phone / WhatsApp Number <span className="text-[#F58220]">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#A99886] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                    }}
                    placeholder="e.g. 0300-1234567"
                    maxLength={25}
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18120F] border border-white/12 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                </div>
                {formErrors.phone && (
                  <p className="text-xs text-[#FCA5A5]">{formErrors.phone}</p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <label htmlFor="checkout-address" className="block text-sm font-medium text-[#EDE5DA]">
                  Complete Delivery Address <span className="text-[#F58220]">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#A99886] absolute left-3.5 top-3.5" />
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (formErrors.address) setFormErrors({ ...formErrors, address: undefined });
                    }}
                    placeholder="House #, Street / Block, Saddar Cantt, Lahore"
                    maxLength={400}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#18120F] border border-white/12 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                </div>
                {formErrors.address && (
                  <p className="text-xs text-[#FCA5A5]">{formErrors.address}</p>
                )}
              </div>

              {/* Optional Notes */}
              <div className="space-y-1.5">
                <label htmlFor="checkout-notes" className="block text-sm font-medium text-[#EDE5DA]">
                  Order Notes <span className="text-xs text-[#A99886]">(Optional)</span>
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred delivery window or special instructions..."
                  maxLength={500}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#18120F] border border-white/12 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                />
              </div>
            </div>
          </div>

          {/* OPTION 1: ORDER DIRECTLY ON WHATSAPP (Primary) */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 border border-[#F58220]/40 bg-gradient-to-br from-[#281A10]/90 to-[#140E0B]/95 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold tracking-wider text-[#F6C177] uppercase">
                  Recommended · Fastest Confirmation
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FAF5EE]">
                  ORDER DIRECTLY ON WHATSAPP
                </h2>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#F58220]/20 border border-[#F58220]/40 flex items-center justify-center text-[#F58220] shrink-0">
                <MessageCircle className="w-6 h-6" />
              </div>
            </div>

            <p className="text-sm text-[#C7B8A6] leading-relaxed">
              Choose an A&amp;S Foods WhatsApp desk below. Your complete order list, pack sizes, and delivery address are pre-filled—just press Send.
            </p>

            {/* Selectable WhatsApp Numbers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WHATSAPP_NUMBERS.map((num) => {
                const selected = num.id === selectedWaId;
                return (
                  <button
                    key={num.id}
                    type="button"
                    onClick={() => setSelectedWaId(num.id)}
                    className={`min-h-[54px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      selected
                        ? 'bg-[#F58220]/18 border-[#F58220] text-[#FAF5EE]'
                        : 'bg-[#17110E] border-white/10 text-[#C7B8A6] hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="font-mono-num text-sm font-bold text-[#FAF5EE]">
                        {num.display}
                      </div>
                      <div className="text-xs text-[#A99886]">{num.label}</div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selected ? 'border-[#F58220]' : 'border-white/25'
                      }`}
                    >
                      {selected && <div className="w-2 h-2 rounded-full bg-[#F58220]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="w-full min-h-[56px] px-6 py-4 rounded-2xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-base flex items-center justify-center gap-3 shadow-xl shadow-[#F58220]/25 hover:brightness-110 active:scale-[0.99] transition-all"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Send Order on WhatsApp ({activeWa.display})</span>
            </a>

            {whatsappOpenedInfo && (
              <div className="p-4 rounded-2xl bg-[#F6C177]/12 border border-[#F6C177]/35 flex items-start gap-3 text-sm text-[#FAF5EE]">
                <CheckCircle2 className="w-5 h-5 text-[#F6C177] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{whatsappOpenedInfo}</p>
              </div>
            )}
          </div>

          {/* OPTION 2: PLACE ORDER ON WEBSITE */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#A99886]">
                Alternative Direct Store Checkout
              </div>
              <h2 className="font-display text-xl font-bold text-[#FAF5EE]">
                PLACE ORDER ON WEBSITE
              </h2>
            </div>

            <p className="text-sm text-[#C7B8A6] leading-relaxed">
              Submit your order directly to our Saddar Cantt store system without creating an account and receive an instant tracking ID.
            </p>

            {submitError && (
              <div className="p-4 rounded-2xl bg-red-950/50 border border-red-400/30 flex items-start gap-3 text-sm text-red-200">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <p>{submitError}</p>
              </div>
            )}

            <button
              type="button"
              disabled={submittingWebsite}
              onClick={handleWebsiteOrderSubmit}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#241A14] border border-[#F6C177]/35 text-[#FAF5EE] font-semibold text-base flex items-center justify-center gap-2.5 hover:bg-[#2F221A] hover:border-[#F58220] disabled:opacity-60 transition-all cursor-pointer"
            >
              {submittingWebsite ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#F58220]" />
                  <span>Submitting Order...</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-5 h-5 text-[#F6C177]" />
                  <span>Place Order on Website · {formatPKR(subtotal)}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-xl font-semibold text-[#FAF5EE]">Order Summary</h2>
            <span className="text-xs font-mono-num text-[#F6C177]">
              {totalCount} {totalCount === 1 ? 'pack' : 'packs'}
            </span>
          </div>

          <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.cartItemId} className="flex items-center gap-3">
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#1B130F]"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#FAF5EE] truncate">
                    {item.productName}
                  </div>
                  <div className="text-xs text-[#A99886]">
                    {item.packSize} · Qty {item.quantity} × {formatPKR(item.unitPrice)}
                  </div>
                </div>
                <div className="font-mono-num text-sm font-semibold text-[#F6C177] shrink-0">
                  {formatPKR(item.unitPrice * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#C7B8A6]">
              <span>Subtotal</span>
              <span className="font-mono-num text-[#FAF5EE]">{formatPKR(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-[#C7B8A6]">
              <span>Payment Method</span>
              <span className="text-[#EDE5DA]">Cash on Delivery</span>
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <span className="text-base font-semibold text-[#FAF5EE]">Total Payable</span>
              <span className="font-mono-num text-2xl font-bold text-[#F58220]">
                {formatPKR(subtotal)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

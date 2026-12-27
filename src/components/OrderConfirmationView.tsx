import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Home, MessageCircle, RefreshCw } from 'lucide-react';
import { WHATSAPP_NUMBERS } from '../data/initialCatalog';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl, formatPKR } from '../lib/formatters';
import { fetchPublicOrderStatus } from '../lib/storeService';
import type { GuestOrderReceipt, OrderStatus } from '../types';

interface OrderConfirmationViewProps {
  receipt: GuestOrderReceipt | null;
  onBackToMenu: () => void;
  onViewAllOrders: () => void;
}

export function OrderConfirmationView({
  receipt,
  onBackToMenu,
  onViewAllOrders,
}: OrderConfirmationViewProps) {
  const [liveStatus, setLiveStatus] = useState<OrderStatus>(receipt?.status || 'New');
  const [refreshing, setRefreshing] = useState(false);

  const refreshStatus = async () => {
    if (!receipt) return;
    setRefreshing(true);
    const publicDoc = await fetchPublicOrderStatus(receipt.orderId);
    if (publicDoc?.status) {
      setLiveStatus(publicDoc.status);
    }
    setRefreshing(false);
  };

  useEffect(() => {
    if (receipt) {
      setLiveStatus(receipt.status);
      void refreshStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt?.orderId]);

  if (!receipt) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#FAF5EE]">No recent order found</h2>
        <button
          type="button"
          onClick={onBackToMenu}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const waMessage = buildWhatsAppOrderMessage({
    orderId: receipt.orderId,
    customerName: receipt.customerName,
    phone: receipt.phone,
    address: receipt.address,
    notes: receipt.notes,
    items: receipt.items.map((it, idx) => ({
      cartItemId: `${it.productId}-${idx}`,
      productId: it.productId,
      productName: it.productName,
      imageUrl: it.imageUrl,
      imagePosition: 'center',
      packSize: it.packSize,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
      availablePackOptions: [{ label: it.packSize, price: it.unitPrice }],
    })),
    totalAmount: receipt.totalAmount,
  });

  const waUrl = buildWhatsAppUrl(WHATSAPP_NUMBERS[0].international, waMessage);

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card rounded-3xl p-6 sm:p-9 space-y-7 border border-[#F6C177]/25"
      >
        {/* Confirmation Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F58220]/18 border border-[#F58220]/40 flex items-center justify-center text-[#F58220]">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold tracking-wider text-[#F6C177] uppercase">
              Order Recorded Successfully
            </div>
            <h1 className="font-display text-3xl font-bold text-[#FAF5EE]">
              Thank You, {receipt.customerName}
            </h1>
            <p className="text-sm text-[#C7B8A6]">
              Our Saddar Cantt kitchen team has received your order.
            </p>
          </div>
        </div>

        {/* Order ID & Live Status Bar */}
        <div className="rounded-2xl bg-[#18120F] border border-white/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#A99886]">Order ID</div>
            <div className="font-mono-num text-lg sm:text-xl font-bold text-[#F6C177]">
              {receipt.orderId}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-[#A99886]">Current Status</div>
              <div className="text-sm font-semibold text-[#F58220]">{liveStatus}</div>
            </div>
            <button
              type="button"
              onClick={refreshStatus}
              aria-label="Refresh order status"
              className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#C7B8A6] hover:text-[#FAF5EE] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Customer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl bg-[#18120F]/70 border border-white/8 p-4 space-y-1">
            <div className="text-xs text-[#A99886]">Customer &amp; Phone</div>
            <div className="font-semibold text-[#FAF5EE]">{receipt.customerName}</div>
            <div className="font-mono-num text-xs text-[#C7B8A6]">{receipt.phone}</div>
          </div>
          <div className="rounded-2xl bg-[#18120F]/70 border border-white/8 p-4 space-y-1">
            <div className="text-xs text-[#A99886]">Delivery Address</div>
            <div className="text-[#EDE5DA] leading-snug">{receipt.address}</div>
            {receipt.notes && (
              <div className="text-xs text-[#A99886] pt-1">Note: {receipt.notes}</div>
            )}
          </div>
        </div>

        {/* Ordered Products */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#FAF5EE]">Ordered Items</h2>
          <div className="divide-y divide-white/8 rounded-2xl bg-[#18120F]/70 border border-white/8">
            {receipt.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-medium text-[#FAF5EE]">{item.productName}</div>
                  <div className="text-xs text-[#A99886]">
                    Pack: {item.packSize} · Qty: {item.quantity} × {formatPKR(item.unitPrice)}
                  </div>
                </div>
                <div className="font-mono-num text-sm font-semibold text-[#F6C177] shrink-0">
                  {formatPKR(item.lineTotal)}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 px-1">
            <span className="text-base font-semibold text-[#FAF5EE]">Total Amount (COD)</span>
            <span className="font-mono-num text-2xl font-bold text-[#F58220]">
              {formatPKR(receipt.totalAmount)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send Copy on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onViewAllOrders}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white/6 border border-white/12 text-[#FAF5EE] font-medium text-sm hover:border-[#F6C177]/40 transition-colors cursor-pointer"
          >
            My Orders
          </button>

          <button
            type="button"
            onClick={onBackToMenu}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white/6 border border-white/12 text-[#FAF5EE] font-medium text-sm inline-flex items-center justify-center gap-2 hover:border-[#F6C177]/40 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Back to Menu</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, Search } from 'lucide-react';
import { formatPKR } from '../lib/formatters';
import { fetchPublicOrderStatus } from '../lib/storeService';
import type { GuestOrderReceipt, OrderStatus, OrderStatusPublic } from '../types';

interface OrdersHistoryViewProps {
  orders: GuestOrderReceipt[];
  onSelectOrder: (order: GuestOrderReceipt) => void;
  onBrowseMenu: () => void;
}

export function OrdersHistoryView({
  orders,
  onSelectOrder,
  onBrowseMenu,
}: OrdersHistoryViewProps) {
  const [statusMap, setStatusMap] = useState<Record<string, OrderStatus>>({});
  const [lookupId, setLookupId] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderStatusPublic | null | 'not-found'>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const syncSavedStatuses = async () => {
    const updates: Record<string, OrderStatus> = {};
    await Promise.all(
      orders.slice(0, 10).map(async (ord) => {
        const res = await fetchPublicOrderStatus(ord.orderId);
        if (res?.status) {
          updates[ord.orderId] = res.status;
        }
      }),
    );
    setStatusMap((prev) => ({ ...prev, ...updates }));
  };

  useEffect(() => {
    if (orders.length > 0) {
      void syncSavedStatuses();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.length]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    setLookingUp(true);
    const result = await fetchPublicOrderStatus(trimmed);
    setLookupResult(result || 'not-found');
    setLookingUp(false);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#FAF5EE]">Your Orders</h1>
          <p className="text-sm text-[#C7B8A6]">
            Track your recent orders or look up any Order ID directly.
          </p>
        </div>

        {orders.length > 0 && (
          <button
            type="button"
            onClick={syncSavedStatuses}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white/6 border border-white/12 text-xs font-medium text-[#FAF5EE] inline-flex items-center gap-2 hover:border-[#F58220] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Status</span>
          </button>
        )}
      </div>

      {/* Direct Order ID Lookup */}
      <form onSubmit={handleLookup} className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
        <label htmlFor="order-lookup" className="block text-xs font-medium text-[#EDE5DA]">
          Check Status by Order ID
        </label>
        <div className="flex gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A99886] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="order-lookup"
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="e.g. AS-261218-ABCD"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#18120F] border border-white/12 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm cursor-pointer shrink-0"
          >
            {lookingUp ? 'Checking...' : 'Track'}
          </button>
        </div>

        {lookupResult === 'not-found' && (
          <p className="text-xs text-[#FCA5A5]">
            No order found with that ID. Please check your Order ID and try again.
          </p>
        )}

        {lookupResult && lookupResult !== 'not-found' && (
          <div className="p-3.5 rounded-xl bg-[#18120F] border border-[#F6C177]/25 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <span className="font-mono-num font-bold text-[#F6C177]">{lookupResult.orderId}</span>
              <span className="text-[#A99886] ml-2">
                ({lookupResult.itemCount} items · {formatPKR(lookupResult.totalAmount)})
              </span>
            </div>
            <span className="font-semibold text-[#F58220]">Status: {lookupResult.status}</span>
          </div>
        )}
      </form>

      {/* Saved Orders List */}
      {orders.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1E1612] border border-white/10 flex items-center justify-center text-[#F6C177]">
            <ClipboardList className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#FAF5EE]">
              No website orders saved on this device yet
            </h2>
            <p className="text-sm text-[#A99886]">
              When you place an order on the website, your receipt and live status appear here.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm cursor-pointer"
          >
            Explore Frozen Menu
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const currentStatus = statusMap[ord.orderId] || ord.status;
            return (
              <button
                key={ord.orderId}
                type="button"
                onClick={() => onSelectOrder({ ...ord, status: currentStatus })}
                className="w-full text-left glass-card rounded-2xl p-5 hover:border-[#F58220]/45 transition-colors cursor-pointer space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono-num text-base font-bold text-[#F6C177]">
                    {ord.orderId}
                  </div>
                  <div className="text-sm font-semibold text-[#F58220]">{currentStatus}</div>
                </div>
                <div className="text-xs text-[#A99886]">
                  {new Date(ord.savedAtIso).toLocaleString()} · {ord.items.length} product line(s) ·{' '}
                  {ord.address}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/8 text-sm">
                  <span className="text-[#C7B8A6] truncate pr-4">
                    {ord.items.map((i) => `${i.productName} (${i.packSize}) ×${i.quantity}`).join(', ')}
                  </span>
                  <span className="font-mono-num font-bold text-[#FAF5EE] shrink-0">
                    {formatPKR(ord.totalAmount)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

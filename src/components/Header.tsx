import { ShoppingBag } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/initialCatalog';
import type { ActiveView } from '../types';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({ activeView, onNavigate, cartCount, onOpenCart }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#F6C177]/12 bg-[#0B0908]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F58220] rounded-lg"
          aria-label="A&S Foods Home"
        >
          <img
            src={BRAND_LOGO_URL}
            alt="A&S Foods Logo"
            referrerPolicy="no-referrer"
            className="h-10 w-auto object-contain rounded-lg bg-white/95 p-0.5 shadow-sm"
          />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FAF5EE] whitespace-nowrap shrink-0">
            A&amp;S Foods
          </span>
        </button>

        {/* Zone 2: Desktop Concise Nav Links (4 links, single-line) */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#C7B8A6]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home', 'catalog')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#FAF5EE] ${
              activeView === 'home' ? 'text-[#F6C177]' : ''
            }`}
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => onNavigate('offers')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#FAF5EE] ${
              activeView === 'offers' ? 'text-[#F6C177]' : ''
            }`}
          >
            Special Offers
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#FAF5EE] ${
              activeView === 'orders' ? 'text-[#F6C177]' : ''
            }`}
          >
            My Orders
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'contact')}
            className="whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#FAF5EE]"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Single Primary Action (Cart) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-semibold text-sm shadow-lg shadow-[#F58220]/20 hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Cart</span>
            <span className="font-mono-num text-xs font-bold px-1.5 py-0.5 rounded-md bg-[#0B0908]/20 text-[#0B0908]">
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

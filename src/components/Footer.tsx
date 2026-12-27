import { Lock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BRAND_LOGO_URL, WHATSAPP_NUMBERS } from '../data/initialCatalog';
import type { ActiveView } from '../types';

interface FooterProps {
  onNavigate: (view: ActiveView, sectionId?: string) => void;
  onOpenAdminLogin: () => void;
}

export function Footer({ onNavigate, onOpenAdminLogin }: FooterProps) {
  return (
    <footer className="border-t border-[#F6C177]/12 bg-[#090706] pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt="A&S Foods Logo"
              referrerPolicy="no-referrer"
              className="h-14 w-auto object-contain rounded-xl bg-white/95 p-1 shadow-md"
            />
            <div>
              <div className="font-display text-xl font-bold text-[#FAF5EE]">A&amp;S Foods</div>
              <div className="text-xs text-[#F6C177]">
                100% Homemade Frozen Delicacies
              </div>
            </div>
          </div>

          <p className="text-sm text-[#A99886] leading-relaxed max-w-sm">
            Premium Quality · Affordable Price · Delicious Taste. Crafted fresh in small batches and flash-frozen for households across Lahore.
          </p>

          <div className="flex items-start gap-2 text-sm text-[#C7B8A6]">
            <MapPin className="w-4 h-4 text-[#F58220] shrink-0 mt-0.5" />
            <span>Saddar Cantt, Lahore, Pakistan</span>
          </div>
        </div>

        {/* Navigation Column */}
        <div className="md:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-[#FAF5EE]">Quick Links</h3>
          <ul className="space-y-2.5 text-sm text-[#A99886]">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('home', 'catalog')}
                className="hover:text-[#F6C177] transition-colors cursor-pointer"
              >
                Full Menu
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('offers')}
                className="hover:text-[#F6C177] transition-colors cursor-pointer"
              >
                Special Offers
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="hover:text-[#F6C177] transition-colors cursor-pointer"
              >
                Track Orders
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('favorites')}
                className="hover:text-[#F6C177] transition-colors cursor-pointer"
              >
                Saved Favorites
              </button>
            </li>
          </ul>
        </div>

        {/* WhatsApp & Contact Column */}
        <div className="md:col-span-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#FAF5EE]">WhatsApp Order Desks</h3>
          <div className="space-y-2.5">
            {WHATSAPP_NUMBERS.map((num) => (
              <a
                key={num.id}
                href={`https://wa.me/${num.international}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#140F0C] border border-white/8 hover:border-[#F58220]/45 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#F58220]" />
                  <span className="font-mono-num text-sm font-semibold text-[#FAF5EE]">
                    {num.display}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-[#F6C177]">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Chat</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Legal & Admin Entry Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 border-t border-white/8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8E7F70]">
        <div>
          &copy; {new Date().getFullYear()} A&amp;S Foods · Saddar Cantt, Lahore. All rights reserved.
        </div>

        <button
          type="button"
          onClick={onOpenAdminLogin}
          aria-label="Open Admin Login"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[#A99886] hover:text-[#F6C177] hover:bg-white/5 transition-colors cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Admin</span>
        </button>
      </div>
    </footer>
  );
}

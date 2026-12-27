import { ClipboardList, Heart, Home, Tag } from 'lucide-react';
import type { ActiveView } from '../types';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  favoritesCount: number;
  ordersCount: number;
}

export function MobileBottomNav({
  activeView,
  onNavigate,
  favoritesCount,
  ordersCount,
}: MobileBottomNavProps) {
  const tabs: { id: ActiveView; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'offers', label: 'Offers', icon: Tag },
    { id: 'orders', label: 'Orders', icon: ClipboardList, count: ordersCount },
    { id: 'favorites', label: 'Favorites', icon: Heart, count: favoritesCount },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#F6C177]/15 bg-[#0F0B09]/92 backdrop-blur-xl"
    >
      <div className="grid grid-cols-4 h-14">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#F58220]' : 'text-[#A99886] hover:text-[#FAF5EE]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive && tab.id === 'favorites' ? 'fill-[#F58220]' : ''}`} />
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#F58220] text-[#0B0908] text-[10px] font-bold flex items-center justify-center">
                    {tab.count}
                  </span>
                )}
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

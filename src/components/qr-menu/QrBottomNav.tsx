import React from 'react';
import { Heart, Home, ShoppingBag, User } from 'lucide-react';

export type QrBottomTab = 'home' | 'order' | 'saved' | 'profile';

export interface QrBottomNavProps {
  activeTab: QrBottomTab;
  cartCount: number;
  onChange: (tab: QrBottomTab) => void;
}

export const QrBottomNav: React.FC<QrBottomNavProps> = ({ activeTab, cartCount, onChange }) => {
  const tabs: { id: QrBottomTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'order', label: 'My Order', icon: ShoppingBag },
    { id: 'saved', label: 'Saved', icon: Heart },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none">
      <div className="w-full max-w-md bg-white rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)] border-t border-gray-100 px-2 py-2.5 grid grid-cols-4 pointer-events-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition ${
                active ? 'text-[#EA6A32]' : 'text-[#8E8E93] hover:text-[#1A1A1A]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active && t.id === 'home' ? 'fill-[#EA6A32]/15' : ''}`} />
                {t.id === 'order' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EA6A32] text-white text-[10px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

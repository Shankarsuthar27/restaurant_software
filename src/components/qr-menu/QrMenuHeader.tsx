import React from 'react';
import { Bell, Heart, MapPin } from 'lucide-react';

export interface QrMenuHeaderProps {
  locationText: string;
  savedCount: number;
  hasActiveOrder: boolean;
  onOpenSaved: () => void;
  onOpenNotifications: () => void;
}

export const QrMenuHeader: React.FC<QrMenuHeaderProps> = ({
  locationText,
  savedCount,
  hasActiveOrder,
  onOpenSaved,
  onOpenNotifications,
}) => (
  <header className="flex items-center justify-between pt-4 pb-3 px-4 bg-[#F8F9FA]">
    <div className="flex items-center gap-1.5 min-w-0">
      <MapPin className="w-4 h-4 text-[#8E8E93] shrink-0" />
      <span className="text-[13px] font-medium text-[#8E8E93] truncate">{locationText}</span>
    </div>
    <div className="flex items-center gap-4 shrink-0">
      <button
        type="button"
        onClick={onOpenSaved}
        aria-label="Saved items"
        className="relative p-1 text-[#1A1A1A] hover:text-[#EA6A32] transition cursor-pointer"
      >
        <Heart className="w-5 h-5" />
        {savedCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#EA6A32]" />
        )}
      </button>
      <button
        type="button"
        onClick={onOpenNotifications}
        aria-label="Order status notifications"
        className="relative p-1 text-[#1A1A1A] hover:text-[#EA6A32] transition cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {hasActiveOrder && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#EA6A32] animate-pulse" />
        )}
      </button>
    </div>
  </header>
);

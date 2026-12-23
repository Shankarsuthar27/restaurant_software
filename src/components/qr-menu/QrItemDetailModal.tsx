import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Clock, Flame, Heart, Minus, Plus, Star } from 'lucide-react';
import type { QrMenuItem } from './types';

export interface QrItemDetailModalProps {
  item: QrMenuItem | null;
  subtitle: string;
  initialQty: number;
  initialNotes?: string;
  isSaved: boolean;
  onToggleSave: (itemId: string) => void;
  onClose: () => void;
  onConfirm: (item: QrMenuItem, qty: number, notes: string) => void;
}

export const QrItemDetailModal: React.FC<QrItemDetailModalProps> = ({
  item,
  subtitle,
  initialQty,
  initialNotes = '',
  isSaved,
  onToggleSave,
  onClose,
  onConfirm,
}) => {
  const [qty, setQty] = useState(Math.max(1, initialQty));
  const [showCustomize, setShowCustomize] = useState(false);
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    if (item) {
      setQty(Math.max(1, initialQty));
      setNotes(initialNotes);
      setShowCustomize(Boolean(initialNotes));
    }
  }, [item, initialQty, initialNotes]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-center overflow-y-auto">
      <div className="w-full max-w-md min-h-screen bg-white flex flex-col">
        {/* Top Half: Hero Image over dark-to-light gradient */}
        <div className="relative h-[45vh] w-full shrink-0 bg-slate-900">
          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/25" />

          <div className="absolute top-4 inset-x-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to menu"
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-xs text-[#1A1A1A] flex items-center justify-center shadow-md cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              aria-label="Toggle favorite"
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-xs text-[#1A1A1A] flex items-center justify-center shadow-md cursor-pointer"
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'text-[#EA6A32] fill-[#EA6A32]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bottom Half: White sheet with rounded-t-3xl -mt-6 */}
        <div className="relative flex-1 rounded-t-3xl -mt-6 bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Header Row */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold text-[#1A1A1A] leading-tight">{item.name}</h1>
                <p className="text-xs text-[#8E8E93] mt-1">{subtitle}</p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 pt-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-[#1A1A1A] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-base font-bold text-[#1A1A1A] min-w-[18px] text-center">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-8 h-8 rounded-full bg-[#0F0F0F] text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stats Row (3 evenly spaced with vertical dividers) */}
            <div className="grid grid-cols-3 py-3 border-y border-gray-100 text-center">
              <div className="border-r border-gray-200 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1A1A1A]">
                <Star className="w-4 h-4 text-[#F5B400] fill-[#F5B400]" />
                <span>{item.rating.toFixed(1)}</span>
              </div>
              <div className="border-r border-gray-200 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1A1A1A]">
                <Clock className="w-4 h-4 text-[#EA6A32]" />
                <span>{item.prepTime}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1A1A1A]">
                <Flame className="w-4 h-4 text-[#EA6A32]" />
                <span>{item.calories}</span>
              </div>
            </div>

            {/* Nutrition & Description */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#8E8E93]">{item.macros}</p>
              <p className="text-sm text-[#8E8E93] leading-relaxed line-clamp-3">
                {item.description || 'Prepared fresh to order using house-ground spices and seasonal ingredients.'}
              </p>
            </div>

            {/* Customize > Link */}
            <div>
              <button
                type="button"
                onClick={() => setShowCustomize((s) => !s)}
                className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#EA6A32] hover:underline cursor-pointer"
              >
                <span>Customize</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {showCustomize && (
                <div className="mt-2.5">
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Cooking instructions (e.g. Less spicy, Jain prep, extra sauce)"
                    className="w-full h-10 px-3 text-xs rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-[#1A1A1A] focus:outline-none focus:border-[#EA6A32]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Add to Order Footer CTA */}
          <button
            type="button"
            onClick={() => {
              onConfirm(item, qty, notes);
              onClose();
            }}
            className="w-full h-12 rounded-2xl bg-[#0F0F0F] text-white font-semibold text-sm flex items-center justify-between px-5 shadow-md active:scale-[0.99] transition cursor-pointer"
          >
            <span>Add to Order</span>
            <span className="font-mono">₹{(item.price * qty).toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

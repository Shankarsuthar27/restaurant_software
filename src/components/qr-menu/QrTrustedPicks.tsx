import React from 'react';
import { Clock, Minus, Plus, Star } from 'lucide-react';
import type { QrCartEntry, QrMenuItem } from './types';

export interface QrTrustedPicksProps {
  items: QrMenuItem[];
  cart: QrCartEntry[];
  onViewAll: () => void;
  onSelectItem: (item: QrMenuItem) => void;
  onAdd: (item: QrMenuItem) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
}

export const QrTrustedPicks: React.FC<QrTrustedPicksProps> = ({
  items,
  cart,
  onViewAll,
  onSelectItem,
  onAdd,
  onUpdateQty,
}) => {
  if (items.length === 0) return null;

  return (
    <section className="px-4 pb-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[17px] font-bold text-[#1A1A1A]">Your trusted picks</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-[#EA6A32] hover:underline cursor-pointer"
        >
          View all
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {items.slice(0, 4).map((item) => {
          const inCart = cart.find((c) => c.itemId === item.id);
          return (
            <div
              key={item.id}
              onClick={() => onSelectItem(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectItem(item);
                }
              }}
              className="bg-white rounded-2xl border border-[#F0F0F0] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3 flex flex-col justify-between cursor-pointer active:scale-[0.99] transition"
            >
              {/* Top-right rating */}
              <div className="flex justify-end items-center gap-1 mb-1">
                <Star className="w-3.5 h-3.5 text-[#F5B400] fill-[#F5B400]" />
                <span className="text-xs font-semibold text-[#1A1A1A]">{item.rating.toFixed(1)}</span>
              </div>

              {/* Center dish image */}
              <div className="h-24 flex items-center justify-center mb-2.5 overflow-hidden rounded-xl bg-[#F8F9FA]">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-24 w-full object-cover"
                />
              </div>

              {/* Title + Subtitle + Meta */}
              <div>
                <h3 className="text-sm font-bold text-[#1A1A1A] truncate">{item.name}</h3>
                <p className="text-xs text-[#8E8E93] truncate mt-0.5">{item.categoryName}</p>
                <div className="flex items-center gap-1 text-[11px] text-[#8E8E93] mt-1.5">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{item.prepTime}</span>
                  <span>|</span>
                  <span>{item.calories}</span>
                </div>
              </div>

              {/* Bottom price & circular + / stepper */}
              <div className="flex items-center justify-between mt-3">
                <span className="text-sm font-bold text-[#1A1A1A] font-mono">₹{item.price.toFixed(2)}</span>
                {inCart ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 bg-[#0F0F0F] text-white rounded-full px-1.5 py-1"
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      aria-label="Decrease quantity"
                      className="w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold min-w-[14px] text-center">{inCart.qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      aria-label="Increase quantity"
                      className="w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Add ${item.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdd(item);
                    }}
                    className="w-8 h-8 rounded-full bg-[#0F0F0F] text-white flex items-center justify-center shadow-xs hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

import React from 'react';
import { MapPin, Minus, Plus, Star } from 'lucide-react';
import type { QrCartEntry, QrMenuItem } from './types';

export interface QrRecommendedListProps {
  items: QrMenuItem[];
  cart: QrCartEntry[];
  restaurantName: string;
  onSelectItem: (item: QrMenuItem) => void;
  onAdd: (item: QrMenuItem) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
}

export const QrRecommendedList: React.FC<QrRecommendedListProps> = ({
  items,
  cart,
  restaurantName,
  onSelectItem,
  onAdd,
  onUpdateQty,
}) => {
  if (items.length === 0) return null;

  return (
    <section className="px-4 pb-5">
      <h2 className="text-[17px] font-bold text-[#1A1A1A] mb-3">Recommended</h2>

      <div className="space-y-3">
        {items.map((item) => {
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
              className="bg-white rounded-2xl border border-[#F0F0F0] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3 flex gap-3 cursor-pointer active:scale-[0.99] transition"
            >
              {/* Left thumbnail with Bestseller badge */}
              <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-[#F8F9FA]">
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                {item.isBestseller && (
                  <span className="absolute top-1.5 left-1.5 bg-[#EA6A32] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
                    Bestseller
                  </span>
                )}
              </div>

              {/* Right info */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1A1A1A] truncate">{item.name}</h3>
                    <span className="inline-flex items-center gap-1 bg-[#FFF8E1] px-2 py-0.5 rounded-full text-xs font-semibold text-[#1A1A1A] shrink-0">
                      <Star className="w-3 h-3 text-[#F5B400] fill-[#F5B400]" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8E93] truncate mt-0.5">{item.categoryName}</p>
                  <div className="flex items-center gap-1 text-[11px] text-[#8E8E93] mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{restaurantName}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1.5">
                  <span className="text-sm font-bold text-[#1A1A1A] font-mono">₹{item.price.toFixed(2)}</span>
                  {inCart ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2 bg-[#0F0F0F] text-white rounded-full px-2.5 py-1"
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label="Decrease quantity"
                        className="cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold min-w-[14px] text-center">{inCart.qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label="Increase quantity"
                        className="cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdd(item);
                      }}
                      className="bg-[#0F0F0F] text-white text-xs font-medium px-4 py-1.5 rounded-full hover:opacity-90 cursor-pointer"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

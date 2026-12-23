import React from 'react';
import { ArrowLeft, Minus, Plus, Star } from 'lucide-react';
import type { QrCartEntry, QrCategory, QrMenuItem } from './types';

export interface QrFullMenuListProps {
  title?: string;
  items: QrMenuItem[];
  categories: QrCategory[];
  selectedCat: string;
  dietFilter: 'all' | 'veg' | 'non_veg';
  cart: QrCartEntry[];
  onSelectCat: (catId: string) => void;
  onSelectDiet: (diet: 'all' | 'veg' | 'non_veg') => void;
  onBack: () => void;
  onSelectItem: (item: QrMenuItem) => void;
  onAdd: (item: QrMenuItem) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
}

export const QrFullMenuList: React.FC<QrFullMenuListProps> = ({
  title = 'Full Menu',
  items,
  categories,
  selectedCat,
  dietFilter,
  cart,
  onSelectCat,
  onSelectDiet,
  onBack,
  onSelectItem,
  onAdd,
  onUpdateQty,
}) => (
  <section className="px-4 pb-6 space-y-3">
    <div className="flex items-center justify-between pt-2">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="w-8 h-8 rounded-full bg-white border border-[#F0F0F0] shadow-xs flex items-center justify-center text-[#1A1A1A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="text-[17px] font-bold text-[#1A1A1A]">{title}</h2>
      </div>

      {/* Veg / Non-Veg pill filter */}
      <div className="inline-flex rounded-full bg-white border border-[#F0F0F0] p-0.5 text-[11px] font-semibold">
        {([
          { id: 'all', label: 'All' },
          { id: 'veg', label: 'Veg' },
          { id: 'non_veg', label: 'Non-Veg' },
        ] as const).map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onSelectDiet(d.id)}
            className={`px-2.5 py-1 rounded-full cursor-pointer transition ${
              dietFilter === d.id ? 'bg-[#0F0F0F] text-white' : 'text-[#8E8E93]'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>

    {/* Category Pills */}
    {categories.length > 0 && (
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectCat('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
            selectedCat === 'all' ? 'bg-[#EA6A32] text-white' : 'bg-white border border-[#F0F0F0] text-[#1A1A1A]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCat(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
              selectedCat === cat.id ? 'bg-[#EA6A32] text-white' : 'bg-white border border-[#F0F0F0] text-[#1A1A1A]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>
    )}

    {items.length === 0 ? (
      <div className="bg-white rounded-2xl border border-[#F0F0F0] p-8 text-center text-xs text-[#8E8E93]">
        No dishes found matching your filter.
      </div>
    ) : (
      <div className="space-y-3">
        {items.map((item) => {
          const inCart = cart.find((c) => c.itemId === item.id);
          const isVeg = item.dietType === 'veg';
          const isNonVeg = item.dietType === 'non_veg';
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
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-24 h-24 rounded-xl object-cover shrink-0 bg-[#F8F9FA]"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="space-y-1">
                  {/* Top row: Title + Veg/Non-Veg indicator */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1A1A1A] truncate">{item.name}</h3>
                    <span
                      title={item.dietType.replace('_', ' ')}
                      className={`inline-flex items-center justify-center w-4 h-4 border rounded-[3px] shrink-0 ${
                        isVeg ? 'border-emerald-700' : isNonVeg ? 'border-rose-700' : 'border-amber-600'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isVeg ? 'bg-emerald-700' : isNonVeg ? 'bg-rose-700' : 'bg-amber-600'
                        }`}
                      />
                    </span>
                  </div>

                  {/* Single-line description */}
                  <p className="text-xs text-[#8E8E93] line-clamp-1">{item.description || item.categoryName}</p>

                  {/* Rating row */}
                  <div className="flex items-center gap-1 text-xs text-[#8E8E93]">
                    <Star className="w-3.5 h-3.5 text-[#F5B400] fill-[#F5B400]" />
                    <span className="font-medium text-[#1A1A1A]">{item.rating.toFixed(1)}</span>
                    <span>({item.reviewCount})</span>
                  </div>
                </div>

                {/* Bottom row: Price + Add pill */}
                <div className="flex items-center justify-between pt-1">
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
    )}
  </section>
);

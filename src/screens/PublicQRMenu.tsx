import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import { db } from '../firebase/config';

interface PublicMenuItem {
  id: string;
  itemName: string;
  menuHeadId: string;
  pricePos: number;
  itemType: 'veg' | 'non_veg' | 'egg' | 'other';
  description?: string;
  imageUrl?: string;
  inStock?: boolean;
  isActive?: boolean;
  isAvailable?: boolean;
  variations?: { id: string; name: string; pricePos: number; isDefault?: boolean }[];
}

interface PublicCategory {
  id: string;
  name: string;
  sortOrder?: number;
  isActive?: boolean;
}

interface QrCartItem {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  notes: string;
  dietType: 'veg' | 'non_veg' | 'egg' | 'other';
}

interface TrackedQrOrder {
  id: string;
  status: 'pending_approval' | 'accepted' | 'preparing' | 'served' | 'cancelled';
  tableNumber: string;
  customerName?: string;
  totalAmount: number;
  rejectionReason?: string;
  items: { itemId: string; name: string; qty: number; price: number; notes?: string }[];
}

export interface PublicQRMenuProps {
  restaurantId: string;
  tableNumber: string;
}

export const PublicQRMenu: React.FC<PublicQRMenuProps> = ({ restaurantId, tableNumber }) => {
  const cartKey = `qr_cart_${restaurantId}_${tableNumber}`;
  const activeOrderKey = `qr_active_order_${restaurantId}_${tableNumber}`;

  const [restaurantName, setRestaurantName] = useState('Restaurant Menu');
  const [restaurantTagline, setRestaurantTagline] = useState('Freshly prepared to order');
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [items, setItems] = useState<PublicMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg'>('all');

  // Cart & Checkout
  const [cart, setCart] = useState<QrCartItem[]>(() => {
    try {
      const raw = localStorage.getItem(cartKey);
      return raw ? (JSON.parse(raw) as QrCartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Live Order Status Tracker
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(activeOrderKey);
    } catch {
      return null;
    }
  });
  const [trackedOrder, setTrackedOrder] = useState<TrackedQrOrder | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, cartKey]);

  // Real-time Firestore listeners for Restaurant, Categories, and Available Menu Items
  useEffect(() => {
    setLoading(true);
    setLoadError('');

    const unsubProp = onSnapshot(
      doc(db, 'properties', restaurantId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setRestaurantName(data.name || data.restaurantName || 'Restaurant Menu');
          setRestaurantTagline(data.tagline || 'Freshly prepared to order');
        }
      },
      () => {
        // Fallback title remains
      }
    );

    const unsubCats = onSnapshot(
      collection(db, 'properties', restaurantId, 'menuCategories'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<PublicCategory, 'id'>), id: d.id }))
          .filter((c) => c.isActive !== false)
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        setCategories(list);
      },
      () => {}
    );

    const unsubItems = onSnapshot(
      collection(db, 'properties', restaurantId, 'menuItems'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const price =
              typeof raw.pricePos === 'number'
                ? raw.pricePos
                : typeof raw.price === 'number'
                ? raw.price
                : 0;
            const variations = Array.isArray(raw.variations)
              ? (raw.variations as PublicMenuItem['variations'])
              : undefined;
            const resolvedPrice =
              price > 0
                ? price
                : variations?.find((v) => v.isDefault)?.pricePos ?? variations?.[0]?.pricePos ?? 0;

            return {
              id: d.id,
              itemName: String(raw.itemName || raw.name || 'Dish'),
              menuHeadId: String(raw.menuHeadId || raw.categoryId || ''),
              pricePos: resolvedPrice,
              itemType: (raw.itemType || raw.dietaryType || 'veg') as PublicMenuItem['itemType'],
              description: typeof raw.description === 'string' ? raw.description : '',
              imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
              inStock: raw.inStock !== false,
              isActive: raw.isActive !== false,
              isAvailable: raw.isAvailable !== false,
              variations,
            };
          })
          .filter((item) => item.inStock !== false && item.isActive !== false && item.isAvailable !== false);

        setItems(list);
        setLoading(false);
      },
      (err) => {
        setLoadError(err.message || 'Unable to load menu. Please ask staff for assistance.');
        setLoading(false);
      }
    );

    return () => {
      unsubProp();
      unsubCats();
      unsubItems();
    };
  }, [restaurantId]);

  // Live listener on submitted order status
  useEffect(() => {
    if (!trackedOrderId) {
      setTrackedOrder(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'orders', trackedOrderId),
      (snap) => {
        if (snap.exists()) {
          setTrackedOrder({ id: snap.id, ...(snap.data() as Omit<TrackedQrOrder, 'id'>) });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [trackedOrderId]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCat !== 'all' && item.menuHeadId !== selectedCat) return false;
      if (dietFilter === 'veg' && item.itemType !== 'veg') return false;
      if (dietFilter === 'non_veg' && item.itemType !== 'non_veg') return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          item.itemName.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCat, dietFilter, search]);

  const addToCart = (item: PublicMenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.itemName,
          price: item.pricePos,
          qty: 1,
          notes: '',
          dietType: item.itemType,
        },
      ];
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const updateItemNote = (itemId: string, notes: string) => {
    setCart((prev) => prev.map((c) => (c.itemId === itemId ? { ...c, notes } : c)));
  };

  const totalItems = cart.reduce((s, c) => s + c.qty, 0);
  const totalAmount = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        restaurantId,
        tableNumber,
        source: 'table_qr',
        status: 'pending_approval',
        customerName: customerName.trim() || `Table ${tableNumber} Guest`,
        customerPhone: customerPhone.trim(),
        items: cart.map((c) => ({
          itemId: c.itemId,
          name: c.name,
          qty: c.qty,
          price: c.price,
          notes: c.notes.trim(),
        })),
        totalAmount,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'orders'), payload);
      localStorage.setItem(activeOrderKey, docRef.id);
      setTrackedOrderId(docRef.id);
      setCart([]);
      setDrawerOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit order. Please try again or call a waiter.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startNewOrder = () => {
    localStorage.removeItem(activeOrderKey);
    setTrackedOrderId(null);
    setTrackedOrder(null);
  };

  // --- Order Status Tracker View ---
  if (trackedOrderId && trackedOrder) {
    const steps = [
      { key: 'pending_approval', label: 'Waiting for restaurant confirmation', icon: Clock },
      { key: 'accepted', label: 'Order accepted & sent to kitchen', icon: ChefHat },
      { key: 'preparing', label: 'Kitchen is preparing your dishes', icon: Sparkles },
      { key: 'served', label: 'Served to your table', icon: CheckCircle2 },
    ];
    const currentStepIdx =
      trackedOrder.status === 'served'
        ? 3
        : trackedOrder.status === 'preparing'
        ? 2
        : trackedOrder.status === 'accepted'
        ? 1
        : 0;

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#1e3a8a] text-white px-4 py-3.5 shadow-md flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold leading-tight">{restaurantName}</h1>
            <p className="text-[11px] text-white/80">Live Order Tracker</p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            Table {tableNumber}
          </span>
        </header>

        <main className="flex-1 max-w-lg w-full mx-auto p-4 space-y-4">
          {trackedOrder.status === 'cancelled' ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center space-y-2">
              <XCircle className="w-10 h-10 text-rose-600 mx-auto" />
              <h2 className="text-base font-bold text-rose-900">Order Could Not Be Accepted</h2>
              <p className="text-xs text-rose-700">
                {trackedOrder.rejectionReason || 'Please check with your server or place a fresh order.'}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order Status</div>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5 capitalize">
                    {trackedOrder.status === 'pending_approval'
                      ? 'Waiting for Confirmation'
                      : trackedOrder.status === 'accepted'
                      ? 'Accepted by Kitchen'
                      : trackedOrder.status}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {steps.map((s, idx) => {
                  const Icon = s.icon;
                  const done = idx <= currentStepIdx;
                  const active = idx === currentStepIdx;
                  return (
                    <div key={s.key} className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          done ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-400'
                        } ${active ? 'ring-4 ring-indigo-100' : ''}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className={`text-xs font-medium ${done ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                        {s.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Items</h3>
            <div className="divide-y divide-slate-100 text-sm">
              {trackedOrder.items.map((it, i) => (
                <div key={i} className="py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {it.qty}× {it.name}
                    </div>
                    {it.notes && <div className="text-xs text-slate-500 italic">Note: {it.notes}</div>}
                  </div>
                  <span className="font-mono font-semibold text-slate-900">₹{(it.price * it.qty).toFixed(0)}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold">
              <span>Estimated Total (excl. taxes)</span>
              <span className="font-mono text-[#1e3a8a]">₹{trackedOrder.totalAmount.toFixed(0)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={startNewOrder}
            className="w-full h-12 rounded-xl bg-[#1e3a8a] text-white font-semibold text-sm shadow-md active:scale-[0.99] transition cursor-pointer"
          >
            + Order More Items
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Sticky Mobile Header */}
      <header className="sticky top-0 z-20 bg-[#1e3a8a] text-white px-4 py-3 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-base font-bold truncate flex items-center gap-1.5">
              <UtensilsCrossed className="w-4 h-4 shrink-0" />
              {restaurantName}
            </h1>
            <p className="text-[11px] text-white/75 truncate">{restaurantTagline}</p>
          </div>
          <span className="shrink-0 rounded-full bg-white text-[#1e3a8a] px-3 py-1 text-xs font-bold shadow-sm">
            Ordering for Table {tableNumber}
          </span>
        </div>
      </header>

      {/* Search & Filters */}
      <div className="sticky top-[60px] z-10 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-2xl mx-auto px-4 py-2.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-slate-100 rounded-xl border border-transparent focus:bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            {/* Veg / Non-Veg Toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold shrink-0">
              {([
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non_veg', label: 'Non-Veg' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDietFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    dietFilter === f.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Category Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                selectedCat === 'all' ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              All ({items.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  selectedCat === c.id ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu List */}
      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-3">
        {loading && <div className="text-center py-12 text-sm text-slate-500">Loading live menu...</div>}
        {loadError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">{loadError}</div>
        )}
        {!loading && !loadError && filteredItems.length === 0 && (
          <div className="text-center py-12 text-sm text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300">
            No dishes match your filter.
          </div>
        )}

        {filteredItems.map((item) => {
          const inCart = cart.find((c) => c.itemId === item.id);
          const isVeg = item.itemType === 'veg';
          const isNonVeg = item.itemType === 'non_veg';
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center justify-center w-3.5 h-3.5 border rounded-[3px] shrink-0 ${
                      isVeg ? 'border-emerald-700' : isNonVeg ? 'border-rose-700' : 'border-amber-600'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isVeg ? 'bg-emerald-700' : isNonVeg ? 'bg-rose-700' : 'bg-amber-600'
                      }`}
                    />
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 truncate">{item.itemName}</h3>
                </div>
                {item.description && (
                  <p className="text-xs text-slate-500 line-clamp-2 leading-snug">{item.description}</p>
                )}
                <div className="text-sm font-bold font-mono text-[#1e3a8a] pt-0.5">₹{item.pricePos}</div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.itemName}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-100"
                  />
                )}
                {inCart ? (
                  <div className="inline-flex items-center rounded-xl bg-[#1e3a8a] text-white shadow-sm">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, -1)}
                      aria-label={`Remove one ${item.itemName}`}
                      className="w-9 h-9 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center text-sm font-bold font-mono">{inCart.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, 1)}
                      aria-label={`Add one ${item.itemName}`}
                      className="w-9 h-9 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    className="h-9 px-4 rounded-xl border border-[#1e3a8a] bg-[#eff6ff] text-[#1e3a8a] text-xs font-bold hover:bg-[#1e3a8a] hover:text-white transition cursor-pointer"
                  >
                    + ADD
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </main>

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 p-3 bg-gradient-to-t from-slate-900/15 to-transparent">
          <div className="max-w-2xl mx-auto">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-full h-14 rounded-2xl bg-[#0f766e] text-white px-5 flex items-center justify-between shadow-xl active:scale-[0.99] transition cursor-pointer"
            >
              <div className="text-left">
                <div className="text-xs text-white/85 font-medium">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
                </div>
                <div className="text-base font-bold font-mono">₹{totalAmount.toFixed(0)}</div>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                View Cart & Order <ShoppingBag className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Checkout Bottom Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end justify-center"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Your Table {tableNumber} Order</h2>
                <p className="text-xs text-slate-500">Add cooking instructions or contact details</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart"
                className="p-2 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="space-y-3">
                {cart.map((c) => (
                  <div key={c.itemId} className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">{c.name}</span>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-slate-300">
                          <button
                            type="button"
                            onClick={() => updateCartQty(c.itemId, -1)}
                            className="w-7 h-7 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold font-mono">{c.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(c.itemId, 1)}
                            className="w-7 h-7 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-mono font-bold text-sm w-14 text-right">₹{c.price * c.qty}</span>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={c.notes}
                      onChange={(e) => updateItemNote(c.itemId, e.target.value)}
                      placeholder="Cooking notes (e.g. Less spicy, no onion)"
                      className="w-full h-8 px-2.5 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#1e3a8a] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Your Name (Optional)</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rahul"
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-300 focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-300 focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">{submitError}</div>
              )}

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="w-full h-12 rounded-xl bg-[#1e3a8a] text-white font-bold text-sm shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Sending to Kitchen...' : `Place Order • ₹${totalAmount.toFixed(0)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

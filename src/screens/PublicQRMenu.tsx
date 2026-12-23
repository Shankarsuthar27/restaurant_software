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
  ShoppingBag,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { db } from '../firebase/config';
import { QrMenuHeader } from '../components/qr-menu/QrMenuHeader';
import { QrSearchBar } from '../components/qr-menu/QrSearchBar';
import { QrTrustedPicks } from '../components/qr-menu/QrTrustedPicks';
import { QrRecommendedList } from '../components/qr-menu/QrRecommendedList';
import { QrFullMenuList } from '../components/qr-menu/QrFullMenuList';
import { QrItemDetailModal } from '../components/qr-menu/QrItemDetailModal';
import { QrBottomNav, type QrBottomTab } from '../components/qr-menu/QrBottomNav';
import {
  resolveFoodImage,
  SAMPLE_QR_MENU,
  type QrCartEntry,
  type QrCategory,
  type QrMenuItem,
} from '../components/qr-menu/types';

interface TrackedQrOrder {
  id: string;
  status: 'pending_approval' | 'accepted' | 'preparing' | 'served' | 'completed' | 'cancelled';
  billNo?: string;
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
  const savedKey = `qr_saved_${restaurantId}`;
  const activeOrderKey = `qr_active_order_${restaurantId}_${tableNumber}`;

  const [restaurantName, setRestaurantName] = useState('Saffron Courtyard');
  const [restaurantAddress, setRestaurantAddress] = useState('');
  const [categories, setCategories] = useState<QrCategory[]>([]);
  const [firestoreItems, setFirestoreItems] = useState<QrMenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Navigation & Filters
  const [bottomTab, setBottomTab] = useState<QrBottomTab>('home');
  const [showFullMenu, setShowFullMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg'>('all');
  const [detailItem, setDetailItem] = useState<QrMenuItem | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Persisted Cart & Saved IDs
  const [cart, setCart] = useState<QrCartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(cartKey);
      return raw ? (JSON.parse(raw) as QrCartEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(savedKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Checkout Form & Live Order Tracker
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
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
      // ignore
    }
  }, [cart, cartKey]);

  useEffect(() => {
    try {
      localStorage.setItem(savedKey, JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds, savedKey]);

  // Real-time Firestore listeners
  useEffect(() => {
    setLoading(true);
    const unsubProp = onSnapshot(
      doc(db, 'properties', restaurantId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setRestaurantName(d.name || d.restaurantName || 'Restaurant Menu');
          setRestaurantAddress(d.address || d.addressLine || '');
        }
      },
      () => {}
    );

    let catMap: Record<string, string> = {};
    const unsubCats = onSnapshot(
      collection(db, 'properties', restaurantId, 'menuCategories'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            name: String(d.data().name || 'Menu'),
            sortOrder: Number(d.data().sortOrder ?? 99),
            isActive: d.data().isActive !== false,
          }))
          .filter((c) => c.isActive)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        catMap = Object.fromEntries(list.map((c) => [c.id, c.name]));
        setCategories(list.map(({ id, name }) => ({ id, name })));
      },
      () => {}
    );

    const unsubItems = onSnapshot(
      collection(db, 'properties', restaurantId, 'menuItems'),
      (snap) => {
        const list: QrMenuItem[] = snap.docs
          .map((d, idx) => {
            const raw = d.data() as Record<string, unknown>;
            const basePrice =
              typeof raw.pricePos === 'number'
                ? raw.pricePos
                : typeof raw.price === 'number'
                ? raw.price
                : 0;
            const variations = Array.isArray(raw.variations)
              ? (raw.variations as { pricePos: number; isDefault?: boolean }[])
              : undefined;
            const price =
              basePrice > 0
                ? basePrice
                : variations?.find((v) => v.isDefault)?.pricePos ?? variations?.[0]?.pricePos ?? 0;
            const dietType = (raw.itemType || raw.dietaryType || 'veg') as QrMenuItem['dietType'];
            const catId = String(raw.menuHeadId || raw.categoryId || '');

            return {
              id: d.id,
              name: String(raw.itemName || raw.name || 'Dish'),
              categoryId: catId,
              categoryName: catMap[catId] || 'Chef Special',
              price,
              dietType,
              description: typeof raw.description === 'string' ? raw.description : '',
              imageUrl: resolveFoodImage(typeof raw.imageUrl === 'string' ? raw.imageUrl : '', dietType),
              rating: 4.5 + ((idx % 4) * 0.1),
              reviewCount: 24 + idx * 7,
              prepTime: `${10 + (idx % 3) * 4} min`,
              calories: `${220 + (idx % 5) * 65} Kcal`,
              macros: 'Protein-18gm, Carbs-30gm, Fats-12gm',
              isBestseller: Boolean(raw.isPopular) || idx % 3 === 0,
              _inStock: raw.inStock !== false,
              _isActive: raw.isActive !== false,
              _isAvailable: raw.isAvailable !== false,
            };
          })
          .filter((item) => item._inStock && item._isActive && item._isAvailable)
          .map(({ _inStock, _isActive, _isAvailable, ...rest }) => rest);

        setFirestoreItems(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => {
      unsubProp();
      unsubCats();
      unsubItems();
    };
  }, [restaurantId]);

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

  const menuItems = firestoreItems.length > 0 ? firestoreItems : SAMPLE_QR_MENU;

  const searchedItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCat !== 'all' && item.categoryId !== selectedCat) return false;
      if (dietFilter === 'veg' && item.dietType !== 'veg') return false;
      if (dietFilter === 'non_veg' && item.dietType !== 'non_veg') return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [menuItems, selectedCat, dietFilter, search]);

  const trustedPicks = useMemo(() => {
    const base = searchedItems.filter((i) => i.rating >= 4.6);
    return base.length >= 2 ? base : searchedItems;
  }, [searchedItems]);

  const recommendedItems = useMemo(() => {
    const best = searchedItems.filter((i) => i.isBestseller);
    return best.length > 0 ? best : searchedItems;
  }, [searchedItems]);

  const savedItems = useMemo(
    () => menuItems.filter((i) => savedIds.includes(i.id)),
    [menuItems, savedIds]
  );

  const addItem = (item: QrMenuItem, qty = 1, notes = '') => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id);
      if (idx >= 0) {
        return prev.map((c, i) =>
          i === idx ? { ...c, qty: c.qty + qty, notes: notes || c.notes } : c
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          price: item.price,
          qty,
          notes,
          dietType: item.dietType,
          imageUrl: item.imageUrl,
        },
      ];
    });
  };

  const setExactItemQty = (item: QrMenuItem, qty: number, notes: string) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty, notes } : c));
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          price: item.price,
          qty,
          notes,
          dietType: item.dietType,
          imageUrl: item.imageUrl,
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

  const toggleSave = (itemId: string) => {
    setSavedIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const totalItems = cart.reduce((s, c) => s + c.qty, 0);
  const totalAmount = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const docRef = await addDoc(collection(db, 'orders'), {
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
      });
      localStorage.setItem(activeOrderKey, docRef.id);
      setTrackedOrderId(docRef.id);
      setCart([]);
      setCartDrawerOpen(false);
      setBottomTab('profile');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not place order. Please notify a server.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const locationLabel = restaurantAddress
    ? `${restaurantAddress.split(',')[0]} • Table ${tableNumber}`
    : `${restaurantName} • Table ${tableNumber}`;

  const renderTrackerCard = () => {
    if (!trackedOrder) {
      return (
        <div className="mx-4 bg-white rounded-2xl border border-[#F0F0F0] p-6 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-[#8E8E93] mx-auto" />
          <h3 className="text-sm font-bold text-[#1A1A1A]">No active order yet</h3>
          <p className="text-xs text-[#8E8E93]">
            Add dishes from the menu and place your order for Table {tableNumber}.
          </p>
          <button
            type="button"
            onClick={() => {
              setBottomTab('home');
              setShowFullMenu(false);
            }}
            className="mt-2 px-5 py-2 rounded-full bg-[#0F0F0F] text-white text-xs font-semibold cursor-pointer"
          >
            Browse Menu
          </button>
        </div>
      );
    }

    const steps = [
      { key: 'pending_approval', label: 'Waiting for restaurant confirmation', icon: Clock },
      { key: 'accepted', label: 'Accepted & sent to kitchen', icon: ChefHat },
      { key: 'preparing', label: 'Preparing your dishes', icon: Sparkles },
      { key: 'completed', label: 'Completed & billed', icon: CheckCircle2 },
    ];
    const isCompleted = trackedOrder.status === 'completed' || trackedOrder.status === 'served';
    const currentStepIdx = isCompleted
      ? 3
      : trackedOrder.status === 'preparing'
      ? 2
      : trackedOrder.status === 'accepted'
      ? 1
      : 0;

    return (
      <div className="px-4 space-y-4">
        {trackedOrder.status === 'cancelled' ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-5 text-center space-y-2">
            <XCircle className="w-9 h-9 text-rose-600 mx-auto" />
            <h3 className="text-base font-bold text-[#1A1A1A]">Order Cancelled</h3>
            <p className="text-xs text-[#8E8E93]">
              {trackedOrder.rejectionReason || 'Please ask your server or place a new order.'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#F0F0F0] p-5 space-y-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8E8E93]">
                  Table {tableNumber} Live Status {trackedOrder.billNo ? `• ${trackedOrder.billNo}` : ''}
                </div>
                <h2 className="text-lg font-bold text-[#1A1A1A] capitalize mt-0.5">
                  {trackedOrder.status === 'pending_approval'
                    ? 'Waiting for Confirmation'
                    : trackedOrder.status === 'accepted'
                    ? 'Accepted by Kitchen'
                    : isCompleted
                    ? 'Completed'
                    : trackedOrder.status}
                </h2>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  isCompleted ? 'bg-emerald-50 text-emerald-700' : 'bg-[#FFF8E1] text-[#1A1A1A]'
                }`}
              >
                {isCompleted ? 'Completed' : 'Live'}
              </span>
            </div>

            <div className="space-y-3">
              {steps.map((s, idx) => {
                const Icon = s.icon;
                const done = idx <= currentStepIdx;
                return (
                  <div key={s.key} className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        done ? 'bg-[#EA6A32] text-white' : 'bg-[#F2F2F2] text-[#8E8E93]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`text-xs ${done ? 'font-semibold text-[#1A1A1A]' : 'text-[#8E8E93]'}`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#F0F0F0] p-4 space-y-2">
          <div className="text-xs font-bold uppercase text-[#8E8E93]">Ordered Items</div>
          {trackedOrder.items.map((it, idx) => (
            <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-gray-100 last:border-0">
              <span>
                <strong>{it.qty}×</strong> {it.name}
                {it.notes ? <em className="text-[#8E8E93] ml-1">({it.notes})</em> : null}
              </span>
              <span className="font-mono font-semibold">₹{(it.price * it.qty).toFixed(2)}</span>
            </div>
          ))}
          <div className="pt-2 flex justify-between text-sm font-bold text-[#1A1A1A]">
            <span>Total</span>
            <span className="font-mono">₹{trackedOrder.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            localStorage.removeItem(activeOrderKey);
            setTrackedOrderId(null);
            setTrackedOrder(null);
            setBottomTab('home');
          }}
          className="w-full h-11 rounded-full bg-[#0F0F0F] text-white text-xs font-semibold cursor-pointer"
        >
          + Order More Items
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#F8F9FA] pb-24">
      <QrMenuHeader
        locationText={locationLabel}
        savedCount={savedIds.length}
        hasActiveOrder={Boolean(
          trackedOrder &&
            trackedOrder.status !== 'served' &&
            trackedOrder.status !== 'completed' &&
            trackedOrder.status !== 'cancelled'
        )}
        onOpenSaved={() => {
          setBottomTab('saved');
          setShowFullMenu(false);
        }}
        onOpenNotifications={() => {
          setBottomTab('profile');
          setShowFullMenu(false);
        }}
      />

      {bottomTab === 'home' && (
        <>
          <QrSearchBar
            value={search}
            onChange={setSearch}
            onMicClick={() => setSearch('')}
          />

          {loading ? (
            <div className="px-4 py-12 text-center text-xs text-[#8E8E93]">Loading menu...</div>
          ) : showFullMenu ? (
            <QrFullMenuList
              items={searchedItems}
              categories={categories}
              selectedCat={selectedCat}
              dietFilter={dietFilter}
              cart={cart}
              onSelectCat={setSelectedCat}
              onSelectDiet={setDietFilter}
              onBack={() => setShowFullMenu(false)}
              onSelectItem={setDetailItem}
              onAdd={(it) => addItem(it, 1)}
              onUpdateQty={updateCartQty}
            />
          ) : (
            <>
              <QrTrustedPicks
                items={trustedPicks}
                cart={cart}
                onViewAll={() => setShowFullMenu(true)}
                onSelectItem={setDetailItem}
                onAdd={(it) => addItem(it, 1)}
                onUpdateQty={updateCartQty}
              />
              <QrRecommendedList
                items={recommendedItems}
                cart={cart}
                restaurantName={restaurantName}
                onSelectItem={setDetailItem}
                onAdd={(it) => addItem(it, 1)}
                onUpdateQty={updateCartQty}
              />
            </>
          )}
        </>
      )}

      {bottomTab === 'saved' && (
        <QrFullMenuList
          title="Saved Favorites"
          items={savedItems}
          categories={[]}
          selectedCat="all"
          dietFilter="all"
          cart={cart}
          onSelectCat={() => {}}
          onSelectDiet={() => {}}
          onBack={() => setBottomTab('home')}
          onSelectItem={setDetailItem}
          onAdd={(it) => addItem(it, 1)}
          onUpdateQty={updateCartQty}
        />
      )}

      {bottomTab === 'profile' && renderTrackerCard()}

      {/* My Order / Checkout Drawer */}
      {(bottomTab === 'order' || cartDrawerOpen) && (
        <div
          className="fixed inset-0 z-40 bg-black/45 flex items-end justify-center"
          onClick={() => {
            setCartDrawerOpen(false);
            if (bottomTab === 'order') setBottomTab('home');
          }}
        >
          <div
            className="w-full max-w-md max-h-[85vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#1A1A1A]">My Order • Table {tableNumber}</h2>
                <p className="text-xs text-[#8E8E93]">{restaurantName}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  if (bottomTab === 'order') setBottomTab('home');
                }}
                aria-label="Close order drawer"
                className="p-2 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <ShoppingBag className="w-9 h-9 text-[#8E8E93] mx-auto" />
                <p className="text-sm font-semibold text-[#1A1A1A]">Your cart is empty</p>
                <p className="text-xs text-[#8E8E93]">Tap + Add on any dish to start your order.</p>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="space-y-3">
                  {cart.map((c) => (
                    <div key={c.itemId} className="rounded-2xl border border-[#F0F0F0] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1A1A1A] truncate">{c.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex items-center rounded-full bg-[#0F0F0F] text-white px-2 py-0.5 gap-2">
                            <button type="button" onClick={() => updateCartQty(c.itemId, -1)} className="cursor-pointer">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold">{c.qty}</span>
                            <button type="button" onClick={() => updateCartQty(c.itemId, 1)} className="cursor-pointer">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#1A1A1A]">
                            ₹{(c.price * c.qty).toFixed(0)}
                          </span>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={c.notes}
                        onChange={(e) => updateItemNote(c.itemId, e.target.value)}
                        placeholder="Cooking note (e.g. Less spicy)"
                        className="w-full h-8 px-3 text-xs rounded-xl bg-[#F8F9FA] border border-gray-200 focus:outline-none focus:border-[#EA6A32]"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-gray-100">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name (Optional)"
                    className="h-10 px-3 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#EA6A32]"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone (Optional)"
                    className="h-10 px-3 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#EA6A32]"
                  />
                </div>

                {submitError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{submitError}</div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-2xl bg-[#EA6A32] text-white font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : `Place Order • ₹${totalAmount.toFixed(2)}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Item Detail Sheet */}
      <QrItemDetailModal
        item={detailItem}
        subtitle={restaurantAddress || restaurantName}
        initialQty={detailItem ? cart.find((c) => c.itemId === detailItem.id)?.qty ?? 1 : 1}
        initialNotes={detailItem ? cart.find((c) => c.itemId === detailItem.id)?.notes ?? '' : ''}
        isSaved={detailItem ? savedIds.includes(detailItem.id) : false}
        onToggleSave={toggleSave}
        onClose={() => setDetailItem(null)}
        onConfirm={(it, q, n) => setExactItemQty(it, q, n)}
      />

      {/* Fixed Bottom Navigation */}
      <QrBottomNav
        activeTab={bottomTab}
        cartCount={totalItems}
        onChange={(next) => {
          setBottomTab(next);
          if (next === 'order') setCartDrawerOpen(true);
          else setCartDrawerOpen(false);
          if (next === 'home') setShowFullMenu(false);
        }}
      />
    </div>
  );
};

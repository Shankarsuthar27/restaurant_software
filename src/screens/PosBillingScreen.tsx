import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  RotateCw,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  UserPlus,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { MenuItem, OrderType, PaymentMethod } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { CustomerModal } from '../components/CustomerModal';

export const PosBillingScreen: React.FC = () => {
  const {
    state,
    activeOrderId,
    setActiveOrderId,
    setRoute,
    openOrderForTable,
    startCounterOrder,
    addItemToOrder,
    updateOrderItemQty,
    removeOrderItem,
    updateOrderMeta,
    switchOrderMode,
    fireKot,
    generateBill,
    settleOrder,
    setTenderOrderId,
    notify,
  } = useHospitality();

  const searchRef = useRef<HTMLInputElement>(null);
  const shortCodeRef = useRef<HTMLInputElement>(null);
  const [selectedCatId, setSelectedCatId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shortCodeInput, setShortCodeInput] = useState('');
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [paxModalOpen, setPaxModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [openItemModal, setOpenItemModal] = useState(false);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [quickPayMenuOpen, setQuickPayMenuOpen] = useState(false);
  const [variationItem, setVariationItem] = useState<MenuItem | null>(null);
  const [chosenVarId, setChosenVarId] = useState('');
  const [chosenAddons, setChosenAddons] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState('');
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [pendingModeSwitch, setPendingModeSwitch] = useState<OrderType | null>(null);
  const [ebillChecked, setEbillChecked] = useState(true);
  const [oiName, setOiName] = useState('');
  const [oiPrice, setOiPrice] = useState('');
  const [oiQty, setOiQty] = useState('1');
  const [oiTaxRate, setOiTaxRate] = useState(5);
  const [oiComment, setOiComment] = useState('');
  const [tableInput, setTableInput] = useState('T1');

  const order =
    state.orders.find((entry) => entry.id === activeOrderId && entry.status !== 'complete' && entry.status !== 'cancelled') ||
    state.orders.find((entry) => entry.status === 'running' || entry.status === 'pending_tender');
  const savedKotItems = order?.items.filter((item) => item.status === 'kot') || [];
  const newKotItems = order?.items.filter((item) => item.status !== 'kot') || [];
  const hasItems = savedKotItems.length > 0 || newKotItems.length > 0;
  const hasNewKot = newKotItems.length > 0;
  const isBillSaved = Boolean(order?.billNo);

  useEffect(() => {
    if (!activeOrderId && order) setActiveOrderId(order.id);
  }, [activeOrderId, order, setActiveOrderId]);

  useEffect(() => {
    const openItem = () => setOpenItemModal(true);
    window.addEventListener('pos-open-item', openItem);
    return () => window.removeEventListener('pos-open-item', openItem);
  }, []);

  useEffect(() => {
    if (order?.tableLabel) setTableInput(order.tableLabel.replace(/^Table\s*/i, ''));
  }, [order?.tableLabel]);

  const ensureOrder = () => order?.id || startCounterOrder('self_service');

  const handleOneTapSettle = (method: PaymentMethod) => {
    if (!order || order.items.length === 0) {
      notify('Add items before tendering.', 'warning');
      return;
    }
    if (order.orderType === 'delivery' && !order.customerName) {
      notify('Select a customer before settling a delivery order.', 'error');
      setCustomerModalOpen(true);
      return;
    }
    const result = settleOrder(order.id, {
      payments: [{ method, amount: order.total }],
      print: true,
      ebill: ebillChecked,
    });
    if (!result.ok && result.error) notify(result.error, 'error');
    setQuickPayMenuOpen(false);
  };

  const switchMode = (mode: OrderType) => {
    if (!order) {
      if (mode === 'dine_in') setRoute('pos-tables');
      else if (mode === 'self_service' || mode === 'delivery') startCounterOrder(mode);
      return;
    }
    if (order.orderType === mode) return;
    setPendingModeSwitch(mode);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (openItemModal || customerModalOpen || tableModalOpen || paxModalOpen || commentModalOpen || variationItem) return;
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName);
      if (event.key === 'Escape') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === 'F2') {
        event.preventDefault();
        shortCodeRef.current?.focus();
      } else if (event.key === 'F1') {
        event.preventDefault();
        switchMode('dine_in');
      } else if (event.key === 'F3') {
        event.preventDefault();
        switchMode('self_service');
      } else if (event.key === 'F5') {
        event.preventDefault();
        switchMode('delivery');
      } else if (event.key === 'F4' && order && hasNewKot) {
        event.preventDefault();
        fireKot(order.id, { print: true });
      } else if (event.key === 'F8' && order && hasItems) {
        event.preventDefault();
        generateBill(order.id, { print: true });
      } else if (event.key === 'F9' && order && hasItems) {
        event.preventDefault();
        handleOneTapSettle('cash');
      } else if (!inInput && event.key.toLowerCase() === 'k' && order && hasNewKot) {
        event.preventDefault();
        fireKot(order.id);
      } else if (!inInput && event.key.toLowerCase() === 'b' && order && hasItems) {
        event.preventDefault();
        generateBill(order.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const getTaxRate = (taxRuleId: string) => state.taxRules.find((taxRule) => taxRule.id === taxRuleId)?.totalRatePct ?? 5;

  const addMenuItem = (item: MenuItem) => {
    if (!item.inStock) {
      notify(`${item.itemName} is out of stock.`, 'warning');
      return;
    }
    if (item.variations?.length || item.addonGroupIds?.length) {
      setVariationItem(item);
      setChosenVarId(item.variations?.find((variation) => variation.isActive !== false && variation.isDefault)?.id || item.variations?.find(variation => variation.isActive !== false)?.id || '');
      setChosenAddons([]);
      setItemNote('');
      return;
    }
    addItemToOrder(ensureOrder(), {
      menuItemId: item.id,
      itemName: item.itemName,
      addons: [],
      qty: 1,
      unitPrice: item.pricePos,
      taxRatePct: getTaxRate(item.taxRuleId),
      taxType: item.taxType,
      comment: '',
    });
  };

  const confirmVariation = () => {
    if (!variationItem) return;
    const chosenVariation = variationItem.variations?.find((variation) => variation.id === chosenVarId && variation.isActive !== false);
    if (variationItem.variations?.length && !chosenVariation) { notify('Choose an active variation.', 'warning'); return; }
    const addons = state.addonGroups
      .flatMap((group) => group.options)
      .filter((option) => chosenAddons.includes(option.id))
      .map((option) => ({ name: option.name, price: option.price }));
    addItemToOrder(ensureOrder(), {
      menuItemId: variationItem.id,
      itemName: variationItem.itemName,
      variationName: chosenVariation?.name,
      addons,
      qty: 1,
      unitPrice: chosenVariation?.pricePos ?? variationItem.pricePos,
      taxRatePct: getTaxRate(variationItem.taxRuleId),
      taxType: variationItem.taxType,
      comment: itemNote.trim(),
    });
    setVariationItem(null);
  };

  const handleShortCode = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const [code, quantityText] = shortCodeInput.trim().split('*');
    const item = state.menuItems.find((entry) => entry.itemCode.toLowerCase() === code.trim().toLowerCase() && entry.isActive);
    if (!item) {
      notify(`No item found for code ${code}.`, 'error');
      return;
    }
    if (!item.inStock) {
      notify(`${item.itemName} is out of stock.`, 'warning');
      return;
    }
    const quantity = Math.max(1, Number.parseInt(quantityText || '1', 10) || 1);
    const variation = item.variations?.find((entry) => entry.isActive !== false && entry.isDefault) || item.variations?.find(entry => entry.isActive !== false);
    if (item.variations?.length && !variation) { notify('No active variation is available.', 'warning'); return; }
    addItemToOrder(ensureOrder(), {
      menuItemId: item.id,
      itemName: item.itemName,
      variationName: variation?.name,
      addons: [],
      qty: quantity,
      unitPrice: variation?.pricePos ?? item.pricePos,
      taxRatePct: getTaxRate(item.taxRuleId),
      taxType: item.taxType,
      comment: '',
    });
    setShortCodeInput('');
  };

  const handleOpenItem = (event: React.FormEvent) => {
    event.preventDefault();
    const price = Number(oiPrice);
    const quantity = Math.max(1, Number.parseInt(oiQty, 10) || 1);
    if (!oiName.trim() || !Number.isFinite(price) || price <= 0) return;
    addItemToOrder(ensureOrder(), {
      itemName: oiName.trim(),
      addons: [],
      isOpenItem: true,
      qty: quantity,
      unitPrice: price,
      taxRatePct: oiTaxRate,
      taxType: oiTaxRate === 0 ? 'no_tax' : 'exclusive',
      comment: oiComment.trim(),
    });
    setOpenItemModal(false);
    setOiName('');
    setOiPrice('');
    setOiQty('1');
    setOiComment('');
  };

  const filteredItems = state.menuItems.filter((item) => {
    if (!item.isActive || (selectedCatId !== 'all' && item.menuHeadId !== selectedCatId)) return false;
    const query = searchQuery.trim().toLowerCase();
    return !query || item.itemName.toLowerCase().includes(query) || item.itemCode.toLowerCase().includes(query);
  });
  const menuCategories = Array.from(
    new Map(state.menuHeads.filter((category) => category.isActive).map((category) => [category.name.trim().toLowerCase(), category])).values()
  );

  const waiters = state.staff.filter((staff) => ['captain', 'waiter', 'manager', 'cashier'].includes(staff.role));
  const deliveryStaff = state.staff.filter((staff) => ['delivery_boy', 'captain'].includes(staff.role));
  const activeModeLabel = order?.orderType === 'delivery' ? 'Delivery' : order?.orderType === 'self_service' ? 'Self Service' : 'Dine In';
  const activeKot = order ? state.kots.filter((kot) => kot.orderId === order.id).at(-1) : undefined;

  const toggleDemoCart = () => {
    if (!order) {
      const createdId = startCounterOrder('self_service');
      const item = state.menuItems.find((entry) => entry.isActive && entry.inStock);
      if (item) {
        addItemToOrder(createdId, {
          menuItemId: item.id,
          itemName: item.itemName,
          addons: [],
          qty: 1,
          unitPrice: item.pricePos,
          taxRatePct: getTaxRate(item.taxRuleId),
          taxType: item.taxType,
          comment: '',
        });
      }
      return;
    }
    if (hasItems) {
      order.items.forEach((item) => removeOrderItem(order.id, item.id));
      return;
    }
    const item = state.menuItems.find((entry) => entry.isActive && entry.inStock);
    if (!item) {
      notify('No active menu item is available for the demo.', 'error');
      return;
    }
    addItemToOrder(order.id, {
      menuItemId: item.id,
      itemName: item.itemName,
      addons: [],
      qty: 1,
      unitPrice: item.pricePos,
      taxRatePct: getTaxRate(item.taxRuleId),
      taxType: item.taxType,
      comment: '',
    });
  };

  const applyTableInput = () => {
    const normalized = tableInput.trim().toUpperCase();
    const table = state.tables.find((entry) => entry.tableName.toUpperCase() === normalized);
    if (!table) {
      notify(`Table ${normalized || ''} was not found.`, 'error');
      return;
    }
    openOrderForTable(table.id);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] overflow-hidden bg-[#F3F4F6] text-slate-900 flex flex-col">
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_450px]">
        <section className="min-h-0 flex flex-col border-r border-indigo-900/20">
          <div className="shrink-0 p-2 bg-[#2B3377] grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input ref={searchRef} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search Items by name or code (ESCAPE)" className="h-10 w-full rounded-md bg-white pl-9 pr-3 text-sm outline-none ring-2 ring-transparent focus:ring-[#E88397]" />
            </div>
            <input ref={shortCodeRef} value={shortCodeInput} onChange={(event) => setShortCodeInput(event.target.value)} onKeyDown={handleShortCode} placeholder="Short Code (F2) Item Code * qty" className="h-10 w-full rounded-md bg-white px-3 text-sm font-mono outline-none ring-2 ring-transparent focus:ring-[#E88397]" />
          </div>

          <div className="flex-1 min-h-0 flex">
            <aside className="w-[168px] shrink-0 overflow-y-auto p-2 space-y-1.5 bg-[#F3F4F6]">
              <button type="button" onClick={() => setSelectedCatId('all')} className={`pressable w-full rounded-md px-3 py-2.5 text-left text-sm font-medium text-white ${selectedCatId === 'all' ? 'bg-[#E88397]' : 'bg-[#2B3377]'}`}>All Items</button>
              {menuCategories.map((category) => (
                <button key={category.id} type="button" onClick={() => setSelectedCatId(category.id)} className={`pressable w-full rounded-md px-3 py-2.5 text-left text-sm font-medium text-white ${selectedCatId === category.id ? 'bg-[#E88397]' : 'bg-[#2B3377] hover:bg-[#384397]'}`}>
                  {category.name}
                </button>
              ))}
            </aside>

            <div className="flex-1 min-w-0 overflow-y-auto p-3">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredItems.map((item) => {
                  const quantity = order?.items.filter((entry) => entry.menuItemId === item.id).reduce((sum, entry) => sum + entry.qty, 0) || 0;
                  const vegetarian = item.itemType === 'veg';
                  return (
                    <button key={item.id} type="button" onClick={() => addMenuItem(item)} className={`pressable relative min-w-0 rounded-lg bg-white p-2.5 flex flex-col justify-between shadow-sm hover:shadow-md border-t-[3px] ${vegetarian ? 'border-t-[#4CAF50]' : 'border-t-[#EF4444]'} ${!item.inStock ? 'opacity-50' : ''}`}>
                      <div className="text-left text-sm font-bold leading-tight line-clamp-2">{item.itemName}</div>
                      <div className="my-2 aspect-square w-full rounded-md bg-slate-100 overflow-hidden flex items-center justify-center">
                        {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : <UtensilsCrossed className="h-8 w-8 text-slate-300" />}
                      </div>
                      <div className="text-left text-xs font-bold font-mono text-slate-800">₹ {item.pricePos.toFixed(2)} ({item.itemCode})</div>
                      {quantity > 0 && <span className="absolute right-2 top-2 h-6 min-w-6 rounded-full bg-[#2B3377] px-1 text-white text-xs font-bold flex items-center justify-center">{quantity}</span>}
                    </button>
                  );
                })}
              </div>
              {filteredItems.length === 0 && <div className="h-full flex items-center justify-center text-sm text-slate-500">No menu items found.</div>}
            </div>
          </div>
        </section>

        <section className="min-h-0 w-full lg:w-[450px] flex flex-col bg-white border-l border-slate-200 overflow-hidden select-none">
          <div className="grid grid-cols-3 shrink-0">
            {[
              { mode: 'dine_in' as OrderType, label: 'Dine In(F1)', icon: LayoutGrid },
              { mode: 'self_service' as OrderType, label: 'Self S.(F3)', icon: RotateCw },
              { mode: 'delivery' as OrderType, label: 'Delivery(F5)', icon: Truck },
            ].map(({ mode, label, icon: Icon }) => {
              const active = order?.orderType === mode;
              return (
                <button key={mode} type="button" onClick={() => switchMode(mode)} className={`pressable h-11 flex items-center justify-center gap-1.5 text-xs font-bold text-white ${active ? 'bg-[#E88397]' : mode === 'delivery' ? 'bg-[#21285C] hover:bg-[#303967]' : 'bg-[#2B3377] hover:bg-[#384397]'}`}>
                  <Icon className="h-4 w-4" /> {label}
                </button>
              );
            })}
          </div>

          <div className="shrink-0 grid grid-cols-[1.05fr_1fr_.75fr_1fr_.85fr_.85fr] divide-x divide-indigo-200 bg-[#E8ECF6] text-[11px]">
            <button type="button" onClick={() => setTableModalOpen(true)} className="min-h-12 bg-[#2B3377] px-2 text-left text-white font-bold">
              Table<br />{order?.tableLabel?.replace('Table ', '') || 'T1'}
            </button>
            <button type="button" onClick={() => setCustomerModalOpen(true)} className="relative px-2 text-left font-semibold truncate"><UserPlus className="inline h-3 w-3 mr-1" />{order?.customerName || 'Add Customer'}{hasItems && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}</button>
            <button type="button" onClick={() => setPaxModalOpen(true)} className="relative px-2 text-left font-semibold">PAX<br /><span className="font-mono">{order?.pax || 1}</span><span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-amber-500" /></button>
            <button type="button" onClick={() => setCommentModalOpen(true)} className="px-2 text-left font-semibold">Bill Wise<br />Comment</button>
            <select value={order?.orderType === 'delivery' ? order.deliveryBoyName || '' : order?.waiterName || ''} onChange={(event) => updateOrderMeta(order!.id, order?.orderType === 'delivery' ? { deliveryBoyName: event.target.value } : { waiterName: event.target.value })} className="min-w-0 bg-transparent px-1 text-[11px] font-semibold outline-none">
              <option value="">Waiter</option>
              {(order?.orderType === 'delivery' ? deliveryStaff : waiters).map((staff) => <option key={staff.id} value={staff.fullName}>{staff.fullName}</option>)}
            </select>
            <div className="bg-[#2B3377] px-2 flex items-center justify-center text-center text-white font-bold">{activeModeLabel}</div>
          </div>

          {hasItems && <div className="shrink-0 bg-white px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Please Enter Table No.</span>
            <input
              value={tableInput}
              onChange={(event) => setTableInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyTableInput();
              }}
              className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-center text-xs font-bold uppercase text-slate-800 focus:ring-1 focus:ring-indigo-500"
              aria-label="Table number"
            />
            <button type="button" onClick={() => setRoute('pos-live-ops')} className="pressable rounded border border-[#E11D48] bg-white px-3 py-1 text-xs font-semibold text-[#E11D48] hover:bg-rose-50">
              View KOT
            </button>
          </div>}

          {hasItems && <div className="grid grid-cols-[1fr_72px_92px] border-b border-slate-100 bg-white px-3 py-1 text-xs font-bold text-slate-900">
            <span>Items</span><span className="text-center">Qty</span><span className="text-right">Price</span>
          </div>}
          {hasItems && <div className="shrink-0 bg-white px-3 py-1.5 border-b border-slate-100 text-[11px] font-semibold text-slate-900">
            Bill No. - {order?.billNo || 'DRAFT'} &nbsp;|&nbsp; KOT-{activeKot?.kotNo?.replace(/\D/g, '') || '—'} &nbsp;|&nbsp;
            Date &amp; Time: {order ? new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'}
          </div>}
          <div className={`flex-1 min-h-0 overflow-y-auto ${hasItems ? 'bg-white' : 'bg-[#FDF8FA]'}`}>
            {!order || order.items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <ShoppingBag className="h-8 w-8" />
                <p className="mt-2 text-sm font-semibold">Cart is empty</p>
                <p className="text-xs">Select a dish or use a short code.</p>
              </div>
            ) : (
              <>
                {savedKotItems.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {savedKotItems.map((item) => {
                      const lineTotal = (item.unitPrice + item.addons.reduce((sum, addon) => sum + addon.price, 0)) * item.qty;
                      return (
                        <div key={item.id} className="grid grid-cols-[1fr_72px_92px_28px] items-center gap-1 px-3 py-2 text-xs">
                          <div className="min-w-0">
                            <button type="button" onClick={() => setNoteItemId(noteItemId === item.id ? null : item.id)} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 truncate">
                              {item.itemName}{item.variationName ? ` (${item.variationName})` : ''} ({item.unitPrice.toFixed(2)})
                            </button>
                            {item.comment && <div className="text-[10px] text-slate-400 truncate">{item.comment}</div>}
                          </div>
                          <div className="flex items-center justify-center gap-1">
                            <button type="button" onClick={() => updateOrderItemQty(order.id, item.id, -1)} className="h-6 w-6 rounded bg-[#D9E2F7] flex items-center justify-center"><Minus className="h-3 w-3" /></button>
                            <span className="w-5 text-center font-mono font-bold">{item.qty}</span>
                            <button type="button" onClick={() => updateOrderItemQty(order.id, item.id, 1)} className="h-6 w-6 rounded bg-[#D9E2F7] flex items-center justify-center"><Plus className="h-3 w-3" /></button>
                          </div>
                          <div className="text-right font-mono font-bold">{lineTotal.toFixed(2)}</div>
                          <button type="button" aria-label="Remove item" onClick={() => removeOrderItem(order.id, item.id)} className="h-6 w-6 rounded bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {newKotItems.length > 0 && (
                  <>
                    <div className="bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-800 border-y border-slate-100">NEW KOT</div>
                    <div className="divide-y divide-slate-100">
                      {newKotItems.map((item) => {
                        const lineTotal = (item.unitPrice + item.addons.reduce((sum, addon) => sum + addon.price, 0)) * item.qty;
                        return (
                          <div key={item.id} className="grid grid-cols-[1fr_72px_92px_28px] items-center gap-1 px-3 py-2 text-xs">
                            <div className="min-w-0">
                              <button type="button" onClick={() => setNoteItemId(noteItemId === item.id ? null : item.id)} className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 truncate">
                                {item.itemName}{item.variationName ? ` (${item.variationName})` : ''} ({item.unitPrice.toFixed(2)})
                              </button>
                              {item.comment && <div className="text-[10px] text-slate-400 truncate">{item.comment}</div>}
                            </div>
                            <div className="flex items-center justify-center gap-1">
                              <button type="button" onClick={() => updateOrderItemQty(order.id, item.id, -1)} className="h-6 w-6 rounded bg-[#D9E2F7] flex items-center justify-center"><Minus className="h-3 w-3" /></button>
                              <span className="w-5 text-center font-mono font-bold">{item.qty}</span>
                              <button type="button" onClick={() => updateOrderItemQty(order.id, item.id, 1)} className="h-6 w-6 rounded bg-[#D9E2F7] flex items-center justify-center"><Plus className="h-3 w-3" /></button>
                            </div>
                            <div className="text-right font-mono font-bold">{lineTotal.toFixed(2)}</div>
                            <button type="button" aria-label="Remove item" onClick={() => removeOrderItem(order.id, item.id)} className="h-6 w-6 rounded bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {order && (
            <div className="shrink-0">
              <div className="flex justify-end border-t border-slate-100 bg-white px-3 py-1">
                <button type="button" onClick={toggleDemoCart} className="pressable rounded border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">
                  {hasItems ? 'Clear Cart' : '+ Add Sample Item'}
                </button>
              </div>
              <div className="bg-[#E8ECF6] px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button type="button" disabled className="h-9 rounded-md bg-[#727CB1] px-3 text-xs font-bold text-white/95 cursor-not-allowed flex items-center gap-1"><Wallet className="h-3.5 w-3.5" />Tender</button>
                  <button type="button" disabled={!hasItems} onClick={() => setTenderOrderId(order.id)} className={`h-9 rounded-md px-3 text-xs font-bold text-white transition-colors duration-150 ${hasItems ? 'bg-[#223180] hover:bg-[#1A2666] active:scale-[0.99] cursor-pointer' : 'bg-[#727CB1] text-white/95 cursor-not-allowed'}`}>Add Other Detail</button>
                  <label className="flex items-center"><input type="checkbox" checked={ebillChecked} onChange={(event) => setEbillChecked(event.target.checked)} className="h-4 w-4 accent-[#2B3377]" /></label>
                </div>
                <div className="text-right font-mono font-bold text-slate-800">₹Total : {order.total.toFixed(2)}</div>
              </div>

              <div className="h-11 border-t border-slate-200 flex items-center gap-2 px-2">
                <div className="-rotate-90 text-[10px] font-bold tracking-widest text-slate-600">KOT</div>
                <button type="button" disabled={!hasNewKot} onClick={() => fireKot(order.id)} className={`h-8 flex-1 rounded-md text-xs font-bold text-white transition-colors duration-150 ${hasNewKot ? 'bg-[#F16682] hover:bg-[#E04F6D] active:scale-[0.99] cursor-pointer' : 'bg-[#EE94A4] text-white/95 cursor-not-allowed'}`}>Save(K)</button>
                <button type="button" disabled={!hasNewKot} onClick={() => fireKot(order.id, { print: true })} className={`h-8 flex-1 rounded-md text-xs font-bold text-white flex items-center justify-center gap-1 transition-colors duration-150 ${hasNewKot ? 'bg-[#223180] hover:bg-[#1A2666] active:scale-[0.99] cursor-pointer' : 'bg-[#727CB1] text-white/95 cursor-not-allowed'}`}><Printer className="h-3.5 w-3.5" />Save &amp; Print(F4)</button>
                <button type="button" disabled={!hasNewKot} onClick={() => fireKot(order.id, { isNcKot: true })} className={`h-8 flex-1 rounded-md text-xs font-bold transition-colors duration-150 ${hasNewKot ? 'bg-[#F5BC1D] hover:bg-[#E0A800] text-slate-900 cursor-pointer' : 'bg-[#FAD15A] text-slate-700 cursor-not-allowed'}`}>NC KOT</button>
              </div>

              <div className="h-11 border-t border-slate-200 flex items-center gap-2 px-2">
                <div className="-rotate-90 rounded bg-black px-1 py-2 text-[10px] font-bold tracking-widest text-white">BILL</div>
                <input type="checkbox" checked={ebillChecked} onChange={(event) => setEbillChecked(event.target.checked)} className="h-4 w-4 accent-[#2B3377]" />
                <button type="button" disabled={!hasItems || isBillSaved} onClick={() => generateBill(order.id)} className={`h-8 flex-1 rounded-md text-xs font-bold text-white transition-colors duration-150 ${hasItems && !isBillSaved ? 'bg-[#F16682] hover:bg-[#E04F6D] active:scale-[0.99] cursor-pointer' : 'bg-[#EE94A4] text-white/95 cursor-not-allowed'}`}>Save(B)</button>
                <button type="button" disabled={!hasItems} onClick={() => generateBill(order.id, { print: true })} className={`h-8 flex-1 rounded-md text-xs font-bold text-white transition-colors duration-150 ${hasItems ? 'bg-[#223180] hover:bg-[#1A2666] active:scale-[0.99] cursor-pointer' : 'bg-[#727CB1] text-white/95 cursor-not-allowed'}`}>Save &amp; Print(F8)</button>
                <div className="relative flex-[1.8] flex">
                  <button type="button" disabled={!hasItems} onClick={() => handleOneTapSettle('cash')} className={`h-8 flex-1 rounded-l-md px-2 text-[10px] font-bold text-white transition-colors duration-150 ${hasItems ? 'bg-[#223180] hover:bg-[#1A2666] active:scale-[0.99] cursor-pointer' : 'bg-[#727CB1] text-white/95 cursor-not-allowed'}`}>Kot, Bill Print &amp; Tender In Cash(F9)</button>
                  <button type="button" disabled={!hasItems} onClick={() => setQuickPayMenuOpen((value) => !value)} className={`h-8 w-8 rounded-r-md text-white flex items-center justify-center transition-colors duration-150 ${hasItems ? 'bg-[#3B4999] hover:bg-[#2F3D88] cursor-pointer' : 'bg-[#727CB1] text-white/95 cursor-not-allowed'}`}><ChevronDown className="h-4 w-4" /></button>
                  {quickPayMenuOpen && (
                    <div className="modal-enter absolute bottom-10 right-0 z-30 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
                      {(['cash', 'upi', 'card', 'cod'] as PaymentMethod[]).map((method) => (
                        <button key={method} type="button" onClick={() => handleOneTapSettle(method)} className="w-full rounded px-3 py-2 text-left text-xs font-semibold hover:bg-slate-50">{method === 'cod' ? 'Cash on Delivery' : method.toUpperCase()}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <Modal open={tableModalOpen} onClose={() => setTableModalOpen(false)} title="Select Table" size="md">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {state.tables.filter((table) => table.isActive).map((table) => (
            <button key={table.id} type="button" onClick={() => { openOrderForTable(table.id); setTableModalOpen(false); }} className={`rounded-lg border p-3 text-sm font-bold ${order?.tableId === table.id ? 'border-[#2B3377] bg-[#2B3377] text-white' : 'border-slate-200 hover:border-[#2B3377]'}`}>{table.tableName}<div className="mt-1 text-[10px] font-normal">{table.status}</div></button>
          ))}
        </div>
      </Modal>

      <Modal open={paxModalOpen} onClose={() => setPaxModalOpen(false)} title="Select PAX" size="sm">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, index) => index + 1).map((pax) => (
            <button key={pax} type="button" onClick={() => { if (order) updateOrderMeta(order.id, { pax }); setPaxModalOpen(false); }} className={`h-10 rounded-lg border font-bold ${order?.pax === pax ? 'bg-[#2B3377] text-white' : 'hover:border-[#2B3377]'}`}>{pax}</button>
          ))}
        </div>
      </Modal>

      <Modal open={openItemModal} onClose={() => setOpenItemModal(false)} title="Add Open Item" size="sm">
        <form onSubmit={handleOpenItem} className="space-y-3">
          <Input label="Item Name" value={oiName} onChange={(event) => setOiName(event.target.value)} required />
          <div className="grid grid-cols-2 gap-3"><Input label="Price (₹)" type="number" min={1} value={oiPrice} onChange={(event) => setOiPrice(event.target.value)} required /><Input label="Qty" type="number" min={1} value={oiQty} onChange={(event) => setOiQty(event.target.value)} required /></div>
          <Select label="Tax slab" value={oiTaxRate} onChange={(event) => setOiTaxRate(Number(event.target.value))}>{[0, 5, 12, 18, 28].map((rate) => <option key={rate} value={rate}>{rate === 0 ? 'NON_GST' : `GST@${rate}%`}</option>)}</Select>
          <Input label="Comment" value={oiComment} onChange={(event) => setOiComment(event.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpenItemModal(false)}>Cancel</Button><Button type="submit">Add Item</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(variationItem)} onClose={() => setVariationItem(null)} title={variationItem?.itemName || 'Customize'} size="sm">
        {variationItem && <div className="space-y-3">
          {variationItem.variations?.filter(variation => variation.isActive !== false).map((variation) => <button key={variation.id} type="button" onClick={() => setChosenVarId(variation.id)} className={`w-full rounded-lg border p-2.5 text-left text-xs font-semibold ${chosenVarId === variation.id ? 'border-[#2B3377] bg-indigo-50' : ''}`}>{variation.name} • ₹{variation.pricePos}</button>)}
          {variationItem.addonGroupIds?.flatMap((groupId) => state.addonGroups.find((group) => group.id === groupId)?.options || []).map((option) => <label key={option.id} className="flex items-center justify-between text-xs"><span><input type="checkbox" checked={chosenAddons.includes(option.id)} onChange={(event) => setChosenAddons((values) => event.target.checked ? [...values, option.id] : values.filter((value) => value !== option.id))} /> {option.name}</span><span>₹{option.price}</span></label>)}
          <Input label="Kitchen note" value={itemNote} onChange={(event) => setItemNote(event.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setVariationItem(null)}>Cancel</Button><Button onClick={confirmVariation}>Add to Order</Button></div>
        </div>}
      </Modal>

      <Modal open={commentModalOpen} onClose={() => setCommentModalOpen(false)} title="Bill Wise Comment" size="sm">
        {order && <div className="space-y-3"><Input label="Order instruction" value={order.billComment} onChange={(event) => updateOrderMeta(order.id, { billComment: event.target.value })} /><div className="flex justify-end"><Button onClick={() => setCommentModalOpen(false)}>Done</Button></div></div>}
      </Modal>

      <Modal open={Boolean(pendingModeSwitch)} onClose={() => setPendingModeSwitch(null)} title="Switch Service Mode?" size="sm">
        <p className="text-sm text-slate-600">Switch this order to <strong>{pendingModeSwitch?.replace('_', ' ')}</strong>?</p>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setPendingModeSwitch(null)}>Cancel</Button><Button onClick={() => { if (order && pendingModeSwitch) switchOrderMode(order.id, pendingModeSwitch); setPendingModeSwitch(null); }}>Confirm</Button></div>
      </Modal>

      <CustomerModal open={customerModalOpen} onClose={() => setCustomerModalOpen(false)} onSelect={(customer) => { if (order) updateOrderMeta(order.id, { customerId: customer.id, customerName: customer.name, customerPhone: customer.mobile }); }} />
    </div>
  );
};


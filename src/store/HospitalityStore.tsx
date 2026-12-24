import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { createBlankState, createSeedState, type HospitalityState } from '../data/seed';
import type {
  AdvanceOrder,
  AppRoute,
  Customer,
  DiningTable,
  DiscountRule,
  FloorArea,
  KotStatus,
  KotTicket,
  MenuHead,
  MenuItem,
  Order,
  OrderItem,
  OrderType,
  PaymentEntry,
  PaymentMethod,
  PendingQrOrder,
  PropertySettings,
  SaasTenantRecord,
  StaffUser,
  TaxRule,
} from '../types';
import { calculateOrderTotals, uid } from '../utils/format';
import { cancelBill, correctPayment, eventDetails, paymentNames, recordBillEvent } from '../utils/ledger';
import { collection, doc, getDoc, getDocs, limit, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { auth, db, DEFAULT_PROPERTY_ID } from '../firebase/config';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { importRestaurantMenu, readOperations, saveOperations, watchRevision } from '../firebase/operationalStore';
import { listSaasTenants, provisionTenant, updateSaasTenantStatus } from '../firebase/firestoreService';
import { navigatePath, routeFromPath, routePaths } from '../routes';

export interface ToastItem {
  id: string;
  kind: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface PrintDocument {
  kind: 'kot' | 'bill';
  orderId?: string;
  kotId?: string;
}

interface HospitalityContextValue {
  propertyId: string;
  storeStatus: string;
  storeFailed: boolean;
  saving: boolean;
  state: HospitalityState;
  currentUser: StaffUser | null;
  route: AppRoute;
  setRoute: (r: AppRoute) => void;
  activeOrderId: string | null;
  setActiveOrderId: (id: string | null) => void;
  tenderOrderId: string | null;
  setTenderOrderId: (id: string | null) => void;
  printDoc: PrintDocument | null;
  setPrintDoc: (doc: PrintDocument | null) => void;
  toasts: ToastItem[];
  notify: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;

  // Auth
  login: (username: string, password: string, remember: boolean, adminOnly?: boolean) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;

  // Super Admin SaaS Control Plane
  superAdminMode: boolean;
  setSuperAdminMode: (val: boolean) => void;
  saasTenants: SaasTenantRecord[];
  createRestaurantTenant: (input: {
    restaurantName: string;
    tradeName: string;
    propertyId: string;
    domainSlug: string;
    ownerName: string;
    ownerEmail: string;
    ownerLoginId: string;
    ownerPassword: string;
    plan: SaasTenantRecord['plan'];
    subscriptionStatus: SaasTenantRecord['subscriptionStatus'];
    maxTables: number;
    maxStaff: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateTenantSubscription: (
    propertyId: string,
    status: SaasTenantRecord['subscriptionStatus'],
    plan?: SaasTenantRecord['plan']
  ) => Promise<void>;
  switchTenant: (targetPropertyId: string) => void;

  // POS Table & Floor
  openOrderForTable: (tableId: string) => string;
  startCounterOrder: (mode: 'self_service' | 'delivery') => string;
  mergeTables: (tableIds: string[], mergedName: string) => { ok: boolean; error?: string };
  splitTableOrder: (sourceTableId: string) => void;
  moveOrderToTable: (orderId: string, targetTableId: string) => { ok: boolean; error?: string };

  // POS Billing & Cart
  addItemToOrder: (orderId: string, item: Omit<OrderItem, 'id' | 'status'>) => void;
  updateOrderItemQty: (orderId: string, orderItemId: string, delta: number) => void;
  removeOrderItem: (orderId: string, orderItemId: string) => void;
  updateOrderMeta: (orderId: string, patch: Partial<Order>) => void;
  switchOrderMode: (orderId: string, mode: OrderType) => void;
  fireKot: (orderId: string, opts?: { isNcKot?: boolean; print?: boolean }) => { ok: boolean; kotId?: string; error?: string };
  generateBill: (orderId: string, opts?: { print?: boolean }) => { ok: boolean; error?: string };
  settleOrder: (
    orderId: string,
    params: {
      payments: { method: PaymentMethod; amount: number; txnNumber?: string }[];
      discountType?: 'pct' | 'fixed';
      discountValue?: number;
      discountCode?: string;
      serviceChargePct?: number;
      deliveryCharge?: number;
      containerCharge?: number;
      waiterTip?: number;
      taxRemoved?: boolean;
      loyaltyRedeemedPts?: number;
      complimentary?: boolean;
      print?: boolean;
      ebill?: boolean;
    }
  ) => { ok: boolean; error?: string };
  voidBill: (orderId: string, reason: string) => void;
  updateBillPaymentMethod: (orderId: string, paymentId: string, method: PaymentMethod) => void;

  // Live Ops / KDS / Stock
  updateKotStatus: (kotId: string, status: KotStatus, reason?: string) => void;
  bulkUpdateItemStock: (itemIds: string[], inStock: boolean, disabledFrom?: string, disabledUntil?: string) => void;
  toggleAddonOption: (groupId: string, optionId: string, isAvailable: boolean) => void;
  toggleAggregator: (id: string) => void;

  // Menu & Admin
  saveMenuItem: (item: Partial<MenuItem> & { id?: string }) => void;
  importMenuItems: (items: MenuItem[]) => void;
  saveMenuHead: (list: 'menuHeads' | 'onlineMenuHeads', patch: Partial<MenuHead>) => void;
  addFloorArea: (name: string) => string;
  saveTaxRule: (rule: Partial<TaxRule> & { id?: string }) => void;
  saveDiscountRule: (rule: Partial<DiscountRule> & { id?: string }) => void;
  saveFloorArea: (area: Partial<FloorArea> & { id?: string }) => void;
  deleteFloorArea: (id: string) => { ok: boolean; error?: string };
  saveTable: (table: Partial<DiningTable> & { id?: string }) => void;
  deleteTable: (id: string) => void;
  addAdvanceOrder: (adv: Omit<AdvanceOrder, 'id' | 'orderNo'>) => void;

  // Customers
  upsertCustomer: (cust: Partial<Customer> & { mobile: string; name: string }) => Customer;
  savePropertySettings: (patch: Partial<PropertySettings>) => void;

  // Table QR Ordering
  pendingQrOrders: PendingQrOrder[];
  qrPanelOpen: boolean;
  setQrPanelOpen: (open: boolean) => void;
  acceptQrOrder: (qrOrder: PendingQrOrder) => Promise<{ ok: boolean; error?: string }>;
  rejectQrOrder: (qrOrderId: string, reason?: string) => Promise<void>;
}

const HospitalityContext = createContext<HospitalityContextValue | null>(null);

function recalcOrder(order: Order): Order {
  const totals = calculateOrderTotals({
    items: order.items,
    discountType: order.discountType,
    discountValue: order.discountValue,
    serviceChargePct: order.serviceChargePct,
    deliveryCharge: order.deliveryCharge,
    containerCharge: order.containerCharge,
    waiterTip: order.waiterTip,
    taxRemoved: order.taxRemoved,
    loyaltyRedeemedAmount: order.loyaltyRedeemedAmount,
  });
  return {
    ...order,
    ...totals,
  };
}

export const HospitalityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, renderState] = useState<HospitalityState>(createSeedState);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [storeStatus, setStoreStatus] = useState('Connecting...');
  const [storeFailed, setStoreFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const saves = useRef(Promise.resolve());
  const loginAttemptMode = useRef<'admin' | 'staff' | null>(null);
  const writer = useRef<((update: React.SetStateAction<HospitalityState>) => void) | null>(null);
  const setState = useCallback((update: React.SetStateAction<HospitalityState>) => writer.current?.(update), []);
  const [route, setRouteState] = useState<AppRoute>(() => routeFromPath(window.location.pathname) ?? 'dashboard');
  const setRoute = useCallback((next: AppRoute) => {
    setRouteState(next);
    navigatePath(routePaths[next]);
  }, []);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [tenderOrderId, setTenderOrderId] = useState<string | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintDocument | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingQrOrders, setPendingQrOrders] = useState<PendingQrOrder[]>([]);
  const [qrPanelOpen, setQrPanelOpen] = useState<boolean>(false);
  const knownQrOrderIds = useRef<Set<string>>(new Set());
  const qrListenerReady = useRef<boolean>(false);
  const [propertyId, setPropertyId] = useState<string>(DEFAULT_PROPERTY_ID);
  const [superAdminMode, setSuperAdminModeState] = useState<boolean>(false);
  const setSuperAdminMode = useCallback((value: boolean) => {
    setSuperAdminModeState(value);
    if (value) navigatePath('/super-admin');
  }, []);

  useEffect(() => {
    const handleLocation = () => {
      if (window.location.pathname.startsWith('/order/')) return;
      if (currentUser && (window.location.pathname === '/login' || window.location.pathname === '/')) {
        if (currentUser.role === 'super_admin' && !writer.current) navigatePath('/super-admin', true);
        else {
          setRouteState('dashboard');
          navigatePath('/dashboard', true);
        }
        return;
      }
      if (window.location.pathname === '/super-admin') {
        if (currentUser?.role === 'super_admin') setSuperAdminModeState(true);
        else if (currentUser) navigatePath('/dashboard', true);
        return;
      }
      const next = routeFromPath(window.location.pathname);
      if (next) {
        if (currentUser?.role === 'super_admin' && !writer.current) {
          setSuperAdminModeState(true);
          navigatePath('/super-admin', true);
          return;
        }
        setRouteState(next);
        if (currentUser?.role === 'super_admin') setSuperAdminModeState(false);
      }
    };
    window.addEventListener('popstate', handleLocation);
    return () => window.removeEventListener('popstate', handleLocation);
  }, [currentUser]);
  const [saasTenants, setSaasTenants] = useState<SaasTenantRecord[]>(() => {
    try {
      const raw = localStorage.getItem('restoos_saas_tenants_v1');
      if (raw) return JSON.parse(raw) as SaasTenantRecord[];
    } catch {
      // ignore
    }
    return [
      {
        propertyId: DEFAULT_PROPERTY_ID,
        restaurantName: 'Saffron Courtyard Hotel & Kitchen',
        tradeName: 'Saffron Courtyard',
        ownerName: 'Aarav Mehta',
        ownerEmail: 'owner@saffroncourtyard.in',
        ownerLoginId: 'manager@1',
        plan: 'PRO',
        subscriptionStatus: 'ACTIVE',
        maxTables: 60,
        maxStaff: 30,
        websiteDomain: 'saffron-courtyard',
        expiresAt: '2027-12-31',
        createdAt: new Date().toISOString(),
      },
    ];
  });

  const openAdminTenant = useRef<((id: string) => void) | null>(null);
  const tenantDirectory = useRef(saasTenants);
  tenantDirectory.current = saasTenants;

  useEffect(() => {
    try {
      localStorage.setItem('restoos_saas_tenants_v1', JSON.stringify(saasTenants));
    } catch {
      // ignore
    }
  }, [saasTenants]);

  useEffect(() => {
    if (!superAdminMode) return;
    listSaasTenants().then((remote) => {
      if (remote.length > 0) {
        setSaasTenants(remote);
      }
    });
  }, [superAdminMode]);

  const notify = useCallback((message: string, kind: ToastItem['kind'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let endSession = () => {};
    const unsubscribe = onAuthStateChanged(auth, account => {
      endSession();
      openAdminTenant.current = null;
      writer.current = null;
      setCurrentUser(null);
      setActiveOrderId(null);
      setTenderOrderId(null);
      setPrintDoc(null);
      setRouteState(routeFromPath(window.location.pathname) ?? 'dashboard');
      renderState(createSeedState());
      setStoreFailed(false);
      setSaving(false);
      setStoreStatus(account ? 'Loading Firestore data...' : '');
      if (!account) {
        if (window.location.pathname === '/') navigatePath('/login', true);
        return;
      }
      let active = true;
      let requested = 0;
      let revision = -1;
      let pending = 0;
      let sequence = Promise.resolve();
      let snapshot: HospitalityState;
      const fail = (err: Error) => {
        if (!active) return;
        active = false;
        writer.current = null;
        setStoreFailed(true);
        setStoreStatus(err.message);
      };
      let adminUser: StaffUser | null = null;
      let sessionProperty = DEFAULT_PROPERTY_ID;
      const refresh = async (remoteRevision: number) => {
        const request = ++requested;
        if (pending || remoteRevision === revision) return;
        const loaded = await readOperations(sessionProperty);
        if (!active || request !== requested || pending || loaded.revision !== remoteRevision) return;
        const user = adminUser ?? loaded.state.staff.find(member => member.id === account.uid && member.isActive);
        if (!user) throw new Error('This account needs an active staff profile for this property.');
        if (sessionProperty === DEFAULT_PROPERTY_ID && loaded.empty) {
          const initial = { ...createSeedState(), staff: loaded.state.staff, property: { ...loaded.state.property } };
          if (!loaded.empty) {
            if (loaded.state.floorAreas.length > 0) initial.floorAreas = loaded.state.floorAreas;
            if (loaded.state.menuHeads.length > 0) initial.menuHeads = loaded.state.menuHeads;
            if (loaded.state.taxRules.length > 0) initial.taxRules = loaded.state.taxRules;
          }
          // Import this terminal's previous data only when no operational records exist.
          const legacy = localStorage.getItem('hospitflow_state_v1');
          if (legacy) {
            const parsed = JSON.parse(legacy);
            for (const key of Object.keys(initial) as (keyof HospitalityState)[]) {
              if (key !== 'staff' && key in parsed) Object.assign(initial, { [key]: parsed[key] });
            }
          }
          await saveOperations(loaded.state, initial, remoteRevision, sessionProperty);
          return;
        }
        if (loaded.needsMenuImport) {
          await importRestaurantMenu(sessionProperty, loaded.state, remoteRevision);
          return;
        }
        snapshot = loaded.state;
        revision = loaded.revision;
        renderState(snapshot);
        setCurrentUser(user);
        if (window.location.pathname === '/' || window.location.pathname === '/login' || window.location.pathname === '/super-admin' || !routeFromPath(window.location.pathname)) {
          setRouteState('dashboard');
          navigatePath('/dashboard', true);
        }
        setStoreStatus('');
        writer.current = update => {
          requested++;
          const before = snapshot;
          snapshot = typeof update === 'function' ? update(before) : update;
          const after = snapshot;
          renderState(after);
          pending++;
          setSaving(true);
          sequence = sequence.then(async () => {
            if (!active) return;
            await saveOperations(before, after, revision, sessionProperty);
            revision++;
          }).catch(error => fail(new Error('Changes were not saved. ' + error.message))).finally(() => {
            pending--;
            if (!pending && active) setSaving(false);
            if (active && !pending && latestRevision > revision) void refresh(latestRevision).catch(fail);
          });
          saves.current = sequence;
        };
      };
      let latestRevision = -1;
      let stop = () => {};
      const subscribeProperty = () => {
        stop = watchRevision(value => {
          latestRevision = value;
          void refresh(value).catch(fail);
        }, err => fail(('code' in err && err.code === 'permission-denied') ? new Error('Signed in, but this account cannot open the restaurant. Ask your Firebase administrator to check tenant provisioning, staff membership and subscription status.') : err), sessionProperty);
      };
      const openAccount = async () => {
        const token = await account.getIdTokenResult();
        const isAdmin = token.claims.superAdmin === true ||
          (await getDoc(doc(db, 'saasPlatform', 'superAdmin'))).data()?.uids?.includes(account.uid);
        if (!active) return;
        if (isAdmin && loginAttemptMode.current === 'staff') return;
        if (!isAdmin && loginAttemptMode.current === 'admin') return;
        loginAttemptMode.current = null;
        if (isAdmin) {
          adminUser = { id: account.uid, username: account.email ?? '', password: '', fullName: 'Platform Super Admin',
            role: 'super_admin', pinCode: '', isActive: true };
          setCurrentUser(adminUser);
          openAdminTenant.current = async id => {
            writer.current = null;
            setStoreStatus('Loading Firestore data...');
            await sequence;
            if (!active) return;
            stop();
            requested++;
            revision = -1;
            latestRevision = -1;
            sessionProperty = id;
            setPropertyId(id);
            setSuperAdminMode(false);
            setRoute('pos-tables');
            setActiveOrderId(null);
            setTenderOrderId(null);
            setPrintDoc(null);
            subscribeProperty();
          };
          setSuperAdminMode(true);
          setStoreStatus('');
          return;
        }
        const membership = await getDocs(query(collection(db, 'saasUsers'), where('uid', '==', account.uid), limit(1)));
        if (!active) return;
        const profile = membership.docs[0]?.data();
        if (profile && profile.status !== 'ACTIVE') throw new Error('This restaurant login is inactive.');
        const localTenant = tenantDirectory.current.find(t => t.ownerEmail.toLowerCase() === account.email?.toLowerCase());
        sessionProperty = profile?.propertyId ?? localTenant?.propertyId ?? DEFAULT_PROPERTY_ID;
        setPropertyId(sessionProperty);
        subscribeProperty();
      };
      void openAccount().catch(fail);
      endSession = () => { active = false; stop(); };
    });
    return () => { unsubscribe(); endSession(); writer.current = null; };
  }, []);

  const login = useCallback(async (email: string, password: string, remember: boolean, adminOnly = false) => {
    const cleanId = email.trim().toLowerCase();
    loginAttemptMode.current = adminOnly ? 'admin' : 'staff';
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      const tenant = tenantDirectory.current.find(
        t => t.ownerLoginId?.trim().toLowerCase() === cleanId || t.propertyId?.trim().toLowerCase() === cleanId
      );
      const ownerEmail = tenant?.ownerEmail ?? cleanId;
      if (!tenant && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanId)) {
        loginAttemptMode.current = null;
        return { ok: false, error: 'This terminal does not recognize that login ID. Use the owner email entered when the restaurant was created.' };
      }
      const cred = await signInWithEmailAndPassword(auth, ownerEmail, password);
      const token = await cred.user.getIdTokenResult();
      const isAdmin = token.claims.superAdmin === true ||
        (await getDoc(doc(db, 'saasPlatform', 'superAdmin'))).data()?.uids?.includes(cred.user.uid);
      if (isAdmin && !adminOnly) {
        loginAttemptMode.current = null;
        await signOut(auth);
        return { ok: false, error: 'Super Admin accounts can only sign in at /admin.' };
      }
      if (!isAdmin && adminOnly) {
        loginAttemptMode.current = null;
        await signOut(auth);
        return { ok: false, error: 'Only Super Admin accounts can sign in at /admin.' };
      }
      return { ok: true };
    } catch (error) {
      loginAttemptMode.current = null;
      const code = (error as { code?: string })?.code;
      if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(code ?? '')) {
        return { ok: false, error: 'Email or password not recognized. Use your registered staff email or select Forgot password.' };
      }
      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        return { ok: false, error: 'Email/password sign-in is not configured. Ask the project administrator to enable it in Firebase Authentication. (' + code + ')' };
      }
      return { ok: false, error: error instanceof Error ? error.message : 'Sign-in failed' };
    }
  }, [notify]);
  const logout = useCallback(async () => {
    const wasAdmin = currentUser?.role === 'super_admin';
    writer.current = null;
    setCurrentUser(null);
    setSuperAdminMode(false);
    navigatePath(wasAdmin ? '/admin' : '/login');
    setStoreStatus('Signing out...');
    await saves.current;
    await signOut(auth).catch(error => { setStoreFailed(true); setStoreStatus(error.message); });
  }, [currentUser]);

  const createRestaurantTenant = useCallback(
    async (input: {
      restaurantName: string;
      tradeName: string;
      propertyId: string;
      domainSlug: string;
      ownerName: string;
      ownerEmail: string;
      ownerLoginId: string;
      ownerPassword: string;
      plan: SaasTenantRecord['plan'];
      subscriptionStatus: SaasTenantRecord['subscriptionStatus'];
      maxTables: number;
      maxStaff: number;
    }) => {
      const cleanId = input.propertyId.trim();
      if (!/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
        return { ok: false, error: 'Use letters, numbers, hyphens, or underscores in the Property ID.' };
      }
      if (!cleanId || !input.restaurantName.trim() || !input.ownerEmail.trim() || input.ownerPassword.length < 6) {
        return { ok: false, error: 'Restaurant name, Property ID, Owner Email, and Password (min 6 chars) are required.' };
      }
      if (!auth.currentUser || currentUser?.role !== 'super_admin') return { ok: false, error: 'Sign in with a Firebase platform administrator email to create a live restaurant. The local preview cannot provision accounts.' };
      if ((await getDoc(doc(db, 'saasTenants', cleanId))).exists()) {
        return { ok: false, error: `Property ID "${cleanId}" already exists.` };
      }
      const record: SaasTenantRecord = {
        propertyId: cleanId,
        restaurantName: input.restaurantName.trim(),
        tradeName: input.tradeName.trim() || input.restaurantName.trim(),
        ownerName: input.ownerName.trim() || 'Owner',
        ownerEmail: input.ownerEmail.trim(),
        ownerLoginId: input.ownerLoginId.trim() || input.ownerEmail.trim(),
        plan: input.plan,
        subscriptionStatus: input.subscriptionStatus,
        maxTables: input.maxTables,
        maxStaff: input.maxStaff,
        websiteDomain: input.domainSlug.trim() || cleanId,
        expiresAt: '2027-12-31',
        createdAt: new Date().toISOString(),
      };
      try {
        await provisionTenant(record, input.ownerPassword);
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Restaurant provisioning failed.' };
      }
      setSaasTenants((prev) => [record, ...prev.filter(t => t.propertyId !== cleanId)]);
      notify(`Created restaurant "${record.restaurantName}" (${cleanId})`);
      return { ok: true };
    },
    [currentUser, notify]
  );

  const updateTenantSubscription = useCallback(
    async (targetPropertyId: string, status: SaasTenantRecord['subscriptionStatus'], plan?: SaasTenantRecord['plan']) => {
      setSaasTenants((prev) =>
        prev.map((t) =>
          t.propertyId === targetPropertyId ? { ...t, subscriptionStatus: status, ...(plan ? { plan } : {}) } : t
        )
      );
      await updateSaasTenantStatus(targetPropertyId, status, plan);
      notify(`Updated ${targetPropertyId} to ${status}`);
    },
    [notify]
  );

  const switchTenant = useCallback((id: string) => openAdminTenant.current?.(id), []);

  const openOrderForTable = useCallback(
    (tableId: string) => {
      const existing = state.orders.find(
        (o) => o.tableId === tableId && (o.status === 'running' || o.status === 'pending_tender')
      );
      if (existing) {
        setActiveOrderId(existing.id);
        setRoute('pos-billing');
        return existing.id;
      }
      const table = state.tables.find((t) => t.id === tableId);

      const newOrder: Order = {
        id: uid('ord'),
        orderType: 'dine_in',
        tableId,
        tableLabel: table?.tableName || 'Table',
        customerName: 'Walk-in Guest',
        waiterName: currentUser?.fullName || 'Vikram Singh',
        pax: table?.pax || 2,
        billComment: '',
        status: 'running',
        items: [],
        discountType: 'fixed',
        discountValue: 0,
        discountAmount: 0,
        serviceChargePct: 0,
        serviceChargeAmount: 0,
        deliveryCharge: 0,
        containerCharge: 0,
        waiterTip: 0,
        taxRemoved: false,
        loyaltyRedeemedPts: 0,
        loyaltyRedeemedAmount: 0,
        earnedPoints: 0,
        subTotal: 0,
        taxAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        roundOff: 0,
        total: 0,
        paidAmount: 0,
        creditDue: 0,
        cashReturn: 0,
        payments: [],
        ebillSent: false,
        createdAt: new Date().toISOString(),
        createdBy: currentUser?.fullName || 'Staff',
      };

      setState((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }));
      setActiveOrderId(newOrder.id);
      setRoute('pos-billing');
      return newOrder.id;
    },
    [state.orders, state.tables, currentUser]
  );

  const startCounterOrder = useCallback(
    (mode: 'self_service' | 'delivery') => {
      const newOrder: Order = {
        id: uid('ord'),
        orderType: mode,
        tableLabel: mode === 'delivery' ? 'Delivery' : 'Self Service',
        customerName: mode === 'delivery' ? '' : 'Walk-in',
        waiterName: currentUser?.fullName || 'Priya Sharma',
        deliveryBoyName: mode === 'delivery' ? 'Karan Patel' : undefined,
        pax: 1,
        billComment: '',
        status: 'running',
        items: [],
        discountType: 'fixed',
        discountValue: 0,
        discountAmount: 0,
        serviceChargePct: 0,
        serviceChargeAmount: 0,
        deliveryCharge: mode === 'delivery' ? 40 : 0,
        containerCharge: mode === 'delivery' ? 20 : 0,
        waiterTip: 0,
        taxRemoved: false,
        loyaltyRedeemedPts: 0,
        loyaltyRedeemedAmount: 0,
        earnedPoints: 0,
        subTotal: 0,
        taxAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        roundOff: 0,
        total: 0,
        paidAmount: 0,
        creditDue: 0,
        cashReturn: 0,
        payments: [],
        ebillSent: false,
        createdAt: new Date().toISOString(),
        createdBy: currentUser?.fullName || 'Staff',
      };
      setState((prev) => ({ ...prev, orders: [newOrder, ...prev.orders] }));
      setActiveOrderId(newOrder.id);
      setRoute('pos-billing');
      return newOrder.id;
    },
    [currentUser]
  );

  const mergeTables = useCallback(
    (tableIds: string[], mergedName: string) => {
      if (tableIds.length < 2) return { ok: false, error: 'Select at least 2 available tables to merge.' };
      if (!mergedName.trim()) return { ok: false, error: 'Enter a merged table name.' };
      const selected = state.tables.filter((t) => tableIds.includes(t.id));
      if (selected.some((t) => t.status !== 'available')) {
        return { ok: false, error: 'Only available tables can be merged.' };
      }
      const totalPax = selected.reduce((s, t) => s + t.pax, 0);
      const areaId = selected[0].areaId;
      const newTable: DiningTable = {
        id: uid('tb-merge'),
        areaId,
        tableName: mergedName.trim(),
        pax: totalPax,
        description: `Merged (${selected.map((s) => s.tableName).join(' + ')})`,
        status: 'available',
        mergedFromIds: tableIds,
        isActive: true,
      };
      setState((prev) => ({
        ...prev,
        tables: [
          ...prev.tables.map((t) => (tableIds.includes(t.id) ? { ...t, status: 'merged' as const, isActive: false } : t)),
          newTable,
        ],
      }));
      notify(`Merged tables into "${mergedName.trim()}" (${totalPax} PAX)`);
      return { ok: true };
    },
    [state.tables, notify]
  );

  const splitTableOrder = useCallback(
    (sourceTableId: string) => {
      const source = state.tables.find((t) => t.id === sourceTableId);
      if (!source) return;
      const splitTable: DiningTable = {
        id: uid('tb-split'),
        areaId: source.areaId,
        tableName: `${source.tableName}-B`,
        pax: Math.max(1, Math.floor(source.pax / 2)),
        description: `Split from ${source.tableName}`,
        status: 'available',
        isActive: true,
      };
      setState((prev) => ({ ...prev, tables: [...prev.tables, splitTable] }));
      notify(`Created split table ${splitTable.tableName}`);
    },
    [state.tables, notify]
  );

  const moveOrderToTable = useCallback(
    (orderId: string, targetTableId: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      const target = state.tables.find((t) => t.id === targetTableId);
      if (!order || !target) return { ok: false, error: 'Table not found.' };
      if (target.status !== 'available') return { ok: false, error: `${target.tableName} is not available.` };
      const oldTableId = order.tableId;
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, tableId: target.id, tableLabel: target.tableName } : o
        ),
        kots: prev.kots.map((k) => (k.orderId === orderId ? { ...k, tableLabel: target.tableName } : k)),
        tables: prev.tables.map((t) => {
          if (t.id === oldTableId) return { ...t, status: 'available' as const };
          if (t.id === target.id) return { ...t, status: order.status === 'pending_tender' ? 'pending_tender' : 'running' };
          return t;
        }),
      }));
      notify(`Moved order to ${target.tableName}`);
      return { ok: true };
    },
    [state.orders, state.tables, notify]
  );

  const addItemToOrder = useCallback((orderId: string, item: Omit<OrderItem, 'id' | 'status'>) => {
    setState((prev) => {
      let tableIdToActivate: string | undefined;
      const orders = prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        tableIdToActivate = o.tableId;
        const existingIdx = o.items.findIndex(
          (i) =>
            i.status === 'draft' &&
            i.menuItemId === item.menuItemId &&
            i.variationName === item.variationName &&
            i.comment === item.comment &&
            JSON.stringify(i.addons) === JSON.stringify(item.addons) &&
            !item.isOpenItem
        );
        let nextItems: OrderItem[];
        if (existingIdx >= 0) {
          nextItems = o.items.map((it, idx) => (idx === existingIdx ? { ...it, qty: it.qty + item.qty } : it));
        } else {
          nextItems = [...o.items, { ...item, id: uid('oi'), status: 'draft' }];
        }
        return recalcOrder({ ...o, items: nextItems });
      });
      const tables = tableIdToActivate
        ? prev.tables.map((t) => (t.id === tableIdToActivate && t.status === 'available' ? { ...t, status: 'running' as const } : t))
        : prev.tables;
      return { ...prev, orders, tables };
    });
  }, []);

  const updateOrderItemQty = useCallback((orderId: string, orderItemId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = o.items
          .map((i) => (i.id === orderItemId ? { ...i, qty: i.qty + delta } : i))
          .filter((i) => i.qty > 0);
        return recalcOrder({ ...o, items: nextItems });
      }),
    }));
  }, []);

  const removeOrderItem = useCallback((orderId: string, orderItemId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        return recalcOrder({ ...o, items: o.items.filter((i) => i.id !== orderItemId) });
      }),
    }));
  }, []);

  const updateOrderMeta = useCallback((orderId: string, patch: Partial<Order>) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? recalcOrder({ ...o, ...patch }) : o)),
    }));
  }, []);

  const switchOrderMode = useCallback((orderId: string, mode: OrderType) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        return recalcOrder({
          ...o,
          orderType: mode,
          tableId: mode === 'dine_in' ? o.tableId : undefined,
          tableLabel: mode === 'delivery' ? 'Delivery' : mode === 'self_service' ? 'Self Service' : o.tableLabel || 'Table',
          deliveryCharge: mode === 'delivery' ? Math.max(o.deliveryCharge, 40) : 0,
        });
      }),
    }));
  }, []);

  const fireKot = useCallback(
    (orderId: string, opts?: { isNcKot?: boolean; print?: boolean }) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      const draftItems = order.items.filter((i) => i.status === 'draft');
      if (draftItems.length === 0) {
        notify('No new items to send to kitchen.', 'warning');
        return { ok: false, error: 'No new draft items to fire KOT.' };
      }

      const kotNo = `KOT-${state.kotCounter}`;
      const kotId = uid('kot');
      const isNc = Boolean(opts?.isNcKot);

      const newKot: KotTicket = {
        id: kotId,
        kotNo,
        orderId: order.id,
        orderType: order.orderType,
        tableLabel: order.tableLabel || order.orderType,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        isNcKot: isNc,
        status: 'running',
        items: draftItems.map((i) => ({
          itemName: i.itemName,
          variationName: i.variationName,
          addons: i.addons.map((a) => a.name),
          qty: i.qty,
          comment: i.comment,
        })),
        createdAt: new Date().toISOString(),
        createdBy: currentUser?.fullName || 'Staff',
      };

      setState((prev) => ({
        ...prev,
        kotCounter: prev.kotCounter + 1,
        kots: [newKot, ...prev.kots],
        orders: prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          const updatedItems = o.items.map((i) =>
            i.status === 'draft' ? { ...i, status: 'kot' as const, kotId, isNc: isNc || i.isNc } : i
          );
          return recalcOrder({ ...o, items: updatedItems });
        }),
        tables: order.tableId
          ? prev.tables.map((t) => (t.id === order.tableId ? { ...t, status: 'running' as const } : t))
          : prev.tables,
      }));

      notify(`${isNc ? 'NC ' : ''}${kotNo} fired to Kitchen (${draftItems.length} items)`);
      if (opts?.print) {
        setPrintDoc({ kind: 'kot', kotId, orderId: order.id });
      }
      return { ok: true, kotId };
    },
    [state.orders, state.kotCounter, currentUser, notify]
  );

  const generateBill = useCallback(
    (orderId: string, opts?: { print?: boolean }) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.items.length === 0) {
        notify('Add items before generating a bill.', 'warning');
        return { ok: false, error: 'Order is empty.' };
      }
      if (order.orderType === 'delivery' && !order.customerName) {
        notify('Customer details are required for Delivery orders.', 'error');
        return { ok: false, error: 'Customer required for Delivery.' };
      }

      const billNo = order.billNo || `${state.property.invoicePrefix}-${state.billCounter}`;
      const incrementBill = !order.billNo;

      // Also auto-fire any remaining draft items into a KOT
      const draftItems = order.items.filter((i) => i.status === 'draft');
      let addedKot: KotTicket | null = null;
      let nextKotCounter = state.kotCounter;
      if (draftItems.length > 0) {
        const kotNo = `KOT-${nextKotCounter}`;
        nextKotCounter += 1;
        addedKot = {
          id: uid('kot'),
          kotNo,
          orderId: order.id,
          orderType: order.orderType,
          tableLabel: order.tableLabel || order.orderType,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          isNcKot: false,
          status: 'pending_for_bill',
          items: draftItems.map((i) => ({
            itemName: i.itemName,
            variationName: i.variationName,
            addons: i.addons.map((a) => a.name),
            qty: i.qty,
            comment: i.comment,
          })),
          createdAt: new Date().toISOString(),
          createdBy: currentUser?.fullName || 'Staff',
        };
      }

      setState((prev) => ({
        ...prev,
        billCounter: incrementBill ? prev.billCounter + 1 : prev.billCounter,
        kotCounter: nextKotCounter,
        kots: [
          ...(addedKot ? [addedKot] : []),
          ...prev.kots.map((k) => (k.orderId === orderId && k.status !== 'cancelled' ? { ...k, status: 'pending_for_bill' as const } : k)),
        ],
        orders: prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          const billed = recalcOrder({
            ...o,
            billNo,
            status: 'pending_tender',
            items: o.items.map((i) => (i.status === 'draft' ? { ...i, status: 'kot' as const, kotId: addedKot?.id } : i)),
          });
          return recordBillEvent(billed, { ...eventDetails(billed, currentUser), kind: 'issued' });
        }),
        tables: order.tableId
          ? prev.tables.map((t) => (t.id === order.tableId ? { ...t, status: 'pending_tender' as const } : t))
          : prev.tables,
      }));

      notify(`Bill #${billNo} generated — pending tender.`);
      if (opts?.print) {
        if (order.qrOrderIds?.length) {
          for (const qrId of order.qrOrderIds) {
            void updateDoc(doc(db, 'orders', qrId), {
              status: 'completed',
              billNo,
              completedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
        setPrintDoc({ kind: 'bill', orderId });
      }
      return { ok: true };
    },
    [state.orders, state.billCounter, state.kotCounter, state.property.invoicePrefix, currentUser, notify]
  );

  const settleOrder = useCallback(
    (
      orderId: string,
      params: {
        payments: { method: PaymentMethod; amount: number; txnNumber?: string }[];
        discountType?: 'pct' | 'fixed';
        discountValue?: number;
        discountCode?: string;
        serviceChargePct?: number;
        deliveryCharge?: number;
        containerCharge?: number;
        waiterTip?: number;
        taxRemoved?: boolean;
        loyaltyRedeemedPts?: number;
        complimentary?: boolean;
        print?: boolean;
        ebill?: boolean;
      }
    ) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.items.length === 0) {
        return { ok: false, error: 'Order has no items.' };
      }

      const loyaltyPts = params.loyaltyRedeemedPts ?? order.loyaltyRedeemedPts;
      const loyaltyAmount = loyaltyPts; // 1 pt = ₹1

      const updatedOrder = recalcOrder({
        ...order,
        discountType: params.discountType ?? order.discountType,
        discountValue: params.discountValue ?? order.discountValue,
        discountCode: params.discountCode ?? order.discountCode,
        serviceChargePct: params.serviceChargePct ?? order.serviceChargePct,
        deliveryCharge: params.deliveryCharge ?? order.deliveryCharge,
        containerCharge: params.containerCharge ?? order.containerCharge,
        waiterTip: params.waiterTip ?? order.waiterTip,
        taxRemoved: params.taxRemoved ?? order.taxRemoved,
        loyaltyRedeemedPts: loyaltyPts,
        loyaltyRedeemedAmount: loyaltyAmount,
      });

      const billNo = updatedOrder.billNo || `${state.property.invoicePrefix}-${state.billCounter}`;
      const incrementBill = !updatedOrder.billNo;
      const nowISO = new Date().toISOString();

      const finalPayments: PaymentEntry[] = params.complimentary
        ? []
        : params.payments
            .filter((p) => p.amount > 0)
            .map((p) => ({ id: uid('pay'), method: p.method, amount: p.amount, txnNumber: p.txnNumber || '', paidAt: nowISO }));

      const paidTotal = finalPayments.reduce((s, p) => s + p.amount, 0);
      const cashReturn = Math.max(0, Number((paidTotal - updatedOrder.total).toFixed(2)));
      const creditDue = params.complimentary ? 0 : Math.max(0, Number((updatedOrder.total - paidTotal).toFixed(2)));
      const earnedPoints = params.complimentary ? 0 : Math.floor(updatedOrder.total / 100);

      // Auto-fire draft items to KOT if settling directly via F9
      const draftItems = updatedOrder.items.filter((i) => i.status === 'draft');
      let newKot: KotTicket | null = null;
      let nextKotCounter = state.kotCounter;
      if (draftItems.length > 0) {
        newKot = {
          id: uid('kot'),
          kotNo: `KOT-${nextKotCounter}`,
          orderId: updatedOrder.id,
          orderType: updatedOrder.orderType,
          tableLabel: updatedOrder.tableLabel || updatedOrder.orderType,
          customerName: updatedOrder.customerName,
          customerPhone: updatedOrder.customerPhone,
          isNcKot: Boolean(params.complimentary),
          status: 'complete',
          items: draftItems.map((i) => ({
            itemName: i.itemName,
            variationName: i.variationName,
            addons: i.addons.map((a) => a.name),
            qty: i.qty,
            comment: i.comment,
          })),
          createdAt: nowISO,
          createdBy: currentUser?.fullName || 'Staff',
        };
        nextKotCounter += 1;
      }

      const settledOrder: Order = {
        ...updatedOrder,
        billNo,
        status: params.complimentary ? 'complimentary' : 'complete',
        payments: finalPayments,
        paidAmount: paidTotal,
        cashReturn,
        creditDue,
        earnedPoints,
        ebillSent: Boolean(params.ebill),
        settledAt: nowISO,
        items: updatedOrder.items.map((i) => ({ ...i, status: 'kot' })),
      };

      setState((prev) => ({
        ...prev,
        billCounter: incrementBill ? prev.billCounter + 1 : prev.billCounter,
        kotCounter: nextKotCounter,
        orders: prev.orders.map(o => o.id === orderId ? recordBillEvent(settledOrder, {
          ...eventDetails(settledOrder, currentUser, nowISO),
          kind: params.complimentary ? 'complimentary' : 'settled',
        }) : o),
        kots: [
          ...(newKot ? [newKot] : []),
          ...prev.kots.map((k) => (k.orderId === orderId && k.status !== 'cancelled' ? { ...k, status: 'complete' as const } : k)),
        ],
        tables: updatedOrder.tableId
          ? prev.tables.map((t) => (t.id === updatedOrder.tableId ? { ...t, status: 'available' as const } : t))
          : prev.tables,
        customers: updatedOrder.customerId
          ? prev.customers.map((c) =>
              c.id === updatedOrder.customerId
                ? { ...c, loyaltyPoints: Math.max(0, c.loyaltyPoints - loyaltyPts + earnedPoints) }
                : c
            )
          : prev.customers,
      }));

      setTenderOrderId(null);
      if (activeOrderId === orderId) setActiveOrderId(null);

      if (params.complimentary) {
        notify(`Bill #${billNo} saved as Complimentary`);
      } else {
        notify(`Bill #${billNo} settled (₹${settledOrder.total.toFixed(2)})`);
      }

      if (params.print) {
        setPrintDoc({ kind: 'bill', orderId });
      }
      if (order.qrOrderIds?.length) {
        for (const qrId of order.qrOrderIds) {
          void updateDoc(doc(db, 'orders', qrId), {
            status: 'completed',
            billNo,
            completedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
      return { ok: true };
    },
    [state.orders, state.billCounter, state.kotCounter, state.property.invoicePrefix, currentUser, activeOrderId, notify]
  );

  const voidBill = useCallback(
    (orderId: string, reason: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.status === 'cancelled' || !reason.trim()) return;
      setState(prev => cancelBill(prev, orderId, reason, currentUser));
      setActiveOrderId(id => id === orderId ? null : id);
      setTenderOrderId(id => id === orderId ? null : id);
      notify(`Bill #${order.billNo || order.id} cancelled`, 'warning');
    },
    [state.orders, currentUser, notify]
  );

  const updateBillPaymentMethod = useCallback(
    (orderId: string, paymentId: string, method: PaymentMethod) => {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return;
      const corrected = correctPayment(order, paymentId, method, currentUser);
      if (corrected === order) return;
      setState(prev => ({
        ...prev,
        orders: prev.orders.map(o => o.id !== orderId ? o :
          o === order ? corrected : correctPayment(o, paymentId, method, currentUser)),
      }));
      notify(`Payment mode updated to ${paymentNames[method]}`);
    },
    [state.orders, currentUser, notify]
  );

  const updateKotStatus = useCallback(
    (kotId: string, status: KotStatus, reason?: string) => {
      setState((prev) => ({
        ...prev,
        kots: prev.kots.map((k) => (k.id === kotId ? { ...k, status, cancelReason: reason ?? k.cancelReason } : k)),
      }));
      notify(`KOT status updated to ${status.replace('_', ' ')}`);
    },
    [notify]
  );

  const bulkUpdateItemStock = useCallback(
    (itemIds: string[], inStock: boolean, disabledFrom?: string, disabledUntil?: string) => {
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          itemIds.includes(m.id) ? { ...m, inStock, disabledFrom: inStock ? undefined : disabledFrom, disabledUntil: inStock ? undefined : disabledUntil } : m
        ),
      }));
      notify(`${itemIds.length} item(s) marked ${inStock ? 'In Stock' : 'Out of Stock'}`);
    },
    [notify]
  );

  const toggleAddonOption = useCallback(
    (groupId: string, optionId: string, isAvailable: boolean) => {
      setState((prev) => ({
        ...prev,
        addonGroups: prev.addonGroups.map((g) =>
          g.id === groupId
            ? { ...g, options: g.options.map((o) => (o.id === optionId ? { ...o, isAvailable } : o)) }
            : g
        ),
      }));
      notify(`Add-on option ${isAvailable ? 'enabled' : 'disabled'}`);
    },
    [notify]
  );

  const toggleAggregator = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        aggregators: prev.aggregators.map((a) =>
          a.id === id ? { ...a, isOnline: !a.isOnline, lastToggledAt: new Date().toISOString() } : a
        ),
      }));
      notify('Channel availability updated');
    },
    [notify]
  );

  const importMenuItems = useCallback((items: MenuItem[]) => {
    if (!writer.current) throw new Error('Wait for the restaurant catalog to finish loading.');
    setState(prev => {
      const existing = new Set(prev.menuItems.map(item => item.itemCode.trim().toLowerCase()));
      if (items.some(item => existing.has(item.itemCode.toLowerCase()))) {
        throw new Error('An item code already exists. Review the workbook and try again.');
      }
      return { ...prev, menuItems: [...items, ...prev.menuItems] };
    });
    notify(items.length + ' menu items added');
  }, [notify, setState]);

  const saveMenuItem = useCallback(
    (item: Partial<MenuItem> & { id?: string }) => {
      setState((prev) => {
        if (item.id) {
          return {
            ...prev,
            menuItems: prev.menuItems.map((m) => (m.id === item.id ? { ...m, ...item } : m)),
          };
        }
        const created: MenuItem = {
          id: uid('mi'),
          menuHeadId: item.menuHeadId || prev.menuHeads[0]?.id || 'cat-starters',
          itemName: item.itemName || 'New Dish',
          itemCode: item.itemCode || String(100 + prev.menuItems.length + 1),
          hsnCode: item.hsnCode || '996331',
          pricePos: item.pricePos ?? 150,
          priceOnline: item.priceOnline ?? item.pricePos ?? 165,
          taxRuleId: item.taxRuleId || 'tax-gst5',
          taxType: item.taxType || 'exclusive',
          itemType: item.itemType || 'veg',
          description: item.description || '',
          imageUrl: item.imageUrl || '',
          isPopular: Boolean(item.isPopular),
          ignoreSellingReport: Boolean(item.ignoreSellingReport),
          inStock: item.inStock ?? true,
          isActive: item.isActive ?? true,
        };
        return { ...prev, menuItems: [created, ...prev.menuItems] };
      });
      notify(item.id ? 'Menu item updated' : 'Menu item added');
    },
    [notify]
  );

  const saveMenuHead = useCallback((list: 'menuHeads' | 'onlineMenuHeads', patch: Partial<MenuHead>) => {
    setState(prev => {
      const heads = prev[list];
      if (patch.id) return { ...prev, [list]: heads.map(head => head.id === patch.id ? { ...head, ...patch } : head) };
      const name = patch.name?.trim();
      if (!name) return prev;
      const sortOrder = heads.reduce((last, head) => Math.max(last, head.sortOrder || 0), 0) + 1;
      return { ...prev, [list]: [...heads, { ...patch, id: uid('cat'), name, sortOrder, isActive: true }] };
    });
  }, [setState]);

  const addFloorArea = useCallback((name: string) => {
    const id = uid('area');
    setState(prev => ({
      ...prev,
      floorAreas: [...prev.floorAreas, {
        id, name: name.trim(), sortOrder: prev.floorAreas.reduce((max, area) => Math.max(max, area.sortOrder || 0), 0) + 1,
      }],
    }));
    notify('Floor area added');
    return id;
  }, [setState, notify]);

  const saveTaxRule = useCallback(
    (rule: Partial<TaxRule> & { id?: string }) => {
      setState((prev) => {
        if (rule.id) {
          return { ...prev, taxRules: prev.taxRules.map((t) => (t.id === rule.id ? { ...t, ...rule } : t)) };
        }
        const rate = rule.totalRatePct ?? 5;
        const created: TaxRule = {
          id: uid('tax'),
          name: rule.name || `GST@${rate}`,
          totalRatePct: rate,
          components: rule.components || [
            { name: `CGST@${rate / 2}`, rate: rate / 2 },
            { name: `SGST@${rate / 2}`, rate: rate / 2 },
          ],
          isActive: true,
        };
        return { ...prev, taxRules: [...prev.taxRules, created] };
      });
      notify('Tax rule saved');
    },
    [notify]
  );

  const saveDiscountRule = useCallback(
    (rule: Partial<DiscountRule> & { id?: string }) => {
      setState((prev) => {
        if (rule.id) {
          return { ...prev, discounts: prev.discounts.map((d) => (d.id === rule.id ? { ...d, ...rule } : d)) };
        }
        const created: DiscountRule = {
          id: uid('disc'),
          code: (rule.code || 'PROMO').toUpperCase(),
          name: rule.name || 'Promo Discount',
          discountType: rule.discountType || 'pct',
          value: rule.value ?? 10,
          channel: rule.channel || 'all',
          scope: rule.scope || 'all',
          isActive: true,
        };
        return { ...prev, discounts: [...prev.discounts, created] };
      });
      notify('Discount rule saved');
    },
    [notify]
  );

  const saveFloorArea = useCallback(
    (area: Partial<FloorArea> & { id?: string }) => {
      setState((prev) => {
        if (area.id) {
          return {
            ...prev,
            floorAreas: prev.floorAreas.map((a) => (a.id === area.id ? { ...a, ...area } : a)),
          };
        }
        const created: FloorArea = {
          id: uid('area'),
          name: area.name?.trim() || `Section ${prev.floorAreas.length + 1}`,
          sortOrder: area.sortOrder ?? prev.floorAreas.length + 1,
        };
        return { ...prev, floorAreas: [...prev.floorAreas, created] };
      });
      notify(area.id ? 'Floor area updated' : 'Floor area added');
    },
    [notify, setState]
  );

  const deleteFloorArea = useCallback(
    (id: string) => {
      const hasTables = state.tables.some((t) => t.areaId === id && t.isActive);
      if (hasTables) {
        return { ok: false, error: 'Remove or reassign tables in this floor area first.' };
      }
      setState((prev) => ({
        ...prev,
        floorAreas: prev.floorAreas.filter((a) => a.id !== id),
      }));
      notify('Floor area deleted', 'info');
      return { ok: true };
    },
    [state.tables, notify, setState]
  );

  const saveTable = useCallback(
    (table: Partial<DiningTable> & { id?: string }) => {
      setState((prev) => {
        if (table.id) {
          return { ...prev, tables: prev.tables.map((t) => (t.id === table.id ? { ...t, ...table } : t)) };
        }
        const created: DiningTable = {
          id: uid('tb'),
          areaId: table.areaId || prev.floorAreas[0]?.id || '',
          tableName: table.tableName || `T${prev.tables.length + 1}`,
          pax: table.pax || 4,
          description: table.description || '',
          status: 'available',
          isActive: true,
        };
        return { ...prev, tables: [...prev.tables, created] };
      });
      notify(table.id ? 'Table updated' : 'Table added');
    },
    [notify, setState]
  );

  const deleteTable = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tables: prev.tables.filter((t) => t.id !== id),
      }));
      notify('Table removed', 'info');
    },
    [notify, setState]
  );

  const addAdvanceOrder = useCallback(
    (adv: Omit<AdvanceOrder, 'id' | 'orderNo'>) => {
      const created: AdvanceOrder = {
        ...adv,
        id: uid('adv'),
        orderNo: `ADV-${201 + state.advanceOrders.length}`,
      };
      setState((prev) => ({ ...prev, advanceOrders: [created, ...prev.advanceOrders] }));
      notify(`Advance order ${created.orderNo} scheduled`);
    },
    [state.advanceOrders.length, notify]
  );

  const upsertCustomer = useCallback(
    (cust: Partial<Customer> & { mobile: string; name: string }) => {
      const existing = state.customers.find((c) => c.id === cust.id || c.mobile === cust.mobile.trim());
      if (existing) {
        const updated: Customer = { ...existing, ...cust, mobile: cust.mobile.trim(), name: cust.name.trim() };
        setState((prev) => ({
          ...prev,
          customers: prev.customers.map((c) => (c.id === existing.id ? updated : c)),
        }));
        notify(`Updated profile for ${updated.name}`);
        return updated;
      }
      const created: Customer = {
        id: uid('cust'),
        mobile: cust.mobile.trim(),
        name: cust.name.trim(),
        email: cust.email || '',
        address: cust.address || '',
        gstNo: cust.gstNo || '',
        birthDate: cust.birthDate || '',
        anniversaryDate: cust.anniversaryDate || '',
        gender: cust.gender || 'other',
        vipFlag: Boolean(cust.vipFlag),
        isBlacklisted: Boolean(cust.isBlacklisted),
        preferences: cust.preferences || '',
        loyaltyPoints: cust.loyaltyPoints ?? 0,
      };
      setState((prev) => ({ ...prev, customers: [created, ...prev.customers] }));
      notify(`Added guest/customer ${created.name}`);
      return created;
    },
    [state.customers, notify]
  );

  const savePropertySettings = useCallback(
    (patch: Partial<PropertySettings>) => {
      setState((prev) => ({ ...prev, property: { ...prev.property, ...patch } }));
      notify('Property settings saved');
    },
    [notify, setState]
  );

  // Real-time Firestore listener for incoming Table QR orders
  useEffect(() => {
    if (!currentUser || superAdminMode || window.location.pathname.startsWith('/order/')) {
      setPendingQrOrders([]);
      knownQrOrderIds.current.clear();
      qrListenerReady.current = false;
      return;
    }
    const q = query(
      collection(db, 'orders'),
      where('restaurantId', '==', propertyId),
      where('source', '==', 'table_qr'),
      where('status', '==', 'pending_approval')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<PendingQrOrder, 'id'>),
          id: d.id,
        }));
        if (qrListenerReady.current) {
          const arrivals = list.filter((o) => !knownQrOrderIds.current.has(o.id));
          if (arrivals.length > 0) {
            try {
              const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
              const ctx = new AudioCtx();
              const now = ctx.currentTime;
              [880, 1174.66].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.14);
                gain.gain.setValueAtTime(0.18, now + idx * 0.14);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.14);
                osc.stop(now + idx * 0.14 + 0.36);
              });
            } catch {
              // Ignore browser autoplay restrictions
            }
            const first = arrivals[0];
            notify(`New QR Order for Table ${first.tableNumber} (${first.items.length} items)`, 'info');
          }
        }
        knownQrOrderIds.current = new Set(list.map((o) => o.id));
        qrListenerReady.current = true;
        setPendingQrOrders(list);
      },
      () => {
        // Ignore permission errors before auth completes
      }
    );
    return () => unsub();
  }, [currentUser, superAdminMode, propertyId, notify]);

  const acceptQrOrder = useCallback(
    async (qrOrder: PendingQrOrder) => {
      // Price Integrity: validate every item against authoritative POS/Firestore menu items
      const verifiedItems: OrderItem[] = [];
      let recalculatedTotal = 0;

      for (const line of qrOrder.items) {
        const menuItem = state.menuItems.find((m) => m.id === line.itemId && m.isActive);
        if (!menuItem) {
          return { ok: false, error: `Item "${line.name}" is no longer on the menu.` };
        }
        const defaultVar = menuItem.variations?.find((v) => v.isDefault) || menuItem.variations?.[0];
        const authoritativePrice = menuItem.pricePos > 0 ? menuItem.pricePos : defaultVar?.pricePos ?? 0;
        const taxRatePct = state.taxRules.find((t) => t.id === menuItem.taxRuleId)?.totalRatePct ?? 5;
        const qty = Math.max(1, Math.round(Number(line.qty) || 1));
        recalculatedTotal += authoritativePrice * qty;

        verifiedItems.push({
          id: uid('oi'),
          menuItemId: menuItem.id,
          itemName: menuItem.itemName,
          variationName: defaultVar?.name,
          addons: [],
          qty,
          unitPrice: authoritativePrice,
          taxRatePct,
          taxType: menuItem.taxType,
          comment: line.notes?.trim() || '',
          status: 'kot',
        });
      }

      if (verifiedItems.length === 0) {
        return { ok: false, error: 'Order contains no valid menu items.' };
      }

      const targetTable = state.tables.find(
        (t) => t.isActive && t.tableName.trim().toLowerCase() === qrOrder.tableNumber.trim().toLowerCase()
      );
      const kotNo = `KOT-${state.kotCounter}`;
      const kotId = uid('kot');
      const nowISO = new Date().toISOString();
      const existingOrder = targetTable
        ? state.orders.find((o) => o.tableId === targetTable.id && (o.status === 'running' || o.status === 'pending_tender'))
        : undefined;
      const targetOrderId = existingOrder?.id || uid('ord');

      const stampedItems = verifiedItems.map((it) => ({ ...it, kotId }));

      const newKot: KotTicket = {
        id: kotId,
        kotNo,
        orderId: targetOrderId,
        orderType: 'dine_in',
        tableLabel: targetTable?.tableName || `Table ${qrOrder.tableNumber}`,
        customerName: qrOrder.customerName || `Table ${qrOrder.tableNumber} Guest`,
        customerPhone: qrOrder.customerPhone,
        isNcKot: false,
        status: 'running',
        items: stampedItems.map((i) => ({
          itemName: i.itemName,
          variationName: i.variationName,
          addons: [],
          qty: i.qty,
          comment: i.comment ? `[QR] ${i.comment}` : '[Table QR Order]',
        })),
        createdAt: nowISO,
        createdBy: currentUser?.fullName || 'QR Accept',
      };

      setState((prev) => {
        const nextOrders = existingOrder
          ? prev.orders.map((o) => {
              if (o.id !== existingOrder.id) return o;
              const mergedQrIds = Array.from(new Set([...(o.qrOrderIds || []), qrOrder.id]));
              return recalcOrder({
                ...o,
                qrOrderIds: mergedQrIds,
                customerName: qrOrder.customerName || o.customerName,
                customerPhone: qrOrder.customerPhone || o.customerPhone,
                items: [...o.items, ...stampedItems],
              });
            })
          : [
              recalcOrder({
                id: targetOrderId,
                qrOrderIds: [qrOrder.id],
                orderType: 'dine_in',
                tableId: targetTable?.id,
                tableLabel: targetTable?.tableName || `Table ${qrOrder.tableNumber}`,
                customerName: qrOrder.customerName || `Table ${qrOrder.tableNumber} Guest`,
                customerPhone: qrOrder.customerPhone || '',
                waiterName: currentUser?.fullName || 'Self Order (QR)',
                pax: targetTable?.pax || 2,
                billComment: 'Table QR Self-Order',
                status: 'running',
                items: stampedItems,
                discountType: 'fixed',
                discountValue: 0,
                discountAmount: 0,
                serviceChargePct: 0,
                serviceChargeAmount: 0,
                deliveryCharge: 0,
                containerCharge: 0,
                waiterTip: 0,
                taxRemoved: false,
                loyaltyRedeemedPts: 0,
                loyaltyRedeemedAmount: 0,
                earnedPoints: 0,
                subTotal: 0,
                taxAmount: 0,
                cgstAmount: 0,
                sgstAmount: 0,
                roundOff: 0,
                total: 0,
                paidAmount: 0,
                creditDue: 0,
                cashReturn: 0,
                payments: [],
                ebillSent: false,
                createdAt: nowISO,
                createdBy: currentUser?.fullName || 'QR Accept',
              }),
              ...prev.orders,
            ];

        return {
          ...prev,
          kotCounter: prev.kotCounter + 1,
          kots: [newKot, ...prev.kots],
          orders: nextOrders,
          tables: targetTable
            ? prev.tables.map((t) => (t.id === targetTable.id ? { ...t, status: 'running' as const } : t))
            : prev.tables,
        };
      });

      try {
        await updateDoc(doc(db, 'orders', qrOrder.id), {
          status: 'accepted',
          totalAmount: recalculatedTotal,
          acceptedAt: serverTimestamp(),
          acceptedBy: currentUser?.fullName || 'Staff',
        });
      } catch {
        // Optimistic POS state already updated
      }

      setPrintDoc({ kind: 'kot', kotId, orderId: targetOrderId });
      notify(`Accepted Table ${qrOrder.tableNumber} QR order & fired ${kotNo}`);
      return { ok: true };
    },
    [state.menuItems, state.taxRules, state.tables, state.kotCounter, state.orders, currentUser, notify, setState]
  );

  const rejectQrOrder = useCallback(
    async (qrOrderId: string, reason?: string) => {
      try {
        await updateDoc(doc(db, 'orders', qrOrderId), {
          status: 'cancelled',
          rejectionReason: reason?.trim() || 'Rejected by restaurant staff',
          rejectedAt: serverTimestamp(),
        });
        notify('QR order rejected', 'info');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to reject QR order', 'error');
      }
    },
    [notify]
  );

  return (
    <HospitalityContext.Provider
      value={{
        propertyId,
        storeStatus,
        storeFailed,
        saving,
        state,
        currentUser,
        route,
        setRoute,
        activeOrderId,
        setActiveOrderId,
        tenderOrderId,
        setTenderOrderId,
        printDoc,
        setPrintDoc,
        toasts,
        notify,
        dismissToast,
        login,
        logout,
        superAdminMode,
        setSuperAdminMode,
        saasTenants,
        createRestaurantTenant,
        updateTenantSubscription,
        switchTenant,
        openOrderForTable,
        startCounterOrder,
        mergeTables,
        splitTableOrder,
        moveOrderToTable,
        addItemToOrder,
        updateOrderItemQty,
        removeOrderItem,
        updateOrderMeta,
        switchOrderMode,
        fireKot,
        generateBill,
        settleOrder,
        voidBill,
        updateBillPaymentMethod,
        updateKotStatus,
        bulkUpdateItemStock,
        toggleAddonOption,
        toggleAggregator,
        saveMenuItem,
        importMenuItems,
        saveMenuHead,
        addFloorArea,
        saveTaxRule,
        saveDiscountRule,
        saveFloorArea,
        deleteFloorArea,
        saveTable,
        deleteTable,
        addAdvanceOrder,
        upsertCustomer,
        savePropertySettings,
        pendingQrOrders,
        qrPanelOpen,
        setQrPanelOpen,
        acceptQrOrder,
        rejectQrOrder,
      }}
    >
      {children}
    </HospitalityContext.Provider>
  );
};

export function useHospitality() {
  const ctx = useContext(HospitalityContext);
  if (!ctx) throw new Error('useHospitality must be used inside HospitalityProvider');
  return ctx;
}

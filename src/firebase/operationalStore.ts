import { collection, doc, getDocFromServer, getDocsFromServer, onSnapshot, runTransaction } from 'firebase/firestore';
import { db, DEFAULT_PROPERTY_ID } from './config';
import { createBlankState, createSeedState, type HospitalityState } from '../data/seed';
import type { StaffUser } from '../types';
import { missingRestaurantMenuHeads } from '../data/restaurantMenuHeads';

const collections = {
  floorAreas: 'diningAreas', tables: 'tables', menuHeads: 'menuCategories', onlineMenuHeads: 'onlineMenuHeads', taxRules: 'taxRules',
  addonGroups: 'addonGroups', menuItems: 'menuItems', discounts: 'discounts', customers: 'customers',
  orders: 'orders', kots: 'kots', advanceOrders: 'advanceOrders', aggregators: 'aggregators',
  tableReservations: 'tableReservations', inventory: 'inventory', dayCloses: 'dayCloses', announcements: 'announcements',
} as const;
const keys = Object.keys(collections) as (keyof typeof collections)[];
const counters = ['billCounter', 'kotCounter'] as const;
const catalogCollections = ['floorAreas', 'menuHeads', 'taxRules'] as const;

function propertyRefs(propertyId: string) {
  const property = doc(db, 'properties', propertyId);
  const metadata = doc(property, 'metadata', 'operationalState');
  return { property, metadata };
}

export function watchRevision(
  next: (revision: number) => void,
  error: (err: Error) => void,
  propertyId: string = DEFAULT_PROPERTY_ID
) {
  const { metadata } = propertyRefs(propertyId);
  return onSnapshot(metadata, { includeMetadataChanges: true }, snap => {
    if (!snap.metadata.hasPendingWrites && !snap.metadata.fromCache) next(snap.data()?.revision ?? 0);
  }, error);
}

function nextNumber(values: (string | undefined)[], minimum: number) {
  return values.reduce((max, value) => Math.max(max, Number(value?.match(/\d+$/)?.[0] ?? 0) + 1), minimum);
}

export async function readOperations(propertyId: string = DEFAULT_PROPERTY_ID) {
  const { property, metadata } = propertyRefs(propertyId);
  const state = propertyId === DEFAULT_PROPERTY_ID ? createSeedState() : createBlankState();
  const [root, meta, staff, rows] = await Promise.all([
    getDocFromServer(property), getDocFromServer(metadata), getDocsFromServer(collection(property, 'staff')),
    Promise.all(keys.map(key => getDocsFromServer(collection(property, collections[key])))),
  ]);
  const settings = root.data() ?? {};
  for (const key of Object.keys(state.property)) {
    if (key in settings) Object.assign(state.property, { [key]: settings[key] });
  }
  state.staff = staff.docs.map(snapshot => {
    const data = snapshot.data();
    return { id: snapshot.id, username: data.email ?? data.username ?? '', fullName: data.name ?? data.fullName ?? '',
      role: String(data.role).toLowerCase().replace(/ /g, '_') as StaffUser['role'],
      isActive: data.status === 'ACTIVE', password: '', pinCode: '' };
  });
  keys.forEach((key, i) => Object.assign(state, {
    [key]: rows[i].docs.map(row => ({ ...row.data(), id: row.id })),
  }));
  state.billCounter = nextNumber(state.orders.map(o => o.billNo), state.billCounter);
  state.kotCounter = nextNumber(state.kots.map(k => k.kotNo), state.kotCounter);
  for (const key of counters) state[key] = meta.data()?.[key] ?? state[key];
  const empty = rows.every(row => row.empty);
  const missingCatalog = catalogCollections.some(key => {
    const index = keys.indexOf(key);
    return rows[index].empty;
  });
  const needsMenuImport = propertyId === 'rest_reeee_01' && !meta.data()?.restaurantMenuImported;
  return { state, revision: Number(meta.data()?.revision ?? 0), empty, missingCatalog, needsMenuImport };
}

export async function importRestaurantMenu(propertyId: string, state: HospitalityState, revision: number) {
  const { property, metadata } = propertyRefs(propertyId);
  const additions = missingRestaurantMenuHeads(state.menuHeads);
  await runTransaction(db, async tx => {
    const current = (await tx.get(metadata)).data();
    if (current?.restaurantMenuImported || (current?.revision ?? 0) !== revision) return;
    for (const head of additions) tx.set(doc(property, 'menuCategories', head.id), head);
    tx.set(metadata, { restaurantMenuImported: true, revision: revision + 1 }, { merge: true });
  });
}

export async function saveOperations(
  before: HospitalityState,
  after: HospitalityState,
  revision: number,
  propertyId: string = DEFAULT_PROPERTY_ID
) {
  const { property, metadata } = propertyRefs(propertyId);
  await runTransaction(db, async tx => {
    const current = await tx.get(metadata);
    if ((current.data()?.revision ?? 0) !== revision) throw new Error('Another terminal saved changes. Reload and retry.');
    for (const key of keys) {
      if (before[key] === after[key]) continue;
      const old = new Map<string, {id: string}>(before[key].map(row => [row.id, row]));
      for (const row of after[key]) {
        if (old.get(row.id) !== row) {
          tx.set(doc(property, collections[key], row.id), JSON.parse(JSON.stringify(row)));
        }
        old.delete(row.id);
      }
      for (const id of old.keys()) tx.delete(doc(property, collections[key], id));
    }
    if (before.property !== after.property) tx.set(property, after.property, { merge: true });
    tx.set(metadata, { revision: revision + 1, ...Object.fromEntries(counters.map(key => [key, after[key]])) }, { merge: true });
  });
}

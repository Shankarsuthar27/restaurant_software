import { initializeApp, deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, deleteUser, initializeAuth, inMemoryPersistence } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, firebaseConfig } from './config';
import { createBlankState, type HospitalityState } from '../data/seed';
import { missingRestaurantMenuHeads } from '../data/restaurantMenuHeads';
import type { SaasTenantRecord } from '../types';
import { FULL_PERMISSIONS_TEMPLATE } from './permissions';

export function encodeSaasKey(identifier: string): string {
  return identifier.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '_');
}

export interface TombstoneDeletions {
  deletedOrderIds: string[];
  deletedMenuItemIds: string[];
  deletedTableIds: string[];
  deletedTeamMemberIds: string[];
}

export async function provisionTenant(record: SaasTenantRecord, password: string) {
  const { propertyId, restaurantName, ownerName, ownerEmail, ownerLoginId, websiteDomain: domainSlug, plan } = record;
  const loginKey = encodeSaasKey(ownerLoginId);
  const tempApp = initializeApp(firebaseConfig, 'provision-' + crypto.randomUUID());
  try {
    const temporaryAuth = initializeAuth(tempApp, { persistence: inMemoryPersistence });
    const { user } = await createUserWithEmailAndPassword(temporaryAuth, ownerEmail, password);
    const ownerUid = user.uid;
    try {
      await runTransaction(db, async batch => {
        const paths = [['saasTenants', propertyId], ['properties', propertyId], ['saasDomains', domainSlug], ['saasUsers', loginKey]];
        for (const [collectionName, id] of paths) {
          if ((await batch.get(doc(db, collectionName, id))).exists()) {
            throw new Error('Already in use: ' + collectionName + '/' + id);
          }
        }
        const now = serverTimestamp();
        // 1. saasTenants/{propertyId}
        batch.set(doc(db, 'saasTenants', propertyId), {
          propertyId,
          restaurantName,
          tradeName: record.tradeName,
          ownerName,
          ownerEmail,
          ownerLoginId,
          ownerUid,
          subscriptionStatus: record.subscriptionStatus,
          plan,
          maxTables: record.maxTables,
          maxStaff: record.maxStaff,
          websiteDomain: domainSlug,
          expiresAt: record.expiresAt,
          createdAt: now,
          updatedAt: now,
        });

        // 2. saasDomains/{domain}
        batch.set(doc(db, 'saasDomains', domainSlug), {
          domain: domainSlug,
          propertyId,
          restaurantName,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        });

        // 3. saasUsers/{loginKey}
        batch.set(doc(db, 'saasUsers', loginKey), {
          uid: ownerUid,
          propertyId,
          name: ownerName,
          email: ownerEmail,
          loginId: ownerLoginId,
          loginIdLower: ownerLoginId.toLowerCase(),
          loginEmailLower: ownerEmail.toLowerCase(),
          role: 'Owner',
          status: 'ACTIVE',
          permissions: FULL_PERMISSIONS_TEMPLATE,
          createdAt: now,
          updatedAt: now,
        });

        // 4. properties/{propertyId}
        batch.set(doc(db, 'properties', propertyId), {
          ...createBlankState({ name: restaurantName, planName: plan, planExpiry: record.expiresAt }).property,
          id: propertyId,
          propertyId,
          name: restaurantName,
          tradeName: record.tradeName,
          currency: 'INR',
          autoPostRoomService: false,
          checkInTime: '',
          checkOutTime: '',
          subscriptionStatus: record.subscriptionStatus,
          plan,
          createdAt: now,
          updatedAt: now,
        });

        // 5. properties/{propertyId}/settings/property_config
        batch.set(doc(db, 'properties', propertyId, 'settings', 'property_config'), {
          autoServiceChargePct: 0,
          qrOrderingEnabled: true,
          updatedAt: now,
        });

        // 6. properties/{propertyId}/metadata/deletions & operationalState
        batch.set(doc(db, 'properties', propertyId, 'metadata', 'deletions'), {
          deletedOrderIds: [],
          deletedMenuItemIds: [],
          deletedTableIds: [],
          deletedTeamMemberIds: [],
        });
        for (const category of missingRestaurantMenuHeads([])) {
          batch.set(doc(db, 'properties', propertyId, 'menuCategories', category.id), category);
        }
        batch.set(doc(db, 'properties', propertyId, 'metadata', 'operationalState'), {
          restaurantMenuImported: true,
          revision: 0,
          billCounter: 1,
          kotCounter: 1,
          updatedAt: now,
        });

        // 7. properties/{propertyId}/staff/{uid} & teamMembers/{uid}
        const staffProfile = {
          uid: ownerUid,
          name: ownerName,
          email: ownerEmail,
          role: 'Owner',
          status: 'ACTIVE',
          properties: [propertyId],
          permissions: FULL_PERMISSIONS_TEMPLATE,
          createdAt: now,
        };
        batch.set(doc(db, 'properties', propertyId, 'staff', ownerUid), staffProfile);
        batch.set(doc(db, 'properties', propertyId, 'teamMembers', ownerUid), staffProfile);
      });
    } catch (error) {
      await deleteUser(user);
      throw error;
    }
  } finally {
    await deleteApp(tempApp);
  }
}
export async function listSaasTenants(): Promise<SaasTenantRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'saasTenants'));
    return snap.docs.map((d) => {
      const data = d.data() as Partial<SaasTenantRecord>;
      return {
        propertyId: data.propertyId || d.id,
        restaurantName: data.restaurantName || d.id,
        tradeName: data.tradeName || data.restaurantName || d.id,
        ownerName: data.ownerName || 'Owner',
        ownerEmail: data.ownerEmail || '',
        ownerLoginId: data.ownerLoginId || '',
        plan: data.plan || 'PRO',
        subscriptionStatus: data.subscriptionStatus || 'ACTIVE',
        maxTables: data.maxTables ?? 60,
        maxStaff: data.maxStaff ?? 30,
        websiteDomain: data.websiteDomain || d.id,
        expiresAt: data.expiresAt || '2027-12-31',
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function updateSaasTenantStatus(
  propertyId: string,
  subscriptionStatus: SaasTenantRecord['subscriptionStatus'],
  plan?: SaasTenantRecord['plan']
): Promise<void> {
  try {
    const patch = {
      subscriptionStatus,
      ...(plan ? { plan } : {}),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'saasTenants', propertyId), patch);
    await updateDoc(doc(db, 'properties', propertyId), patch);
  } catch {
    // Fallback to local state when offline/unauthenticated
  }
}

export async function writeTenantDoc(
  propertyId: string,
  subcollection: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'properties', propertyId, subcollection, docId),
      { ...data, propertyId, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch {
    // Offline / unauthenticated demo mode falls back to localStorage seamlessly
  }
}

export async function appendAuditLog(
  propertyId: string,
  entry: {
    id: string;
    action: string;
    actor: string;
    actorUid: string;
    entity: string;
    entityId: string;
    details: string;
  }
): Promise<void> {
  await writeTenantDoc(propertyId, 'auditTrail', entry.id, {
    ...entry,
    timestamp: new Date().toISOString(),
  });
}

export async function seedStateToFirestore(propertyId: string, state: HospitalityState): Promise<void> {
  const batch = writeBatch(db);
  const now = new Date().toISOString();

  batch.set(doc(db, 'properties', propertyId), {
    ...state.property,
    id: propertyId,
    updatedAt: now,
  });

  const collections: [string, { id: string }[]][] = [
    ['diningAreas', state.floorAreas],
    ['tables', state.tables],
    ['menuCategories', state.menuHeads],
    ['menuItems', state.menuItems],
    ['taxRules', state.taxRules],
    ['orders', state.orders],
    ['kots', state.kots],
    ['customers', state.customers],
  ];

  for (const [sub, items] of collections) {
    for (const item of items) {
      batch.set(doc(db, 'properties', propertyId, sub, item.id), {
        ...item,
        propertyId,
        updatedAt: now,
      });
    }
  }

  await batch.commit();
}

export function subscribeTenantCollection<T extends { id: string }>(
  propertyId: string,
  subcollection: string,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, 'properties', propertyId, subcollection);
  return onSnapshot(
    colRef,
    (snap) => {
      const items = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

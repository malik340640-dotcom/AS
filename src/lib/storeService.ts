import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../data/initialCatalog';
import { generateUniqueOrderId } from './formatters';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import type {
  CartItem,
  Category,
  GuestOrderReceipt,
  Order,
  OrderChannel,
  OrderItemSnapshot,
  OrderStatus,
  OrderStatusPublic,
  Product,
} from '../types';

const GUEST_ORDERS_STORAGE_KEY = 'as_foods_guest_orders_v1';
const FAVORITES_STORAGE_KEY = 'as_foods_favorites_v1';

export function subscribeCategories(
  onData: (categories: Category[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_CATEGORIES);
        return;
      }
      const list: Category[] = snapshot.docs.map((d) => d.data() as Category);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      // Graceful fallback to initial categories if read fails
      onData(INITIAL_CATEGORIES);
    },
  );
}

export function subscribeProducts(
  onData: (products: Product[], fromFirestore: boolean) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, 'products'), orderBy('sortOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_PRODUCTS, false);
        return;
      }
      const list: Product[] = snapshot.docs.map((d) => d.data() as Product);
      onData(list, true);
    },
    (error) => {
      if (onError) onError(error);
      onData(INITIAL_PRODUCTS, false);
    },
  );
}

export async function ensureInitialCatalogSeeded(): Promise<boolean> {
  const metaRef = doc(db, 'settings', 'catalogMeta');
  try {
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.catalogSeeded === true) {
      return false;
    }

    const existingProducts = await getDocs(query(collection(db, 'products'), limit(1)));
    const existingCats = await getDocs(query(collection(db, 'categories'), limit(1)));

    const batch = writeBatch(db);

    if (existingCats.empty) {
      for (const cat of INITIAL_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (existingProducts.empty) {
      for (const prod of INITIAL_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.set(metaRef, {
      catalogSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/catalogMeta');
  }
}

export interface SubmitOrderInput {
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  items: CartItem[];
  orderChannel: OrderChannel;
}

export async function submitWebsiteOrder(input: SubmitOrderInput): Promise<GuestOrderReceipt> {
  const orderId = generateUniqueOrderId();
  const safeName = input.customerName.trim().slice(0, 100);
  const safePhone = input.phone.trim().slice(0, 25);
  const safeAddress = input.address.trim().slice(0, 400);
  const safeNotes = input.notes.trim().slice(0, 500);

  const itemSnapshots: OrderItemSnapshot[] = input.items.slice(0, 30).map((item) => ({
    productId: item.productId,
    productName: item.productName,
    categoryName: '',
    imageUrl: item.imageUrl,
    packSize: item.packSize,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    lineTotal: item.unitPrice * item.quantity,
  }));

  const subtotal = itemSnapshots.reduce((acc, item) => acc + item.lineTotal, 0);
  const deliveryFee = 0;
  const totalAmount = subtotal + deliveryFee;
  const itemCount = itemSnapshots.reduce((acc, item) => acc + item.quantity, 0);

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', orderId);
  const statusRef = doc(db, 'orderStatuses', orderId);

  batch.set(orderRef, {
    orderId,
    customerName: safeName,
    phone: safePhone,
    address: safeAddress,
    notes: safeNotes,
    items: itemSnapshots,
    subtotal,
    deliveryFee,
    totalAmount,
    status: 'New',
    orderChannel: input.orderChannel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(statusRef, {
    orderId,
    status: 'New',
    totalAmount,
    itemCount,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  const nowIso = new Date().toISOString();
  const receipt: GuestOrderReceipt = {
    orderId,
    customerName: safeName,
    phone: safePhone,
    address: safeAddress,
    notes: safeNotes,
    items: itemSnapshots,
    subtotal,
    deliveryFee,
    totalAmount,
    status: 'New',
    orderChannel: input.orderChannel,
    createdAtIso: nowIso,
    savedAtIso: nowIso,
  };

  saveGuestOrderReceipt(receipt);
  return receipt;
}

export function saveGuestOrderReceipt(receipt: GuestOrderReceipt): void {
  try {
    const existing = getGuestOrderReceipts();
    const filtered = existing.filter((r) => r.orderId !== receipt.orderId);
    const updated = [receipt, ...filtered].slice(0, 20);
    localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues
  }
}

export function getGuestOrderReceipts(): GuestOrderReceipt[] {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GuestOrderReceipt[]) : [];
  } catch {
    return [];
  }
}

export async function fetchPublicOrderStatus(orderId: string): Promise<OrderStatusPublic | null> {
  if (!/^[a-zA-Z0-9_\-]+$/.test(orderId)) return null;
  try {
    const snap = await getDoc(doc(db, 'orderStatuses', orderId));
    if (!snap.exists()) return null;
    return snap.data() as OrderStatusPublic;
  } catch {
    return null;
  }
}

export function getStoredFavoriteIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStoredFavoriteIds(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

// ADMIN OPERATIONS
export function subscribeAdminOrders(
  onData: (orders: Order[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: Order[] = snapshot.docs.map((d) => d.data() as Order);
      onData(orders);
    },
    (error) => {
      onError(error);
    },
  );
}

export async function updateOrderStatusAdmin(orderId: string, status: OrderStatus): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), {
    status,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'orderStatuses', orderId), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function saveProductAdmin(product: Product, isNew: boolean): Promise<void> {
  const prodRef = doc(db, 'products', product.id);
  const payload = {
    id: product.id,
    name: product.name.trim().slice(0, 100),
    description: product.description.trim().slice(0, 600),
    categoryId: product.categoryId,
    categoryName: product.categoryName.trim().slice(0, 60),
    imageUrl: product.imageUrl.trim().slice(0, 2048),
    imagePosition: product.imagePosition || 'center',
    basePrice: Number(product.basePrice),
    defaultPackSize: product.defaultPackSize.trim().slice(0, 50),
    packOptions: product.packOptions.slice(0, 12).map((opt) => ({
      label: opt.label.trim().slice(0, 50),
      price: Number(opt.price),
    })),
    inStock: Boolean(product.inStock),
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.bestSeller),
    specialOffer: Boolean(product.specialOffer),
    offerLabel: (product.offerLabel || '').trim().slice(0, 40),
    sortOrder: Number(product.sortOrder || 0),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(prodRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(prodRef, payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `products/${product.id}`,
    );
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveCategoryAdmin(category: Category, isNew: boolean): Promise<void> {
  const catRef = doc(db, 'categories', category.id);
  const payload = {
    id: category.id,
    name: category.name.trim().slice(0, 60),
    slug: category.slug,
    iconName: category.iconName || 'UtensilsCrossed',
    sortOrder: Number(category.sortOrder || 0),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(catRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(catRef, {
        name: payload.name,
        slug: payload.slug,
        iconName: payload.iconName,
        sortOrder: payload.sortOrder,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `categories/${category.id}`,
    );
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function uploadProductImageFile(file: File, productId: string): Promise<string> {
  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `products/${productId}/${Date.now()}_${safeFileName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

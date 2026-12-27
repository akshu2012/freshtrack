/**
 * Local cache helper for FreshTrack.
 *
 * The cloud database is the source of truth. This module is used only to keep
 * a copy of the signed-in user's products in IndexedDB so the page can show a
 * last-known value while it is offline. The copy is never used to write new
 * data while the cloud is reachable.
 */
export type CacheProduct = {
  id: string;
  user_id: string;
  product_name: string;
  quantity: number;
  expiry_date: string | null;
  updated_at: string;
};

const DB_NAME = "freshtrack-cache";
const DB_VERSION = 1;
const STORE = "products-cache";
const SESSION_KEY = "freshtrack-cache-user";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the local cache."));
    request.onblocked = () => reject(new Error("The local cache is blocked by another open tab."));
  });
}

export async function readCache(userId: string): Promise<CacheProduct[]> {
  if (typeof window === "undefined" || !window.indexedDB) return [];
  if (window.localStorage.getItem(SESSION_KEY) !== userId) return [];

  const database = await openDatabase();
  try {
    return await new Promise<CacheProduct[]>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readonly");
      const request = transaction.objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as CacheProduct[]) ?? []);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export async function writeCache(userId: string, products: CacheProduct[]): Promise<void> {
  if (typeof window === "undefined" || !window.indexedDB) return;

  window.localStorage.setItem(SESSION_KEY, userId);
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      store.clear();
      for (const product of products) store.put(product);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function clearCache(): Promise<void> {
  window.localStorage.removeItem(SESSION_KEY);
  if (typeof window === "undefined" || !window.indexedDB) return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).clear();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

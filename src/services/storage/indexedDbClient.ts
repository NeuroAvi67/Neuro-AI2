const DB_NAME = 'neuro_ai_os_db';
const DB_VERSION = 1;

export const STORE_NAMES = [
  'aiModels',
  'learningPaths',
  'learningProgress',
  'knowledgeItems',
  'researchProjects',
  'experiments',
  'projects',
  'tasks',
  'agents',
  'workflows',
  'businessIdeas',
  'activityLogs',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

class IndexedDbClient {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private memoryFallback = new Map<StoreName, Map<string, unknown>>();

  private getMemoryStore(store: StoreName): Map<string, unknown> {
    let map = this.memoryFallback.get(store);
    if (!map) {
      map = new Map();
      this.memoryFallback.set(store, map);
    }
    return map;
  }

  public isIndexedDbSupported(): boolean {
    return typeof window !== 'undefined' && 'indexedDB' in window;
  }

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    if (!this.isIndexedDbSupported()) {
      return Promise.reject(new Error('IndexedDB unavailable'));
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        for (const storeName of STORE_NAMES) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error ?? new Error('Failed to open IndexedDB'));
      };
    });

    return this.dbPromise;
  }

  public async getAll<T>(store: StoreName): Promise<T[]> {
    try {
      const db = await this.openDb();
      return await new Promise<T[]>((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const objectStore = tx.objectStore(store);
        const req = objectStore.getAll();
        req.onsuccess = () => resolve((req.result as T[]) ?? []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return Array.from(this.getMemoryStore(store).values()) as T[];
    }
  }

  public async put<T extends { id: string }>(store: StoreName, item: T): Promise<T> {
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.getMemoryStore(store).set(item.id, item);
    }
    return item;
  }

  public async bulkPut<T extends { id: string }>(store: StoreName, items: T[]): Promise<void> {
    if (items.length === 0) return;
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        const objectStore = tx.objectStore(store);
        for (const item of items) {
          objectStore.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const mem = this.getMemoryStore(store);
      for (const item of items) {
        mem.set(item.id, item);
      }
    }
  }

  public async delete(store: StoreName, id: string): Promise<void> {
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.getMemoryStore(store).delete(id);
    }
  }

  public async clearStore(store: StoreName): Promise<void> {
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.getMemoryStore(store).clear();
    }
  }

  public async clearAllStores(): Promise<void> {
    for (const store of STORE_NAMES) {
      await this.clearStore(store);
    }
  }
}

export const indexedDbClient = new IndexedDbClient();

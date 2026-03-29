import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION, HANDLES_STORE } from './constants';

interface KnowledgeForgeDB extends DBSchema {
  handles: {
    key: string;
    value: FileSystemDirectoryHandle;
  };
}

/**
 * Opens the extension IndexedDB database and ensures required stores exist.
 * @returns A typed IDB database instance.
 */
export async function openDb(): Promise<IDBPDatabase<KnowledgeForgeDB>> {
  return openDB<KnowledgeForgeDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(HANDLES_STORE)) {
        db.createObjectStore(HANDLES_STORE);
      }
    },
  });
}

/**
 * Persists a directory handle for later reuse by the extension.
 * @param key Logical key for the stored handle.
 * @param handle Directory handle to persist.
 */
export async function storeHandle(
  key: string,
  handle: FileSystemDirectoryHandle,
): Promise<void> {
  const db = await openDb();
  await db.put(HANDLES_STORE, handle, key);
}

/**
 * Retrieves a previously stored directory handle.
 * @param key Logical key for the handle.
 * @returns The handle when available, otherwise null.
 */
export async function getHandle(
  key: string,
): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDb();
  return (await db.get(HANDLES_STORE, key)) ?? null;
}

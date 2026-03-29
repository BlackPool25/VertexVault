import { ACTIVE_GRAPH_HANDLE_KEY } from '../shared/constants';
import { StoreError } from '../shared/errors';
import { getHandle, storeHandle } from '../shared/idb';
import type { GraphFileName } from './types';

export type { GraphFileName } from './types';

export const GRAPH_FILE_DEFAULTS: Record<GraphFileName, string> = {
  'graph_chunk_entity_relation.graphml':
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<graphml xmlns="http://graphml.graphdrawing.org/graphml">\n' +
    '  <graph id="G" edgedefault="directed"/>\n' +
    '</graphml>',
  'kv_store_full_docs.json': '{}',
  'kv_store_text_chunks.json': '{}',
  'vdb_chunks.json': '{}',
  'vdb_entities.json': '{}',
  'vdb_relationships.json': '{}',
  'commit_log.json': '[]',
};

async function createFileWithContent(
  handle: FileSystemDirectoryHandle,
  filename: GraphFileName,
  content: string,
): Promise<void> {
  const fileHandle = await handle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

async function ensureFileExists(
  handle: FileSystemDirectoryHandle,
  filename: GraphFileName,
  defaultContent: string,
): Promise<void> {
  try {
    await handle.getFileHandle(filename, { create: false });
  } catch (error) {
    const isNotFoundError =
      error instanceof DOMException && error.name === 'NotFoundError';

    if (!isNotFoundError) {
      throw error;
    }

    await createFileWithContent(handle, filename, defaultContent);
  }
}


/**
 * Initializes a graph directory by persisting its handle and creating missing graph files.
 * @param handle User-selected directory handle.
 */
export async function initGraphDirectory(
  handle: FileSystemDirectoryHandle,
): Promise<void> {
  try {
    await storeHandle(ACTIVE_GRAPH_HANDLE_KEY, handle);

    const files = Object.entries(GRAPH_FILE_DEFAULTS) as Array<
      [GraphFileName, string]
    >;

    for (const [filename, defaultContent] of files) {
      await ensureFileExists(handle, filename, defaultContent);
    }
  } catch (error) {
    throw new StoreError('Failed to initialize graph directory.', error);
  }
}

/**
 * Retrieves the active graph directory handle from IndexedDB.
 * @returns Active handle or null when no graph has been selected.
 */
export async function getActiveGraphHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await getHandle(ACTIVE_GRAPH_HANDLE_KEY);
  } catch (error) {
    throw new StoreError('Failed to load active graph handle.', error);
  }
}

/**
 * Reads a graph file from the active graph directory.
 * @param filename Graph file to read.
 * @returns File contents as text.
 */
export async function readGraphFile(filename: GraphFileName): Promise<string> {
  try {
    const handle = await getActiveGraphHandle();

    if (handle === null) {
      throw new StoreError('No active graph directory selected.');
    }

    const fileHandle = await handle.getFileHandle(filename, { create: false });
    const file = await fileHandle.getFile();
    return file.text();
  } catch (error) {
    if (error instanceof StoreError) {
      throw error;
    }

    throw new StoreError(`Failed to read graph file: ${filename}.`, error);
  }
}

/**
 * Writes text content to a graph file in the active graph directory.
 * @param filename Graph file to write.
 * @param content New file content.
 */
export async function writeGraphFile(
  filename: GraphFileName,
  content: string,
): Promise<void> {
  try {
    const handle = await getActiveGraphHandle();

    if (handle === null) {
      throw new StoreError('No active graph directory selected.');
    }

    await createFileWithContent(handle, filename, content);
  } catch (error) {
    if (error instanceof StoreError) {
      throw error;
    }

    throw new StoreError(`Failed to write graph file: ${filename}.`, error);
  }
}


import { useEffect, useState } from 'react';
import type { CapturePreview } from '../graph-engine/types';
import { getHandle, storeHandle } from '../shared/idb';
import { ACTIVE_GRAPH_HANDLE_KEY } from '../shared/constants';
import SessionView from './views/SessionView';

type WorkerResponse = {
  success: boolean;
  graphName: string | null;
  error?: string;
  preview?: CapturePreview;
};

async function sendMessage(
  message: { type: 'GET_ACTIVE_GRAPH' } | { type: 'INIT_GRAPH_DIRECTORY'; directoryName: string },
): Promise<WorkerResponse> {
  const response = await chrome.runtime.sendMessage(message);
  return response as WorkerResponse;
}

/**
 * Checks whether the stored handle still has readwrite permission.
 * After Chrome restarts, handles in IndexedDB lose their permission grant
 * and need explicit re-authorization via a user gesture.
 * Returns 'granted', 'prompt', or null if no handle is stored.
 */
async function queryStoredPermission(): Promise<PermissionState | null> {
  const handle = await getHandle(ACTIVE_GRAPH_HANDLE_KEY);
  if (handle === null) return null;
  return handle.queryPermission({ mode: 'readwrite' });
}

/**
 * Requests readwrite permission for the stored handle.
 * Must be called in direct response to a user gesture.
 */
async function requestStoredPermission(): Promise<boolean> {
  const handle = await getHandle(ACTIVE_GRAPH_HANDLE_KEY);
  if (handle === null) return false;
  const result = await handle.requestPermission({ mode: 'readwrite' });
  return result === 'granted';
}

export default function App(): JSX.Element {
  const [activeGraph, setActiveGraph] = useState<string | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const response = await sendMessage({ type: 'GET_ACTIVE_GRAPH' });

        if (!response.success) {
          setError(response.error ?? 'Failed to load active graph.');
          return;
        }

        if (response.graphName !== null) {
          setActiveGraph(response.graphName);
          // Check if permission was revoked (e.g. after Chrome restart)
          const permissionState = await queryStoredPermission();
          if (permissionState === 'prompt') {
            setNeedsPermission(true);
          }
        }
      } catch (loadError) {
        const message =
          loadError instanceof Error ? loadError.message : 'Failed to load graph.';
        setError(message);
      }
    })();
  }, []);

  const onRestorePermission = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const granted = await requestStoredPermission();
      if (granted) {
        setNeedsPermission(false);
      } else {
        setError('Permission denied. Please grant access to continue using this graph.');
      }
    } catch (permError) {
      const message =
        permError instanceof Error ? permError.message : 'Could not restore access.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const onPickDirectory = async (): Promise<void> => {
    if (typeof window.showDirectoryPicker !== 'function') {
      setError('showDirectoryPicker is not available in this browser context.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      await storeHandle(ACTIVE_GRAPH_HANDLE_KEY, handle);

      const response = await sendMessage({
        type: 'INIT_GRAPH_DIRECTORY',
        directoryName: handle.name,
      });

      if (!response.success) {
        throw new Error(response.error ?? 'Failed to initialize graph directory.');
      }

      setActiveGraph(response.graphName ?? handle.name);
      setNeedsPermission(false);
    } catch (pickError) {
      const message =
        pickError instanceof Error
          ? pickError.message
          : 'Could not select the graph directory.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-slate-100">
      <section className="mx-auto flex max-w-lg flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/50">
        <h1 className="text-2xl font-semibold tracking-tight">VertexVault</h1>
        <p className="text-sm text-slate-300">
          Build and version personal knowledge graphs from AI chat sessions.
        </p>

        <div className="rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm">
          <p className="text-slate-300">Active graph</p>
          <p className="mt-1 text-base font-medium text-slate-100">
            {activeGraph ?? 'No graph selected'}
          </p>
        </div>

        {needsPermission && activeGraph !== null ? (
          <button
            type="button"
            onClick={() => { void onRestorePermission(); }}
            disabled={isLoading}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-amber-700"
          >
            {isLoading ? 'Restoring...' : `Restore Access to "${activeGraph}"`}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { void onPickDirectory(); }}
            disabled={isLoading}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-700"
          >
            {isLoading ? 'Initializing...' : 'Pick Directory'}
          </button>
        )}

        {error !== null ? (
          <p className="rounded-lg border border-rose-700 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        ) : null}

        <SessionView />
      </section>
    </main>
  );
}

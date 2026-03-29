import {
  getActiveGraphHandle,
  initGraphDirectory,
} from '../graph-engine/store';
import type { CapturePreview } from '../graph-engine/types';

type IncomingMessage =
  | { type: 'INIT_GRAPH_DIRECTORY'; directoryName: string }
  | { type: 'GET_ACTIVE_GRAPH' }
  | { type: 'GET_PREVIEW' }
  // --- Phase 3 graph management (stubs — not yet implemented) ---
  /** Create a new named graph. Side panel calls showDirectoryPicker, passes handle + name. */
  | { type: 'NEW_GRAPH'; graphName: string }
  /** Switch the active graph to a previously created one by name. */
  | { type: 'SWITCH_GRAPH'; graphName: string }
  /** Return all known graph names stored in IndexedDB. */
  | { type: 'LIST_GRAPHS' }
  /** Trigger a capture-and-merge on the active graph for the current session. Phase 3. */
  | { type: 'CAPTURE_AND_MERGE'; sessionId: string };

type OutgoingMessage = {
  success: boolean;
  graphName: string | null;
  error?: string;
  preview?: CapturePreview;
  /** Populated by LIST_GRAPHS — all graph names the user has created. */
  graphNames?: string[];
};

/**
 * Checks whether a chrome.tabs.sendMessage error means no content script is
 * listening on that tab (i.e. unsupported platform), as opposed to a real error.
 * Chrome throws this specific message when no receiving end exists.
 */
function isNoContentScriptError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.includes('Receiving end does not exist') || msg.includes('Could not establish connection');
}

async function handleGetPreview(): Promise<OutgoingMessage> {
  // lastFocusedWindow is reliable from a service worker; currentWindow has no meaning
  // in a SW context and may return an empty result set.
  const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });

  // No active tab found at all (e.g. query ran during SW restart)
  if (activeTab?.id === undefined) {
    return { success: false, graphName: null, error: 'NOT_SUPPORTED_PLATFORM' };
  }

  try {
    const response = await chrome.tabs.sendMessage(activeTab.id, { type: 'EXTRACT' }) as
      | { ok: true; data: CapturePreview }
      | { ok: false; error: string };

    if (!response.ok) {
      return { success: false, graphName: null, error: response.error };
    }

    return { success: true, graphName: null, preview: response.data };
  } catch (error) {
    // No content script on this tab = page is not a supported AI platform
    if (isNoContentScriptError(error)) {
      return { success: false, graphName: null, error: 'NOT_SUPPORTED_PLATFORM' };
    }

    return {
      success: false,
      graphName: null,
      error: error instanceof Error ? error.message : 'Failed to extract preview.',
    };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  console.log('[VertexVault] SW alive');

  void chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: unknown) => {
      console.error('[VertexVault] Failed to set side panel behavior.', error);
    });
});

chrome.runtime.onMessage.addListener(
  (
    message: IncomingMessage,
    _sender,
    sendResponse: (response: OutgoingMessage) => void,
  ): boolean => {
    void (async () => {
      try {
        if (message.type === 'INIT_GRAPH_DIRECTORY') {
          const activeHandle = await getActiveGraphHandle();

          if (activeHandle === null) {
            sendResponse({
              success: false,
              graphName: null,
              error: 'No active directory handle found.',
            });
            return;
          }

          await initGraphDirectory(activeHandle);
          sendResponse({ success: true, graphName: message.directoryName });
          return;
        }

        if (message.type === 'GET_ACTIVE_GRAPH') {
          const activeHandle = await getActiveGraphHandle();
          sendResponse({
            success: true,
            graphName: activeHandle?.name ?? null,
          });
          return;
        }

        if (message.type === 'GET_PREVIEW') {
          const result = await handleGetPreview();
          sendResponse(result);
          return;
        }

        // --- Phase 3 stubs: implement in Phase 3 ---
        if (
          message.type === 'NEW_GRAPH' ||
          message.type === 'SWITCH_GRAPH' ||
          message.type === 'LIST_GRAPHS' ||
          message.type === 'CAPTURE_AND_MERGE'
        ) {
          sendResponse({
            success: false,
            graphName: null,
            error: `${message.type} is not yet implemented (Phase 3).`,
          });
          return;
        }

        sendResponse({
          success: false,
          graphName: null,
          error: 'Unsupported message type.',
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown service worker error.';

        sendResponse({
          success: false,
          graphName: null,
          error: errorMessage,
        });
      }
    })();

    return true;
  },
);

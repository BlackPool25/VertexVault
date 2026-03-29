import {
  getActiveGraphHandle,
  initGraphDirectory,
} from '../graph-engine/store';

type IncomingMessage =
  | { type: 'INIT_GRAPH_DIRECTORY'; directoryName: string }
  | { type: 'GET_ACTIVE_GRAPH' };

type OutgoingMessage = {
  success: boolean;
  graphName: string | null;
  error?: string;
};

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

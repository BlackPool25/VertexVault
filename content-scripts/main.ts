import { runExtraction } from './adapters/adapter-registry';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'EXTRACT') {
    runExtraction()
      .then((preview) => sendResponse({ ok: true, data: preview }))
      .catch((error: unknown) => {
        sendResponse({ ok: false, error: String(error) });
      });

    return true;
  }

  return false;
});

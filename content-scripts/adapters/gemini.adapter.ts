import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function visibleText(element: Element | null): string {
  if (element === null) return '';
  const el = element as HTMLElement;
  return ((el.innerText ?? el.textContent) ?? '').replace(/\s+/g, ' ').trim();
}

function conversationContainer(): Element {
  const selectors = ['chat-window', 'infinite-scroller', '.conversation-container'];
  for (const selector of selectors) {
    const node = document.querySelector(selector);
    if (node !== null) {
      return node;
    }
  }

  return document.body;
}

function sanitizeGeminiContent(content: string): string {
  return content
    .replace(/\[cite_start\]/g, '')
    .replace(/\[cite:\d+(?:,\d+)*\]/g, '')
    .trim();
}

function selectContent(root: Element, selectors: readonly string[]): Element {
  for (const selector of selectors) {
    const node = root.querySelector(selector);
    if (node !== null) {
      return node;
    }
  }

  return root;
}

function extractWithSemanticNodes(container: Element): ExtractedMessage[] {
  const userTurns = Array.from(container.querySelectorAll('user-query'));
  const assistantTurns = Array.from(container.querySelectorAll('model-response'));
  if (userTurns.length === 0 && assistantTurns.length === 0) {
    return [];
  }

  const combined: Array<{ element: Element; role: 'user' | 'assistant' }> = [
    ...userTurns.map((element) => ({ element, role: 'user' as const })),
    ...assistantTurns.map((element) => ({ element, role: 'assistant' as const })),
  ];

  combined.sort((a, b) => {
    const pos = a.element.compareDocumentPosition(b.element);
    return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });

  const userContentSelectors = ['.query-text', 'p'];
  const assistantContentSelectors = [
    '.response-content',
    'message-content',
    '.markdown.markdown-main-panel',
    '[data-response-index]',
  ];

  return combined
    .map(({ element, role }, index) => {
      const selectors = role === 'user' ? userContentSelectors : assistantContentSelectors;
      const contentElement = selectContent(element, selectors);
      const content = sanitizeGeminiContent(visibleText(contentElement));
      const thinkingNode =
        role === 'assistant'
          ? element.querySelector('thinking-thoughts, [data-thinking-content], .thought-chip, model-thoughts')
          : null;
      const thinkingContent = visibleText(thinkingNode);

      return {
        role,
        content,
        thinkingContent: thinkingContent.length > 0 ? thinkingContent : undefined,
        index,
      };
    })
    .filter((message) => message.content.length > 0);
}

/**
 * Tries role-differentiated selectors first (user-query / model-response custom elements),
 * then falls back to the generic message-content element with alternating-index role inference.
 * Confirmed current DOM: cloro.dev Playwright scraper targets `message-content` (March 2026).
 */
function extractViaSelectors(): ExtractedMessage[] {
  const container = conversationContainer();
  const semanticResults = extractWithSemanticNodes(container);
  if (semanticResults.length > 0) {
    return semanticResults;
  }

  // Strategy 2: generic message-content elements with alternating-role heuristic
  const contentEls = Array.from(container.querySelectorAll('message-content, .message-content'));
  if (contentEls.length > 0) {
    return contentEls
      .map((el, index) => {
        const role: 'user' | 'assistant' = index % 2 === 0 ? 'user' : 'assistant';
        const thinkingNode = role === 'assistant'
          ? el.querySelector('.thought-chip, model-thoughts')
          : null;
        const thinkingContent = visibleText(thinkingNode);
        return {
          role,
          content: sanitizeGeminiContent(visibleText(el)),
          thinkingContent: thinkingContent.length > 0 ? thinkingContent : undefined,
          index,
        };
      })
      .filter((m) => m.content.length > 0);
  }

  return [];
}

export const geminiAdapter: ChatAdapter = {
  platform: 'gemini',
  hostnames: ['gemini.google.com'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('gemini', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const observer = new MutationObserver(() => {
      // Gemini shows a loading indicator while generating
      const loading = document.querySelector(
        '.loading-indicator, [aria-label*="loading" i], [aria-busy="true"]',
      );
      if (loading === null) {
        onStreamEnd();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  },
};

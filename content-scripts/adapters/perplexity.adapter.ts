import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function textOf(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function extractViaSelectors(): ExtractedMessage[] {
  const nodes = Array.from(
    document.querySelectorAll(
      '.user-query-bubble, [data-testid="user-message"], .answer-header .prose, .prose',
    ),
  );

  return nodes
    .map((node, index) => {
      const role = node.matches('.user-query-bubble, [data-testid="user-message"]')
        ? 'user'
        : 'assistant';
      return {
        role,
        content: textOf(node),
        index,
      };
    })
    .filter((message) => message.content.length > 0);
}


export const perplexityAdapter: ChatAdapter = {
  platform: 'perplexity',
  hostnames: ['perplexity.ai', 'www.perplexity.ai'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('perplexity', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const observer = new MutationObserver(() => {
      const loading = document.querySelector('.loading-dots, .spinner, [aria-busy="true"]');
      if (loading === null) {
        onStreamEnd();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  },
};

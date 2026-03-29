import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function cleanText(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function extractViaSelectors(): ExtractedMessage[] {
  const turns = Array.from(
    document.querySelectorAll<HTMLElement>('.message-bubble, [data-message-role], [data-testid*="message" i]'),
  );

  return turns
    .map((turn, index) => {
      const roleAttr =
        turn.getAttribute('data-message-role') ?? turn.getAttribute('data-role') ?? '';
      const role = /assistant|grok|model/i.test(roleAttr)
        ? 'assistant'
        : /user|human/i.test(roleAttr)
          ? 'user'
          : index % 2 === 0
            ? 'user'
            : 'assistant';
      const detailsThinking = Array.from(turn.querySelectorAll('details')).find((details) =>
        /thinking/i.test(details.textContent ?? ''),
      );
      const thinkingContent = role === 'assistant' ? cleanText(detailsThinking ?? null) : '';
      return {
        role,
        content: cleanText(turn),
        thinkingContent: thinkingContent.length > 0 ? thinkingContent : undefined,
        index,
      };
    })
    .filter((message) => message.content.length > 0);
}


export const grokAdapter: ChatAdapter = {
  platform: 'grok',
  hostnames: ['grok.com', 'x.com'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('grok', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const observer = new MutationObserver(() => {
      const spinner = document.querySelector('.spinner, [data-testid*="spinner" i], [aria-busy="true"]');
      if (spinner === null) {
        onStreamEnd();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  },
};

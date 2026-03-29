import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function visibleText(element: HTMLElement | null): string {
  if (element === null) return '';
  return ((element.innerText ?? element.textContent) ?? '').replace(/\s+/g, ' ').trim();
}

function pickContentElement(root: Element): HTMLElement | null {
  const candidates = [
    '[data-message-content]',
    '.markdown',
    '.prose',
    '.whitespace-pre-wrap',
  ];

  for (const selector of candidates) {
    const element = root.querySelector<HTMLElement>(selector);
    if (element !== null) {
      return element;
    }
  }

  return root as HTMLElement;
}

function extractThinking(turn: HTMLElement): string | undefined {
  const summary = Array.from(turn.querySelectorAll('summary')).find((node) =>
    /thought for/i.test(node.textContent ?? ''),
  );

  const details = (summary?.closest('details') ?? turn.querySelector('details')) as HTMLElement | null;
  if (details === null) {
    return undefined;
  }

  const clone = details.cloneNode(true) as HTMLElement;
  clone.querySelector('summary')?.remove();
  const reasoning = visibleText(clone);
  return reasoning.length > 0 ? reasoning : undefined;
}

function extractViaSelectors(): ExtractedMessage[] {
  const container = document.querySelector('main') ?? document.body;
  const turns = Array.from(
    container.querySelectorAll<HTMLElement>('article[data-testid^="conversation-turn-"]'),
  );

  return turns
    .map((turn, index) => {
      const roleElement = turn.querySelector<HTMLElement>('[data-message-author-role]');
      const roleAttr = roleElement?.getAttribute('data-message-author-role');
      const role: 'user' | 'assistant' = roleAttr === 'assistant' ? 'assistant' : 'user';

      const contentEl = pickContentElement(roleElement ?? turn);
      const content = visibleText(contentEl);

      const thinkingContent = role === 'assistant' ? extractThinking(turn) : undefined;

      return { role, content, thinkingContent, index };
    })
    .filter((m) => m.content.length > 0);
}

export const chatgptAdapter: ChatAdapter = {
  platform: 'chatgpt',
  hostnames: ['chat.openai.com', 'chatgpt.com'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('chatgpt', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const observer = new MutationObserver(() => {
      // result-streaming class is present on the last assistant turn while tokens stream
      const isStreaming = document.querySelector('.result-streaming') !== null;
      if (!isStreaming) {
        onStreamEnd();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  },
};

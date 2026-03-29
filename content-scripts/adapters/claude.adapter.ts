import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function textOf(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function conversationContainer(): Element {
  const selectors = ['[data-testid="conversation-content"]', 'main'];
  for (const selector of selectors) {
    const node = document.querySelector(selector);
    if (node !== null) {
      return node;
    }
  }

  return document.body;
}

function mergeInDomOrder(
  users: Element[],
  assistants: Element[],
): Array<{ turn: Element; role: 'user' | 'assistant' }> {
  const merged: Array<{ turn: Element; role: 'user' | 'assistant' }> = [
    ...users.map((turn) => ({ turn, role: 'user' as const })),
    ...assistants.map((turn) => ({ turn, role: 'assistant' as const })),
  ];

  merged.sort((a, b) => {
    const position = a.turn.compareDocumentPosition(b.turn);
    return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });

  return merged;
}

function extractViaSelectors(): ExtractedMessage[] {
  const container = conversationContainer();
  const users = Array.from(container.querySelectorAll('[data-testid="human-turn"], .human-turn'));
  const assistants = Array.from(container.querySelectorAll('[data-testid="ai-turn"], .ai-turn'));
  const turns = mergeInDomOrder(users, assistants);

  return turns
    .map(({ turn, role }, index) => {
      const content = textOf(turn).replace(/\s*-\s*Claude\s*$/, '').trim();
      const thinkingContainer =
        role === 'assistant'
          ? turn.querySelector('details, [class*="thinking" i], [data-testid*="thinking" i]')
          : null;
      const thinkingContent = textOf(thinkingContainer);

      return {
        role,
        content,
        thinkingContent: thinkingContent.length > 0 ? thinkingContent : undefined,
        index,
      };
    })
    .filter((message) => message.content.length > 0);
}


export const claudeAdapter: ChatAdapter = {
  platform: 'claude',
  hostnames: ['claude.ai'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('claude', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const target = document.querySelector('.ai-turn:last-of-type') ?? document.body;
    let settleTimer: number | null = null;

    const observer = new MutationObserver(() => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      settleTimer = window.setTimeout(() => onStreamEnd(), 500);
    });

    observer.observe(target, { childList: true, subtree: true, characterData: true });
    return () => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      observer.disconnect();
    };
  },
};

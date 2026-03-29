import type { ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { withFallback } from './with-fallback';

function textOf(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

/**
 * Tries multiple selector strategies in order of stability.
 * DeepSeek uses React with CSS modules (hashed class names), so we rely on
 * semantic attributes and stable structural patterns rather than class names.
 */
function trySelectorsInOrder(): Element[] {
  // Strategy 1: role data attributes (most stable if present)
  const byRole = Array.from(
    document.querySelectorAll('[data-role="user"], [data-role="assistant"]'),
  );
  if (byRole.length > 0) return byRole;

  // Strategy 2: aria-label patterns
  const byAria = Array.from(
    document.querySelectorAll('[aria-label*="User" i], [aria-label*="Assistant" i]'),
  );
  if (byAria.length > 0) return byAria;

  // Strategy 3: <main> direct child sections / articles (structural)
  const mainChildren = Array.from(
    document.querySelectorAll('main > section, main > article, main > div > section'),
  );
  if (mainChildren.length >= 2) return mainChildren;

  // Strategy 4: <think> element siblings — its parent is an assistant turn
  const thinkElements = Array.from(document.querySelectorAll('think'));
  if (thinkElements.length > 0) {
    const containers = thinkElements
      .map((el) => el.closest('div, section, article'))
      .filter((el): el is Element => el !== null);
    if (containers.length > 0) return containers;
  }

  return [];
}

function inferRole(element: Element, index: number): 'user' | 'assistant' {
  const role =
    element.getAttribute('data-role') ??
    element.getAttribute('aria-label') ??
    '';
  if (/assistant|model|ai/i.test(role)) return 'assistant';
  if (/user|human/i.test(role)) return 'user';
  // Fallback: DeepSeek alternates user → assistant
  return index % 2 === 0 ? 'user' : 'assistant';
}

function extractViaSelectors(): ExtractedMessage[] {
  const turns = trySelectorsInOrder();

  return turns
    .map((turn, index) => {
      const role = inferRole(turn, index);
      const thinkingNode =
        role === 'assistant' ? turn.querySelector('think, details') : null;
      const thinkingContent = textOf(thinkingNode);
      return {
        role,
        content: textOf(turn),
        thinkingContent: thinkingContent.length > 0 ? thinkingContent : undefined,
        index,
      };
    })
    .filter((message) => message.content.length > 0);
}

export const deepseekAdapter: ChatAdapter = {
  platform: 'deepseek',
  hostnames: ['chat.deepseek.com'],
  extractMessages(): ExtractedMessage[] {
    return withFallback('deepseek', extractViaSelectors);
  },
  watchStreaming(onStreamEnd: () => void): () => void {
    const observer = new MutationObserver(() => {
      const stopButton = document.querySelector(
        '.fa-stop, [aria-label*="Stop" i], [data-testid*="stop" i]',
      );
      if (stopButton === null) {
        onStreamEnd();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  },
};

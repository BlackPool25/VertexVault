import { describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { perplexityAdapter } from '../../content-scripts/adapters/perplexity.adapter';
import { loadFixture } from './test-helpers';

describe('perplexity adapter', () => {
  it('extracts normal chat turns with roles', () => {
    loadFixture('perplexity/normal-chat.html');
    const messages = perplexityAdapter.extractMessages();

    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe('user');
    expect(messages[1]?.role).toBe('assistant');
  });

  it('does not produce thinking content for normal responses', () => {
    loadFixture('perplexity/normal-chat.html');
    const messages = perplexityAdapter.extractMessages();

    expect(messages[1]?.thinkingContent).toBeUndefined();
  });

  it('falls back to dom walker on empty selector result', () => {
    document.body.innerHTML = '<main></main>';
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const messages = perplexityAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback');
    fallbackSpy.mockRestore();
  });

  it('falls back to dom walker if selectors throw', () => {
    loadFixture('perplexity/normal-chat.html');
    const original = document.querySelectorAll.bind(document);
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback throw', index: 0 },
    ]);

    vi.spyOn(document, 'querySelectorAll').mockImplementation((selectors: string) => {
      if (selectors.includes('user-query-bubble') || selectors.includes('.prose')) {
        throw new Error('selector failed');
      }
      return original(selectors);
    });

    const messages = perplexityAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback throw');
    vi.restoreAllMocks();
  });
});

import { describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { grokAdapter } from '../../content-scripts/adapters/grok.adapter';
import { loadFixture } from './test-helpers';

describe('grok adapter', () => {
  it('extracts normal chat turns with roles', () => {
    loadFixture('grok/normal-chat.html');
    const messages = grokAdapter.extractMessages();

    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe('user');
    expect(messages[1]?.role).toBe('assistant');
  });

  it('extracts thinking content from details blocks', () => {
    loadFixture('grok/normal-chat.html');
    const messages = grokAdapter.extractMessages();

    expect(messages[1]?.thinkingContent).toContain('Relate components');
  });

  it('falls back to dom walker on empty selector result', () => {
    document.body.innerHTML = '<main></main>';
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const messages = grokAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback');
    fallbackSpy.mockRestore();
  });

  it('falls back to dom walker if selectors throw', () => {
    loadFixture('grok/normal-chat.html');
    const original = document.querySelectorAll.bind(document);
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback throw', index: 0 },
    ]);

    vi.spyOn(document, 'querySelectorAll').mockImplementation((selectors: string) => {
      if (selectors.includes('.message-bubble')) {
        throw new Error('selector failed');
      }
      return original(selectors);
    });

    const messages = grokAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback throw');
    vi.restoreAllMocks();
  });
});

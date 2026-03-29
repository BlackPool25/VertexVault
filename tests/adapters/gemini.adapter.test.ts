import { describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { geminiAdapter } from '../../content-scripts/adapters/gemini.adapter';
import { loadFixture } from './test-helpers';

describe('gemini adapter', () => {
  it('extracts normal exchanges as alternating roles', () => {
    loadFixture('gemini/normal-chat.html');
    const messages = geminiAdapter.extractMessages();

    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe('user');
    expect(messages[1]?.role).toBe('assistant');
  });

  it('keeps thinking content undefined when absent', () => {
    loadFixture('gemini/normal-chat.html');
    const messages = geminiAdapter.extractMessages();

    expect(messages[1]?.thinkingContent).toBeUndefined();
  });

  it('falls back to dom walker on empty selector result', () => {
    document.body.innerHTML = '<main></main>';
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const messages = geminiAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback');
    fallbackSpy.mockRestore();
  });

  it('falls back to dom walker if selectors throw', () => {
    loadFixture('gemini/normal-chat.html');
    const original = document.querySelector.bind(document);
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback throw', index: 0 },
    ]);

    vi.spyOn(document, 'querySelector').mockImplementation((selectors: string) => {
      if (selectors.includes('chat-window')) {
        throw new Error('selector failed');
      }
      return original(selectors);
    });

    const messages = geminiAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback throw');
    vi.restoreAllMocks();
  });
});

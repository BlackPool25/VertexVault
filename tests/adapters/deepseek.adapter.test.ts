import { describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { deepseekAdapter } from '../../content-scripts/adapters/deepseek.adapter';
import { loadFixture } from './test-helpers';

describe('deepseek adapter', () => {
  it('extracts normal message order and roles', () => {
    loadFixture('deepseek/with-thinking.html');
    const messages = deepseekAdapter.extractMessages();

    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe('user');
    expect(messages[1]?.role).toBe('assistant');
  });

  it('extracts thinking content from think nodes', () => {
    loadFixture('deepseek/with-thinking.html');
    const messages = deepseekAdapter.extractMessages();

    expect(messages[1]?.thinkingContent).toContain('stable semantic wrappers');
  });

  it('falls back to dom walker on empty selector result', () => {
    document.body.innerHTML = '<main></main>';
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const messages = deepseekAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback');
    fallbackSpy.mockRestore();
  });

  it('falls back to dom walker if selectors throw', () => {
    loadFixture('deepseek/with-thinking.html');
    const original = document.querySelectorAll.bind(document);
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback throw', index: 0 },
    ]);

    vi.spyOn(document, 'querySelectorAll').mockImplementation((selectors: string) => {
      if (selectors.includes('data-role')) {
        throw new Error('selector failed');
      }
      return original(selectors);
    });

    const messages = deepseekAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback throw');
    vi.restoreAllMocks();
  });
});

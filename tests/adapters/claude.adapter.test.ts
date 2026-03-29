import { describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { claudeAdapter } from '../../content-scripts/adapters/claude.adapter';
import { loadFixture } from './test-helpers';

describe('claude adapter', () => {
  it('extracts normal chat turns with roles', () => {
    loadFixture('claude/normal-chat.html');
    const messages = claudeAdapter.extractMessages();

    expect(messages).toHaveLength(2);
    expect(messages[0]?.role).toBe('user');
    expect(messages[1]?.role).toBe('assistant');
  });

  it('extracts thinking content from assistant turns', () => {
    loadFixture('claude/with-thinking.html');
    const messages = claudeAdapter.extractMessages();

    expect(messages[1]?.thinkingContent).toContain('trade-offs');
  });

  it('falls back to dom walker on empty selector result', () => {
    document.body.innerHTML = '<main></main>';
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const messages = claudeAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback');
    fallbackSpy.mockRestore();
  });

  it('falls back to dom walker if selectors throw', () => {
    loadFixture('claude/normal-chat.html');
    const original = document.querySelector.bind(document);
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback throw', index: 0 },
    ]);

    vi.spyOn(document, 'querySelector').mockImplementation((selectors: string) => {
      if (selectors.includes('conversation-content')) {
        throw new Error('selector failed');
      }
      return original(selectors);
    });

    const messages = claudeAdapter.extractMessages();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(messages[0]?.content).toBe('fallback throw');
    vi.restoreAllMocks();
  });
});

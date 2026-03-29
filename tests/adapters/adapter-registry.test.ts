import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as domWalker from '../../content-scripts/dom-walker';
import { getAdapterForHost, runExtraction } from '../../content-scripts/adapters/adapter-registry';

describe('adapter registry', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('returns an adapter for all supported hostnames', () => {
    expect(getAdapterForHost('chat.openai.com')?.platform).toBe('chatgpt');
    expect(getAdapterForHost('chatgpt.com')?.platform).toBe('chatgpt');
    expect(getAdapterForHost('claude.ai')?.platform).toBe('claude');
    expect(getAdapterForHost('gemini.google.com')?.platform).toBe('gemini');
    expect(getAdapterForHost('perplexity.ai')?.platform).toBe('perplexity');
    expect(getAdapterForHost('www.perplexity.ai')?.platform).toBe('perplexity');
    expect(getAdapterForHost('chat.deepseek.com')?.platform).toBe('deepseek');
    expect(getAdapterForHost('grok.com')?.platform).toBe('grok');
    expect(getAdapterForHost('x.com')?.platform).toBe('grok');
    expect(getAdapterForHost('www.gemini.google.com')?.platform).toBe('gemini');
  });

  it('returns null for unknown hostnames', () => {
    expect(getAdapterForHost('example.com')).toBeNull();
  });

  it('runExtraction on unsupported host uses fallback', async () => {
    window.history.replaceState({}, '', '/unsupported-chat');
    const fallbackSpy = vi.spyOn(domWalker, 'domWalkerExtract').mockReturnValue([
      { role: 'assistant', content: 'fallback', index: 0 },
    ]);

    const preview = await runExtraction();

    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(preview.usedFallback).toBe(true);
    expect(preview.platform).toBe('unknown');
  });
});

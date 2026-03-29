import { describe, expect, it } from 'vitest';
import { generateSessionId } from '../../shared/utils';

describe('shared utils', () => {
  it('generateSessionId returns a 16-char hex string', async () => {
    const sessionId = await generateSessionId('chatgpt', '/c/123', 'hello world');

    expect(sessionId).toMatch(/^[a-f0-9]{16}$/);
  });

  it('generateSessionId is deterministic for identical inputs', async () => {
    const first = await generateSessionId('chatgpt', '/c/123', 'same content');
    const second = await generateSessionId('chatgpt', '/c/123', 'same content');

    expect(first).toBe(second);
  });

  it('generateSessionId changes when platform differs', async () => {
    const first = await generateSessionId('chatgpt', '/c/123', 'same content');
    const second = await generateSessionId('claude', '/c/123', 'same content');

    expect(first).not.toBe(second);
  });
});

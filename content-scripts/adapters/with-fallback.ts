import type { ExtractedMessage } from '../../graph-engine/types';
import { domWalkerExtract } from '../dom-walker';
import { markFallbackUsed } from './fallback-state';

/**
 * Wraps a platform-specific extractor with fallback logic.
 * If the extractor returns 0 messages or throws, falls back to dom-walker.
 * Marks fallback state so the registry can report `usedFallback: true`.
 *
 * @param platform - Human-readable platform label for console warnings.
 * @param extractor - Platform-specific extraction function.
 * @returns Extracted messages (from adapter or dom-walker fallback).
 */
export function withFallback(
  platform: string,
  extractor: () => ExtractedMessage[],
): ExtractedMessage[] {
  try {
    const results = extractor();
    if (results.length === 0) {
      console.warn(
        `[VertexVault] ${platform} adapter: 0 messages from selectors, using dom-walker`,
      );
      markFallbackUsed();
      return domWalkerExtract();
    }
    return results;
  } catch (error) {
    console.warn(`[VertexVault] ${platform} adapter error, using dom-walker`, error);
    markFallbackUsed();
    return domWalkerExtract();
  }
}

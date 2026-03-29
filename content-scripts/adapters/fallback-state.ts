let usedFallback = false;

/**
 * Clears fallback marker before each extraction run.
 */
export function resetFallbackState(): void {
  usedFallback = false;
}

/**
 * Marks that a platform adapter had to use dom-walker fallback.
 */
export function markFallbackUsed(): void {
  usedFallback = true;
}

/**
 * Returns whether fallback was used since the last reset.
 */
export function getFallbackUsed(): boolean {
  return usedFallback;
}

/**
 * SHA-256 hash -> first 8 bytes as hex string (16 hex chars).
 * @param input String to hash.
 * @returns First 16 hex characters of SHA-256 digest.
 */
export async function shortHash(input: string): Promise<string> {
	const encoder = new TextEncoder();
	const data = encoder.encode(input);
	const hashBuffer = await crypto.subtle.digest('SHA-256', data);
	const bytes = new Uint8Array(hashBuffer).slice(0, 8);
	return Array.from(bytes)
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

/**
 * Generates a stable session id from platform, path, and first message content.
 * @param platform AI platform identifier.
 * @param pathname URL pathname for the current chat.
 * @param firstMessageContent First extracted message content snippet.
 * @returns 16-char deterministic session id.
 */
export async function generateSessionId(
	platform: string,
	pathname: string,
	firstMessageContent: string,
): Promise<string> {
	const snippet = firstMessageContent.trim().slice(0, 200);
	return shortHash(`${platform}|${pathname}|${snippet}`);
}

import type { CapturePreview, ChatAdapter, ExtractedMessage } from '../../graph-engine/types';
import { generateSessionId } from '../../shared/utils';
import { domWalkerExtract } from '../dom-walker';
import { chatgptAdapter } from './chatgpt.adapter';
import { claudeAdapter } from './claude.adapter';
import { deepseekAdapter } from './deepseek.adapter';
import { geminiAdapter } from './gemini.adapter';
import { grokAdapter } from './grok.adapter';
import { getFallbackUsed, resetFallbackState } from './fallback-state';
import { perplexityAdapter } from './perplexity.adapter';

const ADAPTERS: readonly ChatAdapter[] = [
	chatgptAdapter,
	claudeAdapter,
	geminiAdapter,
	perplexityAdapter,
	deepseekAdapter,
	grokAdapter,
];

/**
 * Returns the adapter matching current hostname, or null if unrecognized.
 */
export function getAdapterForHost(hostname: string): ChatAdapter | null {
	const normalized = hostname.toLowerCase();
	return (
		ADAPTERS.find((adapter) =>
			adapter.hostnames.some((knownHost) =>
				normalized === knownHost || normalized.endsWith(`.${knownHost}`),
			),
		) ?? null
	);
}

function getBaseMessages(adapter: ChatAdapter | null): {
	messages: ExtractedMessage[];
	platform: string;
	usedFallback: boolean;
} {
	if (adapter === null) {
		const fallbackMessages = domWalkerExtract();
		return {
			messages: fallbackMessages,
			platform: 'unknown',
			usedFallback: true,
		};
	}

	resetFallbackState();
	const messages = adapter.extractMessages();
	return {
		messages,
		platform: adapter.platform,
		usedFallback: getFallbackUsed(),
	};
}

/**
 * Runs extraction: picks adapter or falls back to dom-walker.
 */
export async function runExtraction(): Promise<CapturePreview> {
	const hostname = window.location.hostname;
	const adapter = getAdapterForHost(hostname);
	const { messages, platform, usedFallback } = getBaseMessages(adapter);
	const firstMessage = messages[0]?.content ?? '';

	return {
		sessionId: await generateSessionId(platform, window.location.pathname, firstMessage),
		platform,
		url: window.location.href,
		extractedAt: Date.now(),
		messages,
		usedFallback,
	};
}

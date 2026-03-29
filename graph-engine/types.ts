export type GraphFileName =
  | 'graph_chunk_entity_relation.graphml'
  | 'kv_store_full_docs.json'
  | 'kv_store_text_chunks.json'
  | 'vdb_chunks.json'
  | 'vdb_entities.json'
  | 'vdb_relationships.json'
  | 'commit_log.json';

export interface ExtractedMessage {
  role: 'user' | 'assistant';
  content: string;
  thinkingContent?: string;
  index: number;
}

export interface CapturePreview {
  sessionId: string;
  platform: string;
  url: string;
  extractedAt: number;
  messages: ExtractedMessage[];
  usedFallback: boolean;
}

export interface ChatAdapter {
  readonly platform: string;
  readonly hostnames: readonly string[];
  /** Extract all messages from current page DOM. Never throws - returns [] on failure. */
  extractMessages(): ExtractedMessage[];
  /** Returns cleanup fn. Calls onStreamEnd when last assistant message stops mutating. */
  watchStreaming(onStreamEnd: () => void): () => void;
}

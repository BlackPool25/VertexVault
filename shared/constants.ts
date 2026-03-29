export const DB_NAME = 'knowledgeforge';
export const DB_VERSION = 1;
export const HANDLES_STORE = 'handles';
export const ACTIVE_GRAPH_HANDLE_KEY = 'active-graph';

/**
 * IDB key for the list of all known graph names.
 * Stored as a JSON-serialised string[] under the handles store.
 * Written by Phase 3 NEW_GRAPH / SWITCH_GRAPH handlers.
 */
export const KNOWN_GRAPHS_KEY = 'known-graphs';

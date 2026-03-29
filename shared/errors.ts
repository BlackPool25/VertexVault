export class KnowledgeForgeError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'KnowledgeForgeError';
  }
}

export class StoreError extends KnowledgeForgeError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'StoreError';
  }
}

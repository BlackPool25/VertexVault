# AGENTS.md — VertexVault Chrome Extension

> This file is the authoritative context for all AI coding agents working on this project.
> Read it fully before writing a single line of code. Update it whenever a convention changes.

---

## 🧠 What You Are Building

A Chrome Extension called **VertexVault** that:
1. Reads AI chat content (messages + model thinking) from ChatGPT, Claude, Gemini, Perplexity, DeepSeek, and Grok via DOM scraping.
2. Stores extracted knowledge as a **versioned, portable knowledge graph** (GraphML + JSON files) in a user-chosen local directory via the File System Access API.
3. Applies a **Git-like mental model**: graphs are repos, captures are commits, forks are branches, merges are merges.
4. Allows users to **enrich prompts** with contextual retrieval from their graph before sending to any AI.
5. Uses an **LLM API** (configurable — OpenAI/Anthropic) only for entity extraction during capture. All retrieval, embedding, and storage is local JS.

**This is not a RAG chatbot. It is a personal knowledge versioning system that happens to use graph-RAG primitives for storage and retrieval.**

---

## 📁 Project Structure

```
vertexvault/
├── AGENTS.md                  ← you are here
├── manifest.json              ← MV3 manifest
├── background/
│   └── service-worker.ts      ← handles File System API, graph engine, API calls
├── content-scripts/
│   ├── adapters/
│   │   ├── adapter-registry.ts
│   │   ├── chatgpt.adapter.ts
│   │   ├── claude.adapter.ts
│   │   ├── gemini.adapter.ts
│   │   ├── perplexity.adapter.ts
│   │   ├── deepseek.adapter.ts
│   │   └── grok.adapter.ts
│   ├── dom-walker.ts          ← heuristic fallback scraper
│   └── injector.ts            ← prompt injection / copy UI
├── side-panel/
│   ├── App.tsx
│   ├── views/
│   │   ├── GraphView.tsx
│   │   ├── SessionView.tsx
│   │   ├── HistoryView.tsx    ← commit log / git log equivalent
│   │   ├── ForkView.tsx
│   │   └── ContextInjector.tsx
│   └── components/            ← small, focused UI components only
├── graph-engine/
│   ├── extractor.ts           ← LLM API call → entities + relationships
│   ├── embedder.ts            ← Transformers.js embeddings
│   ├── store.ts               ← IndexedDB + File System write
│   ├── retriever.ts           ← dual-level graph retrieval
│   ├── versioning.ts          ← commit / branch / merge / fork logic
│   └── types.ts               ← all shared TypeScript interfaces
├── shared/
│   ├── constants.ts
│   ├── utils.ts
│   └── errors.ts
└── tests/
    ├── adapters/
    ├── graph-engine/
    └── e2e/
```

---

## 🏗️ Architecture Constraints (Non-Negotiable)

### Extension Layer
- **Manifest V3 only.** No MV2 APIs. Background logic lives in `service-worker.ts`.
- **No remote servers.** The extension must work entirely offline except for the optional LLM API extraction call. Never phone home.
- Use `chrome.sidePanel` API for the side panel. Not a popup.
- Content scripts communicate with service worker via `chrome.runtime.sendMessage`. No shared DOM state.
- File System Access API (`showDirectoryPicker`) for user directory. Store the `FileSystemDirectoryHandle` in IndexedDB for session persistence.

### Graph Engine
- **File format is sacred.** Output files must exactly match LightRAG's file spec:
  - `graph_chunk_entity_relation.graphml`
  - `kv_store_full_docs.json`
  - `kv_store_text_chunks.json`
  - `vdb_chunks.json`
  - `vdb_entities.json`
  - `vdb_relationships.json`
  - `commit_log.json` ← our addition for versioning
- **Never rewrite the whole graph.** Only write deltas. Treat every capture as a commit that appends nodes/edges.
- Entity deduplication rule: **union merge** — newer captures add nodes/edges; conflicting entity summaries use the latest value but preserve history in `commit_log.json`.
- Reasoning/thinking content is stored **only on DECISION-type nodes**, in a `reasoning_trace` field. Do not pollute every node with thinking noise.

### LLM API Usage
- API is called **only** during graph extraction (when user clicks "Capture"). Never called passively.
- Always make API calls from the service worker, never from content scripts.
- API provider is configurable (OpenAI or Anthropic). Read from `chrome.storage.local` key `llm_config`.
- Model: use the provider's best available model at time of call — do not hardcode model strings in business logic; read from config.
- Always wrap API calls in retry logic (3 attempts, exponential backoff).

### Platform Adapters
- Each adapter must implement the `ChatAdapter` interface (see `graph-engine/types.ts`).
- Adapters use CSS selectors as primary extraction, MutationObserver for streaming detection.
- If primary selectors fail (return 0 messages), automatically fall back to `dom-walker.ts` full-page text extraction. Log a warning but never throw.
- Session boundary = new URL or new chat page load. Each URL gets a unique `sessionId` (hash of platform + pathname + timestamp of first message).

### Versioning (Git Model)
| Concept | Implementation |
|---|---|
| Repository | A named directory on disk |
| Commit | A delta object in `commit_log.json` with timestamp, sessionId, added nodes/edges |
| Branch/Fork | A copied directory with a `fork_metadata.json` linking back to parent |
| Merge | Union of two `commit_log.json` histories, conflict resolution by timestamp |
| HEAD | Latest entry in `commit_log.json` |

---

## 💻 Tech Stack (Do Not Deviate Without Updating This File)

| Layer | Technology |
|---|---|
| Extension framework | Chrome MV3, TypeScript |
| UI | React 18 + Tailwind CSS |
| Build tool | Vite + `vite-plugin-web-extension` |
| Embeddings | Transformers.js (`@xenova/transformers`) — `all-MiniLM-L6-v2` |
| Graph storage | Custom JSON/GraphML writer (no Python, no Neo4j dependency at runtime) |
| In-memory graph | `graphology` library — lightweight, JS-native directed graph |
| Vector similarity | `ml-distance` cosine similarity — no heavy FAISS/HNSW needed at this scale |
| Testing | Vitest + Playwright (e2e) |
| Package manager | pnpm |

---

## ✅ Coding Standards

### General
- **TypeScript strict mode always.** No `any` unless explicitly justified with a comment.
- Functional and declarative patterns. No classes except where Chrome APIs require it.
- Small, focused modules. If a file exceeds 200 lines, split it.
- Never write a function longer than 40 lines. Extract helpers.
- All async functions must have try/catch. Errors go to `shared/errors.ts` typed error classes.

### Naming
- Files: `kebab-case.ts`
- Components: `PascalCase.tsx`
- Functions/variables: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`
- Graph node/edge types: use the enum in `graph-engine/types.ts` — never hardcode strings

### Comments
- Every exported function must have a JSDoc comment explaining what it does, its params, and its return value.
- Complex graph traversal logic must have inline comments explaining the algorithm step by step.
- Do not comment obvious things. Comment the *why*, not the *what*.

### Tests
- Never create throwaway test scripts. Every test goes in `tests/`.
- Unit tests for all graph-engine functions — they are pure functions, 100% testable.
- Adapter tests use fixture HTML files (snapshots of real AI chat pages). Stored in `tests/adapters/fixtures/`.
- Run tests with `pnpm test`. All tests must pass before a feature is considered done.
- E2e tests in `tests/e2e/` use Playwright to load the extension in a real Chrome instance.

---

## 🚫 Hard Rules — Never Break These

1. **Never send chat content to any server other than the configured LLM API.** Privacy is the product.
2. **Never call `chrome.tabs.query` without checking for user permission first.** The extension is permission-minimal.
3. **Never rewrite `commit_log.json` entries.** Append only. History is immutable.
4. **Never ask the user to paste an API key in the UI without routing it through `chrome.storage.local` with `chrome.storage.session` for runtime.** Keys never touch content scripts.
5. **Never block the UI thread with graph operations.** All graph reads/writes go through the service worker via message passing.
6. **Never install a new production dependency without a comment in the PR explaining why the existing stack can't handle it.**

---

## 🔄 Workflow for Adding a New Platform Adapter

1. Create `content-scripts/adapters/{platform}.adapter.ts`
2. Implement the `ChatAdapter` interface fully
3. Add fixture HTML in `tests/adapters/fixtures/{platform}/`
4. Write unit tests covering: normal chat, streaming mid-response, thinking content present, thinking content absent, empty chat
5. Register adapter in `adapter-registry.ts`
6. Update this file's "Supported Platforms" section

**Supported Platforms (current):**
- [x] ChatGPT (chat.openai.com) — including o-series thinking
- [x] Claude (claude.ai) — including extended thinking `<parameter>` tags
- [x] Gemini (gemini.google.com) — including thinking mode
- [x] Perplexity (perplexity.ai)
- [x] DeepSeek (chat.deepseek.com)
- [x] Grok (grok.com / x.com/i/grok)

---

## 📋 Definition of Done (Per Feature)

A feature is done when:
- [ ] TypeScript compiles with zero errors
- [ ] `pnpm test` passes fully
- [ ] The feature works in a real Chrome extension load (`pnpm build && load unpacked`)
- [ ] No new `any` types introduced
- [ ] AGENTS.md updated if any convention changed
- [ ] At least one E2E test covers the happy path
# Phase Plan — VertexVault Build Roadmap

Each phase is independently testable and shippable. Never start Phase N+1 until Phase N's acceptance criteria are fully met. Each phase ends with a working extension you can load unpacked.

---

## Phase 0 — Scaffold & Tooling
**Goal:** A loadable, empty Chrome Extension with the full project structure, build pipeline, and test harness in place. No features. No bugs. Just green.

**Deliverables:**
- `manifest.json` (MV3) with `sidePanel`, `storage`, `scripting`, `activeTab` permissions
- Vite build pipeline with `vite-plugin-web-extension`, TypeScript strict, path aliases
- Empty side panel shell (React 18 + Tailwind — just renders "KnowledgeForge")
- Empty service worker that logs "SW alive" on install
- `AGENTS.md` in root
- `pnpm test` runs with zero tests and exits green

**Acceptance Criteria:**
- [ ] `pnpm build` succeeds with zero errors
- [ ] Extension loads unpacked in Chrome without errors
- [ ] Side panel opens when clicking the extension icon
- [ ] `pnpm test` exits green

**Out of scope:** Any actual functionality.

---

## Phase 1 — File System & Graph Directory
**Goal:** User can pick a directory. Extension remembers it across restarts. Graph file structure is created on first pick.

**Deliverables:**
- `showDirectoryPicker` flow in side panel → sends handle to service worker
- Service worker stores `FileSystemDirectoryHandle` in IndexedDB
- On directory pick, create the 7 graph files if they don't exist (empty valid defaults)
- Side panel shows current active graph name and path
- `store.ts` module with `initGraphDirectory()`, `readGraphFile()`, `writeGraphFile()`

**Acceptance Criteria:**
- [ ] User can pick a directory; it persists after closing and reopening Chrome
- [ ] The 7 graph files appear in the chosen directory after picking
- [ ] Files are valid JSON / valid GraphML (run schema validators in tests)
- [ ] `pnpm test` passes — unit tests for `store.ts`

**Out of scope:** Any graph content, capture, or LLM calls.

---

## Phase 2 — Platform Adapters (Read Only)
**Goal:** Extension can read all messages from all 6 supported AI platforms. No storage yet — just extraction and display in the side panel.

**Deliverables:**
- `ChatAdapter` interface in `types.ts`
- Adapters for: ChatGPT, Claude, Gemini, Perplexity, DeepSeek, Grok
- `dom-walker.ts` fallback (full-page text extraction)
- `adapter-registry.ts` auto-selects adapter by `window.location.hostname`
- MutationObserver integration — detects when streaming finishes
- Side panel "Preview Capture" view — shows extracted messages before any storage
- Session ID generation (hash of platform + pathname + first-message timestamp)

**Acceptance Criteria:**
- [ ] On each supported platform, clicking "Preview" in the side panel shows all messages in the current chat correctly
- [ ] Thinking/reasoning content is correctly identified and flagged separately from final responses
- [ ] If selectors fail, fallback text extraction activates (log visible in console)
- [ ] Adapter unit tests use HTML fixture files — no live network needed
- [ ] `pnpm test` passes

**Out of scope:** Graph writes, LLM calls, embeddings.

---

## Phase 3 — Graph Extraction & Capture (API Integration)
**Goal:** Clicking "Capture" calls the LLM API, extracts entities and relationships, and writes a delta commit to the graph files.

**Deliverables:**
- `extractor.ts` — builds extraction prompt, calls configured API (OpenAI/Anthropic), parses response
- API config UI in side panel options (provider, API key, model preference)
- `commit_log.json` schema and append-only write logic in `versioning.ts`
- Delta merge logic — union new nodes/edges with existing graph
- DECISION node special handling — `reasoning_trace` field populated from thinking content
- Entity deduplication: same entity name in same graph → merge summaries, keep both in history
- "Capture" button in side panel with loading state and success/error feedback
- Retry logic (3 attempts, exponential backoff) on API calls

**Acceptance Criteria:**
- [ ] After clicking "Capture" on a real Claude/ChatGPT chat, graph files on disk are updated
- [ ] GraphML file is importable in Gephi (manual spot-check)
- [ ] `commit_log.json` has a new entry for every capture — old entries are untouched
- [ ] Re-capturing the same chat merges cleanly — no duplicate nodes
- [ ] API key never appears in content script context
- [ ] `pnpm test` passes — extractor unit tests mock the API call

**Out of scope:** Retrieval, context injection, versioning UI.

---

## Phase 4 — Embeddings & Local Retrieval
**Goal:** Extension can retrieve relevant context from the graph for a user query — entirely locally, no API call.

**Deliverables:**
- `embedder.ts` — loads `all-MiniLM-L6-v2` via Transformers.js in service worker, generates embeddings for entities on capture
- `vdb_entities.json` populated with embeddings during capture
- `retriever.ts` — dual-level retrieval:
  - **Low-level**: cosine similarity on entity embeddings for specific entity lookup
  - **High-level**: node degree ranking for thematic / broad queries
  - Both levels run, results merged, top-K returned
- "Search graph" input in side panel — returns relevant nodes + their relationships

**Acceptance Criteria:**
- [ ] After capturing a graph, typing a query returns relevant entities (manual spot-check)
- [ ] Retrieval runs in <2 seconds for a graph with <500 nodes
- [ ] Retrieval is entirely offline — no API call fires
- [ ] `pnpm test` passes — retriever unit tests use a fixture graph with known entities

**Out of scope:** Prompt injection, versioning UI.

---

## Phase 5 — Context Injection
**Goal:** User types a prompt, clicks "Add Context," and gets an enriched prompt with relevant graph context either shown with a copy button or injected into the AI chat text box.

**Deliverables:**
- Context enrichment flow: user prompt → retrieval → API call to rewrite prompt with context
- `injector.ts` content script — attempts DOM injection into AI chat textarea
- Side panel "Inject Context" view:
  - Text input for user's raw prompt
  - "Add Context" button (calls retriever → API enrichment)
  - Shows enriched prompt with copy button
  - Toggle: "Auto-inject into page" (uses injector.ts) vs "Copy to clipboard"
- DOM injection per platform (each adapter knows its textarea selector)
- Graceful fallback: if injection fails, silently switch to copy mode

**Acceptance Criteria:**
- [ ] Typing a prompt and clicking "Add Context" returns an enriched prompt in <5 seconds
- [ ] Copy button works reliably
- [ ] DOM injection works on at least ChatGPT and Claude (the two most common targets)
- [ ] If injection fails, copy mode activates silently — no crash, no error shown to user
- [ ] `pnpm test` passes

**Out of scope:** Graph versioning UI (fork/merge/history).

---

## Phase 6 — Versioning UI (Git Operations)
**Goal:** User can view the commit history of their graph, fork it, and (basic) merge two forks.

**Deliverables:**
- `HistoryView.tsx` — shows all commits from `commit_log.json` with timestamps, session IDs, and delta summaries
- `ForkView.tsx` — pick a graph, pick a commit point, fork into a new directory
- `fork_metadata.json` written to fork directory linking it to parent and divergence commit
- Basic merge: union of two graphs' nodes/edges. Conflicts (same entity, different summary) resolved by newest-timestamp-wins with both versions preserved in `commit_log.json`
- Graph switcher in side panel header — shows all known graphs, lets user set active graph
- "Update Graph" vs "New Capture" distinction: Update re-runs extraction on current chat and merges; New Capture creates a fresh commit

**Acceptance Criteria:**
- [ ] Commit history displays correctly for a graph with 5+ commits
- [ ] Fork creates a valid copy with `fork_metadata.json`
- [ ] Switching active graph immediately affects which graph new captures go to
- [ ] Basic merge produces a valid, importable GraphML file
- [ ] `pnpm test` passes — versioning.ts unit tests for fork, merge, commit

**Out of scope:** Graph visualization (node-link diagram), sync/export.

---

## Phase 7 — Polish, Edge Cases & E2E Tests
**Goal:** Production-ready. All edge cases handled. Full E2E test suite. Ready for Chrome Web Store submission.

**Deliverables:**
- Playwright E2E tests for the full capture → retrieve → inject flow on at least one platform (use a static HTML fixture served locally to avoid live platform dependency)
- Error handling UI — user-visible toasts for: API key missing, directory permission lost, adapter fallback activated, merge conflict detected
- Onboarding flow — first-run walkthrough (pick directory, add API key, try a capture)
- Performance audit — capture pipeline must complete in <15s for a 20-turn chat
- `manifest.json` metadata complete for Web Store submission
- Privacy policy page (required for Web Store)
- README.md for open source release

**Acceptance Criteria:**
- [ ] E2E tests pass in CI (GitHub Actions)
- [ ] Extension passes Chrome Web Store pre-submission checks
- [ ] No TypeScript errors, no ESLint warnings
- [ ] Load time for side panel <500ms
- [ ] `pnpm test` passes

---

## Build Order Summary

```
Phase 0: Scaffold           → Loadable shell
Phase 1: File System        → Persistent directory
Phase 2: DOM Adapters       → Read chat content
Phase 3: Graph Extraction   → Write graph (API)
Phase 4: Local Retrieval    → Query graph (local)
Phase 5: Context Injection  → Enrich prompts
Phase 6: Versioning UI      → Fork / merge / history
Phase 7: Polish & E2E       → Ship it
```

Each arrow is a hard dependency. Never skip ahead.

---

## Key Libraries to Install at Scaffold (Phase 0)

```bash
pnpm add react react-dom
pnpm add -D typescript vite vite-plugin-web-extension
pnpm add -D @types/chrome tailwindcss
pnpm add graphology graphology-graphml
pnpm add @xenova/transformers
pnpm add ml-distance
pnpm add -D vitest playwright @playwright/test
```
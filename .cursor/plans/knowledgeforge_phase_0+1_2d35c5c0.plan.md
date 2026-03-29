---
name: KnowledgeForge Phase 0+1
overview: Build the KnowledgeForge Chrome Extension scaffold (Phase 0) and the File System + Graph Directory layer (Phase 1). The result is a loadable MV3 extension with a working side panel, green tests, and the ability to pick a directory that persists across Chrome restarts with all 7 LightRAG-spec graph files created on disk.
todos:
  - id: p0-deps
    content: Use Context7 MCP to fetch latest docs for vite-plugin-web-extension, idb, graphology. Then install all Phase 0 + Phase 1 production and dev dependencies with pnpm.
    status: pending
  - id: p0-config
    content: "Create all root config files: package.json, tsconfig.json, tsconfig.node.json, vite.config.ts, vitest.config.ts, tailwind.config.js, postcss.config.js, .gitignore"
    status: pending
  - id: p0-manifest
    content: Create manifest.json (MV3) with sidePanel, storage, scripting, activeTab permissions and side_panel entry pointing to side-panel/index.html
    status: pending
  - id: p0-sidepanel
    content: Create side-panel/index.html, side-panel/main.tsx, side-panel/App.tsx (stub rendering 'KnowledgeForge'), side-panel/index.css with Tailwind directives
    status: pending
  - id: p0-sw
    content: "Create background/service-worker.ts stub that logs 'SW alive' on install and calls chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })"
    status: pending
  - id: p0-stubs
    content: "Create all stub files: graph-engine/types.ts, graph-engine/store.ts, shared/constants.ts, shared/errors.ts, shared/utils.ts, content-scripts/adapters/adapter-registry.ts, and empty test directory gitkeeps"
    status: pending
  - id: p0-verify
    content: Run pnpm build (must exit 0) and pnpm test (must exit green with zero tests). Fix any TypeScript or build errors before proceeding.
    status: pending
  - id: p1-idb
    content: Create shared/idb.ts with openDb(), storeHandle(), and getHandle() using the idb package. DB name 'knowledgeforge', version 1, object store 'handles'.
    status: pending
  - id: p1-store
    content: Implement graph-engine/store.ts with initGraphDirectory(), getActiveGraphHandle(), readGraphFile(), writeGraphFile(), and GRAPH_FILE_DEFAULTS for all 7 LightRAG-spec files
    status: pending
  - id: p1-sw
    content: Extend background/service-worker.ts with chrome.runtime.onMessage handler for INIT_GRAPH_DIRECTORY and GET_ACTIVE_GRAPH message types
    status: pending
  - id: p1-ui
    content: Implement side-panel/App.tsx with directory picker button, active graph display, loading state, and error handling. Side panel calls showDirectoryPicker() on click.
    status: pending
  - id: p1-tests
    content: "Write tests/graph-engine/store.test.ts with fake-indexeddb and mocked FileSystemDirectoryHandle. Cover: all 7 files created, valid JSON/GraphML, no-overwrite on double-init, read/write round-trip, null handle when unset."
    status: pending
  - id: p1-verify
    content: Run pnpm build and pnpm test. Verify extension loads unpacked, directory picker works, 7 files appear on disk, and handle persists after Chrome restart.
    status: pending
isProject: false
---

# KnowledgeForge — Phase 0 + Phase 1 Build Plan

## Pre-flight

Before writing a single line of code:

1. Read `AGENTS.md` fully — it is the law
2. Use **Context7 MCP** to fetch current docs for: `vite-plugin-web-extension`, `@xenova/transformers`, `graphology`, `idb`
3. Package manager is **pnpm** (locked in AGENTS.md — do not substitute)

---

## Phase 0 — Scaffold & Tooling

### Files to Create

**Root config files:**

- `[package.json](package.json)` — scripts: `build`, `dev`, `test`. All deps listed below.
- `[tsconfig.json](tsconfig.json)` — strict mode, path aliases (`@/`* → `src/*`, `@graph/*` → `graph-engine/*`, `@shared/*` → `shared/*`)
- `[tsconfig.node.json](tsconfig.node.json)` — for Vite config compilation only
- `[vite.config.ts](vite.config.ts)` — `vite-plugin-web-extension` with manifest input
- `[vitest.config.ts](vitest.config.ts)` — `jsdom` environment, globals true, coverage via v8
- `[tailwind.config.js](tailwind.config.js)` — content: `['./side-panel/**/*.{ts,tsx}']`
- `[postcss.config.js](postcss.config.js)` — standard Tailwind/Autoprefixer setup
- `[.gitignore](.gitignore)` — `dist/`, `node_modules/`, `.pnpm-store/`

`**manifest.json`** (MV3):

```json
{
  "manifest_version": 3,
  "name": "KnowledgeForge",
  "version": "0.1.0",
  "description": "Convert AI conversations into a versioned knowledge graph",
  "permissions": ["sidePanel", "storage", "scripting", "activeTab"],
  "background": {
    "service_worker": "background/service-worker.ts",
    "type": "module"
  },
  "side_panel": { "default_path": "side-panel/index.html" },
  "action": { "default_title": "Open KnowledgeForge" }
}
```

`**background/service-worker.ts**` — Phase 0 stub:

```typescript
chrome.runtime.onInstalled.addListener(() => {
  console.log('[KnowledgeForge] SW alive');
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});
```

`**side-panel/index.html**` — standard Vite React HTML shell, loads `main.tsx`

`**side-panel/main.tsx**` — `ReactDOM.createRoot` mounting `<App />`

`**side-panel/App.tsx**` — Phase 0 stub, just renders "KnowledgeForge" with Tailwind classes. Full dark bg, centered text.

`**side-panel/index.css**` — Tailwind directives (`@tailwind base/components/utilities`)

**Stub files (empty but typed):**

- `graph-engine/types.ts` — Export empty `ChatAdapter` interface placeholder and `GraphFileName` type
- `graph-engine/store.ts` — Empty module, placeholder exports (Phase 1 fills this)
- `shared/constants.ts` — `export const DB_NAME = 'knowledgeforge'` and `DB_VERSION = 1`
- `shared/errors.ts` — Typed `KnowledgeForgeError` base class extending `Error`
- `shared/utils.ts` — Empty module
- `content-scripts/adapters/adapter-registry.ts` — Empty stub
- `tests/graph-engine/.gitkeep`, `tests/adapters/.gitkeep`, `tests/e2e/.gitkeep`

### Dependencies (pnpm add)

**Production:**

```
react react-dom graphology graphology-graphml @xenova/transformers ml-distance idb
```

**Dev:**

```
typescript vite vite-plugin-web-extension @vitejs/plugin-react
@types/chrome @types/react @types/react-dom
tailwindcss autoprefixer postcss
vitest @vitest/coverage-v8 jsdom @types/jsdom
playwright @playwright/test
fake-indexeddb
```

### Phase 0 Acceptance Gate

- `pnpm build` exits 0, `dist/` contains `manifest.json` + side panel HTML + service worker JS
- Extension loads unpacked in Chrome, side panel opens, shows "KnowledgeForge"
- `pnpm test` exits green (zero tests, zero failures)
- Zero TypeScript errors

---

## Phase 1 — File System & Graph Directory

### Architecture: How the directory handle flows

```mermaid
sequenceDiagram
    participant SP as SidePanel
    participant IDB as IndexedDB
    participant SW as ServiceWorker
    participant FS as FileSystem

    SP->>SP: User clicks "Pick Directory"
    SP->>FS: showDirectoryPicker()
    FS-->>SP: FileSystemDirectoryHandle
    SP->>IDB: storeHandle('active-graph', handle)
    SP->>SW: sendMessage({type:'INIT_GRAPH_DIRECTORY', directoryName})
    SW->>IDB: getHandle('active-graph')
    IDB-->>SW: FileSystemDirectoryHandle
    SW->>FS: Create 7 graph files (if not exist)
    SW-->>SP: {success:true, graphName}
    SP->>SP: Update UI with graph name
```



**Key constraint:** `showDirectoryPicker()` requires a user gesture — it must be called from the side panel (window context), never the service worker. The handle is stored to the shared-origin IndexedDB so the service worker can retrieve it.

### New Files

`**shared/idb.ts`** — IndexedDB helpers. Uses the `idb` package (Promise-based wrapper). Functions:

- `openDb(): Promise<IDBDatabase>` — opens `knowledgeforge` v1 with `handles` object store
- `storeHandle(key: string, handle: FileSystemDirectoryHandle): Promise<void>`
- `getHandle(key: string): Promise<FileSystemDirectoryHandle | null>`

`**graph-engine/store.ts`** — Core file system module. All functions are exported and JSDoc'd:

```typescript
export type GraphFileName =
  | 'graph_chunk_entity_relation.graphml'
  | 'kv_store_full_docs.json'
  | 'kv_store_text_chunks.json'
  | 'vdb_chunks.json'
  | 'vdb_entities.json'
  | 'vdb_relationships.json'
  | 'commit_log.json';

const GRAPH_FILE_DEFAULTS: Record<GraphFileName, string> = {
  'graph_chunk_entity_relation.graphml':
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<graphml xmlns="http://graphml.graphdrawing.org/graphml">\n' +
    '  <graph id="G" edgedefault="directed"/>\n</graphml>',
  'kv_store_full_docs.json': '{}',
  'kv_store_text_chunks.json': '{}',
  'vdb_chunks.json': '{}',
  'vdb_entities.json': '{}',
  'vdb_relationships.json': '{}',
  'commit_log.json': '[]',
};

export async function initGraphDirectory(handle: FileSystemDirectoryHandle): Promise<void>
export async function getActiveGraphHandle(): Promise<FileSystemDirectoryHandle | null>
export async function readGraphFile(filename: GraphFileName): Promise<string>
export async function writeGraphFile(filename: GraphFileName, content: string): Promise<void>
```

`initGraphDirectory` calls `storeHandle`, then iterates `GRAPH_FILE_DEFAULTS` and creates each file only if it doesn't already exist (check with `getFileHandle(..., { create: false })` catching `NotFoundError`).

`**background/service-worker.ts**` — Extended with message handler:

```typescript
type IncomingMessage =
  | { type: 'INIT_GRAPH_DIRECTORY'; directoryName: string }
  | { type: 'GET_ACTIVE_GRAPH' };
```

Handler calls `initGraphDirectory(handle)` from `store.ts` after retrieving handle from IDB. Returns `{ success: boolean; graphName: string | null }`.

`**side-panel/App.tsx**` — Replace stub with real UI:

- State: `activeGraph: string | null`, `isLoading: boolean`, `error: string | null`
- On mount: `chrome.runtime.sendMessage({ type: 'GET_ACTIVE_GRAPH' })` → set `activeGraph`
- "Pick Directory" button: calls `showDirectoryPicker()`, stores handle via `idb.storeHandle`, then messages service worker
- Shows active graph name or "No graph selected" 
- Minimal, clean Tailwind UI — dark sidebar style

`**tests/graph-engine/store.test.ts**` — Unit tests using `fake-indexeddb` and a mocked `FileSystemDirectoryHandle`:

- Test: `initGraphDirectory` creates all 7 files
- Test: created files have valid JSON (`JSON.parse` succeeds for JSON files)
- Test: created GraphML is well-formed XML (simple regex check for `<graphml` and `<graph`)
- Test: calling `initGraphDirectory` twice does not overwrite existing file content
- Test: `readGraphFile` returns the stored content
- Test: `writeGraphFile` persists content that `readGraphFile` subsequently returns
- Test: `getActiveGraphHandle` returns null when no handle stored

Vitest config must use `jsdom` environment and import `fake-indexeddb/auto` in setup file to polyfill IDB globally.

### Phase 1 Acceptance Gate

- User picks directory → 7 files appear on disk within 2 seconds
- Close Chrome, reopen → side panel shows same graph name (handle persisted in IDB)
- All 7 files are valid (JSON.parse succeeds for JSON files; GraphML has correct root element)
- `pnpm test` passes — all store unit tests green
- Zero TypeScript errors

---

## File Count Summary


| Phase | Files Created                                  | Files Modified                                              |
| ----- | ---------------------------------------------- | ----------------------------------------------------------- |
| 0     | ~15 (all new)                                  | 0                                                           |
| 1     | 3 new (`idb.ts`, store tests, store.ts filled) | 3 (`service-worker.ts`, `App.tsx`, `graph-engine/types.ts`) |



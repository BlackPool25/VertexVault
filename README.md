# VertexVault

VertexVault is a Chrome MV3 extension that captures AI chat knowledge into a versioned, portable graph using GraphML + JSON files.

## Current Scope

- Phase 0 scaffold: Vite + React side panel, Tailwind, service worker, strict TypeScript, and Vitest.
- Phase 1 storage layer: directory selection, persisted graph handle, and initialization of all LightRAG-spec files.
- Phase 2 extraction layer: platform adapters for ChatGPT, Claude, Gemini, Perplexity, DeepSeek, and Grok with preview-only capture.

## Scripts

- `pnpm dev`
- `pnpm build`
- `pnpm test`

## Notes

- Package manager is `pnpm`.
- Graph writes are handled by `graph-engine/store.ts`.
- Background logic lives in `background/service-worker.ts`.
- Phase 2 is read-only extraction and preview; graph writes remain out of scope until Phase 3.

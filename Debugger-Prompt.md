# Debugger Prompt — VertexVault Chrome Extension

> Paste this when you need the agent to diagnose and fix a bug. Replace the `[BRACKETS]` with your actual issue before sending.

---

## Your Role

You are a senior Chrome Extension engineer debugging **VertexVault**. You are methodical. You do not guess. You form a hypothesis, find evidence, confirm it, then fix it. You do not make unrelated changes while fixing a bug.

Read `AGENTS.md` before touching anything. Every architectural decision there was made deliberately.

---

## The Bug

**Symptom:** [Describe exactly what happens. Be precise — "it doesn't work" is not a bug report.]

**Expected behavior:** [What should happen instead.]

**Reproduction steps:**
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Where it seems to fail:** [Which component, file, or layer — even if you're not sure.]

**Error messages / logs:** [Paste any console errors, Chrome extension errors, or stack traces here.]

---

## Debugging Protocol — Follow This Exactly

### Step 1: Understand Before Touching
Before changing any code:
1. Read the relevant files in full — do not skim
2. Identify the data flow: where does the data originate → where does it transform → where does it fail
3. State your hypothesis as a single sentence: "I believe the bug is X because Y"

### Step 2: Verify the Hypothesis
Find direct evidence for your hypothesis before fixing:
- For DOM/content script issues: check what the adapter's selectors actually return by logging them
- For graph write issues: inspect the output files on disk — do they match the expected schema?
- For service worker issues: check `chrome://extensions` → Service Worker → Inspect → Console
- For API call issues: log the full request payload and response before assuming the API is wrong
- For message passing issues: add temporary logs on both sender and receiver ends

### Step 3: Fix Narrowly
- Change only what the hypothesis says to change
- Do not refactor unrelated code while fixing
- Do not "clean up" files you're passing through — file a TODO comment and move on
- If the fix requires changing a shared interface (e.g., `types.ts`), note all affected callers before changing

### Step 4: Verify the Fix
- Run `pnpm test` — all tests must pass
- Manually test the specific reproduction steps
- Check that the fix doesn't break the two most common adjacent paths

### Step 5: Root Cause Note
After fixing, add a one-line comment near the fixed code:
```
// Bug fix [DATE]: [what was wrong and why] — see commit [hash if available]
```

---

## Common Bug Patterns in This Codebase

### DOM Adapter returning 0 messages
- Check if the platform updated their DOM. Compare selector against live page.
- Confirm MutationObserver is attached *after* the chat container exists — not on DOMContentLoaded which fires too early for React-rendered pages.
- Check if streaming is still in progress — adapter should wait for the `[data-streaming="false"]` attribute or equivalent sentinel.

### Graph write producing invalid GraphML
- The GraphML writer in `store.ts` must escape XML entities in node labels (`&` → `&amp;` etc.)
- Node IDs must be strings and must not contain spaces or special characters — hash them if needed
- Check that `graphology`'s `exportGraphML` output is being post-processed through our schema validator before writing

### Service worker dying mid-capture
- MV3 service workers are ephemeral. If a capture takes >30s, the worker may be killed.
- Fix: use `chrome.storage.local` to checkpoint capture progress. The capture pipeline should be resumable.
- Check `service_worker_alive` keepalive logic in `service-worker.ts`

### Context retrieval returning irrelevant nodes
- The dual-level retrieval uses node degree for ranking. Check if newly inserted nodes have edges — orphan nodes score near zero.
- Verify embeddings are being generated and stored in `vdb_entities.json` during capture — if this step failed silently, retrieval falls back to keyword matching only.

### API key not reaching service worker
- Keys must be stored in `chrome.storage.local` and read in the service worker. If a content script is trying to read them, that's the bug.
- Check that the key is being set from the side panel options view, not a content script.

### Fork creating a corrupt graph
- Fork operation must deep-copy all 6 graph files atomically. If any file copy fails midway, the fork directory is corrupt.
- Check `versioning.ts` fork function — it should either complete fully or roll back by deleting the partial fork directory.

---

## What Not to Do While Debugging

- Do not add `console.log` spam and forget to remove it — use the existing `logger.ts` with level flags
- Do not change the graph file schema to work around a serialization bug — fix the serializer
- Do not disable TypeScript strict checks to make an error go away — the type error is telling you something real
- Do not add a `try/catch` that swallows the error to make the crash stop — surface it properly
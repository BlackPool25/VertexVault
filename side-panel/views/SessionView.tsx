import { useState } from 'react';
import type { CapturePreview } from '../../graph-engine/types';

type PreviewResponse = {
  success: boolean;
  error?: string;
  preview?: CapturePreview;
};

type ViewState = 'idle' | 'loading' | 'result' | 'error' | 'unsupported';

type SessionPayload = {
  state: ViewState;
  error: string | null;
  preview: CapturePreview | null;
};

function formatRole(role: 'user' | 'assistant'): string {
  return role === 'user' ? 'User' : 'Assistant';
}

function MessageCard({
  content,
  role,
  thinkingContent,
}: {
  role: 'user' | 'assistant';
  content: string;
  thinkingContent?: string;
}): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [showThinking, setShowThinking] = useState(false);
  const shouldTruncate = content.length > 300;
  const visibleContent = shouldTruncate && !expanded ? `${content.slice(0, 300)}...` : content;

  return (
    <article className="rounded-lg border border-slate-700 bg-slate-900 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="rounded-full bg-slate-700 px-2 py-1 text-xs font-semibold text-slate-100">
          {formatRole(role)}
        </span>
      </div>
      <p className="text-sm text-slate-200">{visibleContent}</p>
      {shouldTruncate ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-2 text-xs font-medium text-emerald-300 hover:text-emerald-200"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
      {thinkingContent !== undefined ? (
        <div className="mt-3 rounded-md border border-amber-700/70 bg-amber-950/30 p-2">
          <button
            type="button"
            onClick={() => setShowThinking((value) => !value)}
            className="text-xs font-semibold text-amber-300"
          >
            {showThinking ? 'Hide Thinking' : 'Show Thinking'}
          </button>
          {showThinking ? <p className="mt-2 text-xs text-amber-100">{thinkingContent}</p> : null}
        </div>
      ) : null}
    </article>
  );
}

function PreviewMeta({ preview }: { preview: CapturePreview }): JSX.Element {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
      <p>Platform: {preview.platform}</p>
      <p>Messages: {preview.messages.length}</p>
      {preview.usedFallback ? (
        <p className="mt-1 rounded bg-amber-900/40 px-2 py-1 text-amber-300">
          Fallback extractor was used because page selectors did not match.
        </p>
      ) : null}
    </div>
  );
}

function SessionStateBlock({ state, error }: { state: ViewState; error: string | null }): JSX.Element | null {
  if (state === 'idle') {
    return (
      <p className="text-sm text-slate-300">
        Read the current chat page and preview extracted messages before writing any graph data.
      </p>
    );
  }

  if (state === 'loading') {
    return <p className="text-sm text-slate-300">Loading preview...</p>;
  }

  if (state === 'unsupported') {
    return (
      <p className="rounded-lg border border-amber-700 bg-amber-950/30 px-3 py-2 text-sm text-amber-200">
        This page is not a supported AI platform.
      </p>
    );
  }

  if (state === 'error') {
    return (
      <p className="rounded-lg border border-rose-700 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
        Could not read this page. {error ?? 'Try refreshing and opening a supported chat page.'}
      </p>
    );
  }

  return null;
}

function ResultList({ preview }: { preview: CapturePreview | null }): JSX.Element | null {
  if (preview === null) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <PreviewMeta preview={preview} />
      <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
        {preview.messages.map((message) => (
          <MessageCard
            key={`${message.role}-${message.index}`}
            role={message.role}
            content={message.content}
            thinkingContent={message.thinkingContent}
          />
        ))}
      </div>
    </div>
  );
}

async function requestPreview(): Promise<SessionPayload> {
  const response = (await chrome.runtime.sendMessage({ type: 'GET_PREVIEW' })) as PreviewResponse;
  if (!response.success) {
    if (response.error === 'NOT_SUPPORTED_PLATFORM') {
      return { state: 'unsupported', error: null, preview: null };
    }

    return {
      state: 'error',
      error: response.error ?? 'Could not read this page.',
      preview: null,
    };
  }

  if (response.preview === undefined) {
    return {
      state: 'error',
      error: 'Extraction returned no data. Try refreshing the page.',
      preview: null,
    };
  }

  return {
    state: 'result',
    error: null,
    preview: response.preview,
  };
}

/**
 * Renders read-only capture preview fetched from the active AI chat tab.
 */
export default function SessionView(): JSX.Element {
  const [state, setState] = useState<ViewState>('idle');
  const [preview, setPreview] = useState<CapturePreview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onPreview = async (): Promise<void> => {
    setState('loading');
    setError(null);

    try {
      const payload = await requestPreview();
      setError(payload.error);
      setPreview(payload.preview);
      setState(payload.state);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not read this page.');
      setState('error');
    }
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-100">Preview Capture</h2>
        <button
          type="button"
          disabled={state === 'loading'}
          onClick={() => {
            void onPreview();
          }}
          className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-cyan-700"
        >
          {state === 'loading' ? 'Reading...' : 'Preview Capture'}
        </button>
      </div>

      <SessionStateBlock state={state} error={error} />

      {state === 'result' ? <ResultList preview={preview} /> : null}

      <div className="mt-4">
        <button
          type="button"
          disabled
          title="Coming in Phase 3"
          className="w-full cursor-not-allowed rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-400"
        >
          Capture to Graph (Coming in Phase 3)
        </button>
      </div>
    </section>
  );
}

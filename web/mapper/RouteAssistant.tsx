import { useEffect, useRef, useState } from 'react';
import { useRouteEditor } from '@the-mapper/react';
import { editor, root } from './host';

export function RouteAssistant() {
  const document = useRouteEditor(editor);
  const variant = document.activeVariantId;
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setMessage('');
  }, [variant]);
  useEffect(() => () => pending.current?.abort(), []);

  function cancel() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  }

  async function ask() {
    if (!prompt.trim()) return;
    cancel();
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setMessage('Working on your color…');
    setFailed(false);
    try {
      const response = await fetch(root.dataset.assistantUrl!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: request.signal,
        body: JSON.stringify({ prompt, scope: 'route', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const result = await response.json();
      if (request.signal.aborted || pending.current !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t update the color.');
      if (editor.document.activeVariantId !== variant) {
        throw new Error('The selected variant changed. Ask again for this variant.');
      }
      if (result.action === 'set_route_color' && /^#[0-9a-f]{6}$/i.test(result.color)) {
        editor.execute({ type: 'route.style.update', style: { color: result.color } });
        setMessage(`Applied ${result.color}. Undo reverses it; Save route keeps it.`);
      } else {
        setMessage(result.message);
      }
    } catch (error) {
      if (!request.signal.aborted) {
        setFailed(true);
        setMessage(error instanceof Error ? error.message : 'Couldn’t update the color.');
      }
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <details className="control-group assistant-panel">
      <summary>Try AI · Route color</summary>
      <div className="control-body assistant-panel__body">
        <label htmlFor="assistant-color-prompt">What color would you like?</label>
        <textarea
          id="assistant-color-prompt"
          rows={2}
          maxLength={1600}
          value={prompt}
          placeholder="Make this route forest green"
          onChange={event => { cancel(); setPrompt(event.target.value); setMessage(''); }}
        />
        <p className="field-help">Changes only the selected variant.</p>
        <div className="assistant-actions">
          <button type="button" disabled={busy || !prompt.trim()} onClick={() => void ask()}>
            {busy ? 'Thinking…' : 'Apply color'}
          </button>
          {busy && <button type="button" onClick={() => { cancel(); setMessage('Cancelled. Nothing changed.'); }}>Cancel</button>}
        </div>
        {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
      </div>
    </details>
  );
}

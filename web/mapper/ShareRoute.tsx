import {useEffect, useState} from 'react';
import type {RoutePublication} from './route-session';

type Props = Readonly<{
  publication: RoutePublication;
  publish(published: boolean): Promise<RoutePublication>;
  onChange(publication: RoutePublication): void;
}>;

export function ShareRoute({publication, publish, onChange}: Props) {
  const [busy, setBusy] = useState(false);
  const [manualLink, setManualLink] = useState('');
  const [status, setStatus] = useState('');
  const url = publication.publicURL ? new URL(publication.publicURL, location.origin).href : '';

  useEffect(() => {
    if (status !== 'Link copied.') return;
    const timer = window.setTimeout(() => setStatus(''), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy(link: string) {
    setManualLink('');
    try { await navigator.clipboard.writeText(link); setStatus('Link copied.'); }
    catch { setManualLink(link); setStatus('Copy this link to share it.'); }
  }

  async function share() {
    if (busy) return;
    setBusy(true); setStatus(''); setManualLink('');
    try {
      const next = publication.published ? publication : await publish(true);
      onChange(next);
      const link = new URL(next.publicURL, location.origin).href;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try {
          await navigator.share({title: document.title, url: link});
        } catch (error) {
          if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
        }
      } else await copy(link);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The link couldn’t be created. Try again.');
    } finally { setBusy(false); }
  }

  async function stopSharing() {
    if (busy) return;
    setBusy(true); setStatus('');
    try { onChange(await publish(false)); setManualLink(''); setStatus('Sharing stopped.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Sharing couldn’t be stopped. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <section className="retki-share retki-share--inline" aria-label="Share route">
      <div className="retki-share__inline-actions">
        <button type="button" className="retki-share__direct" disabled={busy} aria-busy={busy} onClick={() => void share()}>
          {busy ? 'Sharing…' : 'Share'}
        </button>
        {publication.published && url && <>
          <a className="retki-share__icon" href={url} target="_blank" rel="noopener" aria-label="Open public page" title="Open public page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6L10 14M10 4H4v16h16v-6" /></svg>
          </a>
          <button type="button" className="retki-share__icon" disabled={busy} onClick={() => void stopSharing()} aria-label="Stop sharing" title="Stop sharing">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2" /></svg>
          </button>
        </>}
      </div>
      {status && <p className="retki-share__status" role="status">{status}</p>}
      {manualLink && <input className="retki-share__manual-link" readOnly value={manualLink} aria-label="Public link" onFocus={event => event.currentTarget.select()} />}
    </section>
  );
}

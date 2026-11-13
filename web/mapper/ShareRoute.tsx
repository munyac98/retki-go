import {useState} from 'react';
import type {RoutePublication} from './route-session';

type Props = Readonly<{
  publication: RoutePublication;
  publish(published: boolean): Promise<RoutePublication>;
  onChange(publication: RoutePublication): void;
}>;

/** Publishing is sharing: one action makes the link and copies (or shares) it. */
export function ShareRoute({publication, publish, onChange}: Props) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const url = publication.publicURL ? new URL(publication.publicURL, location.origin).href : '';

  async function copy(link: string) {
    try { await navigator.clipboard.writeText(link); setStatus('Link copied.'); }
    catch { setStatus('Copy the link above to share it.'); }
  }

  async function share() {
    if (busy) return;
    setBusy(true); setStatus('');
    try {
      const next = publication.published ? publication : await publish(true);
      onChange(next);
      const link = new URL(next.publicURL, location.origin).href;
      // Phones get the share sheet; desktops get the link on the clipboard.
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({title: document.title, url: link}); setStatus(''); } catch { /* Dismissed. */ }
      } else await copy(link);
    } catch (e) {
      setStatus((e as Error).message || 'The link couldn’t be created. Try again.');
    } finally { setBusy(false); }
  }

  async function stopSharing() {
    if (busy) return;
    setBusy(true); setStatus('');
    try { onChange(await publish(false)); setStatus('Sharing stopped. The old link no longer works; sharing again brings it back.'); }
    catch (e) { setStatus((e as Error).message || 'Sharing couldn’t be stopped. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <section className="retki-share" aria-label="Share route">
      {publication.published && url ? (
        <>
          <div className="retki-share__link">
            <input type="text" readOnly value={url} aria-label="Public link" onFocus={event => event.currentTarget.select()} />
            <button type="button" onClick={() => void copy(url)}>Copy</button>
          </div>
          <div className="retki-share__actions">
            <a href={url} target="_blank" rel="noopener">Open public page</a>
            <button type="button" className="retki-share__stop" disabled={busy} onClick={() => void stopSharing()}>Stop sharing</button>
          </div>
        </>
      ) : (
        <>
          <button type="button" className="retki-share__primary" disabled={busy} aria-busy={busy} onClick={() => void share()}>
            {busy ? 'Creating link…' : 'Share link'}
          </button>
          <p className="retki-share__hint">Creates a public page anyone with the link can view, with the map, options and GPX download.</p>
        </>
      )}
      {status && <p className="retki-share__status" role="status">{status}</p>}
    </section>
  );
}

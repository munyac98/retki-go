// All signed-in pages share one stream. Events contain authoritative job snapshots.
export function mergeSyncState(previous, incoming) {
 const known = new Map((previous?.jobs || []).map(job => [job.id, job]));
 return {...incoming, jobs: incoming.jobs.map(job => {
  const old = known.get(job.id); return old && old.version > job.version ? old : job;
 })};
}
export function jobSummary(job) {
 const c = job.counts;
 return `${c.imported || 0} imported · ${c.skipped || 0} already imported · ${c.retrying || 0} retrying · ${c.failed || 0} failed · ${(c.queued || 0) + (c.running || 0)} remaining${c.cancelled ? ` · ${c.cancelled} cancelled` : ''}`;
}
export async function syncRequest(path, body, options = {}) {
 const response = await fetch(path, {
  ...options,
  headers: {Accept: 'application/json', ...(body === undefined ? {} : {'Content-Type':'application/json'})},
  ...(body === undefined ? {} : {method:'POST', body:JSON.stringify(body)}),
  signal: options.signal || AbortSignal.timeout(15000),
 });
 if (response.redirected) throw new Error('Sign in again to manage imports.');
 let value;
 try {value = await response.json();}
 catch {throw new Error('The import service returned an unreadable response. Saved progress is kept; refresh progress before starting again.');}
 if (!response.ok) {
  const error = new Error(value.error || 'Import service is unavailable. Your saved progress is kept.');
  error.status = response.status; error.job = value.job; throw error;
 }
 return value;
}
export function jobHeading(job) {
 if (job.cancelRequested && !job.finishedAt) return 'Cancelling after the current request';
 if (job.state === 'reconnect') return 'Reconnect Strava to resume';
 if (job.state === 'waiting') return 'Waiting for Strava’s request allowance';
 if (job.state === 'retrying') return 'Waiting to retry';
 if (job.mode === 'catalogue') {
  if (job.state === 'cancelled') return 'Route discovery cancelled';
  if (job.finishedAt) return job.state === 'failed' ? 'Route list could not be refreshed' : 'Route list ready';
  return 'Finding your Strava routes…';
 }
 if (job.state === 'cancelled') return 'Import cancelled';
 if (job.finishedAt) return job.counts.failed ? 'Import finished with issues' : 'Import complete';
 if (!job.discoveryDone) return 'Finding your Strava routes…';
 return 'Importing from Strava';
}
function mountSync() {
 let state, stream, disposed = false, refreshController;
 const notice = document.createElement('aside');
 notice.className = 'sync-notice'; notice.setAttribute('aria-label','Strava imports'); notice.hidden = true;
 const message = document.createElement('p'); message.setAttribute('role','status');
 const link = document.createElement('a'); link.textContent = 'View imports';
 const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.textContent = 'Dismiss'; dismiss.className = 'button--text';
 notice.append(message,link,dismiss); document.body.append(notice);
 let shown;
 function render() {
  if (!state) return;
  shown = state.jobs.find(job => job.mode !== 'catalogue' && job.finishedAt && !job.acknowledgedAt)
   || state.jobs.find(job => job.mode !== 'catalogue' && !job.finishedAt);
  notice.hidden = !shown || !!document.querySelector('[data-strava-imports]');
  if (!shown) return;
  message.textContent = `${jobHeading(shown)}. ${jobSummary(shown)}`;
  link.href = `/settings/strava/routes?job=${encodeURIComponent(shown.id)}`;
  dismiss.hidden = !shown.finishedAt;
 }
 function publish(incoming) {
  if (disposed) return;
  state = mergeSyncState(state,incoming); render();
  if (!state.accountID && state.jobs.length===0) stream?.close();
  window.dispatchEvent(new CustomEvent('retki:sync',{detail:state}));
 }
 function connect() {
  stream?.close(); stream = new EventSource('/api/strava/events');
  stream.addEventListener('sync',event => {
   try {publish(JSON.parse(event.data));}
   catch {window.dispatchEvent(new CustomEvent('retki:sync-error',{detail:'Import progress could not be read. Reconnecting…'})); stream.close(); setTimeout(() => {if (!disposed) connect();},3000);}
  });
  stream.onerror = () => window.dispatchEvent(new CustomEvent('retki:sync-error',{detail:'Live progress is reconnecting. Your imports continue on the server.'}));
 }
 async function refresh() {
  refreshController?.abort(); const controller = new AbortController();refreshController=controller;
  try {publish(await syncRequest('/api/strava/sync',undefined,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])}));}
  catch (error) {if (!controller.signal.aborted) window.dispatchEvent(new CustomEvent('retki:sync-error',{detail:error.message}));}
 }
 dismiss.addEventListener('click',async () => {
  if (!shown) return; const id = shown.id; dismiss.disabled = true;
  try {await syncRequest(`/api/strava/jobs/${id}/acknowledge`,{});await refresh();}
  catch (error) {message.textContent = error.message;}
  finally {dismiss.disabled = false;}
 });
 window.addEventListener('retki:sync-request',() => {if (state) window.dispatchEvent(new CustomEvent('retki:sync',{detail:state}));});
 window.addEventListener('retki:sync-refresh',refresh);
 window.addEventListener('pagehide',() => {disposed=true;stream?.close();refreshController?.abort();});
 window.addEventListener('pageshow',event => {if (event.persisted) {disposed=false;connect();void refresh();}});
 connect();
}
if (typeof document !== 'undefined' && !window[Symbol.for('retki.sync.mounted')]) {
 window[Symbol.for('retki.sync.mounted')] = true;mountSync();
}

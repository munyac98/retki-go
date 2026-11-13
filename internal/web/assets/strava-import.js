// Requests run in sequence to respect Strava's shared rate limits.
export async function runImportQueue(items, importOne, progress, stopped) {
 const results = [];
 for (const item of items) {
  if (stopped()) break;
  let halt = false;
  try {
   const value = await importOne(item);
   results.push({item, ok: true, existing: value.existing});
  } catch (error) {
   results.push({item, ok: false});
   halt = error.halt === true;
  }
  progress(results, items.length);
  if (halt) break;
 }
 return results;
}

function mountImports() {
 const list = document.querySelector('.strava-route-list');
 if (!list) return;
 const selected = document.querySelector('[data-import-selected]');
 const all = document.querySelector('[data-import-all]');
 const selectShown = document.querySelector('[data-select-page]');
 const stop = document.querySelector('[data-import-stop]');
 const summary = document.querySelector('[data-batch-status]');
 const progress = document.querySelector('[data-batch-progress]');
 const controller = new AbortController();
 let busy = false, stopped = false;
 const rows = () => [...list.querySelectorAll('[data-strava-route]')];
 const checkbox = row => row.querySelector('[data-select-route]');
 const available = () => rows().filter(row => row.dataset.imported !== 'true');
 function updateControls() {
  const remaining = available(), count = remaining.filter(row => checkbox(row).checked).length;
  selected.textContent = count ? `Import selected (${count})` : 'Import selected';
  selected.disabled = busy || count === 0;
  all.disabled = busy;
  selectShown.disabled = busy || remaining.length === 0;
  selectShown.checked = remaining.length > 0 && count === remaining.length;
  selectShown.indeterminate = count > 0 && count < remaining.length;
  for (const row of rows()) {
   checkbox(row).disabled = busy || row.dataset.imported === 'true';
   row.querySelector('button').disabled = busy || row.dataset.imported === 'true';
  }
 }
 function show(message) { summary.hidden = false; summary.textContent = message; }
 async function importOne(row) {
  const form = row.querySelector('form'), button = form.querySelector('button');
  const status = row.querySelector('[data-import-status]');
  button.textContent = 'Importing…'; row.setAttribute('aria-busy', 'true');
  status.hidden = false; status.textContent = 'Downloading and saving…';
  try {
   const response = await fetch(form.action, {
    method: 'POST', headers: {Accept: 'application/json'}, body: new FormData(form),
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]),
   });
   const result = await response.json();
   if (!response.ok) {
    const error = new Error(result.error || 'Import failed. Try again.');
    error.halt = response.status === 401 || response.status === 429;
    throw error;
   }
   if (typeof result.routeID !== 'string' || (!result.deleted && result.editURL !== `/routes/${result.routeID}`)) {
    throw new Error('Incomplete response. Retry to confirm the route was saved.');
   }
   row.dataset.imported = 'true'; checkbox(row).checked = false;
   button.textContent = result.existing ? 'Already imported' : 'Imported';
   status.textContent = result.deleted ? 'Previously imported, then deleted from Retki.' : result.existing ? 'Your existing Retki route was kept. ' : 'Saved to your routes. ';
   if (!result.deleted) {
    const link = document.createElement('a'); link.href = result.editURL; link.textContent = 'Open route'; status.append(link);
   }
   return result;
  } catch (error) {
   status.textContent = error instanceof Error ? error.message : 'Import failed. Try again.';
   button.textContent = 'Retry import'; throw error;
  } finally { row.setAttribute('aria-busy', 'false'); }
 }
 async function appendPage(url) {
  const response = await fetch(url, {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])});
  if (response.redirected || !response.ok) throw new Error('Could not load routes. Check your connection and retry.');
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  if (!page.querySelector('.strava-route-list')) throw new Error('Strava routes were not returned. Reconnect and retry.');
  const known = new Set(rows().map(row => row.dataset.stravaRoute));
  for (const row of page.querySelectorAll('[data-strava-route]')) {
   if (!known.has(row.dataset.stravaRoute)) {list.append(document.importNode(row, true)); known.add(row.dataset.stravaRoute);}
  }
  if (rows().length) {const empty = document.querySelector('[data-strava-empty]'); if (empty) empty.hidden = true;}
  updateControls();
  const next = page.querySelector('[data-strava-next]')?.getAttribute('href') || '';
  if (next && !next.startsWith('/settings/strava/routes?')) throw new Error('Invalid route-list page.');
  return next;
 }
 async function loadAll() {
  let url = '/settings/strava/routes?page=1';
  while (url && !stopped) url = await appendPage(url);
  if (!url) document.querySelector('[data-strava-next]')?.setAttribute('hidden', '');
  return available();
 }
 async function start(items, everyPage = false) {
  if (busy) return;
  busy = true; stopped = false; stop.disabled = false; stop.hidden = false; updateControls();
  progress.hidden = true;
  try {
   if (everyPage) {show('Loading all your Strava routes…'); items = await loadAll(); updateControls();}
   progress.max = items.length || 1; progress.value = 0; progress.hidden = false;
   show(`Importing 0 of ${items.length}…`);
   const results = await runImportQueue(items, importOne, (results, total) => {
    progress.value = results.length; show(`Importing ${results.length} of ${total}…`);
   }, () => stopped || controller.signal.aborted);
   const imported = results.filter(result => result.ok && !result.existing).length;
   const skipped = results.filter(result => result.ok && result.existing).length;
   const failed = results.filter(result => !result.ok).length;
   show(`${imported} imported · ${skipped} already imported · ${failed} failed · ${items.length - results.length} not started`);
  } catch (error) {show(error instanceof Error ? error.message : 'Import failed. Try again.');}
  finally {busy = false; stop.hidden = true; updateControls();}
 }
 const more = document.querySelector('[data-strava-next]');
 if (more) {
  more.textContent = 'Load more routes';
  more.addEventListener('click', async event => {
   if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
   event.preventDefault(); if (busy) return;
   busy = true; updateControls(); more.setAttribute('aria-busy', 'true'); show('Loading more routes…');
   try {
    const next = await appendPage(more.getAttribute('href'));
    if (next) more.href = next; else more.hidden = true;
    show('More routes loaded. Your selections were kept.');
   } catch (error) {show(error instanceof Error ? error.message : 'Could not load more routes.');}
   finally {busy = false; more.removeAttribute('aria-busy'); updateControls();}
  });
 }
 list.addEventListener('change', updateControls);
 list.addEventListener('submit', event => {
  const form = event.target.closest('[data-strava-import]');
  if (!form) return;
  event.preventDefault(); if (!busy) void start([form.closest('[data-strava-route]')]);
 });
 selectShown.addEventListener('change', () => {for (const row of available()) checkbox(row).checked = selectShown.checked; updateControls();});
 selected.addEventListener('click', () => void start(available().filter(row => checkbox(row).checked)));
 all.addEventListener('click', () => void start([], true));
 stop.addEventListener('click', () => {stopped = true; stop.disabled = true; show('Finishing the current request…');});
 window.addEventListener('pagehide', () => controller.abort());
 window.addEventListener('pageshow', event => {if (event.persisted) location.reload();});
 updateControls();
}
if (typeof document !== 'undefined') mountImports();

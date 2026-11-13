// Progressive enhancement: the same paginated GET search works without JavaScript.
(() => {
 const form = document.getElementById('route-library-search');
 if (!form) return;
 // Keep the last view in this tab when the builder or sidebar links to /routes.
 // Explicit query parameters, including browser-history entries, always win.
 const viewKey = 'retki:route-library-view';
 function rememberView(url) {
  try { sessionStorage.setItem(viewKey, url.pathname + url.search); } catch { /* Filters still work when storage is unavailable. */ }
 }
 const initialURL = new URL(location.href);
 if (!initialURL.search) {
  let previous;
  try { previous = sessionStorage.getItem(viewKey); } catch { /* Use the current URL. */ }
  if (previous?.startsWith(`${initialURL.pathname}?`)) {
   location.replace(new URL(previous, initialURL.origin).href);
   return;
  }
 }
 const search = form.elements.q;
 const error = document.querySelector('[data-route-update-error]');
 const initialError = document.querySelector('[data-route-initial-error]');
 const loading = document.querySelector('[data-route-loading]');
 const filters = form.querySelector('.route-library-filters');
 const upload = document.getElementById('upload-gpx');
 const minimum = form.elements.min_km;
 const maximum = form.elements.max_km;
 const minimumSlider = form.querySelector('[data-distance-min]');
 const maximumSlider = form.querySelector('[data-distance-max]');
 const clearDistance = form.querySelector('[data-distance-clear]');
 const distanceValue = input => Math.max(0, Math.min(10000, Number(input.value) || 0));
 function syncDistance(changed, preserveScale = false) {
  let low = distanceValue(minimum), high = distanceValue(maximum);
  if (high && low > high) { if (changed === maximum) low = high; else high = low; }
  minimum.value = String(low);
  maximum.value = high ? String(high) : '';
  const ceiling = preserveScale ? Number(maximumSlider.max) : Math.min(10000, Math.max(500, Math.ceil((Math.max(low, high) + 1) / 100) * 100));
  minimumSlider.max = maximumSlider.max = String(ceiling);
  minimumSlider.value = String(low);
  maximumSlider.value = String(high || ceiling);
  minimumSlider.setAttribute('aria-valuetext', `${low} kilometres`);
  maximumSlider.setAttribute('aria-valuetext', high ? `${high} kilometres` : 'No maximum');
  clearDistance.hidden = !low && !high;
 }
 syncDistance();
 minimumSlider.hidden = maximumSlider.hidden = false;
 let results = document.querySelector('[data-route-results]');
 let request, timer, composing = false;
 let renderedURL = initialError ? '' : location.href;
 if (!initialError) rememberView(initialURL);
 form.dataset.enhanced = 'true';

 function updateFilterCount() {
  const count = Number(Boolean(form.elements.activity.value)) + Number(distanceValue(minimum) > 0 || distanceValue(maximum) > 0);
  const badge = form.querySelector('[data-route-filter-count]');
  badge.textContent = String(count);
  badge.hidden = !count;
 }
 function formURL() {
  const url = new URL(location.pathname, location.origin);
  for (const [name, value] of new FormData(form)) {
   const text = String(value).trim();
   if (text && !(name === 'sort' && text === 'recent') && !(['min_km', 'max_km'].includes(name) && Number(text) === 0)) url.searchParams.set(name, text);
  }
  return url;
 }
 function cancel() {
  clearTimeout(timer);
  request?.abort();
  request = undefined;
  busy(false);
 }
 function busy(value) {
  results.setAttribute('aria-busy', String(value));
  loading.hidden = !value;
 }
 async function load(url, push = true) {
  cancel();
  error.hidden = true;
  if (url.href === renderedURL) { rememberView(url); busy(false); return; }
  const active = new AbortController();
  request = active;
  busy(true);
  let timedOut = false;
  const deadline = setTimeout(() => { timedOut = true; active.abort(); }, 10000);
  try {
   const response = await fetch(url, {signal: active.signal, credentials: 'same-origin'});
   if (active.signal.aborted) return;
   if (response.redirected && new URL(response.url).pathname === '/login') {
    location.assign(response.url);
    return;
   }
   if (!response.ok) throw new Error('Search failed');
   const document = new DOMParser().parseFromString(await response.text(), 'text/html');
   const next = document.querySelector('[data-route-results]');
   if (!next) throw new Error('Missing search results');
   if (active.signal.aborted) return;
   const scroll = window.scrollY;
   const paginationHadFocus = results.contains(window.document.activeElement);
   results.replaceWith(next);
   results = next;
   renderedURL = url.href;
   if (initialError) initialError.hidden = true;
   if (push) history.pushState(null, '', url);
   rememberView(url);
   if (paginationHadFocus) {
    const heading = results.querySelector('[data-route-count]');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
   }
   window.scrollTo({top: scroll, behavior: 'instant'});
  } catch (cause) {
   if (timedOut || !active.signal.aborted) error.hidden = false;
  } finally {
   clearTimeout(deadline);
   if (request === active) { request = undefined; busy(false); }
  }
 }
 function schedule(delay = 0) {
  cancel();
  updateFilterCount();
  timer = setTimeout(() => void load(formURL()), delay);
 }
 search.addEventListener('input', event => {
  cancel();
  if (!composing && !event.isComposing) schedule(300);
 });
 search.addEventListener('compositionstart', () => { composing = true; cancel(); });
 search.addEventListener('compositionend', () => { composing = false; schedule(300); });
 for (const [slider, field] of [[minimumSlider, minimum], [maximumSlider, maximum]]) {
  slider.addEventListener('input', () => {
   field.value = slider === maximumSlider && slider.value === slider.max ? '' : slider.value;
   syncDistance(field, true);
   schedule(300);
  });
  slider.addEventListener('change', () => schedule());
  field.addEventListener('input', cancel);
  field.addEventListener('change', () => { if (field.validity.valid) { syncDistance(field); schedule(); } });
 }
 clearDistance.addEventListener('click', () => { minimum.value = '0'; maximum.value = ''; syncDistance(); schedule(); });
 form.addEventListener('change', event => { if (event.target instanceof HTMLSelectElement) schedule(); });
 form.addEventListener('submit', event => { event.preventDefault(); if (!composing) { syncDistance(window.document.activeElement); void load(formURL()); } });
 error.querySelector('button').addEventListener('click', () => void load(formURL()));
 document.querySelector('.route-library').addEventListener('click', event => {
  const link = event.target.closest('[data-route-reset], .route-library-pagination a');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.hasAttribute('data-route-reset')) {
   rememberView(new URL(location.pathname, location.origin));
   for (const name of ['q', 'activity', 'min_km', 'max_km', 'sort']) form.elements[name].value = name === 'sort' ? 'recent' : '';
   syncDistance();
   updateFilterCount();
   filters.open = false;
  }
  void load(new URL(link.href));
 });
 window.addEventListener('popstate', () => {
  const url = new URL(location.href);
  for (const name of ['q', 'activity', 'min_km', 'max_km', 'sort']) form.elements[name].value = url.searchParams.get(name) || (name === 'sort' ? 'recent' : '');
  syncDistance();
  updateFilterCount();
  void load(url, false);
 });
 document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const disclosure of [filters, upload]) {
   if (disclosure?.open) { disclosure.open = false; disclosure.querySelector('summary').focus({preventScroll: true}); }
  }
 });
 document.addEventListener('click', event => {
  for (const disclosure of [filters, upload]) {
   if (disclosure?.open && !disclosure.contains(event.target)) disclosure.open = false;
  }
 });
 // A restored page can predate a successful builder save, including another tab.
 const stamp = () => { try { return localStorage.getItem('retki:route-library-updated'); } catch { return null; } };
 const loaded = stamp();
 window.addEventListener('pageshow', event => { if (event.persisted || stamp() !== loaded) location.reload(); });
 window.addEventListener('storage', event => { if (event.key === 'retki:route-library-updated') location.reload(); });
 window.addEventListener('pagehide', cancel);
})();

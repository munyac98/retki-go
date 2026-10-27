// Progressive enhancement: the same paginated GET search works without JavaScript.
(() => {
 const form = document.getElementById('route-library-search');
 if (!form) return;
 const search = form.elements.q;
 const error = document.querySelector('.route-library-error');
 const loading = document.querySelector('[data-route-loading]');
 const filters = form.querySelector('.route-library-filters');
 const upload = document.getElementById('upload-gpx');
 let results = document.querySelector('[data-route-results]');
 let request, timer, composing = false;
 let renderedURL = location.href;
 form.dataset.enhanced = 'true';

 function updateFilterCount() {
  const count = ['activity', 'distance'].filter(name => form.elements[name].value).length;
  const badge = form.querySelector('[data-route-filter-count]');
  badge.textContent = String(count);
  badge.hidden = !count;
 }
 function formURL() {
  const url = new URL(location.pathname, location.origin);
  for (const [name, value] of new FormData(form)) {
   const text = String(value).trim();
   if (text && !(name === 'sort' && text === 'recent')) url.searchParams.set(name, text);
  }
  return url;
 }
 function cancel() {
  clearTimeout(timer);
  request?.abort();
  request = undefined;
 }
 function busy(value) {
  results.setAttribute('aria-busy', String(value));
  loading.hidden = !value;
 }
 async function load(url, push = true) {
  cancel();
  error.hidden = true;
  if (url.href === renderedURL) { busy(false); return; }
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
   if (push) history.pushState(null, '', url);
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
 form.addEventListener('change', event => { if (event.target instanceof HTMLSelectElement) schedule(); });
 form.addEventListener('submit', event => { event.preventDefault(); if (!composing) void load(formURL()); });
 error.querySelector('button').addEventListener('click', () => void load(formURL()));
 document.querySelector('.route-library').addEventListener('click', event => {
  const link = event.target.closest('[data-route-reset], .route-library-pagination a');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.hasAttribute('data-route-reset')) {
   for (const name of ['q', 'activity', 'distance', 'sort']) form.elements[name].value = name === 'sort' ? 'recent' : '';
   updateFilterCount();
   filters.open = false;
  }
  void load(new URL(link.href));
 });
 window.addEventListener('popstate', () => {
  const url = new URL(location.href);
  for (const name of ['q', 'activity', 'distance', 'sort']) form.elements[name].value = url.searchParams.get(name) || (name === 'sort' ? 'recent' : '');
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

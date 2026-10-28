// Keep native form submission; search the whole library using small metadata pages.
(() => {
 for (const picker of document.querySelectorAll('[data-route-picker]')) {
  const select = picker.querySelector('select');
  if (!select || !picker.dataset.optionsUrl) continue;
  const required = select.required;
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.className = 'route-picker-trigger';
  trigger.setAttribute('aria-expanded', 'false');
  const panel = document.createElement('div'); panel.className = 'route-picker-panel'; panel.hidden = true;
  panel.id = `${select.id}-choices`; trigger.setAttribute('aria-controls', panel.id);
  const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Find a route…'; search.setAttribute('aria-label', 'Search routes'); search.maxLength = 100;
  const results = document.createElement('div'); results.className = 'route-picker-results'; results.id = `${select.id}-results`; search.setAttribute('aria-controls', results.id);
  const more = document.createElement('button'); more.type = 'button'; more.className = 'button--ghost'; more.textContent = 'Show more routes'; more.hidden = true;
  const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'button--ghost'; retry.textContent = 'Try again'; retry.hidden = true;
  const close = document.createElement('button'); close.type = 'button'; close.className = 'button--ghost'; close.textContent = 'Close picker';
  const status = document.createElement('p'); status.className = 'field-help'; status.setAttribute('role', 'status');
  panel.append(search, results, more, retry, close); picker.append(trigger, panel, status);
  const label = picker.querySelector('label'); trigger.id = `${select.id}-trigger`; if (label) label.htmlFor = trigger.id;
  select.hidden = true; select.required = false;
  let timer, controller, sequence = 0, currentPage = 0, hasNext = false, loading = false, failedPage = 1, listed = [];
  const noRoute = select.querySelector('option[value=""]');
  const content = (node, option) => {
   node.replaceChildren();
   if (!option) return;
   if (option.dataset.preview) { const image = document.createElement('img'); image.src = option.dataset.preview; image.alt = ''; image.loading = 'lazy'; image.width = 92; image.height = 64; node.append(image); }
   const text = document.createElement('span'); const name = document.createElement('span'); name.textContent = option.textContent; text.append(name);
   if (option.dataset.summary) { const summary = document.createElement('small'); summary.textContent = option.dataset.summary; text.append(summary); }
   node.append(text);
  };
  const update = () => { const option = select.selectedOptions[0] || noRoute; content(trigger, option); trigger.setAttribute('aria-label', `Choose route: ${option?.textContent || 'No route yet'}`); };
  const cancel = () => { clearTimeout(timer); controller?.abort(); sequence++; loading = false; };
  const hide = (focus = true) => { cancel(); status.textContent = ''; panel.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (focus) trigger.focus(); };
  const choose = option => {
   let saved = Array.from(select.options).find(item => item.value === option.value);
   if (!saved) { saved = option.cloneNode(true); select.append(saved); }
   select.value = saved.value; select.dispatchEvent(new Event('change', {bubbles: true})); status.textContent = ''; hide();
  };
  const draw = () => {
   results.replaceChildren(); results.setAttribute('aria-busy', String(loading));
   const choices = !required && !search.value.trim() && noRoute ? [noRoute, ...listed] : listed;
   for (const option of choices) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'route-picker-option'; content(button, option);
    button.disabled = loading; button.setAttribute('aria-pressed', String(option.value === select.value));
    button.addEventListener('click', () => choose(option)); results.append(button);
   }
   if (!listed.length && !loading && retry.hidden) { const empty = document.createElement('p'); empty.textContent = search.value.trim() ? 'No matching routes.' : 'No saved routes yet.'; results.append(empty); }
   more.hidden = !hasNext || loading || !retry.hidden; retry.disabled = loading;
  };
  async function load(pageNumber, focusNew = false) {
   cancel(); const version = sequence; controller = new AbortController(); loading = true; failedPage = pageNumber; retry.hidden = true; status.textContent = pageNumber > 1 ? 'Loading more routes…' : 'Finding routes…'; draw();
   try {
    const url = new URL(picker.dataset.optionsUrl, location.origin); url.search = new URLSearchParams({q: search.value.trim(), page: String(pageNumber)});
    const response = await fetch(url, {signal: controller.signal, headers: {'Accept': 'application/json'}, cache: 'no-store'});
    if (!response.ok) throw new Error('unavailable');
    const data = await response.json(); if (version !== sequence) return;
    if (!Array.isArray(data.routes) || !Number.isInteger(data.page) || data.page !== pageNumber || typeof data.hasNext !== 'boolean') throw new Error('invalid page');
    const options = data.routes.slice(0,12).map(route => {
     if (typeof route.id !== 'string' || typeof route.name !== 'string' || typeof route.summary !== 'string') throw new Error('invalid route');
     const option = new Option(route.name, route.id); option.dataset.summary = route.summary;
     option.dataset.preview = `/manage/rides/${encodeURIComponent(picker.dataset.rideId)}/routes/${encodeURIComponent(route.id)}/preview.svg`;
     return option;
    });
    const previousLength = pageNumber > 1 ? listed.length : 0;
    const seen = new Set(pageNumber > 1 ? listed.map(o => o.value) : []);
    listed = [...(pageNumber > 1 ? listed : []), ...options.filter(o => !seen.has(o.value) && seen.add(o.value))];
    currentPage = data.page; hasNext = data.hasNext; loading = false; status.textContent = `${listed.length} route${listed.length === 1 ? '' : 's'} shown${hasNext ? ' · more available' : ''}.`; draw();
    if (focusNew) results.querySelectorAll('button')[previousLength + (!required && !search.value.trim() ? 1 : 0)]?.focus({preventScroll: true});
   } catch (error) {
    if (version !== sequence || error.name === 'AbortError') return;
    loading = false; status.textContent = 'Routes could not be loaded. Your selected route is unchanged.'; retry.hidden = false; draw();
   }
  }
  trigger.addEventListener('click', () => { if (!panel.hidden) return hide(); panel.hidden = false; trigger.setAttribute('aria-expanded', 'true'); search.value = ''; listed = []; hasNext = false; void load(1); search.focus(); });
  search.addEventListener('input', () => { cancel(); listed = []; currentPage = 0; loading = true; hasNext = false; retry.hidden = true; status.textContent = 'Finding routes…'; draw(); timer = setTimeout(() => void load(1),300); });
  more.addEventListener('click', () => void load(currentPage + 1,true)); retry.addEventListener('click', () => void load(failedPage)); close.addEventListener('click', () => hide());
  picker.addEventListener('keydown', event => {
   if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); hide(); }
   if (event.key === 'Enter' && event.target === search) { event.preventDefault(); void load(1); }
   if (event.key === 'ArrowDown' && event.target === search) { event.preventDefault(); results.querySelector('button:not(:disabled)')?.focus(); }
  });
  document.addEventListener('click', event => { if (!picker.contains(event.target) && !panel.hidden) hide(false); });
  window.addEventListener('pagehide', cancel);
  select.addEventListener('change', update);
  select.form?.addEventListener('submit', event => { if (required && !select.value) { event.preventDefault(); status.textContent = 'Choose a route before saving.'; trigger.focus(); } }); update();
 }
 for (const fields of document.querySelectorAll('.terrain-fields')) {
  const boxes = [...fields.querySelectorAll('input')];
  const validate = () => boxes[0].setCustomValidity(boxes.some(box => box.checked) ? '' : 'Select at least one terrain type.');
  boxes.forEach(box => box.addEventListener('change', validate)); validate();
 }
})();

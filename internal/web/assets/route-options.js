// Enhance the native select without loading route geometry or a map SDK.
(() => {
 for (const picker of document.querySelectorAll('[data-route-picker]')) {
  const select = picker.querySelector('select');
  const options = [...select.options];
  const required = select.required;
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.className = 'route-picker-trigger';
  trigger.setAttribute('aria-expanded', 'false');
  const panel = document.createElement('div'); panel.className = 'route-picker-panel'; panel.hidden = true;
  panel.id = `${select.id}-choices`; trigger.setAttribute('aria-controls', panel.id);
  const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Find a route…'; search.setAttribute('aria-label', 'Search routes');
  const results = document.createElement('div'); results.className = 'route-picker-results';
  const more = document.createElement('button'); more.type = 'button'; more.className = 'button--ghost'; more.textContent = 'Show more routes';
  const close = document.createElement('button'); close.type = 'button'; close.className = 'button--ghost'; close.textContent = 'Close picker';
  const status = document.createElement('p'); status.className = 'field-help'; status.setAttribute('role', 'status');
  panel.append(search, results, more, close); picker.append(trigger, panel, status);
  const label = picker.querySelector('label'); label.htmlFor = `${select.id}-trigger`; trigger.id = label.htmlFor;
  select.hidden = true; select.required = false;
  let limit = 12;
  const content = (node, option) => {
   node.replaceChildren();
   if (option.dataset.preview) { const image = document.createElement('img'); image.src = option.dataset.preview; image.alt = ''; image.loading = 'lazy'; image.width = 92; image.height = 64; node.append(image); }
   const text = document.createElement('span'); const name = document.createElement('span'); name.textContent = option.textContent; text.append(name);
   if (option.dataset.summary) { const summary = document.createElement('small'); summary.textContent = option.dataset.summary; text.append(summary); }
   node.append(text);
  };
  const update = () => { content(trigger, select.selectedOptions[0]); trigger.setAttribute('aria-label', `Choose route: ${select.selectedOptions[0].textContent}`); };
  const hide = (focus = true) => { panel.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (focus) trigger.focus(); };
  const draw = () => {
   results.replaceChildren(); const query = search.value.trim().toLocaleLowerCase();
   const matches = options.filter(o => (!required || o.value) && o.textContent.toLocaleLowerCase().includes(query));
   for (const option of matches.slice(0, limit)) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'route-picker-option'; content(button, option);
    button.setAttribute('aria-pressed', String(option.value === select.value));
    button.addEventListener('click', () => { select.value = option.value; select.dispatchEvent(new Event('change', {bubbles: true})); status.textContent = ''; hide(); }); results.append(button);
   }
   if (!matches.length) { const empty = document.createElement('p'); empty.textContent = 'No matching routes.'; results.append(empty); }
   more.hidden = matches.length <= limit;
  };
  trigger.addEventListener('click', () => { if (!panel.hidden) return hide(); panel.hidden = false; trigger.setAttribute('aria-expanded', 'true'); search.value = ''; limit = 12; draw(); search.focus(); });
  search.addEventListener('input', () => { limit = 12; draw(); }); more.addEventListener('click', () => { limit += 12; draw(); }); close.addEventListener('click', () => hide());
  picker.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); hide(); } });
  document.addEventListener('click', e => { if (!picker.contains(e.target)) hide(false); });
  select.addEventListener('change', update);
  select.form?.addEventListener('submit', e => { if (required && !select.value) { e.preventDefault(); status.textContent = 'Choose a route before saving.'; trigger.focus(); } }); update();
 }
 for (const fields of document.querySelectorAll('.terrain-fields')) {
  const boxes = [...fields.querySelectorAll('input')];
  const validate = () => boxes[0].setCustomValidity(boxes.some(box => box.checked) ? '' : 'Select at least one terrain type.');
  boxes.forEach(box => box.addEventListener('change', validate)); validate();
 }
})();

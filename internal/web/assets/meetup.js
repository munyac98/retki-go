// Explicit place selection: never silently pin the first result or keep stale coordinates.
(() => {
 for (const group of document.querySelectorAll('[data-geocode]')) {
  const name = group.querySelector('[data-geocode-name]');
  const address = group.querySelector('[data-geocode-address]');
  const lat = group.querySelector('[data-geocode-lat]'); const lng = group.querySelector('[data-geocode-lng]');
  const status = group.querySelector('[data-geocode-status]'); const results = group.querySelector('[data-geocode-results]');
  if (!address || !name || !lat || !lng || !status || !results) continue;
  address.addEventListener('input', () => { lat.value = ''; lng.value = ''; status.textContent = ''; });
  if (!group.dataset.geocode) continue;
  let timer, controller, sequence = 0; const cache = new Map();
  results.id = `${address.id}-results`;
  for (const input of [name, address]) { input.setAttribute('aria-controls', results.id); input.setAttribute('aria-expanded', 'false'); input.setAttribute('autocomplete', 'off'); }
  const hide = () => { results.hidden = true; for (const input of [name, address]) input.setAttribute('aria-expanded', 'false'); };
  const cancel = () => { clearTimeout(timer); controller?.abort(); sequence++; hide(); };
  const lookup = async (input, version) => {
   const query = input.value.trim(); if (query.length < 4) return;
   controller = new AbortController(); status.textContent = 'Finding places…';
   try {
    let features = cache.get(query.toLocaleLowerCase());
    if (!features) {
     const url = new URL('https://api.mapbox.com/search/geocode/v6/forward'); url.search = new URLSearchParams({q: query, limit: '5', permanent: 'true', access_token: group.dataset.geocode});
     const response = await fetch(url, {signal: controller.signal, cache: 'no-store'});
     if (!response.ok) throw new Error('unavailable');
     features = (await response.json()).features || [];
     if (version !== sequence) return;
     cache.set(query.toLocaleLowerCase(), features); if (cache.size > 24) cache.delete(cache.keys().next().value);
    }
    if (version !== sequence || input.value.trim() !== query) return;
    results.replaceChildren();
    for (const feature of features) {
     const coords = feature.geometry?.coordinates;
     if (!Array.isArray(coords) || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1]) || Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90) continue;
     const properties = feature.properties || {}; const full = properties.full_address || [properties.name, properties.place_formatted].filter(Boolean).join(', ');
     if (!full) continue;
     const button = document.createElement('button'); button.type = 'button'; button.textContent = full;
     button.addEventListener('click', () => {
      cancel(); if (input === name || !name.value.trim()) name.value = (properties.name || full).slice(0, 150);
      address.value = full.slice(0, 300); lng.value = String(coords[0]); lat.value = String(coords[1]);
      status.textContent = `Meeting point confirmed: ${full}`; input.focus();
     }); results.append(button);
    }
    results.hidden = !results.children.length; input.setAttribute('aria-expanded', String(!results.hidden));
    status.textContent = results.hidden ? 'No matching place. Try a street address; you can also enter the details manually.' : 'Choose a place to confirm the meeting point.';
   } catch (error) { if (error.name !== 'AbortError' && version === sequence) status.textContent = 'Place search is unavailable. You can still save the address manually.'; }
  };
  for (const input of [name, address]) {
   input.addEventListener('input', () => {
    cancel();
    if (input === name && address.value.trim()) return;
    status.textContent = ''; const version = sequence; timer = setTimeout(() => lookup(input, version), 600);
   });
   input.addEventListener('keydown', e => {
    if ((e.key === 'ArrowDown' || e.key === 'Enter') && !results.hidden) { e.preventDefault(); results.querySelector('button')?.focus(); }
    if (e.key === 'Escape') { cancel(); status.textContent = ''; }
   });
  }
  results.addEventListener('keydown', e => {
   const buttons = [...results.querySelectorAll('button')]; const index = buttons.indexOf(document.activeElement);
   if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); buttons[(index + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus(); }
   if (e.key === 'Escape') { cancel(); address.focus(); }
  });
  document.addEventListener('click', e => { if (!group.contains(e.target)) cancel(); });
 }
})();

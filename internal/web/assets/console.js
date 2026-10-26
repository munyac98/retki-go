// Keep the current console tab visible when the tab strip scrolls sideways on small screens,
// and mark the strip when it overflows so its edges fade.
(() => {
	const tabs = document.querySelector(".console-tabs");
	if (!tabs) return;
	const markOverflow = () => tabs.classList.toggle("is-scrollable", tabs.scrollWidth > tabs.clientWidth + 1);
	markOverflow();
	window.addEventListener("resize", markOverflow);
	const current = tabs.querySelector('a[aria-current="page"]');
	if (current) current.scrollIntoView({ block: "nearest", inline: "center" });
})();

// Links to a collapsed section (such as "Upload GPX") open it before scrolling there.
(() => {
	const openTarget = (hash) => {
		const target = hash && document.getElementById(hash.slice(1));
		if (target instanceof HTMLDetailsElement) target.open = true;
		return target;
	};
	for (const link of document.querySelectorAll("a[data-open-disclosure]")) {
		link.addEventListener("click", () => {
			const field = openTarget(link.hash)?.querySelector("input, select");
			// Focus after the browser finishes jumping to the fragment.
			if (field) requestAnimationFrame(() => field.focus({ preventScroll: true }));
		});
	}
	openTarget(location.hash);
})();

// A restored Back/Forward page can predate a successful builder save.
(() => {
 const library = document.querySelector('.route-library');
 if (!document.querySelector('[data-route-library-page]')) return;
 const stamp = () => { try { return localStorage.getItem('retki:route-library-updated'); } catch { return null; } };
 const loaded = stamp();
 window.addEventListener('pageshow', event => { if (event.persisted || stamp() !== loaded) location.reload(); });
 window.addEventListener('storage', event => { if (event.key === 'retki:route-library-updated') location.reload(); });
 if (!library) return;
 const list = library.querySelector('.console-routes');
 const cards = [...list.querySelectorAll('[data-route-card]')];
 const search = library.querySelector('[data-route-search]');
 const activity = library.querySelector('[data-route-activity]');
 const distance = library.querySelector('[data-route-distance]');
 const sort = library.querySelector('[data-route-sort]');
 const collator = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});
 const update = () => {
  const query = search.value.trim().toLocaleLowerCase();
  let count = 0;
  cards.forEach(card => {
   const meters = Number(card.dataset.distance);
   card.hidden = !card.dataset.name.toLocaleLowerCase().includes(query)
     || (activity.value && card.dataset.activity !== activity.value)
     || (distance.value === 'short' && meters >= 30000)
     || (distance.value === 'medium' && (meters < 30000 || meters >= 75000))
     || (distance.value === 'long' && meters < 75000);
   if (!card.hidden) count++;
  });
  const sorted = [...cards].sort((a,b) => sort.value === 'name' ? collator.compare(a.dataset.name,b.dataset.name)
    : sort.value === 'original' ? cards.indexOf(a)-cards.indexOf(b)
    : Number(a.dataset[sort.value])-Number(b.dataset[sort.value]));
  list.append(...sorted);
  library.querySelector('[data-route-count]').textContent = `${count} of ${cards.length} routes`;
  library.querySelector('[data-route-no-results]').hidden = count > 0;
 };
 search.addEventListener('input', update);
 for (const select of [activity,distance,sort]) select.addEventListener('change', update);
 library.querySelector('[data-route-reset]').addEventListener('click', () => { search.value=''; activity.value=''; distance.value=''; sort.value='original'; update(); search.focus(); });
})();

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
 if (!document.querySelector('[data-route-library-page]')) return;
 const stamp = () => { try { return localStorage.getItem('retki:route-library-updated'); } catch { return null; } };
 const loaded = stamp();
 window.addEventListener('pageshow', event => { if (event.persisted || stamp() !== loaded) location.reload(); });
 window.addEventListener('storage', event => { if (event.key === 'retki:route-library-updated') location.reload(); });
})();

// The GPX import stays compact until requested; native details retains keyboard access.
(() => {
 const upload=document.getElementById('upload-gpx');
 if(!upload)return;
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&upload.open){upload.open=false;upload.querySelector('summary').focus();}});
 document.addEventListener('click',event=>{if(upload.open&&!upload.contains(event.target))upload.open=false;});
})();

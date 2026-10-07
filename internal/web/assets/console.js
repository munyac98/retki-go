// Keep the current console tab visible when the tab strip scrolls sideways on small screens.
(() => {
	const current = document.querySelector('.console-tabs a[aria-current="page"]');
	if (current) current.scrollIntoView({ block: "nearest", inline: "center" });
})();

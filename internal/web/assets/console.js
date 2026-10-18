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

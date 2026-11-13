// Share the route with the device's share sheet, or copy the link where sharing isn't available.
(() => {
	const button = document.querySelector("[data-share]");
	if (!button) return;
	button.addEventListener("click", async () => {
		const data = { title: document.title, url: location.href };
		if (navigator.share) {
			try { await navigator.share(data); } catch {}
			return;
		}
		try {
			await navigator.clipboard.writeText(location.href);
			const label = button.textContent;
			button.textContent = "Link copied";
			setTimeout(() => { button.textContent = label; }, 2000);
		} catch {}
	});
})();

// Print the course sheet; with a map, preview.js snapshots it first.
(() => {
	const button = document.querySelector("[data-print]");
	if (!button) return;
	button.addEventListener("click", () => {
		if (document.getElementById("public-route-map")) document.dispatchEvent(new Event("retki:print"));
		else window.print();
	});
})();

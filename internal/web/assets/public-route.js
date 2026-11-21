// Public route details and device sharing, with clipboard fallback.
(() => {
	const info = document.getElementById("public-route-info");
	const open = document.querySelector("[data-route-info-open]");
	if (info && open) {
		open.addEventListener("click", () => { if (!info.open) info.showModal(); });
		info.querySelector("[data-route-info-close]").addEventListener("click", () => info.close());
	}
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

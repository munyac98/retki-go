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

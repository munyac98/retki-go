(() => {
	const controls = Array.from(document.querySelectorAll("[data-ride-view]"));
	const panels = Array.from(document.querySelectorAll("[data-ride-panel]"));
	const label = document.querySelector("[data-ride-view-label]");
	if (controls.length === 0 || panels.length === 0) return;

	for (const control of controls) {
		control.addEventListener("click", () => {
			const view = control.dataset.rideView;
			for (const candidate of controls) {
				const active = candidate === control;
				candidate.classList.toggle("is-active", active);
				candidate.setAttribute("aria-pressed", String(active));
			}
			for (const panel of panels) panel.hidden = panel.dataset.ridePanel !== view;
			if (label) label.textContent = view === "calendar" ? "Upcoming rides" : "Route preview";
		});
	}
})();

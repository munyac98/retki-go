// Meeting point fields: look the address up on the map so rides get a pin. Coordinates are only saved for a confirmed match.
(() => {
	for (const group of document.querySelectorAll("[data-geocode]")) {
		const token = group.dataset.geocode;
		const address = group.querySelector("[data-geocode-address]");
		const lat = group.querySelector("[data-geocode-lat]");
		const lng = group.querySelector("[data-geocode-lng]");
		const status = group.querySelector("[data-geocode-status]");
		if (!token || !address) continue;
		let timer;
		const lookup = async () => {
			const query = address.value.trim();
			lat.value = ""; lng.value = "";
			if (query.length < 4) { status.textContent = ""; return; }
			status.textContent = "Finding this address on the map…";
			try {
				const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query)}&limit=1&access_token=${token}`);
				const feature = (await response.json()).features?.[0];
				if (!feature) { status.textContent = "We couldn't find this address on the map. Check the spelling, or try a nearby street or landmark."; return; }
				lng.value = feature.geometry.coordinates[0];
				lat.value = feature.geometry.coordinates[1];
				status.textContent = `Pinned on the map: ${feature.properties.full_address || feature.properties.name}`;
			} catch { status.textContent = "We couldn't reach the map service. The address will still be saved, but the ride won't appear on the map until it's found."; }
		};
		address.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(lookup, 600); });
	}
})();

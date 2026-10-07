// Rides page: remember the rider's area on this device only, and draw rides and places on the map.
(() => {
	const STORAGE_KEY = "retki.location";
	const form = document.getElementById("rides-search");
	const map = document.getElementById("rides-map");
	const token = map?.dataset.mapboxToken || document.querySelector("[data-mapbox-token]")?.dataset.mapboxToken;
	const params = new URLSearchParams(location.search);

	const saved = () => {
		try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
	};
	const go = (place) => {
		const next = new URLSearchParams(location.search);
		next.delete("near");
		next.set("lat", place.lat.toFixed(5));
		next.set("lng", place.lng.toFixed(5));
		next.set("place", place.label);
		location.assign("/?" + next.toString());
	};
	const remember = (place) => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(place));
		go(place);
	};
	const showError = (message) => {
		const el = document.querySelector("[data-location-error]");
		if (el) { el.textContent = message; el.hidden = false; }
	};

	// A remembered area applies automatically unless the link already chooses one.
	const stored = saved();
	if (stored && !params.has("lat") && !params.get("near")) {
		go(stored);
		return;
	}

	document.querySelector("[data-change-location]")?.addEventListener("click", () => {
		localStorage.removeItem(STORAGE_KEY);
		const next = new URLSearchParams(location.search);
		["lat", "lng", "place", "radius"].forEach((key) => next.delete(key));
		const query = next.toString();
		location.assign(query ? "/?" + query : "/");
	});

	// Typed places are geocoded in the browser so the coordinates stay on this device.
	form?.addEventListener("submit", async (event) => {
		const input = form.querySelector("[data-near-input]");
		const query = input?.value.trim();
		if (!query || !token) return;
		event.preventDefault();
		try {
			const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query)}&limit=1&types=place,locality,neighborhood,address&access_token=${token}`);
			const feature = (await response.json()).features?.[0];
			if (!feature) return showError("We couldn't find that place. Try a different city or address.");
			remember({ label: feature.properties.name, lat: feature.geometry.coordinates[1], lng: feature.geometry.coordinates[0] });
		} catch {
			showError("We couldn't find that place. Try a different city or address.");
		}
	});

	document.querySelector("[data-use-location]")?.addEventListener("click", () => {
		if (!navigator.geolocation) return showError("Your browser can't share your location. Type a city instead.");
		navigator.geolocation.getCurrentPosition(async ({ coords }) => {
			let label = "";
			if (token) {
				try {
					const response = await fetch(`https://api.mapbox.com/search/geocode/v6/reverse?longitude=${coords.longitude}&latitude=${coords.latitude}&types=place&access_token=${token}`);
					label = (await response.json()).features?.[0]?.properties?.name || "";
				} catch {}
			}
			remember({ label, lat: coords.latitude, lng: coords.longitude });
		}, () => showError("Location access was blocked. Type a city instead."));
	});

	if (!map || !window.mapboxgl) return;
	const read = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || "[]") || []; } catch { return []; } };
	const rides = read("rides-map-rides");
	const places = read("rides-map-places");
	mapboxgl.accessToken = token;
	const view = new mapboxgl.Map({ container: map, style: "mapbox://styles/mapbox/outdoors-v12", center: [-79.87, 43.25], zoom: 10 });
	view.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
	const bounds = new mapboxgl.LngLatBounds();
	const PLACE_LABELS = { cafe: "Café", bike_shop: "Bike shop", repair_station: "Repair station" };

	for (const place of places) {
		if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) continue;
		const pin = document.createElement("button");
		pin.type = "button";
		pin.className = `place-pin place-pin--${place.category}`;
		pin.setAttribute("aria-label", `${PLACE_LABELS[place.category] || "Place"}: ${place.name}`);
		const card = document.createElement("div");
		card.className = "map-popup";
		const kind = document.createElement("small");
		kind.textContent = PLACE_LABELS[place.category] || "";
		const name = document.createElement("strong");
		name.textContent = place.name;
		const address = document.createElement("span");
		address.textContent = place.address || "";
		card.append(kind, name, address);
		new mapboxgl.Marker({ element: pin }).setLngLat([place.longitude, place.latitude]).setPopup(new mapboxgl.Popup({ offset: 14 }).setDOMContent(card)).addTo(view);
		bounds.extend([place.longitude, place.latitude]);
	}
	for (const ride of rides) {
		const pin = document.createElement("a");
		pin.className = "ride-pin";
		pin.href = ride.url;
		pin.setAttribute("aria-label", `${ride.group}, ${ride.label}`);
		const tag = document.createElement("span");
		tag.className = "ride-pin__tag";
		tag.textContent = ride.label;
		pin.append(tag);
		new mapboxgl.Marker({ element: pin, anchor: "bottom" }).setLngLat([ride.lng, ride.lat]).addTo(view);
		bounds.extend([ride.lng, ride.lat]);
	}
	if (!bounds.isEmpty()) view.once("load", () => view.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 }));
})();

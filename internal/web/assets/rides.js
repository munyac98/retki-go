// Rides page: a full-screen map of rides and places with a search panel.
// The rider's area is remembered on this device only.
(() => {
	const STORAGE_KEY = "retki.location";
	const form = document.getElementById("rides-search");
	const mapElement = document.getElementById("rides-map");
	const token = mapElement?.dataset.mapboxToken;
	const params = new URLSearchParams(location.search);
	const ICONS = {
		road: '<path d="M5 17a3 3 0 1 0 0-.01M19 17a3 3 0 1 0 0-.01M5 17l4-8h6l4 8M9 9 7.5 6H6m9 3 1-3h2"/>',
		gravel: '<path d="M3 18h18M5 18l4-7 3 4 3-6 4 9"/>',
		mountain_bike: '<path d="m3 19 6-11 4 6 2-3 6 8z"/>',
		cafe: '<path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8Zm11 2h2a2 2 0 0 1 0 4h-2"/>',
		bike_shop: '<path d="M5 17a3 3 0 1 0 0-.01M19 17a3 3 0 1 0 0-.01M5 17l4-8h6l4 8"/>',
		repair_station: '<path d="M14.5 5.5a3.5 3.5 0 0 0 4.6 4.6L13 16.2a2 2 0 0 1-2.8-2.8z"/><path d="m4 20 6-6"/>',
		pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
	};
	const PLACE_LABELS = { cafe: "Café", bike_shop: "Bike shop", repair_station: "Repair station" };
	const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.road}</svg>`;
	const text = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
	const directions = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

	// Location: a remembered area applies automatically unless the link already chooses one.
	const saved = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; } };
	const go = (place) => {
		const next = new URLSearchParams(location.search);
		next.delete("near");
		next.set("lat", place.lat.toFixed(5));
		next.set("lng", place.lng.toFixed(5));
		next.set("place", place.label || "");
		location.assign("/?" + next.toString());
	};
	const remember = (place) => { localStorage.setItem(STORAGE_KEY, JSON.stringify(place)); go(place); };
	const showError = (message) => {
		const el = document.querySelector("[data-location-error]");
		if (el) { el.textContent = message; el.hidden = false; }
	};
	const stored = saved();
	if (stored && !params.has("lat") && !params.get("near")) { go(stored); return; }

	document.querySelector("[data-change-location]")?.addEventListener("click", () => {
		localStorage.removeItem(STORAGE_KEY);
		const next = new URLSearchParams(location.search);
		["lat", "lng", "place", "radius"].forEach((key) => next.delete(key));
		location.assign(next.toString() ? "/?" + next : "/");
	});
	form?.addEventListener("submit", async (event) => {
		const query = form.querySelector("[data-near-input]")?.value.trim();
		if (!query || !token) return;
		event.preventDefault();
		try {
			const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query)}&limit=1&types=place,locality,neighborhood,address&access_token=${token}`);
			const feature = (await response.json()).features?.[0];
			if (!feature) return showError("We couldn't find that place. Try a different city or address.");
			remember({ label: feature.properties.name, lat: feature.geometry.coordinates[1], lng: feature.geometry.coordinates[0] });
		} catch { showError("We couldn't find that place. Try a different city or address."); }
	});
	document.querySelector("[data-use-location]")?.addEventListener("click", () => {
		if (!navigator.geolocation) return showError("Your browser can't share your location. Type a city instead.");
		navigator.geolocation.getCurrentPosition(async ({ coords }) => {
			let label = "";
			try {
				const response = await fetch(`https://api.mapbox.com/search/geocode/v6/reverse?longitude=${coords.longitude}&latitude=${coords.latitude}&types=place&access_token=${token}`);
				label = (await response.json()).features?.[0]?.properties?.name || "";
			} catch {}
			remember({ label, lat: coords.latitude, lng: coords.longitude });
		}, () => showError("Location access was blocked. Type a city instead."));
	});

	if (!mapElement || !token || !window.mapboxgl) return;
	const read = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || "[]") || []; } catch { return []; } };
	const rides = read("rides-map-rides");
	const places = read("rides-map-places").filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
	const card = document.querySelector("[data-ride-card]");
	const narrow = () => innerWidth < 760;

	mapboxgl.accessToken = token;
	const map = new mapboxgl.Map({ container: mapElement, style: "mapbox://styles/mapbox/outdoors-v12", center: [-79.87, 43.25], zoom: 10.5 });
	map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

	// Ride pins: surface icon, day and time; the selected ride is solid and the rest dim.
	const pins = new Map();
	let selected = null;
	for (const ride of rides) {
		const el = document.createElement("button");
		el.type = "button";
		el.className = "ride-pin";
		el.setAttribute("aria-label", `${ride.group}, ${ride.label}`);
		el.innerHTML = `<span class="ride-pin__tag"><i>${icon(ride.surface)}</i>${text(ride.label)}<b class="ride-pin__more" hidden></b></span>`;
		el.addEventListener("click", (event) => { event.stopPropagation(); select(ride.id, false); });
		pins.set(ride.id, new mapboxgl.Marker({ element: el, anchor: "bottom" }).setLngLat([ride.lng, ride.lat]).addTo(map));
	}

	// Place badges with designed popups.
	const placeMarkers = places.map((place) => {
		const el = document.createElement("button");
		el.type = "button";
		el.className = `place-pin place-pin--${place.category}`;
		el.setAttribute("aria-label", `${PLACE_LABELS[place.category] || "Place"}: ${place.name}`);
		el.innerHTML = icon(place.category);
		const popup = new mapboxgl.Popup({ offset: 18, maxWidth: "18rem", className: "retki-popup" }).setHTML(`
			<div class="map-popup">
				<div class="map-popup__head"><span class="place-pin place-pin--${place.category}">${icon(place.category)}</span>
					<span><small>${text(PLACE_LABELS[place.category])}</small><strong>${text(place.name)}</strong></span></div>
				${place.address ? `<p>${text(place.address)}${place.city ? `, ${text(place.city)}` : ""}</p>` : ""}
				<a class="button button--secondary" href="${directions(place.latitude, place.longitude)}" target="_blank" rel="noopener">Directions</a>
			</div>`);
		popup.on("open", () => selected && select(null));
		return new mapboxgl.Marker({ element: el }).setLngLat([place.longitude, place.latitude]).setPopup(popup);
	});
	const toggle = document.querySelector("[data-places-toggle]");
	const showPlaces = (on) => { toggle?.setAttribute("aria-pressed", String(on)); placeMarkers.forEach((m) => on ? m.addTo(map) : m.remove()); };
	toggle?.addEventListener("click", () => showPlaces(toggle.getAttribute("aria-pressed") !== "true"));
	showPlaces(rides.length === 0);

	// Merge pins that would overlap on screen; the earliest (or selected) ride stays and shows "+N".
	const declutter = () => {
		const placed = [];
		const order = [...pins.keys()].sort((a, b) => (a === selected ? -1 : b === selected ? 1 : 0));
		for (const id of order) {
			const marker = pins.get(id), el = marker.getElement();
			const p = map.project(marker.getLngLat());
			const box = { l: p.x - 48, r: p.x + 48, t: p.y - 38, b: p.y };
			const hit = placed.find((o) => !(box.r < o.box.l || o.box.r < box.l || box.b < o.box.t || o.box.b < box.t));
			if (hit) { el.style.visibility = "hidden"; hit.count++; } else { el.style.visibility = ""; placed.push({ el, box, count: 0 }); }
		}
		for (const { el, count } of placed) {
			const more = el.querySelector(".ride-pin__more");
			more.textContent = count ? `+${count}` : "";
			more.hidden = !count;
		}
	};

	function select(id, fromList) {
		selected = id;
		const ride = rides.find((r) => r.id === id);
		for (const [key, marker] of pins) {
			marker.getElement().classList.toggle("is-active", key === id);
			marker.getElement().classList.toggle("is-dim", Boolean(id) && key !== id);
		}
		document.querySelectorAll("[data-ride-id]").forEach((row) => row.classList.toggle("is-active", row.dataset.rideId === id));
		document.body.classList.toggle("has-ride-card", Boolean(ride));
		placeMarkers.forEach((m) => m.getPopup()?.isOpen() && m.togglePopup());
		if (!ride) { card.hidden = true; declutter(); return; }
		card.hidden = false;
		card.innerHTML = `
			<button class="map-card__close" type="button" aria-label="Close" data-close>×</button>
			<p class="map-card__when">${text(ride.when)}</p>
			<h2>${text(ride.group)}</h2>
			<p class="map-card__title">${text(ride.title)}${ride.meet ? ` · from ${text(ride.meet)}` : ""}</p>
			<div class="tags">${ride.facts.map((f) => `<span class="tag">${text(f)}</span>`).join("")}<span class="tag ${text(ride.styleTag)}">${text(ride.style)}</span></div>
			<div class="map-card__actions"><a class="button" href="${text(ride.url)}">View ride</a><a class="button button--secondary" href="${directions(ride.lat, ride.lng)}" target="_blank" rel="noopener">Directions</a></div>`;
		card.querySelector("[data-close]").addEventListener("click", () => select(null));
		map.easeTo({ center: [ride.lng, ride.lat], zoom: Math.max(map.getZoom(), 12.5), padding: narrow() ? { bottom: innerHeight * 0.45 } : { left: 420, right: 380 }, duration: 500 });
		declutter();
		if (fromList) card.focus?.();
	}

	// With JavaScript, list rows select the ride on the map; the ride page is one click away in the card.
	document.querySelectorAll("[data-ride-id]").forEach((row) => {
		if (!pins.has(row.dataset.rideId)) return;
		row.addEventListener("click", (event) => { event.preventDefault(); select(row.dataset.rideId, true); });
	});
	map.on("click", () => selected && select(null));
	map.on("moveend", declutter);
	map.on("load", () => {
		const bounds = new mapboxgl.LngLatBounds();
		rides.forEach((r) => bounds.extend([r.lng, r.lat]));
		if (!rides.length) places.forEach((p) => bounds.extend([p.longitude, p.latitude]));
		if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: narrow() ? { top: 60, bottom: innerHeight * 0.5, left: 40, right: 40 } : { top: 80, bottom: 80, left: 440, right: 80 }, maxZoom: 13, duration: 0 });
		declutter();
	});
})();

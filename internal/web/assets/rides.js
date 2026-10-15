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
	let rides = read("rides-map-rides");
	let places = read("rides-map-places").filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
	let rideClusters = [];
	let placeClusters = [];
	let viewportTruncated = false;
	const card = document.querySelector("[data-ride-card]");
	const searchArea = document.querySelector("[data-search-area]");
	const narrow = () => innerWidth < 760;
	let spots, spotList, rideData, placeData;
	// Group rides into meeting spots and build the map's data; called again whenever results change.
	const rebuild = () => {

		// Rides that leave from the same spot share one marker; clicking it lists them all.
		spots = new Map();
		for (const ride of rides) {
			const key = `${ride.lat.toFixed(4)},${ride.lng.toFixed(4)}`;
			if (!spots.has(key)) spots.set(key, { key, lat: ride.lat, lng: ride.lng, meet: ride.meet, rides: [] });
			spots.get(key).rides.push(ride);
		}
		spotList = [...spots.values()];
		rideData = {
			type: "FeatureCollection",
			features: spotList.map((spot) => ({
				type: "Feature",
				geometry: { type: "Point", coordinates: [spot.lng, spot.lat] },
				properties: {
					key: spot.key, count: spot.rides.length,
					icon: spot.rides.length > 1 ? "spot-multi" : `spot-${spot.rides[0].surface || "road"}`,
					label: spot.rides.length > 1 ? `${spot.rides.length} rides` : spot.rides[0].group,
				},
			})).concat(rideClusters.map((cluster) => ({
				type: "Feature", geometry: { type: "Point", coordinates: [cluster.lng, cluster.lat] },
				properties: { key: "", count: cluster.count, serverCluster: true, label: `${cluster.count} rides`, icon: "spot-multi" },
			}))),
		};
		placeData = {
			type: "FeatureCollection",
			features: places.map((place, index) => ({ type: "Feature", geometry: { type: "Point", coordinates: [place.longitude, place.latitude] }, properties: { index, icon: `place-${place.category}`, name: place.name } }))
				.concat(placeClusters.map((cluster) => ({ type: "Feature", geometry: { type: "Point", coordinates: [cluster.longitude, cluster.latitude] }, properties: { serverCluster: true, serverCount: cluster.count } }))),
		};
	};
	rebuild();

	// Marker artwork drawn as images so the map, not the DOM, renders every point.
	const glyph = (name, color, size, ring) => new Promise((resolve) => {
		const inner = ICONS[name] ? `<g transform="translate(${size / 2 - 9} ${size / 2 - 9}) scale(0.75)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>` : "";
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1.5}" fill="${color}" stroke="#fff" stroke-width="${ring}"/>${inner}</svg>`;
		const image = new Image();
		image.onload = () => resolve(image);
		image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
	});
	const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const ink = css("--ink") || "#16181a";

	mapboxgl.accessToken = token;
	const map = new mapboxgl.Map({ container: mapElement, style: "mapbox://styles/mapbox/outdoors-v12", center: [-79.87, 43.25], zoom: 10.5 });
	map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");
	let selectedKey = null;
	let movedByUser = false;

	const directionsButton = (lat, lng) => `<a class="button button--secondary" href="${directions(lat, lng)}" target="_blank" rel="noopener">Directions</a>`;
	const rideDetail = (ride, spot) => `
		<button class="map-card__close" type="button" aria-label="Close" data-close>×</button>
		${spot && spot.rides.length > 1 ? `<button class="button--text map-card__back" type="button" data-back>← Back to all ${spot.rides.length} rides</button>` : ""}
		<p class="map-card__when">${text(ride.when)}</p>
		<h2>${text(ride.group)}</h2>
		<p class="map-card__title">${text(ride.title)}${ride.meet ? ` · from ${text(ride.meet)}` : ""}</p>
		<div class="tags">${ride.facts.map((f) => `<span class="tag">${text(f)}</span>`).join("")}<span class="tag ${text(ride.styleTag)}">${text(ride.style)}</span></div>
		<div class="map-card__actions"><a class="button" href="${text(ride.url)}">View ride</a>${directionsButton(ride.lat, ride.lng)}</div>`;
	const spotList_ = (spot) => `
		<button class="map-card__close" type="button" aria-label="Close" data-close>×</button>
		<p class="map-card__when">${text(spot.meet || "Meeting point")}</p>
		<h2>${spot.rides.length} rides leave from here</h2>
		<ul class="map-card__rides">${spot.rides.map((ride) => `<li><button type="button" data-ride="${text(ride.id)}"><strong>${text(ride.label)}</strong><span>${text(ride.group)}</span></button></li>`).join("")}</ul>
		<div class="map-card__actions">${directionsButton(spot.lat, spot.lng)}</div>`;

	let placePopup;
	function openPlace(index) {
		const place = places[index];
		if (!place) return;
		openSpot(null);
		placePopup?.remove();
		placePopup = new mapboxgl.Popup({ offset: 16, maxWidth: "18rem", className: "retki-popup" }).setLngLat([place.longitude, place.latitude]).setHTML(`
			<div class="map-popup">
				<div class="map-popup__head"><span class="place-pin place-pin--${place.category}">${icon(place.category)}</span>
					<span><small>${text(PLACE_LABELS[place.category])}</small><strong>${text(place.name)}</strong></span></div>
				${place.address ? `<p>${text(place.address)}${place.city ? `, ${text(place.city)}` : ""}</p>` : ""}
				${directionsButton(place.latitude, place.longitude)}
			</div>`).addTo(map);
		map.easeTo({ center: [place.longitude, place.latitude], zoom: Math.max(map.getZoom(), 14), padding: narrow() ? { bottom: innerHeight * 0.45 } : { left: 420 }, duration: 500 });
	}

	function openSpot(key, rideId) {
		const spot = spots.get(key);
		selectedKey = spot ? key : null;
		if (map.getLayer("spot-selected")) map.setFilter("spot-selected", ["==", ["get", "key"], selectedKey || ""]);
		document.querySelectorAll("[data-ride-id]").forEach((row) => row.classList.toggle("is-active", Boolean(spot) && spot.rides.some((r) => r.id === row.dataset.rideId) && (!rideId || row.dataset.rideId === rideId)));
		document.body.classList.toggle("has-ride-card", Boolean(spot));
		if (!spot) { card.hidden = true; return; }
		const ride = rideId ? spot.rides.find((r) => r.id === rideId) : spot.rides.length === 1 ? spot.rides[0] : null;
		card.innerHTML = ride ? rideDetail(ride, spot) : spotList_(spot);
		card.hidden = false;
		card.querySelector("[data-close]").addEventListener("click", () => openSpot(null));
		card.querySelector("[data-back]")?.addEventListener("click", () => openSpot(key));
		card.querySelectorAll("[data-ride]").forEach((button) => button.addEventListener("click", () => openSpot(key, button.dataset.ride)));
		movedByUser = false;
		map.easeTo({ center: [spot.lng, spot.lat], zoom: Math.max(map.getZoom(), 13), padding: narrow() ? { bottom: innerHeight * 0.45 } : { left: 420, right: 380 }, duration: 500 });
	}

	map.on("load", async () => {
		const images = [
			["spot-road", "road", ink, 34, 2.5], ["spot-gravel", "gravel", ink, 34, 2.5], ["spot-mountain_bike", "mountain_bike", ink, 34, 2.5], ["spot-multi", "", ink, 34, 2.5],
			["place-cafe", "cafe", css("--cafe"), 26, 2], ["place-bike_shop", "bike_shop", css("--bike-shop"), 26, 2], ["place-repair_station", "repair_station", css("--repair"), 26, 2],
		];
		for (const [name, icon_, color, size, ring] of images) map.addImage(name, await glyph(icon_, color, size, ring), { pixelRatio: 2 });
		const font = ["DIN Pro Bold", "Arial Unicode MS Bold"];

		map.addSource("places", { type: "geojson", data: placeData, cluster: true, clusterRadius: 40, clusterMaxZoom: 14, clusterProperties: { places: ["+", ["case", ["has", "serverCount"], ["get", "serverCount"], 1]] } });
		map.addLayer({ id: "place-clusters", type: "circle", source: "places", filter: ["has", "point_count"], layout: { visibility: "none" }, paint: { "circle-color": "#ffffff", "circle-stroke-color": css("--border-strong"), "circle-stroke-width": 1.5, "circle-radius": ["step", ["get", "point_count"], 13, 10, 17, 50, 22] } });
		map.addLayer({ id: "place-cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"], layout: { visibility: "none", "text-field": ["to-string", ["get", "places"]], "text-font": font, "text-size": 12 }, paint: { "text-color": ink } });
		map.addLayer({ id: "place-points", type: "symbol", source: "places", filter: ["!", ["has", "point_count"]], layout: { visibility: "none", "icon-image": ["get", "icon"], "icon-allow-overlap": true, "text-field": ["step", ["zoom"], "", 14, ["get", "name"]], "text-font": font, "text-size": 11, "text-offset": [0, 1.3], "text-anchor": "top", "text-optional": true }, paint: { "text-color": css("--faint"), "text-halo-color": "#ffffff", "text-halo-width": 1.5 } });
		map.setFilter("place-points", ["all", ["!", ["has", "point_count"]], ["!=", ["get", "serverCluster"], true]]);
		map.addLayer({ id: "place-server-clusters", type: "circle", source: "places", filter: ["==", ["get", "serverCluster"], true], layout: { visibility: "none" }, paint: { "circle-color": "#ffffff", "circle-stroke-color": ink, "circle-stroke-width": 2, "circle-radius": 20 } });
		map.addLayer({ id: "place-server-cluster-count", type: "symbol", source: "places", filter: ["==", ["get", "serverCluster"], true], layout: { visibility: "none", "text-field": ["to-string", ["get", "serverCount"]], "text-font": font, "text-size": 12 }, paint: { "text-color": ink } });

		map.addSource("rides", { type: "geojson", data: rideData, cluster: true, clusterRadius: 50, clusterMaxZoom: 13, clusterProperties: { rides: ["+", ["get", "count"]] } });
		map.addLayer({ id: "ride-clusters", type: "circle", source: "rides", filter: ["has", "point_count"], paint: { "circle-color": ink, "circle-opacity": 0.92, "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5, "circle-radius": ["step", ["get", "rides"], 17, 10, 21, 50, 27, 200, 33] } });
		map.addLayer({ id: "ride-cluster-count", type: "symbol", source: "rides", filter: ["has", "point_count"], layout: { "text-field": ["to-string", ["get", "rides"]], "text-font": font, "text-size": 13 }, paint: { "text-color": "#ffffff" } });
		map.addLayer({ id: "spot-selected", type: "circle", source: "rides", filter: ["==", ["get", "key"], ""], paint: { "circle-radius": 24, "circle-color": css("--highlight"), "circle-opacity": 0.9 } });
		map.addLayer({ id: "ride-server-clusters", type: "circle", source: "rides", filter: ["==", ["get", "serverCluster"], true], paint: { "circle-color": ink, "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5, "circle-radius": ["step", ["get", "count"], 17, 10, 21, 50, 27, 200, 33] } });
		map.addLayer({ id: "ride-server-cluster-count", type: "symbol", source: "rides", filter: ["==", ["get", "serverCluster"], true], layout: { "text-field": ["to-string", ["get", "count"]], "text-font": font, "text-size": 13 }, paint: { "text-color": "#ffffff" } });
		map.addLayer({ id: "spots", type: "symbol", source: "rides", filter: ["all", ["!", ["has", "point_count"]], ["!=", ["get", "serverCluster"], true]], layout: {
			"icon-image": ["get", "icon"], "icon-allow-overlap": true,
			"text-field": ["step", ["zoom"], "", 12, ["get", "label"]], "text-font": font, "text-size": 12, "text-offset": [0, 1.45], "text-anchor": "top", "text-optional": true, "text-max-width": 10,
		}, paint: { "text-color": ink, "text-halo-color": "#ffffff", "text-halo-width": 1.6 } });
		map.addLayer({ id: "spot-count", type: "symbol", source: "rides", filter: [">", ["get", "count"], 1], layout: { "text-field": ["to-string", ["get", "count"]], "text-font": font, "text-size": 12, "text-allow-overlap": true }, paint: { "text-color": "#ffffff" } });

		const zoomInto = (source, layer) => map.on("click", layer, (event) => {
			const feature = event.features[0];
			map.getSource(source).getClusterExpansionZoom(feature.properties.cluster_id, (error, zoom) => {
				if (!error) map.easeTo({ center: feature.geometry.coordinates, zoom: zoom + 0.5 });
			});
		});
		zoomInto("rides", "ride-clusters");
		zoomInto("places", "place-clusters");
		for (const layer of ["ride-server-clusters", "place-server-clusters"]) map.on("click", layer, (event) => {
			map.once("moveend", loadViewport);
			map.easeTo({ center: event.features[0].geometry.coordinates, zoom: Math.min(15, map.getZoom() + 3) });
		});
		map.on("click", "spots", (event) => { event.originalEvent.handled = true; openSpot(event.features[0].properties.key); });
		map.on("click", "place-points", (event) => openPlace(event.features[0].properties.index));
		for (const layer of ["ride-clusters", "ride-server-clusters", "spots", "place-clusters", "place-server-clusters", "place-points"]) {
			map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
			map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
		}
		map.on("click", (event) => { if (!event.originalEvent.handled && !map.queryRenderedFeatures(event.point, { layers: ["spots", "ride-clusters", "place-points", "place-clusters"] }).length) openSpot(null); });

		const toggle = document.querySelector("[data-places-toggle]");
		const showPlaces = (on) => {
			toggle?.setAttribute("aria-pressed", String(on));
			for (const layer of ["place-clusters", "place-cluster-count", "place-points", "place-server-clusters", "place-server-cluster-count"]) map.setLayoutProperty(layer, "visibility", on ? "visible" : "none");
		};
		toggle?.addEventListener("click", () => showPlaces(toggle.getAttribute("aria-pressed") !== "true"));
		showPlaces(rides.length === 0);

		fitResults(0);
	});

	const fitResults = (duration) => {
		const bounds = new mapboxgl.LngLatBounds();
		spotList.forEach((spot) => bounds.extend([spot.lng, spot.lat]));
		if (!spotList.length) places.forEach((p) => bounds.extend([p.longitude, p.latitude]));
		if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: narrow() ? { top: 60, bottom: innerHeight * 0.5, left: 40, right: 40 } : { top: 80, bottom: 80, left: 440, right: 80 }, maxZoom: 13, duration });
	};

	// Say so when listed rides can't be shown on the map, instead of leaving the map unchanged.
	const updateNotice = () => {
		const listed = document.querySelectorAll("[data-ride-id]").length;
		const notice = document.querySelector("[data-map-notice]");
		if (!notice) return;
		if (rideClusters.length || viewportTruncated) {
			notice.hidden = false;
			notice.textContent = "Zoom in to see every result in this area.";
			return;
		}
		notice.hidden = listed <= rides.length;
		notice.textContent = rides.length === 0 ? "These rides don't have a map location yet." : "Some rides in the list don't have a map location yet.";
	};

	// List rows open their ride on the map; without JavaScript they link to the ride page.
	const bindRows = () => {
		document.querySelectorAll("[data-place-index]").forEach((row) => row.addEventListener("click", () => openPlace(Number(row.dataset.placeIndex))));
		bindRideRows();
	};
	const bindRideRows = () => document.querySelectorAll("[data-ride-id]").forEach((row) => {
		const spot = spotList.find((s) => s.rides.some((r) => r.id === row.dataset.rideId));
		if (!spot) return;
		row.addEventListener("click", (event) => { event.preventDefault(); openSpot(spot.key, row.dataset.rideId); });
	});
	updateNotice();
	bindRows();

	const dropLabel = (value) => ({ no_drop: "No drop", regroup: "Regroup", drop: "Drop" })[value] || "Regroup";
	const dropClass = (value) => value === "no_drop" ? "tag--good" : value === "drop" ? "tag--warn" : "";
	const dateParts = (value) => {
		const date = new Date(value);
		return {
			key: date.toISOString().slice(0, 10),
			short: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date),
			long: new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(date),
		};
	};
	const browserRide = (point) => {
		const date = dateParts(point.date);
		const facts = [];
		if (point.distanceKm != null) facts.push(`${Math.round(point.distanceKm)} km`);
		if (point.elevationM != null) facts.push(`${point.elevationM} m up`);
		if (point.paceKmh != null) facts.push(`${Math.round(point.paceKmh)} km/h`);
		(point.rideTypes || []).forEach((type) => facts.push(type === "mountain_bike" ? "Mountain bike" : type.charAt(0).toUpperCase() + type.slice(1)));
		return { ...point, facts, surface: point.rideTypes?.[0] || "road", style: dropLabel(point.dropPolicy), styleTag: dropClass(point.dropPolicy),
			label: `${date.short} ${point.startTime}`, when: `${date.long} · ${point.startTime}`, dateKey: date.key,
			url: `/group-rides/${encodeURIComponent(point.rideSlug)}?date=${date.key}` };
	};
	const renderViewportList = () => {
		const list = document.querySelector(".map-panel__list");
		if (!list) return;
		if (location.pathname === "/places") {
			list.innerHTML = places.length ? places.map((place, index) => `<button class="place-row" type="button" data-place-index="${index}"><span class="place-pin place-pin--${text(place.category)}">${icon(place.category)}</span><span><strong>${text(place.name)}</strong><span>${text(place.address)}</span></span></button>`).join("") : `<div class="map-panel__empty"><p>${placeClusters.length ? "Zoom in to see individual places." : "No places in this map area."}</p></div>`;
			return;
		}
		if (!rides.length) {
			list.innerHTML = `<div class="map-panel__empty"><p>${rideClusters.length ? "Zoom in to see individual rides." : "No rides in this map area."}</p></div>`;
			return;
		}
		const days = new Map();
		for (const ride of rides) {
			if (!days.has(ride.dateKey)) days.set(ride.dateKey, []);
			days.get(ride.dateKey).push(ride);
		}
		list.innerHTML = [...days.entries()].map(([key, dayRides]) => `<section class="ride-day"><h2 class="ride-day__head"><strong>${text(dayRides[0].when.split(" · ")[0])}</strong> <span>${text(new Intl.DateTimeFormat("en", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`)))}</span></h2>${dayRides.map((ride) => `<a class="ride-row" href="${text(ride.url)}" data-ride-id="${text(ride.id)}"><span class="ride-row__time">${text(ride.startTime)}</span><span class="ride-row__body"><strong>${text(ride.group)}</strong><span>${text(ride.facts.join(" · "))}</span></span>${ride.distanceKm == null ? "" : `<span class="ride-row__km">${Math.round(ride.distanceKm)} km</span>`}</a>`).join("")}</section>`).join("");
	};
	let viewportRequest;
	const loadViewport = async () => {
		const bounds = map.getBounds();
		const query = new URLSearchParams();
		for (const [key, value] of new FormData(form)) if (String(value).trim() !== "" && !["near", "lat", "lng", "radius", "place"].includes(key)) query.append(key, value);
		query.set("west", bounds.getWest().toFixed(6)); query.set("south", bounds.getSouth().toFixed(6));
		query.set("east", bounds.getEast().toFixed(6)); query.set("north", bounds.getNorth().toFixed(6)); query.set("zoom", map.getZoom().toFixed(2));
		viewportRequest?.abort();
		viewportRequest = new AbortController();
		try {
			const endpoints = location.pathname === "/places" ? ["/api/public/places/map"] : ["/api/public/rides/map", "/api/public/places/map"];
			const payloads = await Promise.all(endpoints.map(async (endpoint) => {
				const response = await fetch(`${endpoint}?${query}`, { signal: viewportRequest.signal, headers: { Accept: "application/json" } });
				if (!response.ok) throw new Error();
				return response.json();
			}));
			const ridePayload = location.pathname === "/places" ? null : payloads[0];
			const placePayload = payloads[payloads.length - 1];
			if (ridePayload) { rides = ridePayload.items.map(browserRide); rideClusters = ridePayload.clusters || []; }
			places = placePayload.items || []; placeClusters = placePayload.clusters || [];
			viewportTruncated = Boolean(ridePayload?.truncated || placePayload.truncated);
			rebuild(); map.getSource("rides")?.setData(rideData); map.getSource("places")?.setData(placeData);
			openSpot(null); renderViewportList(); bindRows(); updateNotice();
			if (searchArea) searchArea.hidden = true;
		} catch (error) {
			if (error.name !== "AbortError" && searchArea) searchArea.hidden = false;
		}
	};

	// Live search: typing or changing a filter updates the list and map in place after a short pause.
	// The server renders the results, so they match a normal search exactly, and the address bar stays shareable.
	let pending;
	let typingTimer;
	const liveSearch = async () => {
		const query = new URLSearchParams();
		for (const [key, value] of new FormData(form)) if (String(value).trim() !== "") query.append(key, value);
		const path = new URL(form.action, location.href).pathname;
		const url = query.toString() ? `${path}?${query}` : path;
		pending?.abort();
		pending = new AbortController();
		try {
			const response = await fetch(url, { signal: pending.signal, headers: { Accept: "text/html" } });
			if (!response.ok) return;
			const next = new DOMParser().parseFromString(await response.text(), "text/html");
			const list = next.querySelector(".map-panel__list");
			if (list) document.querySelector(".map-panel__list").innerHTML = list.innerHTML;
			const parse = (id) => { try { return JSON.parse(next.getElementById(id)?.textContent || "[]") || []; } catch { return []; } };
			rides = parse("rides-map-rides");
			places = parse("rides-map-places").filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
			rideClusters = []; placeClusters = []; viewportTruncated = false;
			rebuild();
			map.getSource("rides")?.setData(rideData);
			map.getSource("places")?.setData(placeData);
			openSpot(null);
			bindRows();
			updateNotice();
			const summary = next.querySelector(".ride-filters > summary");
			if (summary) form.querySelector(".ride-filters > summary").textContent = summary.textContent;
			history.replaceState(null, "", url);
			movedByUser = false;
			if (searchArea) searchArea.hidden = true;
			fitResults(400);
		} catch (error) {
			if (error.name !== "AbortError") form.submit();
		}
	};
	form?.querySelector("#q")?.addEventListener("input", () => { clearTimeout(typingTimer); typingTimer = setTimeout(liveSearch, 100); });
	form?.querySelectorAll(".filter-chip input").forEach((chip) => chip.addEventListener("change", liveSearch));
	form?.querySelector("#radius")?.addEventListener("change", liveSearch);

	// After the rider pans or zooms, offer to search the area they're looking at.
	map.on("dragstart", () => { movedByUser = true; });
	map.on("zoomstart", (event) => { if (event.originalEvent) movedByUser = true; });
	map.on("moveend", () => { if (movedByUser && searchArea) searchArea.hidden = false; });
	searchArea?.addEventListener("click", loadViewport);
})();

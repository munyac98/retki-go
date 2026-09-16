(() => {
	const container = document.querySelector("#discovery-map");
	const payload = document.querySelector("#discovery-places");
	if (!container || !payload || !window.mapboxgl) return;

	let places;
	try {
		places = JSON.parse(payload.textContent);
	} catch {
		container.textContent = "The map could not be loaded.";
		return;
	}
	if (!Array.isArray(places) || places.length === 0) return;

	mapboxgl.accessToken = container.dataset.mapboxToken;
	const map = new mapboxgl.Map({
		container,
		style: "mapbox://styles/mapbox/streets-v12",
		center: [places[0].longitude, places[0].latitude],
		zoom: 11,
	});
	map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

	const bounds = new mapboxgl.LngLatBounds();
	for (const place of places) {
		if (!Number.isFinite(place.longitude) || !Number.isFinite(place.latitude)) continue;
		const marker = document.createElement("button");
		marker.type = "button";
		marker.className = `place-marker place-marker--${place.category}`;
		marker.setAttribute("aria-label", place.name);

		const popupContent = document.createElement("div");
		const title = document.createElement("strong");
		title.textContent = place.name;
		popupContent.append(title);
		if (place.address) {
			const address = document.createElement("p");
			address.textContent = place.address;
			popupContent.append(address);
		}
		const popup = new mapboxgl.Popup({ offset: 16 }).setDOMContent(popupContent);
		new mapboxgl.Marker({ element: marker, anchor: "bottom" })
			.setLngLat([place.longitude, place.latitude])
			.setPopup(popup)
			.addTo(map);
		bounds.extend([place.longitude, place.latitude]);
	}

	map.once("load", () => {
		if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
	});
})();

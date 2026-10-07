(() => {
	const root = document.getElementById("route-builder");
	if (!root || typeof mapboxgl === "undefined") return;

	mapboxgl.accessToken = root.dataset.mapboxToken;
	const map = new mapboxgl.Map({
		container: "route-map",
		style: "mapbox://styles/mapbox/outdoors-v12",
		center: [-79.8711, 43.2557],
		zoom: 11,
	});
	map.addControl(new mapboxgl.NavigationControl(), "top-right");

	const status = document.getElementById("route-status");
	const distance = document.getElementById("route-distance");
	const elevation = document.getElementById("route-elevation");
	const pointsInput = document.getElementById("route-points");
	const rideType = document.getElementById("drawn-route-type");
	const undo = document.getElementById("route-undo");
	const clear = document.getElementById("route-clear");
	const save = document.getElementById("route-save");
	const waypoints = [];
	let routePoints = [];
	let markers = [];
	let requestNumber = 0;
	let activeRequest = null;

	const routeFeature = {
		type: "Feature",
		properties: {},
		geometry: { type: "LineString", coordinates: [] },
	};

	map.on("load", () => {
		map.addSource("route", { type: "geojson", data: routeFeature });
		map.addLayer({
			id: "route",
			type: "line",
			source: "route",
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": "#285b4d", "line-width": 5, "line-opacity": 0.95 },
		});
	});

	function renderMarkers() {
		markers.forEach((marker) => marker.remove());
		markers = waypoints.map((point, index) => {
			const element = document.createElement("button");
			element.type = "button";
			element.className = "route-waypoint";
			element.textContent = index === 0 ? "S" : String(index + 1);
			element.title = index === 0 ? "Start" : `Stop ${index + 1}`;
			return new mapboxgl.Marker({ element, draggable: true })
				.setLngLat([point.lng, point.lat])
				.on("dragend", (event) => {
					const next = event.target.getLngLat();
					waypoints[index] = { lat: next.lat, lng: next.lng };
					snap();
				})
				.addTo(map);
		});
	}

	function updateControls() {
		undo.disabled = waypoints.length === 0;
		clear.disabled = waypoints.length === 0;
		save.disabled = routePoints.length < 2;
	}

	function setRoute(points) {
		routePoints = points;
		routeFeature.geometry.coordinates = points.map((point) => [point.lng, point.lat]);
		const source = map.getSource("route");
		if (source) source.setData(routeFeature);
		pointsInput.value = JSON.stringify(points);
		updateControls();
	}

	async function snap() {
		if (activeRequest) activeRequest.abort();
		activeRequest = null;
		renderMarkers();
		if (waypoints.length < 2) {
			setRoute([]);
			status.textContent = "Add another point to create the route.";
			return;
		}
		const currentRequest = ++requestNumber;
		const controller = new AbortController();
		activeRequest = controller;
		status.textContent = "Finding a rideable path…";
		save.disabled = true;
		try {
			const response = await fetch(root.dataset.snapUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ points: waypoints, rideType: rideType.value }),
				signal: controller.signal,
			});
			const result = await response.json();
			if (currentRequest !== requestNumber) return;
			if (!response.ok) throw new Error(result.error || "The route could not be generated.");
			setRoute(result.points);
			distance.textContent = `${(result.distanceMeters / 1000).toFixed(1)} km`;
			elevation.textContent = result.elevationAvailable ? `${result.elevationGainMeters} m` : "—";
			status.textContent = "Route ready. Add another stop or save it.";
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
			if (currentRequest !== requestNumber) return;
			setRoute([]);
			status.textContent = error instanceof Error ? error.message : "The route could not be generated.";
		} finally {
			if (activeRequest === controller) activeRequest = null;
		}
	}

	map.on("click", (event) => {
		if (waypoints.length >= 50) {
			status.textContent = "A route can have up to fifty stops.";
			return;
		}
		waypoints.push({ lat: event.lngLat.lat, lng: event.lngLat.lng });
		snap();
	});

	rideType.addEventListener("change", snap);
	undo.addEventListener("click", () => {
		waypoints.pop();
		snap();
	});
	clear.addEventListener("click", () => {
		if (activeRequest) activeRequest.abort();
		activeRequest = null;
		waypoints.splice(0);
		requestNumber++;
		setRoute([]);
		renderMarkers();
		distance.textContent = "—";
		elevation.textContent = "—";
		status.textContent = "Click the map to place your start.";
	});
	updateControls();
})();

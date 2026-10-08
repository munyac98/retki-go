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
	const elevationProfile = document.getElementById("route-elevation-profile");
	const pointsInput = document.getElementById("route-points");
	const rideType = document.getElementById("drawn-route-type");
	const undo = document.getElementById("route-undo");
	const reverse = document.getElementById("route-reverse");
	const closeLoop = document.getElementById("route-loop");
	const clear = document.getElementById("route-clear");
	const save = document.getElementById("route-save");
	const waypoints = [];
	let routePoints = [];
	let markers = [];
	let requestNumber = 0;
	let activeRequest = null;
	let routedWaypointCount = 0;
	let routedRideType = "";
	let routeDistanceMeters = 0;
	let routeElevationGainMeters = 0;
	let routeElevationAvailable = false;

	const routeFeature = {
		type: "Feature",
		properties: {},
		geometry: { type: "LineString", coordinates: [] },
	};

	map.on("load", () => {
		map.addSource("route", { type: "geojson", data: routeFeature });
		window.RetkiRouteVisuals.addDirectionalRouteLayers(map, "route", "route");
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
		reverse.disabled = waypoints.length < 2;
		closeLoop.disabled = waypoints.length < 2 || waypoints.length >= 50;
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

	function setMetrics(distanceMeters, elevationGainMeters, elevationAvailable) {
		routeDistanceMeters = distanceMeters;
		routeElevationGainMeters = elevationGainMeters;
		routeElevationAvailable = elevationAvailable;
		distance.textContent = `${(distanceMeters / 1000).toFixed(1)} km`;
		elevation.textContent = elevationAvailable ? `${elevationGainMeters} m` : "—";
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, routePoints, elevationAvailable);
	}

	function resetRoute() {
		routedWaypointCount = 0;
		routedRideType = "";
		routeDistanceMeters = 0;
		routeElevationGainMeters = 0;
		routeElevationAvailable = false;
		setRoute([]);
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, [], false);
	}

	async function snap(preferIncremental = false) {
		const incremental = preferIncremental &&
			activeRequest === null &&
			routedWaypointCount === waypoints.length - 1 &&
			routedRideType === rideType.value &&
			routePoints.length >= 2;
		if (activeRequest) activeRequest.abort();
		activeRequest = null;
		renderMarkers();
		if (waypoints.length < 2) {
			resetRoute();
			distance.textContent = "—";
			elevation.textContent = "—";
			status.textContent = "Add another stop to create the route.";
			return;
		}
		const requestedPoints = incremental ? waypoints.slice(-2) : waypoints.slice();
		const currentRequest = ++requestNumber;
		const controller = new AbortController();
		activeRequest = controller;
		status.textContent = "Calculating route…";
		save.disabled = true;
		try {
			const response = await fetch(root.dataset.snapUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ points: requestedPoints, rideType: rideType.value }),
				signal: controller.signal,
			});
			let result;
			if ((response.headers.get("Content-Type") || "").includes("application/json")) {
				try {
					result = await response.json();
				} catch {
					throw new Error("The route could not be generated.");
				}
			}
			if (currentRequest !== requestNumber) return;
			if (!response.ok) throw new Error(result?.error || "The route could not be generated.");
			if (!result || !Array.isArray(result.points)) throw new Error("The route could not be generated.");
			if (incremental) {
				const firstNewPoint = result.points[0];
				const lastExistingPoint = routePoints[routePoints.length - 1];
				const duplicatesEndpoint = firstNewPoint && lastExistingPoint &&
					Math.abs(firstNewPoint.lat - lastExistingPoint.lat) < 0.000001 &&
					Math.abs(firstNewPoint.lng - lastExistingPoint.lng) < 0.000001;
				setRoute(routePoints.concat(duplicatesEndpoint ? result.points.slice(1) : result.points));
				setMetrics(
					routeDistanceMeters + result.distanceMeters,
					routeElevationGainMeters + result.elevationGainMeters,
					routeElevationAvailable && result.elevationAvailable,
				);
			} else {
				setRoute(result.points);
				setMetrics(result.distanceMeters, result.elevationGainMeters, result.elevationAvailable);
			}
			routedWaypointCount = waypoints.length;
			routedRideType = rideType.value;
			status.textContent = "Route ready. Add another stop or save it.";
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
			if (currentRequest !== requestNumber) return;
			resetRoute();
			distance.textContent = "—";
			elevation.textContent = "—";
			status.textContent = error instanceof Error ? error.message : "The route could not be generated.";
		} finally {
			if (activeRequest === controller) activeRequest = null;
		}
	}

	map.on("click", (event) => {
		if (waypoints.length >= 50) {
			status.textContent = "A route can have up to 50 stops.";
			return;
		}
		waypoints.push({ lat: event.lngLat.lat, lng: event.lngLat.lng });
		snap(true);
	});

	rideType.addEventListener("change", snap);
	undo.addEventListener("click", () => {
		waypoints.pop();
		snap();
	});
	reverse.addEventListener("click", () => {
		waypoints.reverse();
		snap();
	});
	closeLoop.addEventListener("click", () => {
		const first = waypoints[0];
		const last = waypoints[waypoints.length - 1];
		if (!first || !last) return;
		if (Math.abs(first.lat - last.lat) < 0.000001 && Math.abs(first.lng - last.lng) < 0.000001) {
			status.textContent = "This route already finishes at its start.";
			return;
		}
		waypoints.push({ ...first });
		snap(true);
	});
	clear.addEventListener("click", () => {
		if (activeRequest) activeRequest.abort();
		activeRequest = null;
		waypoints.splice(0);
		requestNumber++;
		resetRoute();
		renderMarkers();
		distance.textContent = "—";
		elevation.textContent = "—";
		status.textContent = "Click the map to set a start point.";
	});
	updateControls();
})();

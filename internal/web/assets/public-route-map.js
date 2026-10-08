(() => {
	const container = document.querySelector("#public-route-map");
	const payload = document.querySelector("#public-route");
	if (!container || !payload || !window.mapboxgl) return;

	let route;
	try {
		route = JSON.parse(payload.textContent);
	} catch {
		container.textContent = "The route map could not be loaded.";
		return;
	}
	if (!Array.isArray(route.Geometry) || route.Geometry.length < 2) return;
	const elevationProfile = document.querySelector("#public-route-elevation-profile");
	let elevationMarker = null;
	function focusElevationPoint(point) {
		if (!point) {
			elevationMarker?.remove();
			elevationMarker = null;
			return;
		}
		if (!elevationMarker) {
			const element = document.createElement("span");
			element.className = "route-profile-marker";
			elevationMarker = new mapboxgl.Marker({ element }).addTo(map);
		}
		elevationMarker.setLngLat([point.lng, point.lat]);
	}

	mapboxgl.accessToken = container.dataset.mapboxToken;
	const map = new mapboxgl.Map({
		container,
		style: "mapbox://styles/mapbox/outdoors-v12",
		center: route.Geometry[0],
		zoom: 11,
	});
	map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
	map.on("load", () => {
		map.addSource("ride-route", {
			type: "geojson",
			data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route.Geometry } },
		});
		window.RetkiRouteVisuals.addDirectionalRouteLayers(map, "ride-route", "ride-route");
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, route.Geometry, true, focusElevationPoint);
		const start = route.Geometry[0];
		const finish = route.Geometry[route.Geometry.length - 1];
		const sameEndpoint = Math.abs(start[0] - finish[0]) < 0.00001 && Math.abs(start[1] - finish[1]) < 0.00001;
		const endpoints = sameEndpoint
			? [{ coordinate: start, label: "S/F", title: "Start and finish" }]
			: [{ coordinate: start, label: "S", title: "Start" }, { coordinate: finish, label: "F", title: "Finish" }];
		for (const endpoint of endpoints) {
			const element = document.createElement("span");
			element.className = "route-endpoint";
			element.textContent = endpoint.label;
			element.title = endpoint.title;
			new mapboxgl.Marker({ element }).setLngLat(endpoint.coordinate).addTo(map);
		}
		const bounds = route.Geometry.reduce(
			(current, coordinate) => current.extend(coordinate),
			new mapboxgl.LngLatBounds(route.Geometry[0], route.Geometry[0]),
		);
		map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
	});
})();

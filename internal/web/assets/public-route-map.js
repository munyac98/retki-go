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
	if (route.Variants?.mapperDocument) return;
	if (!Array.isArray(route.Geometry) || route.Geometry.length < 2) return;
	const elevationProfile = document.querySelector("#public-route-elevation-profile");
	const routeGuideElement = document.querySelector("#public-route-guide");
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
			elevationMarker = new mapboxgl.Marker({ element })
				.setLngLat([point.lng, point.lat])
				.addTo(map);
			return;
		}
		elevationMarker.setLngLat([point.lng, point.lat]);
	}

	mapboxgl.accessToken = container.dataset.mapboxToken;
	const map = new mapboxgl.Map({
		container,
		style: "mapbox://styles/mapbox/outdoors-v12",
		center: route.Geometry[0],
		zoom: 11,
		cooperativeGestures: true,
	});
	map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
	map.on("load", () => {
		map.addSource("ride-route", {
			type: "geojson",
			lineMetrics: true,
			data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route.Geometry } },
		});
		const normalizedAnnotations = window.RetkiRouteVisuals.normalizeAnnotations(route.Annotations);
		window.RetkiRouteVisuals.addDirectionalRouteLayers(map, "ride-route", "ride-route", normalizedAnnotations.appearance);
		const annotations = window.RetkiRouteVisuals.addRouteAnnotations(map, route.Geometry, normalizedAnnotations, "ride-route");
		if (normalizedAnnotations.surface) window.RetkiRouteVisuals.renderRouteSurfaces(map, normalizedAnnotations, "ride-route", document.getElementById("public-route-surface-summary"));
		if (map.getLayer("ride-route-direction")) map.moveLayer("ride-route-direction");
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, route.Geometry, window.RetkiRouteVisuals.hasElevation(route.Geometry), focusElevationPoint);
		const usedGuideIDs = [...new Set(annotations.sections.map((section) => section.guideId))];
		if (routeGuideElement && (usedGuideIDs.length > 0 || annotations.markers.length > 0)) {
			const title = document.createElement("strong");
			title.className = "public-route-guide__title";
			title.textContent = "Ride plan";
			routeGuideElement.append(title);
			for (const guideID of usedGuideIDs) {
				const guide = window.RetkiRouteVisuals.routeGuide(annotations, guideID);
				const item = document.createElement("span");
				item.className = "public-route-guide__item";
				const line = document.createElement("i");
				line.className = "public-route-guide__line";
				line.style.setProperty("--guide-color", guide.color);
				item.append(line, document.createTextNode(guide.label));
				routeGuideElement.append(item);
			}
			const usedMarkerTypes = [...new Set(annotations.markers.map((marker) => marker.type))];
			for (const markerType of usedMarkerTypes) {
				const definition = window.RetkiRouteVisuals.routeMarker(markerType);
				const item = document.createElement("span");
				item.className = "public-route-guide__item";
				const marker = document.createElement("i");
				marker.className = "public-route-guide__regroup";
				marker.style.backgroundColor = definition.color;
				marker.textContent = definition.symbol;
				item.append(marker, document.createTextNode(definition.label));
				routeGuideElement.append(item);
			}
			routeGuideElement.hidden = false;
		}
		for (const annotation of annotations.markers) {
			const point = window.RetkiRouteVisuals.pointAtRouteDistance(route.Geometry, annotation.distanceM);
			if (!point) continue;
			const element = document.createElement("span");
			const marker = window.RetkiRouteVisuals.routeMarker(annotation.type);
			element.className = "route-regroup-marker";
			element.style.backgroundColor = marker.color;
			element.textContent = marker.symbol;
			element.title = annotation.label?.trim() || marker.label;
			new mapboxgl.Marker({ element }).setLngLat([point.lng, point.lat]).addTo(map);
		}
		const start = route.Geometry[0];
		const finish = route.Geometry[route.Geometry.length - 1];
		const sameEndpoint = Math.abs(start[0] - finish[0]) < 0.00001 && Math.abs(start[1] - finish[1]) < 0.00001;
		const endpoints = sameEndpoint
			? [{ coordinate: start, kind: "loop", title: "Start and finish" }]
			: [{ coordinate: start, kind: "start", title: "Start" }, { coordinate: finish, kind: "finish", title: "Finish" }];
		for (const endpoint of endpoints) {
			const element = document.createElement("span");
			element.className = "route-endpoint";
			window.RetkiRouteVisuals.decorateEndpointMarker(element, endpoint.kind);
			element.title = endpoint.title;
			new mapboxgl.Marker({ element }).setLngLat(endpoint.coordinate).addTo(map);
		}
		const bounds = route.Geometry.reduce(
			(current, coordinate) => current.extend(coordinate),
			new mapboxgl.LngLatBounds(route.Geometry[0], route.Geometry[0]),
		);
		map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
		if (!window.RetkiRouteVisuals.hasElevation(route.Geometry)) {
			window.RetkiRouteVisuals.enrichElevationFromTerrain(map, route.Geometry).then((enriched) => {
				if (enriched) window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, enriched.points, true, focusElevationPoint);
			});
		}
	});
})();

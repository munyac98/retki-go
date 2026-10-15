(() => {
	const root = document.getElementById("route-builder");
	if (!root || typeof mapboxgl === "undefined") return;

	mapboxgl.accessToken = root.dataset.mapboxToken;
	const map = new mapboxgl.Map({
		container: "route-map",
		style: "mapbox://styles/mapbox/outdoors-v12",
		center: [-79.8711, 43.2557],
		zoom: 11,
		cooperativeGestures: true,
	});
	map.addControl(new mapboxgl.NavigationControl(), "top-right");

	const status = document.getElementById("route-status");
	const distance = document.getElementById("route-distance");
	const elevation = document.getElementById("route-elevation");
	const elevationProfile = document.getElementById("route-elevation-profile");
	const pointsInput = document.getElementById("route-points");
	const waypointsInput = document.getElementById("route-waypoints");
	const annotationsInput = document.getElementById("route-annotations");
	const stopList = document.getElementById("route-stop-list");
	const stopCount = document.getElementById("route-stop-count");
	const annotationItems = document.getElementById("route-guide-items");
	const annotationButtons = [...document.querySelectorAll("[data-route-guide], [data-route-marker]")];
	const annotationPrompt = document.getElementById("route-guide-prompt");
	const annotationPromptText = annotationPrompt.querySelector("span");
	const annotationCancel = document.getElementById("route-guide-cancel");
	const annotationCount = document.getElementById("route-guide-count");
	const rideType = document.getElementById("drawn-route-type");
	const routeColor = document.getElementById("route-color");
	const routeWidth = document.getElementById("route-width");
	const routeDirection = document.getElementById("route-direction");
	const undo = document.getElementById("route-undo");
	const redo = document.getElementById("route-redo");
	const reverse = document.getElementById("route-reverse");
	const closeLoop = document.getElementById("route-loop");
	const clear = document.getElementById("route-clear");
	const save = document.getElementById("route-save");
	const saveForm = save.closest("form");
	const placeForm = document.getElementById("route-place-form");
	const placeSearch = document.getElementById("route-place-search");
	const draftKey = `retki.route-draft.${root.dataset.rideId}.${root.dataset.draftId}`;
	const initialPayload = document.getElementById("route-initial");
	const mapStyle = document.getElementById("route-map-style");
	const terrainButton = document.getElementById("route-map-terrain");
	const fitButton = document.getElementById("route-map-fit");
	const mapStyles = {
		outdoors: "mapbox://styles/mapbox/outdoors-v12", streets: "mapbox://styles/mapbox/streets-v12",
		satellite: "mapbox://styles/mapbox/satellite-streets-v12", light: "mapbox://styles/mapbox/light-v11", dark: "mapbox://styles/mapbox/dark-v11",
	};
	let terrainEnabled = false;
	const waypoints = [];
	const history = [];
	const future = [];
	let routePoints = [];
	let markers = [];
	let requestNumber = 0;
	let activeRequest = null;
	let routedWaypointCount = 0;
	let routedRideType = "";
	let routeDistanceMeters = 0;
	let routeElevationGainMeters = 0;
	let routeElevationAvailable = false;
	let routeIsCurrent = false;
	let elevationMarker = null;
	let annotationMarkers = [];
	let sectionStartMarker = null;
	let annotations = window.RetkiRouteVisuals.normalizeAnnotations(null);
	let annotationMode = null;
	let sectionStartM = null;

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

	const routeFeature = {
		type: "Feature",
		properties: {},
		geometry: { type: "LineString", coordinates: [] },
	};

	function fitRoute(duration = 450) {
		const points = routePoints.length >= 2 ? routePoints : waypoints;
		if (!points.length) return;
		const bounds = points.reduce((value, point) => value.extend([point.lng, point.lat]), new mapboxgl.LngLatBounds());
		const drawer = document.querySelector(".route-builder-drawer").getBoundingClientRect();
		const profile = elevationProfile.hidden ? 0 : elevationProfile.getBoundingClientRect().height;
		const mobile = innerWidth < 760;
		const padding = mobile
			? { top: 115, right: 35, bottom: Math.min(innerHeight * 0.72, innerHeight - drawer.top + 20), left: 35 }
			: { top: 90, right: 90, bottom: profile + 45, left: drawer.right + 35 };
		map.fitBounds(bounds, { padding, maxZoom: 15, duration, pitch: terrainEnabled ? 55 : 0, bearing: map.getBearing() });
	}

	function applyTerrain() {
		if (terrainEnabled && !map.getSource("route-presentation-dem")) {
			map.addSource("route-presentation-dem", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 });
		}
		map.setTerrain(terrainEnabled ? { source: "route-presentation-dem", exaggeration: 1 } : null);
	}

	map.on("style.load", () => {
		if (!map.getSource("route")) map.addSource("route", { type: "geojson", data: routeFeature });
		if (!map.getLayer("route-line")) window.RetkiRouteVisuals.addDirectionalRouteLayers(map, "route", "route", annotations.appearance);
		renderAnnotations();
		applyTerrain();
	});
	mapStyle.addEventListener("change", () => {
		const style = mapStyles[mapStyle.value];
		if (style) map.setStyle(style);
	});
	terrainButton.addEventListener("click", () => {
		terrainEnabled = !terrainEnabled;
		terrainButton.setAttribute("aria-pressed", String(terrainEnabled));
		if (map.getLayer("route-line")) applyTerrain();
		map.easeTo({ pitch: terrainEnabled ? 55 : 0, duration: 500 });
	});
	fitButton.addEventListener("click", () => fitRoute());

	map.on("load", () => {
		const restoredSavedRoute = restoreInitialRoute();
		const restoredDraft = !restoredSavedRoute && restoreDraft();
		syncAppearanceControls();
		if (restoredSavedRoute || restoredDraft) {
			renderMarkers();
			fitRoute(0);
			if (restoredDraft) snap();
		}
	});

	map.on("error", (event) => {
		if (!map.loaded() && event?.error) status.textContent = "The map could not load. Check the Mapbox token and network connection.";
	});

	function copyWaypoints() {
		return waypoints.map((point) => ({ lat: point.lat, lng: point.lng }));
	}

	function replaceWaypoints(points) {
		waypoints.splice(0, waypoints.length, ...points.map((point) => ({ lat: point.lat, lng: point.lng })));
	}

	function rememberForUndo() {
		history.push(copyWaypoints());
		if (history.length > 50) history.shift();
		future.splice(0);
	}

	function renderStopList() {
		stopList.replaceChildren();
		stopCount.textContent = waypoints.length === 0 ? "No stops" : `${waypoints.length} ${waypoints.length === 1 ? "stop" : "stops"}`;
		waypoints.forEach((_, index) => {
			const item = document.createElement("li");
			const label = document.createElement("span");
			const actions = document.createElement("span");
			const isStart = index === 0;
			const isFinish = index === waypoints.length - 1 && waypoints.length > 1;
			label.innerHTML = `<strong>${isStart ? "Start" : isFinish ? "Finish" : `Stop ${index}`}</strong><small>${isStart ? "First point" : isFinish ? "Last point" : "Via point"}</small>`;
			const action = (text, title, disabled, callback) => {
				const button = document.createElement("button");
				button.type = "button"; button.textContent = text; button.title = title; button.setAttribute("aria-label", title); button.disabled = disabled;
				button.addEventListener("click", callback);
				return button;
			};
			actions.className = "route-stop-actions";
			actions.append(
				action("↑", `Move ${label.querySelector("strong").textContent} earlier`, index <= 1 || isFinish, () => { rememberForUndo(); [waypoints[index - 1], waypoints[index]] = [waypoints[index], waypoints[index - 1]]; snap(); }),
				action("↓", `Move ${label.querySelector("strong").textContent} later`, isStart || index >= waypoints.length - 2, () => { rememberForUndo(); [waypoints[index], waypoints[index + 1]] = [waypoints[index + 1], waypoints[index]]; snap(); }),
				action("×", `Remove ${label.querySelector("strong").textContent}`, false, () => { rememberForUndo(); waypoints.splice(index, 1); snap(); }),
			);
			item.append(label, actions);
			stopList.append(item);
		});
	}

	function persistDraft() {
		try {
			localStorage.setItem(draftKey, JSON.stringify({ version: 2, rideType: rideType.value, waypoints: copyWaypoints(), annotations }));
		} catch { /* Draft recovery is optional when storage is unavailable. */ }
	}

	function restoreDraft() {
		try {
			const draft = JSON.parse(localStorage.getItem(draftKey));
			if (![1, 2].includes(draft?.version) || !Array.isArray(draft.waypoints) || draft.waypoints.length === 0 || draft.waypoints.length > 50) return false;
			const valid = draft.waypoints.every((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180);
			if (!valid) return false;
			replaceWaypoints(draft.waypoints);
			if (draft.version === 2) annotations = window.RetkiRouteVisuals.normalizeAnnotations(draft.annotations);
			if (["road", "gravel", "mountain_bike"].includes(draft.rideType)) rideType.value = draft.rideType;
			status.textContent = "Draft restored. Recalculating route…";
			return true;
		} catch (error) {
			console.error("Could not restore the route draft", error);
			return false;
		}
	}

	function restoreInitialRoute() {
		if (!initialPayload) return false;
		try {
			const route = JSON.parse(initialPayload.textContent);
			const geometry = Array.isArray(route.Geometry) ? route.Geometry.map((point) => Array.isArray(point)
				? { lng: Number(point[0]), lat: Number(point[1]), elevation: point.length > 2 ? Number(point[2]) : null }
				: { lng: Number(point.lng), lat: Number(point.lat), elevation: point.elevation == null ? null : Number(point.elevation) }) : [];
			if (geometry.length < 2 || geometry.some((point) => !Number.isFinite(point.lat) || !Number.isFinite(point.lng))) return false;
			let initial = Array.isArray(route.Waypoints) ? route.Waypoints : [];
			if (initial.length < 2) {
				const step = Math.max(1, Math.ceil(geometry.length / 49));
				initial = geometry.filter((_, index) => index % step === 0 || index === geometry.length - 1);
			}
			const normalized = initial.map((point) => Array.isArray(point)
				? { lng: Number(point[0]), lat: Number(point[1]) }
				: { lng: Number(point.lng), lat: Number(point.lat) });
			if (normalized.length < 2 || normalized.length > 50 || normalized.some((point) => !Number.isFinite(point.lat) || !Number.isFinite(point.lng))) return false;
			replaceWaypoints(normalized);
			annotations = window.RetkiRouteVisuals.normalizeAnnotations(route.Annotations);
			if (["road", "gravel", "mountain_bike"].includes(route.RideType)) rideType.value = route.RideType;
			routeIsCurrent = true;
			setRoute(geometry);
			const elevationAvailable = window.RetkiRouteVisuals.hasElevation(geometry);
			setMetrics(Number(route.DistanceM) || 0, Number(route.ElevationGainM) || 0, elevationAvailable);
			routedWaypointCount = waypoints.length;
			routedRideType = rideType.value;
			status.textContent = "Saved route ready. Drag a stop to change it, or add another stop.";
			if (!elevationAvailable) enrichMissingElevation(requestNumber);
			return true;
		} catch (error) {
			console.error("Could not restore the saved route", error);
			return false;
		}
	}

	function renderMarkers() {
		markers.forEach((marker) => marker.remove());
		markers = waypoints.map((point, index) => {
			const element = document.createElement("button");
			let ignoreClickUntil = 0;
			element.type = "button";
			element.className = "route-waypoint";
			const isStart = index === 0;
			const isFinish = index === waypoints.length - 1 && waypoints.length > 1;
			const isLoop = isFinish && Math.abs(point.lat - waypoints[0].lat) < 0.000001 && Math.abs(point.lng - waypoints[0].lng) < 0.000001;
			if (isStart && isLoop) window.RetkiRouteVisuals.decorateEndpointMarker(element, "loop");
			else if (isStart) window.RetkiRouteVisuals.decorateEndpointMarker(element, "start");
			else if (isFinish) window.RetkiRouteVisuals.decorateEndpointMarker(element, "finish");
			else {
				element.classList.add("route-waypoint--via");
				element.textContent = String(index + 1);
			}
			const label = isStart && isLoop ? "Start and finish" : isStart ? "Start" : isFinish ? "Finish" : `Stop ${index + 1}`;
			element.title = `${label}. Drag to move or click to remove.`;
			element.setAttribute("aria-label", element.title);
			element.addEventListener("click", (event) => {
				event.stopPropagation();
				if (Date.now() < ignoreClickUntil) return;
				rememberForUndo();
				waypoints.splice(index, 1);
				snap();
			});
			return new mapboxgl.Marker({ element, draggable: true })
				.setLngLat([point.lng, point.lat])
				.on("dragstart", () => {
					ignoreClickUntil = Number.POSITIVE_INFINITY;
					rememberForUndo();
				})
				.on("dragend", (event) => {
					const next = event.target.getLngLat();
					waypoints[index] = { lat: next.lat, lng: next.lng };
					snap();
					ignoreClickUntil = Date.now() + 250;
				})
				.addTo(map);
		});
		waypointsInput.value = JSON.stringify(waypoints);
		renderStopList();
	}

	function updateControls() {
		fitButton.disabled = waypoints.length === 0;
		undo.disabled = history.length === 0;
		redo.disabled = future.length === 0;
		reverse.disabled = waypoints.length < 2;
		closeLoop.disabled = waypoints.length < 2 || waypoints.length >= 50;
		clear.disabled = waypoints.length === 0;
		save.disabled = routePoints.length < 2 || !routeIsCurrent;
		annotationButtons.forEach((button) => { button.disabled = routePoints.length < 2; });
	}

	function annotationID() {
		return globalThis.crypto?.randomUUID?.() || `route-${Date.now()}-${Math.random().toString(16).slice(2)}`;
	}

	function setAnnotationMode(mode) {
		annotationMode = mode;
		sectionStartM = null;
		sectionStartMarker?.remove();
		sectionStartMarker = null;
		annotationButtons.forEach((button) => {
			const buttonMode = button.dataset.routeGuide || button.dataset.routeMarker;
			button.setAttribute("aria-pressed", String(buttonMode === mode));
		});
		map.getCanvas().style.cursor = mode ? "crosshair" : "";
		if (!mode) {
			annotationPrompt.hidden = true;
			return;
		}
		const marker = window.RetkiRouteVisuals.routeMarker(mode);
		const guide = window.RetkiRouteVisuals.routeGuide(annotations, mode);
		annotationPromptText.textContent = ["REGROUP", "WATER", "CAUTION"].includes(mode)
			? `Click the route to place a ${marker.label.toLowerCase()} cue.`
			: `Click the route where the ${guide.label.toLowerCase()} zone begins.`;
		annotationPrompt.hidden = false;
	}

	function syncAnnotations() {
		annotationsInput.value = JSON.stringify(annotations);
		persistDraft();
	}

	function syncAppearanceControls() {
		routeColor.value = annotations.appearance.color;
		routeWidth.value = String(annotations.appearance.width);
		routeDirection.value = annotations.appearance.directionIcon;
		window.RetkiRouteVisuals.applyRouteAppearance(map, "route", annotations.appearance);
	}

	function updateAppearance() {
		annotations.appearance = {
			color: routeColor.value,
			width: Number(routeWidth.value),
			directionIcon: routeDirection.value,
		};
		window.RetkiRouteVisuals.applyRouteAppearance(map, "route", annotations.appearance);
		syncAnnotations();
	}

	function renderAnnotations() {
		annotationsInput.value = JSON.stringify(annotations);
		if (!map.getSource("route")) return;
		window.RetkiRouteVisuals.addRouteAnnotations(map, routeFeature.geometry.coordinates, annotations, "route");
		if (map.getLayer("route-direction")) map.moveLayer("route-direction");
		annotationMarkers.forEach((marker) => marker.remove());
		annotationMarkers = annotations.markers.flatMap((annotation) => {
			const point = window.RetkiRouteVisuals.pointAtRouteDistance(routeFeature.geometry.coordinates, annotation.distanceM);
			if (!point) return [];
			const marker = window.RetkiRouteVisuals.routeMarker(annotation.type);
			const element = document.createElement("span");
			element.className = "route-regroup-marker";
			element.style.backgroundColor = marker.color;
			element.textContent = marker.symbol;
			element.title = annotation.label?.trim() || marker.label;
			return [new mapboxgl.Marker({ element }).setLngLat([point.lng, point.lat]).addTo(map)];
		});
		annotationItems.replaceChildren();
		const entries = [
			...annotations.sections.map((annotation) => ({ kind: "section", distanceM: annotation.startM, annotation })),
			...annotations.markers.map((annotation) => ({ kind: "marker", distanceM: annotation.distanceM, annotation })),
		].sort((left, right) => left.distanceM - right.distanceM);
		annotationCount.textContent = entries.length === 0 ? "No cues" : `${entries.length} ${entries.length === 1 ? "cue" : "cues"}`;
		if (entries.length === 0) {
			const empty = document.createElement("li");
			empty.className = "route-guide-items__empty";
			empty.textContent = "Add an effort zone or route cue to build the ride plan.";
			annotationItems.append(empty);
			return;
		}
		entries.forEach(appendAnnotationItem);
	}

	function appendAnnotationItem(entry) {
		const { annotation, kind } = entry;
		const guide = kind === "section" ? window.RetkiRouteVisuals.routeGuide(annotations, annotation.guideId) : null;
		const marker = kind === "marker" ? window.RetkiRouteVisuals.routeMarker(annotation.type) : null;
		const item = document.createElement("li");
		const mark = document.createElement("span");
		mark.className = "route-guide-item__mark";
		mark.style.setProperty("--guide-color", guide?.color || marker.color);
		mark.textContent = marker?.symbol || "";
		const body = document.createElement("div");
		body.className = "route-guide-item__body";
		const summary = document.createElement("span");
		summary.className = "route-guide-item__summary";
		summary.textContent = kind === "section"
			? `${guide.label} · ${(annotation.startM / 1000).toFixed(1)}–${(annotation.endM / 1000).toFixed(1)} km`
			: `${marker.label} · ${(annotation.distanceM / 1000).toFixed(1)} km`;
		const note = document.createElement("input");
		note.type = "text";
		note.maxLength = 80;
		note.value = annotation.label || "";
		note.placeholder = kind === "section" ? "Add instructions (optional)" : "Add a note (optional)";
		note.setAttribute("aria-label", `${summary.textContent} note`);
		note.addEventListener("change", () => {
			annotation.label = note.value.trim();
			syncAnnotations();
			renderAnnotations();
		});
		body.append(summary, note);
		const remove = document.createElement("button");
		remove.type = "button";
		remove.textContent = "Remove";
		remove.addEventListener("click", () => {
			annotations.sections = annotations.sections.filter((section) => section.id !== annotation.id);
			annotations.markers = annotations.markers.filter((markerItem) => markerItem.id !== annotation.id);
			renderAnnotations();
			persistDraft();
		});
		item.append(mark, body, remove);
		annotationItems.append(item);
	}

	function setRoute(points) {
		routePoints = points;
		routeFeature.geometry.coordinates = points.map((point) => [point.lng, point.lat]);
		const source = map.getSource("route");
		if (source) source.setData(routeFeature);
		pointsInput.value = JSON.stringify(points);
		updateControls();
		renderAnnotations();
	}

	function setMetrics(distanceMeters, elevationGainMeters, elevationAvailable) {
		routeDistanceMeters = distanceMeters;
		routeElevationGainMeters = elevationGainMeters;
		routeElevationAvailable = elevationAvailable;
		distance.textContent = `${(distanceMeters / 1000).toFixed(1)} km`;
		elevation.textContent = elevationAvailable ? `${elevationGainMeters} m` : "—";
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, routePoints, elevationAvailable, focusElevationPoint);
	}

	async function enrichMissingElevation(currentRequest) {
		const enriched = await window.RetkiRouteVisuals.enrichElevationFromTerrain(map, routePoints);
		if (!enriched || currentRequest !== requestNumber) return;
		setRoute(enriched.points);
		setMetrics(routeDistanceMeters, enriched.elevationGain, true);
		status.textContent = "Route ready with elevation. Add another stop or save it.";
	}

	function resetRoute() {
		routedWaypointCount = 0;
		routedRideType = "";
		routeDistanceMeters = 0;
		routeElevationGainMeters = 0;
		routeElevationAvailable = false;
		routeIsCurrent = false;
		setRoute([]);
		window.RetkiRouteVisuals.renderElevationProfile(elevationProfile, [], false, focusElevationPoint);
		focusElevationPoint(null);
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
		persistDraft();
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
		routeIsCurrent = false;
		status.textContent = "Calculating route…";
		updateControls();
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
			routeIsCurrent = true;
			updateControls();
			status.textContent = "Route ready. Add another stop or save it.";
			if (!routeElevationAvailable) enrichMissingElevation(currentRequest);
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") return;
			if (currentRequest !== requestNumber) return;
			if (routePoints.length < 2) {
				resetRoute();
				distance.textContent = "—";
				elevation.textContent = "—";
				status.textContent = error instanceof Error ? error.message : "The route could not be generated.";
			} else {
				routeIsCurrent = false;
				updateControls();
				status.textContent = "The change could not be routed. The last good route is still shown; undo or move the stop and try again.";
			}
		} finally {
			if (activeRequest === controller) activeRequest = null;
		}
	}

	map.on("click", (event) => {
		if (annotationMode && routePoints.length >= 2) {
			const routeM = window.RetkiRouteVisuals.nearestRouteDistance(routeFeature.geometry.coordinates, event.lngLat);
			if (["REGROUP", "WATER", "CAUTION"].includes(annotationMode)) {
				if (annotations.markers.length >= 50) {
					status.textContent = "A route can have up to 50 route cues.";
					return;
				}
				const marker = window.RetkiRouteVisuals.routeMarker(annotationMode);
				annotations.markers.push({ id: annotationID(), type: annotationMode, distanceM: routeM, label: "" });
				renderAnnotations();
				persistDraft();
				setAnnotationMode(null);
				status.textContent = `${marker.label} cue added.`;
				return;
			}
			if (sectionStartM === null) {
				sectionStartM = routeM;
				const point = window.RetkiRouteVisuals.pointAtRouteDistance(routeFeature.geometry.coordinates, routeM);
				const element = document.createElement("span");
				element.className = "route-selection-marker";
				element.textContent = "Start";
				sectionStartMarker = new mapboxgl.Marker({ element }).setLngLat([point.lng, point.lat]).addTo(map);
				annotationPromptText.textContent = "Start selected. Click the route where this effort zone ends.";
				return;
			}
			if (annotations.sections.length >= 30) {
				status.textContent = "A route can have up to 30 guide sections.";
				return;
			}
			const [startM, endM] = [sectionStartM, routeM].sort((left, right) => left - right);
			if (endM - startM < 10) {
				annotationPromptText.textContent = "Choose an end point farther along the route.";
				return;
			}
			const guide = window.RetkiRouteVisuals.routeGuide(annotations, annotationMode);
			annotations.sections.push({ id: annotationID(), guideId: annotationMode, startM, endM, label: "" });
			renderAnnotations();
			persistDraft();
			setAnnotationMode(null);
			status.textContent = `${guide.label} effort zone added.`;
			return;
		}
		if (waypoints.length >= 50) {
			status.textContent = "A route can have up to 50 stops.";
			return;
		}
		rememberForUndo();
		waypoints.push({ lat: event.lngLat.lat, lng: event.lngLat.lng });
		snap(true);
	});

	rideType.addEventListener("change", () => {
		persistDraft();
		snap();
	});
	routeColor.addEventListener("input", updateAppearance);
	routeWidth.addEventListener("change", updateAppearance);
	routeDirection.addEventListener("change", updateAppearance);
	undo.addEventListener("click", () => {
		if (history.length === 0) return;
		future.push(copyWaypoints());
		replaceWaypoints(history.pop());
		snap();
	});
	redo.addEventListener("click", () => {
		if (future.length === 0) return;
		history.push(copyWaypoints());
		replaceWaypoints(future.pop());
		snap();
	});
	reverse.addEventListener("click", () => {
		rememberForUndo();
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
		rememberForUndo();
		waypoints.push({ ...first });
		snap(true);
	});
	clear.addEventListener("click", () => {
		rememberForUndo();
		if (activeRequest) activeRequest.abort();
		activeRequest = null;
		waypoints.splice(0);
		annotations = window.RetkiRouteVisuals.normalizeAnnotations(null);
		syncAppearanceControls();
		setAnnotationMode(null);
		requestNumber++;
		resetRoute();
		renderMarkers();
		distance.textContent = "—";
		elevation.textContent = "—";
		status.textContent = "Click the map to set a start point.";
		try { localStorage.removeItem(draftKey); } catch { /* Optional storage. */ }
	});
	annotationButtons.forEach((button) => {
		button.addEventListener("click", () => {
			const mode = button.dataset.routeGuide || button.dataset.routeMarker;
			if (annotationMode === mode) {
				setAnnotationMode(null);
				status.textContent = "Ride plan selection cancelled.";
				return;
			}
			setAnnotationMode(mode);
		});
	});
	annotationCancel.addEventListener("click", () => {
		setAnnotationMode(null);
		status.textContent = "Ride plan selection cancelled.";
	});
	document.addEventListener("keydown", (event) => {
		const editable = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName));
		if (!editable && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
			event.preventDefault();
			(event.shiftKey ? redo : undo).click();
			return;
		}
		if (event.key !== "Escape" || !annotationMode) return;
		setAnnotationMode(null);
		status.textContent = "Ride plan selection cancelled.";
	});
	placeForm.addEventListener("submit", async (event) => {
		event.preventDefault();
		const query = placeSearch.value.trim();
		if (!query) return;
		if (waypoints.length >= 50) {
			status.textContent = "A route can have up to 50 stops.";
			return;
		}
		status.textContent = "Finding that place…";
		try {
			const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query)}&limit=1&types=address,poi,place,locality,neighborhood&access_token=${encodeURIComponent(root.dataset.mapboxToken)}`);
			const data = await response.json();
			const coordinate = data.features?.[0]?.geometry?.coordinates;
			if (!response.ok || !Array.isArray(coordinate)) throw new Error();
			rememberForUndo();
			waypoints.push({ lat: Number(coordinate[1]), lng: Number(coordinate[0]) });
			placeSearch.value = "";
			map.flyTo({ center: coordinate, zoom: Math.max(map.getZoom(), 13) });
			snap(true);
		} catch {
			status.textContent = "That place could not be found. Try a more specific address.";
		}
	});
	saveForm.addEventListener("submit", () => {
		try { localStorage.removeItem(draftKey); } catch { /* Optional storage. */ }
	});
	renderAnnotations();
	updateControls();
})();

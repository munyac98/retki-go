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
	const routePattern = document.getElementById("route-pattern");
	const routeGradient = document.getElementById("route-gradient");
	const surfaceCheck = document.getElementById("route-surface-check");
	const surfaceVisible = document.getElementById("route-surface-visible");
	const surfaceSummary = document.getElementById("route-surface-summary");
	let surfaceRequest = null;
	const selectedStopPanel = document.getElementById("route-selected-stop");
	const selectedStopHome = selectedStopPanel.parentElement;
	selectedStopPanel.addEventListener("click", (event) => event.stopPropagation());
	let stopPopup = null;
	let selectedStop = null;
	let appearanceHistoryActive = false;
	let suppressMapClickUntil = 0;
	const undo = document.getElementById("route-undo");
	const redo = document.getElementById("route-redo");
	const reverse = document.getElementById("route-reverse");
	const closeLoop = document.getElementById("route-loop");
	const clear = document.getElementById("route-clear");
	const save = document.getElementById("route-save");
	const saveForm = save.closest("form");
	const placeForm = document.getElementById("route-place-form");
	const placeSearch = document.getElementById("route-place-search");
	let draftKey = `retki.route-draft.${root.dataset.rideId}.${root.dataset.draftId}`;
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
	const variantList = document.getElementById("route-variant-list");
	const duplicateButton = document.getElementById("route-duplicate");
	const compareToggle = document.getElementById("route-compare");
	const nameInput = document.getElementById("drawn-route-name");
	const libraryURL = `/api/manage/rides/${root.dataset.rideId}/routes`;
	const variants = new Map();
	let documentID = root.dataset.draftId === "new" ? null : root.dataset.draftId;
	let workspaceKey = `retki.route-variants.${root.dataset.rideId}.${documentID || "new"}`;
	let documentBaseline = "";
	let initializingWorkspace = true;
	let activeVariantKey = "variant-a";
	let savingVariant = false;
	let switchingVariant = false;
	variants.set(activeVariantKey, { name: nameInput.value || "Full route" });
	function variantDocument() {
		return { version: 1, activeVariantId: activeVariantKey, variants: [...variants].map(([id, entry]) => ({
			id, name: entry.name, sourceVariantId: entry.sourceVariantId,
			path: { points: entry.snapshot.points, waypoints: entry.snapshot.waypoints, rideType: entry.snapshot.rideType, annotations: entry.snapshot.annotations },
			distanceMeters: entry.snapshot.distance, elevationGainMeters: entry.snapshot.elevation,
		})) };
	}
	function persistUnsavedOptions() {
		if (initializingWorkspace || [...variants.values()].some((entry) => !entry.snapshot)) return;
		try {
			localStorage.setItem(workspaceKey, JSON.stringify({ baseline: documentBaseline, document: variantDocument(), incomplete: [...variants].filter(([, entry]) => !entry.snapshot.current).map(([key]) => key) }));
		} catch { status.textContent = "Browser storage is full. Keep this tab open and save your variants."; }
	}
	function readVariantDocument(doc, saved = false, incomplete = []) {
		if (doc?.version !== 1 || !Array.isArray(doc.variants) || !doc.variants.length || doc.variants.length > 12) return false;
		const entries = new Map();
		const validPoint = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
		for (const v of doc.variants) {
			const path = v.path;
			if (typeof v.id !== "string" || !v.id || v.id.length > 64 || entries.has(v.id) ||
				!Array.isArray(path?.points) || path.points.length < (saved ? 2 : 0) || path.points.length > 10000 || !path.points.every(validPoint) ||
				!Array.isArray(path.waypoints) || path.waypoints.length < (saved ? 2 : 0) || path.waypoints.length > 50 || !path.waypoints.every(validPoint) ||
				!["road", "gravel", "mountain_bike"].includes(path.rideType)) return false;
			const snapshot = { ...path, annotations: window.RetkiRouteVisuals.normalizeAnnotations(path.annotations), distance: v.distanceMeters,
				elevation: v.elevationGainMeters, elevationAvailable: window.RetkiRouteVisuals.hasElevation(path.points), current: !incomplete.includes(v.id) && path.points.length >= 2 && path.waypoints.length >= 2 };
			entries.set(v.id, { name: String(v.name || "Route variant").slice(0,100), sourceVariantId: v.sourceVariantId, snapshot });
		}
		if (!entries.has(doc.activeVariantId)) return false;
		variants.clear(); entries.forEach((entry,key) => variants.set(key,entry)); activeVariantKey = doc.activeVariantId;
		nameInput.value = variants.get(activeVariantKey).name;
		restoreSnapshot(variants.get(activeVariantKey).snapshot);
		return true;
	}
	function restoreUnsavedOptions() {
		try {
			const recovery = JSON.parse(localStorage.getItem(workspaceKey) || "null");
			if (recovery?.baseline === documentBaseline && readVariantDocument(recovery.document, false, Array.isArray(recovery.incomplete) ? recovery.incomplete : [])) status.textContent = "Your unsaved route variants were restored.";
		} catch { /* Optional browser recovery. Never mix documents or load ride-wide legacy copies. */ }
	}
	function stashVariant() {
		const entry = variants.get(activeVariantKey);
		if (!entry) return;
		entry.snapshot = editorSnapshot(); entry.name = nameInput.value || entry.name;
		entry.undo = history.slice(); entry.redo = future.slice();
		persistUnsavedOptions();
	}
	function renderVariants() {
		variantList.replaceChildren();
		const entries = [...variants];
		entries.forEach(([key, entry], index) => {
			const button = document.createElement("button"); button.type = "button";
			button.setAttribute("aria-pressed", String(key === activeVariantKey)); button.dataset.variantKey = key;
			const label = String.fromCharCode(65 + index);
			const title = document.createElement("strong"); title.textContent = `${label} · ${key === activeVariantKey ? nameInput.value || entry.name : entry.name}`;
			const swatch = document.createElement("span"); swatch.className = "route-variant-swatch";
			swatch.style.backgroundColor = (key === activeVariantKey ? annotations : entry.snapshot?.annotations)?.appearance.color || "#345b50";
			const detail = document.createElement("small");
			const meters = key === activeVariantKey ? routeDistanceMeters : entry.snapshot?.distance || 0;
			const delta = meters - routeDistanceMeters;
			const sourceIndex = entries.findIndex(([id]) => id === entry.sourceVariantId);
			detail.textContent = `${(meters / 1000).toFixed(1)} km${sourceIndex < 0 ? " · Original" : ` · Copy of ${String.fromCharCode(65 + sourceIndex)}`}${key === activeVariantKey || Math.abs(delta) < 50 ? "" : ` · ${delta > 0 ? "+" : ""}${(delta / 1000).toFixed(1)} km`}`;
			button.append(swatch, title, detail); button.disabled = savingVariant || switchingVariant;
			button.addEventListener("click", () => switchVariant(key)); variantList.append(button);
		});
		compareToggle.closest("label").hidden = variants.size < 2;
		duplicateButton.textContent = `Duplicate as route ${String.fromCharCode(65 + variants.size)}`;
		duplicateButton.disabled = !routeIsCurrent || routePoints.length < 2 || savingVariant || switchingVariant || variants.size >= 12;
	}
	function renderComparison() {
		if (!map.getSource("route")) return;
		const features = [];
		if (compareToggle.checked) {
			for (const [key, entry] of variants) {
				if (key === activeVariantKey || !entry.snapshot?.points?.length) continue;
				const coordinates = entry.snapshot.points.map((point) => [point.lng, point.lat]);
				features.push({ type: "Feature", properties: { color: entry.snapshot.annotations.appearance.color, name: entry.name }, geometry: { type: "LineString", coordinates } });
			}
		}
		const data = { type: "FeatureCollection", features };
		if (map.getSource("route-options")) map.getSource("route-options").setData(data);
		else map.addSource("route-options", { type: "geojson", data });
		if (!map.getLayer("route-options-line")) map.addLayer({ id: "route-options-line", type: "line", source: "route-options", paint: { "line-color": ["get", "color"], "line-width": 5, "line-opacity": 0.55, "line-dasharray": [2, 2] } }, "route-casing");
		if (!map.getLayer("route-options-label")) map.addLayer({ id: "route-options-label", type: "symbol", source: "route-options", layout: { "symbol-placement": "line", "text-field": ["get", "name"], "text-size": 12 }, paint: { "text-color": ["get", "color"], "text-halo-color": "white", "text-halo-width": 2 } });
	}
	function switchVariant(key) {
		if (key === activeVariantKey || savingVariant || switchingVariant) return;
		const entry = variants.get(key); if (!entry?.snapshot) return;
		stashVariant(); switchingVariant = true;
		activeVariantKey = key; setAnnotationMode(null); nameInput.value = entry.name;
		restoreSnapshot(entry.snapshot);
		history.splice(0, history.length, ...(entry.undo || [])); future.splice(0, future.length, ...(entry.redo || []));
		switchingVariant = false; syncAppearanceControls(); updateControls(); renderComparison(); persistUnsavedOptions();
		status.textContent = `${entry.name} ready. Changes apply to this variant.`;
	}
	duplicateButton.addEventListener("click", () => {
		if (duplicateButton.disabled) return;
		stashVariant();
		const sourceVariantId = activeVariantKey;
		const key = `variant-${annotationID()}`;
		const snapshot = editorSnapshot(); snapshot.annotations = structuredClone(snapshot.annotations);
		snapshot.annotations.appearance.color = ["#2563eb", "#f97316", "#8b5cf6", "#059669"][variants.size % 4];
		variants.set(key, { name: "Route option", sourceVariantId, snapshot, undo: [], redo: [] });
		compareToggle.checked = true; switchVariant(key); persistDraft();
		status.textContent = "Copy ready. Edit it normally; route A is preserved. Save keeps all variants together.";
	});
	compareToggle.addEventListener("change", renderComparison);
	nameInput.addEventListener("input", () => { stashVariant(); renderVariants(); renderComparison(); });
	window.addEventListener("pagehide", stashVariant);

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
		if (!map.getSource("route")) map.addSource("route", { type: "geojson", lineMetrics: true, data: routeFeature });
		if (!map.getLayer("route-line")) window.RetkiRouteVisuals.addDirectionalRouteLayers(map, "route", "route", annotations.appearance);
		if (!map.getLayer("route-hit-area")) map.addLayer({ id: "route-hit-area", type: "line", source: "route", paint: { "line-width": 24, "line-opacity": 0 } });
		renderAnnotations();
		renderComparison();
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
		let saved = null;
		try { saved = initialPayload && JSON.parse(initialPayload.textContent); } catch { /* No saved document. */ }
		documentBaseline = JSON.stringify(saved ? [saved.Geometry, saved.Annotations, saved.Variants, saved.Name] : null);
		if (saved?.Variants?.version === 1) {
			const primary = saved.Variants.variants?.[0];
			if (primary) {
				primary.name = saved.Name;
				primary.path = editorSnapshot(); primary.distanceMeters = routeDistanceMeters; primary.elevationGainMeters = routeElevationGainMeters;
			}
			readVariantDocument(saved.Variants, true);
		}
		else stashVariant();
		restoreUnsavedOptions(); initializingWorkspace = false; stashVariant(); renderVariants(); renderComparison();
	});

	map.on("error", (event) => {
		if (!map.loaded() && event?.error) status.textContent = "The map could not load. Check the Mapbox token and network connection.";
	});

	function copyWaypoints() {
		return waypoints.map((point) => ({ lat: point.lat, lng: point.lng }));
	}

	function replaceWaypoints(points) {
		selectStop(null);
		waypoints.splice(0, waypoints.length, ...points.map((point) => ({ lat: point.lat, lng: point.lng })));
	}

	function selectStop(index) {
		stopPopup?.remove(); stopPopup = null;
		selectedStopHome.append(selectedStopPanel);
		selectedStop = index != null && waypoints[index] ? index : null;
		selectedStopPanel.hidden = selectedStop === null;
		markers.forEach((marker, markerIndex) => marker.getElement().classList.toggle("is-selected", markerIndex === selectedStop));
		if (selectedStop === null) return;
		document.getElementById("route-selected-label").textContent = selectedStop === 0 ? "Start" : selectedStop === waypoints.length - 1 ? "Finish" : `Stop ${selectedStop}`;
		document.getElementById("route-stop-start").disabled = selectedStop === 0;
		document.getElementById("route-stop-finish").disabled = selectedStop === waypoints.length - 1;
		document.getElementById("route-stop-again").disabled = waypoints.length >= 50 || selectedStop === waypoints.length - 1;
		const point = waypoints[selectedStop];
		stopPopup = new mapboxgl.Popup({ className: "route-waypoint-popup", closeButton: false, closeOnClick: false, focusAfterOpen: false, offset: 18, maxWidth: "19rem" })
			.setLngLat([point.lng, point.lat]).setDOMContent(selectedStopPanel).addTo(map);
	}
	function editSelectedStop(action) {
		if (selectedStop === null) return;
		rememberForUndo();
		const [point] = waypoints.splice(selectedStop, 1);
		if (action === "start") waypoints.unshift(point);
		if (action === "finish") waypoints.push(point);
		selectStop(null);
		snap();
	}
	document.getElementById("route-stop-start").addEventListener("click", () => editSelectedStop("start"));
	document.getElementById("route-stop-finish").addEventListener("click", () => editSelectedStop("finish"));
	document.getElementById("route-stop-remove").addEventListener("click", () => editSelectedStop("remove"));
	document.getElementById("route-stop-dismiss").addEventListener("click", () => selectStop(null));
	document.getElementById("route-stop-again").addEventListener("click", () => {
		if (selectedStop === null || waypoints.length >= 50) return;
		rememberForUndo(); waypoints.push({ ...waypoints[selectedStop] }); selectStop(null); snap(true);
	});

	function rememberForUndo() {
		history.push(editorSnapshot());
		if (history.length > 50) history.shift();
		future.splice(0);
	}

	function editorSnapshot() {
		return { waypoints: copyWaypoints(), points: routePoints, annotations: structuredClone(annotations),
			distance: routeDistanceMeters, elevation: routeElevationGainMeters, elevationAvailable: routeElevationAvailable,
			current: routeIsCurrent, rideType: rideType.value };
	}
	function restoreSnapshot(snapshot) {
		activeRequest?.abort(); activeRequest = null; surfaceRequest?.abort(); surfaceRequest = null; requestNumber++;
		replaceWaypoints(snapshot.waypoints);
		annotations = structuredClone(snapshot.annotations); rideType.value = snapshot.rideType;
		routeIsCurrent = snapshot.current;
		routedWaypointCount = snapshot.current ? waypoints.length : 0; routedRideType = snapshot.rideType;
		setRoute(snapshot.points); setMetrics(snapshot.distance, snapshot.elevation, snapshot.elevationAvailable);
		renderMarkers(); syncAppearanceControls(); persistDraft();
		status.textContent = snapshot.current ? "Route restored." : "Stops restored. Move a stop to recalculate.";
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
			if (!initializingWorkspace && !switchingVariant && variants.get(activeVariantKey)?.snapshot) stashVariant();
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

	function restoreInitialRoute(savedRoute = null) {
		if (!initialPayload && !savedRoute) return false;
		try {
			const route = savedRoute || JSON.parse(initialPayload.textContent);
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
			const last = waypoints[waypoints.length - 1];
			const isLoop = waypoints.length > 1 && Math.abs(last.lat - waypoints[0].lat) < 0.000001 && Math.abs(last.lng - waypoints[0].lng) < 0.000001;
			if (isStart && isLoop) window.RetkiRouteVisuals.decorateEndpointMarker(element, "loop");
			else if (isStart) window.RetkiRouteVisuals.decorateEndpointMarker(element, "start");
			else if (isFinish) window.RetkiRouteVisuals.decorateEndpointMarker(element, isLoop ? "loop" : "finish");
			else {
				element.classList.add("route-waypoint--via");
				element.textContent = String(index);
			}
			const label = (isStart || isFinish) && isLoop ? "Start and finish" : isStart ? "Start" : isFinish ? "Finish" : `Stop ${index}`;
			element.title = `${label}. Drag to move or click to select.`;
			element.setAttribute("aria-label", element.title);
			element.addEventListener("click", (event) => {
				event.preventDefault();
				event.stopPropagation();
				if (Date.now() < ignoreClickUntil || Date.now() < suppressMapClickUntil) return;
				if (annotationMode) {
					map.fire("click", { lngLat: new mapboxgl.LngLat(point.lng, point.lat), point: map.project([point.lng, point.lat]), originalEvent: {} });
					return;
				}
				selectStop(index);
			});
			return new mapboxgl.Marker({ element, draggable: true })
				.setLngLat([point.lng, point.lat])
				.on("dragstart", () => {
					selectStop(null);
					suppressMapClickUntil = Number.POSITIVE_INFINITY;
					ignoreClickUntil = Number.POSITIVE_INFINITY;
					rememberForUndo();
				})
				.on("dragend", (event) => {
					suppressMapClickUntil = Date.now() + 750;
					const next = event.target.getLngLat();
					waypoints[index] = { lat: next.lat, lng: next.lng };
					snap();
					ignoreClickUntil = Date.now() + 250;
				})
				.addTo(map);
		});
		waypointsInput.value = JSON.stringify(waypoints);
		renderStopList();
		selectStop(selectedStop);
	}

	function updateControls() {
		surfaceCheck.disabled = !routeIsCurrent || routePoints.length < 2 || Boolean(surfaceRequest) || switchingVariant;
		fitButton.disabled = waypoints.length === 0;
		undo.disabled = history.length === 0;
		redo.disabled = future.length === 0;
		reverse.disabled = waypoints.length < 2;
		closeLoop.disabled = waypoints.length < 2 || waypoints.length >= 50;
		clear.disabled = waypoints.length === 0;
		save.disabled = routePoints.length < 2 || !routeIsCurrent || savingVariant || switchingVariant;
		renderVariants();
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
		routePattern.value = annotations.appearance.pattern;
		routeGradient.value = annotations.appearance.gradient;
		window.RetkiRouteVisuals.applyRouteAppearance(map, "route", annotations.appearance);
	}

	function updateAppearance(event) {
		if (!appearanceHistoryActive) rememberForUndo();
		appearanceHistoryActive = event?.type === "input";
		annotations.appearance = {
			color: routeColor.value,
			width: Number(routeWidth.value),
			directionIcon: routeDirection.value,
			pattern: routePattern.value,
			gradient: routeGradient.value,
		};
		window.RetkiRouteVisuals.applyRouteAppearance(map, "route", annotations.appearance);
		syncAnnotations();
		updateControls();
	}

	function renderAnnotations() {
		annotationsInput.value = JSON.stringify(annotations);
		if (!map.getSource("route")) return;
		window.RetkiRouteVisuals.renderRouteSurfaces(map, annotations, "route", surfaceSummary, surfaceVisible.checked);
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
		surfaceRequest?.abort(); surfaceRequest = null;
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
			delete annotations.surface;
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

	// Insert into the existing leg rather than appending to the finish.
	function insertionIndex(coordinate) {
		const distance = window.RetkiRouteVisuals.nearestRouteDistance(routeFeature.geometry.coordinates, coordinate);
		for (let index = 1; index < waypoints.length - 1; index++) {
			const waypointDistance = window.RetkiRouteVisuals.nearestRouteDistance(routeFeature.geometry.coordinates, waypoints[index]);
			if (waypointDistance > distance + 1) return index;
		}
		return waypoints.length - 1;
	}
	function routeHit(point) {
		return map.getLayer("route-hit-area") && map.queryRenderedFeatures(point, { layers: ["route-hit-area"] }).length > 0;
	}
	let lineDrag = null;
	function beginLineDrag(event) {
		if (annotationMode || activeRequest || !routeIsCurrent || waypoints.length >= 50 || !routeHit(event.point)) return;
		if (event.originalEvent?.button != null && event.originalEvent.button !== 0) return;
		if (event.originalEvent?.target?.closest?.(".mapboxgl-marker")) return;
		if (event.points && event.points.length !== 1) return;
		event.preventDefault();
		lineDrag = { start: event.point, index: insertionIndex(event.lngLat), coordinate: event.lngLat, moved: false, panEnabled: map.dragPan.isEnabled() };
		map.dragPan.disable();
	}
	function moveLineDrag(event) {
		if (!lineDrag) return;
		lineDrag.coordinate = event.lngLat;
		lineDrag.moved ||= Math.hypot(event.point.x - lineDrag.start.x, event.point.y - lineDrag.start.y) > 5;
		if (!lineDrag.moved) return;
		if (!lineDrag.marker) {
			const element = document.createElement("span"); element.className = "route-waypoint route-waypoint--via is-selected";
			lineDrag.marker = new mapboxgl.Marker({ element }).setLngLat(event.lngLat).addTo(map);
		}
		lineDrag.marker.setLngLat(event.lngLat);
		map.getCanvas().style.cursor = "grabbing";
	}
	function finishLineDrag() {
		if (!lineDrag) return;
		const drag = lineDrag; lineDrag = null;
		drag.marker?.remove();
		if (drag.panEnabled) map.dragPan.enable();
		map.getCanvas().style.cursor = "";
		if (!drag.moved) return;
		suppressMapClickUntil = Date.now() + 400;
		rememberForUndo();
		waypoints.splice(drag.index, 0, { lat: drag.coordinate.lat, lng: drag.coordinate.lng });
		selectStop(drag.index);
		snap();
	}
	map.on("mousedown", beginLineDrag);
	map.on("touchstart", beginLineDrag);
	map.on("mousemove", moveLineDrag);
	map.on("touchmove", moveLineDrag);
	map.on("mouseup", finishLineDrag);
	map.on("touchend", finishLineDrag);
	window.addEventListener("mouseup", finishLineDrag);
	function cancelLineDrag() {
		if (!lineDrag) return;
		lineDrag.marker?.remove(); if (lineDrag.panEnabled) map.dragPan.enable(); lineDrag = null;
		map.getCanvas().style.cursor = "";
	}
	window.addEventListener("touchcancel", cancelLineDrag);
	window.addEventListener("blur", cancelLineDrag);
	map.on("mouseenter", "route-hit-area", () => { if (!annotationMode) map.getCanvas().style.cursor = "grab"; });
	map.on("mouseleave", "route-hit-area", () => { if (!annotationMode && !lineDrag) map.getCanvas().style.cursor = ""; });
	map.on("click", (event) => {
		if (event.originalEvent?.target?.closest?.(".mapboxgl-marker, .mapboxgl-popup")) return;
		if (Date.now() < suppressMapClickUntil) return;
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
		const insert = routeIsCurrent && routeHit(event.point);
		const index = insert ? insertionIndex(event.lngLat) : waypoints.length;
		waypoints.splice(index, 0, { lat: event.lngLat.lat, lng: event.lngLat.lng });
		selectStop(null);
		snap(!insert);
	});

	rideType.addEventListener("change", () => {
		persistDraft();
		snap();
	});
	routeColor.addEventListener("input", updateAppearance);
	routeColor.addEventListener("change", updateAppearance);
	routeWidth.addEventListener("change", updateAppearance);
	routeDirection.addEventListener("change", updateAppearance);
	routePattern.addEventListener("change", updateAppearance);
	routeGradient.addEventListener("change", updateAppearance);
	surfaceVisible.addEventListener("change", () => window.RetkiRouteVisuals.renderRouteSurfaces(map, annotations, "route", surfaceSummary, surfaceVisible.checked));
	surfaceCheck.addEventListener("click", async () => {
		if (surfaceCheck.disabled) return;
		const controller = new AbortController(); surfaceRequest = controller;
		const version = requestNumber; const option = activeVariantKey;
		updateControls(); surfaceSummary.textContent = "Checking mapped surfaces… You can keep using the map.";
		try {
			const response = await fetch(`${libraryURL}/surface`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ points: routePoints }), signal: controller.signal });
			const result = await response.json();
			if (version !== requestNumber || option !== activeVariantKey) return;
			if (!response.ok) throw new Error(result.error || "Surface data could not be loaded.");
			rememberForUndo(); annotations.surface = result; renderAnnotations(); persistDraft(); stashVariant();
		} catch (error) { if (error.name !== "AbortError" && version === requestNumber && option === activeVariantKey) surfaceSummary.textContent = error.message; }
		finally { if (surfaceRequest === controller) surfaceRequest = null; updateControls(); }
	});
	undo.addEventListener("click", () => {
		if (history.length === 0) return;
		future.push(editorSnapshot());
		restoreSnapshot(history.pop());
	});
	redo.addEventListener("click", () => {
		if (future.length === 0) return;
		history.push(editorSnapshot());
		restoreSnapshot(future.pop());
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
		if (event.key === "Escape" && lineDrag) { cancelLineDrag(); return; }
		const editable = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName));
		if (!editable && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
			event.preventDefault();
			(event.shiftKey ? redo : undo).click();
			return;
		}
		if (!editable && event.key === "Escape" && selectedStop !== null) selectStop(null);
		if (!editable && ["Delete", "Backspace"].includes(event.key) && selectedStop !== null) {
			event.preventDefault(); editSelectedStop("remove"); return;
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
	function savePayload() {
		stashVariant();
		const base = variants.values().next().value;
		return { name: base.name.trim(), rideType: base.snapshot.rideType, points: base.snapshot.points, waypoints: base.snapshot.waypoints, annotations: base.snapshot.annotations, variants: variantDocument() };
	}
	saveForm.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (save.disabled || !saveForm.reportValidity()) return;
		stashVariant();
		if ([...variants.values()].some((entry) => !entry.snapshot.current || entry.snapshot.points.length < 2)) {
			status.textContent = "Complete each variant before saving. All variants are saved together."; return;
		}
		const body = JSON.stringify(savePayload());
		if (new TextEncoder().encode(body).length > 1048576) {
			status.textContent = "These variants exceed the 1 MiB save limit. Shorten the geometry before saving."; return;
		}
		const oldDraftKey = draftKey, oldWorkspaceKey = workspaceKey;
		savingVariant = true; updateControls(); status.textContent = "Saving route and variants…";
		try {
			const response = await fetch(documentID ? `${libraryURL}/${documentID}` : libraryURL, {
				method: documentID ? "PUT" : "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body,
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.error || "The route could not be saved. Your changes are still here.");
			documentID = result.route.ID; saveForm.action = result.editURL;
			draftKey = `retki.route-draft.${root.dataset.rideId}.${documentID}`;
			workspaceKey = `retki.route-variants.${root.dataset.rideId}.${documentID}`;
			documentBaseline = JSON.stringify([result.route.Geometry, result.route.Annotations, result.route.Variants, result.route.Name]);
			window.history.replaceState(null, "", result.editURL);
			try { localStorage.removeItem(oldDraftKey); localStorage.removeItem(oldWorkspaceKey); } catch { /* Optional storage. */ }
			const unchanged = JSON.stringify(savePayload()) === body;
			status.textContent = unchanged ? "Route and all variants saved." : "Route saved. You have newer changes to save.";
		} catch (error) { status.textContent = error.message; persistDraft(); }
		finally { savingVariant = false; updateControls(); renderComparison(); }
	});
	renderAnnotations();
	updateControls();
})();

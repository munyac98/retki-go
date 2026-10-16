(() => {
	const svgNS = "http://www.w3.org/2000/svg";
	const defaultAppearance = { color: "#285b4d", width: 6, directionIcon: "arrow", pattern: "solid", gradient: "none" };

	function normalizePoint(point) {
		if (Array.isArray(point)) {
			return { lng: Number(point[0]), lat: Number(point[1]), elevation: point.length > 2 ? Number(point[2]) : null };
		}
		return { lng: Number(point.lng), lat: Number(point.lat), elevation: point.elevation == null ? null : Number(point.elevation) };
	}

	function hasElevation(rawPoints) {
		return rawPoints.length >= 2 && rawPoints.map(normalizePoint).every((point) => Number.isFinite(point.elevation));
	}

	function distanceMeters(left, right) {
		const radians = Math.PI / 180;
		const latitude = (right.lat - left.lat) * radians;
		const longitude = (right.lng - left.lng) * radians;
		const a = Math.sin(latitude / 2) ** 2 +
			Math.cos(left.lat * radians) * Math.cos(right.lat * radians) * Math.sin(longitude / 2) ** 2;
		return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}

	function renderElevationProfile(container, rawPoints, elevationAvailable = true, onFocusPoint = null) {
		if (!container) return;
		const points = rawPoints.map(normalizePoint);
		if (!elevationAvailable || points.length < 2 || points.some((point) => !Number.isFinite(point.elevation))) {
			container.hidden = true;
			container.replaceChildren();
			return;
		}

		let travelled = 0;
		const samples = points.map((point, index) => {
			if (index > 0) travelled += distanceMeters(points[index - 1], point);
			return { distance: travelled, elevation: point.elevation };
		});
		const elevations = samples.map((sample) => sample.elevation);
		const minimum = Math.min(...elevations);
		const maximum = Math.max(...elevations);
		const range = Math.max(maximum - minimum, 10);
		const total = Math.max(travelled, 1);
		const width = 640;
		const height = 112;
		const top = 10;
		const bottom = 92;
		const coordinates = samples.map((sample) => ({
			x: sample.distance / total * width,
			y: bottom - ((sample.elevation - minimum) / range) * (bottom - top),
		}));
		const line = coordinates.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
		const area = `${line} L${width},${bottom} L0,${bottom} Z`;

		const svg = document.createElementNS(svgNS, "svg");
		svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
		svg.setAttribute("preserveAspectRatio", "none");
		const fill = document.createElementNS(svgNS, "path");
		fill.setAttribute("class", "elevation-profile__fill");
		fill.setAttribute("d", area);
		const stroke = document.createElementNS(svgNS, "path");
		stroke.setAttribute("class", "elevation-profile__line");
		stroke.setAttribute("d", line);
		const cursor = document.createElementNS(svgNS, "line");
		cursor.setAttribute("class", "elevation-profile__cursor");
		cursor.setAttribute("y1", String(top));
		cursor.setAttribute("y2", String(bottom));
		cursor.setAttribute("visibility", "hidden");
		const cursorPoint = document.createElementNS(svgNS, "circle");
		cursorPoint.setAttribute("class", "elevation-profile__cursor-point");
		cursorPoint.setAttribute("r", "5");
		cursorPoint.setAttribute("visibility", "hidden");
		svg.append(fill, stroke, cursor, cursorPoint);

		const labels = document.createElement("div");
		labels.className = "elevation-profile__labels";
		labels.innerHTML = `<span>${Math.round(maximum)} m</span><strong>Elevation profile</strong><span>${(total / 1000).toFixed(1)} km</span>`;
		const detail = document.createElement("span");
		detail.className = "elevation-profile__detail";
		detail.hidden = true;
		container.replaceChildren(svg, labels, detail);
		container.setAttribute("aria-label", `Elevation profile from ${Math.round(minimum)} to ${Math.round(maximum)} metres over ${(total / 1000).toFixed(1)} kilometres`);
		container.tabIndex = 0;
		container.hidden = false;

		let selectedIndex = 0;
		function showSample(index) {
			selectedIndex = Math.max(0, Math.min(samples.length - 1, index));
			const sample = samples[selectedIndex];
			const point = coordinates[selectedIndex];
			cursor.setAttribute("x1", point.x.toFixed(1));
			cursor.setAttribute("x2", point.x.toFixed(1));
			cursorPoint.setAttribute("cx", point.x.toFixed(1));
			cursorPoint.setAttribute("cy", point.y.toFixed(1));
			cursor.setAttribute("visibility", "visible");
			cursorPoint.setAttribute("visibility", "visible");
			detail.textContent = `${(sample.distance / 1000).toFixed(1)} km · ${Math.round(sample.elevation)} m`;
			detail.style.left = `${point.x / width * 100}%`;
			detail.hidden = false;
			onFocusPoint?.(points[selectedIndex]);
		}

		function hideSample() {
			cursor.setAttribute("visibility", "hidden");
			cursorPoint.setAttribute("visibility", "hidden");
			detail.hidden = true;
			onFocusPoint?.(null);
		}

		svg.addEventListener("pointermove", (event) => {
			const bounds = svg.getBoundingClientRect();
			const targetDistance = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) * total;
			let nearest = 0;
			while (nearest + 1 < samples.length && Math.abs(samples[nearest + 1].distance - targetDistance) < Math.abs(samples[nearest].distance - targetDistance)) nearest++;
			showSample(nearest);
		});
		svg.addEventListener("pointerleave", hideSample);
		container.addEventListener("focus", () => showSample(selectedIndex));
		container.addEventListener("blur", hideSample);
		container.addEventListener("keydown", (event) => {
			if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault();
			showSample(selectedIndex + (event.key === "ArrowRight" ? 1 : -1));
		});
	}

	async function enrichElevationFromTerrain(map, rawPoints) {
		const points = rawPoints.map(normalizePoint);
		if (points.length < 2 || points.some((point) => !Number.isFinite(point.lng) || !Number.isFinite(point.lat))) return null;
		if (hasElevation(rawPoints)) return { points, elevationGain: elevationGain(points) };
		try {
			if (!map.getSource("retki-terrain-dem")) {
				map.addSource("retki-terrain-dem", {
					type: "raster-dem",
					url: "mapbox://mapbox.mapbox-terrain-dem-v1",
					tileSize: 512,
					maxzoom: 14,
				});
				map.setTerrain({ source: "retki-terrain-dem", exaggeration: 1 });
			}
			await new Promise((resolve) => {
				const timeout = window.setTimeout(resolve, 8000);
				map.once("idle", () => {
					window.clearTimeout(timeout);
					resolve();
				});
			});
			const stride = Math.max(1, Math.ceil((points.length - 1) / 511));
			const samples = [];
			for (let index = 0; index < points.length; index += stride) samples.push(index);
			if (samples[samples.length - 1] !== points.length - 1) samples.push(points.length - 1);
			const measured = samples.flatMap((index) => {
				const elevation = map.queryTerrainElevation([points[index].lng, points[index].lat], { exaggerated: false });
				return Number.isFinite(elevation) ? [{ index, elevation }] : [];
			});
			if (measured.length < 2) return null;
			const enriched = points.map((point) => ({ ...point }));
			for (let sampleIndex = 1; sampleIndex < measured.length; sampleIndex++) {
				const left = measured[sampleIndex - 1];
				const right = measured[sampleIndex];
				for (let index = left.index; index <= right.index; index++) {
					const ratio = right.index === left.index ? 0 : (index - left.index) / (right.index - left.index);
					enriched[index].elevation = left.elevation + (right.elevation - left.elevation) * ratio;
				}
			}
			for (let index = 0; index < measured[0].index; index++) enriched[index].elevation = measured[0].elevation;
			for (let index = measured[measured.length - 1].index; index < enriched.length; index++) enriched[index].elevation = measured[measured.length - 1].elevation;
			return { points: enriched, elevationGain: elevationGain(enriched) };
		} catch {
			return null;
		}
	}

	function elevationGain(points) {
		let gain = 0;
		let baseline = points[0]?.elevation || 0;
		for (let index = 1; index < points.length; index++) {
			const difference = points[index].elevation - baseline;
			if (difference >= 1) {
				gain += difference;
				baseline = points[index].elevation;
			} else if (difference <= -1) {
				baseline = points[index].elevation;
			}
		}
		return Math.round(gain);
	}

	function normalizeAppearance(value) {
		const appearance = value && typeof value === "object" ? value : {};
		return {
			pattern: ["solid", "dashed", "dotted"].includes(appearance.pattern) ? appearance.pattern : "solid",
			gradient: ["sunset", "ocean", "forest"].includes(appearance.gradient) ? appearance.gradient : "none",
			color: typeof appearance.color === "string" && /^#[0-9a-f]{6}$/i.test(appearance.color)
				? appearance.color : defaultAppearance.color,
			width: [3, 4, 5, 6, 7, 8, 9].includes(Number(appearance.width))
				? Number(appearance.width) : defaultAppearance.width,
			directionIcon: ["chevron", "arrow", "triangle", "none"].includes(appearance.directionIcon)
				? appearance.directionIcon : defaultAppearance.directionIcon,
		};
	}

	function directionSymbol(icon) {
		return { chevron: "❯", arrow: "➤", triangle: "▶" }[icon] || "";
	}

	function gradientPaint(appearance) {
		const colors = { sunset: ["#7c3aed", "#db2777", "#f97316"], ocean: ["#0f766e", "#0284c7", "#312e81"], forest: ["#14532d", "#16a34a", "#a3e635"] }[appearance.gradient];
		return colors ? ["interpolate", ["linear"], ["line-progress"], 0, colors[0], 0.5, colors[1], 1, colors[2]] : null;
	}

	function applyRouteAppearance(map, prefix, rawAppearance) {
		const appearance = normalizeAppearance(rawAppearance);
		if (map.getLayer(`${prefix}-casing`)) map.setPaintProperty(`${prefix}-casing`, "line-width", appearance.width + 4);
		if (map.getLayer(`${prefix}-line`)) {
			map.setPaintProperty(`${prefix}-line`, "line-color", appearance.color);
			map.setPaintProperty(`${prefix}-line`, "line-width", appearance.width);
			map.setPaintProperty(`${prefix}-line`, "line-dasharray", appearance.pattern === "dashed" ? [2, 1.5] : appearance.pattern === "dotted" ? [0, 1.5] : null);
			map.setPaintProperty(`${prefix}-line`, "line-gradient", gradientPaint(appearance));
		}
		if (map.getLayer(`${prefix}-direction`)) {
			map.setLayoutProperty(`${prefix}-direction`, "visibility", appearance.directionIcon === "none" ? "none" : "visible");
			map.setLayoutProperty(`${prefix}-direction`, "text-field", directionSymbol(appearance.directionIcon));
			map.setLayoutProperty(`${prefix}-direction`, "text-size", appearance.directionIcon === "chevron" ? 22 : 17);
		}
		return appearance;
	}

	function addDirectionalRouteLayers(map, source, prefix, rawAppearance) {
		const appearance = normalizeAppearance(rawAppearance);
		map.addLayer({
			id: `${prefix}-casing`, type: "line", source,
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": "#ffffff", "line-width": appearance.width + 4, "line-opacity": 0.88 },
		});
		map.addLayer({
			id: `${prefix}-line`, type: "line", source,
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": appearance.color, "line-width": appearance.width, "line-opacity": 0.98,
				...(appearance.pattern !== "solid" ? { "line-dasharray": appearance.pattern === "dashed" ? [2, 1.5] : [0, 1.5] } : {}),
				...(gradientPaint(appearance) ? { "line-gradient": gradientPaint(appearance) } : {}),
			},
		});
		map.addLayer({
			id: `${prefix}-direction`, type: "symbol", source,
			layout: {
				"symbol-placement": "line", "symbol-spacing": 115,
				"text-field": directionSymbol(appearance.directionIcon),
				"text-size": appearance.directionIcon === "chevron" ? 22 : 17,
				"text-rotation-alignment": "map", "text-pitch-alignment": "map",
				"text-keep-upright": false, "visibility": appearance.directionIcon === "none" ? "none" : "visible",
			},
			paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.82)", "text-halo-width": 1.6 },
		});
	}

	function decorateEndpointMarker(element, kind) {
		element.classList.add("route-endpoint-icon", `route-endpoint-icon--${kind}`);
		const svg = document.createElementNS(svgNS, "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("aria-hidden", "true");
		const icon = document.createElementNS(svgNS, "path");
		icon.setAttribute("d", kind === "start"
			? "M9 7.25 17 12l-8 4.75Z"
			: kind === "finish" ? "M7 4v16M8 5h9l-2.2 3L17 11H8"
				: "M18.5 8.5A7 7 0 1 0 19 15M18.5 8.5V4.8M18.5 8.5h-3.7");
		svg.append(icon);
		element.replaceChildren(svg);
	}

	function normalizeAnnotations(value) {
		const defaultGuides = [
			{ id: "social", color: "#2563eb", label: "Social" },
			{ id: "tempo", color: "#d97706", label: "Tempo" },
			{ id: "race", color: "#dc2626", label: "Hard" },
			{ id: "sprint", color: "#7c3aed", label: "Sprint" },
		];
		const defaults = () => ({
			version: 2,
			appearance: { ...defaultAppearance },
			guides: defaultGuides.map((guide) => ({ ...guide })),
			sections: [], markers: [],
		});
		if (!value || value.version !== 2 || !Array.isArray(value.guides) || !Array.isArray(value.sections) || !Array.isArray(value.markers)) {
			return defaults();
		}
		const guides = value.guides.slice(0, 12).filter((guide) => guide &&
			typeof guide.id === "string" && guide.id.length > 0 && guide.id.length <= 64 &&
			typeof guide.label === "string" && guide.label.trim().length > 0 && guide.label.trim().length <= 32 &&
			typeof guide.color === "string" && /^#[0-9a-f]{6}$/i.test(guide.color));
		for (const guide of defaultGuides) {
			const existing = guides.findIndex((candidate) => candidate.id === guide.id);
			if (existing >= 0) guides[existing] = { ...guide };
			else if (guides.length < 12) guides.push({ ...guide });
		}
		const sections = value.sections.slice(0, 30).filter((section) => section &&
			typeof section.id === "string" && section.id.length > 0 && section.id.length <= 64 &&
			typeof section.guideId === "string" && section.guideId.length > 0 && section.guideId.length <= 64 &&
			Number.isFinite(section.startM) && section.startM >= 0 && Number.isFinite(section.endM) && section.endM > section.startM &&
			(section.label === undefined || (typeof section.label === "string" && section.label.trim().length <= 80)));
		const markers = value.markers.slice(0, 50).filter((marker) => marker &&
			typeof marker.id === "string" && marker.id.length > 0 && marker.id.length <= 64 &&
			["REGROUP", "WATER", "CAUTION"].includes(marker.type) && Number.isFinite(marker.distanceM) && marker.distanceM >= 0 &&
			(marker.label === undefined || (typeof marker.label === "string" && marker.label.trim().length <= 80)));
		const surface = value.surface?.provider === "valhalla" && Array.isArray(value.surface.segments) ? value.surface : null;
		return { version: 2, appearance: normalizeAppearance(value.appearance), guides, sections, markers, ...(surface ? { surface } : {}) };
	}

	function routeGuide(annotations, guideID) {
		return annotations.guides.find((guide) => guide.id === guideID) ||
			{ id: guideID, color: "#6b7280", label: "Route section" };
	}

	function routeMarker(markerType) {
		return {
			REGROUP: { label: "Regroup", symbol: "R", color: "#7c3aed" },
			WATER: { label: "Water", symbol: "W", color: "#0284c7" },
			CAUTION: { label: "Caution", symbol: "!", color: "#dc2626" },
		}[markerType] || { label: "Route cue", symbol: "•", color: "#475569" };
	}

	function pointAtRouteDistance(rawPoints, targetM) {
		const points = rawPoints.map(normalizePoint);
		if (points.length === 0) return null;
		if (points.length === 1 || targetM <= 0) return points[0];
		let travelled = 0;
		for (let index = 1; index < points.length; index++) {
			const segmentM = distanceMeters(points[index - 1], points[index]);
			if (travelled + segmentM >= targetM) {
				const ratio = segmentM === 0 ? 0 : (targetM - travelled) / segmentM;
				return {
					lng: points[index - 1].lng + (points[index].lng - points[index - 1].lng) * ratio,
					lat: points[index - 1].lat + (points[index].lat - points[index - 1].lat) * ratio,
				};
			}
			travelled += segmentM;
		}
		return points[points.length - 1];
	}

	const routeDistanceIndexes = new WeakMap();
	function nearestRouteDistance(rawPoints, target) {
		let index = routeDistanceIndexes.get(rawPoints);
		if (!index) {
			const points = rawPoints.map(normalizePoint);
			const distances = [0];
			for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceMeters(points[i - 1], points[i]));
			index = { points, distances }; routeDistanceIndexes.set(rawPoints, index);
		}
		const { points, distances } = index;
		if (points.length < 2) return 0;
		let bestDistance = Infinity;
		let bestRouteM = 0;
		const longitudeScale = Math.cos(target.lat * Math.PI / 180);
		const longitudeDelta = (value) => ((value + 540) % 360) - 180;
		for (let index = 1; index < points.length; index++) {
			const start = points[index - 1];
			const end = points[index];
			const dx = longitudeDelta(end.lng - start.lng) * longitudeScale;
			const dy = end.lat - start.lat;
			const denominator = dx * dx + dy * dy;
			const ratio = denominator === 0 ? 0 : Math.max(0, Math.min(1,
				(longitudeDelta(target.lng - start.lng) * longitudeScale * dx + (target.lat - start.lat) * dy) / denominator));
			const offsetX = longitudeDelta(target.lng - start.lng) * longitudeScale - dx * ratio;
			const offsetY = target.lat - start.lat - dy * ratio;
			const distance = offsetX * offsetX + offsetY * offsetY;
			if (distance < bestDistance) {
				bestDistance = distance;
				bestRouteM = distances[index - 1] + (distances[index] - distances[index - 1]) * ratio;
			}
		}
		return Math.round(bestRouteM);
	}

	function routeSectionCoordinates(rawPoints, startM, endM) {
		const points = rawPoints.map(normalizePoint);
		const start = pointAtRouteDistance(rawPoints, startM);
		const end = pointAtRouteDistance(rawPoints, endM);
		if (!start || !end) return [];
		const result = [[start.lng, start.lat]];
		let travelled = 0;
		for (let index = 1; index < points.length; index++) {
			travelled += distanceMeters(points[index - 1], points[index]);
			if (travelled > startM && travelled < endM) result.push([points[index].lng, points[index].lat]);
		}
		result.push([end.lng, end.lat]);
		return result;
	}

	function addRouteAnnotations(map, rawPoints, rawAnnotations, prefix) {
		const annotations = normalizeAnnotations(rawAnnotations);
		const features = annotations.sections.flatMap((section) => {
			const coordinates = routeSectionCoordinates(rawPoints, section.startM, section.endM);
			if (coordinates.length < 2 || (coordinates.length === 2 && coordinates[0][0] === coordinates[1][0] && coordinates[0][1] === coordinates[1][1])) return [];
			return [{
				type: "Feature",
				properties: { color: routeGuide(annotations, section.guideId).color, label: section.label || "" },
				geometry: { type: "LineString", coordinates },
			}];
		});
		const sourceID = `${prefix}-guide`;
		const data = { type: "FeatureCollection", features };
		const existingSource = map.getSource(sourceID);
		if (existingSource) {
			existingSource.setData(data);
			return annotations;
		}
		if (features.length === 0) return annotations;
		map.addSource(sourceID, { type: "geojson", data });
		map.addLayer({
			id: `${sourceID}-casing`, type: "line", source: sourceID,
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": "#ffffff", "line-opacity": 0.94, "line-width": 9 },
		});
		map.addLayer({
			id: `${sourceID}-line`, type: "line", source: sourceID,
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": ["get", "color"], "line-width": 5 },
		});
		map.addLayer({
			id: `${sourceID}-labels`, type: "symbol", source: sourceID,
			filter: ["!=", ["get", "label"], ""],
			layout: { "symbol-placement": "line-center", "text-field": ["get", "label"], "text-size": 12, "text-offset": [0, -1.2], "text-keep-upright": true },
			paint: { "text-color": "#1f2937", "text-halo-color": "#ffffff", "text-halo-width": 1.25 },
		});
		return annotations;
	}

	const surfaceDefinitions = {
		gravel: { label: "Gravel", color: "#b45309" }, compacted: { label: "Compacted", color: "#a16207" },
		dirt: { label: "Dirt / path", color: "#7c3f27" }, paved: { label: "Paved", color: "#0284c7" },
		rough: { label: "Rough pavement", color: "#7c3aed" }, unknown: { label: "Unknown", color: "#737373" },
	};
	function renderRouteSurfaces(map, rawAnnotations, prefix, container, visible = true) {
		const report = rawAnnotations?.surface;
		const features = report && visible ? report.segments.filter((segment) => surfaceDefinitions[segment.kind] && Array.isArray(segment.geometry) && segment.geometry.length >= 2).map((segment) => ({ type: "Feature", properties: { color: surfaceDefinitions[segment.kind].color, kind: segment.kind }, geometry: { type: "LineString", coordinates: segment.geometry } })) : [];
		const sourceID = `${prefix}-surfaces`;
		const data = { type: "FeatureCollection", features };
		if (map.getSource(sourceID)) map.getSource(sourceID).setData(data);
		else map.addSource(sourceID, { type: "geojson", data });
		if (!map.getLayer(`${sourceID}-line`)) map.addLayer({ id: `${sourceID}-line`, type: "line", source: sourceID,
			layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 7, "line-opacity": 0.95 } }, map.getLayer(`${prefix}-direction`) ? `${prefix}-direction` : undefined);
		if (!container) return;
		container.replaceChildren();
		if (!report) { container.textContent = "Not checked yet."; return; }
		container.hidden = false;
		const title = document.createElement("strong"); title.textContent = "Mapped surface estimate"; container.append(title);
		for (const [kind, definition] of Object.entries(surfaceDefinitions)) {
			const meters = report.totals?.[kind] || 0; if (meters <= 0) continue;
			const row = document.createElement("div"); row.className = "route-surface-row";
			const label = document.createElement("span"); label.textContent = definition.label; label.style.setProperty("--surface-color", definition.color);
			const value = document.createElement("span"); value.textContent = `${(meters / 1000).toFixed(1)} km · ${Math.round(meters / report.totalMeters * 100)}%`;
			row.append(label, value); container.append(row);
		}
		const note = document.createElement("small");
		const checked = new Date(report.checkedAt);
		note.textContent = `Valhalla / OpenStreetMap estimate${Number.isNaN(checked.getTime()) ? "" : ` · Checked ${checked.toLocaleDateString()}`}`;
		container.append(note);
	}
	window.RetkiRouteVisuals = { addDirectionalRouteLayers, addRouteAnnotations, applyRouteAppearance, decorateEndpointMarker, enrichElevationFromTerrain, hasElevation, nearestRouteDistance, normalizeAnnotations, pointAtRouteDistance, renderElevationProfile, renderRouteSurfaces, routeGuide, routeMarker };
})();

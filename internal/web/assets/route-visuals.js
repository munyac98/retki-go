(() => {
	const svgNS = "http://www.w3.org/2000/svg";
	const defaultAppearance = { color: "#285b4d", width: 6, directionIcon: "arrow", pattern: "solid", gradient: "none" };

	function normalizePoint(point) {
		if (Array.isArray(point)) {
			return { lng: Number(point[0]), lat: Number(point[1]), elevation: point[2] == null ? null : Number(point[2]) };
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

	const profileCleanups = new WeakMap();
	let profileSequence = 0;

	function renderElevationProfile(container, rawPoints, elevationAvailable = true, onFocusPoint = null, options = {}) {
		if (!container) return;
		profileCleanups.get(container)?.();
		const points = rawPoints.map(normalizePoint);
		if (!elevationAvailable || points.length < 2 || points.some((point) => !Number.isFinite(point.elevation))) {
			container.hidden = true;
			container.replaceChildren();
			return;
		}

		let travelled = 0, minimum = Infinity, maximum = -Infinity, ascent = 0, descent = 0;
		const samples = points.map((point, index) => {
			if (index > 0) {
				travelled += distanceMeters(points[index - 1], point);
				const change = point.elevation - points[index - 1].elevation;
				ascent += Math.max(change, 0);
				descent += Math.max(-change, 0);
			}
			minimum = Math.min(minimum, point.elevation);
			maximum = Math.max(maximum, point.elevation);
			return { distance: travelled, elevation: point.elevation };
		});
		const total = Math.max(travelled, 1);
		const range = Math.max(maximum - minimum, 10);
		const lower = minimum - range * .08, upper = maximum + range * .12;
		const svgElement = (name, attributes = {}) => {
			const element = document.createElementNS(svgNS, name);
			for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
			return element;
		};
		const svg = svgElement("svg", { "aria-hidden": "true" });
		const gradientID = `elevation-fill-${++profileSequence}`;
		const definitions = svgElement("defs");
		const gradient = svgElement("linearGradient", { id: gradientID, x1: 0, y1: 0, x2: 0, y2: 1 });
		gradient.append(svgElement("stop", { offset: "0%", "stop-color": "#40947c", "stop-opacity": .28 }), svgElement("stop", { offset: "100%", "stop-color": "#40947c", "stop-opacity": .025 }));
		definitions.append(gradient);
		const grid = svgElement("g", { class: "elevation-profile__grid" });
		const fill = svgElement("path", { class: "elevation-profile__fill", fill: `url(#${gradientID})` });
		const stroke = svgElement("path", { class: "elevation-profile__line" });
		const cursor = svgElement("line", { class: "elevation-profile__cursor", visibility: "hidden" });
		const cursorPoint = svgElement("circle", { class: "elevation-profile__cursor-point", r: 4.5, visibility: "hidden" });
		const selection = svgElement("rect", { class: "elevation-profile__selection", visibility: "hidden", fill: "#0f766e", "fill-opacity": .15 });
		svg.append(definitions, grid, fill, selection, stroke, cursor, cursorPoint);
		const header = document.createElement("div");
		header.className = "elevation-profile__header";
		header.innerHTML = `<span class="elevation-profile__title">Elevation</span><span class="elevation-profile__totals"><span title="Total ascent" aria-label="Total ascent ${Math.round(ascent)} metres">↑ ${Math.round(ascent)} m</span><span title="Total descent" aria-label="Total descent ${Math.round(descent)} metres">↓ ${Math.round(descent)} m</span></span>`;
		const detail = document.createElement("span");
		detail.className = "elevation-profile__detail";
		detail.hidden = true;
		container.replaceChildren(header, svg, detail);
		container.setAttribute("aria-label", `Elevation profile from ${Math.round(minimum)} to ${Math.round(maximum)} metres over ${(travelled / 1000).toFixed(1)} kilometres. Use left and right arrows to explore.`);
		container.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight");
		container.tabIndex = 0;
		container.hidden = false;
		let width = 0, height = 0, plotOffset = 0, plotTop = 0, left = 48, right = 0, top = 8, bottom = 0;
		let selectedIndex = 0, focused = false;
		const plot = (sample) => ({ x: left + sample.distance / total * (right - left), y: bottom - (sample.elevation - lower) / (upper - lower) * (bottom - top) });

		function showSample(index, notify = true) {
			const nextIndex = Math.max(0, Math.min(samples.length - 1, index));
			if (notify && focused && nextIndex === selectedIndex) return;
			selectedIndex = nextIndex;
			focused = true;
			const sample = samples[selectedIndex], point = plot(sample);
			cursor.setAttribute("x1", point.x);
			cursor.setAttribute("x2", point.x);
			cursorPoint.setAttribute("cx", point.x);
			cursorPoint.setAttribute("cy", point.y);
			cursor.setAttribute("visibility", "visible");
			cursorPoint.setAttribute("visibility", "visible");
			detail.textContent = `${(sample.distance / 1000).toFixed(1)} km · ${Math.round(sample.elevation)} m`;
			detail.hidden = false;
			// Clamp by the actual tooltip width so both route endpoints stay readable.
			const half = detail.offsetWidth / 2 + 8;
			detail.style.left = `${plotOffset + Math.max(half, Math.min(width - half, point.x))}px`;
			const above = plotTop + point.y - detail.offsetHeight - 12;
			detail.style.top = `${above >= plotTop - 2 ? above : plotTop + point.y + 12}px`;
			if (notify) onFocusPoint?.(points[selectedIndex]);
		}

		function draw() {
			const bounds = svg.getBoundingClientRect();
			if (!bounds.width || !bounds.height) return;
			width = bounds.width; height = bounds.height;
			const containerBounds = container.getBoundingClientRect();
			plotOffset = bounds.left - containerBounds.left;
			plotTop = bounds.top - containerBounds.top;
			right = width - 16; bottom = height - 22;
			// One SVG unit per screen pixel keeps the position indicator circular.
			svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
			grid.replaceChildren();
			for (let tick = 0; tick < 3; tick++) {
				const elevation = minimum + (maximum - minimum) * tick / 2;
				const y = plot({ distance: 0, elevation }).y;
				grid.append(svgElement("line", { x1: left, x2: right, y1: y, y2: y }));
				// A flat route needs only one elevation label.
				if (tick === 0 || maximum - minimum >= 4) {
					const label = svgElement("text", { x: left - 9, y: y + 3, "text-anchor": "end" });
					label.textContent = `${Math.round(elevation)} m`; grid.append(label);
				}
			}
			const ticks = width < 500 ? 2 : 5;
			for (let tick = 0; tick <= ticks; tick++) {
				const x = left + tick / ticks * (right - left);
				const label = svgElement("text", { x, y: height - 4, "text-anchor": tick === 0 ? "start" : tick === ticks ? "end" : "middle" });
				label.textContent = `${(travelled * tick / ticks / 1000).toFixed(1)} km`; grid.append(label);
			}
			// Bound SVG complexity to screen resolution, retaining each pixel's peaks and valleys.
			let visible = samples;
			if (samples.length > width * 2) {
				const buckets = new Map();
				samples.forEach((sample, index) => {
					const column = Math.floor(plot(sample).x);
					const bucket = buckets.get(column);
					if (!bucket) buckets.set(column, [index, index]);
					else { if (sample.elevation < samples[bucket[0]].elevation) bucket[0] = index; if (sample.elevation > samples[bucket[1]].elevation) bucket[1] = index; }
				});
				const indices = new Set([0, ...Array.from(buckets.values()).flat(), samples.length - 1]);
				visible = Array.from(indices).sort((a, b) => a - b).map((index) => samples[index]);
			}
			const line = visible.map((sample, index) => { const point = plot(sample); return `${index ? "L" : "M"}${point.x.toFixed(1)},${point.y.toFixed(1)}`; }).join(" ");
			stroke.setAttribute("d", line);
			fill.setAttribute("d", `${line} L${right},${bottom} L${left},${bottom} Z`);
			cursor.setAttribute("y1", top); cursor.setAttribute("y2", bottom);
			if (focused) showSample(selectedIndex, false);
			if (selectionRange) paintSelection(...selectionRange);
		}
		function hideSample() {
			focused = false;
			cursor.setAttribute("visibility", "hidden");
			cursorPoint.setAttribute("visibility", "hidden");
			detail.hidden = true;
			onFocusPoint?.(null);
		}
		function pointerSample(event) {
			const bounds = svg.getBoundingClientRect();
			const target = Math.max(0, Math.min(1, (event.clientX - bounds.left - left) / (right - left))) * total;
			let low = 0, high = samples.length - 1;
			while (low < high) { const middle = (low + high) >>> 1; if (samples[middle].distance < target) low = middle + 1; else high = middle; }
			showSample(low > 0 && target - samples[low - 1].distance < samples[low].distance - target ? low - 1 : low);
		}
		const focus = () => showSample(selectedIndex);
		const keydown = (event) => {
			if (event.key === "Escape") { cancelDrag(); return; }
			if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			event.preventDefault(); showSample(selectedIndex + (event.key === "ArrowRight" ? 1 : -1));
		};
		let drag = null, selectionRange = null;
		const ratio = event => Math.max(0, Math.min(1, (event.clientX - svg.getBoundingClientRect().left - left) / (right - left)));
		const paintSelection = (start, end) => {
			selectionRange = [start, end];
			selection.setAttribute("x", left + Math.min(start, end) * (right - left));
			selection.setAttribute("width", Math.abs(end - start) * (right - left));
			selection.setAttribute("y", top); selection.setAttribute("height", bottom - top);
			selection.setAttribute("visibility", "visible");
		};
		const pointerDown = event => {
			pointerSample(event);
			if (!options.onSelectRange || event.button !== 0) return;
			drag = { start: ratio(event), x: event.clientX, id: event.pointerId };
			svg.setPointerCapture(event.pointerId);
		};
		const pointerMove = event => { pointerSample(event); if (drag) paintSelection(drag.start, ratio(event)); };
		const pointerUp = event => {
			if (!drag) return;
			const start = drag.start, end = ratio(event), moved = Math.abs(event.clientX - drag.x);
			drag = null;
			if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
			if (moved >= 4 && Math.abs(end - start) * total >= 1) options.onSelectRange(Math.min(start, end), Math.max(start, end));
			else { selectionRange = null; selection.setAttribute("visibility", "hidden"); }
		};
		const cancelDrag = () => { drag = null; selectionRange = null; selection.setAttribute("visibility", "hidden"); hideSample(); };
		if (options.onSelectRange) { svg.style.touchAction = "none"; svg.style.cursor = "crosshair"; }
		svg.addEventListener("pointermove", pointerMove);
		svg.addEventListener("pointerdown", pointerDown);
		svg.addEventListener("pointerup", pointerUp);
		svg.addEventListener("pointerleave", () => { if (!drag) hideSample(); });
		svg.addEventListener("pointercancel", cancelDrag);
		container.addEventListener("focus", focus);
		container.addEventListener("blur", hideSample);
		container.addEventListener("keydown", keydown);
		const observer = new ResizeObserver(draw);
		observer.observe(svg);
		draw();
		profileCleanups.set(container, () => {
			observer.disconnect();
			container.removeEventListener("focus", focus);
			container.removeEventListener("blur", hideSample);
			container.removeEventListener("keydown", keydown);
			hideSample();
			profileCleanups.delete(container);
		});
		return { setSelection(start, end) {
			if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end <= 1 && end > start) paintSelection(start, end);
			else { selectionRange = null; selection.setAttribute("visibility", "hidden"); }
		} };
	}

	async function enrichElevationFromTerrain(map, rawPoints, options = {}) {
		const points = rawPoints.map(normalizePoint);
		if (points.length < 2 || points.some((point) => !Number.isFinite(point.lng) || !Number.isFinite(point.lat))) return null;
		if (hasElevation(rawPoints)) return { points, elevationGain: elevationGain(points) };
		const signal = options.signal;
		const stride = Math.max(1, Math.ceil((points.length - 1) / 511));
		const samples = [];
		for (let index = 0; index < points.length; index += stride) samples.push(index);
		if (samples.at(-1) !== points.length - 1) samples.push(points.length - 1);
		const distances = [0];
		for (let index = 1; index < points.length; index++) distances.push(distances[index - 1] + distanceMeters(points[index - 1], points[index]));
		const deadline = Date.now() + 8000;
		do {
			if (signal?.aborted) return null;
			try {
				if (!map.getSource("retki-terrain-dem")) map.addSource("retki-terrain-dem", {
					type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14,
				});
				if (map.getTerrain()?.source !== "retki-terrain-dem") map.setTerrain({ source: "retki-terrain-dem", exaggeration: 1 });
				// Idle is not guaranteed with animated gradients. Query loaded terrain
				// on a bounded timer; null coverage must never become a flat profile.
				const measured = samples.map((index) => ({ index, elevation: map.queryTerrainElevation([points[index].lng, points[index].lat], { exaggerated: false }) }));
				if (measured.every((sample) => Number.isFinite(sample.elevation))) {
					const enriched = points.map((point) => ({ ...point }));
					for (let sampleIndex = 1; sampleIndex < measured.length; sampleIndex++) {
						const left = measured[sampleIndex - 1], right = measured[sampleIndex];
						const span = distances[right.index] - distances[left.index];
						for (let index = left.index; index <= right.index; index++) {
							if (Number.isFinite(enriched[index].elevation)) continue;
							const ratio = span > 0 ? (distances[index] - distances[left.index]) / span : 0;
							enriched[index].elevation = left.elevation + (right.elevation - left.elevation) * ratio;
						}
					}
					return { points: enriched, elevationGain: elevationGain(enriched) };
				}
			} catch { /* Styles can be replaced while terrain is loading. */ }
			await new Promise((resolve) => {
				const done = () => { window.clearTimeout(timer); signal?.removeEventListener("abort", done); resolve(); };
				const timer = window.setTimeout(done, 250);
				signal?.addEventListener("abort", done, { once: true });
			});
		} while (Date.now() < deadline);
		return null;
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
		return { chevron: "›", arrow: "→", triangle: "▸" }[icon] || "";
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
			map.setLayoutProperty(`${prefix}-direction`, "text-size", 14);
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
				"symbol-placement": "line", "symbol-spacing": 160,
				"text-field": directionSymbol(appearance.directionIcon),
				"text-size": 14,
				"text-rotation-alignment": "map", "text-pitch-alignment": "map",
				"text-keep-upright": false, "visibility": appearance.directionIcon === "none" ? "none" : "visible",
			},
			paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0)", "text-halo-width": 0 },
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

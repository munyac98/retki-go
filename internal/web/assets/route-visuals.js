(() => {
	const svgNS = "http://www.w3.org/2000/svg";

	function normalizePoint(point) {
		if (Array.isArray(point)) {
			return { lng: Number(point[0]), lat: Number(point[1]), elevation: point.length > 2 ? Number(point[2]) : null };
		}
		return { lng: Number(point.lng), lat: Number(point.lat), elevation: Number(point.elevation ?? 0) };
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
		cursor.hidden = true;
		const cursorPoint = document.createElementNS(svgNS, "circle");
		cursorPoint.setAttribute("class", "elevation-profile__cursor-point");
		cursorPoint.setAttribute("r", "5");
		cursorPoint.hidden = true;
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
			cursor.hidden = false;
			cursorPoint.hidden = false;
			detail.textContent = `${(sample.distance / 1000).toFixed(1)} km · ${Math.round(sample.elevation)} m`;
			detail.style.left = `${point.x / width * 100}%`;
			detail.hidden = false;
			onFocusPoint?.(points[selectedIndex]);
		}

		function hideSample() {
			cursor.hidden = true;
			cursorPoint.hidden = true;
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

	function addDirectionalRouteLayers(map, source, prefix, color = "#285b4d") {
		map.addLayer({
			id: `${prefix}-line`, type: "line", source,
			layout: { "line-cap": "round", "line-join": "round" },
			paint: { "line-color": color, "line-width": 6, "line-opacity": 0.95 },
		});
		map.addLayer({
			id: `${prefix}-direction`, type: "symbol", source,
			layout: {
				"symbol-placement": "line", "symbol-spacing": 90,
				"text-field": "›", "text-size": 20,
				"text-rotation-alignment": "map", "text-pitch-alignment": "map",
				"text-keep-upright": false,
			},
			paint: { "text-color": "#ffffff", "text-halo-color": color, "text-halo-width": 1 },
		});
	}

	window.RetkiRouteVisuals = { addDirectionalRouteLayers, renderElevationProfile };
})();

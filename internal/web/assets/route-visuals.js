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

	function renderElevationProfile(container, rawPoints, elevationAvailable = true) {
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
		svg.append(fill, stroke);

		const labels = document.createElement("div");
		labels.className = "elevation-profile__labels";
		labels.innerHTML = `<span>${Math.round(maximum)} m</span><strong>Elevation profile</strong><span>${(total / 1000).toFixed(1)} km</span>`;
		container.replaceChildren(svg, labels);
		container.setAttribute("aria-label", `Elevation profile from ${Math.round(minimum)} to ${Math.round(maximum)} metres over ${(total / 1000).toFixed(1)} kilometres`);
		container.hidden = false;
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

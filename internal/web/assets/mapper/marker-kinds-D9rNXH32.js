//#region internal/web/assets/route-visuals.js
(() => {
	let e = "http://www.w3.org/2000/svg", t = {
		color: "#285b4d",
		width: 6,
		directionIcon: "arrow",
		pattern: "solid",
		gradient: "none"
	};
	function n(e) {
		return Array.isArray(e) ? {
			lng: Number(e[0]),
			lat: Number(e[1]),
			elevation: e.length > 2 ? Number(e[2]) : null
		} : {
			lng: Number(e.lng),
			lat: Number(e.lat),
			elevation: e.elevation == null ? null : Number(e.elevation)
		};
	}
	function r(e) {
		return e.length >= 2 && e.map(n).every((e) => Number.isFinite(e.elevation));
	}
	function i(e, t) {
		let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
		return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}
	let a = /* @__PURE__ */ new WeakMap(), o = 0;
	function s(t, r, s = !0, c = null) {
		if (!t) return;
		a.get(t)?.();
		let l = r.map(n);
		if (!s || l.length < 2 || l.some((e) => !Number.isFinite(e.elevation))) {
			t.hidden = !0, t.replaceChildren();
			return;
		}
		let u = 0, d = Infinity, f = -Infinity, p = 0, m = 0, h = l.map((e, t) => {
			if (t > 0) {
				u += i(l[t - 1], e);
				let n = e.elevation - l[t - 1].elevation;
				p += Math.max(n, 0), m += Math.max(-n, 0);
			}
			return d = Math.min(d, e.elevation), f = Math.max(f, e.elevation), {
				distance: u,
				elevation: e.elevation
			};
		}), g = Math.max(u, 1), _ = Math.max(f - d, 10), v = d - _ * .08, y = f + _ * .12, b = (t, n = {}) => {
			let r = document.createElementNS(e, t);
			for (let [e, t] of Object.entries(n)) r.setAttribute(e, String(t));
			return r;
		}, x = b("svg", { "aria-hidden": "true" }), S = `elevation-fill-${++o}`, C = b("defs"), w = b("linearGradient", {
			id: S,
			x1: 0,
			y1: 0,
			x2: 0,
			y2: 1
		});
		w.append(b("stop", {
			offset: "0%",
			"stop-color": "#40947c",
			"stop-opacity": .28
		}), b("stop", {
			offset: "100%",
			"stop-color": "#40947c",
			"stop-opacity": .025
		})), C.append(w);
		let T = b("g", { class: "elevation-profile__grid" }), ee = b("path", {
			class: "elevation-profile__fill",
			fill: `url(#${S})`
		}), te = b("path", { class: "elevation-profile__line" }), E = b("line", {
			class: "elevation-profile__cursor",
			visibility: "hidden"
		}), D = b("circle", {
			class: "elevation-profile__cursor-point",
			r: 4.5,
			visibility: "hidden"
		});
		x.append(C, T, ee, te, E, D);
		let O = document.createElement("div");
		O.className = "elevation-profile__header", O.innerHTML = `<span class="elevation-profile__title">Elevation</span><span class="elevation-profile__totals"><span title="Total ascent" aria-label="Total ascent ${Math.round(p)} metres">↑ ${Math.round(p)} m</span><span title="Total descent" aria-label="Total descent ${Math.round(m)} metres">↓ ${Math.round(m)} m</span></span>`;
		let k = document.createElement("span");
		k.className = "elevation-profile__detail", k.hidden = !0, t.replaceChildren(O, x, k), t.setAttribute("aria-label", `Elevation profile from ${Math.round(d)} to ${Math.round(f)} metres over ${(u / 1e3).toFixed(1)} kilometres. Use left and right arrows to explore.`), t.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight"), t.tabIndex = 0, t.hidden = !1;
		let A = 0, ne = 0, j = 0, M = 0, N = 0, P = 0, F = 0, re = !1, ie = (e) => ({
			x: 48 + e.distance / g * (N - 48),
			y: P - (e.elevation - v) / (y - v) * (P - 8)
		});
		function ae(e, t = !0) {
			let n = Math.max(0, Math.min(h.length - 1, e));
			if (t && re && n === F) return;
			F = n, re = !0;
			let r = h[F], i = ie(r);
			E.setAttribute("x1", i.x), E.setAttribute("x2", i.x), D.setAttribute("cx", i.x), D.setAttribute("cy", i.y), E.setAttribute("visibility", "visible"), D.setAttribute("visibility", "visible"), k.textContent = `${(r.distance / 1e3).toFixed(1)} km · ${Math.round(r.elevation)} m`, k.hidden = !1;
			let a = k.offsetWidth / 2 + 8;
			k.style.left = `${j + Math.max(a, Math.min(A - a, i.x))}px`;
			let o = M + i.y - k.offsetHeight - 12;
			k.style.top = `${o >= M - 2 ? o : M + i.y + 12}px`, t && c?.(l[F]);
		}
		function I() {
			let e = x.getBoundingClientRect();
			if (!e.width || !e.height) return;
			A = e.width, ne = e.height;
			let n = t.getBoundingClientRect();
			j = e.left - n.left, M = e.top - n.top, N = A - 16, P = ne - 22, x.setAttribute("viewBox", `0 0 ${A} ${ne}`), T.replaceChildren();
			for (let e = 0; e < 3; e++) {
				let t = d + (f - d) * e / 2, n = ie({
					distance: 0,
					elevation: t
				}).y;
				if (T.append(b("line", {
					x1: 48,
					x2: N,
					y1: n,
					y2: n
				})), e === 0 || f - d >= 4) {
					let e = b("text", {
						x: 39,
						y: n + 3,
						"text-anchor": "end"
					});
					e.textContent = `${Math.round(t)} m`, T.append(e);
				}
			}
			let r = A < 500 ? 2 : 5;
			for (let e = 0; e <= r; e++) {
				let t = 48 + e / r * (N - 48), n = b("text", {
					x: t,
					y: ne - 4,
					"text-anchor": e === 0 ? "start" : e === r ? "end" : "middle"
				});
				n.textContent = `${(u * e / r / 1e3).toFixed(1)} km`, T.append(n);
			}
			let i = h;
			if (h.length > A * 2) {
				let e = /* @__PURE__ */ new Map();
				h.forEach((t, n) => {
					let r = Math.floor(ie(t).x), i = e.get(r);
					i ? (t.elevation < h[i[0]].elevation && (i[0] = n), t.elevation > h[i[1]].elevation && (i[1] = n)) : e.set(r, [n, n]);
				});
				let t = /* @__PURE__ */ new Set([
					0,
					...Array.from(e.values()).flat(),
					h.length - 1
				]);
				i = Array.from(t).sort((e, t) => e - t).map((e) => h[e]);
			}
			let a = i.map((e, t) => {
				let n = ie(e);
				return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
			}).join(" ");
			te.setAttribute("d", a), ee.setAttribute("d", `${a} L${N},${P} L48,${P} Z`), E.setAttribute("y1", 8), E.setAttribute("y2", P), re && ae(F, !1);
		}
		function L() {
			re = !1, E.setAttribute("visibility", "hidden"), D.setAttribute("visibility", "hidden"), k.hidden = !0, c?.(null);
		}
		function oe(e) {
			let t = x.getBoundingClientRect(), n = Math.max(0, Math.min(1, (e.clientX - t.left - 48) / (N - 48))) * g, r = 0, i = h.length - 1;
			for (; r < i;) {
				let e = r + i >>> 1;
				h[e].distance < n ? r = e + 1 : i = e;
			}
			ae(r > 0 && n - h[r - 1].distance < h[r].distance - n ? r - 1 : r);
		}
		let R = () => ae(F), se = (e) => {
			(e.key === "ArrowLeft" || e.key === "ArrowRight") && (e.preventDefault(), ae(F + (e.key === "ArrowRight" ? 1 : -1)));
		};
		x.addEventListener("pointermove", oe), x.addEventListener("pointerdown", oe), x.addEventListener("pointerleave", L), x.addEventListener("pointercancel", L), t.addEventListener("focus", R), t.addEventListener("blur", L), t.addEventListener("keydown", se);
		let ce = new ResizeObserver(I);
		ce.observe(x), I(), a.set(t, () => {
			ce.disconnect(), t.removeEventListener("focus", R), t.removeEventListener("blur", L), t.removeEventListener("keydown", se), L(), a.delete(t);
		});
	}
	async function c(e, t) {
		let i = t.map(n);
		if (i.length < 2 || i.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
		if (r(t)) return {
			points: i,
			elevationGain: l(i)
		};
		try {
			e.getSource("retki-terrain-dem") || (e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})), await new Promise((t) => {
				let n = window.setTimeout(t, 8e3);
				e.once("idle", () => {
					window.clearTimeout(n), t();
				});
			});
			let t = Math.max(1, Math.ceil((i.length - 1) / 511)), n = [];
			for (let e = 0; e < i.length; e += t) n.push(e);
			n[n.length - 1] !== i.length - 1 && n.push(i.length - 1);
			let r = n.flatMap((t) => {
				let n = e.queryTerrainElevation([i[t].lng, i[t].lat], { exaggerated: !1 });
				return Number.isFinite(n) ? [{
					index: t,
					elevation: n
				}] : [];
			});
			if (r.length < 2) return null;
			let a = i.map((e) => ({ ...e }));
			for (let e = 1; e < r.length; e++) {
				let t = r[e - 1], n = r[e];
				for (let e = t.index; e <= n.index; e++) {
					let r = n.index === t.index ? 0 : (e - t.index) / (n.index - t.index);
					a[e].elevation = t.elevation + (n.elevation - t.elevation) * r;
				}
			}
			for (let e = 0; e < r[0].index; e++) a[e].elevation = r[0].elevation;
			for (let e = r[r.length - 1].index; e < a.length; e++) a[e].elevation = r[r.length - 1].elevation;
			return {
				points: a,
				elevationGain: l(a)
			};
		} catch {
			return null;
		}
	}
	function l(e) {
		let t = 0, n = e[0]?.elevation || 0;
		for (let r = 1; r < e.length; r++) {
			let i = e[r].elevation - n;
			i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
		}
		return Math.round(t);
	}
	function u(e) {
		let n = e && typeof e == "object" ? e : {};
		return {
			pattern: [
				"solid",
				"dashed",
				"dotted"
			].includes(n.pattern) ? n.pattern : "solid",
			gradient: [
				"sunset",
				"ocean",
				"forest"
			].includes(n.gradient) ? n.gradient : "none",
			color: typeof n.color == "string" && /^#[0-9a-f]{6}$/i.test(n.color) ? n.color : t.color,
			width: [
				3,
				4,
				5,
				6,
				7,
				8,
				9
			].includes(Number(n.width)) ? Number(n.width) : t.width,
			directionIcon: [
				"chevron",
				"arrow",
				"triangle",
				"none"
			].includes(n.directionIcon) ? n.directionIcon : t.directionIcon
		};
	}
	function d(e) {
		return {
			chevron: "›",
			arrow: "→",
			triangle: "▸"
		}[e] || "";
	}
	function f(e) {
		let t = {
			sunset: [
				"#7c3aed",
				"#db2777",
				"#f97316"
			],
			ocean: [
				"#0f766e",
				"#0284c7",
				"#312e81"
			],
			forest: [
				"#14532d",
				"#16a34a",
				"#a3e635"
			]
		}[e.gradient];
		return t ? [
			"interpolate",
			["linear"],
			["line-progress"],
			0,
			t[0],
			.5,
			t[1],
			1,
			t[2]
		] : null;
	}
	function p(e, t, n) {
		let r = u(n);
		return e.getLayer(`${t}-casing`) && e.setPaintProperty(`${t}-casing`, "line-width", r.width + 4), e.getLayer(`${t}-line`) && (e.setPaintProperty(`${t}-line`, "line-color", r.color), e.setPaintProperty(`${t}-line`, "line-width", r.width), e.setPaintProperty(`${t}-line`, "line-dasharray", r.pattern === "dashed" ? [2, 1.5] : r.pattern === "dotted" ? [0, 1.5] : null), e.setPaintProperty(`${t}-line`, "line-gradient", f(r))), e.getLayer(`${t}-direction`) && (e.setLayoutProperty(`${t}-direction`, "visibility", r.directionIcon === "none" ? "none" : "visible"), e.setLayoutProperty(`${t}-direction`, "text-field", d(r.directionIcon)), e.setLayoutProperty(`${t}-direction`, "text-size", 14)), r;
	}
	function m(e, t, n, r) {
		let i = u(r);
		e.addLayer({
			id: `${n}-casing`,
			type: "line",
			source: t,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#ffffff",
				"line-width": i.width + 4,
				"line-opacity": .88
			}
		}), e.addLayer({
			id: `${n}-line`,
			type: "line",
			source: t,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": i.color,
				"line-width": i.width,
				"line-opacity": .98,
				...i.pattern === "solid" ? {} : { "line-dasharray": i.pattern === "dashed" ? [2, 1.5] : [0, 1.5] },
				...f(i) ? { "line-gradient": f(i) } : {}
			}
		}), e.addLayer({
			id: `${n}-direction`,
			type: "symbol",
			source: t,
			layout: {
				"symbol-placement": "line",
				"symbol-spacing": 160,
				"text-field": d(i.directionIcon),
				"text-size": 14,
				"text-rotation-alignment": "map",
				"text-pitch-alignment": "map",
				"text-keep-upright": !1,
				visibility: i.directionIcon === "none" ? "none" : "visible"
			},
			paint: {
				"text-color": "#ffffff",
				"text-halo-color": "rgba(0,0,0,0)",
				"text-halo-width": 0
			}
		});
	}
	function h(t, n) {
		t.classList.add("route-endpoint-icon", `route-endpoint-icon--${n}`);
		let r = document.createElementNS(e, "svg");
		r.setAttribute("viewBox", "0 0 24 24"), r.setAttribute("aria-hidden", "true");
		let i = document.createElementNS(e, "path");
		i.setAttribute("d", n === "start" ? "M9 7.25 17 12l-8 4.75Z" : n === "finish" ? "M7 4v16M8 5h9l-2.2 3L17 11H8" : "M18.5 8.5A7 7 0 1 0 19 15M18.5 8.5V4.8M18.5 8.5h-3.7"), r.append(i), t.replaceChildren(r);
	}
	function g(e) {
		let n = [
			{
				id: "social",
				color: "#2563eb",
				label: "Social"
			},
			{
				id: "tempo",
				color: "#d97706",
				label: "Tempo"
			},
			{
				id: "race",
				color: "#dc2626",
				label: "Hard"
			},
			{
				id: "sprint",
				color: "#7c3aed",
				label: "Sprint"
			}
		], r = () => ({
			version: 2,
			appearance: { ...t },
			guides: n.map((e) => ({ ...e })),
			sections: [],
			markers: []
		});
		if (!e || e.version !== 2 || !Array.isArray(e.guides) || !Array.isArray(e.sections) || !Array.isArray(e.markers)) return r();
		let i = e.guides.slice(0, 12).filter((e) => e && typeof e.id == "string" && e.id.length > 0 && e.id.length <= 64 && typeof e.label == "string" && e.label.trim().length > 0 && e.label.trim().length <= 32 && typeof e.color == "string" && /^#[0-9a-f]{6}$/i.test(e.color));
		for (let e of n) {
			let t = i.findIndex((t) => t.id === e.id);
			t >= 0 ? i[t] = { ...e } : i.length < 12 && i.push({ ...e });
		}
		let a = e.sections.slice(0, 30).filter((e) => e && typeof e.id == "string" && e.id.length > 0 && e.id.length <= 64 && typeof e.guideId == "string" && e.guideId.length > 0 && e.guideId.length <= 64 && Number.isFinite(e.startM) && e.startM >= 0 && Number.isFinite(e.endM) && e.endM > e.startM && (e.label === void 0 || typeof e.label == "string" && e.label.trim().length <= 80)), o = e.markers.slice(0, 50).filter((e) => e && typeof e.id == "string" && e.id.length > 0 && e.id.length <= 64 && [
			"REGROUP",
			"WATER",
			"CAUTION"
		].includes(e.type) && Number.isFinite(e.distanceM) && e.distanceM >= 0 && (e.label === void 0 || typeof e.label == "string" && e.label.trim().length <= 80)), s = e.surface?.provider === "valhalla" && Array.isArray(e.surface.segments) ? e.surface : null;
		return {
			version: 2,
			appearance: u(e.appearance),
			guides: i,
			sections: a,
			markers: o,
			...s ? { surface: s } : {}
		};
	}
	function _(e, t) {
		return e.guides.find((e) => e.id === t) || {
			id: t,
			color: "#6b7280",
			label: "Route section"
		};
	}
	function v(e) {
		return {
			REGROUP: {
				label: "Regroup",
				symbol: "R",
				color: "#7c3aed"
			},
			WATER: {
				label: "Water",
				symbol: "W",
				color: "#0284c7"
			},
			CAUTION: {
				label: "Caution",
				symbol: "!",
				color: "#dc2626"
			}
		}[e] || {
			label: "Route cue",
			symbol: "•",
			color: "#475569"
		};
	}
	function y(e, t) {
		let r = e.map(n);
		if (r.length === 0) return null;
		if (r.length === 1 || t <= 0) return r[0];
		let a = 0;
		for (let e = 1; e < r.length; e++) {
			let n = i(r[e - 1], r[e]);
			if (a + n >= t) {
				let i = n === 0 ? 0 : (t - a) / n;
				return {
					lng: r[e - 1].lng + (r[e].lng - r[e - 1].lng) * i,
					lat: r[e - 1].lat + (r[e].lat - r[e - 1].lat) * i
				};
			}
			a += n;
		}
		return r[r.length - 1];
	}
	let b = /* @__PURE__ */ new WeakMap();
	function x(e, t) {
		let r = b.get(e);
		if (!r) {
			let t = e.map(n), a = [0];
			for (let e = 1; e < t.length; e++) a.push(a[e - 1] + i(t[e - 1], t[e]));
			r = {
				points: t,
				distances: a
			}, b.set(e, r);
		}
		let { points: a, distances: o } = r;
		if (a.length < 2) return 0;
		let s = Infinity, c = 0, l = Math.cos(t.lat * Math.PI / 180), u = (e) => (e + 540) % 360 - 180;
		for (let e = 1; e < a.length; e++) {
			let n = a[e - 1], r = a[e], i = u(r.lng - n.lng) * l, d = r.lat - n.lat, f = i * i + d * d, p = f === 0 ? 0 : Math.max(0, Math.min(1, (u(t.lng - n.lng) * l * i + (t.lat - n.lat) * d) / f)), m = u(t.lng - n.lng) * l - i * p, h = t.lat - n.lat - d * p, g = m * m + h * h;
			g < s && (s = g, c = o[e - 1] + (o[e] - o[e - 1]) * p);
		}
		return Math.round(c);
	}
	function S(e, t, r) {
		let a = e.map(n), o = y(e, t), s = y(e, r);
		if (!o || !s) return [];
		let c = [[o.lng, o.lat]], l = 0;
		for (let e = 1; e < a.length; e++) l += i(a[e - 1], a[e]), l > t && l < r && c.push([a[e].lng, a[e].lat]);
		return c.push([s.lng, s.lat]), c;
	}
	function C(e, t, n, r) {
		let i = g(n), a = i.sections.flatMap((e) => {
			let n = S(t, e.startM, e.endM);
			return n.length < 2 || n.length === 2 && n[0][0] === n[1][0] && n[0][1] === n[1][1] ? [] : [{
				type: "Feature",
				properties: {
					color: _(i, e.guideId).color,
					label: e.label || ""
				},
				geometry: {
					type: "LineString",
					coordinates: n
				}
			}];
		}), o = `${r}-guide`, s = {
			type: "FeatureCollection",
			features: a
		}, c = e.getSource(o);
		return c ? (c.setData(s), i) : (a.length === 0 || (e.addSource(o, {
			type: "geojson",
			data: s
		}), e.addLayer({
			id: `${o}-casing`,
			type: "line",
			source: o,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#ffffff",
				"line-opacity": .94,
				"line-width": 9
			}
		}), e.addLayer({
			id: `${o}-line`,
			type: "line",
			source: o,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-width": 5
			}
		}), e.addLayer({
			id: `${o}-labels`,
			type: "symbol",
			source: o,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 12,
				"text-offset": [0, -1.2],
				"text-keep-upright": !0
			},
			paint: {
				"text-color": "#1f2937",
				"text-halo-color": "#ffffff",
				"text-halo-width": 1.25
			}
		})), i);
	}
	let w = {
		gravel: {
			label: "Gravel",
			color: "#b45309"
		},
		compacted: {
			label: "Compacted",
			color: "#a16207"
		},
		dirt: {
			label: "Dirt / path",
			color: "#7c3f27"
		},
		paved: {
			label: "Paved",
			color: "#0284c7"
		},
		rough: {
			label: "Rough pavement",
			color: "#7c3aed"
		},
		unknown: {
			label: "Unknown",
			color: "#737373"
		}
	};
	function T(e, t, n, r, i = !0) {
		let a = t?.surface, o = a && i ? a.segments.filter((e) => w[e.kind] && Array.isArray(e.geometry) && e.geometry.length >= 2).map((e) => ({
			type: "Feature",
			properties: {
				color: w[e.kind].color,
				kind: e.kind
			},
			geometry: {
				type: "LineString",
				coordinates: e.geometry
			}
		})) : [], s = `${n}-surfaces`, c = {
			type: "FeatureCollection",
			features: o
		};
		if (e.getSource(s) ? e.getSource(s).setData(c) : e.addSource(s, {
			type: "geojson",
			data: c
		}), e.getLayer(`${s}-line`) || e.addLayer({
			id: `${s}-line`,
			type: "line",
			source: s,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-width": 7,
				"line-opacity": .95
			}
		}, e.getLayer(`${n}-direction`) ? `${n}-direction` : void 0), !r) return;
		if (r.replaceChildren(), !a) {
			r.textContent = "Not checked yet.";
			return;
		}
		r.hidden = !1;
		let l = document.createElement("strong");
		l.textContent = "Mapped surface estimate", r.append(l);
		for (let [e, t] of Object.entries(w)) {
			let n = a.totals?.[e] || 0;
			if (n <= 0) continue;
			let i = document.createElement("div");
			i.className = "route-surface-row";
			let o = document.createElement("span");
			o.textContent = t.label, o.style.setProperty("--surface-color", t.color);
			let s = document.createElement("span");
			s.textContent = `${(n / 1e3).toFixed(1)} km · ${Math.round(n / a.totalMeters * 100)}%`, i.append(o, s), r.append(i);
		}
		let u = document.createElement("small"), d = new Date(a.checkedAt);
		u.textContent = `Valhalla / OpenStreetMap estimate${Number.isNaN(d.getTime()) ? "" : ` · Checked ${d.toLocaleDateString()}`}`, r.append(u);
	}
	window.RetkiRouteVisuals = {
		addDirectionalRouteLayers: m,
		addRouteAnnotations: C,
		applyRouteAppearance: p,
		decorateEndpointMarker: h,
		enrichElevationFromTerrain: c,
		hasElevation: r,
		nearestRouteDistance: x,
		normalizeAnnotations: g,
		pointAtRouteDistance: y,
		renderElevationProfile: s,
		renderRouteSurfaces: T,
		routeGuide: _,
		routeMarker: v
	};
})();
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-contributions.ts
var e = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	values() {
		return [...this.#e.values()];
	}
	register(e) {
		let t = e.id.trim();
		if (!t) throw Error("A Map GL contribution needs an id.");
		if (this.#e.has(t)) throw Error(`Map GL contribution ${t} is already registered.`);
		let n = {
			...e,
			id: t
		};
		return this.#e.set(t, n), this.#n({
			type: "set",
			contribution: n
		}), () => {
			this.#e.get(t) === n && (this.#e.delete(t), this.#n({
				type: "remove",
				id: t
			}));
		};
	}
	subscribe(e) {
		return this.#t.add(e), () => this.#t.delete(e);
	}
	#n(e) {
		for (let t of this.#t) t(e);
	}
};
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-line-style.ts
function t(e, t = 0) {
	let n = e.gradient?.filter(({ offset: e }) => e >= 0 && e <= 1).toSorted((e, t) => e.offset - t.offset);
	return !n || n.length < 2 ? ["literal", e.color ?? "#2563eb"] : [
		"interpolate",
		["linear"],
		[
			"%",
			[
				"+",
				[
					"*",
					["line-progress"],
					e.gradientAnimation?.enabled === !0 ? 1 : Math.max(1, Math.min(64, Math.round(e.gradientRepeat ?? 8)))
				],
				t
			],
			1
		],
		...n.flatMap(({ offset: e, color: t }) => [e, t])
	];
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/variant.ts
function n(e, t) {
	return !t || !e.traversal ? [...e.path?.segments ?? []] : e.traversal.flatMap(({ segmentId: e, direction: n }) => {
		let r = t.segments.find(({ id: t }) => t === e);
		return r ? n === "forward" ? [r] : [{
			...r,
			startWaypointId: r.endWaypointId,
			endWaypointId: r.startWaypointId,
			geometry: {
				type: "LineString",
				coordinates: [...r.geometry.coordinates].reverse()
			},
			...r.elevations ? { elevations: [...r.elevations].reverse() } : {}
		}] : [];
	});
}
function r(e, t) {
	let r = [];
	for (let i of n(e, t)) {
		let e = i.geometry.coordinates;
		if (e.length < 2) continue;
		let t = r.at(-1), n = t?.at(-1), a = e[0];
		t && n && a && n.latitude === a.latitude && n.longitude === a.longitude ? t.push(...e.slice(1)) : r.push([...e]);
	}
	return r.map((e) => ({
		type: "LineString",
		coordinates: e
	}));
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/variant-migration.ts
function i(e) {
	let t = a(e);
	if (!t.variants?.length) return t;
	let n = t.variants.map((e) => {
		let n = e.style ? {
			width: t.style.width,
			direction: t.style.direction,
			...e.style
		} : { ...t.style };
		return e.style?.color === void 0 && e.color && (n.color = e.color), {
			...e,
			style: n,
			color: n.color
		};
	}), r = n.find(({ id: e }) => e === t.activeVariantId);
	return {
		...t,
		variants: n,
		style: r?.style ?? t.style
	};
}
function a(e) {
	let t = e.variants ?? [];
	if (t.length === 0 || e.variantNetwork && t.every(({ path: e }) => !e)) return e;
	let r = [...e.variantNetwork?.waypoints ?? []], i = [...e.variantNetwork?.segments ?? []], a = t.map((e) => o(e, r, i)), s = {
		waypoints: r,
		segments: i
	}, c = a.find(({ id: t }) => t === e.activeVariantId), l = {
		...e,
		variants: a,
		variantNetwork: s
	};
	return c ? {
		...l,
		closed: c.closed ?? !1,
		geometryLocked: c.geometryLocked ?? !1,
		waypoints: (c.waypointIds ?? []).flatMap((e) => {
			let t = r.find((t) => t.id === e);
			return t ? [t] : [];
		}),
		segments: n(c, s),
		sections: c.sections ?? [],
		markers: c.markers ?? []
	} : l;
}
function o(e, t, n) {
	if (!e.path) return e;
	let r = /* @__PURE__ */ new Map();
	for (let n of e.path.waypoints) {
		let i = s(n, t, e.id, c);
		r.set(n.id, i), t.some((e) => e.id === i) || t.push({
			...n,
			id: i
		});
	}
	let i = /* @__PURE__ */ new Map();
	for (let t of e.path.segments) {
		let a = {
			...t,
			startWaypointId: r.get(t.startWaypointId) ?? t.startWaypointId,
			endWaypointId: r.get(t.endWaypointId) ?? t.endWaypointId
		}, o = s(a, n, e.id, l);
		i.set(t.id, o), n.some((e) => e.id === o) || n.push({
			...a,
			id: o
		});
	}
	return {
		id: e.id,
		name: e.name,
		...e.style ? { style: e.style } : {},
		...e.sourceVariantId ? { sourceVariantId: e.sourceVariantId } : {},
		...e.color === void 0 ? {} : { color: e.color },
		waypointIds: e.path.waypoints.map(({ id: e }) => r.get(e) ?? e),
		traversal: e.path.segments.map(({ id: e }) => ({
			segmentId: i.get(e) ?? e,
			direction: "forward"
		})),
		closed: e.path.closed,
		geometryLocked: e.path.geometryLocked,
		sections: e.path.sections.map((e) => ({
			...e,
			start: {
				...e.start,
				segmentId: i.get(e.start.segmentId) ?? e.start.segmentId
			},
			end: {
				...e.end,
				segmentId: i.get(e.end.segmentId) ?? e.end.segmentId
			}
		})),
		markers: e.path.markers.map((e) => ({
			...e,
			anchor: {
				...e.anchor,
				segmentId: i.get(e.anchor.segmentId) ?? e.anchor.segmentId
			}
		}))
	};
}
function s(e, t, n, r) {
	let i = t.find(({ id: t }) => t === e.id);
	if (!i || r(i, e)) return e.id;
	let a = `${n}:${e.id}`, o = 2;
	for (; t.some(({ id: e }) => e === a);) a = `${n}:${e.id}:${o++}`;
	return a;
}
function c(e, t) {
	return e.coordinate.latitude === t.coordinate.latitude && e.coordinate.longitude === t.coordinate.longitude && e.name === t.name;
}
function l(e, t) {
	return e.startWaypointId === t.startWaypointId && e.endWaypointId === t.endWaypointId && JSON.stringify(e.geometry) === JSON.stringify(t.geometry);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/error.ts
var u = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "RouteEditorError", this.code = e;
	}
}, d = Symbol.for("immer-nothing"), f = Symbol.for("immer-draftable"), p = Symbol.for("immer-state");
function m(e, ...t) {
	throw Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`);
}
var h = Object, g = h.getPrototypeOf, _ = "constructor", v = "prototype", y = "configurable", b = "enumerable", x = "writable", S = "value", C = (e) => !!e && !!e[p];
function w(e) {
	return e ? te(e) || j(e) || !!e[f] || !!e[_]?.[f] || M(e) || N(e) : !1;
}
var T = h[v][_].toString(), ee = /* @__PURE__ */ new WeakMap();
function te(e) {
	if (!e || !P(e)) return !1;
	let t = g(e);
	if (t === null || t === h[v]) return !0;
	let n = h.hasOwnProperty.call(t, _) && t[_];
	if (n === Object) return !0;
	if (!F(n)) return !1;
	let r = ee.get(n);
	return r === void 0 && (r = Function.toString.call(n), ee.set(n, r)), r === T;
}
function E(e, t, n = !0) {
	D(e) === 0 ? (n ? Reflect.ownKeys(e) : h.keys(e)).forEach((n) => {
		t(n, e[n], e);
	}) : e.forEach((n, r) => t(r, n, e));
}
function D(e) {
	let t = e[p];
	return t ? t.type_ : j(e) ? 1 : M(e) ? 2 : N(e) ? 3 : 0;
}
var O = (e, t, n = D(e)) => n === 2 ? e.has(t) : h[v].hasOwnProperty.call(e, t), k = (e, t, n = D(e)) => n === 2 ? e.get(t) : e[t], A = (e, t, n, r = D(e)) => {
	r === 2 ? e.set(t, n) : r === 3 ? e.add(n) : e[t] = n;
};
function ne(e, t) {
	return e === t ? e !== 0 || 1 / e == 1 / t : e !== e && t !== t;
}
var j = Array.isArray, M = (e) => e instanceof Map, N = (e) => e instanceof Set, P = (e) => typeof e == "object", F = (e) => typeof e == "function", re = (e) => typeof e == "boolean";
function ie(e) {
	let t = +e;
	return Number.isInteger(t) && String(t) === e;
}
var ae = (e) => P(e) ? e?.[p] : null, I = (e) => e.copy_ || e.base_, L = (e) => e.modified_ ? e.copy_ : e.base_;
function oe(e, t) {
	if (M(e)) return new Map(e);
	if (N(e)) return new Set(e);
	if (j(e)) return Array[v].slice.call(e);
	let n = te(e);
	if (t === !0 || t === "class_only" && !n) {
		let t = h.getOwnPropertyDescriptors(e);
		delete t[p];
		let n = Reflect.ownKeys(t);
		for (let r = 0; r < n.length; r++) {
			let i = n[r], a = t[i];
			a[x] === !1 && (a[x] = !0, a[y] = !0), (a.get || a.set) && (t[i] = {
				[y]: !0,
				[x]: !0,
				[b]: a[b],
				[S]: e[i]
			});
		}
		return h.create(g(e), t);
	}
	{
		let t = g(e);
		if (t !== null && n) return { ...e };
		let r = h.create(t);
		return h.assign(r, e);
	}
}
function R(e, t = !1) {
	return le(e) || C(e) || !w(e) || (D(e) > 1 && h.defineProperties(e, {
		set: ce,
		add: ce,
		clear: ce,
		delete: ce
	}), h.freeze(e), t && E(e, (e, t) => {
		R(t, !0);
	}, !1)), e;
}
function se() {
	m(2);
}
var ce = { [S]: se };
function le(e) {
	return e === null || !P(e) || h.isFrozen(e);
}
var ue = "MapSet", de = "Patches", fe = "ArrayMethods", pe = {};
function z(e) {
	let t = pe[e];
	return t || m(0, e), t;
}
var me = (e) => !!pe[e];
function he(e, t) {
	pe[e] || (pe[e] = t);
}
var ge, _e = () => ge, ve = (e, t) => ({
	drafts_: [],
	parent_: e,
	immer_: t,
	canAutoFreeze_: !0,
	unfinalizedDrafts_: 0,
	handledSet_: /* @__PURE__ */ new Set(),
	processedForPatches_: /* @__PURE__ */ new Set(),
	mapSetPlugin_: me(ue) ? z(ue) : void 0,
	arrayMethodsPlugin_: me(fe) ? z(fe) : void 0
});
function ye(e, t) {
	t && (e.patchPlugin_ = z(de), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t);
}
function be(e) {
	xe(e), e.drafts_.forEach(Ce), e.drafts_ = null;
}
function xe(e) {
	e === ge && (ge = e.parent_);
}
var Se = (e) => ge = ve(ge, e);
function Ce(e) {
	let t = e[p];
	t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0;
}
function we(e, t) {
	t.unfinalizedDrafts_ = t.drafts_.length;
	let n = t.drafts_[0];
	if (e !== void 0 && e !== n) {
		n[p].modified_ && (be(t), m(4)), w(e) && (e = Te(t, e));
		let { patchPlugin_: r } = t;
		r && r.generateReplacementPatches_(n[p].base_, e, t);
	} else e = Te(t, n);
	return Ee(t, e, !0), be(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e === d ? void 0 : e;
}
function Te(e, t) {
	if (le(t)) return t;
	let n = t[p];
	if (!n) return Pe(t, e.handledSet_, e);
	if (!Oe(n, e)) return t;
	if (!n.modified_) return n.base_;
	if (!n.finalized_) {
		let { callbacks_: t } = n;
		if (t) for (; t.length > 0;) t.pop()(e);
		Me(n, e);
	}
	return n.copy_;
}
function Ee(e, t, n = !1) {
	!e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && R(t, n);
}
function De(e) {
	e.finalized_ = !0, e.scope_.unfinalizedDrafts_--;
}
var Oe = (e, t) => e.scope_ === t, ke = [];
function Ae(e, t, n, r) {
	let i = I(e), a = e.type_;
	if (r !== void 0 && k(i, r, a) === t) {
		A(i, r, n, a);
		return;
	}
	if (!e.draftLocations_) {
		let t = e.draftLocations_ = /* @__PURE__ */ new Map();
		E(i, (e, n) => {
			if (C(n)) {
				let r = t.get(n) || [];
				r.push(e), t.set(n, r);
			}
		});
	}
	let o = e.draftLocations_.get(t) ?? ke;
	for (let e of o) A(i, e, n, a);
}
function je(e, t, n) {
	e.callbacks_.push(function(r) {
		let i = t;
		if (!i || !Oe(i, r)) return;
		r.mapSetPlugin_?.fixSetContents(i);
		let a = L(i);
		Ae(e, i.draft_ ?? i, a, n), Me(i, r);
	});
}
function Me(e, t) {
	if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (e.assigned_?.size ?? 0) > 0)) {
		let { patchPlugin_: n } = t;
		if (n) {
			let r = n.getPath(e);
			r && n.generatePatches_(e, r, t);
		}
		De(e);
	}
}
function Ne(e, t, n) {
	let { scope_: r } = e;
	if (C(n)) {
		let i = n[p];
		Oe(i, r) && i.callbacks_.push(function() {
			Ue(e), Ae(e, n, L(i), t);
		});
	} else w(n) && e.callbacks_.push(function() {
		let i = I(e);
		e.type_ === 3 ? i.has(n) && Pe(n, r.handledSet_, r) : k(i, t, e.type_) === n && r.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && Pe(k(e.copy_, t, e.type_), r.handledSet_, r);
	});
}
function Pe(e, t, n) {
	return !n.immer_.autoFreeze_ && n.unfinalizedDrafts_ < 1 || C(e) || t.has(e) || !w(e) || le(e) || (t.add(e), E(e, (r, i) => {
		if (C(i)) {
			let t = i[p];
			Oe(t, n) && (A(e, r, L(t), e.type_), De(t));
		} else w(i) && Pe(i, t, n);
	})), e;
}
function Fe(e, t) {
	let n = j(e), r = {
		type_: +!!n,
		scope_: t ? t.scope_ : _e(),
		modified_: !1,
		finalized_: !1,
		assigned_: void 0,
		parent_: t,
		base_: e,
		draft_: null,
		copy_: null,
		revoke_: null,
		isManual_: !1,
		callbacks_: void 0
	}, i = r, a = Ie;
	n && (i = [r], a = Le);
	let { revoke: o, proxy: s } = Proxy.revocable(i, a);
	return r.draft_ = s, r.revoke_ = o, [s, r];
}
var Ie = {
	get(e, t) {
		if (t === p) return e;
		let n = e.scope_.arrayMethodsPlugin_, r = e.type_ === 1 && typeof t == "string";
		if (r && n?.isArrayOperationMethod(t)) return n.createMethodInterceptor(e, t);
		let i = I(e);
		if (!O(i, t, e.type_)) return Be(e, i, t);
		let a = i[t];
		if (e.finalized_ || !w(a) || r && e.operationMethod && n?.isMutatingArrayMethod(e.operationMethod) && ie(t)) return a;
		if (a === Re(e.base_, t) || ze(e, t, a)) {
			Ue(e);
			let n = e.type_ === 1 ? +t : t, r = Ge(e.scope_, a, e, n);
			return e.copy_[n] = r;
		}
		return a;
	},
	has(e, t) {
		return t in I(e);
	},
	ownKeys(e) {
		return Reflect.ownKeys(I(e));
	},
	set(e, t, n) {
		let r = Ve(I(e), t);
		if (r?.set) return r.set.call(e.draft_, n), !0;
		if (!e.modified_) {
			let r = Re(I(e), t), i = r?.[p];
			if (i && i.base_ === n) return e.copy_[t] = n, e.assigned_.set(t, !1), !0;
			if (ne(n, r) && (n !== void 0 || O(e.base_, t, e.type_))) return !0;
			Ue(e), He(e);
		}
		return e.copy_[t] === n && (n !== void 0 || O(e.copy_, t, e.type_)) || Number.isNaN(n) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = n, e.assigned_.set(t, !0), Ne(e, t, n)), !0;
	},
	deleteProperty(e, t) {
		return Ue(e), Re(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), He(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = I(e), r = Reflect.getOwnPropertyDescriptor(n, t);
		return r && {
			[x]: !0,
			[y]: e.type_ !== 1 || t !== "length",
			[b]: r[b],
			[S]: n[t]
		};
	},
	defineProperty() {
		m(11);
	},
	getPrototypeOf(e) {
		return g(e.base_);
	},
	setPrototypeOf() {
		m(12);
	}
}, Le = {};
for (let e in Ie) {
	let t = Ie[e];
	Le[e] = function() {
		let e = arguments;
		return e[0] = e[0][0], t.apply(this, e);
	};
}
Le.deleteProperty = function(e, t) {
	return Le.set.call(this, e, t, void 0);
}, Le.set = function(e, t, n) {
	return Ie.set.call(this, e[0], t, n, e[0]);
};
function Re(e, t) {
	let n = e[p];
	return (n ? I(n) : e)[t];
}
function ze(e, t, n) {
	return e.type_ !== 1 || !e.allIndicesReassigned_ || e.assigned_?.get(t) || !w(n) || n[p] ? !1 : e.baseRefs_.has(n);
}
function Be(e, t, n) {
	let r = Ve(t, n);
	return r ? S in r ? r[S] : r.get?.call(e.draft_) : void 0;
}
function Ve(e, t) {
	if (!(t in e)) return;
	let n = g(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptor(n, t);
		if (e) return e;
		n = g(n);
	}
}
function He(e) {
	e.modified_ || (e.modified_ = !0, e.parent_ && He(e.parent_));
}
function Ue(e) {
	e.copy_ ||= (e.assigned_ = /* @__PURE__ */ new Map(), oe(e.base_, e.scope_.immer_.useStrictShallowCopy_));
}
var We = class {
	constructor(e) {
		this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (e, t, n) => {
			if (F(e) && !F(t)) {
				let n = t;
				t = e;
				let r = this;
				return function(e = n, ...i) {
					return r.produce(e, (e) => t.call(this, e, ...i));
				};
			}
			F(t) || m(6), n !== void 0 && !F(n) && m(7);
			let r;
			if (w(e)) {
				let i = Se(this), a = Ge(i, e, void 0), o = !0;
				try {
					r = t(a), o = !1;
				} finally {
					o ? be(i) : xe(i);
				}
				return ye(i, n), we(r, i);
			}
			if (!e || !P(e)) {
				if (r = t(e), r === void 0 && (r = e), r === d && (r = void 0), this.autoFreeze_ && R(r, !0), n) {
					let t = [], i = [];
					z(de).generateReplacementPatches_(e, r, {
						patches_: t,
						inversePatches_: i
					}), n(t, i);
				}
				return r;
			}
			m(1, e);
		}, this.produceWithPatches = (e, t) => {
			if (F(e)) return (t, ...n) => this.produceWithPatches(t, (t) => e(t, ...n));
			let n, r;
			return [
				this.produce(e, t, (e, t) => {
					n = e, r = t;
				}),
				n,
				r
			];
		}, re(e?.autoFreeze) && this.setAutoFreeze(e.autoFreeze), re(e?.useStrictShallowCopy) && this.setUseStrictShallowCopy(e.useStrictShallowCopy), re(e?.useStrictIteration) && this.setUseStrictIteration(e.useStrictIteration);
	}
	createDraft(e) {
		w(e) || m(8), C(e) && (e = Ke(e));
		let t = Se(this), n = Ge(t, e, void 0);
		return n[p].isManual_ = !0, xe(t), n;
	}
	finishDraft(e, t) {
		let n = e && e[p];
		(!n || !n.isManual_) && m(9);
		let { scope_: r } = n;
		return ye(r, t), we(void 0, r);
	}
	setAutoFreeze(e) {
		this.autoFreeze_ = e;
	}
	setUseStrictShallowCopy(e) {
		this.useStrictShallowCopy_ = e;
	}
	setUseStrictIteration(e) {
		this.useStrictIteration_ = e;
	}
	shouldUseStrictIteration() {
		return this.useStrictIteration_;
	}
	applyPatches(e, t) {
		let n;
		for (n = t.length - 1; n >= 0; n--) {
			let r = t[n];
			if (r.path.length === 0 && r.op === "replace") {
				e = r.value;
				break;
			}
		}
		n > -1 && (t = t.slice(n + 1));
		let r = z(de).applyPatches_;
		return C(e) ? r(e, t) : this.produce(e, (e) => r(e, t));
	}
};
function Ge(e, t, n, r) {
	let [i, a] = M(t) ? z(ue).proxyMap_(t, n) : N(t) ? z(ue).proxySet_(t, n) : Fe(t, n);
	return (n?.scope_ ?? _e()).drafts_.push(i), a.callbacks_ = n?.callbacks_ ?? [], a.key_ = r, n && r !== void 0 ? je(n, a, r) : a.callbacks_.push(function(e) {
		e.mapSetPlugin_?.fixSetContents(a);
		let { patchPlugin_: t } = e;
		a.modified_ && t && t.generatePatches_(a, [], e);
	}), i;
}
function Ke(e) {
	return C(e) || m(10, e), qe(e);
}
function qe(e) {
	if (!w(e) || le(e)) return e;
	let t = e[p], n, r = !0;
	if (t) {
		if (!t.modified_) return t.base_;
		t.finalized_ = !0, n = oe(e, t.scope_.immer_.useStrictShallowCopy_), r = t.scope_.immer_.shouldUseStrictIteration();
	} else n = oe(e, !0);
	return E(n, (e, t) => {
		A(n, e, qe(t));
	}, r), t && (t.finalized_ = !1), n;
}
function Je() {
	function e(n, r = []) {
		if (n.key_ !== void 0) {
			let e = n.parent_.copy_ ?? n.parent_.base_, t = ae(k(e, n.key_)), i = k(e, n.key_);
			if (i === void 0 || i !== n.draft_ && i !== n.base_ && i !== n.copy_ || t != null && t.base_ !== n.base_) return null;
			let a = n.parent_.type_ === 3, o;
			if (a) {
				let e = n.parent_;
				o = Array.from(e.drafts_.keys()).indexOf(n.key_);
			} else o = n.key_;
			if (!(a && e.size > o || O(e, o))) return null;
			r.push(o);
		}
		if (n.parent_) return e(n.parent_, r);
		r.reverse();
		try {
			t(n.copy_, r);
		} catch {
			return null;
		}
		return r;
	}
	function t(e, t) {
		let n = e;
		for (let e = 0; e < t.length - 1; e++) {
			let r = t[e];
			if (n = k(n, r), !P(n) || n === null) throw Error(`Cannot resolve path at '${t.join("/")}'`);
		}
		return n;
	}
	let n = "replace", r = "remove";
	function i(e, t, n) {
		if (e.scope_.processedForPatches_.has(e)) return;
		e.scope_.processedForPatches_.add(e);
		let { patches_: r, inversePatches_: i } = n;
		switch (e.type_) {
			case 0:
			case 2: return o(e, t, r, i);
			case 1: return a(e, t, r, i);
			case 3: return s(e, t, r, i);
		}
	}
	function a(e, t, i, a) {
		let { base_: o, assigned_: s } = e, c = e.copy_;
		c.length < o.length && ([o, c] = [c, o], [i, a] = [a, i]);
		let l = e.allIndicesReassigned_ === !0;
		for (let e = 0; e < o.length; e++) {
			let r = c[e], u = o[e];
			if ((l || s?.get(e.toString())) && r !== u) {
				let o = r?.[p];
				if (o && o.modified_) continue;
				let s = t.concat([e]);
				i.push({
					op: n,
					path: s,
					value: h(r)
				}), a.push({
					op: n,
					path: s,
					value: h(u)
				});
			}
		}
		for (let e = o.length; e < c.length; e++) {
			let n = t.concat([e]);
			i.push({
				op: "add",
				path: n,
				value: h(c[e])
			});
		}
		for (let e = c.length - 1; o.length <= e; --e) {
			let n = t.concat([e]);
			a.push({
				op: r,
				path: n
			});
		}
	}
	function o(e, t, i, a) {
		let { base_: o, copy_: s, type_: c } = e;
		E(e.assigned_, (e, l) => {
			let u = k(o, e, c), d = k(s, e, c), f = l ? O(o, e) ? n : "add" : r;
			if (u === d && f === n) return;
			let p = t.concat(e);
			i.push(f === r ? {
				op: f,
				path: p
			} : {
				op: f,
				path: p,
				value: h(d)
			}), a.push(f === "add" ? {
				op: r,
				path: p
			} : f === r ? {
				op: "add",
				path: p,
				value: h(u)
			} : {
				op: n,
				path: p,
				value: h(u)
			});
		});
	}
	function s(e, t, n, i) {
		let { base_: a, copy_: o } = e, s = 0;
		a.forEach((e) => {
			if (!o.has(e)) {
				let a = t.concat([s]);
				n.push({
					op: r,
					path: a,
					value: e
				}), i.unshift({
					op: "add",
					path: a,
					value: e
				});
			}
			s++;
		}), s = 0, o.forEach((e) => {
			if (!a.has(e)) {
				let a = t.concat([s]);
				n.push({
					op: "add",
					path: a,
					value: e
				}), i.unshift({
					op: r,
					path: a,
					value: e
				});
			}
			s++;
		});
	}
	function c(e, t, r) {
		let { patches_: i, inversePatches_: a } = r;
		i.push({
			op: n,
			path: [],
			value: t === d ? void 0 : t
		}), a.push({
			op: n,
			path: [],
			value: e
		});
	}
	function l(e, t) {
		return t.forEach((t) => {
			let { path: i, op: a } = t, o = e;
			for (let e = 0; e < i.length - 1; e++) {
				let t = D(o), n = i[e];
				typeof n != "string" && typeof n != "number" && (n = "" + n), (t === 0 || t === 1) && (n === "__proto__" || n === _) && m(19), F(o) && n === v && m(19), o = k(o, n), (o === null || !P(o)) && m(18, i.join("/"));
			}
			let s = D(o), c = u(t.value), l = i[i.length - 1];
			switch (a) {
				case n: switch (s) {
					case 2: return o.set(l, c);
					case 3: m(16);
					default: return o[l] = c;
				}
				case "add": switch (s) {
					case 1: return l === "-" ? o.push(c) : o.splice(l, 0, c);
					case 2: return o.set(l, c);
					case 3: return o.add(c);
					default: return o[l] = c;
				}
				case r: switch (s) {
					case 1: return o.splice(l, 1);
					case 2: return o.delete(l);
					case 3: return o.delete(t.value);
					default: return delete o[l];
				}
				default: m(17, a);
			}
		}), e;
	}
	function u(e) {
		if (!w(e)) return e;
		if (j(e)) return e.map(u);
		if (M(e)) return new Map(Array.from(e.entries()).map(([e, t]) => [e, u(t)]));
		if (N(e)) return new Set(Array.from(e).map(u));
		let t = Object.create(g(e));
		for (let n in e) t[n] = u(e[n]);
		return O(e, f) && (t[f] = e[f]), t;
	}
	function h(e) {
		return C(e) ? u(e) : e;
	}
	he(de, {
		applyPatches_: l,
		generatePatches_: i,
		generateReplacementPatches_: c,
		getPath: e
	});
}
globalThis.Iterator?.from;
var Ye = new We();
Ye.produce;
var Xe = /* @__PURE__ */ Ye.produceWithPatches.bind(Ye), Ze = /* @__PURE__ */ Ye.applyPatches.bind(Ye), B = (e) => e;
//#endregion
//#region web/mapper/upstream/packages/engine/src/history/patch-history.ts
Je();
var Qe = class {
	#e = [];
	#t = [];
	get canUndo() {
		return this.#e.length > 0;
	}
	get canRedo() {
		return this.#t.length > 0;
	}
	clear() {
		this.#e.length = 0, this.#t.length = 0;
	}
	record(e, t, n) {
		if (e.length === 0) return;
		let r = this.#e.at(-1);
		n && r?.group === n ? this.#e[this.#e.length - 1] = {
			group: n,
			patches: [...r.patches, ...e],
			inversePatches: [...t, ...r.inversePatches]
		} : this.#e.push({
			patches: e,
			inversePatches: t,
			...n ? { group: n } : {}
		}), this.#t.length = 0;
	}
	undo(e) {
		let t = this.#e.pop();
		return t ? (this.#t.push(t), Ze(e, t.inversePatches)) : e;
	}
	redo(e) {
		let t = this.#t.pop();
		return t ? (this.#e.push(t), Ze(e, t.patches)) : e;
	}
}, $e = 6371008.8;
function et(e) {
	return e.segments.reduce((e, t) => e + (t.distanceMeters ?? rt(t.geometry)), 0);
}
function tt(e) {
	let t = nt(e);
	if (t) return t.slice(1).reduce((e, n, r) => {
		let i = n - (t[r] ?? n);
		return i >= 0 ? {
			...e,
			gainMeters: e.gainMeters + i
		} : {
			...e,
			lossMeters: e.lossMeters - i
		};
	}, {
		gainMeters: 0,
		lossMeters: 0
	});
}
function nt(e) {
	if (e.segments.length === 0) return;
	let t = [];
	for (let [n, r] of e.segments.entries()) {
		if (!r.elevations || r.elevations.length !== r.geometry.coordinates.length) return;
		t.push(...r.elevations.slice(n === 0 ? 0 : 1));
	}
	return t.length > 0 ? t : void 0;
}
function rt(e) {
	return e.coordinates.slice(1).reduce((t, n, r) => {
		let i = e.coordinates[r];
		return i ? t + it(i, n) : t;
	}, 0);
}
function it(e, t) {
	let n = at(t.latitude - e.latitude), r = at(t.longitude - e.longitude), i = at(e.latitude), a = at(t.latitude), o = Math.sin(n / 2) ** 2 + Math.cos(i) * Math.cos(a) * Math.sin(r / 2) ** 2;
	return 2 * $e * Math.asin(Math.sqrt(o));
}
function at(e) {
	return e * Math.PI / 180;
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/line-position.ts
function ot(e, t) {
	let n = ut(e), r = mt(n);
	if (r === 0) return 0;
	let i = 0, a = {
		distanceSquared: Infinity,
		offset: 0
	};
	for (let o = 0; o < e.coordinates.length - 1; o += 1) {
		let s = e.coordinates[o], c = e.coordinates[o + 1], l = n[o] ?? 0;
		if (!s || !c) continue;
		let u = dt(t, s, c);
		u.distanceSquared < a.distanceSquared && (a = {
			distanceSquared: u.distanceSquared,
			offset: (i + l * u.ratio) / r
		}), i += l;
	}
	return a.offset;
}
function st(e, t, n) {
	let r = pt(Math.min(t, n)), i = pt(Math.max(t, n)), a = ut(e), o = mt(a);
	if (o === 0) return {
		type: "LineString",
		coordinates: []
	};
	let s = [lt(e, a, o, r)], c = 0;
	for (let t = 1; t < e.coordinates.length - 1; t += 1) {
		c += a[t - 1] ?? 0;
		let n = c / o, l = e.coordinates[t];
		l && n > r && n < i && s.push(l);
	}
	return s.push(lt(e, a, o, i)), {
		type: "LineString",
		coordinates: s
	};
}
function ct(e, t) {
	let n = e.coordinates[0];
	if (!n) return;
	let r = ut(e), i = mt(r);
	return i === 0 ? n : lt(e, r, i, pt(t));
}
function lt(e, t, n, r) {
	let i = n * r, a = 0;
	for (let n = 0; n < t.length; n += 1) {
		let r = t[n] ?? 0, o = e.coordinates[n], s = e.coordinates[n + 1];
		if (o && s && a + r >= i) return ft(o, s, r === 0 ? 0 : (i - a) / r);
		a += r;
	}
	return e.coordinates.at(-1) ?? {
		longitude: 0,
		latitude: 0
	};
}
function ut(e) {
	return e.coordinates.slice(1).map((t, n) => it(e.coordinates[n] ?? t, t));
}
function dt(e, t, n) {
	let r = Math.cos(e.latitude * Math.PI / 180), i = (e.longitude - t.longitude) * r, a = e.latitude - t.latitude, o = (n.longitude - t.longitude) * r, s = n.latitude - t.latitude, c = o * o + s * s, l = c === 0 ? 0 : pt((i * o + a * s) / c);
	return {
		ratio: l,
		distanceSquared: (i - o * l) ** 2 + (a - s * l) ** 2
	};
}
function ft(e, t, n) {
	return {
		longitude: e.longitude + (t.longitude - e.longitude) * n,
		latitude: e.latitude + (t.latitude - e.latitude) * n
	};
}
function pt(e) {
	return Math.max(0, Math.min(1, e));
}
function mt(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/variant-branch-assignment.ts
function ht(e, t, n) {
	let r = _t(e, t);
	if (r.branchAssignments?.some((e) => e.branchId === n)) return !1;
	let i = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!i) throw vt(`Branch ${n} was not found.`);
	let a = r.waypointIds ?? [], o = r.traversal ?? [], s = a.indexOf(i.startWaypointId), c = a.indexOf(i.endWaypointId);
	if (s === -1 || c <= s || c > o.length) throw vt("This branch does not connect to the selected variant.");
	let l = o.slice(s, c), u = new Set(l.map(({ segmentId: e }) => e)), d = (r.sections ?? []).filter(({ start: e, end: t }) => u.has(e.segmentId) || u.has(t.segmentId)), f = (r.markers ?? []).filter(({ anchor: e }) => u.has(e.segmentId));
	return r.waypointIds = [
		...a.slice(0, s),
		...i.waypointIds,
		...a.slice(c + 1)
	], r.traversal = [
		...o.slice(0, s),
		...i.traversal,
		...o.slice(c)
	], r.sections = (r.sections ?? []).filter((e) => !d.includes(e)), r.markers = (r.markers ?? []).filter((e) => !f.includes(e)), r.branchAssignments = [...r.branchAssignments ?? [], {
		branchId: i.id,
		replacedWaypointIds: a.slice(s, c + 1),
		replacedTraversal: l,
		replacedSections: d,
		replacedMarkers: f
	}], !0;
}
function gt(e, t, n) {
	let r = _t(e, t), i = r.branchAssignments ?? [], a = i.findIndex((e) => e.branchId === n);
	if (a === -1) return !1;
	let o = i[a], s = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!s) throw vt(`Branch ${n} was not found.`);
	let c = r.waypointIds ?? [], l = r.traversal ?? [], u = c.indexOf(s.startWaypointId), d = c.indexOf(s.endWaypointId), f = l.slice(u, d);
	if (u === -1 || d <= u || f.length !== s.traversal.length || f.some(({ segmentId: e }, t) => e !== s.traversal[t]?.segmentId)) throw vt("Remove the newer branch choice first.");
	return r.waypointIds = [
		...c.slice(0, u),
		...o.replacedWaypointIds,
		...c.slice(d + 1)
	], r.traversal = [
		...l.slice(0, u),
		...o.replacedTraversal,
		...l.slice(d)
	], r.sections = [...r.sections ?? [], ...o.replacedSections], r.markers = [...r.markers ?? [], ...o.replacedMarkers], r.branchAssignments = i.filter((e, t) => t !== a), !0;
}
function _t(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new u("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function vt(e) {
	return new u("invalid_variant_branch", e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/apply-command.ts
var yt = 10;
function bt(e, t, n) {
	xt(t) && St(e, n);
	let r = Ct(e, t, n);
	return r && (It(e), e.updatedAt = n.now()), r;
}
function xt(e) {
	return e.type === "waypoint.move" || e.type === "waypoint.insert" || e.type === "segments.replace";
}
function St(e, t) {
	let n = e.variants?.find(({ id: t }) => t === e.activeVariantId), r = e.variantNetwork, i = e.variants?.filter(({ id: t }) => t !== e.activeVariantId) ?? [];
	if (!n || !r || i.length === 0) return;
	let a = new Set(n.waypointIds ?? []), o = new Set(n.traversal?.map(({ segmentId: e }) => e)), s = new Set(i.flatMap(({ waypointIds: e }) => e ?? [])), c = new Set(i.flatMap(({ traversal: e }) => e?.map(({ segmentId: e }) => e) ?? []));
	if (!([...s].some((e) => a.has(e)) || [...c].some((e) => o.has(e)))) return;
	let l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
	for (let e of s) l.set(e, t.createId());
	for (let e of c) u.set(e, t.createId());
	let d = r.waypoints.flatMap((e) => {
		let t = l.get(e.id);
		return t ? [{
			...e,
			id: t
		}] : [];
	}), f = r.segments.flatMap((e) => {
		let t = u.get(e.id);
		return t ? [{
			...e,
			id: t,
			startWaypointId: l.get(e.startWaypointId) ?? e.startWaypointId,
			endWaypointId: l.get(e.endWaypointId) ?? e.endWaypointId
		}] : [];
	});
	r.waypoints.push(...B(d)), r.segments.push(...B(f));
	for (let e of i) e.waypointIds = e.waypointIds?.map((e) => l.get(e) ?? e), e.traversal = e.traversal?.map((e) => ({
		...e,
		segmentId: u.get(e.segmentId) ?? e.segmentId
	})), e.sections = e.sections?.map((e) => ({
		...e,
		start: {
			...e.start,
			segmentId: u.get(e.start.segmentId) ?? e.start.segmentId
		},
		end: {
			...e.end,
			segmentId: u.get(e.end.segmentId) ?? e.end.segmentId
		}
	})), e.markers = e.markers?.map((e) => ({
		...e,
		anchor: {
			...e.anchor,
			segmentId: u.get(e.anchor.segmentId) ?? e.anchor.segmentId
		}
	}));
}
function Ct(e, t, n) {
	switch (t.type) {
		case "route.rename": return Ht(e, t);
		case "route.style.update": return Ut(e, t);
		case "route.labels.update": return Wt(e, t);
		case "route.extension.set": return wt(e, t);
		case "route.reverse": return Gt(e);
		case "route.closeLoop": return Kt(e);
		case "route.openLoop": return qt(e);
		case "route.clear": return Jt(e);
		case "route.geometryLock": return Yt(e, t);
		case "variant.add": return Tt(e, t, n);
		case "variant.update": return Et(e, t);
		case "variant.select": return Dt(e, t);
		case "variant.remove": return kt(e, t);
		case "variant.branch.add": return At(e, t, n);
		case "variant.branch.assign": return jt(e, t);
		case "variant.branch.unassign": return Mt(e, t);
		case "waypoint.add": return Xt(e, t, n);
		case "waypoint.insert": return Zt(e, t, n);
		case "waypoint.move": return tn(e, t);
		case "waypoint.remove": return nn(e, t);
		case "waypoint.reorder": return rn(e, t);
		case "annotationType.add": return an(e, t, n);
		case "annotationType.update": return on(e, t);
		case "annotationType.remove": return sn(e, t);
		case "marker.add": return ln(e, t, n);
		case "marker.update": return un(e, t);
		case "marker.variants.set": return dn(e, t);
		case "marker.remove": return fn(e, t);
		case "section.add": return vn(e, t, n);
		case "section.addRange": return yn(e, t, n);
		case "section.update": return Cn(e, t);
		case "section.variants.set": return En(e, t);
		case "section.remove": return Dn(e, t);
		case "segments.replace": return Vt(e, t);
		default: return Fn(t);
	}
}
function wt(e, t) {
	let n = t.pluginId.trim(), r = e;
	if (!n) throw new u("invalid_plugin_id", "A route extension needs a plugin id.");
	return t.value === null ? r.extensions?.[n] !== void 0 && (delete r.extensions[n], Object.keys(r.extensions).length === 0 && delete r.extensions, !0) : (r.extensions ??= {}, r.extensions[n] = t.value, !0);
}
function Tt(e, t, n) {
	let r = t.name.trim();
	if (!r) throw new u("invalid_variant_name", "Variant name cannot be empty.");
	e.variants ??= [], Lt(e);
	let i = e.activeVariantId, a = n.createId();
	return e.variants.push({
		id: a,
		name: r,
		...i === void 0 ? {} : { sourceVariantId: i },
		...Pt(e),
		style: {
			...e.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? e.style.color
	}), e.activeVariantId = a, e.style = { ...e.variants.at(-1).style }, !0;
}
function Et(e, t) {
	let n = V(e, t.variantId), r = !1;
	if (t.name !== void 0) {
		let e = t.name.trim();
		if (!e) throw new u("invalid_variant_name", "Variant name cannot be empty.");
		n.name !== e && (n.name = e, r = !0);
	}
	return t.color === null && n.color !== void 0 && (delete n.color, n.style && delete n.style.color, r = !0), typeof t.color == "string" && n.color !== t.color && (n.color = t.color, n.style ??= {}, n.style.color = t.color, r = !0), t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, B(t.style)), typeof t.style.color == "string" && (n.color = t.style.color), r = !0), r && e.activeVariantId === n.id && (e.style = { ...n.style }, n.color && (e.style.color = n.color)), r;
}
function Dt(e, t) {
	if (e.activeVariantId === t.variantId) return !1;
	let n = V(e, t.variantId);
	return Ot(e, n), e.activeVariantId = n.id, Ft(e, n), !0;
}
function Ot(e, t) {
	for (let n of t.sections ?? []) {
		let r = e.sections.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Mn(e, t, r.start), a = Mn(e, t, r.end);
		if (!i || !a) continue;
		let o = Nn(t, i, a);
		n.start = B(o[0]), n.end = B(o[1]);
	}
	for (let n of t.markers ?? []) {
		let r = e.markers.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Mn(e, t, r.anchor);
		i && (n.anchor = B(i));
	}
}
function kt(e, t) {
	let n = e.variants ?? [], r = n.findIndex(({ id: e }) => e === t.variantId);
	r === -1 && V(e, t.variantId), n.splice(r, 1);
	for (let e of n) e.sourceVariantId === t.variantId && delete e.sourceVariantId;
	if (e.activeVariantId !== t.variantId) return Rt(e), !0;
	let i = n[Math.min(r, n.length - 1)];
	return i ? (e.activeVariantId = i.id, Ft(e, i)) : delete e.activeVariantId, Rt(e), !0;
}
function At(e, t, n) {
	let r = V(e, t.sourceVariantId), i = t.name.trim();
	if (!i) throw Nt("A branch variant needs a name.");
	let a = r.waypointIds ?? [], o = a.indexOf(t.startWaypointId), s = a.indexOf(t.endWaypointId);
	if (o === -1 || s <= o) throw Nt("The branch must rejoin at a later waypoint.");
	if (t.legs.length !== t.via.length + 1) throw Nt("The routed branch does not match its shaping points.");
	let c = Lt(e), l = n.createId(), u = t.via.map((e) => ({
		id: n.createId(),
		coordinate: e
	}));
	c.waypoints.push(...B(u));
	let d = [
		t.startWaypointId,
		...u.map(({ id: e }) => e),
		t.endWaypointId
	], f = t.legs.map((e, r) => ({
		id: n.createId(),
		startWaypointId: d[r],
		endWaypointId: d[r + 1],
		geometry: e.geometry,
		source: {
			providerId: t.providerId,
			...t.profileId ? { profileId: t.profileId } : {}
		},
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { elevations: e.elevations }
	}));
	c.segments.push(...B(f));
	let p = r.traversal ?? [];
	if (s > p.length) throw Nt("The source variant has an incomplete traversal.");
	let m = [
		...p.slice(0, o),
		...f.map(({ id: e }) => ({
			segmentId: e,
			direction: "forward"
		})),
		...p.slice(s)
	], h = f.map(({ id: e }) => ({
		segmentId: e,
		direction: "forward"
	})), g = new Set(m.map(({ segmentId: e }) => e)), _ = (r.sections ?? []).filter(({ start: e, end: t }) => g.has(e.segmentId) && g.has(t.segmentId)), v = (r.markers ?? []).filter(({ anchor: e }) => g.has(e.segmentId));
	c.branches ??= [], c.branches.push(B({
		id: l,
		name: i,
		startWaypointId: t.startWaypointId,
		endWaypointId: t.endWaypointId,
		waypointIds: d,
		traversal: h
	}));
	let y = (r.branchAssignments ?? []).filter(({ branchId: e }) => (c.branches?.find(({ id: t }) => t === e))?.traversal.every(({ segmentId: e }) => g.has(e))), b = {
		id: l,
		name: i,
		sourceVariantId: r.id,
		style: {
			...r.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? r.style?.color ?? r.color,
		waypointIds: [
			...a.slice(0, o + 1),
			...u.map(({ id: e }) => e),
			...a.slice(s)
		],
		traversal: m,
		closed: r.closed ?? !1,
		geometryLocked: !1,
		sections: _,
		markers: v,
		branchAssignments: [...y, {
			branchId: l,
			replacedWaypointIds: a.slice(o, s + 1),
			replacedTraversal: p.slice(o, s),
			replacedSections: (r.sections ?? []).filter((e) => !_.includes(e)),
			replacedMarkers: (r.markers ?? []).filter((e) => !v.includes(e))
		}]
	};
	return e.variants ??= [], e.variants.push(B(b)), e.activeVariantId = l, Ft(e, B(b)), !0;
}
function jt(e, t) {
	let n = ht(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Ft(e, V(e, t.variantId)), n;
}
function Mt(e, t) {
	let n = gt(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Ft(e, V(e, t.variantId)), n;
}
function Nt(e) {
	return new u("invalid_variant_branch", e);
}
function V(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new u("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function Pt(e) {
	return {
		style: { ...e.style },
		color: e.style.color,
		closed: e.closed,
		geometryLocked: e.geometryLocked,
		waypointIds: e.waypoints.map(({ id: e }) => e),
		traversal: e.segments.map(({ id: e }) => ({
			segmentId: e,
			direction: "forward"
		})),
		sections: e.sections,
		markers: e.markers
	};
}
function Ft(e, t) {
	let n = Lt(e);
	e.style = { ...t.style }, t.color && !e.style.color && (e.style.color = t.color), e.closed = t.closed ?? !1, e.geometryLocked = t.geometryLocked ?? !1, e.waypoints = B((t.waypointIds ?? []).flatMap((e) => {
		let t = n.waypoints.find((t) => t.id === e);
		return t ? [t] : [];
	})), e.segments = B((t.traversal ?? []).flatMap(({ segmentId: e, direction: t }) => {
		let r = n.segments.find(({ id: t }) => t === e);
		return r ? [t === "forward" ? r : Bt(r)] : [];
	})), e.sections = B(t.sections ?? []), e.markers = B(t.markers ?? []);
}
function It(e) {
	let t = e.variants?.find(({ id: t }) => t === e.activeVariantId);
	if (!t) return;
	let n = Lt(e), r = new Map(t.traversal?.map(({ segmentId: e, direction: t }) => [e, t]));
	zt(n.waypoints, e.waypoints), zt(n.segments, e.segments.map((e) => r.get(e.id) === "reverse" ? Bt(e) : e)), Object.assign(t, B(Pt(e))), t.traversal = e.segments.map(({ id: e }) => ({
		segmentId: e,
		direction: r.get(e) ?? "forward"
	}));
}
function Lt(e) {
	return e.variantNetwork ??= {
		waypoints: B([...e.waypoints]),
		segments: B([...e.segments])
	}, e.variantNetwork;
}
function Rt(e) {
	let t = e.variantNetwork, n = e.variants ?? [];
	if (!t) return;
	if (n.length === 0) {
		delete e.variantNetwork;
		return;
	}
	let r = t.branches ?? [], i = n.flatMap((e) => e.branchAssignments ?? []), a = /* @__PURE__ */ new Set([
		...n.flatMap((e) => e.waypointIds ?? []),
		...r.flatMap(({ waypointIds: e }) => e),
		...i.flatMap(({ replacedWaypointIds: e }) => e)
	]), o = new Set(n.flatMap((e) => e.traversal?.map(({ segmentId: e }) => e) ?? []));
	for (let e of r) for (let { segmentId: t } of e.traversal) o.add(t);
	for (let e of i) for (let { segmentId: t } of e.replacedTraversal) o.add(t);
	t.waypoints = t.waypoints.filter(({ id: e }) => a.has(e)), t.segments = t.segments.filter(({ id: e }) => o.has(e));
}
function zt(e, t) {
	for (let n of t) {
		let t = e.findIndex(({ id: e }) => e === n.id);
		t === -1 ? e.push(n) : e[t] = n;
	}
}
function Bt(e) {
	return B({
		...e,
		startWaypointId: e.endWaypointId,
		endWaypointId: e.startWaypointId,
		geometry: {
			...e.geometry,
			coordinates: [...e.geometry.coordinates].reverse()
		},
		...e.elevations ? { elevations: [...e.elevations].reverse() } : {}
	});
}
function Vt(e, t) {
	H(e);
	let n = new Set(e.waypoints.map(({ id: e }) => e)), r = t.segments.find(({ startWaypointId: e, endWaypointId: t }) => !n.has(e) || !n.has(t));
	if (r) throw new u("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	return e.segments = B(t.segments), !0;
}
function Ht(e, t) {
	let n = t.name.trim();
	if (!n) throw new u("invalid_route_name", "Route name cannot be empty.");
	return n !== e.name && (e.name = n, !0);
}
function Ut(e, t) {
	return Object.assign(e.style, B(t.style)), !0;
}
function Wt(e, t) {
	return e.labels ??= {}, Object.assign(e.labels, t.labels), !0;
}
function Gt(e) {
	return H(e), e.waypoints.length < 2 ? !1 : (e.waypoints.reverse(), Pn(e, new Set(e.segments.map(({ id: e }) => e))), !0);
}
function Kt(e) {
	if (H(e), e.closed) return !1;
	if (e.waypoints.length < 2) throw new u("insufficient_waypoints", "A loop requires at least two waypoints.");
	return e.closed = !0, !0;
}
function qt(e) {
	if (H(e), !e.closed) return !1;
	e.closed = !1;
	let t = e.waypoints[0], n = e.waypoints.at(-1);
	return t && n && Pn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: r }) => e === n.id && r === t.id).map(({ id: e }) => e))), !0;
}
function Jt(e) {
	return !e.closed && !e.geometryLocked && e.waypoints.length === 0 && e.segments.length === 0 && e.sections.length === 0 && e.markers.length === 0 && (e.variants?.length ?? 0) === 0 ? !1 : (e.closed = !1, e.geometryLocked = !1, e.waypoints = [], e.segments = [], e.sections = [], e.markers = [], e.variants = [], delete e.activeVariantId, delete e.variantNetwork, !0);
}
function Yt(e, t) {
	return e.geometryLocked !== t.locked && (e.geometryLocked = t.locked, !0);
}
function Xt(e, t, n) {
	H(e);
	let r = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.push(B(r)), !0;
}
function Zt(e, t, n) {
	H(e);
	let r = e.segments.find(({ id: e }) => e === t.segmentId);
	if (!r) throw new u("segment_not_found", `Segment ${t.segmentId} was not found.`);
	let i = e.waypoints.findIndex(({ id: e }) => e === r.startWaypointId);
	if (i === -1) throw new u("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	let a = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.splice(i + 1, 0, B(a)), Qt(e, r, a, n.createId()), !0;
}
function Qt(e, t, n, r) {
	let i = ot(t.geometry, n.coordinate), a = st(t.geometry, 0, i), o = st(t.geometry, i, 1), s = e.waypoints.find(({ id: e }) => e === t.startWaypointId)?.coordinate, c = e.waypoints.find(({ id: e }) => e === t.endWaypointId)?.coordinate, l = e.segments.findIndex(({ id: e }) => e === t.id);
	e.segments.splice(l, 1, B({
		id: t.id,
		startWaypointId: t.startWaypointId,
		endWaypointId: n.id,
		geometry: $t(a, n.coordinate, "end", s),
		...t.source ? { source: t.source } : {}
	}), B({
		id: r,
		startWaypointId: n.id,
		endWaypointId: t.endWaypointId,
		geometry: $t(o, n.coordinate, "start", c),
		...t.source ? { source: t.source } : {}
	})), en(e, t.id, r, i);
}
function $t(e, t, n, r) {
	let i = [...e.coordinates];
	return i.length === 0 && r ? {
		type: "LineString",
		coordinates: n === "start" ? [t, r] : [r, t]
	} : (n === "start" ? i[0] = t : i[i.length - 1] = t, {
		type: "LineString",
		coordinates: i
	});
}
function en(e, t, n, r) {
	let i = [...e.markers.map(({ anchor: e }) => e), ...e.sections.flatMap(({ start: e, end: t }) => [e, t])];
	for (let e of i) e.segmentId === t && (e.offset <= r ? e.offset = r === 0 ? 1 : e.offset / r : (e.segmentId = n, e.offset = r === 1 ? 0 : (e.offset - r) / (1 - r)));
}
function tn(e, t) {
	H(e);
	let n = e.waypoints.find(({ id: e }) => e === t.waypointId);
	if (!n) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	let { latitude: r, longitude: i } = t.coordinate;
	return n.coordinate.latitude === r && n.coordinate.longitude === i ? !1 : (n.coordinate = B(t.coordinate), !0);
}
function nn(e, t) {
	H(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	return e.waypoints.splice(n, 1), Pn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: n }) => e === t.waypointId || n === t.waypointId).map(({ id: e }) => e))), !0;
}
function rn(e, t) {
	H(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	if (!Number.isInteger(t.toIndex) || t.toIndex < 0 || t.toIndex >= e.waypoints.length) throw new u("invalid_waypoint_index", `Waypoint index ${t.toIndex} is outside the route.`);
	if (n === t.toIndex) return !1;
	let [r] = e.waypoints.splice(n, 1);
	return r ? (e.waypoints.splice(t.toIndex, 0, r), Pn(e, new Set(e.segments.map(({ id: e }) => e))), !0) : !1;
}
function an(e, t, n) {
	let r = t.label.trim();
	if (!r) throw new u("invalid_route_name", "Annotation type label cannot be empty.");
	let i = {
		id: n.createId(),
		label: r,
		color: t.color,
		...t.icon?.trim() ? { icon: t.icon.trim() } : {},
		...t.markerPresentation ? { markerPresentation: t.markerPresentation } : {}
	};
	return e.annotationTypes.push(B(i)), !0;
}
function on(e, t) {
	let n = e.annotationTypes.find(({ id: e }) => e === t.annotationTypeId);
	if (!n) throw cn(t.annotationTypeId);
	let r = !1;
	if (t.label !== void 0) {
		let e = t.label.trim();
		if (!e) throw new u("invalid_route_name", "Annotation type label cannot be empty.");
		n.label !== e && (n.label = e, r = !0);
	}
	if (t.color !== void 0 && n.color !== t.color && (n.color = t.color, r = !0), t.icon === null && n.icon !== void 0 && (delete n.icon, r = !0), typeof t.icon == "string") {
		let e = t.icon.trim();
		n.icon !== e && (n.icon = e, r = !0);
	}
	return t.markerPresentation === null && n.markerPresentation !== void 0 ? (delete n.markerPresentation, r = !0) : t.markerPresentation && JSON.stringify(t.markerPresentation) !== JSON.stringify(n.markerPresentation) && (n.markerPresentation = B(t.markerPresentation), r = !0), r;
}
function sn(e, t) {
	let n = e.annotationTypes.findIndex(({ id: e }) => e === t.annotationTypeId);
	if (n === -1) throw cn(t.annotationTypeId);
	if (e.sections.some(({ annotationTypeId: e }) => e === t.annotationTypeId) || e.markers.some(({ annotationTypeId: e }) => e === t.annotationTypeId)) throw new u("annotation_type_in_use", `Annotation type ${t.annotationTypeId} is in use.`);
	return e.annotationTypes.splice(n, 1), !0;
}
function cn(e) {
	return new u("annotation_type_not_found", `Annotation type ${e} was not found.`);
}
function ln(e, t, n) {
	_n(e, t.anchor), gn(e, t.annotationTypeId);
	let r = {
		id: n.createId(),
		anchor: t.anchor,
		...t.kind === void 0 ? {} : { kind: t.kind },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope },
		...t.variantScope === "all" ? { variantIds: e.variants?.map(({ id: e }) => e) ?? [] } : {},
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.label === void 0 ? {} : { label: t.label.trim() },
		...t.presentation ? { presentation: t.presentation } : {}
	};
	return e.markers.push(B(r)), t.variantScope === "all" && pn(e, r), !0;
}
function un(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = !1;
	if (t.kind === null && n.kind !== void 0 ? (delete n.kind, r = !0) : typeof t.kind == "string" && t.kind !== n.kind && (n.kind = t.kind, r = !0), t.anchor && (_n(e, t.anchor), (n.anchor.segmentId !== t.anchor.segmentId || n.anchor.offset !== t.anchor.offset) && (n.anchor = B(t.anchor), r = !0)), t.annotationTypeId === null && n.annotationTypeId !== void 0 ? (delete n.annotationTypeId, r = !0) : typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId && (gn(e, t.annotationTypeId), n.annotationTypeId = t.annotationTypeId, r = !0), t.label === null && n.label !== void 0) delete n.label, r = !0;
	else if (typeof t.label == "string") {
		let e = t.label.trim();
		n.label !== e && (n.label = e, r = !0);
	}
	return t.presentation === null && n.presentation !== void 0 ? (delete n.presentation, r = !0) : t.presentation && JSON.stringify(t.presentation) !== JSON.stringify(n.presentation) && (n.presentation = B(t.presentation), r = !0), t.data === null && n.data !== void 0 ? (delete n.data, r = !0) : t.data && JSON.stringify(t.data) !== JSON.stringify(n.data) && (n.data = t.data, r = !0), r && mn(e, n), r;
}
function dn(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) V(e, t);
	let a = hn(e.segments, n.anchor);
	if (a === void 0) throw new u("invalid_route_anchor", "Marker anchor must be on the route.");
	let o = r.length > 0 && i.size === r.length, s = {
		...n,
		variantIds: [...i],
		...o ? { variantScope: "all" } : {}
	};
	o || delete s.variantScope;
	for (let t of r) {
		let r = t.markers?.find(({ id: e }) => e === n.id);
		if (!i.has(t.id)) {
			r && (t.markers = t.markers?.filter(({ id: e }) => e !== n.id));
			continue;
		}
		let c = t.id === e.activeVariantId ? n.anchor : jn(e, t, [a, a], [n.anchor, n.anchor])?.[0];
		if (!c) throw new u("invalid_route_anchor", `Marker could not be placed on route ${t.name}.`);
		let l = B({
			...s,
			anchor: c
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.markers ??= [], t.markers.push(l));
	}
	return o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, n.variantIds = [...i], !0;
}
function fn(e, t) {
	let n = e.markers.findIndex(({ id: e }) => e === t.markerId);
	if (n === -1) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let [r] = e.markers.splice(n, 1);
	if (r?.variantIds) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.markers = t.markers?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function pn(e, t) {
	let n = hn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = jn(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && (r.markers ??= [], r.markers.push(B({
			...t,
			anchor: i
		})));
	}
}
function mn(e, t) {
	if (!t.variantIds) return;
	let n = hn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId || !t.variantIds.includes(r.id)) continue;
		let i = r.markers?.find(({ id: e }) => e === t.id), a = jn(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && a && (Object.assign(i, B({
			...t,
			anchor: a
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function hn(e, t) {
	let n = e.map(({ geometry: e }) => rt(e)), r = n.reduce((e, t) => e + t, 0), i = e.findIndex(({ id: e }) => e === t.segmentId);
	if (r !== 0 && i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
}
function gn(e, t) {
	if (t !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t)) throw cn(t);
}
function _n(e, t) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId) || !Sn(t.offset)) throw new u("invalid_route_anchor", "Marker anchor must be on the route.");
}
function vn(e, t, n) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId)) throw new u("segment_not_found", `Segment ${t.segmentId} was not found.`);
	return bn(e, {
		start: {
			segmentId: t.segmentId,
			offset: 0
		},
		end: {
			segmentId: t.segmentId,
			offset: 1
		},
		annotationTypeId: t.annotationTypeId,
		name: t.name,
		style: t.style,
		variantScope: t.variantScope
	}, n);
}
function yn(e, t, n) {
	return bn(e, t, n);
}
function bn(e, t, n) {
	let [r, i] = xn(e, t.start, t.end);
	if (t.annotationTypeId !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw cn(t.annotationTypeId);
	let a = {
		id: n.createId(),
		start: r,
		end: i,
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.name === void 0 ? {} : { name: t.name.trim() },
		...t.style === void 0 ? {} : { style: t.style },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope }
	};
	return e.sections.push(B(a)), t.variantScope === "all" && On(e, a), !0;
}
function xn(e, t, n) {
	let r = e.segments.findIndex(({ id: e }) => e === t.segmentId), i = e.segments.findIndex(({ id: e }) => e === n.segmentId);
	if (r === -1 || i === -1 || !Sn(t.offset) || !Sn(n.offset)) throw new u("invalid_route_anchor", "Section anchors must be on the route.");
	return r > i || r === i && t.offset > n.offset ? [n, t] : [t, n];
}
function Sn(e) {
	return Number.isFinite(e) && e >= 0 && e <= 1;
}
function Cn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = !1;
	if (t.start || t.end) {
		let [i, a] = xn(e, t.start ?? n.start, t.end ?? n.end);
		(i.segmentId !== n.start.segmentId || i.offset !== n.start.offset || a.segmentId !== n.end.segmentId || a.offset !== n.end.offset) && (n.start = B(i), n.end = B(a), r = !0);
	}
	if (t.name === null && n.name !== void 0 && (delete n.name, r = !0), typeof t.name == "string") {
		let e = t.name.trim();
		n.name !== e && (n.name = e, r = !0);
	}
	if (t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, B(t.style)), r = !0), t.annotationTypeId === null && n.annotationTypeId !== void 0) delete n.annotationTypeId, r = !0;
	else if (typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId) {
		if (!e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw cn(t.annotationTypeId);
		n.annotationTypeId = t.annotationTypeId, r = !0;
	}
	if (t.externalReferences !== void 0) {
		let e = t.externalReferences?.map(wn) ?? [];
		Tn(n.externalReferences ?? [], e) || (e.length === 0 ? delete n.externalReferences : n.externalReferences = B(e), r = !0);
	}
	return r && t.applyTo === "linked" && kn(e, n), r;
}
function wn(e) {
	let t = e.providerId.trim(), n = e.externalId.trim(), r = e.url.trim();
	if (!t || !n || !r) throw new u("invalid_external_reference", "External references require a provider, identifier, and URL.");
	return {
		providerId: t,
		externalId: n,
		url: r,
		...e.label?.trim() ? { label: e.label.trim() } : {}
	};
}
function Tn(e, t) {
	return e.length === t.length && e.every((e, n) => {
		let r = t[n];
		return r !== void 0 && e.providerId === r.providerId && e.externalId === r.externalId && e.url === r.url && e.label === r.label;
	});
}
function En(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) V(e, t);
	let a = An(e.segments, n);
	if (!a) throw new u("invalid_route_anchor", "Section anchors must be on the route.");
	let o = r.length > 0 && i.size === r.length, s = {
		...n,
		...o ? { variantScope: "all" } : {}
	};
	o || delete s.variantScope;
	for (let t of r) {
		let r = t.sections?.find(({ id: e }) => e === n.id);
		if (!i.has(t.id)) {
			r && (t.sections = t.sections?.filter(({ id: e }) => e !== n.id));
			continue;
		}
		let c = t.id === e.activeVariantId ? [n.start, n.end] : jn(e, t, a, [n.start, n.end]);
		if (!c) throw new u("invalid_route_anchor", `Section could not be placed on route ${t.name}.`);
		let l = B({
			...s,
			start: c[0],
			end: c[1]
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.sections ??= [], t.sections.push(l));
	}
	let c = e.activeVariantId;
	return c && !i.has(c) ? e.sections = e.sections.filter(({ id: e }) => e !== n.id) : o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, !0;
}
function Dn(e, t) {
	let n = e.sections.findIndex(({ id: e }) => e === t.sectionId);
	if (n === -1) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let [r] = e.sections.splice(n, 1);
	if (r) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.sections = t.sections?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function On(e, t) {
	let n = An(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = jn(e, r, n, [t.start, t.end]);
		i && (r.sections ??= [], r.sections.push(B({
			...t,
			start: i[0],
			end: i[1]
		})));
	}
}
function kn(e, t) {
	let n = An(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = r.sections?.find(({ id: e }) => e === t.id), a = jn(e, r, n, [t.start, t.end]);
		i && a && (Object.assign(i, B({
			...t,
			start: a[0],
			end: a[1]
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function An(e, t) {
	let n = e.map(({ geometry: e }) => rt(e)), r = n.reduce((e, t) => e + t, 0);
	if (r === 0) return;
	let i = (t) => {
		let i = e.findIndex(({ id: e }) => e === t.segmentId);
		if (i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
	}, a = i(t.start), o = i(t.end);
	return a === void 0 || o === void 0 ? void 0 : [a, o];
}
function jn(e, t, n, r) {
	let i = e.variantNetwork;
	if (!i || !t.traversal) return;
	let a = t.traversal.flatMap(({ segmentId: e, direction: t }) => {
		let n = i.segments.find(({ id: t }) => t === e);
		return n ? [{
			segmentId: e,
			direction: t,
			length: rt(n.geometry)
		}] : [];
	}), o = a.reduce((e, { length: t }) => e + t, 0);
	if (o === 0) return;
	let s = (e) => {
		let t = o * Math.max(0, Math.min(1, e)), n = 0;
		for (let [e, r] of a.entries()) {
			if (n + r.length >= t || e === a.length - 1) return {
				segmentId: r.segmentId,
				offset: r.length === 0 ? 0 : (t - n) / r.length
			};
			n += r.length;
		}
	}, c = Mn(e, t, r[0]) ?? s(n[0]), l = Mn(e, t, r[1]) ?? s(n[1]);
	if (c && l) return Nn(t, c, l);
}
function Mn(e, t, n) {
	let r = e.variantNetwork, i = e.segments.find(({ id: e }) => e === n.segmentId), a = i ? ct(i.geometry, n.offset) : void 0;
	if (!r || !a) return;
	let o;
	for (let { segmentId: e, direction: n } of t.traversal ?? []) {
		let t = r.segments.find(({ id: t }) => t === e);
		if (!t) continue;
		let i = ot(t.geometry, a), s = ct(t.geometry, i);
		if (!s) continue;
		let c = it(a, s);
		(!o || c < o.distanceMeters) && (o = {
			anchor: {
				segmentId: e,
				offset: n === "forward" ? i : 1 - i
			},
			distanceMeters: c
		});
	}
	return o && o.distanceMeters <= yt ? o.anchor : void 0;
}
function Nn(e, t, n) {
	let r = e.traversal ?? [], i = r.findIndex(({ segmentId: e }) => e === t.segmentId), a = r.findIndex(({ segmentId: e }) => e === n.segmentId);
	return i > a || i === a && t.offset > n.offset ? [n, t] : [t, n];
}
function Pn(e, t) {
	e.segments = e.segments.filter(({ id: e }) => !t.has(e)), e.sections = e.sections.filter(({ start: e, end: n }) => !t.has(e.segmentId) && !t.has(n.segmentId)), e.markers = e.markers.filter(({ anchor: e }) => !t.has(e.segmentId));
}
function H(e) {
	if (e.geometryLocked) throw new u("geometry_locked", "Route geometry is locked.");
}
function Fn(e) {
	throw Error(`Unhandled command: ${JSON.stringify(e)}`);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/route-editor.ts
var In = class {
	#e;
	#t = new Qe();
	#n = /* @__PURE__ */ new Set();
	#r;
	#i;
	constructor(e, t = {}) {
		this.#e = R(i(e), !0), this.#r = t.createId ?? (() => crypto.randomUUID()), this.#i = t.now ?? (() => /* @__PURE__ */ new Date());
	}
	get document() {
		return this.#e;
	}
	get canUndo() {
		return this.#t.canUndo;
	}
	get canRedo() {
		return this.#t.canRedo;
	}
	execute(e, t = {}) {
		let n = this.#e, [r, i, a] = Xe(this.#e, (t) => {
			bt(t, e, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup), this.#e = r, r !== n && this.#a({
			type: "command",
			command: e
		}), r;
	}
	executeAll(e, t = {}) {
		let n = this.#e, [r, i, a] = Xe(this.#e, (t) => {
			for (let n of e) bt(t, n, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup), this.#e = r, r !== n && this.#a({
			type: "commands",
			commands: e
		}), r;
	}
	replaceDocument(e) {
		return this.#e = R(i(e), !0), this.#t.clear(), this.#a({ type: "document.replace" }), this.#e;
	}
	undo() {
		let e = this.#e;
		return this.#e = this.#t.undo(this.#e), this.#e !== e && this.#a({ type: "history.undo" }), this.#e;
	}
	redo() {
		let e = this.#e;
		return this.#e = this.#t.redo(this.#e), this.#e !== e && this.#a({ type: "history.redo" }), this.#e;
	}
	subscribe(e) {
		return this.#n.add(e), () => {
			this.#n.delete(e);
		};
	}
	#a(e) {
		for (let t of this.#n) t(this.#e, e);
	}
};
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/annotation-geo-json.ts
function Ln(e, t, n, r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Map()) {
	let a = new Map(e.segments.map((e) => [e.id, e])), o = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.markers.flatMap((e) => {
			let s = a.get(e.anchor.segmentId), c = s ? ct(s.geometry, e.anchor.offset) : void 0;
			if (!c) return [];
			let l = e.annotationTypeId ? o.get(e.annotationTypeId) : void 0, u = e.kind ? i.get(e.kind) : void 0, d = {
				...u?.presentation,
				...l?.markerPresentation,
				...e.presentation,
				label: {
					...l?.markerPresentation?.label,
					...e.presentation?.label
				}
			}, f = d.assetId && r.has(d.assetId) ? d.assetId : void 0;
			return [{
				type: "Feature",
				id: e.id,
				properties: {
					color: d.color ?? l?.color ?? "#7c3aed",
					glyph: d.glyph ?? l?.icon ?? ((e.label ?? l?.label ?? u?.label ?? "M").trim().charAt(0).toUpperCase() || "M"),
					label: e.label ?? l?.label ?? u?.label ?? "Marker",
					labelVisible: d.label.visible ?? !1,
					labelColor: d.label.color ?? "#0f172a",
					labelSize: d.label.size ?? 12,
					labelHaloColor: d.label.haloColor ?? "rgba(255,255,255,0.94)",
					labelHaloWidth: d.label.haloWidth ?? 2,
					labelOffset: d.label.offset ?? [0, 1.5],
					size: d.size ?? 1,
					opacity: d.opacity ?? 1,
					rotation: d.rotation ?? 0,
					anchor: d.anchor ?? "center",
					allowOverlap: d.allowOverlap ?? !1,
					offset: d.offset ?? [0, 0],
					...f ? { assetId: f } : {},
					markerId: e.id
				},
				geometry: {
					type: "Point",
					coordinates: e.id === t && n ? n : Vn(c)
				}
			}];
		})
	};
}
function Rn(e, t, n) {
	let r = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((i) => {
			let a = i.annotationTypeId ? r.get(i.annotationTypeId) : void 0;
			return ["start", "end"].flatMap((r) => {
				let o = i[r], s = e.segments.find(({ id: e }) => e === o.segmentId), c = s ? ct(s.geometry, o.offset) : void 0;
				if (!c) return [];
				let l = t?.sectionId === i.id && t.boundary === r && n;
				return [{
					type: "Feature",
					id: `${i.id}:${r}`,
					properties: {
						sectionId: i.id,
						boundary: r,
						label: r === "start" ? "S" : "E",
						color: i.style?.color ?? a?.color ?? e.style.color ?? "#2563eb"
					},
					geometry: {
						type: "Point",
						coordinates: l || Vn(c)
					}
				}];
			});
		})
	};
}
function zn(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = Bn(e, n);
			if (r.length < 2) return [];
			let i = n.annotationTypeId ? t.get(n.annotationTypeId) : void 0;
			return [{
				type: "Feature",
				id: n.id,
				properties: {
					sectionId: n.id,
					color: n.style?.color ?? i?.color ?? e.style.color ?? "#2563eb",
					animated: n.style?.animation?.enabled === !0,
					animationType: n.style?.animation?.enabled === !0 ? n.style.animation.type ?? "pulse" : "",
					label: e.labels?.sectionNames === !1 ? "" : n.name ?? i?.label ?? "",
					opacity: n.style?.opacity ?? e.style.opacity ?? 1,
					pattern: n.style?.pattern?.id ?? "",
					width: n.style?.width ?? e.style.width ?? 4
				},
				geometry: {
					type: "LineString",
					coordinates: r.map(Vn)
				}
			}];
		})
	};
}
function Bn(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return [];
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = st(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.longitude !== e.longitude || t.latitude !== e.latitude) && i.push(e);
		}
	}
	return i;
}
function Vn(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var U = "the-mapper-route-alternatives", Hn = "the-mapper-route-alternatives-casing", Un = "the-mapper-route-alternatives", Wn = "the-mapper-route-alternatives-labels", Gn = "the-mapper-route-alternatives-hit-area", W = "the-mapper-route", Kn = "the-mapper-route-shadow", qn = "the-mapper-route-casing", G = "the-mapper-route", Jn = "the-mapper-route-pattern", K = "the-mapper-route-arrows", Yn = "the-mapper-route-label", Xn = "the-mapper-route-overlays", Zn = "the-mapper-route-overlays-dashed", Qn = "the-mapper-route-overlays-dotted", $n = "the-mapper-direction-", er = "the-mapper-pattern-", tr = "the-mapper-route-drag", nr = "the-mapper-route-drag", rr = "the-mapper-route-hit-area", ir = "the-mapper-route-hit-area", ar = "the-mapper-sections", or = "the-mapper-section-casing", sr = "the-mapper-sections", cr = "the-mapper-section-patterns", lr = "the-mapper-section-labels", ur = "the-mapper-section-boundaries", dr = "the-mapper-section-boundary-shadows", fr = "the-mapper-section-boundaries", pr = "the-mapper-section-boundary-labels", q = "the-mapper-markers", mr = "the-mapper-marker-shadows", hr = "the-mapper-markers", gr = "the-mapper-marker-assets", _r = "the-mapper-marker-overlap-assets", vr = "the-mapper-marker-labels", yr = "the-mapper-marker-text", br = "the-mapper-marker-asset-", J = "the-mapper-waypoints", Y = "the-mapper-waypoint-hit-area", xr = "the-mapper-waypoint-shadows", Sr = "the-mapper-waypoints", Cr = "the-mapper-waypoint-labels", wr = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new Tr(e, t, this.runtime, this.options);
	}
}, Tr = class {
	container;
	runtime;
	options;
	document;
	alternatives = [];
	listeners = /* @__PURE__ */ new Set();
	map;
	draggedWaypointId;
	hoveredWaypointId;
	draggedAnnotation;
	lineDrag;
	suppressClickUntil = 0;
	waypointDragStart;
	waypointDragCoordinate;
	waypointDragMoved = !1;
	gradientAnimationFrame;
	gradientAnimationStartedAt = 0;
	alternativeAnimationFrame;
	alternativeAnimationStartedAt = 0;
	sectionAnimationFrame;
	sectionAnimationStartedAt = 0;
	sectionPatternUpdatedAt = 0;
	alternativeStyleResources = [];
	contributionSessions = new globalThis.Map();
	waypointsVisible = !0;
	ready = !1;
	unsubscribeAssets;
	unsubscribeMarkerKinds;
	unsubscribeContributions;
	constructor(e, t, n, r) {
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? Qr(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render()), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: Z(r.center ?? {
				longitude: -79.8711,
				latitude: 43.2557
			}),
			zoom: r.zoom ?? 12
		}), this.map.addControl(n.createNavigationControl(), "top-right"), this.map.on("error", (e) => {
			this.emit({
				type: "renderer.error",
				error: e.error instanceof Error ? e.error : Error(String(e.error))
			});
		}), this.map.on("mousedown", () => {
			this.suppressClickUntil = 0;
		}), this.map.on("touchstart", () => {
			this.suppressClickUntil = 0;
		}), this.map.on("click", (e) => {
			if (Date.now() < this.suppressClickUntil) return;
			let t = this.targetAt(e.point);
			t.kind === "map" ? this.emit({
				type: "map.click",
				coordinate: {
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat
				}
			}) : this.emit({
				type: "target.activate",
				target: t,
				coordinate: {
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat
				},
				screenPoint: {
					x: e.point.x,
					y: e.point.y
				},
				trigger: "primary"
			});
		}), this.map.on("contextmenu", (e) => {
			e.originalEvent.preventDefault(), this.emit({
				type: "target.activate",
				target: this.targetAt(e.point),
				coordinate: {
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat
				},
				screenPoint: {
					x: e.point.x,
					y: e.point.y
				},
				trigger: "context"
			});
		}), this.map.on("styledataloading", () => {
			this.ready = !1;
		}), this.map.on("style.load", () => {
			this.ready = !0;
			for (let e of this.imageRegistry()?.values() ?? []) this.setRendererImage(e);
			this.addRouteLayers(), this.setWaypointVisibility(this.waypointsVisible), this.render();
		}), this.map.on("load", () => {
			this.addWaypointDragging(), this.addAnnotationDragging(), this.addLineDragging(), this.render();
			for (let e of this.options.contributions?.values() ?? []) this.mountContribution(e);
		});
	}
	setDocument(e) {
		this.document = this.options.decorativePatterns === !1 ? Qr(e) : e, this.render();
		for (let t of this.contributionSessions.values()) t.setDocument?.(e);
	}
	setRouteAlternatives(e) {
		if (this.alternatives = this.options.decorativePatterns === !1 ? e.map((e) => e.style?.pattern ? {
			...e,
			style: {
				...e.style,
				pattern: void 0
			}
		} : e) : e, this.ready) {
			X(this.map, U).setData(Gr(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(Sr, "visibility", t), this.map.setLayoutProperty(Y, "visibility", t), this.map.setLayoutProperty(xr, "visibility", t), this.map.setLayoutProperty(Cr, "visibility", t);
	}
	fitToRoute() {
		let e = Vr(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(Z(t));
		for (let t of e.slice(1)) n.extend(Z(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: Z(e),
			zoom: Math.max(this.map.getZoom(), 15)
		});
	}
	subscribe(e) {
		return this.listeners.add(e), () => this.listeners.delete(e);
	}
	destroy() {
		this.gradientAnimationFrame !== void 0 && cancelAnimationFrame(this.gradientAnimationFrame), this.alternativeAnimationFrame !== void 0 && cancelAnimationFrame(this.alternativeAnimationFrame), this.sectionAnimationFrame !== void 0 && cancelAnimationFrame(this.sectionAnimationFrame);
		for (let e of [...this.contributionSessions.keys()].reverse()) this.removeContribution(e);
		this.unsubscribeContributions?.(), this.listeners.clear(), this.unsubscribeAssets?.(), this.unsubscribeMarkerKinds?.();
		try {
			this.map.remove();
		} catch {}
	}
	addRouteLayers() {
		this.map.addSource(U, {
			type: "geojson",
			data: Gr(this.alternatives)
		}), this.map.addLayer({
			id: Hn,
			type: "line",
			source: U,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#ffffff",
				"line-opacity": ["get", "casingOpacity"],
				"line-width": [
					"+",
					["get", "width"],
					3
				]
			}
		}), this.map.addLayer({
			id: Un,
			type: "line",
			source: U,
			filter: [
				"!=",
				["get", "placement"],
				"above-route"
			],
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: Wn,
			type: "symbol",
			source: U,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 11,
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#334155",
				"text-halo-color": "rgba(255,255,255,0.92)",
				"text-halo-width": 3
			}
		}), this.map.addLayer({
			id: Gn,
			type: "line",
			source: U,
			filter: [
				"==",
				["get", "interactive"],
				!0
			],
			paint: {
				"line-color": "#000000",
				"line-opacity": .01,
				"line-width": 18
			}
		}), this.map.on("mouseenter", Gn, () => {
			this.map.getCanvas().style.cursor = "pointer";
		}), this.map.on("mouseleave", Gn, () => {
			this.map.getCanvas().style.cursor = "";
		}), this.renderAlternativeStyles(), this.map.addSource(W, {
			type: "geojson",
			data: Hr(this.document),
			lineMetrics: !0
		}), this.map.addLayer({
			id: Kn,
			type: "line",
			source: W,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": this.options.routeAppearance?.shadowColor ?? "#0f172a",
				"line-opacity": this.options.routeAppearance?.shadowOpacity ?? .18,
				"line-blur": this.options.routeAppearance?.shadowBlur ?? 1.2,
				"line-translate": [0, 1],
				"line-width": 12
			}
		}), this.map.addLayer({
			id: qn,
			type: "line",
			source: W,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": this.options.routeAppearance?.casingColor ?? "#ffffff",
				"line-opacity": this.options.routeAppearance?.casingOpacity ?? .88,
				"line-width": 9
			}
		}), this.map.addLayer({
			id: G,
			type: "line",
			source: W,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			}
		});
		for (let e of kr()) {
			let t = Nr(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		for (let e of this.options.linePatterns ?? []) {
			let t = Nr(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		this.map.addLayer({
			id: Jn,
			type: "line",
			source: W,
			layout: {
				"line-cap": "round",
				"line-join": "round",
				visibility: "none"
			},
			paint: {
				"line-pattern": Nr("dots"),
				"line-width": 5
			}
		});
		for (let e of Or()) {
			let t = Mr(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		for (let e of this.options.directionIcons ?? []) {
			let t = Mr(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		this.map.addLayer({
			id: Xn,
			type: "line",
			source: U,
			filter: [
				"==",
				["get", "placement"],
				"above-route"
			],
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: Zn,
			type: "line",
			source: U,
			filter: [
				"all",
				[
					"==",
					["get", "placement"],
					"above-route"
				],
				[
					"==",
					["get", "decoration"],
					"dashed"
				]
			],
			layout: {
				"line-cap": "butt",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "decorationColor"],
				"line-opacity": ["get", "opacity"],
				"line-width": 3,
				"line-dasharray": [2, 2]
			}
		}), this.map.addLayer({
			id: Qn,
			type: "line",
			source: U,
			filter: [
				"all",
				[
					"==",
					["get", "placement"],
					"above-route"
				],
				[
					"==",
					["get", "decoration"],
					"dotted"
				]
			],
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "decorationColor"],
				"line-opacity": ["get", "opacity"],
				"line-width": 3,
				"line-dasharray": [.1, 2]
			}
		}), this.map.addLayer({
			id: K,
			type: "symbol",
			source: W,
			layout: {
				"symbol-placement": "line",
				"symbol-spacing": 160,
				"icon-image": Mr("chevron"),
				"icon-keep-upright": !1,
				"icon-rotation-alignment": "map",
				"icon-size": .95,
				"icon-padding": 2
			},
			paint: {
				"icon-color": "#ffffff",
				"icon-halo-color": "rgba(0,0,0,0)",
				"icon-halo-width": 0
			}
		}), this.map.addLayer({
			id: Yn,
			type: "symbol",
			source: W,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 12,
				"text-offset": [0, -1.2],
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#0f172a",
				"text-halo-color": "rgba(255,255,255,0.96)",
				"text-halo-width": 2
			}
		}), this.map.addSource(tr, {
			type: "geojson",
			data: qr()
		}), this.map.addLayer({
			id: nr,
			type: "line",
			source: tr,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#f59e0b",
				"line-dasharray": [2, 2],
				"line-width": 4
			}
		}), this.map.addSource(rr, {
			type: "geojson",
			data: Jr(this.document)
		}), this.map.addLayer({
			id: ir,
			type: "line",
			source: rr,
			paint: {
				"line-color": "#000000",
				"line-opacity": .01,
				"line-width": 20
			}
		}), this.map.addSource(ar, {
			type: "geojson",
			data: zn(this.document)
		}), this.map.addLayer({
			id: or,
			type: "line",
			source: ar,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#ffffff",
				"line-opacity": .94,
				"line-width": [
					"+",
					["get", "width"],
					4
				]
			}
		}), this.map.addLayer({
			id: sr,
			type: "line",
			source: ar,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: cr,
			type: "line",
			source: ar,
			filter: [
				"!=",
				["get", "pattern"],
				""
			],
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-pattern": ["image", [
					"concat",
					er,
					["get", "pattern"]
				]],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: lr,
			type: "symbol",
			source: ar,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 12,
				"text-offset": [0, -1.1],
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#111827",
				"text-halo-color": "#ffffff",
				"text-halo-width": 2
			}
		}), this.map.addSource(ur, {
			type: "geojson",
			data: Rn(this.document)
		}), this.map.addLayer({
			id: dr,
			type: "circle",
			source: ur,
			paint: Er(10)
		}), this.map.addLayer({
			id: fr,
			type: "circle",
			source: ur,
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": 7,
				"circle-stroke-color": "#ffffff",
				"circle-stroke-width": 2
			}
		}), this.map.addLayer({
			id: pr,
			type: "symbol",
			source: ur,
			layout: {
				"text-field": ["get", "label"],
				"text-size": 10,
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": "#ffffff" }
		}), this.map.addSource(q, {
			type: "geojson",
			data: Ln(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())
		}), this.map.addLayer({
			id: mr,
			type: "circle",
			source: q,
			filter: ["!", ["has", "assetId"]],
			paint: Er(12)
		}), this.map.addLayer({
			id: hr,
			type: "circle",
			source: q,
			filter: ["!", ["has", "assetId"]],
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": [
					"*",
					9,
					["get", "size"]
				],
				"circle-opacity": ["get", "opacity"],
				"circle-stroke-color": "#ffffff",
				"circle-stroke-width": 2
			}
		}), this.map.addLayer({
			id: vr,
			type: "symbol",
			source: q,
			filter: ["!", ["has", "assetId"]],
			layout: {
				"text-field": ["get", "glyph"],
				"text-size": [
					"*",
					11,
					["get", "size"]
				],
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#ffffff",
				"text-opacity": ["get", "opacity"]
			}
		}), this.map.addLayer(Zr(gr, !1)), this.map.addLayer(Zr(_r, !0)), this.map.addLayer({
			id: yr,
			type: "symbol",
			source: q,
			filter: [
				"==",
				["get", "labelVisible"],
				!0
			],
			layout: {
				"text-field": ["get", "label"],
				"text-size": ["get", "labelSize"],
				"text-offset": ["get", "labelOffset"],
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": ["get", "labelColor"],
				"text-halo-color": ["get", "labelHaloColor"],
				"text-halo-width": ["get", "labelHaloWidth"]
			}
		}), this.map.on("mouseenter", ir, () => {
			this.map.getCanvas().style.cursor = this.document.geometryLocked ? "pointer" : "grab";
		}), this.map.on("mouseleave", ir, () => {
			this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		}), this.map.addSource(J, {
			type: "geojson",
			data: Yr(this.document, void 0, void 0, this.options.waypointStyle)
		}), this.map.addLayer({
			id: Y,
			type: "circle",
			source: J,
			paint: {
				"circle-radius": [
					"case",
					[
						"==",
						["get", "kind"],
						"via"
					],
					12,
					[
						"+",
						["get", "radius"],
						4
					]
				],
				"circle-opacity": .01
			}
		}), this.map.addLayer({
			id: xr,
			type: "circle",
			source: J,
			filter: [
				"!=",
				["get", "kind"],
				"via"
			],
			paint: {
				...Er(7),
				"circle-radius": [
					"+",
					["get", "radius"],
					2
				]
			}
		}), this.map.addLayer({
			id: Sr,
			type: "circle",
			source: J,
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": [
					"case",
					[
						"all",
						[
							"==",
							["get", "kind"],
							"via"
						],
						[
							"boolean",
							["feature-state", "hover"],
							!1
						]
					],
					6,
					["get", "radius"]
				],
				"circle-opacity": [
					"case",
					[
						"==",
						["get", "kind"],
						"via"
					],
					.55,
					1
				],
				"circle-stroke-color": this.options.waypointStyle?.strokeColor ?? "#ffffff",
				"circle-stroke-width": 2.5
			}
		}), this.map.addLayer({
			id: Cr,
			type: "symbol",
			source: J,
			filter: [
				"!=",
				["get", "icon"],
				""
			],
			layout: {
				"text-field": ["get", "icon"],
				"text-size": 10,
				...Q(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": ["get", "textColor"] }
		});
	}
	addWaypointDragging() {
		this.map.on("mouseenter", Y, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", Y, () => {
			this.setHoveredWaypoint(void 0), this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		});
		let e = (e) => {
			let t = e.originalEvent.touches;
			if (this.document.geometryLocked || (t ? t.length !== 1 : e.originalEvent.button !== 0)) return;
			let n = e.features?.[0], r = n?.properties?.waypointId ?? n?.id;
			r !== void 0 && (e.preventDefault(), this.draggedWaypointId = String(r), this.waypointDragStart = {
				x: e.point.x,
				y: e.point.y
			}, this.waypointDragMoved = !1, this.waypointDragCoordinate = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}, this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing");
		}, t = (e) => {
			this.draggedWaypointId && this.waypointDragStart && (this.waypointDragMoved ||= Math.hypot(e.point.x - this.waypointDragStart.x, e.point.y - this.waypointDragStart.y) >= 4, this.waypointDragMoved && (this.waypointDragCoordinate = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}, X(this.map, J).setData(Yr(this.document, this.draggedWaypointId, [e.lngLat.lng, e.lngLat.lat], this.options.waypointStyle))));
		}, n = (e) => {
			let t = this.draggedWaypointId, n = this.waypointDragCoordinate, r = this.waypointDragStart;
			t && n && r && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, X(this.map, J).setData(Yr(this.document, void 0, void 0, this.options.waypointStyle)), this.emit(this.waypointDragMoved ? {
				type: "waypoint.move",
				waypointId: t,
				coordinate: n
			} : {
				type: "target.activate",
				target: {
					kind: "waypoint",
					waypointId: t
				},
				coordinate: n,
				screenPoint: {
					x: r.x,
					y: r.y
				},
				trigger: "primary"
			}));
		};
		this.map.on("mousedown", Y, e), this.map.on("touchstart", Y, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), X(this.map, J).setData(Yr(this.document, void 0, void 0, this.options.waypointStyle));
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: J,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: J,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			hr,
			gr,
			_r,
			fr
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			hr,
			gr,
			_r
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", fr, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0]?.properties, n = t?.sectionId, r = t?.boundary;
			typeof n != "string" || r !== "start" && r !== "end" || (e.preventDefault(), this.draggedAnnotation = {
				kind: "section",
				sectionId: n,
				boundary: r
			}, this.startAnnotationDrag());
		}), this.map.on("mousemove", (e) => {
			let t = this.draggedAnnotation;
			if (!t) return;
			let n = [e.lngLat.lng, e.lngLat.lat];
			t.kind === "marker" ? X(this.map, q).setData(Ln(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : X(this.map, ur).setData(Rn(this.document, t, n));
		}), this.map.on("mouseup", (e) => {
			let t = this.draggedAnnotation;
			if (!t) return;
			this.draggedAnnotation = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab";
			let n = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			};
			this.emit(t.kind === "marker" ? {
				type: "marker.move",
				markerId: t.markerId,
				coordinate: n
			} : {
				type: "section.boundary.move",
				sectionId: t.sectionId,
				boundary: t.boundary,
				coordinate: n
			});
		});
	}
	startAnnotationDrag() {
		this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing";
	}
	addLineDragging() {
		this.map.on("mousedown", (e) => {
			if (this.document.geometryLocked || e.originalEvent.button !== 0 || this.pointFeatureAt(e.point)) return;
			let t = this.segmentAt(e.point);
			t && (e.preventDefault(), this.lineDrag = {
				segmentId: t,
				start: {
					x: e.point.x,
					y: e.point.y
				},
				moved: !1
			}, this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing");
		}), this.map.on("mousemove", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			let n = t.moved || Math.hypot(e.point.x - t.start.x, e.point.y - t.start.y) >= 4;
			this.lineDrag = {
				...t,
				moved: n
			}, n && X(this.map, tr).setData(Kr(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", X(this.map, tr).setData(qr()), this.suppressClickUntil = Date.now() + 500;
			let n = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			};
			this.emit(t.moved ? {
				type: "segment.move",
				segmentId: t.segmentId,
				coordinate: n
			} : {
				type: "target.activate",
				target: {
					kind: "segment",
					segmentId: t.segmentId
				},
				coordinate: n,
				screenPoint: {
					x: e.point.x,
					y: e.point.y
				},
				trigger: "primary"
			});
		});
	}
	targetAt(e) {
		let t = this.featureAt(e, Y), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, _r) ?? this.featureAt(e, gr) ?? this.featureAt(e, hr), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, fr)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, sr), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Gn), u = l?.properties?.alternativeId ?? l?.id;
		return u === void 0 ? { kind: "map" } : {
			kind: "alternative",
			alternativeId: String(u)
		};
	}
	featureAt(e, t) {
		return this.map.getLayer(t) ? this.map.queryRenderedFeatures([e.x, e.y], { layers: [t] })[0] : void 0;
	}
	pointFeatureAt(e) {
		return this.map.queryRenderedFeatures([e.x, e.y], { layers: [
			Y,
			hr,
			gr,
			_r,
			fr
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = Dr(e, this.map.project(Z(i)), this.map.project(Z(a)));
			(!t || o < t.distance) && (t = {
				id: n.id,
				distance: o
			});
		}
		return t && t.distance <= 12 ? t.id : void 0;
	}
	imageRegistry() {
		return this.options.assets ?? this.options.markerAssets;
	}
	mountContribution(e) {
		if (!e.renderers || e.renderers.includes(this.runtime.id)) try {
			let t = e.mount({
				map: this.map,
				rendererId: this.runtime.id,
				container: this.container,
				assets: this.imageRegistry(),
				imageId: (e, t) => `${t === "direction" ? $n : t === "pattern" ? er : br}${e}`,
				getDocument: () => this.document
			});
			this.contributionSessions.set(e.id, t ?? {});
		} catch (e) {
			this.emit({
				type: "renderer.error",
				error: e instanceof Error ? e : Error(String(e))
			});
		}
	}
	removeContribution(e) {
		let t = this.contributionSessions.get(e);
		if (t) {
			try {
				t.destroy?.();
			} catch (e) {
				this.emit({
					type: "renderer.error",
					error: e instanceof Error ? e : Error(String(e))
				});
			}
			this.contributionSessions.delete(e);
		}
	}
	markerAssetIds() {
		return new Set((this.imageRegistry()?.values() ?? []).map(({ id: e }) => e));
	}
	markerKinds() {
		return new globalThis.Map((this.options.markerKinds?.values() ?? []).map((e) => [e.id, e]));
	}
	updateRendererImage(e) {
		let t = e.type === "set" ? e.asset.id : e.id;
		for (let e of [
			br,
			$n,
			er
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			br,
			$n,
			er
		]) {
			let n = `${t}${e.id}`;
			this.map.hasImage(n) && this.map.removeImage(n), this.map.addImage(n, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
	}
	renderAlternativeStyles() {
		this.alternativeAnimationFrame !== void 0 && (cancelAnimationFrame(this.alternativeAnimationFrame), this.alternativeAnimationFrame = void 0);
		for (let e of [...this.alternativeStyleResources].reverse()) this.map.getLayer(e) && this.map.removeLayer(e), this.map.getSource(e) && this.map.removeSource(e);
		let e = [];
		this.alternatives.forEach((n, r) => {
			let i = n.style;
			if (!i || !i.pattern?.id && !i.dash && (i.gradient?.length ?? 0) < 2) return;
			let a = `${U}-style-${r}`;
			this.map.addSource(a, {
				type: "geojson",
				lineMetrics: !0,
				data: Gr([n])
			}), e.push(a);
			let o = i.width ?? n.width ?? 4, s = i.opacity ?? n.opacity ?? .72;
			if (i.dash) {
				let t = `${a}-casing`;
				if (this.map.addLayer({
					id: t,
					type: "line",
					source: a,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-color": "#ffffff",
						"line-width": o + 3,
						"line-opacity": s * .72,
						"line-dasharray": i.dash.map((e) => e * o / (o + 3))
					}
				}, Wn), e.push(t), !i.pattern?.id && (i.gradient?.length ?? 0) < 2) {
					let t = `${a}-solid`;
					this.map.addLayer({
						id: t,
						type: "line",
						source: a,
						layout: {
							"line-cap": "round",
							"line-join": "round"
						},
						paint: {
							"line-color": i.color ?? n.color ?? "#64748b",
							"line-width": o,
							"line-opacity": s,
							"line-dasharray": [...i.dash]
						}
					}, Wn), e.push(t);
				}
			}
			if ((i.gradient?.length ?? 0) >= 2) {
				let r = `${a}-gradient`;
				this.map.addLayer({
					id: r,
					type: "line",
					source: a,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-gradient": t(i),
						"line-opacity": i.opacity ?? n.opacity ?? .72,
						"line-width": o,
						...i.dash ? { "line-dasharray": [...i.dash] } : {}
					}
				}, Wn), e.push(r);
			}
			if (i.pattern?.id) {
				let t = `${a}-pattern`;
				this.map.addLayer({
					id: t,
					type: "line",
					source: a,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-pattern": Nr(i.pattern.id),
						"line-opacity": i.opacity ?? n.opacity ?? .72,
						"line-width": o,
						...i.dash ? { "line-dasharray": [...i.dash] } : {}
					}
				}, Wn), e.push(t);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = performance.now();
		let e = (n) => {
			this.alternatives.forEach(({ style: e }, r) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let i = `${U}-style-${r}-gradient`;
				if (!this.map.getLayer(i)) return;
				let a = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), o = 1 - (n - this.alternativeAnimationStartedAt) / a % 1;
				this.map.setPaintProperty(i, "line-gradient", t(e, o));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		X(this.map, W).setData(Hr(this.document)), X(this.map, rr).setData(Jr(this.document)), X(this.map, ar).setData(zn(this.document)), this.renderSectionAnimation(), X(this.map, ur).setData(Rn(this.document)), X(this.map, q).setData(Ln(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), X(this.map, J).setData(Yr(this.document, void 0, void 0, this.options.waypointStyle)), this.renderGradient(), this.map.setPaintProperty(G, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(Jn, "line-opacity", this.document.style.opacity ?? 1);
		let e = this.document.style.width ?? 5, t = this.document.style.dash, n = e + (this.options.routeAppearance?.casingWidth ?? 4), r = e + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(qn, "line-dasharray", t?.map((t) => t * e / n) ?? [1, 0]), this.map.setPaintProperty(Kn, "line-dasharray", t?.map((t) => t * e / r) ?? [1, 0]), this.map.setPaintProperty(Jn, "line-dasharray", t ? [...t] : [1, 0]);
		let i = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(qn, "line-opacity", i * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(Kn, "line-opacity", i * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(G, "line-width", e), this.map.setPaintProperty(Jn, "line-width", e), this.map.setPaintProperty(qn, "line-width", e + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(Kn, "line-width", e + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(G, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let a = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(Jn, "visibility", a ? "visible" : "none"), a) {
			let e = Nr(a);
			this.map.hasImage(e) && this.map.setPaintProperty(Jn, "line-pattern", e);
		}
		let o = this.document.style.direction;
		this.map.setLayoutProperty(K, "visibility", o?.enabled === !1 ? "none" : "visible");
		let s = Mr(o?.icon ?? "chevron");
		this.map.setLayoutProperty(K, "icon-image", this.map.hasImage(s) ? s : Mr("chevron")), this.map.setPaintProperty(K, "icon-color", o?.color ?? "#ffffff"), this.map.setPaintProperty(K, "icon-halo-color", o?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(K, "icon-halo-width", o?.haloWidth ?? 0), this.map.setPaintProperty(K, "icon-opacity", o?.opacity ?? 1), this.map.setLayoutProperty(K, "icon-size", o?.size ?? .95), this.map.setLayoutProperty(K, "symbol-spacing", o?.spacing ?? 160);
	}
	renderGradient() {
		if (!(this.document.style.gradientAnimation?.enabled === !0 && (this.document.style.gradient?.length ?? 0) >= 2)) {
			this.gradientAnimationFrame !== void 0 && (cancelAnimationFrame(this.gradientAnimationFrame), this.gradientAnimationFrame = void 0), this.map.setPaintProperty(G, "line-gradient", t(this.document.style));
			return;
		}
		if (this.gradientAnimationFrame !== void 0) return;
		this.gradientAnimationStartedAt = performance.now();
		let e = (n) => {
			if (!this.ready || !this.map.getLayer(G)) {
				this.gradientAnimationFrame = requestAnimationFrame(e);
				return;
			}
			let r = Math.max(250, Math.min(6e4, this.document.style.gradientAnimation?.durationMs ?? 3e3)), i = 1 - (n - this.gradientAnimationStartedAt) / r % 1;
			this.map.setPaintProperty(G, "line-gradient", t(this.document.style, i)), this.gradientAnimationFrame = requestAnimationFrame(e);
		};
		this.gradientAnimationFrame = requestAnimationFrame(e);
	}
	renderSectionAnimation() {
		if (!([this.document.style, ...this.document.sections.map(({ style: e }) => e)].filter((e) => e?.animation?.enabled === !0).length > 0)) {
			this.sectionAnimationFrame !== void 0 && (cancelAnimationFrame(this.sectionAnimationFrame), this.sectionAnimationFrame = void 0), this.setSectionPulse(0), this.setPatternPhase(0);
			return;
		}
		if (this.sectionAnimationFrame !== void 0) return;
		this.sectionAnimationStartedAt = performance.now();
		let e = (t) => {
			let n = [this.document.style, ...this.document.sections.map(({ style: e }) => e)].filter((e) => e?.animation?.enabled === !0), r = n.map((e) => e?.animation?.durationMs ?? 1500), i = Math.max(250, Math.min(6e4, r[0] ?? 1500)), a = (t - this.sectionAnimationStartedAt) / i % 1;
			this.setSectionPulse((Math.sin(a * Math.PI * 2 - Math.PI / 2) + 1) / 2), n.some((e) => e?.animation?.type === "flow") && t - this.sectionPatternUpdatedAt >= 50 && (this.setPatternPhase(a), this.sectionPatternUpdatedAt = t), this.sectionAnimationFrame = requestAnimationFrame(e);
		};
		this.sectionAnimationFrame = requestAnimationFrame(e);
	}
	setSectionPulse(e) {
		this.map.setPaintProperty(sr, "line-opacity", [
			"*",
			["get", "opacity"],
			[
				"case",
				[
					"==",
					["get", "animationType"],
					"pulse"
				],
				.55 + e * .45,
				1
			]
		]), this.map.setPaintProperty(sr, "line-width", [
			"+",
			["get", "width"],
			[
				"case",
				[
					"==",
					["get", "animationType"],
					"pulse"
				],
				e * 3,
				0
			]
		]);
	}
	setPatternPhase(e) {
		let t = new Set(this.options.linePatterns?.map(({ id: e }) => e));
		for (let n of kr(e)) {
			if (t.has(n.id)) continue;
			let e = Nr(n.id);
			this.map.hasImage(e) && this.map.updateImage(e, n.image);
		}
	}
	emit(e) {
		for (let t of this.listeners) t(e);
	}
};
function X(e, t) {
	let n = e.getSource(t);
	if (!n) throw Error(`MapLibre source ${t} was not found.`);
	return n;
}
function Er(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function Z(e) {
	return [e.longitude, e.latitude];
}
function Dr(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
function Or() {
	return [
		jr("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		jr("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		jr("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function kr(e = 0) {
	return [
		{
			id: "dots",
			image: Ar(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: Pr(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: Fr(16, e),
			pixelRatio: 2
		}
	];
}
function Ar(e, t, n) {
	let r = new Uint8Array(e * e * 4), i = e / 2;
	for (let a = 0; a < e; a += 1) for (let o = 0; o < e; o += 1) {
		let s = (a * e + o) * 4, c = (o + n * e) % e, l = Math.hypot(c - i, a - i) <= t;
		r[s] = l ? 220 : 255, r[s + 1] = l ? 38 : 255, r[s + 2] = l ? 38 : 255, r[s + 3] = 255;
	}
	return {
		width: e,
		height: e,
		data: r
	};
}
function jr(e, t) {
	return {
		id: e,
		image: Rr(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function Mr(e) {
	return `${$n}${e}`;
}
function Nr(e) {
	return `${er}${e}`;
}
function Pr(e, t, n) {
	return Ir(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function Fr(e, t) {
	return Ir(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function Ir(e, t) {
	let n = new Uint8Array(e * e * 4);
	for (let r = 0; r < e; r += 1) for (let i = 0; i < e; i += 1) {
		let a = (r * e + i) * 4;
		n[a] = 255, n[a + 1] = 255, n[a + 2] = 255, n[a + 3] = t(i, r) ? 235 : 0;
	}
	return {
		width: e,
		height: e,
		data: n
	};
}
function Lr(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function Rr(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = zr(r + .5, n + .5, e), a = Br(r + .5, n + .5, e), o = Lr(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function zr(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Br(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, Dr({
			x: e,
			y: t
		}, {
			x: a[0] ?? 0,
			y: a[1] ?? 0
		}, {
			x: o[0] ?? 0,
			y: o[1] ?? 0
		})));
	}
	return r;
}
function Vr(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function Hr(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && Wr(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
			id: n,
			coordinates: e
		});
	}
	return {
		type: "FeatureCollection",
		features: t.map(({ id: t, coordinates: n }, r) => ({
			type: "Feature",
			id: t,
			properties: {
				segmentId: t,
				label: e.labels?.routeName === !0 && r === 0 ? Ur(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(Z)
			}
		}))
	};
}
function Ur(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function Wr(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function Gr(e) {
	return {
		type: "FeatureCollection",
		features: e.flatMap(({ id: e, geometry: t, interactive: n = !0, placement: r = "below-route", label: i, color: a, opacity: o, width: s, decoration: c, decorationColor: l, style: u }) => t.coordinates.length < 2 ? [] : [{
			type: "Feature",
			id: e,
			properties: {
				alternativeId: e,
				interactive: n,
				placement: r,
				label: i ?? "",
				color: u?.color ?? a ?? "#64748b",
				opacity: (u?.gradient?.length ?? 0) >= 2 || u?.pattern?.id || u?.dash ? 0 : u?.opacity ?? o ?? .62,
				casingOpacity: u?.dash ? 0 : (u?.opacity ?? o ?? 1) * .72,
				width: u?.width ?? s ?? 4,
				decoration: c ?? "",
				decorationColor: l ?? "#422006"
			},
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Z)
			}
		}])
	};
}
function Kr(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? qr() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(Z)
		}
	};
}
function qr() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function Jr(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Z)
			}
		}))
	};
}
function Yr(e, t, n, r = {}) {
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, a) => {
			let o = a === e.waypoints.length - 1, s = e.closed && a === 0 ? "loop" : a === 0 ? "start" : o && !e.closed ? "finish" : "via", c = Xr(s, r, e.style.color);
			return {
				type: "Feature",
				id: i.id,
				properties: {
					...c,
					kind: s,
					name: i.name ?? "",
					waypointId: i.id
				},
				geometry: {
					type: "Point",
					coordinates: i.id === t && n ? n : Z(i.coordinate)
				}
			};
		})
	};
}
function Xr(e, t, n) {
	let r = t.endpointRadius ?? 10;
	switch (e) {
		case "start": return {
			color: t.startColor ?? "#16a34a",
			icon: "▶",
			radius: r,
			textColor: "#ffffff"
		};
		case "finish": return {
			color: t.finishColor ?? "#dc2626",
			icon: "⚑",
			radius: r,
			textColor: "#ffffff"
		};
		case "loop": return {
			color: t.loopColor ?? "#2563eb",
			icon: "↻",
			radius: r,
			textColor: "#ffffff"
		};
		case "via": return {
			color: t.viaColor ?? n ?? "#2563eb",
			icon: "",
			radius: t.viaRadius ?? 3,
			textColor: "#ffffff"
		};
	}
}
function Zr(e, t) {
	return {
		id: e,
		type: "symbol",
		source: q,
		filter: [
			"all",
			["has", "assetId"],
			[
				t ? "==" : "!=",
				["get", "allowOverlap"],
				!0
			]
		],
		layout: {
			"icon-image": [
				"concat",
				br,
				["get", "assetId"]
			],
			"icon-size": ["get", "size"],
			"icon-rotate": ["get", "rotation"],
			"icon-anchor": ["get", "anchor"],
			"icon-offset": ["get", "offset"],
			"icon-allow-overlap": t
		},
		paint: { "icon-opacity": ["get", "opacity"] }
	};
}
function Q(e) {
	return e ? { "text-font": [...e] } : {};
}
function Qr(e) {
	return !e.style.pattern && !e.sections.some((e) => e.style?.pattern) ? e : {
		...e,
		style: e.style.pattern ? {
			...e.style,
			pattern: void 0
		} : e.style,
		sections: e.sections.map((e) => e.style?.pattern ? {
			...e,
			style: {
				...e.style,
				pattern: void 0
			}
		} : e)
	};
}
var { Map: $r, NavigationControl: ei, LngLatBounds: ti, Marker: ni } = await new Promise((e, t) => {
	if (window.mapboxgl) {
		e(window.mapboxgl);
		return;
	}
	let n = document.querySelector("script[src^=\"https://api.mapbox.com/mapbox-gl-js/\"]"), r = () => {
		let e = document.getElementById("public-route-map") || document.getElementById("route-builder");
		e && (e.textContent = "The map could not load. Check your connection and try again."), t(/* @__PURE__ */ Error("Mapbox SDK could not load."));
	};
	if (!n) {
		r();
		return;
	}
	let i = setTimeout(r, 15e3);
	n.addEventListener("load", () => {
		clearTimeout(i), window.mapboxgl ? e(window.mapboxgl) : r();
	}, { once: !0 }), n.addEventListener("error", () => {
		clearTimeout(i), r();
	}, { once: !0 });
}), ri = {
	standard: "mapbox://styles/mapbox/standard",
	standardSatellite: "mapbox://styles/mapbox/standard-satellite",
	streets: "mapbox://styles/mapbox/streets-v12",
	outdoors: "mapbox://styles/mapbox/outdoors-v12",
	light: "mapbox://styles/mapbox/light-v11",
	dark: "mapbox://styles/mapbox/dark-v11",
	satellite: "mapbox://styles/mapbox/satellite-v9",
	satelliteStreets: "mapbox://styles/mapbox/satellite-streets-v12",
	navigationDay: "mapbox://styles/mapbox/navigation-day-v1",
	navigationNight: "mapbox://styles/mapbox/navigation-night-v1"
}, ii = class extends wr {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: ri.standard,
			createMap: (t) => new $r({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new ei(),
			createBounds: (e) => new ti(e, e)
		}, t);
	}
}, ai = new class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	constructor(e = []) {
		for (let t of e) this.#e.set(t.id, t);
	}
	get(e) {
		return this.#e.get(e);
	}
	values() {
		return [...this.#e.values()];
	}
	register(e) {
		if (!e.id.trim() || !e.label.trim()) throw Error("A marker kind needs an id and label.");
		let t = { ...e };
		return this.#e.set(e.id, t), this.#n(), () => {
			this.#e.get(e.id) === t && (this.#e.delete(e.id), this.#n());
		};
	}
	subscribe(e) {
		return this.#t.add(e), () => this.#t.delete(e);
	}
	#n() {
		for (let e of this.#t) e();
	}
}([
	$("regroup", "Regroup", "Ride", "R", "#0f766e", "Wait here so the group can come back together.", [{
		key: "waitMinutes",
		label: "Maximum wait (minutes)",
		type: "number"
	}, {
		key: "instructions",
		label: "Regroup instructions",
		type: "text",
		placeholder: "Wait past the intersection"
	}]),
	$("cafe", "Café stop", "Food & drink", "C", "#92400e", "Coffee, food, and a planned break.", [{
		key: "plannedMinutes",
		label: "Planned stop (minutes)",
		type: "number"
	}, {
		key: "website",
		label: "Website",
		type: "text",
		placeholder: "https://…"
	}]),
	$("water", "Water", "Food & drink", "W", "#0284c7", "A place to refill bottles."),
	$("food", "Food", "Food & drink", "F", "#ea580c", "A planned food stop."),
	$("viewpoint", "Viewpoint", "Places", "V", "#7c3aed", "A lookout or scenic stop."),
	$("photo", "Photo spot", "Places", "P", "#db2777", "A planned photo stop."),
	$("repair", "Bike repair", "Support", "B", "#475569", "Bike shop, tools, or mechanical support."),
	$("first-aid", "First aid", "Support", "+", "#dc2626", "Medical or first-aid support."),
	$("toilets", "Toilets", "Support", "T", "#4f46e5", "Public washrooms."),
	$("hazard", "Hazard", "Safety", "!", "#dc2626", "A dangerous crossing, surface, or obstruction.", [{
		key: "severity",
		label: "Severity",
		type: "select",
		options: [
			{
				value: "caution",
				label: "Caution"
			},
			{
				value: "danger",
				label: "Danger"
			},
			{
				value: "impassable",
				label: "Impassable"
			}
		]
	}, {
		key: "warning",
		label: "Warning",
		type: "text",
		placeholder: "Describe the hazard"
	}]),
	$("parking", "Parking", "Logistics", "P", "#334155", "Vehicle parking or ride meeting point."),
	$("lodging", "Lodging", "Logistics", "L", "#0369a1", "Hotel, campsite, or overnight stop.")
]);
function $(e, t, n, r, i, a, o) {
	return {
		id: e,
		label: t,
		category: n,
		description: a,
		presentation: {
			glyph: r,
			color: i,
			label: { visible: !0 }
		},
		...o ? { fields: o } : {}
	};
}
//#endregion
export { ct as a, it as c, tt as d, r as f, In as i, rt as l, e as m, ri as n, ot as o, n as p, ii as r, st as s, ai as t, et as u };

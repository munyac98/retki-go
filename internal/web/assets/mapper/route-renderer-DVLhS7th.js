import { a as e, c as t, i as n, n as r, o as i, r as a, s as o, u as s } from "./src-DXkpWk1i.js";
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function c({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
	let r = n.toISOString();
	return {
		schemaVersion: 1,
		id: e,
		name: t,
		closed: !1,
		geometryLocked: !1,
		waypoints: [],
		segments: [],
		sections: [],
		annotationTypes: [],
		markers: [],
		variants: [],
		style: {},
		createdAt: r,
		updatedAt: r
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/coordinate.ts
function l(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function u(t, n) {
	let i;
	for (let o of t.segments) {
		let t = a(o.geometry, n), s = r(o.geometry, t);
		if (!s) continue;
		let c = e(s, n);
		(!i || c < i.distanceMeters) && (i = {
			anchor: {
				segmentId: o.id,
				offset: t
			},
			distanceMeters: c
		});
	}
	return i?.anchor;
}
function d(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = m(n), a = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (a !== -1 && r !== 0) return (m(n.slice(0, a)) + (n[a] ?? 0) * p(t.offset)) / r;
}
function f(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = m(n);
	if (r === 0) return;
	let a = r * p(t), o = 0;
	for (let [t, r] of e.segments.entries()) {
		let i = n[t] ?? 0;
		if (o + i >= a || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: i === 0 ? 0 : (a - o) / i
		};
		o += i;
	}
}
function p(e) {
	return Math.max(0, Math.min(1, e));
}
function m(e) {
	return e.reduce((e, t) => e + t, 0);
}
function h(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
		coordinate: n,
		...e.elevations?.length === e.geometry.coordinates.length ? { elevation: e.elevations[r + +!!t] } : {}
	})));
}
function g(t, n = [], r = 1) {
	if (!Number.isInteger(r) || r < 1 || r > 50 || n.length > 8) throw Error("Use up to 8 circuits and 1–50 total laps.");
	if (r > 1 && n.length) throw Error("Use circuit sections or whole-route laps, not both.");
	let i = [0], a = [0], o = t.length > 1;
	for (let n = 0; n < t.length; n++) Number.isFinite(t[n].elevation) || (o = !1), n && (i.push(i[n - 1] + e(t[n - 1].coordinate, t[n].coordinate)), a.push(a[n - 1] + Math.max(0, (t[n].elevation ?? 0) - (t[n - 1].elevation ?? 0))));
	let s = i.at(-1) ?? 0, c = (e) => {
		let n = 0, r = Math.max(0, t.length - 1);
		for (; n < r;) {
			let t = n + r >>> 1;
			i[t] < e ? n = t + 1 : r = t;
		}
		if (!t[n]) throw Error("Draw a route before adding circuit laps.");
		if (Math.abs(i[n] - e) < 1e-7) return {
			point: o ? t[n] : { coordinate: t[n].coordinate },
			rise: a[n]
		};
		let s = Math.max(0, n - 1), c = i[n] - i[s], l = c > 0 ? (e - i[s]) / c : 0, u = t[s], d = t[n], f = d.coordinate.longitude - u.coordinate.longitude;
		return f > 180 && (f -= 360), f < -180 && (f += 360), {
			point: {
				coordinate: {
					longitude: (u.coordinate.longitude + f * l + 540) % 360 - 180,
					latitude: u.coordinate.latitude + (d.coordinate.latitude - u.coordinate.latitude) * l
				},
				...o ? { elevation: u.elevation + (d.elevation - u.elevation) * l } : {}
			},
			rise: a[s] + Math.max(0, (d.elevation ?? 0) - (u.elevation ?? 0)) * l
		};
	}, l = [], u = 0;
	for (let t of [...n].sort((e, t) => e.startOffset - t.startOffset)) {
		if (!Number.isFinite(t.startOffset) || !Number.isFinite(t.endOffset) || t.startOffset < u || t.startOffset < 0 || t.endOffset > 1 || t.endOffset <= t.startOffset || !Number.isInteger(t.laps) || t.laps < 2 || t.laps > 50) throw Error("Choose separate circuit ranges and 2–50 total laps.");
		let n = t.startOffset * s, r = t.endOffset * s;
		if (r - n < 50) throw Error("Select a complete circuit at least 50 m long.");
		if (e(c(n).point.coordinate, c(r).point.coordinate) > 20) throw Error("The circuit must return within 20 m of its starting point.");
		t.startOffset > u && l.push({
			startOffset: u,
			endOffset: t.startOffset
		});
		for (let e = 0; e < t.laps; e++) l.push({
			startOffset: t.startOffset,
			endOffset: t.endOffset
		});
		u = t.endOffset;
	}
	if (n.length) u < 1 && l.push({
		startOffset: u,
		endOffset: 1
	});
	else for (let e = 0; e < r; e++) l.push({
		startOffset: 0,
		endOffset: 1
	});
	if (r > 1 && t.length > 1 && e(t[0].coordinate, t.at(-1).coordinate) > 20) throw Error("Close the route before repeating the whole route.");
	let d = 0, f = 0, p = 0, m, h = l.map((t) => {
		let n = t.startOffset * s, r = t.endOffset * s, a = c(n), o = c(r);
		m && (d += e(m.coordinate, a.point.coordinate), f += Math.max(0, (a.point.elevation ?? 0) - (m.elevation ?? 0)));
		let l = d;
		d += r - n, f += o.rise - a.rise, m = o.point;
		let u = (e, t) => {
			let n = 0, r = i.length;
			for (; n < r;) {
				let a = n + r >>> 1;
				i[a] < e || t && i[a] === e ? n = a + 1 : r = a;
			}
			return n;
		}, h = u(n, !0), g = u(r, !1);
		return p += 2 + Math.max(0, g - h), {
			...t,
			startM: n,
			endM: r,
			outputStartM: l,
			outputEndM: d,
			first: h,
			after: g,
			start: a.point,
			end: o.point
		};
	});
	if (p > 2e5) throw Error("Reduce the laps: GPX exports support up to 200,000 points.");
	return {
		baseDistance: s,
		distanceMeters: d,
		gainMeters: o ? f : void 0,
		pointCount: p,
		spans: h,
		pointAtOffset: (e) => c(Math.max(0, Math.min(1, e)) * s).point,
		points: () => h.flatMap((e) => [
			e.start,
			...t.slice(e.first, e.after).map((e) => o ? e : { coordinate: e.coordinate }),
			e.end
		])
	};
}
var ee = 2e5, _ = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 50;
function v(e, t = e.activeVariantId) {
	let n = e.extensions?.["retki.circuit"], r = t;
	for (let t = 0; r && t < 12; t++) {
		let t = n?.[r];
		if (_(t)) return t;
		r = e.variants?.find((e) => e.id === r)?.sourceVariantId;
	}
	return _(n?.primary) ? n.primary : 1;
}
function y(e) {
	return e.closed ? v(e) : 1;
}
var te = Object.freeze([]);
function ne(e) {
	let t = e.extensions?.["retki.circuitSections"], n = e.activeVariantId;
	for (let r = 0; n && r < 12; r++) {
		if (Array.isArray(t?.[n])) return t[n];
		n = e.variants?.find((e) => e.id === n)?.sourceVariantId;
	}
	return Array.isArray(t?.primary) ? t.primary : te;
}
function b(e, t, n) {
	e.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...t.extensions?.["retki.circuitSections"] || {},
			[t.activeVariantId || "primary"]: n
		}
	});
}
var x = /* @__PURE__ */ new WeakMap();
function S(e) {
	let t = ne(e), n = y(e), r = x.get(e.segments);
	if (r?.sections === t && r.laps === n) return r.plan;
	let i = t.map((t) => {
		let n = d(e, t.start), r = d(e, t.end);
		if (n === void 0 || r === void 0) throw Error(`Reselect or remove “${t.name || "Circuit"}”: its route points have changed.`);
		return {
			startOffset: n,
			endOffset: r,
			laps: t.laps
		};
	}), a = g(h(e), i, n);
	return x.set(e.segments, {
		sections: t,
		laps: n,
		plan: a
	}), a;
}
function C(e) {
	return S(e), {
		laps: y(e),
		repeats: ne(e).map((t) => ({
			startOffset: d(e, t.start),
			endOffset: d(e, t.end),
			laps: t.laps
		}))
	};
}
function w(e) {
	try {
		return e.segments.length && S(e), "";
	} catch (e) {
		return e.message;
	}
}
function T(e) {
	let n = y(e);
	try {
		if (e.segments.length) {
			let t = S(e);
			return {
				laps: n,
				distance: t.distanceMeters,
				gain: t.gainMeters
			};
		}
	} catch {}
	return {
		laps: n,
		distance: o(e),
		gain: t(e)?.gainMeters
	};
}
//#endregion
//#region web/mapper/map-circuits.ts
function re(e) {
	let t = "retki-circuit-labels", n, i = () => {
		if (!n || !e.getLayer("the-mapper-route")) return;
		let i = {
			type: "FeatureCollection",
			features: ne(n).flatMap((e) => {
				let t = n.segments.find((t) => t.id === e.start.segmentId), i = t && r(t.geometry, e.start.offset);
				return i ? [{
					type: "Feature",
					properties: { label: `${e.name || "Circuit"} ×${e.laps}` },
					geometry: {
						type: "Point",
						coordinates: [i.longitude, i.latitude]
					}
				}] : [];
			})
		};
		e.getSource(t) ? e.getSource(t).setData(i) : (e.addSource(t, {
			type: "geojson",
			data: i
		}), e.addLayer({
			id: t,
			type: "symbol",
			source: t,
			layout: {
				"text-field": ["get", "label"],
				"text-size": 12,
				"text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
				"text-anchor": "top",
				"text-offset": [0, 1.2],
				"text-padding": 10
			},
			paint: {
				"text-color": "#164e42",
				"text-halo-color": "#fff",
				"text-halo-width": 2
			}
		}));
	};
	return e.on("style.load", i), {
		update(e) {
			n = e, i();
		},
		destroy() {
			e.off("style.load", i), e.getLayer(t) && e.removeLayer(t), e.getSource(t) && e.removeSource(t);
		}
	};
}
//#endregion
//#region web/mapper/visuals/geometry.ts
function E(e) {
	return "lng" in e ? {
		lng: Number(e.lng),
		lat: Number(e.lat),
		elevation: e.elevation == null ? null : Number(e.elevation)
	} : {
		lng: Number(e[0]),
		lat: Number(e[1]),
		elevation: e[2] == null ? null : Number(e[2])
	};
}
function ie(e) {
	return e.length >= 2 && e.map(E).every((e) => Number.isFinite(e.elevation));
}
function D(e, t) {
	let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
	return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
var O = /* @__PURE__ */ new WeakMap();
function k(e, t) {
	let n = O.get(e);
	if (!n) {
		let t = e.map(E), r = [0];
		for (let e = 1; e < t.length; e++) r.push(r[e - 1] + D(t[e - 1], t[e]));
		n = {
			points: t,
			distances: r
		}, O.set(e, n);
	}
	let { points: r, distances: i } = n;
	if (r.length < 2) return 0;
	let a = Infinity, o = 0, s = Math.cos(t.lat * Math.PI / 180), c = (e) => (e + 540) % 360 - 180;
	for (let e = 1; e < r.length; e++) {
		let n = r[e - 1], l = r[e], u = c(l.lng - n.lng) * s, d = l.lat - n.lat, f = u * u + d * d, p = f === 0 ? 0 : Math.max(0, Math.min(1, (c(t.lng - n.lng) * s * u + (t.lat - n.lat) * d) / f)), m = c(t.lng - n.lng) * s - u * p, h = t.lat - n.lat - d * p, g = m * m + h * h;
		g < a && (a = g, o = i[e - 1] + (i[e] - i[e - 1]) * p);
	}
	return Math.round(o);
}
//#endregion
//#region web/mapper/visuals/elevation-analysis.ts
var ae = /* @__PURE__ */ new WeakMap();
function oe(e) {
	if (ae.has(e)) return ae.get(e);
	let t = e.map(E);
	if (t.length < 2 || !t.every((e) => Number.isFinite(e.lng) && Number.isFinite(e.lat) && typeof e.elevation == "number" && Number.isFinite(e.elevation))) return null;
	let n = t, r = 0, i = 0, a = 0, o = n.map((e, t) => {
		if (t) {
			r += D(n[t - 1], e);
			let o = e.elevation - n[t - 1].elevation;
			i += Math.max(o, 0), a += Math.max(-o, 0);
		}
		return {
			distance: r,
			elevation: e.elevation,
			ascent: i,
			descent: a
		};
	});
	if (r < 1) return null;
	let s = (e) => {
		let t = 0, n = o.length - 1;
		for (; t < n;) {
			let r = t + n >>> 1;
			o[r].distance < e ? t = r + 1 : n = r;
		}
		return t;
	}, c = (e) => {
		let t = Math.max(0, Math.min(r, e)), i = s(t), a = Math.max(0, i - 1), c = o[i].distance - o[a].distance, l = c > 0 ? (t - o[a].distance) / c : 0, u = (e) => o[a][e] + (o[i][e] - o[a][e]) * l;
		return {
			distance: t,
			elevation: u("elevation"),
			ascent: u("ascent"),
			descent: u("descent"),
			index: i,
			point: {
				lng: n[a].lng + (n[i].lng - n[a].lng) * l,
				lat: n[a].lat + (n[i].lat - n[a].lat) * l
			}
		};
	}, l = (e, t) => {
		if (!Number.isFinite(e) || !Number.isFinite(t) || t <= e || e < 0 || t > r + .5) return null;
		let n = c(e), i = c(t), a = i.distance - n.distance;
		return a < 1 ? null : {
			startM: n.distance,
			endM: i.distance,
			distanceM: a,
			ascentM: Math.max(0, i.ascent - n.ascent),
			descentM: Math.max(0, i.descent - n.descent),
			netM: i.elevation - n.elevation,
			grade: (i.elevation - n.elevation) / a * 100
		};
	}, u = (e) => {
		let t = Math.max(0, e - 100), n = Math.min(r, e + 100);
		return n - t >= 50 ? (c(n).elevation - c(t).elevation) / (n - t) * 100 : null;
	}, d = Math.max(25, r / 6e3), f = /* @__PURE__ */ new Map(), p = (e) => {
		if (f.has(e)) return f.get(e);
		let t = c(e), n = [
			c(e - d).elevation,
			t.elevation,
			c(e + d).elevation
		].sort((e, t) => e - t), r = {
			...t,
			elevation: Math.abs(t.elevation - n[1]) > 8 ? n[1] : t.elevation
		};
		return f.set(e, r), r;
	}, m = (e, t) => {
		let n = e.endM - 100, r = -Infinity, i = (e) => {
			let n = (p(e + 100).elevation - p(e).elevation) / 100 * 100;
			n * t > r && (r = n * t);
		};
		for (let t = e.startM; t < n; t += d) i(t);
		return i(n), {
			maxGrade: r * t,
			maxGradeWindowM: 100
		};
	}, h = (e) => {
		let t = [], n = (t) => {
			let n = p(t);
			return {
				...n,
				elevation: n.elevation * e
			};
		}, i = n(0), a = i, o = !1, s = () => {
			if (!o) return;
			let r = l(i.distance, a.distance);
			if (r && r.grade * e < 3 - 1e-6) {
				let t = [], n = [];
				for (let e = i.distance; e < a.distance; e += d) t.push(c(e));
				t.push(c(a.distance));
				let o = t.map((t) => t.elevation * e - .03 * (t.distance - i.distance));
				for (let e = 0; e < t.length; e++) (!n.length || o[e] < o[n.at(-1)]) && n.push(e);
				r = null;
				for (let e = t.length - 1; e >= 0; e--) for (; n.length && o[e] >= o[n.at(-1)] - 1e-8;) {
					let i = n.pop(), a = t[e].distance - t[i].distance;
					a >= 1e3 - 1e-6 && (!r || a > r.distanceM) && (r = l(t[i].distance, t[e].distance));
				}
			}
			r && r.distanceM >= 1e3 - 1e-6 && r.grade * e >= 3 - 1e-6 && n(r.endM).elevation - n(r.startM).elevation >= 15 - 1e-6 && t.push({
				...r,
				...m(r, e),
				gainM: Math.max(0, r.netM),
				lossM: Math.max(0, -r.netM)
			});
		};
		for (let e = d; e < r + d; e += d) {
			let t = n(Math.min(r, e)), c = t.elevation - i.elevation, l = t.distance - i.distance;
			if (!o && c >= 3 && c / l >= .01 && (o = !0), t.elevation < i.elevation - .1 || !o && (c <= .5 || l >= 100 && c / l < .01) ? (s(), i = t, a = t, o = !1) : t.elevation > a.elevation + .1 ? a = t : (a.elevation - t.elevation >= Math.max(8, Math.min(15, (a.elevation - i.elevation) * .15)) || t.distance - a.distance >= 500) && (s(), i = t, a = t, o = !1), e >= r) break;
		}
		return s(), t;
	}, g = h(1), ee = h(-1), _ = {
		points: n,
		samples: o,
		total: r,
		ascent: i,
		descent: a,
		at: c,
		range: l,
		gradeAt: u,
		climbs: g,
		descents: ee,
		sampleStepM: d
	};
	return ae.set(e, _), _;
}
//#endregion
//#region web/mapper/visuals/elevation-profile.ts
var se = "http://www.w3.org/2000/svg", A = (e, t, n) => e.setAttribute(t, String(n)), ce = /* @__PURE__ */ new WeakMap(), le = 0, ue = /* @__PURE__ */ new WeakMap();
function de(e, t, n = !0, r = null, i = {}) {
	if (!e) return;
	ce.get(e)?.();
	let a = n ? oe(t) : null;
	if (!a) e.hidden = !0, e.replaceChildren();
	else return fe(e, t, a, r, i);
}
function fe(e, t, n, r, i) {
	let { samples: a, total: o } = n, s = ue.get(e), c = s?.points === t ? [...s.view] : [0, o], l = c[0], u = !1, d = !1, f = null, p = null, m = s?.points === t && !!s.grades, h = 0, g = 0, ee = 0, _ = 0, v = 0, y = 0, te = 0, ne = 1, b = (e, t = {}) => {
		let n = document.createElementNS(se, e);
		for (let [e, r] of Object.entries(t)) A(n, e, String(r));
		return n;
	}, x = b("svg", { "aria-hidden": "true" }), S = `elevation-fill-${++le}`, C = b("defs"), w = b("linearGradient", {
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
	let T = b("g", { class: "elevation-profile__grid" }), re = b("path", {
		class: "elevation-profile__fill",
		fill: `url(#${S})`
	}), E = b("path", { class: "elevation-profile__line" }), ie = b("g", { class: "elevation-profile__grades" }), D = b("line", {
		class: "elevation-profile__cursor",
		visibility: "hidden"
	}), O = b("circle", {
		class: "elevation-profile__cursor-point",
		r: 4.5,
		visibility: "hidden"
	}), k = b("rect", {
		class: "elevation-profile__selection",
		visibility: "hidden",
		fill: "#0f766e",
		"fill-opacity": .15
	});
	x.append(C, T, re, k, E, ie, D, O);
	let ae = document.createElement("div");
	ae.className = "elevation-profile__header";
	let oe = document.createElement("span");
	oe.className = "elevation-profile__title", oe.textContent = i.circuitRepeats ? "Elevation · circuits shown once" : (i.laps ?? 1) > 1 ? `Elevation · one of ${i.laps} laps` : "Elevation";
	let de = document.createElement("div");
	de.className = "elevation-profile__actions";
	let fe = document.createElement("span");
	fe.className = "elevation-profile__totals";
	let j = (e, t, n, r) => {
		let i = document.createElement("button");
		i.type = "button", i.className = "elevation-profile__action", A(i, "aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
		let a = document.createElement("span");
		return a.textContent = t, i.append(a), i.addEventListener("click", r), de.append(i), i;
	}, M = j("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
		d = !d, A(M, "aria-pressed", String(d)), M.title = d ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", x.style.touchAction = d ? "none" : "pan-y", x.style.cursor = d ? "zoom-in" : "crosshair";
	});
	A(M, "aria-pressed", "false"), M.disabled = !!i.onSelectRange;
	let pe = j("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => B(0, o));
	if (pe.hidden = c[0] === 0 && c[1] === o, i.onToggleSelection && A(j("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", i.onToggleSelection), "aria-pressed", String(!!i.onSelectRange)), i.onManageSections && A(j(i.sectionCount == null ? "Manage sections" : "Show sections", i.sectionCount == null ? "Sections" : `Sections ${i.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", i.onManageSections), "aria-pressed", String(!!i.sectionsOpen)), i.onToggleMapClimbs) {
		let e = j("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", i.onToggleMapClimbs);
		A(e, "aria-pressed", String(!!i.mapClimbsVisible)), e.disabled = n.climbs.length === 0, e.title = n.climbs.length ? i.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
	}
	if (i.onToggleClimbs && A(j("Inspect climbs", `Climbs ${n.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", i.onToggleClimbs), "aria-pressed", String(!!i.climbsOpen)), i.onToggleMapDescents) {
		let e = j("Show descents on map", "Map descents", "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleMapDescents);
		A(e, "aria-pressed", String(!!i.mapDescentsVisible)), e.disabled = n.descents.length === 0;
	}
	i.onToggleDescents && A(j("Inspect descents", `Descents ${n.descents.length}`, "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleDescents), "aria-pressed", String(!!i.descentsOpen));
	let N = document.createElement("div");
	N.className = "elevation-profile__grade-legend";
	let me = [
		{
			color: "#2563eb",
			label: "Downhill",
			detail: "Downhill: steeper than 3% downward"
		},
		{
			color: "#64748b",
			label: "Gentle",
			detail: "Gentle: less than 3% uphill or downhill"
		},
		{
			color: "#c27803",
			label: "Uphill 3–6%",
			detail: "Uphill: 3% to below 6%"
		},
		{
			color: "#be185d",
			label: "Steep 6%+",
			detail: "Steep uphill: 6% or more"
		}
	];
	for (let e of me) {
		let t = document.createElement("span"), n = document.createElement("i");
		n.style.backgroundColor = e.color, A(n, "aria-hidden", "true"), t.title = e.detail, A(t, "aria-label", e.detail), t.append(n, document.createTextNode(e.label)), N.append(t);
	}
	let he = j("Color elevation by slope", "Slope", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
		m = !m, ue.set(e, {
			points: t,
			view: c,
			grades: m
		}), z();
	});
	A(he, "aria-pressed", String(m)), he.disabled = o < 50, o < 50 && (he.title = "Grade coloring needs at least 50 metres of elevation data."), ae.append(oe, de, fe);
	let P = document.createElement("span");
	P.className = "elevation-profile__detail", P.hidden = !0, e.replaceChildren(ae, N, x, P), A(e, "role", "region"), A(e, "aria-label", `Elevation profile over ${(o / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), A(e, "aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
	let F = (e) => ({
		x: 48 + (e.distance - c[0]) / (c[1] - c[0]) * (v - 48),
		y: y - (e.elevation - te) / (ne - te) * (y - 8)
	});
	function I() {
		u = !1, A(D, "visibility", "hidden"), A(O, "visibility", "hidden"), P.hidden = !0, r?.(null);
	}
	function L(e, t = !0) {
		l = Math.max(c[0], Math.min(c[1], e)), u = !0;
		let i = n.at(l), a = F(i), o = n.gradeAt(l);
		A(D, "x1", a.x), A(D, "x2", a.x), A(O, "cx", a.x), A(O, "cy", a.y), A(D, "visibility", "visible"), A(O, "visibility", "visible");
		let s = o === null ? "" : Math.abs(o) < .05 ? " · Level" : ` · ~${Number(Math.abs(o).toFixed(1))}% ${o < 0 ? "downhill" : "uphill"}`;
		P.textContent = `${Number((i.distance / 1e3).toFixed(2))} km · ${Math.round(i.elevation)} m${s}`, P.hidden = !1;
		let d = P.offsetWidth / 2 + 8;
		P.style.left = `${ee + Math.max(d, Math.min(h - d, a.x))}px`;
		let f = _ + a.y - P.offsetHeight - 12;
		P.style.top = `${f >= _ - 2 ? f : _ + a.y + 12}px`, t && r?.({
			...i.point,
			elevation: i.elevation
		});
	}
	function R(e, t) {
		p = [e, t];
		let n = Math.max(c[0], Math.min(e, t) * o), r = Math.min(c[1], Math.max(e, t) * o);
		r <= n ? A(k, "visibility", "hidden") : (A(k, "x", F({
			distance: n,
			elevation: te
		}).x), A(k, "width", (r - n) / (c[1] - c[0]) * (v - 48)), A(k, "y", 8), A(k, "height", y - 8), A(k, "visibility", "visible"));
	}
	function z() {
		e.classList.toggle("is-grade", m), N.hidden = !m, A(he, "aria-pressed", String(m));
		let t = x.getBoundingClientRect();
		if (!t.width || !t.height) return;
		h = t.width, g = t.height;
		let r = e.getBoundingClientRect();
		ee = t.left - r.left, _ = t.top - r.top, v = h - 16, y = g - 22;
		let i = [
			n.at(c[0]),
			...a.filter((e) => e.distance > c[0] && e.distance < c[1]),
			n.at(c[1])
		], s = Infinity, d = -Infinity;
		for (let e of i) s = Math.min(s, e.elevation), d = Math.max(d, e.elevation);
		let f = Math.max(d - s, 10);
		te = s - f * .08, ne = d + f * .12;
		let S = n.range(...c);
		fe.innerHTML = `<span title="${c[0] || c[1] < o ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(S?.ascentM ?? 0)} m</span><span title="${c[0] || c[1] < o ? "Visible range descent" : "Total descent"}">↓ ${Math.round(S?.descentM ?? 0)} m</span>`, A(x, "viewBox", `0 0 ${h} ${g}`), T.replaceChildren();
		for (let e = 0; e < 3; e++) {
			let t = s + (d - s) * e / 2, n = F({
				distance: c[0],
				elevation: t
			}).y;
			if (T.append(b("line", {
				x1: 48,
				x2: v,
				y1: n,
				y2: n
			})), e === 0 || d - s >= 4) {
				let e = b("text", {
					x: 39,
					y: n + 3,
					"text-anchor": "end"
				});
				e.textContent = `${Math.round(t)} m`, T.append(e);
			}
		}
		let C = h < 500 ? 2 : 5;
		for (let e = 0; e <= C; e++) {
			let t = b("text", {
				x: 48 + e / C * (v - 48),
				y: g - 4,
				"text-anchor": e === 0 ? "start" : e === C ? "end" : "middle"
			});
			t.textContent = `${Number(((c[0] + (c[1] - c[0]) * e / C) / 1e3).toFixed(2))} km`, T.append(t);
		}
		let w = i;
		if (i.length > h * 2) {
			let e = /* @__PURE__ */ new Map();
			i.forEach((t, n) => {
				let r = Math.floor(F(t).x), a = e.get(r);
				a ? (t.elevation < i[a[0]].elevation && (a[0] = n), t.elevation > i[a[1]].elevation && (a[1] = n)) : e.set(r, [n, n]);
			}), w = [.../* @__PURE__ */ new Set([
				0,
				...[...e.values()].flat(),
				i.length - 1
			])].sort((e, t) => e - t).map((e) => i[e]);
		}
		let O = w.map((e, t) => {
			let n = F(e);
			return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
		}).join(" ");
		if (E.style.display = m ? "none" : "", re.style.display = m ? "none" : "", ie.replaceChildren(), m) {
			let e = me.map(() => []), t = me.map(() => []);
			for (let r = 1; r < w.length; r++) {
				let i = w[r - 1], a = w[r], o = Math.round((n.gradeAt((i.distance + a.distance) / 2) ?? 0) * 10) / 10, s = o < -3 ? 0 : o < 3 ? 1 : o < 6 ? 2 : 3, c = F(i), l = F(a);
				e[s].push(`M${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`), t[s].push(`M${c.x.toFixed(1)},${y} L${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)} L${l.x.toFixed(1)},${y} Z`);
			}
			t.forEach((e, t) => {
				e.length && ie.append(b("path", {
					d: e.join(" "),
					fill: me[t].color,
					"fill-opacity": .14
				}));
			}), e.forEach((e, t) => {
				e.length && ie.append(b("path", {
					d: e.join(" "),
					fill: "none",
					stroke: me[t].color,
					"stroke-width": 3,
					"stroke-linecap": "round",
					"vector-effect": "non-scaling-stroke"
				}));
			});
		}
		A(E, "d", O), A(re, "d", `${O} L${v},${y} L48,${y} Z`), A(D, "y1", 8), A(D, "y2", y), u && L(l, !1), p && R(...p);
	}
	function B(n, r) {
		let a = Math.max(0, Math.min(o, n)), s = Math.max(0, Math.min(o, r));
		s - a < Math.min(25, o) || (c = [a, s], ue.set(e, {
			points: t,
			view: c,
			grades: m
		}), d = !1, A(M, "aria-pressed", "false"), M.title = "Zoom profile", x.style.touchAction = i.onSelectRange ? "none" : "pan-y", x.style.cursor = "crosshair", pe.hidden = a === 0 && s === o, I(), z());
	}
	let ge = (e) => {
		let t = Math.max(0, Math.min(1, (e.clientX - x.getBoundingClientRect().left - 48) / (v - 48)));
		return (c[0] + t * (c[1] - c[0])) / o;
	}, _e = (e) => {
		L(ge(e) * o), (i.onSelectRange || d) && e.button === 0 && (f = {
			start: ge(e),
			x: e.clientX,
			id: e.pointerId,
			zoom: d
		}, x.setPointerCapture(e.pointerId));
	}, ve = (e) => {
		L(ge(e) * o), f && R(f.start, ge(e));
	}, ye = (e) => {
		if (!f) return;
		let { start: t, x: n, zoom: r } = f, a = ge(e);
		f = null, x.hasPointerCapture(e.pointerId) && x.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(a - t) * o >= (r ? 25 : 1) ? r ? (p = null, A(k, "visibility", "hidden"), B(Math.min(t, a) * o, Math.max(t, a) * o)) : i.onSelectRange?.(Math.min(t, a), Math.max(t, a)) : (p = null, A(k, "visibility", "hidden"));
	}, be = () => {
		f && x.hasPointerCapture(f.id) && x.releasePointerCapture(f.id), f = null, p = null, A(k, "visibility", "hidden"), I();
	}, xe = () => L(l), Se = (t) => {
		if (t.target === e) {
			if (t.key === "Escape") be(), d = !1, A(M, "aria-pressed", "false"), x.style.touchAction = i.onSelectRange ? "none" : "pan-y", x.style.cursor = "crosshair";
			else if ([
				"ArrowLeft",
				"ArrowRight",
				"Home",
				"End"
			].includes(t.key)) t.preventDefault(), L(t.key === "Home" ? c[0] : t.key === "End" ? c[1] : l + (t.key === "ArrowRight" ? 1 : -1) * (c[1] - c[0]) / 100);
			else if ([
				"+",
				"=",
				"-"
			].includes(t.key)) {
				t.preventDefault();
				let e = Math.min(o, Math.max(25, (c[1] - c[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(o - e, l - e / 2));
				B(n, n + e);
			}
		}
	};
	i.onSelectRange && (x.style.touchAction = "none", x.style.cursor = "crosshair"), x.addEventListener("pointermove", ve), x.addEventListener("pointerdown", _e), x.addEventListener("pointerup", ye), x.addEventListener("pointerleave", () => {
		f || I();
	}), x.addEventListener("pointercancel", be), e.addEventListener("focus", xe), e.addEventListener("blur", I), e.addEventListener("keydown", Se), e.classList.toggle("is-grade", m), N.hidden = !m;
	let V = new ResizeObserver(z);
	return V.observe(x), z(), ce.set(e, () => {
		be(), V.disconnect(), e.removeEventListener("focus", xe), e.removeEventListener("blur", I), e.removeEventListener("keydown", Se), ce.delete(e);
	}), {
		clearSelection: () => {
			p = null, A(k, "visibility", "hidden");
		},
		destroy() {
			ce.get(e)?.();
		},
		setSelection(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? R(e, t) : (p = null, A(k, "visibility", "hidden"));
		},
		zoomTo(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && B(e * o, t * o);
		},
		getViewport() {
			return [c[0] / o, c[1] / o];
		},
		focusDistance(e) {
			return !Number.isFinite(e) || e < c[0] || e > c[1] ? (I(), !1) : (L(e), !0);
		},
		clearHover() {
			I();
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-contributions.ts
var j = class {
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
function M(e, t = 0, n = {
	start: 0,
	end: 1
}) {
	let r = e.gradient?.filter(({ offset: e }) => e >= 0 && e <= 1).toSorted((e, t) => e.offset - t.offset);
	if (!r || r.length < 2) return ["literal", e.color ?? "#2563eb"];
	let i = e.gradientAnimation?.enabled === !0 ? 1 : Math.max(1, Math.min(64, Math.round(e.gradientRepeat ?? 8)));
	return [
		"interpolate",
		["linear"],
		[
			"%",
			[
				"+",
				[
					"*",
					[
						"+",
						n.start,
						[
							"*",
							["line-progress"],
							n.end - n.start
						]
					],
					i
				],
				t
			],
			1
		],
		...r.flatMap(({ offset: e, color: t }) => [e, t])
	];
}
function pe(e) {
	if (e.length === 1) return [{
		start: 0,
		end: 1
	}];
	let t = (e) => {
		let t = Math.max(-85.051129, Math.min(85.051129, e)) * Math.PI / 180;
		return Math.log(Math.tan(Math.PI / 4 + t / 2));
	}, n = e.map((e) => {
		let n = 0;
		for (let r = 1; r < e.length; r++) {
			let i = e[r - 1], a = e[r];
			n += Math.hypot((a.longitude - i.longitude) * Math.PI / 180, t(a.latitude) - t(i.latitude));
		}
		return n;
	}), r = n.reduce((e, t) => e + t, 0) || 1, i = 0;
	return n.map((e) => {
		let t = i / r;
		return i += e, {
			start: t,
			end: i / r
		};
	});
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-geo-json.ts
function N(e) {
	return [e.longitude, e.latitude];
}
function me(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function he(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && F(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
			id: n,
			coordinates: e
		});
	}
	let n = pe(t.map((e) => e.coordinates));
	return {
		type: "FeatureCollection",
		features: t.map(({ id: t, coordinates: r }, i) => ({
			type: "Feature",
			id: t,
			properties: {
				segmentId: t,
				progressStart: n[i].start,
				progressEnd: n[i].end,
				label: e.labels?.routeName === !0 && i === 0 ? P(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: r.map(N)
			}
		}))
	};
}
function P(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function F(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function I(e) {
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
				coordinates: t.coordinates.map(N)
			}
		}])
	};
}
function L(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? R() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(N)
		}
	};
}
function R() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function z(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(N)
			}
		}))
	};
}
function B(t, n) {
	let r = new Map(t.waypoints.map((e) => [e.id, e.coordinate])), i = new Map(r), a = /* @__PURE__ */ new Map();
	for (let o of t.segments) {
		let t = r.get(o.startWaypointId), s = r.get(o.endWaypointId);
		if (!t || !s) continue;
		let c = n.get(o.geometry);
		c || (c = {
			start: t,
			end: s
		}, n.set(o.geometry, c));
		for (let [n, r, l, u] of [[
			o.startWaypointId,
			t,
			c.start,
			o.geometry.coordinates[0]
		], [
			o.endWaypointId,
			s,
			c.end,
			o.geometry.coordinates.at(-1)
		]]) {
			if (!u || r.longitude !== l.longitude || r.latitude !== l.latitude) continue;
			let t = e(r, u);
			t < (a.get(n) ?? Infinity) && (i.set(n, u), a.set(n, t));
		}
	}
	return i;
}
function ge(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = B(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = _e(c, r, e.style.color);
			return {
				type: "Feature",
				id: i.id,
				properties: {
					...l,
					kind: c,
					name: i.name ?? "",
					waypointId: i.id
				},
				geometry: {
					type: "Point",
					coordinates: i.id === t && n ? n : N(a.get(i.id) ?? i.coordinate)
				}
			};
		}).filter((e) => !r.hideViaPoints || e.properties.kind !== "via")
	};
}
function _e(e, t, n) {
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
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/annotation-geo-json.ts
function ve(e, t, n, i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map()) {
	let o = new Map(e.segments.map((e) => [e.id, e])), s = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.markers.flatMap((e) => {
			let c = o.get(e.anchor.segmentId), l = c ? r(c.geometry, e.anchor.offset) : void 0;
			if (!l) return [];
			let u = e.annotationTypeId ? s.get(e.annotationTypeId) : void 0, d = e.kind ? a.get(e.kind) : void 0, f = {
				...d?.presentation,
				...u?.markerPresentation,
				...e.presentation,
				label: {
					...u?.markerPresentation?.label,
					...e.presentation?.label
				}
			}, p = f.assetId && i.has(f.assetId) ? f.assetId : void 0;
			return [{
				type: "Feature",
				id: e.id,
				properties: {
					color: f.color ?? u?.color ?? "#7c3aed",
					glyph: f.glyph ?? u?.icon ?? ((e.label ?? u?.label ?? d?.label ?? "M").trim().charAt(0).toUpperCase() || "M"),
					label: e.label ?? u?.label ?? d?.label ?? "Marker",
					labelVisible: f.label.visible ?? !1,
					labelColor: f.label.color ?? "#0f172a",
					labelSize: f.label.size ?? 12,
					labelHaloColor: f.label.haloColor ?? "rgba(255,255,255,0.94)",
					labelHaloWidth: f.label.haloWidth ?? 2,
					labelOffset: f.label.offset ?? [0, 1.5],
					size: f.size ?? 1,
					opacity: f.opacity ?? 1,
					rotation: f.rotation ?? 0,
					anchor: f.anchor ?? "center",
					allowOverlap: f.allowOverlap ?? !1,
					offset: f.offset ?? [0, 0],
					...p ? { assetId: p } : {},
					markerId: e.id
				},
				geometry: {
					type: "Point",
					coordinates: e.id === t && n ? n : Se(l)
				}
			}];
		})
	};
}
function ye(e, t, n) {
	let i = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((a) => {
			let o = a.annotationTypeId ? i.get(a.annotationTypeId) : void 0;
			return ["start", "end"].flatMap((i) => {
				let s = a[i], c = e.segments.find(({ id: e }) => e === s.segmentId), l = c ? r(c.geometry, s.offset) : void 0;
				if (!l) return [];
				let u = t?.sectionId === a.id && t.boundary === i && n;
				return [{
					type: "Feature",
					id: `${a.id}:${i}`,
					properties: {
						sectionId: a.id,
						boundary: i,
						label: i === "start" ? "S" : "E",
						color: a.style?.color ?? o?.color ?? e.style.color ?? "#2563eb"
					},
					geometry: {
						type: "Point",
						coordinates: u || Se(l)
					}
				}];
			});
		})
	};
}
function be(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = xe(e, n);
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
					coordinates: r.map(Se)
				}
			}];
		})
	};
}
function xe(e, t) {
	let r = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), i = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (r === -1 || i < r) return [];
	let a = [];
	for (let o = r; o <= i; o += 1) {
		let s = e.segments[o];
		if (!s) continue;
		let c = n(s.geometry, o === r ? t.start.offset : 0, o === i ? t.end.offset : 1);
		for (let e of c.coordinates) {
			let t = a.at(-1);
			(t?.longitude !== e.longitude || t.latitude !== e.latitude) && a.push(e);
		}
	}
	return a;
}
function Se(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/layer-ids.ts
var V = "the-mapper-route-alternatives", Ce = "the-mapper-route-alternatives-casing", we = "the-mapper-route-alternatives", Te = "the-mapper-route-alternatives-labels", Ee = "the-mapper-route-alternatives-hit-area", H = "the-mapper-route", De = "the-mapper-route-shadow", Oe = "the-mapper-route-casing", U = "the-mapper-route", W = "the-mapper-route-pattern", G = "the-mapper-route-arrows", ke = "the-mapper-route-label", Ae = "the-mapper-route-overlays", je = "the-mapper-route-overlays-dashed", Me = "the-mapper-route-overlays-dotted", Ne = "the-mapper-direction-", Pe = "the-mapper-pattern-", Fe = "the-mapper-route-drag", Ie = "the-mapper-route-drag", Le = "the-mapper-route-hit-area", Re = "the-mapper-route-hit-area", ze = "the-mapper-sections", Be = "the-mapper-section-casing", Ve = "the-mapper-sections", He = "the-mapper-section-patterns", Ue = "the-mapper-section-labels", We = "the-mapper-section-boundaries", Ge = "the-mapper-section-boundary-shadows", Ke = "the-mapper-section-boundaries", qe = "the-mapper-section-boundary-labels", K = "the-mapper-markers", Je = "the-mapper-marker-shadows", Ye = "the-mapper-markers", Xe = "the-mapper-marker-assets", Ze = "the-mapper-marker-overlap-assets", Qe = "the-mapper-marker-labels", $e = "the-mapper-marker-text", et = "the-mapper-marker-asset-", q = "the-mapper-waypoints", J = "the-mapper-waypoint-hit-area", tt = "the-mapper-waypoint-shadows", nt = "the-mapper-waypoints", rt = "the-mapper-waypoint-labels";
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/renderer-math.ts
function it(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-images.ts
function at() {
	return [
		ct("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		ct("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		ct("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function ot(e = 0) {
	return [
		{
			id: "dots",
			image: st(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: dt(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: ft(16, e),
			pixelRatio: 2
		}
	];
}
function st(e, t, n) {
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
function ct(e, t) {
	return {
		id: e,
		image: ht(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function lt(e) {
	return `${Ne}${e}`;
}
function ut(e) {
	return `${Pe}${e}`;
}
function dt(e, t, n) {
	return pt(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function ft(e, t) {
	return pt(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function pt(e, t) {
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
function mt(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function ht(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = gt(r + .5, n + .5, e), a = _t(r + .5, n + .5, e), o = mt(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function gt(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function _t(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, it({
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
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-layers.ts
function vt({ map: e, document: t, options: n, defaultTextFont: r, alternatives: i, routeData: a, waypoints: o, assetIds: s, markerKinds: c, getDocument: l, isDraggingWaypoint: u, renderAlternativeStyles: d, bindHoverEvents: f }) {
	e.addSource(V, {
		type: "geojson",
		data: I(i)
	}), e.addLayer({
		id: Ce,
		type: "line",
		source: V,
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
	}), e.addLayer({
		id: we,
		type: "line",
		source: V,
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
	}), e.addLayer({
		id: Te,
		type: "symbol",
		source: V,
		filter: [
			"!=",
			["get", "label"],
			""
		],
		layout: {
			"symbol-placement": "line-center",
			"text-field": ["get", "label"],
			"text-size": 11,
			...Y(n.textFont ?? r)
		},
		paint: {
			"text-color": "#334155",
			"text-halo-color": "rgba(255,255,255,0.92)",
			"text-halo-width": 3
		}
	}), e.addLayer({
		id: Ee,
		type: "line",
		source: V,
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
	}), f && (e.on("mouseenter", Ee, () => {
		e.getCanvas().style.cursor = "pointer";
	}), e.on("mouseleave", Ee, () => {
		e.getCanvas().style.cursor = "";
	})), d(), e.addSource(H, {
		type: "geojson",
		data: a,
		lineMetrics: !0
	}), e.addLayer({
		id: De,
		type: "line",
		source: H,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": n.routeAppearance?.shadowColor ?? "#0f172a",
			"line-opacity": n.routeAppearance?.shadowOpacity ?? .18,
			"line-blur": n.routeAppearance?.shadowBlur ?? 1.2,
			"line-translate": [0, 1],
			"line-width": 12
		}
	}), e.addLayer({
		id: Oe,
		type: "line",
		source: H,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": n.routeAppearance?.casingColor ?? "#ffffff",
			"line-opacity": n.routeAppearance?.casingOpacity ?? .88,
			"line-width": 9
		}
	}), e.addLayer({
		id: U,
		type: "line",
		source: H,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		}
	});
	for (let t of ot()) {
		let n = ut(t.id);
		e.hasImage(n) || e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	for (let t of n.linePatterns ?? []) {
		let n = ut(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	e.addLayer({
		id: W,
		type: "line",
		source: H,
		layout: {
			"line-cap": "round",
			"line-join": "round",
			visibility: "none"
		},
		paint: {
			"line-pattern": ut("dots"),
			"line-width": 5
		}
	});
	for (let t of at()) {
		let n = lt(t.id);
		e.hasImage(n) || e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	for (let t of n.directionIcons ?? []) {
		let n = lt(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	e.addLayer({
		id: Ae,
		type: "line",
		source: V,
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
	}), e.addLayer({
		id: je,
		type: "line",
		source: V,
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
	}), e.addLayer({
		id: Me,
		type: "line",
		source: V,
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
	}), e.addLayer({
		id: G,
		type: "symbol",
		source: H,
		layout: {
			"symbol-placement": "line",
			"symbol-spacing": 160,
			"icon-image": lt("chevron"),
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
	}), e.addLayer({
		id: ke,
		type: "symbol",
		source: H,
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
			...Y(n.textFont ?? r)
		},
		paint: {
			"text-color": "#0f172a",
			"text-halo-color": "rgba(255,255,255,0.96)",
			"text-halo-width": 2
		}
	}), e.addSource(Fe, {
		type: "geojson",
		data: R()
	}), e.addLayer({
		id: Ie,
		type: "line",
		source: Fe,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": "#f59e0b",
			"line-dasharray": [2, 2],
			"line-width": 4
		}
	}), e.addSource(Le, {
		type: "geojson",
		data: z(t)
	}), e.addLayer({
		id: Re,
		type: "line",
		source: Le,
		paint: {
			"line-color": "#000000",
			"line-opacity": .01,
			"line-width": 20
		}
	}), e.addSource(ze, {
		type: "geojson",
		data: be(t)
	}), e.addLayer({
		id: Be,
		type: "line",
		source: ze,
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
	}), e.addLayer({
		id: Ve,
		type: "line",
		source: ze,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "color"],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: He,
		type: "line",
		source: ze,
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
				Pe,
				["get", "pattern"]
			]],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: Ue,
		type: "symbol",
		source: ze,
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
			...Y(n.textFont ?? r)
		},
		paint: {
			"text-color": "#111827",
			"text-halo-color": "#ffffff",
			"text-halo-width": 2
		}
	}), e.addSource(We, {
		type: "geojson",
		data: ye(t)
	}), e.addLayer({
		id: Ge,
		type: "circle",
		source: We,
		paint: yt(10)
	}), e.addLayer({
		id: Ke,
		type: "circle",
		source: We,
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": 7,
			"circle-stroke-color": "#ffffff",
			"circle-stroke-width": 2
		}
	}), e.addLayer({
		id: qe,
		type: "symbol",
		source: We,
		layout: {
			"text-field": ["get", "label"],
			"text-size": 10,
			...Y(n.textFont ?? r)
		},
		paint: { "text-color": "#ffffff" }
	}), e.addSource(K, {
		type: "geojson",
		data: ve(t, void 0, void 0, s, c)
	}), e.addLayer({
		id: Je,
		type: "circle",
		source: K,
		filter: ["!", ["has", "assetId"]],
		paint: yt(12)
	}), e.addLayer({
		id: Ye,
		type: "circle",
		source: K,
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
	}), e.addLayer({
		id: Qe,
		type: "symbol",
		source: K,
		filter: ["!", ["has", "assetId"]],
		layout: {
			"text-field": ["get", "glyph"],
			"text-size": [
				"*",
				11,
				["get", "size"]
			],
			...Y(n.textFont ?? r)
		},
		paint: {
			"text-color": "#ffffff",
			"text-opacity": ["get", "opacity"]
		}
	}), e.addLayer(bt(Xe, !1)), e.addLayer(bt(Ze, !0)), e.addLayer({
		id: $e,
		type: "symbol",
		source: K,
		filter: [
			"==",
			["get", "labelVisible"],
			!0
		],
		layout: {
			"text-field": ["get", "label"],
			"text-size": ["get", "labelSize"],
			"text-offset": ["get", "labelOffset"],
			...Y(n.textFont ?? r)
		},
		paint: {
			"text-color": ["get", "labelColor"],
			"text-halo-color": ["get", "labelHaloColor"],
			"text-halo-width": ["get", "labelHaloWidth"]
		}
	}), f && (e.on("mouseenter", Re, () => {
		e.getCanvas().style.cursor = l().geometryLocked ? "pointer" : "grab";
	}), e.on("mouseleave", Re, () => {
		u() || (e.getCanvas().style.cursor = "");
	})), e.addSource(q, {
		type: "geojson",
		data: o
	}), e.addLayer({
		id: J,
		type: "circle",
		source: q,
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
	}), e.addLayer({
		id: tt,
		type: "circle",
		source: q,
		filter: [
			"!=",
			["get", "kind"],
			"via"
		],
		paint: {
			...yt(7),
			"circle-radius": [
				"+",
				["get", "radius"],
				2
			]
		}
	}), e.addLayer({
		id: nt,
		type: "circle",
		source: q,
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
			"circle-stroke-color": n.waypointStyle?.strokeColor ?? "#ffffff",
			"circle-stroke-width": 2.5
		}
	}), e.addLayer({
		id: rt,
		type: "symbol",
		source: q,
		filter: [
			"!=",
			["get", "icon"],
			""
		],
		layout: {
			"text-field": ["get", "icon"],
			"text-size": 10,
			...Y(n.textFont ?? r)
		},
		paint: { "text-color": ["get", "textColor"] }
	});
}
function yt(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function bt(e, t) {
	return {
		id: e,
		type: "symbol",
		source: K,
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
				et,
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
function Y(e) {
	return e ? { "text-font": [...e] } : {};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var xt = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new St(e, t, this.runtime, this.options);
	}
}, St = class {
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
	pendingMapClicks = /* @__PURE__ */ new Set();
	waypointDragStart;
	waypointDragCoordinate;
	waypointDragOffset = {
		x: 0,
		y: 0
	};
	waypointRequests = /* @__PURE__ */ new WeakMap();
	waypointDragMoved = !1;
	gradientAnimationFrame;
	routeData;
	gradientPartsSegments;
	gradientPartsEnabled = !1;
	gradientParts = [];
	alternativeGradientRanges = [];
	alternativeAnimationFrame;
	alternativeAnimationStartedAt = 0;
	animationEpoch = performance.now();
	sectionAnimationFrame;
	sectionAnimationStartedAt = 0;
	sectionPatternUpdatedAt = 0;
	alternativeStyleResources = [];
	contributionSessions = new globalThis.Map();
	waypointsVisible = !0;
	ready = !1;
	renderedDocument;
	interactionsMounted = !1;
	unsubscribeAssets;
	unsubscribeMarkerKinds;
	unsubscribeContributions;
	constructor(e, t, n, r) {
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? Ct(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render()), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: N(r.center ?? {
				longitude: -79.8711,
				latitude: 43.2557
			}),
			zoom: r.zoom ?? 12
		}), this.map.addControl(n.createNavigationControl(), "top-right"), this.map.on("error", (e) => {
			this.emit({
				type: "renderer.error",
				error: e.error instanceof Error ? e.error : Error(String(e.error))
			});
		}), this.map.on("mousedown", (e) => {
			this.suppressClickUntil = 0, (e.originalEvent.detail ?? 0) > 1 && this.cancelPendingMapClicks();
		}), this.map.on("touchstart", () => {
			this.suppressClickUntil = 0;
		});
		let i = () => this.cancelPendingMapClicks();
		this.map.on("dblclick", i), this.map.on("movestart", i), this.map.on("click", (e) => {
			let t = e.originalEvent.target;
			if (t instanceof Element && t.closest(".mapboxgl-ctrl, .maplibregl-ctrl, button, a, input, select, textarea") || Date.now() < this.suppressClickUntil) return;
			if ((e.originalEvent.detail ?? 0) > 1) {
				this.cancelPendingMapClicks();
				return;
			}
			let n = this.targetAt(e.point), r = this.targetCoordinate(n, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}), i = {
				x: e.point.x,
				y: e.point.y
			};
			this.queuePrimaryClick(() => {
				n.kind === "map" ? this.emit({
					type: "map.click",
					coordinate: r
				}) : this.emit({
					type: "target.activate",
					target: n,
					coordinate: r,
					screenPoint: i,
					trigger: "primary"
				});
			});
		}), this.map.on("contextmenu", (e) => {
			this.cancelPendingMapClicks(), e.originalEvent.preventDefault();
			let t = this.targetAt(e.point);
			this.emit({
				type: "target.activate",
				target: t,
				coordinate: this.targetCoordinate(t, {
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat
				}),
				screenPoint: {
					x: e.point.x,
					y: e.point.y
				},
				trigger: "context"
			});
		}), this.map.on("styledataloading", () => {
			this.ready = !1;
		}), this.map.on("style.load", () => {
			this.ready = !0, this.renderedDocument = void 0, this.gradientParts = [], this.gradientPartsSegments = void 0;
			for (let e of this.imageRegistry()?.values() ?? []) this.setRendererImage(e);
			if (this.addRouteLayers(), this.setWaypointVisibility(this.waypointsVisible), !this.interactionsMounted) {
				this.interactionsMounted = !0, this.addWaypointDragging(), this.addAnnotationDragging(), this.addLineDragging();
				for (let e of this.options.contributions?.values() ?? []) this.mountContribution(e);
			}
			this.render();
		});
	}
	setDocument(e) {
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && X(this.map, Fe).setData(R())), this.document = this.options.decorativePatterns === !1 ? Ct(e) : e, this.render();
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
			X(this.map, V).setData(I(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(nt, "visibility", t), this.map.setLayoutProperty(J, "visibility", t), this.map.setLayoutProperty(tt, "visibility", t), this.map.setLayoutProperty(rt, "visibility", t);
	}
	fitToRoute() {
		let e = me(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(N(t));
		for (let t of e.slice(1)) n.extend(N(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: N(e),
			zoom: Math.max(this.map.getZoom(), 15)
		});
	}
	subscribe(e) {
		return this.listeners.add(e), () => this.listeners.delete(e);
	}
	queuePrimaryClick(e) {
		let t = setTimeout(() => {
			this.pendingMapClicks.delete(t), e();
		}, 500);
		this.pendingMapClicks.add(t);
	}
	cancelPendingMapClicks() {
		for (let e of this.pendingMapClicks) clearTimeout(e);
		this.pendingMapClicks.clear();
	}
	destroy() {
		this.cancelPendingMapClicks(), this.gradientAnimationFrame !== void 0 && cancelAnimationFrame(this.gradientAnimationFrame), this.alternativeAnimationFrame !== void 0 && cancelAnimationFrame(this.alternativeAnimationFrame), this.sectionAnimationFrame !== void 0 && cancelAnimationFrame(this.sectionAnimationFrame);
		for (let e of [...this.contributionSessions.keys()].reverse()) this.removeContribution(e);
		this.unsubscribeContributions?.(), this.listeners.clear(), this.unsubscribeAssets?.(), this.unsubscribeMarkerKinds?.();
		try {
			this.map.remove();
		} catch {}
	}
	addRouteLayers() {
		this.routeData = he(this.document), vt({
			map: this.map,
			document: this.document,
			options: this.options,
			defaultTextFont: this.runtime.defaultTextFont,
			alternatives: this.alternatives,
			routeData: this.routeData,
			waypoints: this.waypointData(),
			assetIds: this.markerAssetIds(),
			markerKinds: this.markerKinds(),
			getDocument: () => this.document,
			isDraggingWaypoint: () => !!this.draggedWaypointId,
			renderAlternativeStyles: () => this.renderAlternativeStyles(),
			bindHoverEvents: !this.interactionsMounted
		});
	}
	addWaypointDragging() {
		this.map.on("mouseenter", J, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", J, () => {
			this.setHoveredWaypoint(void 0), this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		});
		let e = (e) => {
			let t = e.originalEvent.touches;
			if (this.document.geometryLocked || (t ? t.length !== 1 : e.originalEvent.button !== 0)) return;
			let n = e.features?.[0], r = n?.properties?.waypointId ?? n?.id;
			if (r === void 0) return;
			e.preventDefault(), this.draggedWaypointId = String(r), this.waypointDragStart = {
				x: e.point.x,
				y: e.point.y
			}, this.waypointDragMoved = !1, this.waypointDragCoordinate = this.targetCoordinate({
				kind: "waypoint",
				waypointId: String(r)
			}, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			});
			let i = this.map.project(N(this.waypointDragCoordinate));
			this.waypointDragOffset = {
				x: i.x - e.point.x,
				y: i.y - e.point.y
			}, this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing";
		}, t = (e) => {
			if (!this.draggedWaypointId || !this.waypointDragStart || (this.waypointDragMoved ||= Math.hypot(e.point.x - this.waypointDragStart.x, e.point.y - this.waypointDragStart.y) >= 4, !this.waypointDragMoved)) return;
			let t = this.map.unproject([e.point.x + this.waypointDragOffset.x, e.point.y + this.waypointDragOffset.y]);
			this.waypointDragCoordinate = {
				longitude: t.lng,
				latitude: t.lat
			}, X(this.map, q).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = (e) => {
			let t = this.draggedWaypointId, n = this.waypointDragCoordinate, r = this.waypointDragStart;
			t && n && r && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, X(this.map, q).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
				type: "waypoint.move",
				waypointId: t,
				coordinate: n
			}) : this.queuePrimaryClick(() => this.emit({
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
			})));
		};
		this.map.on("mousedown", J, e), this.map.on("touchstart", J, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), X(this.map, q).setData(this.waypointData());
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: q,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: q,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			Ye,
			Xe,
			Ze,
			Ke
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			Ye,
			Xe,
			Ze
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", Ke, (e) => {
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
			t.kind === "marker" ? X(this.map, K).setData(ve(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : X(this.map, We).setData(ye(this.document, t, n));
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
			}, n && X(this.map, Fe).setData(L(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", X(this.map, Fe).setData(R()), this.suppressClickUntil = Date.now() + 500;
			let n = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			};
			if (t.moved) this.emit({
				type: "segment.move",
				segmentId: t.segmentId,
				coordinate: n
			});
			else {
				let t = this.targetAt(e.point);
				this.queuePrimaryClick(() => this.emit({
					type: "target.activate",
					target: t,
					coordinate: n,
					screenPoint: {
						x: e.point.x,
						y: e.point.y
					},
					trigger: "primary"
				}));
			}
		});
	}
	waypointData(e, t) {
		return ge(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? B(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, J), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, "the-mapper-marker-overlap-assets") ?? this.featureAt(e, "the-mapper-marker-assets") ?? this.featureAt(e, "the-mapper-markers"), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, Ke)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, Ve), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Ee), u = l?.properties?.alternativeId ?? l?.id;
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
			J,
			Ye,
			Xe,
			Ze,
			Ke
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = it(e, this.map.project(N(i)), this.map.project(N(a)));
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
				imageId: (e, t) => `${t === "direction" ? Ne : t === "pattern" ? Pe : et}${e}`,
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
			et,
			Ne,
			Pe
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			et,
			Ne,
			Pe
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
		let e = [], t = new globalThis.Map();
		this.alternatives.forEach((e, n) => {
			let r = e.gradientGroup ?? e.id, i = t.get(r) ?? [];
			i.push(n), t.set(r, i);
		}), this.alternativeGradientRanges = [];
		for (let e of t.values()) {
			let t = pe(e.map((e) => this.alternatives[e].geometry.coordinates));
			e.forEach((e, n) => {
				this.alternativeGradientRanges[e] = t[n];
			});
		}
		this.alternatives.forEach((t, n) => {
			let r = t.style;
			if (!r || !r.pattern?.id && !r.dash && (r.gradient?.length ?? 0) < 2) return;
			let i = `${V}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				lineMetrics: !0,
				data: I([t])
			}), e.push(i);
			let a = r.width ?? t.width ?? 4, o = r.opacity ?? t.opacity ?? .72;
			if (r.dash) {
				let n = `${i}-casing`;
				if (this.map.addLayer({
					id: n,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-color": "#ffffff",
						"line-width": a + 3,
						"line-opacity": o * .72,
						"line-dasharray": r.dash.map((e) => e * a / (a + 3))
					}
				}, Te), e.push(n), !r.pattern?.id && (r.gradient?.length ?? 0) < 2) {
					let n = `${i}-solid`;
					this.map.addLayer({
						id: n,
						type: "line",
						source: i,
						layout: {
							"line-cap": "round",
							"line-join": "round"
						},
						paint: {
							"line-color": r.color ?? t.color ?? "#64748b",
							"line-width": a,
							"line-opacity": o,
							"line-dasharray": [...r.dash]
						}
					}, Te), e.push(n);
				}
			}
			if ((r.gradient?.length ?? 0) >= 2) {
				let o = `${i}-gradient`;
				this.map.addLayer({
					id: o,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-gradient": M(r, 0, this.alternativeGradientRanges[n]),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, Te), e.push(o);
			}
			if (r.pattern?.id) {
				let n = `${i}-pattern`;
				this.map.addLayer({
					id: n,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-pattern": ut(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, Te), e.push(n);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			this.alternatives.forEach(({ style: e }, n) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let r = `${V}-style-${n}-gradient`;
				if (!this.map.getLayer(r)) return;
				let i = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), a = 1 - (t - this.alternativeAnimationStartedAt) / i % 1;
				this.map.setPaintProperty(r, "line-gradient", M(e, a, this.alternativeGradientRanges[n]));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		let e = this.renderedDocument, t = !e || e.segments !== this.document.segments;
		(t || e?.labels?.routeName !== this.document.labels?.routeName || P(e) !== P(this.document)) && X(this.map, H).setData(this.routeData = he(this.document)), t && X(this.map, Le).setData(z(this.document)), X(this.map, ze).setData(be(this.document)), this.renderSectionAnimation(), X(this.map, We).setData(ye(this.document)), X(this.map, K).setData(ve(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!e || e.waypoints !== this.document.waypoints || t) && X(this.map, q).setData(this.waypointData()), this.renderedDocument = this.document, this.renderGradient(), this.map.setPaintProperty(U, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(W, "line-opacity", this.document.style.opacity ?? 1);
		let n = this.document.style.width ?? 5, r = this.document.style.dash, i = n + (this.options.routeAppearance?.casingWidth ?? 4), a = n + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(Oe, "line-dasharray", r?.map((e) => e * n / i) ?? [1, 0]), this.map.setPaintProperty(De, "line-dasharray", r?.map((e) => e * n / a) ?? [1, 0]), this.map.setPaintProperty(W, "line-dasharray", r ? [...r] : [1, 0]);
		let o = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(Oe, "line-opacity", o * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(De, "line-opacity", o * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(U, "line-width", n), this.map.setPaintProperty(W, "line-width", n), this.map.setPaintProperty(Oe, "line-width", n + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(De, "line-width", n + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(U, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let s = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(W, "visibility", s ? "visible" : "none"), s) {
			let e = ut(s);
			this.map.hasImage(e) && this.map.setPaintProperty(W, "line-pattern", e);
		}
		let c = this.document.style.direction;
		this.map.setLayoutProperty(G, "visibility", c?.enabled === !1 ? "none" : "visible");
		let l = lt(c?.icon ?? "chevron");
		this.map.setLayoutProperty(G, "icon-image", this.map.hasImage(l) ? l : lt("chevron")), this.map.setPaintProperty(G, "icon-color", c?.color ?? "#ffffff"), this.map.setPaintProperty(G, "icon-halo-color", c?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(G, "icon-halo-width", c?.haloWidth ?? 0), this.map.setPaintProperty(G, "icon-opacity", c?.opacity ?? 1), this.map.setLayoutProperty(G, "icon-size", c?.size ?? .95), this.map.setLayoutProperty(G, "symbol-spacing", c?.spacing ?? 160);
	}
	syncGradientParts() {
		let e = (this.document.style.gradient?.length ?? 0) >= 2;
		if (this.gradientPartsSegments === this.document.segments && this.gradientPartsEnabled === e) return;
		for (let { id: e } of this.gradientParts) this.map.getLayer(e) && this.map.removeLayer(e);
		this.gradientParts = [], this.gradientPartsSegments = this.document.segments, this.gradientPartsEnabled = e;
		let t = this.routeData?.features ?? [];
		e && t.length > 1 && t.forEach((e, t) => {
			let n = `${U}-gradient-part-${t}`, r = {
				start: e.properties.progressStart,
				end: e.properties.progressEnd
			};
			this.map.addLayer({
				id: n,
				type: "line",
				source: H,
				filter: [
					"==",
					["id"],
					e.id
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: { "line-gradient": M(this.document.style, 0, r) }
			}, W), this.gradientParts.push({
				id: n,
				range: r
			});
		}), this.map.setLayoutProperty(U, "visibility", this.gradientParts.length ? "none" : "visible");
	}
	paintGradient(e = 0) {
		if (this.gradientParts.length) for (let { id: t, range: n } of this.gradientParts) this.map.setPaintProperty(t, "line-gradient", M(this.document.style, e, n));
		else this.map.setPaintProperty(U, "line-gradient", M(this.document.style, e));
	}
	renderGradient() {
		this.syncGradientParts();
		for (let { id: e } of this.gradientParts) this.map.setPaintProperty(e, "line-width", this.document.style.width ?? 5), this.map.setPaintProperty(e, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(e, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		if (!(this.document.style.gradientAnimation?.enabled === !0 && (this.document.style.gradient?.length ?? 0) >= 2)) {
			this.gradientAnimationFrame !== void 0 && (cancelAnimationFrame(this.gradientAnimationFrame), this.gradientAnimationFrame = void 0), this.paintGradient();
			return;
		}
		if (this.paintGradient(this.routeGradientPhase(performance.now())), this.gradientAnimationFrame !== void 0) return;
		let e = (t) => {
			!this.ready || !this.map.getLayer("the-mapper-route") || this.paintGradient(this.routeGradientPhase(t)), this.gradientAnimationFrame = requestAnimationFrame(e);
		};
		this.gradientAnimationFrame = requestAnimationFrame(e);
	}
	routeGradientPhase(e) {
		let t = Math.max(250, Math.min(6e4, this.document.style.gradientAnimation?.durationMs ?? 3e3));
		return 1 - (e - this.animationEpoch) / t % 1;
	}
	renderSectionAnimation() {
		if (!([this.document.style, ...this.document.sections.map(({ style: e }) => e)].filter((e) => e?.animation?.enabled === !0 && (e.animation.type === "pulse" || this.options.decorativePatterns !== !1)).length > 0)) {
			this.sectionAnimationFrame !== void 0 && (cancelAnimationFrame(this.sectionAnimationFrame), this.sectionAnimationFrame = void 0), this.setSectionPulse(0), this.setPatternPhase(0);
			return;
		}
		if (this.sectionAnimationFrame !== void 0) return;
		this.sectionAnimationStartedAt = performance.now();
		let e = (t) => {
			let n = [this.document.style, ...this.document.sections.map(({ style: e }) => e)].filter((e) => e?.animation?.enabled === !0 && (e.animation.type === "pulse" || this.options.decorativePatterns !== !1)), r = n.map((e) => e?.animation?.durationMs ?? 1500), i = Math.max(250, Math.min(6e4, r[0] ?? 1500)), a = (t - this.sectionAnimationStartedAt) / i % 1;
			this.setSectionPulse((Math.sin(a * Math.PI * 2 - Math.PI / 2) + 1) / 2), n.some((e) => e?.animation?.type === "flow") && t - this.sectionPatternUpdatedAt >= 50 && (this.setPatternPhase(a), this.sectionPatternUpdatedAt = t), this.sectionAnimationFrame = requestAnimationFrame(e);
		};
		this.sectionAnimationFrame = requestAnimationFrame(e);
	}
	setSectionPulse(e) {
		this.map.setPaintProperty(Ve, "line-opacity", [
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
		]), this.map.setPaintProperty(Ve, "line-width", [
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
		if (this.options.decorativePatterns === !1) return;
		let t = new Set(this.options.linePatterns?.map(({ id: e }) => e));
		for (let n of ot(e)) {
			if (t.has(n.id)) continue;
			let e = ut(n.id);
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
function Ct(e) {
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
var { Map: wt, NavigationControl: Tt, LngLatBounds: Et } = await new Promise((e, t) => {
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
}), Dt = {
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
}, Ot = class extends xt {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: Dt.standard,
			createMap: (t) => new wt({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new Tt(),
			createBounds: (e) => new Et(e, e)
		}, t);
	}
}, kt = {
	paved: {
		key: "paved",
		label: "Paved",
		color: "#0284c7"
	},
	unpaved: {
		key: "unpaved",
		label: "Unpaved",
		color: "#b45309"
	},
	unknown: {
		key: "unknown",
		label: "Unknown",
		color: "#737373"
	}
};
function Z(e) {
	return [
		"paved",
		"rough",
		"paved_smooth",
		"paved_rough"
	].includes(e) ? kt.paved : [
		"gravel",
		"compacted",
		"dirt",
		"unpaved"
	].includes(e) ? kt.unpaved : kt.unknown;
}
function At(e, t, n = {}) {
	if (!t) return;
	if (t.replaceChildren(), !e) {
		t.textContent = "Not checked yet.";
		return;
	}
	t.hidden = !1;
	let r = document.createElement("strong");
	r.textContent = "Surface estimate", t.append(r);
	let i = {
		paved: 0,
		unpaved: 0,
		unknown: 0
	};
	for (let [t, n] of Object.entries(e.totals || {})) Number.isFinite(n) && n > 0 && (i[Z(t).key] += n);
	for (let [n, r] of Object.entries(kt)) {
		let a = i[r.key];
		if (a <= 0) continue;
		let o = document.createElement("div");
		o.className = "route-surface-row";
		let s = document.createElement("span");
		s.textContent = n === "unknown" ? "Not mapped" : r.label;
		let c = document.createElement("span");
		c.textContent = `${Number((a / 1e3).toFixed(1))} km · ${Math.round(a / e.totalMeters * 100)}%`, o.append(s, c), t.append(o);
	}
	if (i.unknown > 0 || n.repeats) {
		let e = document.createElement("small");
		e.textContent = [i.unknown > 0 ? "Some surfaces haven’t been mapped." : "", n.repeats ? "Each circuit shown once." : ""].filter(Boolean).join(" "), t.append(e);
	}
}
//#endregion
//#region web/mapper/surfaces.ts
var jt = /* @__PURE__ */ new WeakMap();
function Mt(e) {
	let t = jt.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return jt.set(e.segments, a), a;
}
function Nt(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === Mt(e) ? n.report : void 0;
}
function Pt(e, t) {
	if (!Array.isArray(t?.segments) || !t.segments.length || !Number.isFinite(t.totalMeters) || !(t.totalMeters > 0) || !(o(e) > 0)) return;
	let n = [];
	for (let e of t.segments) {
		let t = Z(e.kind).key, r = n.at(-1);
		r?.kind === t ? r.lengthMeters += e.lengthMeters : n.push({
			kind: t,
			lengthMeters: e.lengthMeters
		});
	}
	let r = 0;
	return n.flatMap((n, i) => {
		let a = f(e, Math.min(1, r / t.totalMeters));
		r += n.lengthMeters;
		let o = f(e, Math.min(1, r / t.totalMeters));
		return a && o ? [{
			id: `surface-${i}`,
			kind: "span",
			category: "surface",
			value: n.kind,
			start: a,
			end: o
		}] : [];
	});
}
function Ft(e) {
	let t = Nt(e);
	return t && Ht(t), Pt(e, t);
}
var Q = /* @__PURE__ */ new Map(), It = /* @__PURE__ */ new Set(), Lt = /* @__PURE__ */ new WeakMap(), Rt = 0, zt = /* @__PURE__ */ new Set([
	"paved",
	"rough",
	"gravel",
	"compacted",
	"dirt",
	"unpaved",
	"unknown"
]);
function Bt(e) {
	return `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)}`;
}
function Vt(e) {
	return Array.isArray(e) && e.length === 2 && Number.isFinite(e[0]) && Number.isFinite(e[1]) && Math.abs(e[0]) <= 180 && Math.abs(e[1]) <= 90;
}
function Ht(e) {
	if (e?.provider !== "brouter-osm" || !Array.isArray(e.segments) || e.segments.length > 1e3 || !Number.isFinite(Date.parse(e.checkedAt))) return;
	let t = 0;
	for (let n of e.segments) if (!zt.has(n?.kind) || !Array.isArray(n.geometry) || n.geometry.length < 2 || (t += n.geometry.length, t > 12e3 || !n.geometry.every(Vt))) return;
	let n = `${e.geometryHash}:${e.checkedAt}`;
	if (!It.has(n)) {
		It.add(n), It.size > 64 && It.delete(It.values().next().value);
		for (let t of e.segments) for (let n = 1; n < t.geometry.length; n++) {
			let r = t.geometry[n - 1], i = t.geometry[n], a = Bt({
				longitude: r[0],
				latitude: r[1]
			}), o = Bt({
				longitude: i[0],
				latitude: i[1]
			});
			for (let n of [`${a}:${o}`, `${o}:${a}`]) {
				let r = Q.get(n);
				t.kind === "unknown" && r?.kind !== "unknown" && r && Date.parse(r.checkedAt) > Date.now() - 864e5 || (Q.delete(n), Q.set(n, {
					kind: t.kind,
					checkedAt: e.checkedAt
				}), Q.size > 4e4 && Q.delete(Q.keys().next().value));
			}
		}
		Rt++;
	}
}
function Ut(t) {
	let n = t.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t));
	if (n.length < 2 || !Q.size) return;
	let r = [], i = {}, a = 0, o = 0, s = !0, c = (/* @__PURE__ */ new Date()).toISOString();
	for (let t = 1; t < n.length; t++) {
		let l = n[t - 1], u = n[t], d = e(l, u);
		if (d <= 0) continue;
		let f = Q.get(`${Bt(l)}:${Bt(u)}`), p = f && Date.parse(f.checkedAt) > Date.now() - 864e5, m = p ? f.kind : "unknown";
		p ? (o++, f.checkedAt < c && (c = f.checkedAt)) : s = !1, a += d, i[m] = (i[m] || 0) + d;
		let h = r.at(-1), g = [u.longitude, u.latitude];
		h?.kind === m ? (h.lengthMeters += d, h.geometry.push(g)) : r.push({
			kind: m,
			lengthMeters: d,
			geometry: [[l.longitude, l.latitude], g]
		});
	}
	return o ? {
		complete: s,
		report: {
			provider: "brouter-osm",
			geometryHash: "",
			checkedAt: c,
			totalMeters: a,
			totals: i,
			segments: r
		}
	} : void 0;
}
function Wt(e) {
	let t = Nt(e);
	t && Ht(t);
	let n = Lt.get(e.segments);
	if (n?.revision === Rt) return n.value;
	let r = Ut(e);
	return Lt.set(e.segments, {
		revision: Rt,
		value: r
	}), r;
}
function Gt(e) {
	let t = Wt(e);
	return t && Pt(e, t.report);
}
async function Kt(e, t) {
	let n = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t)).map((e) => `${Bt(e)};`).join(""), r = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n));
	return {
		...t,
		geometryHash: Array.from(new Uint8Array(r), (e) => e.toString(16).padStart(2, "0")).join("")
	};
}
function qt(e) {
	return e.data?.unpaved === !0 || Z(String(e.value)).key === "unpaved";
}
function Jt(e) {
	return Z(e).label;
}
//#endregion
//#region web/mapper/visuals/terrain-sampling.ts
async function Yt(e, t, n = {}) {
	let r = t.map(E);
	if (r.length < 2 || r.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
	if (ie(t)) return {
		points: r,
		elevationGain: Xt(r)
	};
	let i = n.signal, a = Math.max(1, Math.ceil((r.length - 1) / 511)), o = [];
	for (let e = 0; e < r.length; e += a) o.push(e);
	o.at(-1) !== r.length - 1 && o.push(r.length - 1);
	let s = [0];
	for (let e = 1; e < r.length; e++) s.push(s[e - 1] + D(r[e - 1], r[e]));
	let c = Date.now() + 8e3;
	do {
		if (i?.aborted) return null;
		try {
			e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.getTerrain()?.source !== "retki-terrain-dem" && e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			});
			let t = o.map((t) => ({
				index: t,
				elevation: e.queryTerrainElevation([r[t].lng, r[t].lat], { exaggerated: !1 })
			}));
			if (t.every((e) => Number.isFinite(e.elevation))) {
				let e = r.map((e) => ({
					...e,
					elevation: e.elevation ?? NaN
				}));
				for (let n = 1; n < t.length; n++) {
					let r = t[n - 1], i = t[n], a = s[i.index] - s[r.index];
					for (let t = r.index; t <= i.index; t++) {
						if (Number.isFinite(e[t].elevation)) continue;
						let n = a > 0 ? (s[t] - s[r.index]) / a : 0;
						e[t].elevation = r.elevation + (i.elevation - r.elevation) * n;
					}
				}
				return {
					points: e,
					elevationGain: Xt(e)
				};
			}
		} catch {}
		await new Promise((e) => {
			let t = () => {
				window.clearTimeout(n), i?.removeEventListener("abort", t), e();
			}, n = window.setTimeout(t, 250);
			i?.addEventListener("abort", t, { once: !0 });
		});
	} while (Date.now() < c);
	return null;
}
function Xt(e) {
	let t = 0, n = e[0]?.elevation || 0;
	for (let r = 1; r < e.length; r++) {
		let i = e[r].elevation - n;
		i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
	}
	return Math.round(t);
}
//#endregion
//#region web/mapper/route-document.ts
var Zt = () => crypto.randomUUID(), Qt = (e) => l(e.lng ?? e[0], e.lat ?? e[1]), $t = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function en(e) {
	let t = e?.appearance || {}, n = {
		sunset: [
			"#6d28d9",
			"#db2777",
			"#f97316",
			"#facc15"
		],
		ocean: [
			"#0f766e",
			"#0891b2",
			"#2563eb",
			"#312e81"
		],
		forest: [
			"#14532d",
			"#16a34a",
			"#84cc16",
			"#facc15"
		]
	};
	return {
		color: t.color || "#285b4d",
		width: t.width || 6,
		direction: {
			enabled: t.directionIcon !== "none",
			icon: t.directionIcon || "chevron",
			size: .95,
			spacing: 160
		},
		...t.pattern === "dashed" ? { dash: [2, 2] } : t.pattern === "dotted" ? { dash: [.25, 1.5] } : {},
		...n[t.gradient] ? { gradient: n[t.gradient].map((e, t, n) => ({
			color: e,
			offset: t / (n.length - 1)
		})) } : {}
	};
}
function tn(t, n) {
	let r = {
		...c({
			id: n,
			name: t.Name || "Untitled route"
		}),
		style: en(t.Annotations)
	}, a = (t.Geometry || []).map((e) => ({
		coordinate: Qt(e),
		elevation: e.elevation ?? e[2]
	}));
	if (a.length < 2) return r;
	let s = t.Waypoints || [];
	if (s.length < 2) {
		let e = Math.max(1, Math.ceil(a.length / 49));
		s = a.filter((t, n) => n % e === 0 || n === a.length - 1).map((e) => $t(e.coordinate));
	}
	let l = Qt(s[0]), u = Qt(s.at(-1)), d = s.length > 2 && e(l, u) < 1;
	r.closed = d || t.Annotations?.laps > 1 && e(a[0].coordinate, a.at(-1).coordinate) <= 20, d && (s = s.slice(0, -1)), r.waypoints = s.map((e) => ({
		id: Zt(),
		coordinate: Qt(e)
	}));
	let p = 0;
	r.segments = [];
	for (let t = 1; t < (r.closed ? r.waypoints.length + 1 : r.waypoints.length); t++) {
		let n = a.length - 1;
		if (t < (r.closed ? r.waypoints.length : r.waypoints.length - 1)) {
			let i = Infinity;
			for (let o = p; o < a.length; o++) {
				let s = e(a[o].coordinate, r.waypoints[t].coordinate);
				s < i && (i = s, n = o);
			}
		}
		let o = a.slice(p, n + 1);
		o.length < 2 && o.push(o[0] || a[p]);
		let s = {
			type: "LineString",
			coordinates: o.map((e) => e.coordinate)
		};
		r.segments.push({
			id: Zt(),
			startWaypointId: r.waypoints[t - 1].id,
			endWaypointId: r.waypoints[t % r.waypoints.length].id,
			geometry: s,
			distanceMeters: i(s),
			source: { providerId: "saved" },
			...o.every((e) => Number.isFinite(e.elevation)) ? { elevations: o.map((e) => e.elevation) } : {}
		}), p = n;
	}
	let m = t.Annotations || {}, h = o(r);
	return r.annotationTypes = (m.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (m.sections || []).flatMap((e) => {
		let t = f(r, e.startM / h), n = f(r, e.endM / h);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (m.markers || []).flatMap((e) => {
		let t = f(r, e.distanceM / h);
		return t ? [{
			id: e.id,
			anchor: t,
			label: e.label,
			kind: {
				REGROUP: "regroup",
				WATER: "water",
				CAUTION: "hazard"
			}[e.type] || "regroup"
		}] : [];
	}), m.surface && (r.extensions = { "retki.surfaces": { primary: {
		geometry: Mt(r),
		report: m.surface
	} } }), m.laps > 1 && (r.extensions = {
		...r.extensions,
		"retki.circuit": { primary: m.laps }
	}), m.circuits?.length && (r.extensions = {
		...r.extensions,
		"retki.circuitSections": { primary: m.circuits.flatMap((e) => {
			let t = f(r, e.startOffset), n = f(r, e.endOffset);
			return t && n ? [{
				id: e.id,
				name: e.name || "Circuit",
				start: t,
				end: n,
				laps: e.laps
			}] : [];
		}) }
	}), r;
}
function nn(e, t = e?.ID || "new") {
	if (e?.Variants?.mapperDocument) return e.Variants.version === 2 ? on(e.Variants.mapperDocument) : {
		...e.Variants.mapperDocument,
		name: e.Name || e.Variants.mapperDocument.name
	};
	let n = t, r = tn(e || {}, n);
	if (e?.Variants?.version === 1 && e.Variants.variants?.length) {
		let t = e.Variants.variants;
		r.variants = t.map((e, t) => {
			let r = tn({
				Name: e.name,
				RideType: e.path.rideType,
				Geometry: e.path.points.map((e) => [
					e.lng,
					e.lat,
					e.elevation
				]),
				Waypoints: e.path.waypoints,
				Annotations: e.path.annotations
			}, n);
			return {
				id: e.id,
				name: e.name,
				sourceVariantId: e.sourceVariantId,
				color: r.style.color,
				style: r.style,
				path: {
					closed: r.closed,
					geometryLocked: r.geometryLocked,
					waypoints: r.waypoints,
					segments: r.segments,
					sections: r.sections,
					markers: r.markers
				}
			};
		}), r.activeVariantId = e.Variants.activeVariantId, r.extensions = {
			...r.extensions,
			"retki.routing": {
				primary: e.RideType,
				...Object.fromEntries(t.map((e) => [e.id, e.path.rideType]))
			}
		};
	}
	return r;
}
function rn(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => $t(n, e.elevations?.[r + +!!t])));
}
function an(e) {
	return !e.variants?.length || !e.variantNetwork ? e : {
		...e,
		waypoints: [],
		segments: [],
		sections: [],
		markers: []
	};
}
function on(e) {
	let t = e.variants?.find((t) => t.id === e.activeVariantId);
	if (!t || !e.variantNetwork) return e;
	let n = new Map(e.variantNetwork.waypoints.map((e) => [e.id, e]));
	return {
		...e,
		closed: t.closed ?? !1,
		geometryLocked: t.geometryLocked ?? !1,
		waypoints: (t.waypointIds || []).flatMap((e) => {
			let t = n.get(e);
			return t ? [t] : [];
		}),
		segments: s(t, e.variantNetwork),
		sections: t.sections || [],
		markers: t.markers || [],
		style: {
			...t.style,
			gradientAnimation: e.style.gradientAnimation
		}
	};
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function sn(e, t, n) {
	let r = await Yt(e, rn(t), { signal: n });
	if (!r || n.aborted) return null;
	let i = 0;
	return t.segments.map((e) => {
		let t = r.points.slice(i, i + e.geometry.coordinates.length).map((e) => e.elevation);
		return i += e.geometry.coordinates.length - 1, {
			...e,
			elevations: t
		};
	});
}
//#endregion
//#region web/mapper/profile-hover.ts
function cn(e, t, n) {
	let r = 0, a = null, o = !1, s = null, c = /* @__PURE__ */ new Map(), l = () => {
		r && cancelAnimationFrame(r), r = 0, a = null, o && n()?.clearHover(), o = !1;
	}, u = () => {
		r = 0;
		let u = a;
		a = null;
		let d = n();
		if (!u || !d || u.originalEvent?.buttons || e.isMoving() || !e.getLayer("the-mapper-route-hit-area")) {
			l();
			return;
		}
		let f = u.originalEvent?.target;
		if (f instanceof Element && f.closest("button, a, input, select, textarea, .mapboxgl-ctrl")) {
			l();
			return;
		}
		let p = e.queryRenderedFeatures(u.point, { layers: ["the-mapper-route-hit-area"] })[0];
		if (!p) {
			l();
			return;
		}
		let m = t();
		if (m.segments !== s) {
			c.clear();
			let e = 0;
			for (let t of m.segments) c.has(t.id) || c.set(t.id, {
				offset: e,
				points: t.geometry.coordinates.map((e) => ({
					lng: e.longitude,
					lat: e.latitude
				}))
			}), e += i(t.geometry);
			s = m.segments;
		}
		let h = c.get(String(p.properties?.segmentId));
		if (!h) {
			l();
			return;
		}
		let g = h.offset + k(h.points, {
			lng: u.lngLat.lng,
			lat: u.lngLat.lat
		});
		o = d.focusDistance(g);
	}, d = (e) => {
		a = e, r ||= requestAnimationFrame(u);
	};
	return e.on("mousemove", d), e.on("mouseout", l), e.on("movestart", l), () => {
		l(), e.off("mousemove", d), e.off("mouseout", l), e.off("movestart", l);
	};
}
//#endregion
//#region web/mapper/elevation-range.ts
function ln(e, t, n) {
	let r = e.at(t).point, i = e.at(n).point, a = 0, o = e.samples.length;
	for (; a < o;) {
		let n = a + o >>> 1;
		e.samples[n].distance <= t ? a = n + 1 : o = n;
	}
	let s = [[r.lng, r.lat]];
	for (let t = a; t < e.points.length && e.samples[t].distance < n; t++) s.push([e.points[t].lng, e.points[t].lat]);
	return s.push([i.lng, i.lat]), s;
}
//#endregion
//#region web/mapper/map-slopes.ts
function un(e, t, n) {
	let r = `retki-map-${t}`, i = [
		`${r}-halo`,
		`${r}-line`,
		`${r}-ends`,
		`${r}-labels`
	], a = t === "climbs" ? "#ea580c" : "#2563eb", o = t === "climbs" ? "#9a3412" : "#1e40af", s = t === "climbs" ? "Climb" : "Descent", c = null, l = !1, u = null, d = {
		type: "FeatureCollection",
		features: []
	}, f = () => {
		if (e.getLayer("the-mapper-route")) {
			e.getSource(r) || (e.addSource(r, {
				type: "geojson",
				data: d
			}), e.addLayer({
				id: i[0],
				type: "line",
				source: r,
				filter: [
					"==",
					["geometry-type"],
					"LineString"
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": "#fff",
					"line-width": 13,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: i[1],
				type: "line",
				source: r,
				filter: [
					"==",
					["geometry-type"],
					"LineString"
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": a,
					"line-width": 7,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: i[2],
				type: "circle",
				source: r,
				filter: [
					"==",
					["get", "role"],
					"end"
				],
				paint: {
					"circle-radius": 4,
					"circle-color": a,
					"circle-stroke-color": "#fff",
					"circle-stroke-width": 2
				}
			}), e.addLayer({
				id: i[3],
				type: "symbol",
				source: r,
				filter: [
					"==",
					["get", "role"],
					"label"
				],
				layout: {
					"text-field": ["get", "label"],
					"text-size": 12,
					"text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
					"text-anchor": "bottom",
					"text-offset": [0, -1],
					"text-padding": 8
				},
				paint: {
					"text-color": o,
					"text-halo-color": "#fff",
					"text-halo-width": 2
				}
			})), e.getSource(r).setData(d);
			for (let n of i) e.setLayoutProperty(n, "visibility", l && c?.[t].length ? "visible" : "none");
		}
	}, p = (e, n) => {
		c = e, l = n, e !== u && (u = e, d = {
			type: "FeatureCollection",
			features: e?.[t].flatMap((n, r) => {
				let i = ln(e, n.startM, n.endM), a = e.at((n.startM + n.endM) / 2).point, o = {
					climb: r + 1,
					grade: n.grade,
					distanceMeters: n.distanceM,
					gainMeters: n.gainM,
					lossMeters: n.lossM,
					kind: t,
					label: `${s} ${r + 1} · ${Number(n.grade.toFixed(1))}%`
				};
				return [
					{
						type: "Feature",
						properties: o,
						geometry: {
							type: "LineString",
							coordinates: i
						}
					},
					{
						type: "Feature",
						properties: {
							...o,
							role: "label"
						},
						geometry: {
							type: "Point",
							coordinates: [a.lng, a.lat]
						}
					},
					...[i[0], i.at(-1)].map((e) => ({
						type: "Feature",
						properties: {
							...o,
							role: "end"
						},
						geometry: {
							type: "Point",
							coordinates: e
						}
					}))
				];
			}) || []
		}), f();
	}, m = (r) => {
		if (!n || !l || !c || !r.lngLat) return;
		let a = e.queryRenderedFeatures(r.point, { layers: i.filter((t) => e.getLayer(t)) })[0], o = Number(a?.properties?.climb) - 1, s = c[t][o];
		s && Number.isFinite(r.lngLat.lng) && Number.isFinite(r.lngLat.lat) && n(s, o, [r.lngLat.lng, r.lngLat.lat]);
	};
	return n && e.on("click", m), e.on("style.load", f), {
		update: p,
		destroy() {
			n && e.off("click", m), e.off("style.load", f);
			for (let t of [...i].reverse()) e.getLayer(t) && e.removeLayer(t);
			e.getSource(r) && e.removeSource(r);
		}
	};
}
//#endregion
//#region web/mapper/variant-name.ts
function dn(e) {
	return e.replace(/^(?:[A-Z]\s*·\s*)+/, "").trim() || "Route option";
}
function fn(e, t) {
	let n = dn(e).slice(0, 85), r = `${n} copy`, i = 2;
	for (; t.some((e) => dn(e.name) === r);) r = `${n} copy ${i++}`;
	return r;
}
//#endregion
//#region web/mapper/surface-overlays.ts
function pn(e, t) {
	return t.filter(qt).flatMap((t) => {
		let n = mn(e, t), r = _n(String(t.value));
		return n ? [{
			id: `surface:${t.id}`,
			geometry: n,
			interactive: !1,
			placement: "above-route",
			color: r.color,
			decoration: r.decoration,
			decorationColor: r.decorationColor,
			opacity: 1,
			width: 3
		}] : [];
	});
}
function mn(e, t) {
	let r = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), i = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (r === -1 || i < r) return;
	let a = [];
	for (let o = r; o <= i; o += 1) {
		let s = e.segments[o];
		if (!s) continue;
		let c = n(s.geometry, o === r ? t.start.offset : 0, o === i ? t.end.offset : 1);
		for (let e of c.coordinates) {
			let t = a.at(-1);
			(t?.latitude !== e.latitude || t.longitude !== e.longitude) && a.push(e);
		}
	}
	return a.length < 2 ? void 0 : {
		type: "LineString",
		coordinates: a
	};
}
function hn(e) {
	return [...new Set(e.filter(qt).map(({ value: e }) => Z(String(e)).key))].map((e) => {
		let t = _n(e);
		return {
			id: `surface:${e}`,
			label: Z(e).label,
			color: t.color,
			decoration: t.decoration
		};
	});
}
function gn(e) {
	let t = e.filter(qt).length;
	return t === 0 ? e.some((e) => e.value === "unknown") ? "Surfaces checked · some coverage unknown" : "Surfaces checked · no mapped unpaved spans" : `Surfaces checked · ${t} unpaved ${t === 1 ? "span" : "spans"}`;
}
function _n(e) {
	return {
		color: Z(e).color,
		decorationColor: "#451a03",
		decoration: "dotted"
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var vn = class {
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
};
//#endregion
//#region web/mapper/route-legend.ts
function yn(e) {
	let t = /* @__PURE__ */ new Set([...e.sections.map(({ annotationTypeId: e }) => e), ...e.markers.map(({ annotationTypeId: e }) => e)]), n = e.annotationTypes.filter(({ id: e }) => t.has(e)).map(({ id: e, label: t, color: n, icon: r }) => ({
		id: `type:${e}`,
		label: t,
		color: n,
		...r ? { icon: r } : {}
	}));
	for (let t of e.sections) !t.annotationTypeId && t.name && n.push({
		id: `section:${t.id}`,
		label: t.name,
		color: t.style?.color ?? e.style.color ?? "#2563eb",
		animated: t.style?.animation?.enabled === !0
	});
	return n;
}
function bn(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n >= 0 ? dn(t[n].name || e.name) : e.name;
}
function xn(e) {
	let t = e.style.gradient;
	return !t || t.length < 2 ? e.style.color ?? "#2563eb" : `linear-gradient(90deg, ${t.map(({ offset: e, color: t }) => `${t} ${Math.round(e * 100)}%`).join(", ")})`;
}
var Sn = new vn([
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
//#region web/mapper/route-renderer.ts
function Cn(e) {
	return new Ot({
		decorativePatterns: !1,
		style: Dt.outdoors,
		...e,
		waypointStyle: {
			endpointRadius: 8,
			viaRadius: 2.5,
			startColor: "#285b4d",
			finishColor: "#285b4d",
			loopColor: "#285b4d",
			...e.waypointStyle
		}
	});
}
//#endregion
export { At as A, S as B, Ht as C, Ft as D, Wt as E, re as F, g as G, ne as H, ee as I, d as J, h as K, y as L, j as M, de as N, Jt as O, oe as P, w as R, qt as S, Gt as T, T as U, C as V, b as W, l as X, f as Y, c as Z, rn as _, xn as a, Mt as b, gn as c, un as d, ln as f, nn as g, an as h, bn as i, Dt as j, Nt as k, fn as l, sn as m, Sn as n, hn as o, cn as p, u as q, yn as r, pn as s, Cn as t, dn as u, tn as v, Pt as w, Kt as x, $t as y, v as z };

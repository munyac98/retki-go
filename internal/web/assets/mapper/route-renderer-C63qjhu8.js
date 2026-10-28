import { a as e, c as t, i as n, n as r, o as i, r as a, s as o, u as s } from "./src-DXkpWk1i.js";
//#region web/mapper/panel-drag.ts
var c = () => window.matchMedia("(max-width:760px), (max-height:500px) and (pointer:coarse)").matches;
function l(e, t, n) {
	let r = 0, i = 0, a, o = (t, a) => {
		let o = n(), s = e.getBoundingClientRect(), c = s.left - r, l = s.top - i;
		r = Math.max(o.left + 8 - c, Math.min(t, Math.max(o.left + 8, o.right - s.width - 8) - c)), i = Math.max(o.top + 8 - l, Math.min(a, Math.max(o.top + 8, o.bottom - s.height - 8) - l)), e.style.transform = `translate(${r}px,${i}px)`;
	}, s = (n) => {
		let o = n.target;
		n.button === 0 && o.closest(t) && !o.closest("button,a,input,select") && (n.preventDefault(), n.stopPropagation(), a = {
			id: n.pointerId,
			startX: n.clientX,
			startY: n.clientY,
			x: r,
			y: i
		}, e.setPointerCapture(n.pointerId));
	}, c = (e) => {
		a && e.pointerId === a.id && (e.preventDefault(), o(a.x + e.clientX - a.startX, a.y + e.clientY - a.startY));
	}, l = () => {
		a = void 0;
	}, u = (n) => {
		if (!n.target.matches(t)) return;
		let a = n.shiftKey ? 40 : 16, s = {
			ArrowLeft: [-a, 0],
			ArrowRight: [a, 0],
			ArrowUp: [0, -a],
			ArrowDown: [0, a]
		};
		n.key === "Home" ? (n.preventDefault(), r = 0, i = 0, e.style.transform = "") : s[n.key] && (n.preventDefault(), o(r + s[n.key][0], i + s[n.key][1]));
	}, d = () => {
		(r || i) && o(r, i);
	};
	return e.addEventListener("pointerdown", s), e.addEventListener("pointermove", c), e.addEventListener("pointerup", l), e.addEventListener("pointercancel", l), e.addEventListener("keydown", u), window.addEventListener("resize", d), () => {
		e.removeEventListener("pointerdown", s), e.removeEventListener("pointermove", c), e.removeEventListener("pointerup", l), e.removeEventListener("pointercancel", l), e.removeEventListener("keydown", u), window.removeEventListener("resize", d);
	};
}
var { Map: u, Marker: d, Popup: f, NavigationControl: p, LngLatBounds: m } = await new Promise((e, t) => {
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
});
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function h({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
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
function g(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function ee(t, n) {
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
function _(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = b(n), a = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (a !== -1 && r !== 0) return (b(n.slice(0, a)) + (n[a] ?? 0) * y(t.offset)) / r;
}
function v(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = b(n);
	if (r === 0) return;
	let a = r * y(t), o = 0;
	for (let [t, r] of e.segments.entries()) {
		let i = n[t] ?? 0;
		if (o + i >= a || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: i === 0 ? 0 : (a - o) / i
		};
		o += i;
	}
}
function y(e) {
	return Math.max(0, Math.min(1, e));
}
function b(e) {
	return e.reduce((e, t) => e + t, 0);
}
function te(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
		coordinate: n,
		...e.elevations?.length === e.geometry.coordinates.length ? { elevation: e.elevations[r + +!!t] } : {}
	})));
}
function x(t, n = [], r = 1) {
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
var S = 2e5, ne = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 50;
function C(e, t = e.activeVariantId) {
	let n = e.extensions?.["retki.circuit"], r = t;
	for (let t = 0; r && t < 12; t++) {
		let t = n?.[r];
		if (ne(t)) return t;
		r = e.variants?.find((e) => e.id === r)?.sourceVariantId;
	}
	return ne(n?.primary) ? n.primary : 1;
}
function w(e) {
	return e.closed ? C(e) : 1;
}
var re = Object.freeze([]);
function T(e) {
	let t = e.extensions?.["retki.circuitSections"], n = e.activeVariantId;
	for (let r = 0; n && r < 12; r++) {
		if (Array.isArray(t?.[n])) return t[n];
		n = e.variants?.find((e) => e.id === n)?.sourceVariantId;
	}
	return Array.isArray(t?.primary) ? t.primary : re;
}
function ie(e, t, n) {
	e.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...t.extensions?.["retki.circuitSections"] || {},
			[t.activeVariantId || "primary"]: n
		}
	});
}
var ae = /* @__PURE__ */ new WeakMap();
function E(e) {
	let t = T(e), n = w(e), r = ae.get(e.segments);
	if (r?.sections === t && r.laps === n) return r.plan;
	let i = t.map((t) => {
		let n = _(e, t.start), r = _(e, t.end);
		if (n === void 0 || r === void 0) throw Error(`Reselect or remove “${t.name || "Circuit"}”: its route points have changed.`);
		return {
			startOffset: n,
			endOffset: r,
			laps: t.laps
		};
	}), a = x(te(e), i, n);
	return ae.set(e.segments, {
		sections: t,
		laps: n,
		plan: a
	}), a;
}
function D(e) {
	return E(e), {
		laps: w(e),
		repeats: T(e).map((t) => ({
			startOffset: _(e, t.start),
			endOffset: _(e, t.end),
			laps: t.laps
		}))
	};
}
function O(e) {
	try {
		return e.segments.length && E(e), "";
	} catch (e) {
		return e.message;
	}
}
function oe(e) {
	let n = w(e);
	try {
		if (e.segments.length) {
			let t = E(e);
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
function se(e) {
	let t = "retki-circuit-labels", n, i = () => {
		if (!n || !e.getLayer("the-mapper-route")) return;
		let i = {
			type: "FeatureCollection",
			features: T(n).flatMap((e) => {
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
function k(e) {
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
function ce(e) {
	return e.length >= 2 && e.map(k).every((e) => Number.isFinite(e.elevation));
}
function A(e, t) {
	let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
	return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
var j = /* @__PURE__ */ new WeakMap();
function le(e, t) {
	let n = j.get(e);
	if (!n) {
		let t = e.map(k), r = [0];
		for (let e = 1; e < t.length; e++) r.push(r[e - 1] + A(t[e - 1], t[e]));
		n = {
			points: t,
			distances: r
		}, j.set(e, n);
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
var M = /* @__PURE__ */ new WeakMap();
function N(e) {
	if (M.has(e)) return M.get(e);
	let t = e.map(k);
	if (t.length < 2 || !t.every((e) => Number.isFinite(e.lng) && Number.isFinite(e.lat) && typeof e.elevation == "number" && Number.isFinite(e.elevation))) return null;
	let n = t, r = 0, i = 0, a = 0, o = n.map((e, t) => {
		if (t) {
			r += A(n[t - 1], e);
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
	return M.set(e, _), _;
}
//#endregion
//#region web/mapper/visuals/elevation-profile.ts
var ue = "http://www.w3.org/2000/svg", P = (e, t, n) => e.setAttribute(t, String(n)), de = /* @__PURE__ */ new WeakMap(), fe = 0, pe = /* @__PURE__ */ new WeakMap();
function me(e, t, n = !0, r = null, i = {}) {
	if (!e) return;
	de.get(e)?.();
	let a = n ? N(t) : null;
	if (!a) e.hidden = !0, e.replaceChildren();
	else return F(e, t, a, r, i);
}
function F(e, t, n, r, i) {
	let { samples: a, total: o } = n, s = pe.get(e), c = s?.points === t ? [...s.view] : [0, o], l = c[0], u = !1, d = !1, f = null, p = null, m = s?.points === t && !!s.grades, h = 0, g = 0, ee = 0, _ = 0, v = 0, y = 0, b = 0, te = 1, x = (e, t = {}) => {
		let n = document.createElementNS(ue, e);
		for (let [e, r] of Object.entries(t)) P(n, e, String(r));
		return n;
	}, S = x("svg", { "aria-hidden": "true" }), ne = `elevation-fill-${++fe}`, C = x("defs"), w = x("linearGradient", {
		id: ne,
		x1: 0,
		y1: 0,
		x2: 0,
		y2: 1
	});
	w.append(x("stop", {
		offset: "0%",
		"stop-color": "#40947c",
		"stop-opacity": .28
	}), x("stop", {
		offset: "100%",
		"stop-color": "#40947c",
		"stop-opacity": .025
	})), C.append(w);
	let re = x("g", { class: "elevation-profile__grid" }), T = x("path", {
		class: "elevation-profile__fill",
		fill: `url(#${ne})`
	}), ie = x("path", { class: "elevation-profile__line" }), ae = x("g", { class: "elevation-profile__grades" }), E = x("line", {
		class: "elevation-profile__cursor",
		visibility: "hidden"
	}), D = x("circle", {
		class: "elevation-profile__cursor-point",
		r: 4.5,
		visibility: "hidden"
	}), O = x("rect", {
		class: "elevation-profile__selection",
		visibility: "hidden",
		fill: "#0f766e",
		"fill-opacity": .15
	});
	S.append(C, re, T, O, ie, ae, E, D);
	let oe = document.createElement("div");
	oe.className = "elevation-profile__header";
	let se = document.createElement("span");
	se.className = "elevation-profile__title", se.textContent = i.circuitRepeats ? "Elevation · circuits shown once" : (i.laps ?? 1) > 1 ? `Elevation · one of ${i.laps} laps` : "Elevation";
	let k = document.createElement("div");
	k.className = "elevation-profile__actions";
	let ce = document.createElement("span");
	ce.className = "elevation-profile__totals";
	let A = (e, t, n, r) => {
		let i = document.createElement("button");
		i.type = "button", i.className = "elevation-profile__action", P(i, "aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
		let a = document.createElement("span");
		return a.textContent = t, i.append(a), i.addEventListener("click", r), k.append(i), i;
	}, j = A("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
		d = !d, P(j, "aria-pressed", String(d)), j.title = d ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", S.style.touchAction = d ? "none" : "pan-y", S.style.cursor = d ? "zoom-in" : "crosshair";
	});
	P(j, "aria-pressed", "false"), j.disabled = !!i.onSelectRange;
	let le = A("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => ge(0, o));
	if (le.hidden = c[0] === 0 && c[1] === o, i.onToggleSelection && P(A("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", i.onToggleSelection), "aria-pressed", String(!!i.onSelectRange)), i.onManageSections && P(A(i.sectionCount == null ? "Manage sections" : "Show sections", i.sectionCount == null ? "Sections" : `Sections ${i.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", i.onManageSections), "aria-pressed", String(!!i.sectionsOpen)), i.onToggleMapClimbs) {
		let e = A("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", i.onToggleMapClimbs);
		P(e, "aria-pressed", String(!!i.mapClimbsVisible)), e.disabled = n.climbs.length === 0, e.title = n.climbs.length ? i.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
	}
	if (i.onToggleClimbs && P(A("Inspect climbs", `Climbs ${n.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", i.onToggleClimbs), "aria-pressed", String(!!i.climbsOpen)), i.onToggleMapDescents) {
		let e = A("Show descents on map", "Map descents", "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleMapDescents);
		P(e, "aria-pressed", String(!!i.mapDescentsVisible)), e.disabled = n.descents.length === 0;
	}
	i.onToggleDescents && P(A("Inspect descents", `Descents ${n.descents.length}`, "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleDescents), "aria-pressed", String(!!i.descentsOpen));
	let M = document.createElement("div");
	M.className = "elevation-profile__grade-legend";
	let N = [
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
	for (let e of N) {
		let t = document.createElement("span"), n = document.createElement("i");
		n.style.backgroundColor = e.color, P(n, "aria-hidden", "true"), t.title = e.detail, P(t, "aria-label", e.detail), t.append(n, document.createTextNode(e.label)), M.append(t);
	}
	let me = A("Color elevation by slope", "Slope", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
		m = !m, pe.set(e, {
			points: t,
			view: c,
			grades: m
		}), he();
	});
	P(me, "aria-pressed", String(m)), me.disabled = o < 50, o < 50 && (me.title = "Grade coloring needs at least 50 metres of elevation data."), oe.append(se, k, ce);
	let F = document.createElement("span");
	F.className = "elevation-profile__detail", F.hidden = !0, e.replaceChildren(oe, M, S, F), P(e, "role", "region"), P(e, "aria-label", `Elevation profile over ${(o / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), P(e, "aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
	let I = (e) => ({
		x: 48 + (e.distance - c[0]) / (c[1] - c[0]) * (v - 48),
		y: y - (e.elevation - b) / (te - b) * (y - 8)
	});
	function L() {
		u = !1, P(E, "visibility", "hidden"), P(D, "visibility", "hidden"), F.hidden = !0, r?.(null);
	}
	function R(e, t = !0) {
		l = Math.max(c[0], Math.min(c[1], e)), u = !0;
		let i = n.at(l), a = I(i), o = n.gradeAt(l);
		P(E, "x1", a.x), P(E, "x2", a.x), P(D, "cx", a.x), P(D, "cy", a.y), P(E, "visibility", "visible"), P(D, "visibility", "visible");
		let s = o === null ? "" : Math.abs(o) < .05 ? " · Level" : ` · ~${Number(Math.abs(o).toFixed(1))}% ${o < 0 ? "downhill" : "uphill"}`;
		F.textContent = `${Number((i.distance / 1e3).toFixed(2))} km · ${Math.round(i.elevation)} m${s}`, F.hidden = !1;
		let d = F.offsetWidth / 2 + 8;
		F.style.left = `${ee + Math.max(d, Math.min(h - d, a.x))}px`;
		let f = _ + a.y - F.offsetHeight - 12;
		F.style.top = `${f >= _ - 2 ? f : _ + a.y + 12}px`, t && r?.({
			...i.point,
			elevation: i.elevation
		});
	}
	function z(e, t) {
		p = [e, t];
		let n = Math.max(c[0], Math.min(e, t) * o), r = Math.min(c[1], Math.max(e, t) * o);
		r <= n ? P(O, "visibility", "hidden") : (P(O, "x", I({
			distance: n,
			elevation: b
		}).x), P(O, "width", (r - n) / (c[1] - c[0]) * (v - 48)), P(O, "y", 8), P(O, "height", y - 8), P(O, "visibility", "visible"));
	}
	function he() {
		e.classList.toggle("is-grade", m), M.hidden = !m, P(me, "aria-pressed", String(m));
		let t = S.getBoundingClientRect();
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
		b = s - f * .08, te = d + f * .12;
		let ne = n.range(...c);
		ce.innerHTML = `<span title="${c[0] || c[1] < o ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(ne?.ascentM ?? 0)} m</span><span title="${c[0] || c[1] < o ? "Visible range descent" : "Total descent"}">↓ ${Math.round(ne?.descentM ?? 0)} m</span>`, P(S, "viewBox", `0 0 ${h} ${g}`), re.replaceChildren();
		for (let e = 0; e < 3; e++) {
			let t = s + (d - s) * e / 2, n = I({
				distance: c[0],
				elevation: t
			}).y;
			if (re.append(x("line", {
				x1: 48,
				x2: v,
				y1: n,
				y2: n
			})), e === 0 || d - s >= 4) {
				let e = x("text", {
					x: 39,
					y: n + 3,
					"text-anchor": "end"
				});
				e.textContent = `${Math.round(t)} m`, re.append(e);
			}
		}
		let C = h < 500 ? 2 : 5;
		for (let e = 0; e <= C; e++) {
			let t = x("text", {
				x: 48 + e / C * (v - 48),
				y: g - 4,
				"text-anchor": e === 0 ? "start" : e === C ? "end" : "middle"
			});
			t.textContent = `${Number(((c[0] + (c[1] - c[0]) * e / C) / 1e3).toFixed(2))} km`, re.append(t);
		}
		let w = i;
		if (i.length > h * 2) {
			let e = /* @__PURE__ */ new Map();
			i.forEach((t, n) => {
				let r = Math.floor(I(t).x), a = e.get(r);
				a ? (t.elevation < i[a[0]].elevation && (a[0] = n), t.elevation > i[a[1]].elevation && (a[1] = n)) : e.set(r, [n, n]);
			}), w = [.../* @__PURE__ */ new Set([
				0,
				...[...e.values()].flat(),
				i.length - 1
			])].sort((e, t) => e - t).map((e) => i[e]);
		}
		let D = w.map((e, t) => {
			let n = I(e);
			return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
		}).join(" ");
		if (ie.style.display = m ? "none" : "", T.style.display = m ? "none" : "", ae.replaceChildren(), m) {
			let e = N.map(() => []), t = N.map(() => []);
			for (let r = 1; r < w.length; r++) {
				let i = w[r - 1], a = w[r], o = Math.round((n.gradeAt((i.distance + a.distance) / 2) ?? 0) * 10) / 10, s = o < -3 ? 0 : o < 3 ? 1 : o < 6 ? 2 : 3, c = I(i), l = I(a);
				e[s].push(`M${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`), t[s].push(`M${c.x.toFixed(1)},${y} L${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)} L${l.x.toFixed(1)},${y} Z`);
			}
			t.forEach((e, t) => {
				e.length && ae.append(x("path", {
					d: e.join(" "),
					fill: N[t].color,
					"fill-opacity": .14
				}));
			}), e.forEach((e, t) => {
				e.length && ae.append(x("path", {
					d: e.join(" "),
					fill: "none",
					stroke: N[t].color,
					"stroke-width": 3,
					"stroke-linecap": "round",
					"vector-effect": "non-scaling-stroke"
				}));
			});
		}
		P(ie, "d", D), P(T, "d", `${D} L${v},${y} L48,${y} Z`), P(E, "y1", 8), P(E, "y2", y), u && R(l, !1), p && z(...p);
	}
	function ge(n, r) {
		let a = Math.max(0, Math.min(o, n)), s = Math.max(0, Math.min(o, r));
		s - a < Math.min(25, o) || (c = [a, s], pe.set(e, {
			points: t,
			view: c,
			grades: m
		}), d = !1, P(j, "aria-pressed", "false"), j.title = "Zoom profile", S.style.touchAction = i.onSelectRange ? "none" : "pan-y", S.style.cursor = "crosshair", le.hidden = a === 0 && s === o, L(), he());
	}
	let B = (e) => {
		let t = Math.max(0, Math.min(1, (e.clientX - S.getBoundingClientRect().left - 48) / (v - 48)));
		return (c[0] + t * (c[1] - c[0])) / o;
	}, _e = (e) => {
		R(B(e) * o), (i.onSelectRange || d) && e.button === 0 && (f = {
			start: B(e),
			x: e.clientX,
			id: e.pointerId,
			zoom: d
		}, S.setPointerCapture(e.pointerId));
	}, ve = (e) => {
		R(B(e) * o), f && z(f.start, B(e));
	}, ye = (e) => {
		if (!f) return;
		let { start: t, x: n, zoom: r } = f, a = B(e);
		f = null, S.hasPointerCapture(e.pointerId) && S.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(a - t) * o >= (r ? 25 : 1) ? r ? (p = null, P(O, "visibility", "hidden"), ge(Math.min(t, a) * o, Math.max(t, a) * o)) : i.onSelectRange?.(Math.min(t, a), Math.max(t, a)) : (p = null, P(O, "visibility", "hidden"));
	}, V = () => {
		f && S.hasPointerCapture(f.id) && S.releasePointerCapture(f.id), f = null, p = null, P(O, "visibility", "hidden"), L();
	}, be = () => R(l), xe = (t) => {
		if (t.target === e) {
			if (t.key === "Escape") V(), d = !1, P(j, "aria-pressed", "false"), S.style.touchAction = i.onSelectRange ? "none" : "pan-y", S.style.cursor = "crosshair";
			else if ([
				"ArrowLeft",
				"ArrowRight",
				"Home",
				"End"
			].includes(t.key)) t.preventDefault(), R(t.key === "Home" ? c[0] : t.key === "End" ? c[1] : l + (t.key === "ArrowRight" ? 1 : -1) * (c[1] - c[0]) / 100);
			else if ([
				"+",
				"=",
				"-"
			].includes(t.key)) {
				t.preventDefault();
				let e = Math.min(o, Math.max(25, (c[1] - c[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(o - e, l - e / 2));
				ge(n, n + e);
			}
		}
	};
	i.onSelectRange && (S.style.touchAction = "none", S.style.cursor = "crosshair"), S.addEventListener("pointermove", ve), S.addEventListener("pointerdown", _e), S.addEventListener("pointerup", ye), S.addEventListener("pointerleave", () => {
		f || L();
	}), S.addEventListener("pointercancel", V), e.addEventListener("focus", be), e.addEventListener("blur", L), e.addEventListener("keydown", xe), e.classList.toggle("is-grade", m), M.hidden = !m;
	let Se = new ResizeObserver(he);
	return Se.observe(S), he(), de.set(e, () => {
		V(), Se.disconnect(), e.removeEventListener("focus", be), e.removeEventListener("blur", L), e.removeEventListener("keydown", xe), de.delete(e);
	}), {
		clearSelection: () => {
			p = null, P(O, "visibility", "hidden");
		},
		destroy() {
			de.get(e)?.();
		},
		setSelection(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? z(e, t) : (p = null, P(O, "visibility", "hidden"));
		},
		zoomTo(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && ge(e * o, t * o);
		},
		getViewport() {
			return [c[0] / o, c[1] / o];
		},
		focusDistance(e) {
			return !Number.isFinite(e) || e < c[0] || e > c[1] ? (L(), !1) : (R(e), !0);
		},
		clearHover() {
			L();
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-contributions.ts
var I = class {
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
function L(e, t = 0, n = {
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
function R(e) {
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
function z(e) {
	return [e.longitude, e.latitude];
}
function he(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function ge(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && _e(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
			id: n,
			coordinates: e
		});
	}
	let n = R(t.map((e) => e.coordinates));
	return {
		type: "FeatureCollection",
		features: t.map(({ id: t, coordinates: r }, i) => ({
			type: "Feature",
			id: t,
			properties: {
				segmentId: t,
				routePart: i,
				progressStart: n[i].start,
				progressEnd: n[i].end,
				label: e.labels?.routeName === !0 && i === 0 ? B(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: r.map(z)
			}
		}))
	};
}
function B(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function _e(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function ve(e) {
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
				coordinates: t.coordinates.map(z)
			}
		}])
	};
}
function ye(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? V() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(z)
		}
	};
}
function V() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function be(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(z)
			}
		}))
	};
}
function xe(t, n) {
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
function Se(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = xe(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = Ce(c, r, e.style.color);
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
					coordinates: i.id === t && n ? n : z(a.get(i.id) ?? i.coordinate)
				}
			};
		}).filter((e) => !r.hideViaPoints || e.properties.kind !== "via")
	};
}
function Ce(e, t, n) {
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
function we(e, t, n, i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map()) {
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
					coordinates: e.id === t && n ? n : Oe(l)
				}
			}];
		})
	};
}
function Te(e, t, n) {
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
						coordinates: u || Oe(l)
					}
				}];
			});
		})
	};
}
function Ee(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = De(e, n);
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
					coordinates: r.map(Oe)
				}
			}];
		})
	};
}
function De(e, t) {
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
function Oe(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/layer-ids.ts
var H = "the-mapper-route-alternatives", ke = "the-mapper-route-alternatives-casing", Ae = "the-mapper-route-alternatives", je = "the-mapper-route-alternatives-labels", Me = "the-mapper-route-alternatives-hit-area", U = "the-mapper-route", Ne = "the-mapper-route-shadow", Pe = "the-mapper-route-casing", W = "the-mapper-route", G = "the-mapper-route-pattern", K = "the-mapper-route-arrows", Fe = "the-mapper-route-label", Ie = "the-mapper-route-overlays", Le = "the-mapper-route-overlays-dashed", Re = "the-mapper-route-overlays-dotted", ze = "the-mapper-direction-", Be = "the-mapper-pattern-", Ve = "the-mapper-route-drag", He = "the-mapper-route-drag", Ue = "the-mapper-route-hit-area", We = "the-mapper-route-hit-area", Ge = "the-mapper-sections", Ke = "the-mapper-section-casing", qe = "the-mapper-sections", Je = "the-mapper-section-patterns", Ye = "the-mapper-section-labels", Xe = "the-mapper-section-boundaries", Ze = "the-mapper-section-boundary-shadows", Qe = "the-mapper-section-boundaries", $e = "the-mapper-section-boundary-labels", q = "the-mapper-markers", et = "the-mapper-marker-shadows", tt = "the-mapper-markers", nt = "the-mapper-marker-assets", rt = "the-mapper-marker-overlap-assets", it = "the-mapper-marker-labels", at = "the-mapper-marker-text", ot = "the-mapper-marker-asset-", J = "the-mapper-waypoints", Y = "the-mapper-waypoint-hit-area", st = "the-mapper-waypoint-shadows", ct = "the-mapper-waypoints", lt = "the-mapper-waypoint-labels";
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/renderer-math.ts
function ut(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-images.ts
function dt() {
	return [
		mt("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		mt("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		mt("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function ft(e = 0) {
	return [
		{
			id: "dots",
			image: pt(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: _t(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: vt(16, e),
			pixelRatio: 2
		}
	];
}
function pt(e, t, n) {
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
function mt(e, t) {
	return {
		id: e,
		image: xt(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function ht(e) {
	return `${ze}${e}`;
}
function gt(e) {
	return `${Be}${e}`;
}
function _t(e, t, n) {
	return yt(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function vt(e, t) {
	return yt(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function yt(e, t) {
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
function bt(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function xt(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = St(r + .5, n + .5, e), a = Ct(r + .5, n + .5, e), o = bt(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function St(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Ct(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, ut({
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
function wt({ map: e, document: t, options: n, defaultTextFont: r, alternatives: i, routeData: a, waypoints: o, assetIds: s, markerKinds: c, getDocument: l, isDraggingWaypoint: u, renderAlternativeStyles: d, bindHoverEvents: f }) {
	e.addSource(H, {
		type: "geojson",
		data: ve(i)
	}), e.addLayer({
		id: ke,
		type: "line",
		source: H,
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
		id: Ae,
		type: "line",
		source: H,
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
		id: je,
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
			"text-size": 11,
			...X(n.textFont ?? r)
		},
		paint: {
			"text-color": "#334155",
			"text-halo-color": "rgba(255,255,255,0.92)",
			"text-halo-width": 3
		}
	}), e.addLayer({
		id: Me,
		type: "line",
		source: H,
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
	}), f && (e.on("mouseenter", Me, () => {
		e.getCanvas().style.cursor = "pointer";
	}), e.on("mouseleave", Me, () => {
		e.getCanvas().style.cursor = "";
	})), d(), e.addSource(U, {
		type: "geojson",
		data: a,
		lineMetrics: !0
	}), e.addLayer({
		id: Ne,
		type: "line",
		source: U,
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
		id: Pe,
		type: "line",
		source: U,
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
		id: W,
		type: "line",
		source: U,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		}
	});
	for (let t of ft()) {
		let n = gt(t.id);
		e.hasImage(n) || e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	for (let t of n.linePatterns ?? []) {
		let n = gt(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	e.addLayer({
		id: G,
		type: "line",
		source: U,
		layout: {
			"line-cap": "round",
			"line-join": "round",
			visibility: "none"
		},
		paint: {
			"line-pattern": gt("dots"),
			"line-width": 5
		}
	});
	for (let t of dt()) {
		let n = ht(t.id);
		e.hasImage(n) || e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	for (let t of n.directionIcons ?? []) {
		let n = ht(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	e.addLayer({
		id: Ie,
		type: "line",
		source: H,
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
		id: Le,
		type: "line",
		source: H,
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
		id: Re,
		type: "line",
		source: H,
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
		id: K,
		type: "symbol",
		source: U,
		layout: {
			"symbol-placement": "line",
			"symbol-spacing": 160,
			"icon-image": ht("chevron"),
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
		id: Fe,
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
			"text-size": 12,
			"text-offset": [0, -1.2],
			...X(n.textFont ?? r)
		},
		paint: {
			"text-color": "#0f172a",
			"text-halo-color": "rgba(255,255,255,0.96)",
			"text-halo-width": 2
		}
	}), e.addSource(Ve, {
		type: "geojson",
		data: V()
	}), e.addLayer({
		id: He,
		type: "line",
		source: Ve,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": "#f59e0b",
			"line-dasharray": [2, 2],
			"line-width": 4
		}
	}), e.addSource(Ue, {
		type: "geojson",
		data: be(t)
	}), e.addLayer({
		id: We,
		type: "line",
		source: Ue,
		paint: {
			"line-color": "#000000",
			"line-opacity": .01,
			"line-width": 20
		}
	}), e.addSource(Ge, {
		type: "geojson",
		data: Ee(t)
	}), e.addLayer({
		id: Ke,
		type: "line",
		source: Ge,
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
		id: qe,
		type: "line",
		source: Ge,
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
		id: Je,
		type: "line",
		source: Ge,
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
				Be,
				["get", "pattern"]
			]],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: Ye,
		type: "symbol",
		source: Ge,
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
			...X(n.textFont ?? r)
		},
		paint: {
			"text-color": "#111827",
			"text-halo-color": "#ffffff",
			"text-halo-width": 2
		}
	}), e.addSource(Xe, {
		type: "geojson",
		data: Te(t)
	}), e.addLayer({
		id: Ze,
		type: "circle",
		source: Xe,
		paint: Tt(10)
	}), e.addLayer({
		id: Qe,
		type: "circle",
		source: Xe,
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": 7,
			"circle-stroke-color": "#ffffff",
			"circle-stroke-width": 2
		}
	}), e.addLayer({
		id: $e,
		type: "symbol",
		source: Xe,
		layout: {
			"text-field": ["get", "label"],
			"text-size": 10,
			...X(n.textFont ?? r)
		},
		paint: { "text-color": "#ffffff" }
	}), e.addSource(q, {
		type: "geojson",
		data: we(t, void 0, void 0, s, c)
	}), e.addLayer({
		id: et,
		type: "circle",
		source: q,
		filter: ["!", ["has", "assetId"]],
		paint: Tt(12)
	}), e.addLayer({
		id: tt,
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
	}), e.addLayer({
		id: it,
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
			...X(n.textFont ?? r)
		},
		paint: {
			"text-color": "#ffffff",
			"text-opacity": ["get", "opacity"]
		}
	}), e.addLayer(Et(nt, !1)), e.addLayer(Et(rt, !0)), e.addLayer({
		id: at,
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
			...X(n.textFont ?? r)
		},
		paint: {
			"text-color": ["get", "labelColor"],
			"text-halo-color": ["get", "labelHaloColor"],
			"text-halo-width": ["get", "labelHaloWidth"]
		}
	}), f && (e.on("mouseenter", We, () => {
		e.getCanvas().style.cursor = l().geometryLocked ? "pointer" : "grab";
	}), e.on("mouseleave", We, () => {
		u() || (e.getCanvas().style.cursor = "");
	})), e.addSource(J, {
		type: "geojson",
		data: o
	}), e.addLayer({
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
	}), e.addLayer({
		id: st,
		type: "circle",
		source: J,
		filter: [
			"!=",
			["get", "kind"],
			"via"
		],
		paint: {
			...Tt(7),
			"circle-radius": [
				"+",
				["get", "radius"],
				2
			]
		}
	}), e.addLayer({
		id: ct,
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
			"circle-stroke-color": n.waypointStyle?.strokeColor ?? "#ffffff",
			"circle-stroke-width": 2.5
		}
	}), e.addLayer({
		id: lt,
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
			...X(n.textFont ?? r)
		},
		paint: { "text-color": ["get", "textColor"] }
	});
}
function Tt(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function Et(e, t) {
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
				ot,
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
function X(e) {
	return e ? { "text-font": [...e] } : {};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var Dt = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new Ot(e, t, this.runtime, this.options);
	}
}, Ot = class {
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
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? kt(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render()), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: z(r.center ?? {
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
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && Z(this.map, Ve).setData(V())), this.document = this.options.decorativePatterns === !1 ? kt(e) : e, this.render();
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
			Z(this.map, H).setData(ve(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(ct, "visibility", t), this.map.setLayoutProperty(Y, "visibility", t), this.map.setLayoutProperty(st, "visibility", t), this.map.setLayoutProperty(lt, "visibility", t);
	}
	fitToRoute() {
		let e = he(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(z(t));
		for (let t of e.slice(1)) n.extend(z(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: z(e),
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
		this.routeData = ge(this.document), wt({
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
			let i = this.map.project(z(this.waypointDragCoordinate));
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
			}, Z(this.map, J).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = () => {
			let e = this.draggedWaypointId, t = this.waypointDragCoordinate, n = this.waypointDragStart;
			e && t && n && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, Z(this.map, J).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
				type: "waypoint.move",
				waypointId: e,
				coordinate: t
			}) : this.queuePrimaryClick(() => this.emit({
				type: "target.activate",
				target: {
					kind: "waypoint",
					waypointId: e
				},
				coordinate: t,
				screenPoint: {
					x: n.x,
					y: n.y
				},
				trigger: "primary"
			})));
		};
		this.map.on("mousedown", Y, e), this.map.on("touchstart", Y, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), Z(this.map, J).setData(this.waypointData());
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
			tt,
			nt,
			rt,
			Qe
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			tt,
			nt,
			rt
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", Qe, (e) => {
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
			t.kind === "marker" ? Z(this.map, q).setData(we(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : Z(this.map, Xe).setData(Te(this.document, t, n));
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
			}, n && Z(this.map, Ve).setData(ye(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", Z(this.map, Ve).setData(V()), this.suppressClickUntil = Date.now() + 500;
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
		return Se(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? xe(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, Y), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, "the-mapper-marker-overlap-assets") ?? this.featureAt(e, "the-mapper-marker-assets") ?? this.featureAt(e, "the-mapper-markers"), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, Qe)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, qe), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Me), u = l?.properties?.alternativeId ?? l?.id;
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
			tt,
			nt,
			rt,
			Qe
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = ut(e, this.map.project(z(i)), this.map.project(z(a)));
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
				imageId: (e, t) => `${t === "direction" ? ze : t === "pattern" ? Be : ot}${e}`,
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
			ot,
			ze,
			Be
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			ot,
			ze,
			Be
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
			let t = R(e.map((e) => this.alternatives[e].geometry.coordinates));
			e.forEach((e, n) => {
				this.alternativeGradientRanges[e] = t[n];
			});
		}
		this.alternatives.forEach((t, n) => {
			let r = t.style;
			if (!r || !r.pattern?.id && !r.dash && (r.gradient?.length ?? 0) < 2) return;
			let i = `${H}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				lineMetrics: !0,
				data: ve([t])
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
				}, je), e.push(n), !r.pattern?.id && (r.gradient?.length ?? 0) < 2) {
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
					}, je), e.push(n);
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
						"line-gradient": L(r, 0, this.alternativeGradientRanges[n]),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, je), e.push(o);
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
						"line-pattern": gt(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, je), e.push(n);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			this.alternatives.forEach(({ style: e }, n) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let r = `${H}-style-${n}-gradient`;
				if (!this.map.getLayer(r)) return;
				let i = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), a = 1 - (t - this.alternativeAnimationStartedAt) / i % 1;
				this.map.setPaintProperty(r, "line-gradient", L(e, a, this.alternativeGradientRanges[n]));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		let e = this.renderedDocument, t = !e || e.segments !== this.document.segments;
		(t || e?.labels?.routeName !== this.document.labels?.routeName || B(e) !== B(this.document)) && Z(this.map, U).setData(this.routeData = ge(this.document)), t && Z(this.map, Ue).setData(be(this.document)), Z(this.map, Ge).setData(Ee(this.document)), this.renderSectionAnimation(), Z(this.map, Xe).setData(Te(this.document)), Z(this.map, q).setData(we(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!e || e.waypoints !== this.document.waypoints || t) && Z(this.map, J).setData(this.waypointData()), this.renderedDocument = this.document, this.renderGradient(), this.map.setPaintProperty(W, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(G, "line-opacity", this.document.style.opacity ?? 1);
		let n = this.document.style.width ?? 5, r = this.document.style.dash, i = n + (this.options.routeAppearance?.casingWidth ?? 4), a = n + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(Pe, "line-dasharray", r?.map((e) => e * n / i) ?? [1, 0]), this.map.setPaintProperty(Ne, "line-dasharray", r?.map((e) => e * n / a) ?? [1, 0]), this.map.setPaintProperty(G, "line-dasharray", r ? [...r] : [1, 0]);
		let o = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(Pe, "line-opacity", o * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(Ne, "line-opacity", o * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(W, "line-width", n), this.map.setPaintProperty(G, "line-width", n), this.map.setPaintProperty(Pe, "line-width", n + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(Ne, "line-width", n + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(W, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let s = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(G, "visibility", s ? "visible" : "none"), s) {
			let e = gt(s);
			this.map.hasImage(e) && this.map.setPaintProperty(G, "line-pattern", e);
		}
		let c = this.document.style.direction;
		this.map.setLayoutProperty(K, "visibility", c?.enabled === !1 ? "none" : "visible");
		let l = ht(c?.icon ?? "chevron");
		this.map.setLayoutProperty(K, "icon-image", this.map.hasImage(l) ? l : ht("chevron")), this.map.setPaintProperty(K, "icon-color", c?.color ?? "#ffffff"), this.map.setPaintProperty(K, "icon-halo-color", c?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(K, "icon-halo-width", c?.haloWidth ?? 0), this.map.setPaintProperty(K, "icon-opacity", c?.opacity ?? 1), this.map.setLayoutProperty(K, "icon-size", c?.size ?? .95), this.map.setLayoutProperty(K, "symbol-spacing", c?.spacing ?? 160);
	}
	syncGradientParts() {
		let e = (this.document.style.gradient?.length ?? 0) >= 2;
		if (this.gradientPartsSegments === this.document.segments && this.gradientPartsEnabled === e) return;
		for (let { id: e } of this.gradientParts) this.map.getLayer(e) && this.map.removeLayer(e);
		this.gradientParts = [], this.gradientPartsSegments = this.document.segments, this.gradientPartsEnabled = e;
		let t = this.routeData?.features ?? [];
		e && t.length > 1 && t.forEach((e, t) => {
			let n = `${W}-gradient-part-${t}`, r = {
				start: e.properties.progressStart,
				end: e.properties.progressEnd
			};
			this.map.addLayer({
				id: n,
				type: "line",
				source: U,
				filter: [
					"==",
					["get", "routePart"],
					t
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: { "line-gradient": L(this.document.style, 0, r) }
			}, G), this.gradientParts.push({
				id: n,
				range: r
			});
		}), this.map.setLayoutProperty(W, "visibility", this.gradientParts.length ? "none" : "visible");
	}
	paintGradient(e = 0) {
		if (this.gradientParts.length) for (let { id: t, range: n } of this.gradientParts) this.map.setPaintProperty(t, "line-gradient", L(this.document.style, e, n));
		else this.map.setPaintProperty(W, "line-gradient", L(this.document.style, e));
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
		this.map.setPaintProperty(qe, "line-opacity", [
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
		]), this.map.setPaintProperty(qe, "line-width", [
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
		for (let n of ft(e)) {
			if (t.has(n.id)) continue;
			let e = gt(n.id);
			this.map.hasImage(e) && this.map.updateImage(e, n.image);
		}
	}
	emit(e) {
		for (let t of this.listeners) t(e);
	}
};
function Z(e, t) {
	let n = e.getSource(t);
	if (!n) throw Error(`MapLibre source ${t} was not found.`);
	return n;
}
function kt(e) {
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
//#endregion
//#region web/mapper/upstream/packages/mapbox/src/mapbox-renderer.ts
var At = {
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
}, jt = class extends Dt {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: At.standard,
			createMap: (t) => new u({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new p(),
			createBounds: (e) => new m(e, e)
		}, t);
	}
}, Mt = {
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
function Nt(e) {
	return [
		"paved",
		"rough",
		"paved_smooth",
		"paved_rough"
	].includes(e) ? Mt.paved : [
		"gravel",
		"compacted",
		"dirt",
		"unpaved"
	].includes(e) ? Mt.unpaved : Mt.unknown;
}
function Pt(e, t, n = {}) {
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
	for (let [t, n] of Object.entries(e.totals || {})) Number.isFinite(n) && n > 0 && (i[Nt(t).key] += n);
	for (let [n, r] of Object.entries(Mt)) {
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
var Ft = /* @__PURE__ */ new WeakMap();
function It(e) {
	let t = Ft.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return Ft.set(e.segments, a), a;
}
function Lt(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === It(e) ? n.report : void 0;
}
function Rt(e, t) {
	if (!Array.isArray(t?.segments) || !t.segments.length || !Number.isFinite(t.totalMeters) || !(t.totalMeters > 0) || !(o(e) > 0)) return;
	let n = [];
	for (let e of t.segments) {
		let t = Nt(e.kind).key, r = n.at(-1);
		r?.kind === t ? r.lengthMeters += e.lengthMeters : n.push({
			kind: t,
			lengthMeters: e.lengthMeters
		});
	}
	let r = 0;
	return n.flatMap((n, i) => {
		let a = v(e, Math.min(1, r / t.totalMeters));
		r += n.lengthMeters;
		let o = v(e, Math.min(1, r / t.totalMeters));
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
function zt(e) {
	let t = Lt(e);
	return t && Kt(t), Rt(e, t);
}
var Q = /* @__PURE__ */ new Map(), Bt = /* @__PURE__ */ new Set(), Vt = /* @__PURE__ */ new WeakMap(), Ht = 0, Ut = /* @__PURE__ */ new Set([
	"paved",
	"rough",
	"gravel",
	"compacted",
	"dirt",
	"unpaved",
	"unknown"
]);
function Wt(e) {
	return `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)}`;
}
function Gt(e) {
	return Array.isArray(e) && e.length === 2 && Number.isFinite(e[0]) && Number.isFinite(e[1]) && Math.abs(e[0]) <= 180 && Math.abs(e[1]) <= 90;
}
function Kt(e) {
	if (e?.provider !== "brouter-osm" || !Array.isArray(e.segments) || e.segments.length > 1e3 || !Number.isFinite(Date.parse(e.checkedAt))) return;
	let t = 0;
	for (let n of e.segments) if (!Ut.has(n?.kind) || !Array.isArray(n.geometry) || n.geometry.length < 2 || (t += n.geometry.length, t > 12e3 || !n.geometry.every(Gt))) return;
	let n = `${e.geometryHash}:${e.checkedAt}`;
	if (!Bt.has(n)) {
		Bt.add(n), Bt.size > 64 && Bt.delete(Bt.values().next().value);
		for (let t of e.segments) for (let n = 1; n < t.geometry.length; n++) {
			let r = t.geometry[n - 1], i = t.geometry[n], a = Wt({
				longitude: r[0],
				latitude: r[1]
			}), o = Wt({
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
		Ht++;
	}
}
function qt(t) {
	let n = t.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t));
	if (n.length < 2 || !Q.size) return;
	let r = [], i = {}, a = 0, o = 0, s = !0, c = (/* @__PURE__ */ new Date()).toISOString();
	for (let t = 1; t < n.length; t++) {
		let l = n[t - 1], u = n[t], d = e(l, u);
		if (d <= 0) continue;
		let f = Q.get(`${Wt(l)}:${Wt(u)}`), p = f && Date.parse(f.checkedAt) > Date.now() - 864e5, m = p ? f.kind : "unknown";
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
function Jt(e) {
	let t = Lt(e);
	t && Kt(t);
	let n = Vt.get(e.segments);
	if (n?.revision === Ht) return n.value;
	let r = qt(e);
	return Vt.set(e.segments, {
		revision: Ht,
		value: r
	}), r;
}
function Yt(e) {
	let t = Jt(e);
	return t && Rt(e, t.report);
}
async function Xt(e, t) {
	let n = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t)).map((e) => `${Wt(e)};`).join(""), r = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n));
	return {
		...t,
		geometryHash: Array.from(new Uint8Array(r), (e) => e.toString(16).padStart(2, "0")).join("")
	};
}
function Zt(e) {
	return e.data?.unpaved === !0 || Nt(String(e.value)).key === "unpaved";
}
function Qt(e) {
	return Nt(e).label;
}
//#endregion
//#region web/mapper/visuals/terrain-sampling.ts
async function $t(e, t, n = {}) {
	let r = t.map(k);
	if (r.length < 2 || r.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
	if (ce(t)) return {
		points: r,
		elevationGain: en(r)
	};
	let i = n.signal, a = Math.max(1, Math.ceil((r.length - 1) / 511)), o = [];
	for (let e = 0; e < r.length; e += a) o.push(e);
	o.at(-1) !== r.length - 1 && o.push(r.length - 1);
	let s = [0];
	for (let e = 1; e < r.length; e++) s.push(s[e - 1] + A(r[e - 1], r[e]));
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
					elevationGain: en(e)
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
function en(e) {
	let t = 0, n = e[0]?.elevation || 0;
	for (let r = 1; r < e.length; r++) {
		let i = e[r].elevation - n;
		i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
	}
	return Math.round(t);
}
//#endregion
//#region web/mapper/route-document.ts
var tn = () => crypto.randomUUID(), nn = (e) => g(e.lng ?? e[0], e.lat ?? e[1]), rn = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function an(e) {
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
function on(t, n) {
	let r = {
		...h({
			id: n,
			name: t.Name || "Untitled route"
		}),
		style: an(t.Annotations)
	}, a = (t.Geometry || []).map((e) => ({
		coordinate: nn(e),
		elevation: e.elevation ?? e[2]
	}));
	if (a.length < 2) return r;
	let s = t.Waypoints || [];
	if (s.length < 2) {
		let e = Math.max(1, Math.ceil(a.length / 49));
		s = a.filter((t, n) => n % e === 0 || n === a.length - 1).map((e) => rn(e.coordinate));
	}
	let c = nn(s[0]), l = nn(s.at(-1)), u = s.length > 2 && e(c, l) < 1;
	r.closed = u || t.Annotations?.laps > 1 && e(a[0].coordinate, a.at(-1).coordinate) <= 20, u && (s = s.slice(0, -1)), r.waypoints = s.map((e) => ({
		id: tn(),
		coordinate: nn(e)
	}));
	let d = 0;
	r.segments = [];
	for (let t = 1; t < (r.closed ? r.waypoints.length + 1 : r.waypoints.length); t++) {
		let n = a.length - 1;
		if (t < (r.closed ? r.waypoints.length : r.waypoints.length - 1)) {
			let i = Infinity;
			for (let o = d; o < a.length; o++) {
				let s = e(a[o].coordinate, r.waypoints[t].coordinate);
				s < i && (i = s, n = o);
			}
		}
		let o = a.slice(d, n + 1);
		o.length < 2 && o.push(o[0] || a[d]);
		let s = {
			type: "LineString",
			coordinates: o.map((e) => e.coordinate)
		};
		r.segments.push({
			id: tn(),
			startWaypointId: r.waypoints[t - 1].id,
			endWaypointId: r.waypoints[t % r.waypoints.length].id,
			geometry: s,
			distanceMeters: i(s),
			source: { providerId: "saved" },
			...o.every((e) => Number.isFinite(e.elevation)) ? { elevations: o.map((e) => e.elevation) } : {}
		}), d = n;
	}
	let f = t.Annotations || {}, p = o(r);
	return r.annotationTypes = (f.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (f.sections || []).flatMap((e) => {
		let t = v(r, e.startM / p), n = v(r, e.endM / p);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (f.markers || []).flatMap((e) => {
		let t = v(r, e.distanceM / p);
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
	}), f.surface && (r.extensions = { "retki.surfaces": { primary: {
		geometry: It(r),
		report: f.surface
	} } }), f.laps > 1 && (r.extensions = {
		...r.extensions,
		"retki.circuit": { primary: f.laps }
	}), f.circuits?.length && (r.extensions = {
		...r.extensions,
		"retki.circuitSections": { primary: f.circuits.flatMap((e) => {
			let t = v(r, e.startOffset), n = v(r, e.endOffset);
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
function sn(e, t = e?.ID || "new") {
	if (e?.Variants?.mapperDocument) return e.Variants.version === 2 ? un(e.Variants.mapperDocument) : {
		...e.Variants.mapperDocument,
		name: e.Name || e.Variants.mapperDocument.name
	};
	let n = t, r = on(e || {}, n);
	if (e?.Variants?.version === 1 && e.Variants.variants?.length) {
		let t = e.Variants.variants;
		r.variants = t.map((e) => {
			let t = on({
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
				color: t.style.color,
				style: t.style,
				path: {
					closed: t.closed,
					geometryLocked: t.geometryLocked,
					waypoints: t.waypoints,
					segments: t.segments,
					sections: t.sections,
					markers: t.markers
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
function cn(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => rn(n, e.elevations?.[r + +!!t])));
}
function ln(e) {
	return !e.variants?.length || !e.variantNetwork ? e : {
		...e,
		waypoints: [],
		segments: [],
		sections: [],
		markers: []
	};
}
function un(e) {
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
			color: t.style?.color ?? t.color ?? e.style.color ?? "#285b4d",
			gradientAnimation: e.style.gradientAnimation
		}
	};
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function dn(e, t, n) {
	let r = await $t(e, cn(t), { signal: n });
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
function fn(e, t, n) {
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
		let g = h.offset + le(h.points, {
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
function pn(e, t, n) {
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
function mn(e, t, n) {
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
				let i = pn(e, n.startM, n.endM), a = e.at((n.startM + n.endM) / 2).point, o = {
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
function hn(e) {
	return e.replace(/^(?:[A-Z]\s*·\s*)+/, "").trim() || "Route option";
}
function gn(e, t) {
	let n = hn(e).slice(0, 85), r = `${n} copy`, i = 2;
	for (; t.some((e) => hn(e.name) === r);) r = `${n} copy ${i++}`;
	return r;
}
//#endregion
//#region web/mapper/surface-overlays.ts
function _n(e, t) {
	return t.filter(Zt).flatMap((t) => {
		let n = vn(e, t), r = xn(String(t.value));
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
function vn(e, t) {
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
function yn(e) {
	return [...new Set(e.filter(Zt).map(({ value: e }) => Nt(String(e)).key))].map((e) => {
		let t = xn(e);
		return {
			id: `surface:${e}`,
			label: Nt(e).label,
			color: t.color,
			decoration: t.decoration
		};
	});
}
function bn(e) {
	let t = e.filter(Zt).length;
	return t === 0 ? e.some((e) => e.value === "unknown") ? "Surfaces checked · some coverage unknown" : "Surfaces checked · no mapped unpaved spans" : `Surfaces checked · ${t} unpaved ${t === 1 ? "span" : "spans"}`;
}
function xn(e) {
	return {
		color: Nt(e).color,
		decorationColor: "#451a03",
		decoration: "dotted"
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var Sn = class {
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
function Cn(e) {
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
function wn(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n >= 0 ? hn(t[n].name || e.name) : e.name;
}
function Tn(e) {
	let t = e.style.gradient;
	return !t || t.length < 2 ? e.style.color ?? "#2563eb" : `linear-gradient(90deg, ${t.map(({ offset: e, color: t }) => `${t} ${Math.round(e * 100)}%`).join(", ")})`;
}
var En = new Sn([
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
function Dn(e) {
	return new jt({
		decorativePatterns: !1,
		style: At.outdoors,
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
export { d as $, Pt as A, E as B, Kt as C, zt as D, Jt as E, se as F, x as G, T as H, S as I, _ as J, te as K, w as L, I as M, me as N, Qt as O, N as P, m as Q, O as R, Zt as S, Yt as T, oe as U, D as V, ie as W, g as X, v as Y, h as Z, cn as _, Tn as a, It as b, bn as c, mn as d, f as et, pn as f, sn as g, ln as h, wn as i, At as j, Lt as k, gn as l, dn as m, En as n, c as nt, yn as o, fn as p, ee as q, Cn as r, _n as s, Dn as t, l as tt, hn as u, on as v, Rt as w, Xt as x, rn as y, C as z };

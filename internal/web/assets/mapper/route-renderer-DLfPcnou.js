import { a as e, c as t, i as n, n as r, o as i, r as a, s as o, u as s } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/route-cursor.ts
var c = [
	{
		id: "dot",
		label: "Dot"
	},
	{
		id: "cyclist",
		label: "Cyclist"
	},
	{
		id: "duck",
		label: "Duck"
	},
	{
		id: "snail",
		label: "Snail"
	}
], l = "retki.route-cursor", u = "retki:route-cursor", d, f = (e) => c.find((t) => t.id === e)?.id ?? "dot";
function p() {
	if (d) return d;
	try {
		d = f(localStorage.getItem(l));
	} catch {
		d = "dot";
	}
	return d;
}
function m(e) {
	d = f(e);
	try {
		localStorage.setItem(l, d);
	} catch {}
	window.dispatchEvent(new Event(u));
}
function h(e) {
	let t = (t) => {
		(t.key === l || t.key === null) && (d = f(t.newValue), e());
	};
	return window.addEventListener(u, e), window.addEventListener("storage", t), () => {
		window.removeEventListener(u, e), window.removeEventListener("storage", t);
	};
}
function g(e, t) {
	if (e === "dot") return "<span class=\"route-cursor-dot\"></span>";
	if (e === "duck" || e === "snail") return `<img src="/assets/route-cursors/${e}${t ? "-walk.gif" : ".png"}" alt="" draggable="false"/>`;
	let n = (e) => t ? `<animateTransform attributeName="transform" type="rotate" from="0 ${e} 56" to="360 ${e} 56" dur="1s" repeatCount="indefinite"/>` : "", r = (e) => t ? `<animate attributeName="d" values="${e}" dur=".65s" repeatCount="indefinite"/>` : "";
	return `<svg viewBox="0 0 96 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <ellipse cx="50" cy="72" rx="32" ry="2" fill="#182a3225"/>
 <g stroke="#233740" stroke-width="3"><circle cx="25" cy="56" r="14" fill="#ffffffc9"/><circle cx="75" cy="56" r="14" fill="#ffffffc9"/></g>
 <g stroke="#79909a" stroke-width="1.2"><g><path d="M25 42v28M11 56h28M15 46l20 20M15 66l20-20"/>${n(25)}</g><g><path d="M75 42v28M61 56h28M65 46l20 20M65 66l20-20"/>${n(75)}</g></g>
 <path d="M25 56 38 34 45 56H25m20 0 19-22H38m26 0 11 22M62 29l4 9m-33-5h11m18-4h11q6 0 3 6" stroke="#1e6169" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="45" cy="53" r="4" fill="#233740"/>
 <path d="M47 28 35 38 39 53" stroke="#b97856" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${r("M47 28 35 38 39 53;M47 28 49 37 45 47;M47 28 55 42 51 53;M47 28 41 43 45 59;M47 28 35 38 39 53")}</path>
 <path d="M47 28 55 42 51 53" stroke="#e3ac85" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${r("M47 28 55 42 51 53;M47 28 41 43 45 59;M47 28 35 38 39 53;M47 28 49 37 45 47;M47 28 55 42 51 53")}</path>
 <path d="m43 24 8-6q6-3 11 3l-7 9-10 1Z" fill="#ffd43b" stroke="#26363c" stroke-width="1.5"/>
 <path d="m43 27 7 3-3 6-8-4Z" fill="#26363c"/>
 <path d="m59 23 5 11 10-1" stroke="#e3ac85" stroke-width="4" stroke-linecap="round"/>
 <path d="m60 20 3-3" stroke="#e3ac85" stroke-width="5"/>
 <circle cx="66" cy="13" r="6" fill="#e3ac85"/>
 <path d="M59 12q0-10 10-7l5 6-10 1Z" fill="white" stroke="#26363c" stroke-width="1.5"/>
 <path d="m63 7 2 3m3-3 2 3M68 14h5" stroke="#26363c" stroke-width="1.5" stroke-linecap="round"/>
 </svg>`;
}
function _(e, t) {
	let n = document.createElement("span");
	n.setAttribute("aria-hidden", "true");
	let r = window.matchMedia("(prefers-reduced-motion: reduce)"), i, a = !1, o, s = !1, c = () => {
		let e = p();
		n.className = `route-profile-marker route-cursor${e === "dot" ? "" : " route-cursor--character"}`, n.innerHTML = e === "dot" ? "" : `<span class="route-cursor__character">${g(e, !r.matches)}</span>`;
	};
	c();
	let l = h(c);
	return r.addEventListener("change", c), {
		show(r) {
			if (!s) {
				if (!r) i?.remove(), a = !1, o = void 0;
				else {
					if (o) {
						let t = e.project([r.lng, r.lat]).x - e.project([o.lng, o.lat]).x;
						Math.abs(t) > 2 && n.style.setProperty("--cursor-facing", t < 0 ? "-1" : "1");
					}
					o = r, i ??= t(n), i.setLngLat([r.lng, r.lat]), a ||= (i.addTo(e), !0);
				}
			}
		},
		destroy() {
			s = !0, i?.remove(), l(), r.removeEventListener("change", c);
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function v({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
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
function y(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function b(t, n) {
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
function x(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = C(n), a = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (a !== -1 && r !== 0) return (C(n.slice(0, a)) + (n[a] ?? 0) * ee(t.offset)) / r;
}
function S(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = C(n);
	if (r === 0) return;
	let a = r * ee(t), o = 0;
	for (let [t, r] of e.segments.entries()) {
		let i = n[t] ?? 0;
		if (o + i >= a || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: i === 0 ? 0 : (a - o) / i
		};
		o += i;
	}
}
function ee(e) {
	return Math.max(0, Math.min(1, e));
}
function C(e) {
	return e.reduce((e, t) => e + t, 0);
}
function w(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
		coordinate: n,
		...e.elevations?.length === e.geometry.coordinates.length ? { elevation: e.elevations[r + +!!t] } : {}
	})));
}
function T(t, n = [], r = 1) {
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
		if (e(c(n).point.coordinate, c(r).point.coordinate) > 20) throw Error("This selection doesn’t form a loop. Choose where the loop starts and finishes on the map, or draw its return leg first.");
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
var te = 2e5, ne = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 50;
function re(e, t = e.activeVariantId) {
	let n = e.extensions?.["retki.circuit"], r = t;
	for (let t = 0; r && t < 12; t++) {
		let t = n?.[r];
		if (ne(t)) return t;
		r = e.variants?.find((e) => e.id === r)?.sourceVariantId;
	}
	return ne(n?.primary) ? n.primary : 1;
}
function E(e) {
	return e.closed ? re(e) : 1;
}
var ie = Object.freeze([]);
function D(e) {
	let t = e.extensions?.["retki.circuitSections"], n = e.activeVariantId;
	for (let r = 0; n && r < 12; r++) {
		if (Array.isArray(t?.[n])) return t[n];
		n = e.variants?.find((e) => e.id === n)?.sourceVariantId;
	}
	return Array.isArray(t?.primary) ? t.primary : ie;
}
function ae(e, t, n) {
	e.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...t.extensions?.["retki.circuitSections"] || {},
			[t.activeVariantId || "primary"]: n
		}
	});
}
var O = /* @__PURE__ */ new WeakMap();
function k(e) {
	let t = D(e), n = E(e), r = O.get(e.segments);
	if (r?.sections === t && r.laps === n) return r.plan;
	let i = t.map((t) => {
		let n = x(e, t.start), r = x(e, t.end);
		if (n === void 0 || r === void 0) throw Error(`Reselect or remove “${t.name || "Circuit"}”: its route points have changed.`);
		return {
			startOffset: n,
			endOffset: r,
			laps: t.laps
		};
	}), a = T(w(e), i, n);
	return O.set(e.segments, {
		sections: t,
		laps: n,
		plan: a
	}), a;
}
function A(e) {
	return k(e), {
		laps: E(e),
		repeats: D(e).map((t) => ({
			startOffset: x(e, t.start),
			endOffset: x(e, t.end),
			laps: t.laps
		}))
	};
}
function j(e) {
	try {
		return e.segments.length && k(e), "";
	} catch (e) {
		return e.message;
	}
}
function oe(e) {
	let n = E(e);
	try {
		if (e.segments.length) {
			let t = k(e);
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
//#region web/mapper/circuit-visuals.ts
var se = /* @__PURE__ */ new WeakMap();
function ce(e) {
	let t = se.get(e);
	if (t) return t;
	let r = o(e), a = E(e), s = D(e), c = s.length ? s.flatMap((t) => {
		let n = x(e, t.start), r = x(e, t.end);
		return n !== void 0 && r !== void 0 ? [{
			...t,
			startOffset: n,
			endOffset: r
		}] : [];
	}) : a > 1 ? [{
		id: "whole-route",
		name: e.name || "Circuit",
		laps: a,
		startOffset: 0,
		endOffset: 1
	}] : [], l = [];
	for (let t of c) {
		if (r <= 0 || t.endOffset <= t.startOffset) continue;
		let a = t.startOffset * r, o = t.endOffset * r, s = [], c = 0;
		for (let t of e.segments) {
			let e = i(t.geometry), r = c + e;
			if (e > 0 && r > a && c < o) {
				let r = n(t.geometry, Math.max(0, (a - c) / e), Math.min(1, (o - c) / e));
				for (let e of r.coordinates) s.push([e.longitude, e.latitude]);
			}
			c = r;
		}
		s.length < 2 || l.push({
			...t,
			distanceMeters: o - a,
			color: e.style.color || "#285b4d",
			coordinates: s
		});
	}
	return se.set(e, l), l;
}
function M(e) {
	return `${Number((e / 1e3).toFixed(1))} km`;
}
var { Map: N, Marker: le, Popup: ue, NavigationControl: de, LngLatBounds: P } = await new Promise((e, t) => {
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
//#region web/mapper/range-highlight.ts
function F(e, t, n) {
	if (t.length < 2) return;
	let r = new P();
	for (let e of t) r.extend(e);
	e.stop(), e.fitBounds(r, {
		maxZoom: 15,
		retainPadding: !1,
		...n
	});
}
function fe(e, t) {
	let n, r = () => {
		if (!n || !e.getLayer("the-mapper-route")) return;
		let r = {
			type: "FeatureCollection",
			features: [{
				type: "Feature",
				properties: {},
				geometry: {
					type: "LineString",
					coordinates: n.coordinates
				}
			}]
		}, i = e.getSource(t);
		i ? i.setData(r) : (e.addSource(t, {
			type: "geojson",
			data: r
		}), e.addLayer({
			id: t,
			type: "line",
			source: t,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": n.color,
				"line-width": 14,
				"line-opacity": .45
			}
		})), e.setPaintProperty(t, "line-color", n.color);
	}, i = () => {
		n = void 0, e.getLayer(t) && e.removeLayer(t), e.getSource(t) && e.removeSource(t);
	}, a = () => {
		n && !e.getSource(t) && r();
	};
	return e.on("style.load", a), e.on("styledata", a), {
		show(t, i, a) {
			t.length < 2 || (n = {
				coordinates: t,
				color: i
			}, r(), a && F(e, t, a));
		},
		clear: i,
		destroy() {
			e.off("style.load", a), e.off("styledata", a), i();
		}
	};
}
//#endregion
//#region web/mapper/panel-drag.ts
var pe = () => window.matchMedia("(max-width:760px), (max-height:500px) and (pointer:coarse)").matches;
function I(e, t, n) {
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
//#endregion
//#region web/mapper/map-circuits.ts
function L(e, t) {
	let n = "retki-circuits", r = n + "-band", i = n + "-gate", a, o = [], s = [], c = () => {
		if (!a || !e.getLayer("the-mapper-route")) return;
		let t = {
			type: "FeatureCollection",
			features: o.flatMap((e) => [{
				type: "Feature",
				properties: { color: e.color },
				geometry: {
					type: "LineString",
					coordinates: e.coordinates
				}
			}, {
				type: "Feature",
				properties: { color: e.color },
				geometry: {
					type: "Point",
					coordinates: e.coordinates[0]
				}
			}])
		}, s = e.getSource(n);
		s ? s.setData(t) : e.addSource(n, {
			type: "geojson",
			data: t
		}), e.getLayer(r) ? e.setPaintProperty(r, "line-width", (a.style.width || 6) + 14) : e.addLayer({
			id: r,
			type: "line",
			source: n,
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
				"line-color": ["get", "color"],
				"line-width": (a.style.width || 6) + 14,
				"line-opacity": .2
			}
		}, e.getLayer("the-mapper-route-casing") ? "the-mapper-route-casing" : "the-mapper-route"), e.getLayer(i) || e.addLayer({
			id: i,
			type: "circle",
			source: n,
			filter: [
				"==",
				["geometry-type"],
				"Point"
			],
			paint: {
				"circle-radius": 6,
				"circle-color": "#fff",
				"circle-stroke-color": ["get", "color"],
				"circle-stroke-width": 3
			}
		});
	}, l = () => {
		a && !e.getSource(n) && c();
	};
	e.on("style.load", l), e.on("styledata", l);
	let u = () => {
		for (let e of s) e.remove();
		s.length = 0;
	};
	return {
		update(n) {
			n !== a && (a = n, o = ce(n), c(), u(), o.forEach((n, r) => {
				let i = document.createElement("button");
				i.type = "button", i.className = "route-circuit-badge", i.style.setProperty("--circuit-color", n.color), i.setAttribute("aria-label", `${n.name}, ${n.laps} laps, ${M(n.distanceMeters)} per lap. Show circuit`), i.title = `${M(n.distanceMeters)} per lap · ${M(n.distanceMeters * n.laps)} over ${n.laps} laps`;
				let a = document.createElement("span");
				a.className = "route-circuit-badge__name", a.textContent = n.name;
				let c = document.createElement("span");
				c.className = "route-circuit-badge__count", c.textContent = `↻ ${n.laps} laps`, i.append(a, c), i.addEventListener("click", (r) => {
					r.stopPropagation(), F(e, n.coordinates, {
						padding: t?.() || {
							top: 48,
							right: 32,
							bottom: 48,
							left: 32
						},
						duration: 300
					});
				}), i.addEventListener("dblclick", (e) => e.stopPropagation());
				let l = o.slice(0, r).filter((e) => Math.abs(e.coordinates[0][0] - n.coordinates[0][0]) < 2e-4 && Math.abs(e.coordinates[0][1] - n.coordinates[0][1]) < 2e-4).length;
				s.push(new le({
					element: i,
					anchor: "bottom-left",
					offset: [10, -10 - l * 36]
				}).setLngLat(n.coordinates[0]).addTo(e));
			}));
		},
		destroy() {
			e.off("style.load", l), e.off("styledata", l), u();
			for (let t of [i, r]) e.getLayer(t) && e.removeLayer(t);
			e.getSource(n) && e.removeSource(n);
		}
	};
}
//#endregion
//#region web/mapper/visuals/geometry.ts
function R(e) {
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
function me(e) {
	return e.length >= 2 && e.map(R).every((e) => Number.isFinite(e.elevation));
}
function z(e, t) {
	let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
	return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
var he = /* @__PURE__ */ new WeakMap();
function ge(e, t) {
	let n = he.get(e);
	if (!n) {
		let t = e.map(R), r = [0];
		for (let e = 1; e < t.length; e++) r.push(r[e - 1] + z(t[e - 1], t[e]));
		n = {
			points: t,
			distances: r
		}, he.set(e, n);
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
var B = /* @__PURE__ */ new WeakMap();
function _e(e) {
	if (B.has(e)) return B.get(e);
	let t = e.map(R);
	if (t.length < 2 || !t.every((e) => Number.isFinite(e.lng) && Number.isFinite(e.lat) && typeof e.elevation == "number" && Number.isFinite(e.elevation))) return null;
	let n = t, r = 0, i = 0, a = 0, o = n.map((e, t) => {
		if (t) {
			r += z(n[t - 1], e);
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
	}, h = (e, t, n, r) => {
		let i = [], a = (t) => {
			let n = p(t);
			return {
				...n,
				elevation: n.elevation * e
			};
		}, u = a(0), f = u, h = !1, g = () => {
			if (!h) return;
			let p = l(u.distance, f.distance);
			if (p && p.grade * e < t - 1e-6) {
				let r = [], i = [];
				for (let e = u.distance; e < f.distance; e += d) r.push(c(e));
				r.push(c(f.distance));
				let a = r.map((n) => n.elevation * e - t / 100 * (n.distance - u.distance));
				for (let e = 0; e < r.length; e++) (!i.length || a[e] < a[i.at(-1)]) && i.push(e);
				p = null;
				for (let e = r.length - 1; e >= 0; e--) for (; i.length && a[e] >= a[i.at(-1)] - 1e-8;) {
					let t = i.pop(), a = r[e].distance - r[t].distance;
					a >= n - 1e-6 && (!p || a > p.distanceM) && (p = l(r[t].distance, r[e].distance));
				}
			}
			if (p) {
				let r = a(p.startM);
				for (let e = s(Math.max(0, p.startM - 100)); e < o.length && o[e].distance <= p.endM - n; e++) {
					let t = a(o[e].distance);
					(t.elevation < r.elevation - .1 || Math.abs(t.elevation - r.elevation) <= .1 && t.distance < r.distance) && (r = t);
				}
				let i = l(r.distance, p.endM);
				i && i.grade * e >= t - 1e-6 && (p = i);
			}
			p && p.distanceM >= n - 1e-6 && p.grade * e >= t - 1e-6 && a(p.endM).elevation - a(p.startM).elevation >= r - 1e-6 && i.push({
				...p,
				...m(p, e),
				gainM: Math.max(0, p.netM),
				lossM: Math.max(0, -p.netM)
			});
		};
		for (let e = 1; e < o.length; e++) {
			let t = o[e - 1].distance, n = o[e].distance - t, r = Math.max(1, Math.ceil(n / d));
			for (let e = 1; e <= r; e++) {
				let i = a(t + n * e / r), o = i.elevation - u.elevation;
				!h && o >= 3 && (h = !0), i.elevation < u.elevation - .1 ? (g(), u = i, f = i, h = !1) : i.elevation > f.elevation + .1 ? f = i : (f.elevation - i.elevation >= Math.max(8, Math.min(15, (f.elevation - u.elevation) * .15)) || i.distance - f.distance >= 500) && (g(), u = i, f = i, h = !1);
			}
		}
		return g(), i;
	}, g = h(1, 5, 1e3, 15), _ = h(-1, 6, 1e3, 15), v = h(-1, 12, 500, 60).filter((e) => e.distanceM > 500 + 1e-6 && e.grade < -12 - 1e-6), y = {
		points: n,
		samples: o,
		total: r,
		ascent: i,
		descent: a,
		at: c,
		range: l,
		gradeAt: u,
		climbs: g,
		descents: _,
		steepDrops: v,
		sampleStepM: d
	};
	return B.set(e, y), y;
}
//#endregion
//#region web/mapper/visuals/elevation-profile.ts
var ve = "http://www.w3.org/2000/svg", V = (e, t, n) => e.setAttribute(t, String(n)), ye = /* @__PURE__ */ new WeakMap(), be = 0, xe = /* @__PURE__ */ new WeakMap();
function Se(e, t, n = !0, r = null, i = {}) {
	if (!e) return;
	ye.get(e)?.();
	let a = n ? _e(t) : null;
	if (!a) e.hidden = !0, e.replaceChildren();
	else return Ce(e, t, a, r, i);
}
function Ce(e, t, n, r, i) {
	let { samples: a, total: o } = n, s = xe.get(e), c = s?.points === t ? [...s.view] : [0, o], l = c[0], u = !1, d = !1, f = null, p = null, m = s?.points === t && !!s.grades, h = 0, g = 0, _ = 0, v = 0, y = 0, b = 8, x = 0, S = 0, ee = 1, C = (e, t = {}) => {
		let n = document.createElementNS(ve, e);
		for (let [e, r] of Object.entries(t)) V(n, e, String(r));
		return n;
	}, w = C("svg", { "aria-hidden": "true" }), T = `elevation-fill-${++be}`, te = C("defs"), ne = C("linearGradient", {
		id: T,
		x1: 0,
		y1: 0,
		x2: 0,
		y2: 1
	});
	ne.append(C("stop", {
		offset: "0%",
		"stop-color": "#40947c",
		"stop-opacity": .28
	}), C("stop", {
		offset: "100%",
		"stop-color": "#40947c",
		"stop-opacity": .025
	})), te.append(ne);
	let re = C("g", { class: "elevation-profile__circuits" }), E = C("g", { class: "elevation-profile__grid" }), ie = C("path", {
		class: "elevation-profile__fill",
		fill: `url(#${T})`
	}), D = C("path", { class: "elevation-profile__line" }), ae = C("g", { class: "elevation-profile__grades" }), O = C("line", {
		class: "elevation-profile__cursor",
		visibility: "hidden"
	}), k = C("circle", {
		class: "elevation-profile__cursor-point",
		r: 4.5,
		visibility: "hidden"
	}), A = C("rect", {
		class: "elevation-profile__selection",
		visibility: "hidden",
		fill: "#0f766e",
		"fill-opacity": .15
	});
	w.append(te, re, E, ie, A, D, ae, O, k);
	let j = document.createElement("div");
	j.className = "elevation-profile__header";
	let oe = document.createElement("span");
	oe.className = "elevation-profile__title", oe.textContent = "Elevation", (i.circuitRepeats || (i.laps ?? 1) > 1) && (oe.title = "Circuits are shown once; their lap counts appear above the profile.");
	let se = document.createElement("div");
	se.className = "elevation-profile__actions";
	let ce = document.createElement("span");
	ce.className = "elevation-profile__totals";
	let M = (e, t, n, r) => {
		let i = document.createElement("button");
		i.type = "button", i.className = "elevation-profile__action", V(i, "aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
		let a = document.createElement("span");
		return a.className = "elevation-profile__action-label", a.textContent = t, i.append(a), i.addEventListener("click", r), se.append(i), i;
	}, N = M("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
		d = !d, V(N, "aria-pressed", String(d)), N.title = d ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", w.style.touchAction = d ? "none" : "pan-y", w.style.cursor = d ? "zoom-in" : "crosshair";
	});
	V(N, "aria-pressed", "false"), N.disabled = !!i.onSelectRange;
	let le = M("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => ge(0, o));
	if (le.hidden = c[0] === 0 && c[1] === o, i.onToggleSteepDrops && n.steepDrops.length > 0) {
		let e = M(`Inspect steep drops (${n.steepDrops.length})`, `Steep drops ${n.steepDrops.length}`, "<path d=\"M12 3 2 21h20L12 3Z\"/><path d=\"M12 9v5m0 3h.01\"/>", i.onToggleSteepDrops);
		e.classList.toggle("is-warning", !0), V(e, "aria-pressed", String(!!i.steepDropsOpen)), e.title = "Steep downhill sections: above 12% average for more than 500 m. Select to inspect.";
	}
	if (i.onToggleSelection && V(M("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", i.onToggleSelection), "aria-pressed", String(!!i.onSelectRange)), i.onManageSections && V(M(i.sectionCount == null ? "Manage sections" : "Show sections", i.sectionCount == null ? "Sections" : `Sections ${i.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", i.onManageSections), "aria-pressed", String(!!i.sectionsOpen)), i.onToggleMapClimbs && n.climbs.length > 0) {
		let e = M("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", i.onToggleMapClimbs);
		V(e, "aria-pressed", String(!!i.mapClimbsVisible)), e.disabled = n.climbs.length === 0, e.title = n.climbs.length ? i.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
	}
	if (i.onToggleClimbs && n.climbs.length > 0 && V(M(`Inspect climbs (${n.climbs.length})`, `Climbs ${n.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", i.onToggleClimbs), "aria-pressed", String(!!i.climbsOpen)), i.onToggleMapDescents && n.descents.length > 0) {
		let e = M("Show descents on map", "Map descents", "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleMapDescents);
		V(e, "aria-pressed", String(!!i.mapDescentsVisible)), e.disabled = n.descents.length === 0;
	}
	i.onToggleDescents && n.descents.length > 0 && V(M(`Inspect descents (${n.descents.length})`, `Descents ${n.descents.length}`, "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleDescents), "aria-pressed", String(!!i.descentsOpen));
	let ue = document.createElement("div");
	ue.className = "elevation-profile__grade-legend";
	let de = [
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
	for (let e of de) {
		let t = document.createElement("span"), n = document.createElement("i");
		n.style.backgroundColor = e.color, V(n, "aria-hidden", "true"), t.title = e.detail, V(t, "aria-label", e.detail), t.append(n, document.createTextNode(e.label)), ue.append(t);
	}
	let P = M("Color elevation by slope", "Slope", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
		m = !m, xe.set(e, {
			points: t,
			view: c,
			grades: m
		}), z();
	});
	V(P, "aria-pressed", String(m)), P.disabled = o < 50, o < 50 && (P.title = "Grade coloring needs at least 50 metres of elevation data."), j.append(oe, se, ce);
	let F = document.createElement("span");
	F.className = "elevation-profile__detail", F.hidden = !0;
	let fe = document.createElement("span"), pe = document.createElement("span");
	fe.className = "elevation-profile__reading", pe.className = "elevation-profile__slope", F.append(fe, pe), e.replaceChildren(j, ue, w, F), e.classList.toggle("has-circuits", !!i.circuits?.length), V(e, "role", "region"), V(e, "aria-label", `Elevation profile over ${(o / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), V(e, "aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
	let I = (e) => ({
		x: 48 + (e.distance - c[0]) / (c[1] - c[0]) * (y - 48),
		y: x - (e.elevation - S) / (ee - S) * (x - b)
	});
	function L() {
		u = !1, V(O, "visibility", "hidden"), V(k, "visibility", "hidden"), F.hidden = !0, r?.(null);
	}
	function R(t, i = !0) {
		l = Math.max(c[0], Math.min(c[1], t)), u = !0;
		let a = n.at(l), o = I(a), s = n.gradeAt(l);
		V(O, "x1", o.x), V(O, "x2", o.x), V(k, "cx", o.x), V(k, "cy", o.y), V(O, "visibility", "visible"), V(k, "visibility", "visible"), fe.textContent = `${Number((a.distance / 1e3).toFixed(2))} km · ${Math.round(a.elevation)} m`, pe.hidden = s === null, pe.textContent = s === null ? "" : Math.abs(s) < .05 ? "Level" : `~${Number(Math.abs(s).toFixed(1))}% ${s < 0 ? "downhill" : "uphill"}`, F.hidden = !1;
		let d = F.offsetWidth, f = F.offsetHeight, p = Math.max(8, e.clientWidth - d - 8);
		F.style.left = `${Math.max(8, Math.min(p, _ + o.x - d / 2))}px`;
		let m = v + o.y - f - 12, h = m >= v + b ? m : v + o.y + 12, g = Math.max(8, e.clientHeight - f - 8);
		F.style.top = `${Math.max(8, Math.min(g, h))}px`, i && r?.({
			...a.point,
			elevation: a.elevation
		});
	}
	function me(e, t) {
		p = [e, t];
		let n = Math.max(c[0], Math.min(e, t) * o), r = Math.min(c[1], Math.max(e, t) * o);
		r <= n ? V(A, "visibility", "hidden") : (V(A, "x", I({
			distance: n,
			elevation: S
		}).x), V(A, "width", (r - n) / (c[1] - c[0]) * (y - 48)), V(A, "y", b), V(A, "height", x - b), V(A, "visibility", "visible"));
	}
	function z() {
		e.classList.toggle("is-grade", m), ue.hidden = !m, V(P, "aria-pressed", String(m));
		let t = w.getBoundingClientRect();
		if (!t.width || !t.height) return;
		h = t.width, g = t.height;
		let r = e.getBoundingClientRect();
		_ = t.left - r.left, v = t.top - r.top, y = h - 16, x = g - 22;
		let s = (i.circuits || []).filter((e) => e.endOffset * o > c[0] && e.startOffset * o < c[1]);
		b = s.length ? 30 : 8;
		let d = [
			n.at(c[0]),
			...a.filter((e) => e.distance > c[0] && e.distance < c[1]),
			n.at(c[1])
		], f = Infinity, T = -Infinity;
		for (let e of d) f = Math.min(f, e.elevation), T = Math.max(T, e.elevation);
		let te = Math.max(T - f, 10);
		S = f - te * .08, ee = T + te * .12;
		let ne = n.range(...c);
		ce.innerHTML = `<span title="${c[0] || c[1] < o ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(ne?.ascentM ?? 0)} m</span><span title="${c[0] || c[1] < o ? "Visible range descent" : "Total descent"}">↓ ${Math.round(ne?.descentM ?? 0)} m</span>`, V(w, "viewBox", `0 0 ${h} ${g}`), E.replaceChildren(), re.replaceChildren();
		for (let e of s) {
			let t = Math.max(c[0], e.startOffset * o), n = Math.min(c[1], e.endOffset * o), r = I({
				distance: t,
				elevation: S
			}).x, i = (n - t) / (c[1] - c[0]) * (y - 48), a = C("g", { "data-circuit-id": e.id }), s = C("title");
			s.textContent = `${e.name} · ${e.laps} laps`, a.append(s, C("rect", {
				class: "elevation-profile__circuit-rail",
				x: r,
				y: 10,
				width: i,
				height: 2,
				rx: 1,
				fill: e.color
			}));
			for (let t of [r, r + i]) a.append(C("line", {
				x1: t,
				x2: t,
				y1: 7,
				y2: 15,
				stroke: e.color,
				"stroke-width": 1.5
			}));
			let l = `${e.laps} laps`, u = Math.max(54, l.length * 6 + 16);
			if (i >= u + 12) {
				a.append(C("rect", {
					class: "elevation-profile__circuit-badge",
					x: r + (i - u) / 2,
					y: 1,
					width: u,
					height: 20,
					rx: 10
				}));
				let e = C("text", {
					class: "elevation-profile__circuit-label",
					x: r + i / 2,
					y: 14,
					"text-anchor": "middle"
				});
				e.textContent = l, a.append(e);
			}
			re.append(a);
		}
		for (let e = 0; e < 3; e++) {
			let t = f + (T - f) * e / 2, n = I({
				distance: c[0],
				elevation: t
			}).y;
			if (E.append(C("line", {
				x1: 48,
				x2: y,
				y1: n,
				y2: n
			})), e === 0 || T - f >= 4) {
				let e = C("text", {
					x: 39,
					y: n + 3,
					"text-anchor": "end"
				});
				e.textContent = `${Math.round(t)} m`, E.append(e);
			}
		}
		let k = h < 500 ? 2 : 5;
		for (let e = 0; e <= k; e++) {
			let t = C("text", {
				x: 48 + e / k * (y - 48),
				y: g - 4,
				"text-anchor": e === 0 ? "start" : e === k ? "end" : "middle"
			});
			t.textContent = `${Number(((c[0] + (c[1] - c[0]) * e / k) / 1e3).toFixed(2))} km`, E.append(t);
		}
		let A = d;
		if (d.length > h * 2) {
			let e = /* @__PURE__ */ new Map();
			d.forEach((t, n) => {
				let r = Math.floor(I(t).x), i = e.get(r);
				i ? (t.elevation < d[i[0]].elevation && (i[0] = n), t.elevation > d[i[1]].elevation && (i[1] = n)) : e.set(r, [n, n]);
			}), A = [.../* @__PURE__ */ new Set([
				0,
				...[...e.values()].flat(),
				d.length - 1
			])].sort((e, t) => e - t).map((e) => d[e]);
		}
		let j = A.map((e, t) => {
			let n = I(e);
			return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
		}).join(" ");
		if (D.style.display = m ? "none" : "", ie.style.display = m ? "none" : "", ae.replaceChildren(), m) {
			let e = de.map(() => []), t = de.map(() => []);
			for (let r = 1; r < A.length; r++) {
				let i = A[r - 1], a = A[r], o = Math.round((n.gradeAt((i.distance + a.distance) / 2) ?? 0) * 10) / 10, s = o < -3 ? 0 : o < 3 ? 1 : o < 6 ? 2 : 3, c = I(i), l = I(a);
				e[s].push(`M${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`), t[s].push(`M${c.x.toFixed(1)},${x} L${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)} L${l.x.toFixed(1)},${x} Z`);
			}
			t.forEach((e, t) => {
				e.length && ae.append(C("path", {
					d: e.join(" "),
					fill: de[t].color,
					"fill-opacity": .14
				}));
			}), e.forEach((e, t) => {
				e.length && ae.append(C("path", {
					d: e.join(" "),
					fill: "none",
					stroke: de[t].color,
					"stroke-width": 3,
					"stroke-linecap": "round",
					"vector-effect": "non-scaling-stroke"
				}));
			});
		}
		V(D, "d", j), V(ie, "d", `${j} L${y},${x} L48,${x} Z`), V(O, "y1", b), V(O, "y2", x), u && R(l, !1), p && me(...p);
	}
	function he(e = !1) {
		i.onZoomRange?.(c[0] === 0 && c[1] === o ? null : [c[0] / o, c[1] / o], e);
	}
	function ge(n, r) {
		let a = Math.max(0, Math.min(o, n)), s = Math.max(0, Math.min(o, r));
		s - a < Math.min(25, o) || (c = [a, s], xe.set(e, {
			points: t,
			view: c,
			grades: m
		}), d = !1, V(N, "aria-pressed", "false"), N.title = "Zoom profile", w.style.touchAction = i.onSelectRange ? "none" : "pan-y", w.style.cursor = "crosshair", le.hidden = a === 0 && s === o, L(), z(), he(!0));
	}
	let B = (e) => {
		let t = Math.max(0, Math.min(1, (e.clientX - w.getBoundingClientRect().left - 48) / (y - 48)));
		return (c[0] + t * (c[1] - c[0])) / o;
	}, _e = (e) => {
		R(B(e) * o), (i.onSelectRange || d) && e.button === 0 && (f = {
			start: B(e),
			x: e.clientX,
			id: e.pointerId,
			zoom: d
		}, w.setPointerCapture(e.pointerId));
	}, Se = (e) => {
		R(B(e) * o), f && (me(f.start, B(e)), f.zoom && i.onZoomRange?.([Math.min(f.start, B(e)), Math.max(f.start, B(e))], !1));
	}, Ce = (e) => {
		if (!f) return;
		let { start: t, x: n, zoom: r } = f, a = B(e);
		f = null, w.hasPointerCapture(e.pointerId) && w.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(a - t) * o >= (r ? 25 : 1) ? r ? (p = null, V(A, "visibility", "hidden"), ge(Math.min(t, a) * o, Math.max(t, a) * o)) : i.onSelectRange?.(Math.min(t, a), Math.max(t, a)) : (p = null, V(A, "visibility", "hidden"), r && he());
	}, we = () => {
		f && w.hasPointerCapture(f.id) && w.releasePointerCapture(f.id), f = null, p = null, V(A, "visibility", "hidden"), L(), he();
	}, Te = () => R(l), Ee = (t) => {
		if (t.target === e) {
			if (t.key === "Escape") we(), d = !1, V(N, "aria-pressed", "false"), w.style.touchAction = i.onSelectRange ? "none" : "pan-y", w.style.cursor = "crosshair";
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
	i.onSelectRange && (w.style.touchAction = "none", w.style.cursor = "crosshair"), w.addEventListener("pointermove", Se), w.addEventListener("pointerdown", _e), w.addEventListener("pointerup", Ce), w.addEventListener("pointerleave", () => {
		f || L();
	}), w.addEventListener("pointercancel", we), e.addEventListener("focus", Te), e.addEventListener("blur", L), e.addEventListener("keydown", Ee), e.classList.toggle("is-grade", m), ue.hidden = !m;
	let De = new ResizeObserver(z);
	return De.observe(w), z(), he(), ye.set(e, () => {
		we(), i.onZoomRange?.(null, !1), De.disconnect(), e.removeEventListener("focus", Te), e.removeEventListener("blur", L), e.removeEventListener("keydown", Ee), ye.delete(e);
	}), {
		clearSelection: () => {
			p = null, V(A, "visibility", "hidden");
		},
		destroy() {
			ye.get(e)?.();
		},
		setSelection(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? me(e, t) : (p = null, V(A, "visibility", "hidden"));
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
var we = class {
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
}, Te = [
	"#2d6a4f",
	"#74c69d",
	"#e9c46a",
	"#bc6c25",
	"#f4f1ea"
], Ee = 240, De = 60, Oe = 5, ke = /* @__PURE__ */ new WeakMap();
function Ae(e, t) {
	let n = Math.PI / 180, r = (t.latitude - e.latitude) * n, i = (t.longitude - e.longitude) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.latitude * n) * Math.cos(t.latitude * n) * Math.sin(i / 2) ** 2;
	return 12742017.6 * Math.asin(Math.sqrt(a));
}
function je(e) {
	let t = ke.get(e.segments);
	if (t !== void 0) return t;
	let n = [], r = 0, i = 0, a = 0, o, s = null;
	build: {
		for (let t of e.segments) {
			let e = t.geometry.coordinates;
			for (let s = 0; s < e.length; s++) {
				let c = e[s];
				if (o) {
					let e = Ae(o, c);
					if (s === 0 && e > 1) break build;
					if (s === 0) continue;
					r += e;
				}
				o = c, a++;
				let l = t.elevations?.[s];
				typeof l == "number" && Number.isFinite(l) ? n.push({
					distance: r,
					elevation: l
				}) : i++;
			}
		}
		if (r <= 0 || n.length < 2 || i > a * .2) break build;
		let t = Infinity, c = -Infinity;
		for (let { elevation: e } of n) t = Math.min(t, e), c = Math.max(c, e);
		s = {
			points: n,
			total: r,
			min: t,
			max: c
		};
	}
	return ke.set(e.segments, s), s;
}
function Me(e) {
	let t = je(e);
	return t ? {
		min: t.min,
		max: t.max
	} : void 0;
}
var Ne = (e) => {
	let t = e.replace("#", ""), n = t.length === 3 ? t.split("").map((e) => e + e).join("") : t;
	return [
		0,
		2,
		4
	].map((e) => Number.parseInt(n.slice(e, e + 2), 16));
};
function Pe(e, t) {
	if (e.length === 1) return e[0];
	let n = Math.min(1, Math.max(0, t)) * (e.length - 1), r = Math.min(e.length - 2, Math.floor(n)), i = n - r, a = Ne(e[r]), o = Ne(e[r + 1]);
	return "#" + a.map((e, t) => Math.round(e + (o[t] - e) * i).toString(16).padStart(2, "0")).join("");
}
function Fe(e, t, n) {
	let r = n;
	for (; r < e.length - 2 && e[r + 1].distance < t;) r++;
	let i = e[r], a = e[r + 1] ?? i, o = a.distance - i.distance, s = o > 0 ? Math.min(1, Math.max(0, (t - i.distance) / o)) : 0;
	return [i.elevation + (a.elevation - i.elevation) * s, r];
}
function Ie(e, t, n) {
	let r = je(e);
	if (!r || t.length === 0) return;
	let { points: i, total: a, min: o, max: s } = r;
	if (s - o < Oe) return [
		"step",
		["line-progress"],
		t[0]
	];
	let c = (e) => (e - o) / (s - o);
	if (n === "bands") {
		let e = (e) => Math.min(t.length - 1, Math.floor(c(e) * t.length)), n = [];
		for (let t of i) n.at(-1)?.band !== e(t.elevation) && n.push({
			band: e(t.elevation),
			start: t.distance
		});
		let r = [];
		n.forEach((e, t) => {
			let i = n[t + 1]?.start ?? a;
			r.length && i - e.start < De || r.at(-1)?.band !== e.band && r.push(e);
		});
		let o = [
			"step",
			["line-progress"],
			t[r[0]?.band ?? 0]
		], s = 0;
		for (let e of r.slice(1, 400)) {
			let n = Math.min(1, Math.max(s + 1e-6, e.start / a));
			o.push(n, t[e.band]), s = n;
		}
		return o;
	}
	let l = [
		"interpolate",
		["linear"],
		["line-progress"]
	], u = 0;
	for (let e = 0; e <= Ee; e++) {
		let n = e / Ee, [r, o] = Fe(i, n * a, u);
		u = o, l.push(n, Pe(t, c(r)));
	}
	return l;
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/layer-ids.ts
var H = "the-mapper-route-alternatives", Le = "the-mapper-route-alternatives-casing", Re = "the-mapper-route-alternatives", ze = "the-mapper-route-alternatives-labels", Be = "the-mapper-route-alternatives-hit-area", U = "the-mapper-route", Ve = "the-mapper-route-shadow", He = "the-mapper-route-casing", Ue = "the-mapper-route", We = "the-mapper-route-pattern", W = "the-mapper-route-arrows", Ge = "the-mapper-route-label", Ke = "the-mapper-route-overlays", qe = "the-mapper-route-overlays-dashed", Je = "the-mapper-route-overlays-dotted", Ye = "the-mapper-direction-", Xe = "the-mapper-pattern-", Ze = "the-mapper-route-drag", Qe = "the-mapper-route-drag", $e = "the-mapper-route-hit-area", et = "the-mapper-route-hit-area", tt = "the-mapper-sections", nt = "the-mapper-section-casing", rt = "the-mapper-sections", it = "the-mapper-section-patterns", at = "the-mapper-section-labels", ot = "the-mapper-section-boundaries", st = "the-mapper-section-boundary-shadows", ct = "the-mapper-section-boundaries", lt = "the-mapper-section-boundary-labels", G = "the-mapper-markers", ut = "the-mapper-marker-shadows", dt = "the-mapper-markers", ft = "the-mapper-marker-assets", pt = "the-mapper-marker-overlap-assets", mt = "the-mapper-marker-labels", ht = "the-mapper-marker-text", gt = "the-mapper-marker-asset-", K = "the-mapper-waypoints", q = "the-mapper-waypoint-hit-area", _t = "the-mapper-waypoint-shadows", vt = "the-mapper-waypoints", yt = "the-mapper-waypoint-labels", bt = "the-mapper-route-ribbon-", xt = 2.5;
function J(e) {
	let t = e.gradientColors?.slice(0, 8);
	if (t && t.length >= 2) return t;
	if (e.gradientColor) return [e.color ?? "#285b4d", e.gradientColor];
}
function St(e, t) {
	if (t === "bands") {
		let t = [
			"step",
			["line-progress"],
			e[0]
		];
		return e.slice(1).forEach((n, r) => t.push((r + 1) / e.length, n)), t;
	}
	let n = [
		"interpolate",
		["linear"],
		["line-progress"]
	];
	return e.forEach((t, r) => n.push(r / (e.length - 1), t)), n;
}
function Ct(e, t) {
	return Math.max(t, e.length * xt);
}
function wt(e, t, n, r) {
	let i = t?.length ?? 0, a = i ? n / i : 0;
	for (let n = 0; n < 8; n++) {
		let o = `${bt}${n}`, s = !!e.getLayer(o);
		if (n >= i) {
			s && e.removeLayer(o);
			continue;
		}
		let c = (n - (i - 1) / 2) * a, l = {
			"line-color": t[n],
			"line-width": a + .6,
			"line-offset": c,
			"line-opacity": r
		};
		if (!s) e.addLayer({
			id: o,
			type: "line",
			source: U,
			layout: {
				"line-cap": "butt",
				"line-join": "round"
			},
			paint: l
		}, e.getLayer("the-mapper-route-arrows") ? W : void 0);
		else for (let [t, n] of Object.entries(l)) e.setPaintProperty(o, t, n);
	}
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-geo-json.ts
function Y(e) {
	return [e.longitude, e.latitude];
}
function Tt(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function Et(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && Ot(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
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
				routePart: r,
				label: e.labels?.routeName === !0 && r === 0 ? Dt(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(Y)
			}
		}))
	};
}
function Dt(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function Ot(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function kt(e) {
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
				opacity: u?.pattern?.id || u?.dash ? 0 : u?.opacity ?? o ?? .62,
				casingColor: u?.casingColor ?? "#ffffff",
				casingOpacity: r === "above-route" || u?.dash ? 0 : (u?.opacity ?? o ?? 1) * .72,
				width: u?.width ?? s ?? 4,
				decoration: c ?? "",
				decorationColor: l ?? "#422006"
			},
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Y)
			}
		}])
	};
}
function At(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? jt() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(Y)
		}
	};
}
function jt() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function Mt(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Y)
			}
		}))
	};
}
function Nt(t, n) {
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
function Pt(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = Nt(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = Ft(c, r, e.style.color);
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
					coordinates: i.id === t && n ? n : Y(a.get(i.id) ?? i.coordinate)
				}
			};
		}).filter((e) => !r.hideViaPoints || e.properties.kind !== "via")
	};
}
function Ft(e, t, n) {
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
function It(e, t, n, i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map()) {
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
					coordinates: e.id === t && n ? n : Bt(l)
				}
			}];
		})
	};
}
function Lt(e, t, n) {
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
						coordinates: u || Bt(l)
					}
				}];
			});
		})
	};
}
function Rt(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = zt(e, n);
			if (r.length < 2) return [];
			let i = n.annotationTypeId ? t.get(n.annotationTypeId) : void 0;
			return [{
				type: "Feature",
				id: n.id,
				properties: {
					sectionId: n.id,
					color: n.style?.color ?? i?.color ?? e.style.color ?? "#2563eb",
					label: e.labels?.sectionNames === !1 ? "" : n.name ?? i?.label ?? "",
					opacity: n.style?.opacity ?? e.style.opacity ?? 1,
					pattern: n.style?.pattern?.id ?? "",
					width: n.style?.width ?? e.style.width ?? 4
				},
				geometry: {
					type: "LineString",
					coordinates: r.map(Bt)
				}
			}];
		})
	};
}
function zt(e, t) {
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
function Bt(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/renderer-math.ts
function Vt(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-images.ts
function Ht() {
	return [
		Gt("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		Gt("bold", [
			[13, 12],
			[22, 12],
			[34, 24],
			[22, 36],
			[13, 36],
			[25, 24]
		]),
		Gt("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		Gt("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function Ut(e = 0) {
	return [
		{
			id: "dots",
			image: Wt(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: Jt(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: Yt(16, e),
			pixelRatio: 2
		}
	];
}
function Wt(e, t, n) {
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
function Gt(e, t) {
	return {
		id: e,
		image: Qt(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function Kt(e) {
	return `${Ye}${e}`;
}
function qt(e) {
	return `${Xe}${e}`;
}
function Jt(e, t, n) {
	return Xt(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function Yt(e, t) {
	return Xt(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function Xt(e, t) {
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
function Zt(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function Qt(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = $t(r + .5, n + .5, e), a = en(r + .5, n + .5, e), o = Zt(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function $t(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function en(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, Vt({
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
function tn({ map: e, document: t, options: n, defaultTextFont: r, alternatives: i, routeData: a, waypoints: o, assetIds: s, markerKinds: c, getDocument: l, isDraggingWaypoint: u, renderAlternativeStyles: d, bindHoverEvents: f }) {
	e.addSource(H, {
		type: "geojson",
		data: kt(i)
	}), e.addLayer({
		id: Le,
		type: "line",
		source: H,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "casingColor"],
			"line-opacity": ["get", "casingOpacity"],
			"line-width": [
				"+",
				["get", "width"],
				3
			]
		}
	}), e.addLayer({
		id: Re,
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
		id: ze,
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
		id: Be,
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
	}), f && (e.on("mouseenter", Be, () => {
		e.getCanvas().style.cursor = "pointer";
	}), e.on("mouseleave", Be, () => {
		e.getCanvas().style.cursor = "";
	})), d(), e.addSource(U, {
		type: "geojson",
		data: a,
		lineMetrics: !0
	}), e.addLayer({
		id: Ve,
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
		id: He,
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
		id: Ue,
		type: "line",
		source: U,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		}
	});
	for (let t of Ut()) {
		let n = qt(t.id);
		e.hasImage(n) || e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	for (let t of n.linePatterns ?? []) {
		let n = qt(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	e.addLayer({
		id: We,
		type: "line",
		source: U,
		layout: {
			"line-cap": "round",
			"line-join": "round",
			visibility: "none"
		},
		paint: {
			"line-pattern": qt("dots"),
			"line-width": 5
		}
	});
	for (let t of Ht()) {
		let n = Kt(t.id);
		e.hasImage(n) || e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	for (let t of n.directionIcons ?? []) {
		let n = Kt(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	e.addLayer({
		id: Ke,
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
		id: qe,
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
			"line-width": 1.25,
			"line-dasharray": [1, 3]
		}
	}), e.addLayer({
		id: Je,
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
			"line-width": 1.8,
			"line-dasharray": [.1, 3]
		}
	}), e.addLayer({
		id: W,
		type: "symbol",
		source: U,
		layout: {
			"symbol-placement": "line",
			"symbol-spacing": 160,
			"icon-image": Kt("chevron"),
			"icon-keep-upright": !1,
			"icon-rotation-alignment": "map",
			"icon-size": .95,
			"icon-padding": 2,
			"icon-allow-overlap": !0,
			"icon-ignore-placement": !0
		},
		paint: {
			"icon-color": "#ffffff",
			"icon-halo-color": "rgba(0,0,0,0)",
			"icon-halo-width": 0
		}
	}), e.addLayer({
		id: Ge,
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
	}), e.addSource(Ze, {
		type: "geojson",
		data: jt()
	}), e.addLayer({
		id: Qe,
		type: "line",
		source: Ze,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": "#f59e0b",
			"line-dasharray": [2, 2],
			"line-width": 4
		}
	}), e.addSource($e, {
		type: "geojson",
		data: Mt(t)
	}), e.addLayer({
		id: et,
		type: "line",
		source: $e,
		paint: {
			"line-color": "#000000",
			"line-opacity": .01,
			"line-width": 20
		}
	}), e.addSource(tt, {
		type: "geojson",
		data: Rt(t)
	}), e.addLayer({
		id: nt,
		type: "line",
		source: tt,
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
		id: rt,
		type: "line",
		source: tt,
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
		id: it,
		type: "line",
		source: tt,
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
				Xe,
				["get", "pattern"]
			]],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: at,
		type: "symbol",
		source: tt,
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
	}), e.addSource(ot, {
		type: "geojson",
		data: Lt(t)
	}), e.addLayer({
		id: st,
		type: "circle",
		source: ot,
		paint: nn(10)
	}), e.addLayer({
		id: ct,
		type: "circle",
		source: ot,
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": 7,
			"circle-stroke-color": "#ffffff",
			"circle-stroke-width": 2
		}
	}), e.addLayer({
		id: lt,
		type: "symbol",
		source: ot,
		layout: {
			"text-field": ["get", "label"],
			"text-size": 10,
			...X(n.textFont ?? r)
		},
		paint: { "text-color": "#ffffff" }
	}), e.addSource(G, {
		type: "geojson",
		data: It(t, void 0, void 0, s, c)
	}), e.addLayer({
		id: ut,
		type: "circle",
		source: G,
		filter: ["!", ["has", "assetId"]],
		paint: nn(12)
	}), e.addLayer({
		id: dt,
		type: "circle",
		source: G,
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
		id: mt,
		type: "symbol",
		source: G,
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
	}), e.addLayer(rn(ft, !1)), e.addLayer(rn(pt, !0)), e.addLayer({
		id: ht,
		type: "symbol",
		source: G,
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
	}), f && (e.on("mouseenter", et, () => {
		e.getCanvas().style.cursor = l().geometryLocked ? "pointer" : "grab";
	}), e.on("mouseleave", et, () => {
		u() || (e.getCanvas().style.cursor = "");
	})), e.addSource(K, {
		type: "geojson",
		data: o
	}), e.addLayer({
		id: q,
		type: "circle",
		source: K,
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
		id: _t,
		type: "circle",
		source: K,
		filter: [
			"!=",
			["get", "kind"],
			"via"
		],
		paint: {
			...nn(7),
			"circle-radius": [
				"+",
				["get", "radius"],
				2
			]
		}
	}), e.addLayer({
		id: vt,
		type: "circle",
		source: K,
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
		id: yt,
		type: "symbol",
		source: K,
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
function nn(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function rn(e, t) {
	return {
		id: e,
		type: "symbol",
		source: G,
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
				gt,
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
var an = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new on(e, t, this.runtime, this.options);
	}
}, on = class {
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
		this.container = e, this.runtime = n, this.options = r, this.document = cn(t, r), this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render(!0)), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: Y(r.center ?? {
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
			this.ready = !0, this.renderedDocument = void 0;
			for (let e of this.imageRegistry()?.values() ?? []) this.setRendererImage(e);
			if (this.addRouteLayers(), this.setWaypointVisibility(this.waypointsVisible), !this.interactionsMounted) {
				this.interactionsMounted = !0, this.addWaypointDragging(), this.addAnnotationDragging(), this.addLineDragging();
				for (let e of this.options.contributions?.values() ?? []) this.mountContribution(e);
			}
			this.render();
		});
	}
	setDocument(e) {
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && Z(this.map, Ze).setData(jt())), this.document = cn(e, this.options), this.render();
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
			Z(this.map, H).setData(kt(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		for (let e of [
			vt,
			q,
			_t,
			yt,
			dt,
			ut,
			mt,
			ht,
			ft,
			pt
		]) this.map.setLayoutProperty(e, "visibility", t);
	}
	fitToRoute() {
		let e = Tt(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(Y(t));
		for (let t of e.slice(1)) n.extend(Y(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: Y(e),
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
		this.cancelPendingMapClicks();
		for (let e of [...this.contributionSessions.keys()].reverse()) this.removeContribution(e);
		this.unsubscribeContributions?.(), this.listeners.clear(), this.unsubscribeAssets?.(), this.unsubscribeMarkerKinds?.();
		try {
			this.map.remove();
		} catch {}
	}
	addRouteLayers() {
		let e = Et(this.document);
		tn({
			map: this.map,
			document: this.document,
			options: this.options,
			defaultTextFont: this.runtime.defaultTextFont,
			alternatives: this.alternatives,
			routeData: e,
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
		this.map.on("mouseenter", q, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", q, () => {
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
			let i = this.map.project(Y(this.waypointDragCoordinate));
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
			}, Z(this.map, K).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = () => {
			let e = this.draggedWaypointId, t = this.waypointDragCoordinate, n = this.waypointDragStart;
			e && t && n && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, Z(this.map, K).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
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
		this.map.on("mousedown", q, e), this.map.on("touchstart", q, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), Z(this.map, K).setData(this.waypointData());
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: K,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: K,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			dt,
			ft,
			pt,
			ct
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			dt,
			ft,
			pt
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", ct, (e) => {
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
			t.kind === "marker" ? Z(this.map, G).setData(It(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : Z(this.map, ot).setData(Lt(this.document, t, n));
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
			}, n && Z(this.map, Ze).setData(At(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", Z(this.map, Ze).setData(jt()), this.suppressClickUntil = Date.now() + 500;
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
		return Pt(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? Nt(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, q), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, "the-mapper-marker-overlap-assets") ?? this.featureAt(e, "the-mapper-marker-assets") ?? this.featureAt(e, "the-mapper-markers"), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, ct)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, rt), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Be), u = l?.properties?.alternativeId ?? l?.id;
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
			q,
			dt,
			ft,
			pt,
			ct
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = Vt(e, this.map.project(Y(i)), this.map.project(Y(a)));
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
				imageId: (e, t) => `${t === "direction" ? Ye : t === "pattern" ? Xe : gt}${e}`,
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
			gt,
			Ye,
			Xe
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render(!0);
	}
	setRendererImage(e) {
		for (let t of [
			gt,
			Ye,
			Xe
		]) {
			let n = `${t}${e.id}`;
			this.map.hasImage(n) && this.map.removeImage(n), this.map.addImage(n, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
	}
	renderAlternativeStyles() {
		for (let e of [...this.alternativeStyleResources].reverse()) this.map.getLayer(e) && this.map.removeLayer(e), this.map.getSource(e) && this.map.removeSource(e);
		let e = [];
		this.alternatives.forEach((t, n) => {
			let r = t.style;
			if (!r || !r.pattern?.id && !r.dash) return;
			let i = `${H}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				data: kt([t])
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
						"line-color": r.casingColor ?? "#ffffff",
						"line-width": a + 3,
						"line-opacity": o * .72,
						"line-dasharray": r.dash.map((e) => e * a / (a + 3))
					}
				}, ze), e.push(n), !r.pattern?.id) {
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
					}, ze), e.push(n);
				}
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
						"line-pattern": qt(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, ze), e.push(n);
			}
		}), this.alternativeStyleResources = e;
	}
	render(e = !1) {
		if (!this.ready) return;
		let t = this.renderedDocument, n = !t || t.segments !== this.document.segments;
		(n || t?.labels?.routeName !== this.document.labels?.routeName || Dt(t) !== Dt(this.document)) && Z(this.map, U).setData(Et(this.document)), n && Z(this.map, $e).setData(Mt(this.document)), (!t || t.sections !== this.document.sections || this.document.sections.length > 0) && (Z(this.map, tt).setData(Rt(this.document)), Z(this.map, ot).setData(Lt(this.document)));
		let r = !t || t.markers !== this.document.markers;
		(e || r || this.document.markers.length > 0) && Z(this.map, G).setData(It(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!t || t.waypoints !== this.document.waypoints || n) && Z(this.map, K).setData(this.waypointData()), this.renderedDocument = this.document, this.map.setPaintProperty(Ue, "line-color", this.document.style.color ?? "#285b4d");
		let i = this.document.style.gradientMode ?? "blend", a = this.document.style.colorBy === "elevation" || this.document.style.colorBy === "grade", o = a ? Ie(this.document, J(this.document.style) ?? Te, i === "bands" ? "bands" : "blend") : void 0, s = a ? void 0 : J(this.document.style), c = s && i === "ribbon" ? s : void 0;
		this.map.setPaintProperty(Ue, "line-gradient", o ?? (s && !c ? St(s, i === "bands" ? "bands" : "blend") : void 0)), this.map.setPaintProperty(He, "line-color", this.document.style.casingColor ?? this.options.routeAppearance?.casingColor ?? "#ffffff"), this.map.setPaintProperty(Ue, "line-opacity", c ? 0 : this.document.style.opacity ?? 1), this.map.setPaintProperty(We, "line-opacity", this.document.style.opacity ?? 1);
		let l = c ? Ct(c, this.document.style.width ?? 5) : this.document.style.width ?? 5;
		wt(this.map, c, l, this.document.style.opacity ?? 1);
		let u = this.document.style.dash, d = l + (this.options.routeAppearance?.casingWidth ?? 4), f = l + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(He, "line-dasharray", u?.map((e) => e * l / d) ?? [1, 0]), this.map.setPaintProperty(Ve, "line-dasharray", u?.map((e) => e * l / f) ?? [1, 0]), this.map.setPaintProperty(We, "line-dasharray", u ? [...u] : [1, 0]);
		let p = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(He, "line-opacity", p * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(Ve, "line-opacity", p * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(Ue, "line-width", l), this.map.setPaintProperty(We, "line-width", l), this.map.setPaintProperty(He, "line-width", l + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(Ve, "line-width", l + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(Ue, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let m = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(We, "visibility", m ? "visible" : "none"), m) {
			let e = qt(m);
			this.map.hasImage(e) && this.map.setPaintProperty(We, "line-pattern", e);
		}
		let h = this.document.style.direction;
		this.map.setLayoutProperty(W, "visibility", h?.enabled === !1 ? "none" : "visible");
		let g = Kt(h?.icon ?? "chevron");
		this.map.setLayoutProperty(W, "icon-image", this.map.hasImage(g) ? g : Kt("chevron")), this.map.setPaintProperty(W, "icon-color", h?.color ?? "#ffffff"), this.map.setPaintProperty(W, "icon-halo-color", h?.haloColor ?? "rgba(30,55,42,0.45)"), this.map.setPaintProperty(W, "icon-halo-width", h?.haloWidth ?? .4), this.map.setPaintProperty(W, "icon-opacity", h?.opacity ?? .95);
		let _ = Math.min(1.2, Math.max(1, l / 8));
		this.map.setLayoutProperty(W, "icon-size", h?.size ?? [
			"interpolate",
			["linear"],
			["zoom"],
			10,
			.7 * _,
			14,
			.9 * _,
			17,
			1.05 * _
		]), this.map.setLayoutProperty(W, "symbol-spacing", h?.spacing ?? 200);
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
function sn(e) {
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
function cn(e, t) {
	let n = t.sectionsVisible === !1 && e.sections.length ? {
		...e,
		sections: []
	} : e;
	return t.decorativePatterns === !1 ? sn(n) : n;
}
//#endregion
//#region web/mapper/upstream/packages/mapbox/src/mapbox-renderer.ts
var ln = {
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
}, un = class extends an {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: ln.standard,
			createMap: (t) => new N({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new de(),
			createBounds: (e) => new P(e, e)
		}, t);
	}
}, dn = {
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
function fn(e) {
	return [
		"paved",
		"rough",
		"paved_smooth",
		"paved_rough"
	].includes(e) ? dn.paved : [
		"gravel",
		"compacted",
		"dirt",
		"unpaved"
	].includes(e) ? dn.unpaved : dn.unknown;
}
function pn(e, t, n = {}) {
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
	for (let [t, n] of Object.entries(e.totals || {})) Number.isFinite(n) && n > 0 && (i[fn(t).key] += n);
	for (let [n, r] of Object.entries(dn)) {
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
var mn = /* @__PURE__ */ new WeakMap();
function hn(e) {
	let t = mn.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return mn.set(e.segments, a), a;
}
function gn(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === hn(e) ? n.report : void 0;
}
function _n(e, t) {
	if (!Array.isArray(t?.segments) || !t.segments.length || !Number.isFinite(t.totalMeters) || !(t.totalMeters > 0) || !(o(e) > 0)) return;
	let n = [];
	for (let e of t.segments) {
		let t = fn(e.kind).key, r = n.at(-1);
		r?.kind === t ? r.lengthMeters += e.lengthMeters : n.push({
			kind: t,
			lengthMeters: e.lengthMeters
		});
	}
	let r = 0;
	return n.flatMap((n, i) => {
		let a = S(e, Math.min(1, r / t.totalMeters));
		r += n.lengthMeters;
		let o = S(e, Math.min(1, r / t.totalMeters));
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
function vn(e) {
	let t = gn(e);
	return t && Tn(t), _n(e, t);
}
var Q = /* @__PURE__ */ new Map(), yn = /* @__PURE__ */ new Set(), bn = /* @__PURE__ */ new WeakMap(), xn = 0, Sn = /* @__PURE__ */ new Set([
	"paved",
	"rough",
	"gravel",
	"compacted",
	"dirt",
	"unpaved",
	"unknown"
]);
function Cn(e) {
	return `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)}`;
}
function wn(e) {
	return Array.isArray(e) && e.length === 2 && Number.isFinite(e[0]) && Number.isFinite(e[1]) && Math.abs(e[0]) <= 180 && Math.abs(e[1]) <= 90;
}
function Tn(e) {
	if (e?.provider !== "brouter-osm" || !Array.isArray(e.segments) || e.segments.length > 1e3 || !Number.isFinite(Date.parse(e.checkedAt))) return;
	let t = 0;
	for (let n of e.segments) if (!Sn.has(n?.kind) || !Array.isArray(n.geometry) || n.geometry.length < 2 || (t += n.geometry.length, t > 12e3 || !n.geometry.every(wn))) return;
	let n = `${e.geometryHash}:${e.checkedAt}`;
	if (!yn.has(n)) {
		yn.add(n), yn.size > 64 && yn.delete(yn.values().next().value);
		for (let t of e.segments) for (let n = 1; n < t.geometry.length; n++) {
			let r = t.geometry[n - 1], i = t.geometry[n], a = Cn({
				longitude: r[0],
				latitude: r[1]
			}), o = Cn({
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
		xn++;
	}
}
function En(t) {
	let n = t.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t));
	if (n.length < 2 || !Q.size) return;
	let r = [], i = {}, a = 0, o = 0, s = !0, c = (/* @__PURE__ */ new Date()).toISOString();
	for (let t = 1; t < n.length; t++) {
		let l = n[t - 1], u = n[t], d = e(l, u);
		if (d <= 0) continue;
		let f = Q.get(`${Cn(l)}:${Cn(u)}`), p = f && Date.parse(f.checkedAt) > Date.now() - 864e5, m = p ? f.kind : "unknown";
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
function Dn(e) {
	let t = gn(e);
	t && Tn(t);
	let n = bn.get(e.segments);
	if (n?.revision === xn) return n.value;
	let r = En(e);
	return bn.set(e.segments, {
		revision: xn,
		value: r
	}), r;
}
function On(e) {
	let t = Dn(e);
	return t && _n(e, t.report);
}
async function kn(e, t) {
	let n = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t)).map((e) => `${Cn(e)};`).join(""), r = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n));
	return {
		...t,
		geometryHash: Array.from(new Uint8Array(r), (e) => e.toString(16).padStart(2, "0")).join("")
	};
}
function An(e) {
	return e.data?.unpaved === !0 || fn(String(e.value)).key === "unpaved";
}
//#endregion
//#region web/mapper/visuals/terrain-sampling.ts
async function jn(e, t, n = {}) {
	let r = t.map(R);
	if (r.length < 2 || r.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
	if (me(t)) return {
		points: r,
		elevationGain: Mn(r)
	};
	let i = n.signal, a = Math.max(1, Math.ceil((r.length - 1) / 511)), o = [];
	for (let e = 0; e < r.length; e += a) o.push(e);
	o.at(-1) !== r.length - 1 && o.push(r.length - 1);
	let s = [0];
	for (let e = 1; e < r.length; e++) s.push(s[e - 1] + z(r[e - 1], r[e]));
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
					elevationGain: Mn(e)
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
function Mn(e) {
	let t = 0, n = e[0]?.elevation || 0;
	for (let r = 1; r < e.length; r++) {
		let i = e[r].elevation - n;
		i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
	}
	return Math.round(t);
}
//#endregion
//#region web/mapper/route-document.ts
var Nn = () => crypto.randomUUID(), Pn = (e) => "lng" in e, Fn = (e) => Pn(e) ? y(e.lng, e.lat) : y(e[0], e[1]), In = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function Ln(e) {
	let t = e?.appearance || {};
	return {
		color: t.color || "#285b4d",
		width: t.width || 6,
		direction: {
			enabled: t.directionIcon !== "none",
			...t.directionIcon && t.directionIcon !== "chevron" && t.directionIcon !== "none" ? { icon: t.directionIcon } : {}
		},
		...t.pattern === "dashed" ? { dash: [2, 2] } : t.pattern === "dotted" ? { dash: [.25, 1.5] } : {}
	};
}
function Rn(t, n) {
	let r = {
		...v({
			id: n,
			name: t.Name || "Untitled route"
		}),
		style: Ln(t.Annotations)
	}, a = (t.Geometry || []).map((e) => ({
		coordinate: Fn(e),
		elevation: Pn(e) ? e.elevation : e[2]
	}));
	if (a.length < 2) return r;
	let s = t.Waypoints || [];
	if (s.length < 2) {
		let e = Math.max(1, Math.ceil(a.length / 49));
		s = a.filter((t, n) => n % e === 0 || n === a.length - 1).map((e) => In(e.coordinate));
	}
	let c = Fn(s[0]), l = Fn(s.at(-1)), u = s.length > 2 && e(c, l) < 1;
	r.closed = u || (t.Annotations?.laps ?? 0) > 1 && e(a[0].coordinate, a.at(-1).coordinate) <= 20, u && (s = s.slice(0, -1)), r.waypoints = s.map((e) => ({
		id: Nn(),
		coordinate: Fn(e)
	}));
	let d = 0, f = [];
	r.segments = f;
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
		f.push({
			id: Nn(),
			startWaypointId: r.waypoints[t - 1].id,
			endWaypointId: r.waypoints[t % r.waypoints.length].id,
			geometry: s,
			distanceMeters: i(s),
			source: { providerId: "saved" },
			...o.every((e) => Number.isFinite(e.elevation)) ? { elevations: o.map((e) => e.elevation) } : {}
		}), d = n;
	}
	let p = t.Annotations || {}, m = o(r);
	return r.annotationTypes = (p.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (p.sections || []).flatMap((e) => {
		let t = S(r, e.startM / m), n = S(r, e.endM / m);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (p.markers || []).flatMap((e) => {
		let t = S(r, e.distanceM / m);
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
	}), p.surface && (r.extensions = { "retki.surfaces": { primary: {
		geometry: hn(r),
		report: p.surface
	} } }), p.laps && p.laps > 1 && (r.extensions = {
		...r.extensions,
		"retki.circuit": { primary: p.laps }
	}), p.circuits?.length && (r.extensions = {
		...r.extensions,
		"retki.circuitSections": { primary: p.circuits.flatMap((e) => {
			let t = S(r, e.startOffset), n = S(r, e.endOffset);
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
function zn(e, t = e?.ID || "new") {
	return e?.Variants?.mapperDocument ? Un(Hn(e.Variants.mapperDocument)) : Rn(e || {}, t);
}
function Bn(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => In(n, e.elevations?.[r + +!!t])));
}
function Vn(e) {
	return !e.variants?.length || !e.variantNetwork ? e : {
		...e,
		waypoints: [],
		segments: [],
		sections: [],
		markers: []
	};
}
function Hn(e) {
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
			color: t.style?.color ?? t.color ?? e.style.color ?? "#285b4d"
		}
	};
}
function Un(e) {
	let t = (e) => e?.icon === "chevron" && e.size === .95 && e.spacing === 160, n = (e) => {
		if (!t(e.direction)) return e;
		let { icon: n, size: r, spacing: i, ...a } = e.direction;
		return {
			...e,
			direction: a
		};
	}, r = n(e.style), i = e.variants?.map((e) => e.style && t(e.style.direction) ? {
		...e,
		style: n(e.style)
	} : e);
	return r === e.style && i?.every((t, n) => t === e.variants[n]) !== !1 ? e : {
		...e,
		style: r,
		...i ? { variants: i } : {}
	};
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function Wn(e, t, n) {
	let r = await jn(e, Bn(t), { signal: n });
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
function Gn(e, t, n) {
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
		let g = h.offset + ge(h.points, {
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
function Kn(e, t, n) {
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
function qn(e, t, n) {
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
				let i = Kn(e, n.startM, n.endM), a = e.at((n.startM + n.endM) / 2).point, o = {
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
function Jn(e) {
	return e.replace(/^(?:[A-Z]\s*·\s*)+/, "").trim() || "Route option";
}
function Yn(e, t) {
	let n = Jn(e).slice(0, 85), r = `${n} copy`, i = 2;
	for (; t.some((e) => Jn(e.name) === r);) r = `${n} copy ${i++}`;
	return r;
}
//#endregion
//#region web/mapper/surface-overlays.ts
function Xn(e, t) {
	let n = e.style.width ?? 5, r = Math.max(5, n);
	return tr(e, t).flatMap((t) => {
		let n = nr(e, t), i = ir();
		return n ? [{
			id: `surface:${t.id}`,
			geometry: n,
			interactive: !1,
			placement: "above-route",
			color: i.color,
			decoration: i.decoration,
			decorationColor: i.decorationColor,
			opacity: 1,
			width: r
		}] : [];
	});
}
var Zn = 200, Qn = 50, $n = 30, er = .01;
function tr(t, n) {
	let r = /* @__PURE__ */ new Map(), a = 0, o, s = [];
	for (let n of t.segments) {
		let t = n.geometry.coordinates[0];
		o && t && e(o, t) > 1 && s.push(a), o = n.geometry.coordinates.at(-1);
		let c = i(n.geometry);
		r.set(n.id, {
			start: a,
			length: c
		}), a += c;
	}
	let c = (e, t) => !s.some((n) => n >= e - er && n <= t + er), l = [];
	for (let e of n) {
		let t = r.get(e.start.segmentId), n = r.get(e.end.segmentId);
		t && n && l.push({
			fact: e,
			start: t.start + t.length * e.start.offset,
			end: n.start + n.length * e.end.offset,
			kind: An(e) ? "unpaved" : fn(String(e.value)).key
		});
	}
	l.sort((e, t) => e.start - t.start || e.end - t.end);
	let u = (e, t) => ({
		...e,
		end: t.end,
		fact: {
			...e.fact,
			end: t.fact.end
		}
	}), d = [];
	for (let e of l) {
		if (e.kind !== "unpaved") continue;
		let t = d.at(-1);
		t && e.start <= t.end + er && c(t.end, e.start) ? e.end > t.end && (d[d.length - 1] = u(t, e)) : d.push(e);
	}
	let f = (e, t) => l.some((n) => n.kind === "paved" && n.start < t - er && n.end > e + er), p = [];
	for (let e of d) {
		let t = p.at(-1), n = t ? e.start - t.end : Infinity, r = t ? Math.min(t.end - t.start, e.end - e.start) : 0, i = t && f(t.end, e.start) ? Qn : Zn;
		t && r >= $n && n <= Math.min(i, r) && c(t.end, e.start) ? p[p.length - 1] = u(t, e) : p.push(e);
	}
	return p.map((e) => e.fact);
}
function nr(e, t) {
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
function rr(e) {
	return [...new Set(e.filter(An).map(({ value: e }) => fn(String(e)).key))].map((e) => {
		let t = ir();
		return {
			id: `surface:${e}`,
			label: fn(e).label,
			color: t.color,
			decoration: t.decoration,
			description: "Known unpaved surfaces. The route color does not imply pavement; missing surface tags remain unknown. Short gaps may be joined visually without changing surface totals."
		};
	});
}
function ir() {
	return {
		color: "#9a6700",
		decorationColor: "#fff6df",
		decoration: "dotted"
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var ar = class {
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
}, or = (e) => e.style.colorBy === "elevation" || e.style.colorBy === "grade";
function sr(e) {
	let t = /* @__PURE__ */ new Set([...e.sections.map(({ annotationTypeId: e }) => e), ...e.markers.map(({ annotationTypeId: e }) => e)]), n = e.annotationTypes.filter(({ id: e }) => t.has(e)).map(({ id: e, label: t, color: n, icon: r }) => ({
		id: `type:${e}`,
		label: t,
		color: n,
		...r ? { icon: r } : {}
	}));
	if (or(e)) {
		let t = J(e.style) ?? Te, r = Me(e);
		r && (n.push({
			id: "elevation:low",
			label: `Lowest ${Math.round(r.min)} m`,
			color: t[0]
		}), n.push({
			id: "elevation:high",
			label: `Highest ${Math.round(r.max)} m`,
			color: t.at(-1)
		}));
	}
	for (let t of e.sections) !t.annotationTypeId && t.name && n.push({
		id: `section:${t.id}`,
		label: t.name,
		color: t.style?.color ?? e.style.color ?? "#2563eb"
	});
	return n;
}
function cr(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n >= 0 ? Jn(t[n].name || e.name) : e.name;
}
function lr(e) {
	let t = e.style.color ?? "#285b4d";
	if (or(e)) return `linear-gradient(90deg, ${(J(e.style) ?? Te).join(", ")})`;
	let n = J(e.style);
	if (!n) return t;
	let r = e.style.gradientMode ?? "blend";
	if (r === "blend") return `linear-gradient(90deg, ${n.join(", ")})`;
	let i = n.map((e, t) => `${e} ${t / n.length * 100}% ${(t + 1) / n.length * 100}%`);
	return `linear-gradient(${r === "ribbon" ? "180deg" : "90deg"}, ${i.join(", ")})`;
}
var ur = new ar([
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
//#region web/mapper/feature-flags.ts
function dr(e) {
	let t = e.getElementById("route-feature-flags")?.textContent, n = t ? JSON.parse(t) : null;
	return Object.freeze({
		crits: n?.crits === !0,
		sections: n?.sections === !0,
		surfaces: n?.surfaces === !0
	});
}
//#endregion
//#region web/mapper/route-renderer.ts
function fr(e) {
	return new un({
		decorativePatterns: !1,
		style: ln.outdoors,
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
export { D as $, J as A, fe as B, _n as C, gn as D, vn as E, Se as F, M as G, P as H, _e as I, E as J, ce as K, L, Te as M, Me as N, pn as O, we as P, A as Q, I as R, Tn as S, Dn as T, le as U, F as V, ue as W, re as X, j as Y, k as Z, Bn as _, cr as a, x as at, hn as b, Xn as c, v as ct, qn as d, c as dt, oe as et, Kn as f, p as ft, zn as g, Vn as h, sr as i, b as it, W as j, ln as k, Yn as l, _ as lt, Wn as m, h as mt, dr as n, T as nt, lr as o, S as ot, Gn as p, m as pt, te as q, ur as r, w as rt, rr as s, y as st, fr as t, ae as tt, Jn as u, g as ut, Rn as v, On as w, kn as x, In as y, pe as z };

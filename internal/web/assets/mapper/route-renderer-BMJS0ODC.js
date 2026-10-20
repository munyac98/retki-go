import { a as e, c as t, i as n, n as r, o as i, r as a, s as o } from "./src-DXkpWk1i.js";
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function s({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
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
function c(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function l(t, n) {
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
function u(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = p(n), a = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (a !== -1 && r !== 0) return (p(n.slice(0, a)) + (n[a] ?? 0) * f(t.offset)) / r;
}
function d(e, t) {
	let n = e.segments.map(({ geometry: e }) => i(e)), r = p(n);
	if (r === 0) return;
	let a = r * f(t), o = 0;
	for (let [t, r] of e.segments.entries()) {
		let i = n[t] ?? 0;
		if (o + i >= a || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: i === 0 ? 0 : (a - o) / i
		};
		o += i;
	}
}
function f(e) {
	return Math.max(0, Math.min(1, e));
}
function p(e) {
	return e.reduce((e, t) => e + t, 0);
}
var m = 2e5, h = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 50;
function g(e, t = e.activeVariantId) {
	let n = e.extensions?.["retki.circuit"], r = t;
	for (let t = 0; r && t < 12; t++) {
		let t = n?.[r];
		if (h(t)) return t;
		r = e.variants?.find((e) => e.id === r)?.sourceVariantId;
	}
	return h(n?.primary) ? n.primary : 1;
}
function _(e) {
	return e.closed ? g(e) : 1;
}
function v(n) {
	let r = _(n), i = n.segments[0], a = n.segments.at(-1), s = i?.geometry.coordinates[0], c = a?.geometry.coordinates.at(-1), l = t(n), u = s && c ? e(s, c) : 0, d = l && i?.elevations && a?.elevations ? Math.max(0, i.elevations[0] - a.elevations.at(-1)) : 0;
	return {
		laps: r,
		distance: o(n) * r + u * (r - 1),
		gain: l ? l.gainMeters * r + d * (r - 1) : void 0
	};
}
//#endregion
//#region internal/web/assets/route-visuals.js
(() => {
	function e(e) {
		return Array.isArray(e) ? {
			lng: Number(e[0]),
			lat: Number(e[1]),
			elevation: e[2] == null ? null : Number(e[2])
		} : {
			lng: Number(e.lng),
			lat: Number(e.lat),
			elevation: e.elevation == null ? null : Number(e.elevation)
		};
	}
	function t(t) {
		return t.length >= 2 && t.map(e).every((e) => Number.isFinite(e.elevation));
	}
	function n(e, t) {
		let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
		return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}
	let r = /* @__PURE__ */ new WeakMap();
	function i(t) {
		if (r.has(t)) return r.get(t);
		let i = t.map(e);
		if (i.length < 2 || i.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat) || !Number.isFinite(e.elevation))) return null;
		let a = 0, o = 0, s = 0, c = i.map((e, t) => {
			if (t) {
				a += n(i[t - 1], e);
				let r = e.elevation - i[t - 1].elevation;
				o += Math.max(r, 0), s += Math.max(-r, 0);
			}
			return {
				distance: a,
				elevation: e.elevation,
				ascent: o,
				descent: s
			};
		});
		if (a < 1) return null;
		let l = (e) => {
			let t = 0, n = c.length - 1;
			for (; t < n;) {
				let r = t + n >>> 1;
				c[r].distance < e ? t = r + 1 : n = r;
			}
			return t;
		}, u = (e) => {
			let t = Math.max(0, Math.min(a, e)), n = l(t), r = Math.max(0, n - 1), o = c[n].distance - c[r].distance, s = o > 0 ? (t - c[r].distance) / o : 0, u = (e) => c[r][e] + (c[n][e] - c[r][e]) * s;
			return {
				distance: t,
				elevation: u("elevation"),
				ascent: u("ascent"),
				descent: u("descent"),
				index: n,
				point: {
					lng: i[r].lng + (i[n].lng - i[r].lng) * s,
					lat: i[r].lat + (i[n].lat - i[r].lat) * s
				}
			};
		}, d = (e, t) => {
			if (!Number.isFinite(e) || !Number.isFinite(t) || t <= e || e < 0 || t > a + .5) return null;
			let n = u(e), r = u(t), i = r.distance - n.distance;
			return i < 1 ? null : {
				startM: n.distance,
				endM: r.distance,
				distanceM: i,
				ascentM: Math.max(0, r.ascent - n.ascent),
				descentM: Math.max(0, r.descent - n.descent),
				netM: r.elevation - n.elevation,
				grade: (r.elevation - n.elevation) / i * 100
			};
		}, f = (e) => {
			let t = Math.max(0, e - 100), n = Math.min(a, e + 100);
			return n - t >= 50 ? (u(n).elevation - u(t).elevation) / (n - t) * 100 : null;
		}, p = Math.max(25, a / 6e3), m = /* @__PURE__ */ new Map(), h = (e) => {
			if (m.has(e)) return m.get(e);
			let t = u(e), n = [
				u(e - p).elevation,
				t.elevation,
				u(e + p).elevation
			].sort((e, t) => e - t), r = {
				...t,
				elevation: Math.abs(t.elevation - n[1]) > 8 ? n[1] : t.elevation
			};
			return m.set(e, r), r;
		}, g = (e, t) => {
			let n = e.endM - 100, r = -Infinity, i = (e) => {
				let n = (h(e + 100).elevation - h(e).elevation) / 100 * 100;
				n * t > r && (r = n * t);
			};
			for (let t = e.startM; t < n; t += p) i(t);
			return i(n), {
				maxGrade: r * t,
				maxGradeWindowM: 100
			};
		}, _ = (e) => {
			let t = [], n = (t) => {
				let n = h(t);
				return {
					...n,
					elevation: n.elevation * e
				};
			}, r = n(0), i = r, o = !1, s = () => {
				if (!o) return;
				let a = d(r.distance, i.distance);
				if (a && a.grade * e < 3 - 1e-6) {
					let t = [], n = [];
					for (let e = r.distance; e < i.distance; e += p) t.push(u(e));
					t.push(u(i.distance));
					let o = t.map((t) => t.elevation * e - .03 * (t.distance - r.distance));
					for (let e = 0; e < t.length; e++) (!n.length || o[e] < o[n.at(-1)]) && n.push(e);
					a = null;
					for (let e = t.length - 1; e >= 0; e--) for (; n.length && o[e] >= o[n.at(-1)] - 1e-8;) {
						let r = n.pop(), i = t[e].distance - t[r].distance;
						i >= 1e3 - 1e-6 && (!a || i > a.distanceM) && (a = d(t[r].distance, t[e].distance));
					}
				}
				a && a.distanceM >= 1e3 - 1e-6 && a.grade * e >= 3 - 1e-6 && n(a.endM).elevation - n(a.startM).elevation >= 15 - 1e-6 && t.push({
					...a,
					...g(a, e),
					gainM: Math.max(0, a.netM),
					lossM: Math.max(0, -a.netM)
				});
			};
			for (let e = p; e < a + p; e += p) {
				let t = n(Math.min(a, e)), c = t.elevation - r.elevation, l = t.distance - r.distance;
				if (!o && c >= 3 && c / l >= .01 && (o = !0), t.elevation < r.elevation - .1 || !o && (c <= .5 || l >= 100 && c / l < .01) ? (s(), r = t, i = t, o = !1) : t.elevation > i.elevation + .1 ? i = t : (i.elevation - t.elevation >= Math.max(8, Math.min(15, (i.elevation - r.elevation) * .15)) || t.distance - i.distance >= 500) && (s(), r = t, i = t, o = !1), e >= a) break;
			}
			return s(), t;
		}, v = _(1), y = _(-1), b = {
			points: i,
			samples: c,
			total: a,
			ascent: o,
			descent: s,
			at: u,
			range: d,
			gradeAt: f,
			climbs: v,
			descents: y,
			sampleStepM: p
		};
		return r.set(t, b), b;
	}
	let a = /* @__PURE__ */ new WeakMap(), o = 0, s = /* @__PURE__ */ new WeakMap();
	function c(e, t, n = !0, r = null, c = {}) {
		if (!e) return;
		a.get(e)?.();
		let l = n ? i(t) : null;
		if (!l) {
			e.hidden = !0, e.replaceChildren();
			return;
		}
		let { samples: u, total: d } = l, f = s.get(e), p = f?.points === t ? [...f.view] : [0, d], m = p[0], h = !1, g = !1, _ = null, v = null, y = f?.points === t && !!f.grades, b = 0, x = 0, ee = 0, te = 0, S = 0, C = 0, w = 0, ne = 1, T = (e, t = {}) => {
			let n = document.createElementNS("http://www.w3.org/2000/svg", e);
			for (let [e, r] of Object.entries(t)) n.setAttribute(e, String(r));
			return n;
		}, E = T("svg", { "aria-hidden": "true" }), re = `elevation-fill-${++o}`, D = T("defs"), ie = T("linearGradient", {
			id: re,
			x1: 0,
			y1: 0,
			x2: 0,
			y2: 1
		});
		ie.append(T("stop", {
			offset: "0%",
			"stop-color": "#40947c",
			"stop-opacity": .28
		}), T("stop", {
			offset: "100%",
			"stop-color": "#40947c",
			"stop-opacity": .025
		})), D.append(ie);
		let O = T("g", { class: "elevation-profile__grid" }), k = T("path", {
			class: "elevation-profile__fill",
			fill: `url(#${re})`
		}), A = T("path", { class: "elevation-profile__line" }), j = T("g", { class: "elevation-profile__grades" }), M = T("line", {
			class: "elevation-profile__cursor",
			visibility: "hidden"
		}), ae = T("circle", {
			class: "elevation-profile__cursor-point",
			r: 4.5,
			visibility: "hidden"
		}), N = T("rect", {
			class: "elevation-profile__selection",
			visibility: "hidden",
			fill: "#0f766e",
			"fill-opacity": .15
		});
		E.append(D, O, k, N, A, j, M, ae);
		let oe = document.createElement("div");
		oe.className = "elevation-profile__header";
		let P = document.createElement("span");
		P.className = "elevation-profile__title", P.textContent = c.laps > 1 ? `Elevation · one of ${c.laps} laps` : "Elevation";
		let F = document.createElement("div");
		F.className = "elevation-profile__actions";
		let I = document.createElement("span");
		I.className = "elevation-profile__totals";
		let L = (e, t, n, r) => {
			let i = document.createElement("button");
			i.type = "button", i.className = "elevation-profile__action", i.setAttribute("aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
			let a = document.createElement("span");
			return a.textContent = t, i.append(a), i.addEventListener("click", r), F.append(i), i;
		}, R = L("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
			g = !g, R.setAttribute("aria-pressed", String(g)), R.title = g ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", E.style.touchAction = g ? "none" : "pan-y", E.style.cursor = g ? "zoom-in" : "crosshair";
		});
		R.setAttribute("aria-pressed", "false"), R.disabled = !!c.onSelectRange;
		let se = L("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => K(0, d));
		if (se.hidden = p[0] === 0 && p[1] === d, c.onToggleSelection && L("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", c.onToggleSelection).setAttribute("aria-pressed", String(!!c.onSelectRange)), c.onManageSections && L(c.sectionCount == null ? "Manage sections" : "Show sections", c.sectionCount == null ? "Sections" : `Sections ${c.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", c.onManageSections).setAttribute("aria-pressed", String(!!c.sectionsOpen)), c.onToggleMapClimbs) {
			let e = L("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", c.onToggleMapClimbs);
			e.setAttribute("aria-pressed", String(!!c.mapClimbsVisible)), e.disabled = l.climbs.length === 0, e.title = l.climbs.length ? c.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
		}
		if (c.onToggleClimbs && L("Inspect climbs", `Climbs ${l.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", c.onToggleClimbs).setAttribute("aria-pressed", String(!!c.climbsOpen)), c.onToggleMapDescents) {
			let e = L("Show descents on map", "Map descents", "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", c.onToggleMapDescents);
			e.setAttribute("aria-pressed", String(!!c.mapDescentsVisible)), e.disabled = l.descents.length === 0;
		}
		c.onToggleDescents && L("Inspect descents", `Descents ${l.descents.length}`, "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", c.onToggleDescents).setAttribute("aria-pressed", String(!!c.descentsOpen));
		let z = document.createElement("div");
		z.className = "elevation-profile__grade-legend";
		let ce = [
			{
				color: "#477aa8",
				label: "↓ <−3%",
				detail: "Downhill: below −3%"
			},
			{
				color: "#347b65",
				label: "−3–3%",
				detail: "Gentle: −3% to below 3%"
			},
			{
				color: "#a97521",
				label: "3–6%",
				detail: "Uphill: 3% to below 6%"
			},
			{
				color: "#b64f48",
				label: "↑ ≥6%",
				detail: "Steep uphill: 6% or more"
			}
		];
		for (let e of ce) {
			let t = document.createElement("span"), n = document.createElement("i");
			n.style.backgroundColor = e.color, n.setAttribute("aria-hidden", "true"), t.title = e.detail, t.setAttribute("aria-label", e.detail), t.append(n, document.createTextNode(e.label)), z.append(t);
		}
		let B = L("Color elevation by grade", "Grade", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
			y = !y, s.set(e, {
				points: t,
				view: p,
				grades: y
			}), le();
		});
		B.setAttribute("aria-pressed", String(y)), B.disabled = d < 50, d < 50 && (B.title = "Grade coloring needs at least 50 metres of elevation data."), oe.append(P, F, I);
		let V = document.createElement("span");
		V.className = "elevation-profile__detail", V.hidden = !0, e.replaceChildren(oe, z, E, V), e.setAttribute("role", "region"), e.setAttribute("aria-label", `Elevation profile over ${(d / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), e.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
		let H = (e) => ({
			x: 48 + (e.distance - p[0]) / (p[1] - p[0]) * (S - 48),
			y: C - (e.elevation - w) / (ne - w) * (C - 8)
		});
		function U() {
			h = !1, M.setAttribute("visibility", "hidden"), ae.setAttribute("visibility", "hidden"), V.hidden = !0, r?.(null);
		}
		function W(e, t = !0) {
			m = Math.max(p[0], Math.min(p[1], e)), h = !0;
			let n = l.at(m), i = H(n), a = l.gradeAt(m);
			M.setAttribute("x1", i.x), M.setAttribute("x2", i.x), ae.setAttribute("cx", i.x), ae.setAttribute("cy", i.y), M.setAttribute("visibility", "visible"), ae.setAttribute("visibility", "visible");
			let o = a === null ? "" : ` · ~${a >= 0 ? "+" : ""}${a.toFixed(1)}% grade`;
			V.textContent = `${Number((n.distance / 1e3).toFixed(2))} km · ${Math.round(n.elevation)} m${o}`, V.hidden = !1;
			let s = V.offsetWidth / 2 + 8;
			V.style.left = `${ee + Math.max(s, Math.min(b - s, i.x))}px`;
			let c = te + i.y - V.offsetHeight - 12;
			V.style.top = `${c >= te - 2 ? c : te + i.y + 12}px`, t && r?.({
				...n.point,
				elevation: n.elevation
			});
		}
		function G(e, t) {
			v = [e, t];
			let n = Math.max(p[0], Math.min(e, t) * d), r = Math.min(p[1], Math.max(e, t) * d);
			r <= n ? N.setAttribute("visibility", "hidden") : (N.setAttribute("x", H({
				distance: n,
				elevation: w
			}).x), N.setAttribute("width", (r - n) / (p[1] - p[0]) * (S - 48)), N.setAttribute("y", 8), N.setAttribute("height", C - 8), N.setAttribute("visibility", "visible"));
		}
		function le() {
			e.classList.toggle("is-grade", y), z.hidden = !y, B.setAttribute("aria-pressed", String(y));
			let t = E.getBoundingClientRect();
			if (!t.width || !t.height) return;
			b = t.width, x = t.height;
			let n = e.getBoundingClientRect();
			ee = t.left - n.left, te = t.top - n.top, S = b - 16, C = x - 22;
			let r = [
				l.at(p[0]),
				...u.filter((e) => e.distance > p[0] && e.distance < p[1]),
				l.at(p[1])
			], i = Infinity, a = -Infinity;
			for (let e of r) i = Math.min(i, e.elevation), a = Math.max(a, e.elevation);
			let o = Math.max(a - i, 10);
			w = i - o * .08, ne = a + o * .12;
			let s = l.range(...p);
			I.innerHTML = `<span title="${p[0] || p[1] < d ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(s.ascentM)} m</span><span title="${p[0] || p[1] < d ? "Visible range descent" : "Total descent"}">↓ ${Math.round(s.descentM)} m</span>`, E.setAttribute("viewBox", `0 0 ${b} ${x}`), O.replaceChildren();
			for (let e = 0; e < 3; e++) {
				let t = i + (a - i) * e / 2, n = H({
					distance: p[0],
					elevation: t
				}).y;
				if (O.append(T("line", {
					x1: 48,
					x2: S,
					y1: n,
					y2: n
				})), e === 0 || a - i >= 4) {
					let e = T("text", {
						x: 39,
						y: n + 3,
						"text-anchor": "end"
					});
					e.textContent = `${Math.round(t)} m`, O.append(e);
				}
			}
			let c = b < 500 ? 2 : 5;
			for (let e = 0; e <= c; e++) {
				let t = T("text", {
					x: 48 + e / c * (S - 48),
					y: x - 4,
					"text-anchor": e === 0 ? "start" : e === c ? "end" : "middle"
				});
				t.textContent = `${Number(((p[0] + (p[1] - p[0]) * e / c) / 1e3).toFixed(2))} km`, O.append(t);
			}
			let f = r;
			if (r.length > b * 2) {
				let e = /* @__PURE__ */ new Map();
				r.forEach((t, n) => {
					let i = Math.floor(H(t).x), a = e.get(i);
					a ? (t.elevation < r[a[0]].elevation && (a[0] = n), t.elevation > r[a[1]].elevation && (a[1] = n)) : e.set(i, [n, n]);
				}), f = [.../* @__PURE__ */ new Set([
					0,
					...[...e.values()].flat(),
					r.length - 1
				])].sort((e, t) => e - t).map((e) => r[e]);
			}
			let g = f.map((e, t) => {
				let n = H(e);
				return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
			}).join(" ");
			if (A.style.display = y ? "none" : "", j.replaceChildren(), y) {
				let e = ce.map(() => []);
				for (let t = 1; t < f.length; t++) {
					let n = f[t - 1], r = f[t], i = Math.round((l.gradeAt((n.distance + r.distance) / 2) ?? 0) * 10) / 10, a = i < -3 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3, o = H(n), s = H(r);
					e[a].push(`M${o.x.toFixed(1)},${o.y.toFixed(1)} L${s.x.toFixed(1)},${s.y.toFixed(1)}`);
				}
				e.forEach((e, t) => {
					e.length && j.append(T("path", {
						d: e.join(" "),
						fill: "none",
						stroke: ce[t].color,
						"stroke-width": 2,
						"stroke-linecap": "round",
						"vector-effect": "non-scaling-stroke"
					}));
				});
			}
			A.setAttribute("d", g), k.setAttribute("d", `${g} L${S},${C} L48,${C} Z`), M.setAttribute("y1", 8), M.setAttribute("y2", C), h && W(m, !1), v && G(...v);
		}
		function K(n, r) {
			let i = Math.max(0, Math.min(d, n)), a = Math.max(0, Math.min(d, r));
			a - i < Math.min(25, d) || (p = [i, a], s.set(e, {
				points: t,
				view: p,
				grades: y
			}), g = !1, R.setAttribute("aria-pressed", "false"), R.title = "Zoom profile", E.style.touchAction = c.onSelectRange ? "none" : "pan-y", E.style.cursor = "crosshair", se.hidden = i === 0 && a === d, U(), le());
		}
		let ue = (e) => {
			let t = Math.max(0, Math.min(1, (e.clientX - E.getBoundingClientRect().left - 48) / (S - 48)));
			return (p[0] + t * (p[1] - p[0])) / d;
		}, de = (e) => {
			W(ue(e) * d), (c.onSelectRange || g) && e.button === 0 && (_ = {
				start: ue(e),
				x: e.clientX,
				id: e.pointerId,
				zoom: g
			}, E.setPointerCapture(e.pointerId));
		}, fe = (e) => {
			W(ue(e) * d), _ && G(_.start, ue(e));
		}, pe = (e) => {
			if (!_) return;
			let { start: t, x: n, zoom: r } = _, i = ue(e);
			_ = null, E.hasPointerCapture(e.pointerId) && E.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(i - t) * d >= (r ? 25 : 1) ? r ? (v = null, N.setAttribute("visibility", "hidden"), K(Math.min(t, i) * d, Math.max(t, i) * d)) : c.onSelectRange(Math.min(t, i), Math.max(t, i)) : (v = null, N.setAttribute("visibility", "hidden"));
		}, me = () => {
			_ && E.hasPointerCapture(_.id) && E.releasePointerCapture(_.id), _ = null, v = null, N.setAttribute("visibility", "hidden"), U();
		}, he = () => W(m), ge = (t) => {
			if (t.target === e) {
				if (t.key === "Escape") me(), g = !1, R.setAttribute("aria-pressed", "false"), E.style.touchAction = c.onSelectRange ? "none" : "pan-y", E.style.cursor = "crosshair";
				else if ([
					"ArrowLeft",
					"ArrowRight",
					"Home",
					"End"
				].includes(t.key)) t.preventDefault(), W(t.key === "Home" ? p[0] : t.key === "End" ? p[1] : m + (t.key === "ArrowRight" ? 1 : -1) * (p[1] - p[0]) / 100);
				else if ([
					"+",
					"=",
					"-"
				].includes(t.key)) {
					t.preventDefault();
					let e = Math.min(d, Math.max(25, (p[1] - p[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(d - e, m - e / 2));
					K(n, n + e);
				}
			}
		};
		c.onSelectRange && (E.style.touchAction = "none", E.style.cursor = "crosshair"), E.addEventListener("pointermove", fe), E.addEventListener("pointerdown", de), E.addEventListener("pointerup", pe), E.addEventListener("pointerleave", () => {
			_ || U();
		}), E.addEventListener("pointercancel", me), e.addEventListener("focus", he), e.addEventListener("blur", U), e.addEventListener("keydown", ge), e.classList.toggle("is-grade", y), z.hidden = !y;
		let q = new ResizeObserver(le);
		return q.observe(E), le(), a.set(e, () => {
			me(), q.disconnect(), e.removeEventListener("focus", he), e.removeEventListener("blur", U), e.removeEventListener("keydown", ge), a.delete(e);
		}), {
			setSelection(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? G(e, t) : (v = null, N.setAttribute("visibility", "hidden"));
			},
			zoomTo(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && K(e * d, t * d);
			},
			getViewport() {
				return [p[0] / d, p[1] / d];
			},
			focusDistance(e) {
				return !Number.isFinite(e) || e < p[0] || e > p[1] ? (U(), !1) : (W(e), !0);
			},
			clearHover() {
				U();
			}
		};
	}
	async function l(r, i, a = {}) {
		let o = i.map(e);
		if (o.length < 2 || o.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
		if (t(i)) return {
			points: o,
			elevationGain: u(o)
		};
		let s = a.signal, c = Math.max(1, Math.ceil((o.length - 1) / 511)), l = [];
		for (let e = 0; e < o.length; e += c) l.push(e);
		l.at(-1) !== o.length - 1 && l.push(o.length - 1);
		let d = [0];
		for (let e = 1; e < o.length; e++) d.push(d[e - 1] + n(o[e - 1], o[e]));
		let f = Date.now() + 8e3;
		do {
			if (s?.aborted) return null;
			try {
				r.getSource("retki-terrain-dem") || r.addSource("retki-terrain-dem", {
					type: "raster-dem",
					url: "mapbox://mapbox.mapbox-terrain-dem-v1",
					tileSize: 512,
					maxzoom: 14
				}), r.getTerrain()?.source !== "retki-terrain-dem" && r.setTerrain({
					source: "retki-terrain-dem",
					exaggeration: 1
				});
				let e = l.map((e) => ({
					index: e,
					elevation: r.queryTerrainElevation([o[e].lng, o[e].lat], { exaggerated: !1 })
				}));
				if (e.every((e) => Number.isFinite(e.elevation))) {
					let t = o.map((e) => ({ ...e }));
					for (let n = 1; n < e.length; n++) {
						let r = e[n - 1], i = e[n], a = d[i.index] - d[r.index];
						for (let e = r.index; e <= i.index; e++) {
							if (Number.isFinite(t[e].elevation)) continue;
							let n = a > 0 ? (d[e] - d[r.index]) / a : 0;
							t[e].elevation = r.elevation + (i.elevation - r.elevation) * n;
						}
					}
					return {
						points: t,
						elevationGain: u(t)
					};
				}
			} catch {}
			await new Promise((e) => {
				let t = () => {
					window.clearTimeout(n), s?.removeEventListener("abort", t), e();
				}, n = window.setTimeout(t, 250);
				s?.addEventListener("abort", t, { once: !0 });
			});
		} while (Date.now() < f);
		return null;
	}
	function u(e) {
		let t = 0, n = e[0]?.elevation || 0;
		for (let r = 1; r < e.length; r++) {
			let i = e[r].elevation - n;
			i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
		}
		return Math.round(t);
	}
	let d = /* @__PURE__ */ new WeakMap();
	function f(t, r) {
		let i = d.get(t);
		if (!i) {
			let r = t.map(e), a = [0];
			for (let e = 1; e < r.length; e++) a.push(a[e - 1] + n(r[e - 1], r[e]));
			i = {
				points: r,
				distances: a
			}, d.set(t, i);
		}
		let { points: a, distances: o } = i;
		if (a.length < 2) return 0;
		let s = Infinity, c = 0, l = Math.cos(r.lat * Math.PI / 180), u = (e) => (e + 540) % 360 - 180;
		for (let e = 1; e < a.length; e++) {
			let t = a[e - 1], n = a[e], i = u(n.lng - t.lng) * l, d = n.lat - t.lat, f = i * i + d * d, p = f === 0 ? 0 : Math.max(0, Math.min(1, (u(r.lng - t.lng) * l * i + (r.lat - t.lat) * d) / f)), m = u(r.lng - t.lng) * l - i * p, h = r.lat - t.lat - d * p, g = m * m + h * h;
			g < s && (s = g, c = o[e - 1] + (o[e] - o[e - 1]) * p);
		}
		return Math.round(c);
	}
	let p = {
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
	function m(e, t) {
		if (!t) return;
		if (t.replaceChildren(), !e) {
			t.textContent = "Not checked yet.";
			return;
		}
		t.hidden = !1;
		let n = document.createElement("strong");
		n.textContent = "Mapped surface estimate", t.append(n);
		for (let [n, r] of Object.entries(p)) {
			let i = e.totals?.[n] || 0;
			if (i <= 0) continue;
			let a = document.createElement("div");
			a.className = "route-surface-row";
			let o = document.createElement("span");
			o.textContent = r.label, o.style.setProperty("--surface-color", r.color);
			let s = document.createElement("span");
			s.textContent = `${(i / 1e3).toFixed(1)} km · ${Math.round(i / e.totalMeters * 100)}%`, a.append(o, s), t.append(a);
		}
		let r = document.createElement("small"), i = new Date(e.checkedAt);
		r.textContent = `${e.provider === "brouter-osm" ? "BRouter" : "Valhalla"} / OpenStreetMap estimate${Number.isNaN(i.getTime()) ? "" : ` · Checked ${i.toLocaleDateString()}`}`, t.append(r);
	}
	window.RetkiRouteVisuals = {
		analyzeElevation: i,
		enrichElevationFromTerrain: l,
		nearestRouteDistance: f,
		renderElevationProfile: c,
		renderSurfaceSummary: m
	};
})();
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-contributions.ts
var y = class {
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
function b(e, t = 0) {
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
//#region web/mapper/upstream/packages/map-gl/src/annotation-geo-json.ts
function x(e, t, n, i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map()) {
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
					coordinates: e.id === t && n ? n : C(l)
				}
			}];
		})
	};
}
function ee(e, t, n) {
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
						coordinates: u || C(l)
					}
				}];
			});
		})
	};
}
function te(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = S(e, n);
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
					coordinates: r.map(C)
				}
			}];
		})
	};
}
function S(e, t) {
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
function C(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var w = "the-mapper-route-alternatives", ne = "the-mapper-route-alternatives-casing", T = "the-mapper-route-alternatives", E = "the-mapper-route-alternatives-labels", re = "the-mapper-route-alternatives-hit-area", D = "the-mapper-route", ie = "the-mapper-route-shadow", O = "the-mapper-route-casing", k = "the-mapper-route", A = "the-mapper-route-pattern", j = "the-mapper-route-arrows", M = "the-mapper-route-label", ae = "the-mapper-route-overlays", N = "the-mapper-route-overlays-dashed", oe = "the-mapper-route-overlays-dotted", P = "the-mapper-direction-", F = "the-mapper-pattern-", I = "the-mapper-route-drag", L = "the-mapper-route-drag", R = "the-mapper-route-hit-area", se = "the-mapper-route-hit-area", z = "the-mapper-sections", ce = "the-mapper-section-casing", B = "the-mapper-sections", V = "the-mapper-section-patterns", H = "the-mapper-section-labels", U = "the-mapper-section-boundaries", W = "the-mapper-section-boundary-shadows", G = "the-mapper-section-boundaries", le = "the-mapper-section-boundary-labels", K = "the-mapper-markers", ue = "the-mapper-marker-shadows", de = "the-mapper-markers", fe = "the-mapper-marker-assets", pe = "the-mapper-marker-overlap-assets", me = "the-mapper-marker-labels", he = "the-mapper-marker-text", ge = "the-mapper-marker-asset-", q = "the-mapper-waypoints", J = "the-mapper-waypoint-hit-area", _e = "the-mapper-waypoint-shadows", ve = "the-mapper-waypoints", ye = "the-mapper-waypoint-labels", be = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new xe(e, t, this.runtime, this.options);
	}
}, xe = class {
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
	gradientAnimationStartedAt = 0;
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
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? Ye(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render()), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: X(r.center ?? {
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
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && Y(this.map, I).setData(Ue())), this.document = this.options.decorativePatterns === !1 ? Ye(e) : e, this.render();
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
			Y(this.map, w).setData(Ve(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(ve, "visibility", t), this.map.setLayoutProperty(J, "visibility", t), this.map.setLayoutProperty(_e, "visibility", t), this.map.setLayoutProperty(ye, "visibility", t);
	}
	fitToRoute() {
		let e = Le(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(X(t));
		for (let t of e.slice(1)) n.extend(X(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: X(e),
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
		this.map.addSource(w, {
			type: "geojson",
			data: Ve(this.alternatives)
		}), this.map.addLayer({
			id: ne,
			type: "line",
			source: w,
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
			id: T,
			type: "line",
			source: w,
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
			id: E,
			type: "symbol",
			source: w,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 11,
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#334155",
				"text-halo-color": "rgba(255,255,255,0.92)",
				"text-halo-width": 3
			}
		}), this.map.addLayer({
			id: re,
			type: "line",
			source: w,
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
		}), this.map.on("mouseenter", re, () => {
			this.map.getCanvas().style.cursor = "pointer";
		}), this.map.on("mouseleave", re, () => {
			this.map.getCanvas().style.cursor = "";
		}), this.renderAlternativeStyles(), this.map.addSource(D, {
			type: "geojson",
			data: Re(this.document),
			lineMetrics: !0
		}), this.map.addLayer({
			id: ie,
			type: "line",
			source: D,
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
			id: O,
			type: "line",
			source: D,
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
			id: k,
			type: "line",
			source: D,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			}
		});
		for (let e of Te()) {
			let t = ke(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		for (let e of this.options.linePatterns ?? []) {
			let t = ke(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		this.map.addLayer({
			id: A,
			type: "line",
			source: D,
			layout: {
				"line-cap": "round",
				"line-join": "round",
				visibility: "none"
			},
			paint: {
				"line-pattern": ke("dots"),
				"line-width": 5
			}
		});
		for (let e of we()) {
			let t = Oe(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		for (let e of this.options.directionIcons ?? []) {
			let t = Oe(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		this.map.addLayer({
			id: ae,
			type: "line",
			source: w,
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
			id: N,
			type: "line",
			source: w,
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
			id: oe,
			type: "line",
			source: w,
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
			id: j,
			type: "symbol",
			source: D,
			layout: {
				"symbol-placement": "line",
				"symbol-spacing": 160,
				"icon-image": Oe("chevron"),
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
			id: M,
			type: "symbol",
			source: D,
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
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#0f172a",
				"text-halo-color": "rgba(255,255,255,0.96)",
				"text-halo-width": 2
			}
		}), this.map.addSource(I, {
			type: "geojson",
			data: Ue()
		}), this.map.addLayer({
			id: L,
			type: "line",
			source: I,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#f59e0b",
				"line-dasharray": [2, 2],
				"line-width": 4
			}
		}), this.map.addSource(R, {
			type: "geojson",
			data: We(this.document)
		}), this.map.addLayer({
			id: se,
			type: "line",
			source: R,
			paint: {
				"line-color": "#000000",
				"line-opacity": .01,
				"line-width": 20
			}
		}), this.map.addSource(z, {
			type: "geojson",
			data: te(this.document)
		}), this.map.addLayer({
			id: ce,
			type: "line",
			source: z,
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
			id: B,
			type: "line",
			source: z,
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
			id: V,
			type: "line",
			source: z,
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
					F,
					["get", "pattern"]
				]],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: H,
			type: "symbol",
			source: z,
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
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#111827",
				"text-halo-color": "#ffffff",
				"text-halo-width": 2
			}
		}), this.map.addSource(U, {
			type: "geojson",
			data: ee(this.document)
		}), this.map.addLayer({
			id: W,
			type: "circle",
			source: U,
			paint: Se(10)
		}), this.map.addLayer({
			id: G,
			type: "circle",
			source: U,
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": 7,
				"circle-stroke-color": "#ffffff",
				"circle-stroke-width": 2
			}
		}), this.map.addLayer({
			id: le,
			type: "symbol",
			source: U,
			layout: {
				"text-field": ["get", "label"],
				"text-size": 10,
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": "#ffffff" }
		}), this.map.addSource(K, {
			type: "geojson",
			data: x(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())
		}), this.map.addLayer({
			id: ue,
			type: "circle",
			source: K,
			filter: ["!", ["has", "assetId"]],
			paint: Se(12)
		}), this.map.addLayer({
			id: de,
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
		}), this.map.addLayer({
			id: me,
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
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#ffffff",
				"text-opacity": ["get", "opacity"]
			}
		}), this.map.addLayer(Je(fe, !1)), this.map.addLayer(Je(pe, !0)), this.map.addLayer({
			id: he,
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
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": ["get", "labelColor"],
				"text-halo-color": ["get", "labelHaloColor"],
				"text-halo-width": ["get", "labelHaloWidth"]
			}
		}), this.map.on("mouseenter", se, () => {
			this.map.getCanvas().style.cursor = this.document.geometryLocked ? "pointer" : "grab";
		}), this.map.on("mouseleave", se, () => {
			this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		}), this.map.addSource(q, {
			type: "geojson",
			data: this.waypointData()
		}), this.map.addLayer({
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
		}), this.map.addLayer({
			id: _e,
			type: "circle",
			source: q,
			filter: [
				"!=",
				["get", "kind"],
				"via"
			],
			paint: {
				...Se(7),
				"circle-radius": [
					"+",
					["get", "radius"],
					2
				]
			}
		}), this.map.addLayer({
			id: ve,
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
				"circle-stroke-color": this.options.waypointStyle?.strokeColor ?? "#ffffff",
				"circle-stroke-width": 2.5
			}
		}), this.map.addLayer({
			id: ye,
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
				...Z(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": ["get", "textColor"] }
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
			let i = this.map.project(X(this.waypointDragCoordinate));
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
			}, Y(this.map, q).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = (e) => {
			let t = this.draggedWaypointId, n = this.waypointDragCoordinate, r = this.waypointDragStart;
			t && n && r && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, Y(this.map, q).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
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
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), Y(this.map, q).setData(this.waypointData());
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
			de,
			fe,
			pe,
			G
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			de,
			fe,
			pe
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", G, (e) => {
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
			t.kind === "marker" ? Y(this.map, K).setData(x(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : Y(this.map, U).setData(ee(this.document, t, n));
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
			}, n && Y(this.map, I).setData(He(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", Y(this.map, I).setData(Ue()), this.suppressClickUntil = Date.now() + 500;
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
		return Ke(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? Ge(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, J), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, pe) ?? this.featureAt(e, fe) ?? this.featureAt(e, de), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, G)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, B), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, re), u = l?.properties?.alternativeId ?? l?.id;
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
			de,
			fe,
			pe,
			G
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = Ce(e, this.map.project(X(i)), this.map.project(X(a)));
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
				imageId: (e, t) => `${t === "direction" ? P : t === "pattern" ? F : ge}${e}`,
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
			ge,
			P,
			F
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			ge,
			P,
			F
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
		this.alternatives.forEach((t, n) => {
			let r = t.style;
			if (!r || !r.pattern?.id && !r.dash && (r.gradient?.length ?? 0) < 2) return;
			let i = `${w}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				lineMetrics: !0,
				data: Ve([t])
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
				}, E), e.push(n), !r.pattern?.id && (r.gradient?.length ?? 0) < 2) {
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
					}, E), e.push(n);
				}
			}
			if ((r.gradient?.length ?? 0) >= 2) {
				let n = `${i}-gradient`;
				this.map.addLayer({
					id: n,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-gradient": b(r),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, E), e.push(n);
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
						"line-pattern": ke(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, E), e.push(n);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			this.alternatives.forEach(({ style: e }, n) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let r = `${w}-style-${n}-gradient`;
				if (!this.map.getLayer(r)) return;
				let i = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), a = 1 - (t - this.alternativeAnimationStartedAt) / i % 1;
				this.map.setPaintProperty(r, "line-gradient", b(e, a));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		let e = this.renderedDocument, t = !e || e.segments !== this.document.segments;
		(t || e?.labels?.routeName !== this.document.labels?.routeName || ze(e) !== ze(this.document)) && Y(this.map, D).setData(Re(this.document)), t && Y(this.map, R).setData(We(this.document)), Y(this.map, z).setData(te(this.document)), this.renderSectionAnimation(), Y(this.map, U).setData(ee(this.document)), Y(this.map, K).setData(x(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!e || e.waypoints !== this.document.waypoints || t) && Y(this.map, q).setData(this.waypointData()), this.renderedDocument = this.document, this.renderGradient(), this.map.setPaintProperty(k, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(A, "line-opacity", this.document.style.opacity ?? 1);
		let n = this.document.style.width ?? 5, r = this.document.style.dash, i = n + (this.options.routeAppearance?.casingWidth ?? 4), a = n + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(O, "line-dasharray", r?.map((e) => e * n / i) ?? [1, 0]), this.map.setPaintProperty(ie, "line-dasharray", r?.map((e) => e * n / a) ?? [1, 0]), this.map.setPaintProperty(A, "line-dasharray", r ? [...r] : [1, 0]);
		let o = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(O, "line-opacity", o * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(ie, "line-opacity", o * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(k, "line-width", n), this.map.setPaintProperty(A, "line-width", n), this.map.setPaintProperty(O, "line-width", n + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(ie, "line-width", n + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(k, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let s = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(A, "visibility", s ? "visible" : "none"), s) {
			let e = ke(s);
			this.map.hasImage(e) && this.map.setPaintProperty(A, "line-pattern", e);
		}
		let c = this.document.style.direction;
		this.map.setLayoutProperty(j, "visibility", c?.enabled === !1 ? "none" : "visible");
		let l = Oe(c?.icon ?? "chevron");
		this.map.setLayoutProperty(j, "icon-image", this.map.hasImage(l) ? l : Oe("chevron")), this.map.setPaintProperty(j, "icon-color", c?.color ?? "#ffffff"), this.map.setPaintProperty(j, "icon-halo-color", c?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(j, "icon-halo-width", c?.haloWidth ?? 0), this.map.setPaintProperty(j, "icon-opacity", c?.opacity ?? 1), this.map.setLayoutProperty(j, "icon-size", c?.size ?? .95), this.map.setLayoutProperty(j, "symbol-spacing", c?.spacing ?? 160);
	}
	renderGradient() {
		if (!(this.document.style.gradientAnimation?.enabled === !0 && (this.document.style.gradient?.length ?? 0) >= 2)) {
			this.gradientAnimationFrame !== void 0 && (cancelAnimationFrame(this.gradientAnimationFrame), this.gradientAnimationFrame = void 0), this.map.setPaintProperty(k, "line-gradient", b(this.document.style));
			return;
		}
		if (this.gradientAnimationFrame !== void 0) return;
		this.gradientAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			if (!this.ready || !this.map.getLayer(k)) {
				this.gradientAnimationFrame = requestAnimationFrame(e);
				return;
			}
			let n = Math.max(250, Math.min(6e4, this.document.style.gradientAnimation?.durationMs ?? 3e3)), r = 1 - (t - this.gradientAnimationStartedAt) / n % 1;
			this.map.setPaintProperty(k, "line-gradient", b(this.document.style, r)), this.gradientAnimationFrame = requestAnimationFrame(e);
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
		this.map.setPaintProperty(B, "line-opacity", [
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
		]), this.map.setPaintProperty(B, "line-width", [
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
		for (let n of Te(e)) {
			if (t.has(n.id)) continue;
			let e = ke(n.id);
			this.map.hasImage(e) && this.map.updateImage(e, n.image);
		}
	}
	emit(e) {
		for (let t of this.listeners) t(e);
	}
};
function Y(e, t) {
	let n = e.getSource(t);
	if (!n) throw Error(`MapLibre source ${t} was not found.`);
	return n;
}
function Se(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function X(e) {
	return [e.longitude, e.latitude];
}
function Ce(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
function we() {
	return [
		De("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		De("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		De("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function Te(e = 0) {
	return [
		{
			id: "dots",
			image: Ee(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: Ae(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: je(16, e),
			pixelRatio: 2
		}
	];
}
function Ee(e, t, n) {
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
function De(e, t) {
	return {
		id: e,
		image: Pe(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function Oe(e) {
	return `${P}${e}`;
}
function ke(e) {
	return `${F}${e}`;
}
function Ae(e, t, n) {
	return Me(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function je(e, t) {
	return Me(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function Me(e, t) {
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
function Ne(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function Pe(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = Fe(r + .5, n + .5, e), a = Ie(r + .5, n + .5, e), o = Ne(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function Fe(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Ie(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, Ce({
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
function Le(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function Re(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && Be(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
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
				label: e.labels?.routeName === !0 && r === 0 ? ze(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(X)
			}
		}))
	};
}
function ze(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function Be(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function Ve(e) {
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
				coordinates: t.coordinates.map(X)
			}
		}])
	};
}
function He(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? Ue() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(X)
		}
	};
}
function Ue() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function We(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(X)
			}
		}))
	};
}
function Ge(t, n) {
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
function Ke(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = Ge(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = qe(c, r, e.style.color);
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
					coordinates: i.id === t && n ? n : X(a.get(i.id) ?? i.coordinate)
				}
			};
		})
	};
}
function qe(e, t, n) {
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
function Je(e, t) {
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
				ge,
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
function Z(e) {
	return e ? { "text-font": [...e] } : {};
}
function Ye(e) {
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
var { Map: Xe, NavigationControl: Ze, LngLatBounds: Qe } = await new Promise((e, t) => {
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
}), $e = {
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
}, et = class extends be {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: $e.standard,
			createMap: (t) => new Xe({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new Ze(),
			createBounds: (e) => new Qe(e, e)
		}, t);
	}
}, tt = /* @__PURE__ */ new WeakMap();
function nt(e) {
	let t = tt.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return tt.set(e.segments, a), a;
}
function rt(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === nt(e) ? n.report : void 0;
}
function it(e, t) {
	if (!Array.isArray(t?.segments) || !t.segments.length || !Number.isFinite(t.totalMeters) || !(t.totalMeters > 0) || !(o(e) > 0)) return;
	let n = 0;
	return t.segments.flatMap((r, i) => {
		let a = d(e, Math.min(1, n / t.totalMeters));
		n += r.lengthMeters;
		let o = d(e, Math.min(1, n / t.totalMeters));
		return a && o ? [{
			id: `surface-${i}`,
			kind: "span",
			category: "surface",
			value: r.kind,
			start: a,
			end: o
		}] : [];
	});
}
function at(e) {
	let t = rt(e);
	return t && ft(t), it(e, t);
}
var Q = /* @__PURE__ */ new Map(), ot = /* @__PURE__ */ new Set(), st = /* @__PURE__ */ new WeakMap(), ct = 0, lt = /* @__PURE__ */ new Set([
	"paved",
	"rough",
	"gravel",
	"compacted",
	"dirt",
	"unpaved",
	"unknown"
]);
function ut(e) {
	return `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)}`;
}
function dt(e) {
	return Array.isArray(e) && e.length === 2 && Number.isFinite(e[0]) && Number.isFinite(e[1]) && Math.abs(e[0]) <= 180 && Math.abs(e[1]) <= 90;
}
function ft(e) {
	if (e?.provider !== "brouter-osm" || !Array.isArray(e.segments) || e.segments.length > 1e3 || !Number.isFinite(Date.parse(e.checkedAt))) return;
	let t = 0;
	for (let n of e.segments) if (!lt.has(n?.kind) || !Array.isArray(n.geometry) || n.geometry.length < 2 || (t += n.geometry.length, t > 12e3 || !n.geometry.every(dt))) return;
	let n = `${e.geometryHash}:${e.checkedAt}`;
	if (!ot.has(n)) {
		ot.add(n), ot.size > 64 && ot.delete(ot.values().next().value);
		for (let t of e.segments) for (let n = 1; n < t.geometry.length; n++) {
			let r = t.geometry[n - 1], i = t.geometry[n], a = ut({
				longitude: r[0],
				latitude: r[1]
			}), o = ut({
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
		ct++;
	}
}
function pt(t) {
	let n = t.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t));
	if (n.length < 2 || !Q.size) return;
	let r = [], i = {}, a = 0, o = 0, s = !0, c = (/* @__PURE__ */ new Date()).toISOString();
	for (let t = 1; t < n.length; t++) {
		let l = n[t - 1], u = n[t], d = e(l, u);
		if (d <= 0) continue;
		let f = Q.get(`${ut(l)}:${ut(u)}`), p = f && Date.parse(f.checkedAt) > Date.now() - 864e5, m = p ? f.kind : "unknown";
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
function mt(e) {
	let t = rt(e);
	t && ft(t);
	let n = st.get(e.segments);
	if (n?.revision === ct) return n.value;
	let r = pt(e);
	return st.set(e.segments, {
		revision: ct,
		value: r
	}), r;
}
function ht(e) {
	let t = mt(e);
	return t && it(e, t.report);
}
async function gt(e, t) {
	let n = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t)).map((e) => `${ut(e)};`).join(""), r = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n));
	return {
		...t,
		geometryHash: Array.from(new Uint8Array(r), (e) => e.toString(16).padStart(2, "0")).join("")
	};
}
function _t(e) {
	return e.data?.unpaved === !0 || [
		"compacted",
		"dirt",
		"gravel",
		"path",
		"impassable",
		"unpaved"
	].includes(String(e.value));
}
function vt(e) {
	return e.split("_").map((e) => e.charAt(0).toUpperCase() + e.slice(1)).join(" ");
}
//#endregion
//#region web/mapper/route-document.ts
var yt = () => crypto.randomUUID(), bt = (e) => c(e.lng ?? e[0], e.lat ?? e[1]), xt = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function St(e) {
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
function Ct(t, n) {
	let r = {
		...s({
			id: n,
			name: t.Name || "Untitled route"
		}),
		style: St(t.Annotations)
	}, a = (t.Geometry || []).map((e) => ({
		coordinate: bt(e),
		elevation: e.elevation ?? e[2]
	}));
	if (a.length < 2) return r;
	let c = t.Waypoints || [];
	if (c.length < 2) {
		let e = Math.max(1, Math.ceil(a.length / 49));
		c = a.filter((t, n) => n % e === 0 || n === a.length - 1).map((e) => xt(e.coordinate));
	}
	let l = bt(c[0]), u = bt(c.at(-1)), f = c.length > 2 && e(l, u) < 1;
	r.closed = f || t.Annotations?.laps > 1 && e(a[0].coordinate, a.at(-1).coordinate) <= 20, f && (c = c.slice(0, -1)), r.waypoints = c.map((e) => ({
		id: yt(),
		coordinate: bt(e)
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
			id: yt(),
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
		let t = d(r, e.startM / h), n = d(r, e.endM / h);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (m.markers || []).flatMap((e) => {
		let t = d(r, e.distanceM / h);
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
		geometry: nt(r),
		report: m.surface
	} } }), m.laps > 1 && (r.extensions = {
		...r.extensions,
		"retki.circuit": { primary: m.laps }
	}), r;
}
function wt(e, t = e?.ID || "new") {
	if (e?.Variants?.mapperDocument) return e.Variants.mapperDocument;
	let n = t, r = Ct(e || {}, n);
	if (e?.Variants?.version === 1 && e.Variants.variants?.length) {
		let t = e.Variants.variants;
		r.variants = t.map((e, t) => {
			let r = Ct({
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
function Tt(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => xt(n, e.elevations?.[r + +!!t])));
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function Et(e, t, n) {
	let r = await window.RetkiRouteVisuals.enrichElevationFromTerrain(e, Tt(t), { signal: n });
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
function Dt(e, t, n) {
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
		let g = window.RetkiRouteVisuals, _ = h.offset + g.nearestRouteDistance(h.points, {
			lng: u.lngLat.lng,
			lat: u.lngLat.lat
		});
		o = d.focusDistance(_);
	}, d = (e) => {
		a = e, r ||= requestAnimationFrame(u);
	};
	return e.on("mousemove", d), e.on("mouseout", l), e.on("movestart", l), () => {
		l(), e.off("mousemove", d), e.off("mouseout", l), e.off("movestart", l);
	};
}
//#endregion
//#region web/mapper/elevation-range.ts
function Ot(e, t, n) {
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
function kt(e, t) {
	let n = `retki-map-${t}`, r = [
		`${n}-halo`,
		`${n}-line`,
		`${n}-ends`,
		`${n}-labels`
	], i = t === "climbs" ? "#ea580c" : "#2563eb", a = t === "climbs" ? "#9a3412" : "#1e40af", o = t === "climbs" ? "Climb" : "Descent", s = null, c = !1, l = null, u = {
		type: "FeatureCollection",
		features: []
	}, d = () => {
		if (e.getLayer("the-mapper-route")) {
			e.getSource(n) || (e.addSource(n, {
				type: "geojson",
				data: u
			}), e.addLayer({
				id: r[0],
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
					"line-color": "#fff",
					"line-width": 13,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: r[1],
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
					"line-color": i,
					"line-width": 7,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: r[2],
				type: "circle",
				source: n,
				filter: [
					"==",
					["get", "role"],
					"end"
				],
				paint: {
					"circle-radius": 4,
					"circle-color": i,
					"circle-stroke-color": "#fff",
					"circle-stroke-width": 2
				}
			}), e.addLayer({
				id: r[3],
				type: "symbol",
				source: n,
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
					"text-color": a,
					"text-halo-color": "#fff",
					"text-halo-width": 2
				}
			})), e.getSource(n).setData(u);
			for (let n of r) e.setLayoutProperty(n, "visibility", c && s?.[t].length ? "visible" : "none");
		}
	};
	return e.on("style.load", d), {
		update: (e, n) => {
			s = e, c = n, e !== l && (l = e, u = {
				type: "FeatureCollection",
				features: e?.[t].flatMap((n, r) => {
					let i = Ot(e, n.startM, n.endM), a = e.at((n.startM + n.endM) / 2).point, s = {
						climb: r + 1,
						grade: n.grade,
						distanceMeters: n.distanceM,
						gainMeters: n.gainM,
						lossMeters: n.lossM,
						kind: t,
						label: `${o} ${r + 1} · ${Number(n.grade.toFixed(1))}%`
					};
					return [
						{
							type: "Feature",
							properties: s,
							geometry: {
								type: "LineString",
								coordinates: i
							}
						},
						{
							type: "Feature",
							properties: {
								...s,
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
								...s,
								role: "end"
							},
							geometry: {
								type: "Point",
								coordinates: e
							}
						}))
					];
				}) || []
			}), d();
		},
		destroy() {
			e.off("style.load", d);
			for (let t of [...r].reverse()) e.getLayer(t) && e.removeLayer(t);
			e.getSource(n) && e.removeSource(n);
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var At = class {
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
function jt(e) {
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
function Mt(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n > 0 && t[n].name || e.name;
}
function Nt(e) {
	let t = e.style.gradient;
	return !t || t.length < 2 ? e.style.color ?? "#2563eb" : `linear-gradient(90deg, ${t.map(({ offset: e, color: t }) => `${t} ${Math.round(e * 100)}%`).join(", ")})`;
}
var Pt = new At([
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
//#region web/mapper/surface-overlays.ts
function Ft(e, t) {
	return t.filter(_t).flatMap((t) => {
		let n = It(e, t), r = zt(String(t.value));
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
function It(e, t) {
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
function Lt(e) {
	return [...new Set(e.filter(_t).map(({ value: e }) => String(e)))].map((e) => {
		let t = zt(e);
		return {
			id: `surface:${e}`,
			label: `${vt(e)} surface`,
			color: t.color,
			decoration: t.decoration
		};
	});
}
function Rt(e) {
	let t = e.filter(_t).length;
	return t === 0 ? e.some((e) => e.value === "unknown") ? "Surfaces checked · some coverage unknown" : "Surfaces checked · no mapped unpaved spans" : `Surfaces checked · ${t} unpaved ${t === 1 ? "span" : "spans"}`;
}
function zt(e) {
	let t = "dotted";
	switch (e) {
		case "paved_smooth": return {
			color: "#0d9488",
			decorationColor: "#134e4a"
		};
		case "paved": return {
			color: "#2563eb",
			decorationColor: "#1e3a8a"
		};
		case "paved_rough": return {
			color: "#7c3aed",
			decorationColor: "#3b0764"
		};
		case "gravel": return {
			color: "#f59e0b",
			decorationColor: "#451a03",
			decoration: t
		};
		case "compacted": return {
			color: "#eab308",
			decorationColor: "#422006",
			decoration: t
		};
		case "dirt": return {
			color: "#b45309",
			decorationColor: "#fffbeb",
			decoration: t
		};
		case "path": return {
			color: "#a855f7",
			decorationColor: "#faf5ff",
			decoration: t
		};
		case "impassable": return {
			color: "#dc2626",
			decorationColor: "#fff7ed",
			decoration: t
		};
		default: return {
			color: "#64748b",
			decorationColor: "#0f172a",
			decoration: "dashed"
		};
	}
}
//#endregion
//#region web/mapper/route-renderer.ts
function Bt(e) {
	return new et({
		decorativePatterns: !1,
		style: $e.outdoors,
		waypointStyle: {
			endpointRadius: 8,
			viaRadius: 2.5,
			startColor: "#285b4d",
			finishColor: "#285b4d",
			loopColor: "#285b4d"
		},
		...e
	});
}
//#endregion
export { _ as A, mt as C, $e as D, rt as E, d as F, c as I, s as L, v as M, l as N, y as O, u as P, ht as S, vt as T, nt as _, Pt as a, ft as b, Nt as c, Dt as d, Et as f, xt as g, Ct as h, Rt as i, g as j, m as k, kt as l, Tt as m, Lt as n, jt as o, wt as p, Ft as r, Mt as s, Bt as t, Ot as u, gt as v, at as w, it as x, _t as y };

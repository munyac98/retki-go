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
		}, p = Math.max(25, a / 6e3), m = [], h = (e) => {
			let t = u(e), n = [
				u(e - p).elevation,
				t.elevation,
				u(e + p).elevation
			].sort((e, t) => e - t);
			return {
				...t,
				elevation: Math.abs(t.elevation - n[1]) > 8 ? n[1] : t.elevation
			};
		}, g = h(0), _ = g, v = !1, y = () => {
			if (!v) return;
			let e = d(g.distance, _.distance);
			if (e && e.grade < 3 - 1e-6) {
				let t = [], n = [];
				for (let e = g.distance; e < _.distance; e += p) t.push(u(e));
				t.push(u(_.distance));
				let r = t.map((e) => e.elevation - .03 * (e.distance - g.distance));
				for (let e = 0; e < t.length; e++) (!n.length || r[e] < r[n.at(-1)]) && n.push(e);
				e = null;
				for (let i = t.length - 1; i >= 0; i--) for (; n.length && r[i] >= r[n.at(-1)] - 1e-8;) {
					let r = n.pop(), a = t[i].distance - t[r].distance;
					a >= 1e3 - 1e-6 && (!e || a > e.distanceM) && (e = d(t[r].distance, t[i].distance));
				}
			}
			e && e.distanceM >= 1e3 - 1e-6 && e.grade >= 3 - 1e-6 && h(e.endM).elevation - h(e.startM).elevation >= 15 - 1e-6 && m.push({
				...e,
				gainM: e.netM
			});
		};
		for (let e = p; e < a + p; e += p) {
			let t = h(Math.min(a, e)), n = t.elevation - g.elevation, r = t.distance - g.distance;
			if (!v && n >= 3 && n / r >= .01 && (v = !0), t.elevation < g.elevation - .1 || !v && (n <= .5 || r >= 100 && n / r < .01) ? (y(), g = t, _ = t, v = !1) : t.elevation > _.elevation + .1 ? _ = t : (_.elevation - t.elevation >= Math.max(8, Math.min(15, (_.elevation - g.elevation) * .15)) || t.distance - _.distance >= 500) && (y(), g = t, _ = t, v = !1), e >= a) break;
		}
		y();
		let b = {
			points: i,
			samples: c,
			total: a,
			ascent: o,
			descent: s,
			at: u,
			range: d,
			gradeAt: f,
			climbs: m,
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
		let { samples: u, total: d } = l, f = s.get(e), p = f?.points === t ? [...f.view] : [0, d], m = p[0], h = !1, g = !1, _ = null, v = null, y = f?.points === t && !!f.grades, b = 0, ee = 0, te = 0, x = 0, S = 0, C = 0, ne = 0, re = 1, w = (e, t = {}) => {
			let n = document.createElementNS("http://www.w3.org/2000/svg", e);
			for (let [e, r] of Object.entries(t)) n.setAttribute(e, String(r));
			return n;
		}, T = w("svg", { "aria-hidden": "true" }), ie = `elevation-fill-${++o}`, E = w("defs"), ae = w("linearGradient", {
			id: ie,
			x1: 0,
			y1: 0,
			x2: 0,
			y2: 1
		});
		ae.append(w("stop", {
			offset: "0%",
			"stop-color": "#40947c",
			"stop-opacity": .28
		}), w("stop", {
			offset: "100%",
			"stop-color": "#40947c",
			"stop-opacity": .025
		})), E.append(ae);
		let oe = w("g", { class: "elevation-profile__grid" }), se = w("path", {
			class: "elevation-profile__fill",
			fill: `url(#${ie})`
		}), ce = w("path", { class: "elevation-profile__line" }), D = w("g", { class: "elevation-profile__grades" }), O = w("line", {
			class: "elevation-profile__cursor",
			visibility: "hidden"
		}), k = w("circle", {
			class: "elevation-profile__cursor-point",
			r: 4.5,
			visibility: "hidden"
		}), A = w("rect", {
			class: "elevation-profile__selection",
			visibility: "hidden",
			fill: "#0f766e",
			"fill-opacity": .15
		});
		T.append(E, oe, se, A, ce, D, O, k);
		let le = document.createElement("div");
		le.className = "elevation-profile__header";
		let ue = document.createElement("span");
		ue.className = "elevation-profile__title", ue.textContent = "Elevation";
		let j = document.createElement("div");
		j.className = "elevation-profile__actions";
		let de = document.createElement("span");
		de.className = "elevation-profile__totals";
		let M = (e, t, n, r) => {
			let i = document.createElement("button");
			i.type = "button", i.className = "elevation-profile__action", i.setAttribute("aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
			let a = document.createElement("span");
			return a.textContent = t, i.append(a), i.addEventListener("click", r), j.append(i), i;
		}, N = M("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
			g = !g, N.setAttribute("aria-pressed", String(g)), N.title = g ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", T.style.touchAction = g ? "none" : "pan-y", T.style.cursor = g ? "zoom-in" : "crosshair";
		});
		N.setAttribute("aria-pressed", "false"), N.disabled = !!c.onSelectRange;
		let fe = M("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => B(0, d));
		if (fe.hidden = p[0] === 0 && p[1] === d, c.onToggleSelection && M("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", c.onToggleSelection).setAttribute("aria-pressed", String(!!c.onSelectRange)), c.onManageSections && M(c.sectionCount == null ? "Manage sections" : "Show sections", c.sectionCount == null ? "Sections" : `Sections ${c.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", c.onManageSections).setAttribute("aria-pressed", String(!!c.sectionsOpen)), c.onToggleMapClimbs) {
			let e = M("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", c.onToggleMapClimbs);
			e.setAttribute("aria-pressed", String(!!c.mapClimbsVisible)), e.disabled = l.climbs.length === 0, e.title = l.climbs.length ? c.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
		}
		c.onToggleClimbs && M("Inspect climbs", `Climbs ${l.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", c.onToggleClimbs).setAttribute("aria-pressed", String(!!c.climbsOpen));
		let P = document.createElement("div");
		P.className = "elevation-profile__grade-legend";
		let pe = [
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
		for (let e of pe) {
			let t = document.createElement("span"), n = document.createElement("i");
			n.style.backgroundColor = e.color, n.setAttribute("aria-hidden", "true"), t.title = e.detail, t.setAttribute("aria-label", e.detail), t.append(n, document.createTextNode(e.label)), P.append(t);
		}
		let F = M("Color elevation by grade", "Grade", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
			y = !y, s.set(e, {
				points: t,
				view: p,
				grades: y
			}), he();
		});
		F.setAttribute("aria-pressed", String(y)), F.disabled = d < 50, d < 50 && (F.title = "Grade coloring needs at least 50 metres of elevation data."), le.append(ue, j, de);
		let I = document.createElement("span");
		I.className = "elevation-profile__detail", I.hidden = !0, e.replaceChildren(le, P, T, I), e.setAttribute("role", "region"), e.setAttribute("aria-label", `Elevation profile over ${(d / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), e.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
		let L = (e) => ({
			x: 48 + (e.distance - p[0]) / (p[1] - p[0]) * (S - 48),
			y: C - (e.elevation - ne) / (re - ne) * (C - 8)
		});
		function R() {
			h = !1, O.setAttribute("visibility", "hidden"), k.setAttribute("visibility", "hidden"), I.hidden = !0, r?.(null);
		}
		function z(e, t = !0) {
			m = Math.max(p[0], Math.min(p[1], e)), h = !0;
			let n = l.at(m), i = L(n), a = l.gradeAt(m);
			O.setAttribute("x1", i.x), O.setAttribute("x2", i.x), k.setAttribute("cx", i.x), k.setAttribute("cy", i.y), O.setAttribute("visibility", "visible"), k.setAttribute("visibility", "visible");
			let o = a === null ? "" : ` · ~${a >= 0 ? "+" : ""}${a.toFixed(1)}% grade`;
			I.textContent = `${Number((n.distance / 1e3).toFixed(2))} km · ${Math.round(n.elevation)} m${o}`, I.hidden = !1;
			let s = I.offsetWidth / 2 + 8;
			I.style.left = `${te + Math.max(s, Math.min(b - s, i.x))}px`;
			let c = x + i.y - I.offsetHeight - 12;
			I.style.top = `${c >= x - 2 ? c : x + i.y + 12}px`, t && r?.({
				...n.point,
				elevation: n.elevation
			});
		}
		function me(e, t) {
			v = [e, t];
			let n = Math.max(p[0], Math.min(e, t) * d), r = Math.min(p[1], Math.max(e, t) * d);
			r <= n ? A.setAttribute("visibility", "hidden") : (A.setAttribute("x", L({
				distance: n,
				elevation: ne
			}).x), A.setAttribute("width", (r - n) / (p[1] - p[0]) * (S - 48)), A.setAttribute("y", 8), A.setAttribute("height", C - 8), A.setAttribute("visibility", "visible"));
		}
		function he() {
			e.classList.toggle("is-grade", y), P.hidden = !y, F.setAttribute("aria-pressed", String(y));
			let t = T.getBoundingClientRect();
			if (!t.width || !t.height) return;
			b = t.width, ee = t.height;
			let n = e.getBoundingClientRect();
			te = t.left - n.left, x = t.top - n.top, S = b - 16, C = ee - 22;
			let r = [
				l.at(p[0]),
				...u.filter((e) => e.distance > p[0] && e.distance < p[1]),
				l.at(p[1])
			], i = Infinity, a = -Infinity;
			for (let e of r) i = Math.min(i, e.elevation), a = Math.max(a, e.elevation);
			let o = Math.max(a - i, 10);
			ne = i - o * .08, re = a + o * .12;
			let s = l.range(...p);
			de.innerHTML = `<span title="${p[0] || p[1] < d ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(s.ascentM)} m</span><span title="${p[0] || p[1] < d ? "Visible range descent" : "Total descent"}">↓ ${Math.round(s.descentM)} m</span>`, T.setAttribute("viewBox", `0 0 ${b} ${ee}`), oe.replaceChildren();
			for (let e = 0; e < 3; e++) {
				let t = i + (a - i) * e / 2, n = L({
					distance: p[0],
					elevation: t
				}).y;
				if (oe.append(w("line", {
					x1: 48,
					x2: S,
					y1: n,
					y2: n
				})), e === 0 || a - i >= 4) {
					let e = w("text", {
						x: 39,
						y: n + 3,
						"text-anchor": "end"
					});
					e.textContent = `${Math.round(t)} m`, oe.append(e);
				}
			}
			let c = b < 500 ? 2 : 5;
			for (let e = 0; e <= c; e++) {
				let t = w("text", {
					x: 48 + e / c * (S - 48),
					y: ee - 4,
					"text-anchor": e === 0 ? "start" : e === c ? "end" : "middle"
				});
				t.textContent = `${Number(((p[0] + (p[1] - p[0]) * e / c) / 1e3).toFixed(2))} km`, oe.append(t);
			}
			let f = r;
			if (r.length > b * 2) {
				let e = /* @__PURE__ */ new Map();
				r.forEach((t, n) => {
					let i = Math.floor(L(t).x), a = e.get(i);
					a ? (t.elevation < r[a[0]].elevation && (a[0] = n), t.elevation > r[a[1]].elevation && (a[1] = n)) : e.set(i, [n, n]);
				}), f = [.../* @__PURE__ */ new Set([
					0,
					...[...e.values()].flat(),
					r.length - 1
				])].sort((e, t) => e - t).map((e) => r[e]);
			}
			let g = f.map((e, t) => {
				let n = L(e);
				return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
			}).join(" ");
			if (ce.style.display = y ? "none" : "", D.replaceChildren(), y) {
				let e = pe.map(() => []);
				for (let t = 1; t < f.length; t++) {
					let n = f[t - 1], r = f[t], i = Math.round((l.gradeAt((n.distance + r.distance) / 2) ?? 0) * 10) / 10, a = i < -3 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3, o = L(n), s = L(r);
					e[a].push(`M${o.x.toFixed(1)},${o.y.toFixed(1)} L${s.x.toFixed(1)},${s.y.toFixed(1)}`);
				}
				e.forEach((e, t) => {
					e.length && D.append(w("path", {
						d: e.join(" "),
						fill: "none",
						stroke: pe[t].color,
						"stroke-width": 2,
						"stroke-linecap": "round",
						"vector-effect": "non-scaling-stroke"
					}));
				});
			}
			ce.setAttribute("d", g), se.setAttribute("d", `${g} L${S},${C} L48,${C} Z`), O.setAttribute("y1", 8), O.setAttribute("y2", C), h && z(m, !1), v && me(...v);
		}
		function B(n, r) {
			let i = Math.max(0, Math.min(d, n)), a = Math.max(0, Math.min(d, r));
			a - i < Math.min(25, d) || (p = [i, a], s.set(e, {
				points: t,
				view: p,
				grades: y
			}), g = !1, N.setAttribute("aria-pressed", "false"), N.title = "Zoom profile", T.style.touchAction = c.onSelectRange ? "none" : "pan-y", T.style.cursor = "crosshair", fe.hidden = i === 0 && a === d, R(), he());
		}
		let ge = (e) => {
			let t = Math.max(0, Math.min(1, (e.clientX - T.getBoundingClientRect().left - 48) / (S - 48)));
			return (p[0] + t * (p[1] - p[0])) / d;
		}, _e = (e) => {
			z(ge(e) * d), (c.onSelectRange || g) && e.button === 0 && (_ = {
				start: ge(e),
				x: e.clientX,
				id: e.pointerId,
				zoom: g
			}, T.setPointerCapture(e.pointerId));
		}, ve = (e) => {
			z(ge(e) * d), _ && me(_.start, ge(e));
		}, ye = (e) => {
			if (!_) return;
			let { start: t, x: n, zoom: r } = _, i = ge(e);
			_ = null, T.hasPointerCapture(e.pointerId) && T.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(i - t) * d >= (r ? 25 : 1) ? r ? (v = null, A.setAttribute("visibility", "hidden"), B(Math.min(t, i) * d, Math.max(t, i) * d)) : c.onSelectRange(Math.min(t, i), Math.max(t, i)) : (v = null, A.setAttribute("visibility", "hidden"));
		}, be = () => {
			_ && T.hasPointerCapture(_.id) && T.releasePointerCapture(_.id), _ = null, v = null, A.setAttribute("visibility", "hidden"), R();
		}, xe = () => z(m), Se = (t) => {
			if (t.target === e) {
				if (t.key === "Escape") be(), g = !1, N.setAttribute("aria-pressed", "false"), T.style.touchAction = c.onSelectRange ? "none" : "pan-y", T.style.cursor = "crosshair";
				else if ([
					"ArrowLeft",
					"ArrowRight",
					"Home",
					"End"
				].includes(t.key)) t.preventDefault(), z(t.key === "Home" ? p[0] : t.key === "End" ? p[1] : m + (t.key === "ArrowRight" ? 1 : -1) * (p[1] - p[0]) / 100);
				else if ([
					"+",
					"=",
					"-"
				].includes(t.key)) {
					t.preventDefault();
					let e = Math.min(d, Math.max(25, (p[1] - p[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(d - e, m - e / 2));
					B(n, n + e);
				}
			}
		};
		c.onSelectRange && (T.style.touchAction = "none", T.style.cursor = "crosshair"), T.addEventListener("pointermove", ve), T.addEventListener("pointerdown", _e), T.addEventListener("pointerup", ye), T.addEventListener("pointerleave", () => {
			_ || R();
		}), T.addEventListener("pointercancel", be), e.addEventListener("focus", xe), e.addEventListener("blur", R), e.addEventListener("keydown", Se), e.classList.toggle("is-grade", y), P.hidden = !y;
		let Ce = new ResizeObserver(he);
		return Ce.observe(T), he(), a.set(e, () => {
			be(), Ce.disconnect(), e.removeEventListener("focus", xe), e.removeEventListener("blur", R), e.removeEventListener("keydown", Se), a.delete(e);
		}), {
			setSelection(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? me(e, t) : (v = null, A.setAttribute("visibility", "hidden"));
			},
			zoomTo(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && B(e * d, t * d);
			},
			getViewport() {
				return [p[0] / d, p[1] / d];
			},
			focusDistance(e) {
				return !Number.isFinite(e) || e < p[0] || e > p[1] ? (R(), !1) : (z(e), !0);
			},
			clearHover() {
				R();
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
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function t({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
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
	let n = t.style.gradientAnimation ?? t.variants.find(({ id: e }) => e === t.activeVariantId)?.style?.gradientAnimation ?? { enabled: !1 }, r = t.variants.map((e) => {
		let r = e.style ? {
			width: t.style.width,
			direction: t.style.direction,
			...e.style
		} : { ...t.style };
		return e.style?.color === void 0 && e.color && (r.color = e.color), r.gradientAnimation = { ...n }, {
			...e,
			style: r,
			color: r.color
		};
	}), i = r.find(({ id: e }) => e === t.activeVariantId);
	return {
		...t,
		variants: r,
		style: i?.style ?? t.style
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
var h = Object, g = h.getPrototypeOf, _ = "constructor", v = "prototype", y = "configurable", b = "enumerable", ee = "writable", te = "value", x = (e) => !!e && !!e[p];
function S(e) {
	return e ? re(e) || se(e) || !!e[f] || !!e[_]?.[f] || ce(e) || D(e) : !1;
}
var C = h[v][_].toString(), ne = /* @__PURE__ */ new WeakMap();
function re(e) {
	if (!e || !O(e)) return !1;
	let t = g(e);
	if (t === null || t === h[v]) return !0;
	let n = h.hasOwnProperty.call(t, _) && t[_];
	if (n === Object) return !0;
	if (!k(n)) return !1;
	let r = ne.get(n);
	return r === void 0 && (r = Function.toString.call(n), ne.set(n, r)), r === C;
}
function w(e, t, n = !0) {
	T(e) === 0 ? (n ? Reflect.ownKeys(e) : h.keys(e)).forEach((n) => {
		t(n, e[n], e);
	}) : e.forEach((n, r) => t(r, n, e));
}
function T(e) {
	let t = e[p];
	return t ? t.type_ : se(e) ? 1 : ce(e) ? 2 : D(e) ? 3 : 0;
}
var ie = (e, t, n = T(e)) => n === 2 ? e.has(t) : h[v].hasOwnProperty.call(e, t), E = (e, t, n = T(e)) => n === 2 ? e.get(t) : e[t], ae = (e, t, n, r = T(e)) => {
	r === 2 ? e.set(t, n) : r === 3 ? e.add(n) : e[t] = n;
};
function oe(e, t) {
	return e === t ? e !== 0 || 1 / e == 1 / t : e !== e && t !== t;
}
var se = Array.isArray, ce = (e) => e instanceof Map, D = (e) => e instanceof Set, O = (e) => typeof e == "object", k = (e) => typeof e == "function", A = (e) => typeof e == "boolean";
function le(e) {
	let t = +e;
	return Number.isInteger(t) && String(t) === e;
}
var ue = (e) => O(e) ? e?.[p] : null, j = (e) => e.copy_ || e.base_, de = (e) => e.modified_ ? e.copy_ : e.base_;
function M(e, t) {
	if (ce(e)) return new Map(e);
	if (D(e)) return new Set(e);
	if (se(e)) return Array[v].slice.call(e);
	let n = re(e);
	if (t === !0 || t === "class_only" && !n) {
		let t = h.getOwnPropertyDescriptors(e);
		delete t[p];
		let n = Reflect.ownKeys(t);
		for (let r = 0; r < n.length; r++) {
			let i = n[r], a = t[i];
			a[ee] === !1 && (a[ee] = !0, a[y] = !0), (a.get || a.set) && (t[i] = {
				[y]: !0,
				[ee]: !0,
				[b]: a[b],
				[te]: e[i]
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
function N(e, t = !1) {
	return pe(e) || x(e) || !S(e) || (T(e) > 1 && h.defineProperties(e, {
		set: P,
		add: P,
		clear: P,
		delete: P
	}), h.freeze(e), t && w(e, (e, t) => {
		N(t, !0);
	}, !1)), e;
}
function fe() {
	m(2);
}
var P = { [te]: fe };
function pe(e) {
	return e === null || !O(e) || h.isFrozen(e);
}
var F = "MapSet", I = "Patches", L = "ArrayMethods", R = {};
function z(e) {
	let t = R[e];
	return t || m(0, e), t;
}
var me = (e) => !!R[e];
function he(e, t) {
	R[e] || (R[e] = t);
}
var B, ge = () => B, _e = (e, t) => ({
	drafts_: [],
	parent_: e,
	immer_: t,
	canAutoFreeze_: !0,
	unfinalizedDrafts_: 0,
	handledSet_: /* @__PURE__ */ new Set(),
	processedForPatches_: /* @__PURE__ */ new Set(),
	mapSetPlugin_: me(F) ? z(F) : void 0,
	arrayMethodsPlugin_: me(L) ? z(L) : void 0
});
function ve(e, t) {
	t && (e.patchPlugin_ = z(I), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t);
}
function ye(e) {
	be(e), e.drafts_.forEach(Se), e.drafts_ = null;
}
function be(e) {
	e === B && (B = e.parent_);
}
var xe = (e) => B = _e(B, e);
function Se(e) {
	let t = e[p];
	t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0;
}
function Ce(e, t) {
	t.unfinalizedDrafts_ = t.drafts_.length;
	let n = t.drafts_[0];
	if (e !== void 0 && e !== n) {
		n[p].modified_ && (ye(t), m(4)), S(e) && (e = we(t, e));
		let { patchPlugin_: r } = t;
		r && r.generateReplacementPatches_(n[p].base_, e, t);
	} else e = we(t, n);
	return Te(t, e, !0), ye(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e === d ? void 0 : e;
}
function we(e, t) {
	if (pe(t)) return t;
	let n = t[p];
	if (!n) return Ne(t, e.handledSet_, e);
	if (!De(n, e)) return t;
	if (!n.modified_) return n.base_;
	if (!n.finalized_) {
		let { callbacks_: t } = n;
		if (t) for (; t.length > 0;) t.pop()(e);
		je(n, e);
	}
	return n.copy_;
}
function Te(e, t, n = !1) {
	!e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && N(t, n);
}
function Ee(e) {
	e.finalized_ = !0, e.scope_.unfinalizedDrafts_--;
}
var De = (e, t) => e.scope_ === t, Oe = [];
function ke(e, t, n, r) {
	let i = j(e), a = e.type_;
	if (r !== void 0 && E(i, r, a) === t) {
		ae(i, r, n, a);
		return;
	}
	if (!e.draftLocations_) {
		let t = e.draftLocations_ = /* @__PURE__ */ new Map();
		w(i, (e, n) => {
			if (x(n)) {
				let r = t.get(n) || [];
				r.push(e), t.set(n, r);
			}
		});
	}
	let o = e.draftLocations_.get(t) ?? Oe;
	for (let e of o) ae(i, e, n, a);
}
function Ae(e, t, n) {
	e.callbacks_.push(function(r) {
		let i = t;
		if (!i || !De(i, r)) return;
		r.mapSetPlugin_?.fixSetContents(i);
		let a = de(i);
		ke(e, i.draft_ ?? i, a, n), je(i, r);
	});
}
function je(e, t) {
	if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (e.assigned_?.size ?? 0) > 0)) {
		let { patchPlugin_: n } = t;
		if (n) {
			let r = n.getPath(e);
			r && n.generatePatches_(e, r, t);
		}
		Ee(e);
	}
}
function Me(e, t, n) {
	let { scope_: r } = e;
	if (x(n)) {
		let i = n[p];
		De(i, r) && i.callbacks_.push(function() {
			He(e), ke(e, n, de(i), t);
		});
	} else S(n) && e.callbacks_.push(function() {
		let i = j(e);
		e.type_ === 3 ? i.has(n) && Ne(n, r.handledSet_, r) : E(i, t, e.type_) === n && r.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && Ne(E(e.copy_, t, e.type_), r.handledSet_, r);
	});
}
function Ne(e, t, n) {
	return !n.immer_.autoFreeze_ && n.unfinalizedDrafts_ < 1 || x(e) || t.has(e) || !S(e) || pe(e) || (t.add(e), w(e, (r, i) => {
		if (x(i)) {
			let t = i[p];
			De(t, n) && (ae(e, r, de(t), e.type_), Ee(t));
		} else S(i) && Ne(i, t, n);
	})), e;
}
function Pe(e, t) {
	let n = se(e), r = {
		type_: +!!n,
		scope_: t ? t.scope_ : ge(),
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
	}, i = r, a = Fe;
	n && (i = [r], a = Ie);
	let { revoke: o, proxy: s } = Proxy.revocable(i, a);
	return r.draft_ = s, r.revoke_ = o, [s, r];
}
var Fe = {
	get(e, t) {
		if (t === p) return e;
		let n = e.scope_.arrayMethodsPlugin_, r = e.type_ === 1 && typeof t == "string";
		if (r && n?.isArrayOperationMethod(t)) return n.createMethodInterceptor(e, t);
		let i = j(e);
		if (!ie(i, t, e.type_)) return ze(e, i, t);
		let a = i[t];
		if (e.finalized_ || !S(a) || r && e.operationMethod && n?.isMutatingArrayMethod(e.operationMethod) && le(t)) return a;
		if (a === Le(e.base_, t) || Re(e, t, a)) {
			He(e);
			let n = e.type_ === 1 ? +t : t, r = We(e.scope_, a, e, n);
			return e.copy_[n] = r;
		}
		return a;
	},
	has(e, t) {
		return t in j(e);
	},
	ownKeys(e) {
		return Reflect.ownKeys(j(e));
	},
	set(e, t, n) {
		let r = Be(j(e), t);
		if (r?.set) return r.set.call(e.draft_, n), !0;
		if (!e.modified_) {
			let r = Le(j(e), t), i = r?.[p];
			if (i && i.base_ === n) return e.copy_[t] = n, e.assigned_.set(t, !1), !0;
			if (oe(n, r) && (n !== void 0 || ie(e.base_, t, e.type_))) return !0;
			He(e), Ve(e);
		}
		return e.copy_[t] === n && (n !== void 0 || ie(e.copy_, t, e.type_)) || Number.isNaN(n) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = n, e.assigned_.set(t, !0), Me(e, t, n)), !0;
	},
	deleteProperty(e, t) {
		return He(e), Le(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), Ve(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = j(e), r = Reflect.getOwnPropertyDescriptor(n, t);
		return r && {
			[ee]: !0,
			[y]: e.type_ !== 1 || t !== "length",
			[b]: r[b],
			[te]: n[t]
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
}, Ie = {};
for (let e in Fe) {
	let t = Fe[e];
	Ie[e] = function() {
		let e = arguments;
		return e[0] = e[0][0], t.apply(this, e);
	};
}
Ie.deleteProperty = function(e, t) {
	return Ie.set.call(this, e, t, void 0);
}, Ie.set = function(e, t, n) {
	return Fe.set.call(this, e[0], t, n, e[0]);
};
function Le(e, t) {
	let n = e[p];
	return (n ? j(n) : e)[t];
}
function Re(e, t, n) {
	return e.type_ !== 1 || !e.allIndicesReassigned_ || e.assigned_?.get(t) || !S(n) || n[p] ? !1 : e.baseRefs_.has(n);
}
function ze(e, t, n) {
	let r = Be(t, n);
	return r ? te in r ? r[te] : r.get?.call(e.draft_) : void 0;
}
function Be(e, t) {
	if (!(t in e)) return;
	let n = g(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptor(n, t);
		if (e) return e;
		n = g(n);
	}
}
function Ve(e) {
	e.modified_ || (e.modified_ = !0, e.parent_ && Ve(e.parent_));
}
function He(e) {
	e.copy_ ||= (e.assigned_ = /* @__PURE__ */ new Map(), M(e.base_, e.scope_.immer_.useStrictShallowCopy_));
}
var Ue = class {
	constructor(e) {
		this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (e, t, n) => {
			if (k(e) && !k(t)) {
				let n = t;
				t = e;
				let r = this;
				return function(e = n, ...i) {
					return r.produce(e, (e) => t.call(this, e, ...i));
				};
			}
			k(t) || m(6), n !== void 0 && !k(n) && m(7);
			let r;
			if (S(e)) {
				let i = xe(this), a = We(i, e, void 0), o = !0;
				try {
					r = t(a), o = !1;
				} finally {
					o ? ye(i) : be(i);
				}
				return ve(i, n), Ce(r, i);
			}
			if (!e || !O(e)) {
				if (r = t(e), r === void 0 && (r = e), r === d && (r = void 0), this.autoFreeze_ && N(r, !0), n) {
					let t = [], i = [];
					z(I).generateReplacementPatches_(e, r, {
						patches_: t,
						inversePatches_: i
					}), n(t, i);
				}
				return r;
			}
			m(1, e);
		}, this.produceWithPatches = (e, t) => {
			if (k(e)) return (t, ...n) => this.produceWithPatches(t, (t) => e(t, ...n));
			let n, r;
			return [
				this.produce(e, t, (e, t) => {
					n = e, r = t;
				}),
				n,
				r
			];
		}, A(e?.autoFreeze) && this.setAutoFreeze(e.autoFreeze), A(e?.useStrictShallowCopy) && this.setUseStrictShallowCopy(e.useStrictShallowCopy), A(e?.useStrictIteration) && this.setUseStrictIteration(e.useStrictIteration);
	}
	createDraft(e) {
		S(e) || m(8), x(e) && (e = Ge(e));
		let t = xe(this), n = We(t, e, void 0);
		return n[p].isManual_ = !0, be(t), n;
	}
	finishDraft(e, t) {
		let n = e && e[p];
		(!n || !n.isManual_) && m(9);
		let { scope_: r } = n;
		return ve(r, t), Ce(void 0, r);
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
		let r = z(I).applyPatches_;
		return x(e) ? r(e, t) : this.produce(e, (e) => r(e, t));
	}
};
function We(e, t, n, r) {
	let [i, a] = ce(t) ? z(F).proxyMap_(t, n) : D(t) ? z(F).proxySet_(t, n) : Pe(t, n);
	return (n?.scope_ ?? ge()).drafts_.push(i), a.callbacks_ = n?.callbacks_ ?? [], a.key_ = r, n && r !== void 0 ? Ae(n, a, r) : a.callbacks_.push(function(e) {
		e.mapSetPlugin_?.fixSetContents(a);
		let { patchPlugin_: t } = e;
		a.modified_ && t && t.generatePatches_(a, [], e);
	}), i;
}
function Ge(e) {
	return x(e) || m(10, e), Ke(e);
}
function Ke(e) {
	if (!S(e) || pe(e)) return e;
	let t = e[p], n, r = !0;
	if (t) {
		if (!t.modified_) return t.base_;
		t.finalized_ = !0, n = M(e, t.scope_.immer_.useStrictShallowCopy_), r = t.scope_.immer_.shouldUseStrictIteration();
	} else n = M(e, !0);
	return w(n, (e, t) => {
		ae(n, e, Ke(t));
	}, r), t && (t.finalized_ = !1), n;
}
function qe() {
	function e(n, r = []) {
		if (n.key_ !== void 0) {
			let e = n.parent_.copy_ ?? n.parent_.base_, t = ue(E(e, n.key_)), i = E(e, n.key_);
			if (i === void 0 || i !== n.draft_ && i !== n.base_ && i !== n.copy_ || t != null && t.base_ !== n.base_) return null;
			let a = n.parent_.type_ === 3, o;
			if (a) {
				let e = n.parent_;
				o = Array.from(e.drafts_.keys()).indexOf(n.key_);
			} else o = n.key_;
			if (!(a && e.size > o || ie(e, o))) return null;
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
			if (n = E(n, r), !O(n) || n === null) throw Error(`Cannot resolve path at '${t.join("/")}'`);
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
		w(e.assigned_, (e, l) => {
			let u = E(o, e, c), d = E(s, e, c), f = l ? ie(o, e) ? n : "add" : r;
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
				let t = T(o), n = i[e];
				typeof n != "string" && typeof n != "number" && (n = "" + n), (t === 0 || t === 1) && (n === "__proto__" || n === _) && m(19), k(o) && n === v && m(19), o = E(o, n), (o === null || !O(o)) && m(18, i.join("/"));
			}
			let s = T(o), c = u(t.value), l = i[i.length - 1];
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
		if (!S(e)) return e;
		if (se(e)) return e.map(u);
		if (ce(e)) return new Map(Array.from(e.entries()).map(([e, t]) => [e, u(t)]));
		if (D(e)) return new Set(Array.from(e).map(u));
		let t = Object.create(g(e));
		for (let n in e) t[n] = u(e[n]);
		return ie(e, f) && (t[f] = e[f]), t;
	}
	function h(e) {
		return x(e) ? u(e) : e;
	}
	he(I, {
		applyPatches_: l,
		generatePatches_: i,
		generateReplacementPatches_: c,
		getPath: e
	});
}
globalThis.Iterator?.from;
var Je = new Ue();
Je.produce;
var Ye = /* @__PURE__ */ Je.produceWithPatches.bind(Je), Xe = /* @__PURE__ */ Je.applyPatches.bind(Je), V = (e) => e;
//#endregion
//#region web/mapper/upstream/packages/engine/src/history/patch-history.ts
qe();
var Ze = class {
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
	record(e, t, n, r) {
		if (e.length === 0) return;
		let i = this.#e.at(-1);
		n && i?.group === n ? this.#e[this.#e.length - 1] = {
			group: n,
			...(i.before ?? r) === void 0 ? {} : { before: i.before ?? r },
			patches: [...i.patches, ...e],
			inversePatches: [...t, ...i.inversePatches]
		} : (this.#e.push({
			patches: e,
			inversePatches: t,
			...n ? { group: n } : {},
			...r === void 0 ? {} : { before: r }
		}), this.#e.length > 100 && this.#e.shift()), this.#t.length = 0;
	}
	undo(e) {
		let t = this.#e.pop();
		return t ? (this.#t.push(t.before === void 0 ? t : {
			...t,
			after: e
		}), t.before ?? Xe(e, t.inversePatches)) : e;
	}
	redo(e) {
		let t = this.#t.pop();
		return t ? (this.#e.push(t), t.after ?? Xe(e, t.patches)) : e;
	}
}, Qe = 6371008.8;
function $e(e) {
	return e.segments.reduce((e, t) => e + (t.distanceMeters ?? H(t.geometry)), 0);
}
function et(e) {
	let t = tt(e);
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
function tt(e) {
	if (e.segments.length === 0) return;
	let t = [];
	for (let [n, r] of e.segments.entries()) {
		if (!r.elevations || r.elevations.length !== r.geometry.coordinates.length) return;
		t.push(...r.elevations.slice(n === 0 ? 0 : 1));
	}
	return t.length > 0 ? t : void 0;
}
function H(e) {
	return e.coordinates.slice(1).reduce((t, n, r) => {
		let i = e.coordinates[r];
		return i ? t + U(i, n) : t;
	}, 0);
}
function U(e, t) {
	let n = nt(t.latitude - e.latitude), r = nt(t.longitude - e.longitude), i = nt(e.latitude), a = nt(t.latitude), o = Math.sin(n / 2) ** 2 + Math.cos(i) * Math.cos(a) * Math.sin(r / 2) ** 2;
	return 2 * Qe * Math.asin(Math.sqrt(o));
}
function nt(e) {
	return e * Math.PI / 180;
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/line-position.ts
function rt(e, t) {
	let n = st(e), r = dt(n);
	if (r === 0) return 0;
	let i = 0, a = {
		distanceSquared: Infinity,
		offset: 0
	};
	for (let o = 0; o < e.coordinates.length - 1; o += 1) {
		let s = e.coordinates[o], c = e.coordinates[o + 1], l = n[o] ?? 0;
		if (!s || !c) continue;
		let u = ct(t, s, c);
		u.distanceSquared < a.distanceSquared && (a = {
			distanceSquared: u.distanceSquared,
			offset: (i + l * u.ratio) / r
		}), i += l;
	}
	return a.offset;
}
function it(e, t, n) {
	let r = ut(Math.min(t, n)), i = ut(Math.max(t, n)), a = st(e), o = dt(a);
	if (o === 0) return {
		type: "LineString",
		coordinates: []
	};
	let s = [ot(e, a, o, r)], c = 0;
	for (let t = 1; t < e.coordinates.length - 1; t += 1) {
		c += a[t - 1] ?? 0;
		let n = c / o, l = e.coordinates[t];
		l && n > r && n < i && s.push(l);
	}
	return s.push(ot(e, a, o, i)), {
		type: "LineString",
		coordinates: s
	};
}
function at(e, t) {
	let n = e.coordinates[0];
	if (!n) return;
	let r = st(e), i = dt(r);
	return i === 0 ? n : ot(e, r, i, ut(t));
}
function ot(e, t, n, r) {
	let i = n * r, a = 0;
	for (let n = 0; n < t.length; n += 1) {
		let r = t[n] ?? 0, o = e.coordinates[n], s = e.coordinates[n + 1];
		if (o && s && a + r >= i) return lt(o, s, r === 0 ? 0 : (i - a) / r);
		a += r;
	}
	return e.coordinates.at(-1) ?? {
		longitude: 0,
		latitude: 0
	};
}
function st(e) {
	return e.coordinates.slice(1).map((t, n) => U(e.coordinates[n] ?? t, t));
}
function ct(e, t, n) {
	let r = Math.cos(e.latitude * Math.PI / 180), i = (e.longitude - t.longitude) * r, a = e.latitude - t.latitude, o = (n.longitude - t.longitude) * r, s = n.latitude - t.latitude, c = o * o + s * s, l = c === 0 ? 0 : ut((i * o + a * s) / c);
	return {
		ratio: l,
		distanceSquared: (i - o * l) ** 2 + (a - s * l) ** 2
	};
}
function lt(e, t, n) {
	return {
		longitude: e.longitude + (t.longitude - e.longitude) * n,
		latitude: e.latitude + (t.latitude - e.latitude) * n
	};
}
function ut(e) {
	return Math.max(0, Math.min(1, e));
}
function dt(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/variant-branch-assignment.ts
function ft(e, t, n) {
	let r = mt(e, t);
	if (r.branchAssignments?.some((e) => e.branchId === n)) return !1;
	let i = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!i) throw ht(`Branch ${n} was not found.`);
	let a = r.waypointIds ?? [], o = r.traversal ?? [], s = a.indexOf(i.startWaypointId), c = a.indexOf(i.endWaypointId);
	if (s === -1 || c <= s || c > o.length) throw ht("This branch does not connect to the selected variant.");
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
function pt(e, t, n) {
	let r = mt(e, t), i = r.branchAssignments ?? [], a = i.findIndex((e) => e.branchId === n);
	if (a === -1) return !1;
	let o = i[a], s = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!s) throw ht(`Branch ${n} was not found.`);
	let c = r.waypointIds ?? [], l = r.traversal ?? [], u = c.indexOf(s.startWaypointId), d = c.indexOf(s.endWaypointId), f = l.slice(u, d);
	if (u === -1 || d <= u || f.length !== s.traversal.length || f.some(({ segmentId: e }, t) => e !== s.traversal[t]?.segmentId)) throw ht("Remove the newer branch choice first.");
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
function mt(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new u("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function ht(e) {
	return new u("invalid_variant_branch", e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/apply-command.ts
var gt = 10;
function _t(e, t, n) {
	vt(t) && yt(e, n);
	let r = bt(e, t, n);
	return r && (Nt(e), e.updatedAt = n.now()), r;
}
function vt(e) {
	return e.type === "waypoint.move" || e.type === "waypoint.insert" || e.type === "segments.replace";
}
function yt(e, t) {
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
	r.waypoints.push(...V(d)), r.segments.push(...V(f));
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
function bt(e, t, n) {
	switch (t.type) {
		case "route.rename": return zt(e, t);
		case "route.style.update": return Bt(e, t);
		case "route.labels.update": return Ht(e, t);
		case "route.extension.set": return xt(e, t);
		case "route.reverse": return Ut(e);
		case "route.closeLoop": return Wt(e);
		case "route.openLoop": return Gt(e);
		case "route.clear": return Kt(e);
		case "route.geometryLock": return qt(e, t);
		case "variant.add": return St(e, t, n);
		case "variant.update": return Ct(e, t);
		case "variant.select": return wt(e, t);
		case "variant.remove": return Et(e, t);
		case "variant.branch.add": return Dt(e, t, n);
		case "variant.branch.assign": return Ot(e, t);
		case "variant.branch.unassign": return kt(e, t);
		case "waypoint.add": return Jt(e, t, n);
		case "waypoint.insert": return Yt(e, t, n);
		case "waypoint.move": return $t(e, t);
		case "waypoint.remove": return en(e, t);
		case "waypoint.reorder": return tn(e, t);
		case "annotationType.add": return nn(e, t, n);
		case "annotationType.update": return rn(e, t);
		case "annotationType.remove": return an(e, t);
		case "marker.add": return sn(e, t, n);
		case "marker.update": return cn(e, t);
		case "marker.variants.set": return ln(e, t);
		case "marker.remove": return un(e, t);
		case "section.add": return gn(e, t, n);
		case "section.addRange": return _n(e, t, n);
		case "section.update": return xn(e, t);
		case "section.variants.set": return wn(e, t);
		case "section.remove": return Tn(e, t);
		case "segments.replace": return Rt(e, t);
		default: return Nn(t);
	}
}
function xt(e, t) {
	let n = t.pluginId.trim(), r = e;
	if (!n) throw new u("invalid_plugin_id", "A route extension needs a plugin id.");
	return t.value === null ? r.extensions?.[n] !== void 0 && (delete r.extensions[n], Object.keys(r.extensions).length === 0 && delete r.extensions, !0) : (r.extensions ??= {}, r.extensions[n] = t.value, !0);
}
function St(e, t, n) {
	let r = t.name.trim();
	if (!r) throw new u("invalid_variant_name", "Variant name cannot be empty.");
	e.variants ??= [], Pt(e);
	let i = e.activeVariantId, a = n.createId();
	return e.variants.push({
		id: a,
		name: r,
		...i === void 0 ? {} : { sourceVariantId: i },
		...jt(e),
		style: {
			...e.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? e.style.color
	}), e.activeVariantId = a, e.style = { ...e.variants.at(-1).style }, !0;
}
function Ct(e, t) {
	let n = W(e, t.variantId), r = !1;
	if (t.name !== void 0) {
		let e = t.name.trim();
		if (!e) throw new u("invalid_variant_name", "Variant name cannot be empty.");
		n.name !== e && (n.name = e, r = !0);
	}
	return t.color === null && n.color !== void 0 && (delete n.color, n.style && delete n.style.color, r = !0), typeof t.color == "string" && n.color !== t.color && (n.color = t.color, n.style ??= {}, n.style.color = t.color, r = !0), t.style?.gradientAnimation && Vt(e, t.style.gradientAnimation), t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, V(t.style)), typeof t.style.color == "string" && (n.color = t.style.color), r = !0), r && e.activeVariantId === n.id && (e.style = { ...n.style }, n.color && (e.style.color = n.color)), r;
}
function wt(e, t) {
	if (e.activeVariantId === t.variantId) return !1;
	let n = W(e, t.variantId);
	return Tt(e, n), e.activeVariantId = n.id, Mt(e, n), !0;
}
function Tt(e, t) {
	for (let n of t.sections ?? []) {
		let r = e.sections.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = An(e, t, r.start), a = An(e, t, r.end);
		if (!i || !a) continue;
		let o = jn(t, i, a);
		n.start = V(o[0]), n.end = V(o[1]);
	}
	for (let n of t.markers ?? []) {
		let r = e.markers.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = An(e, t, r.anchor);
		i && (n.anchor = V(i));
	}
}
function Et(e, t) {
	let n = e.variants ?? [], r = n.findIndex(({ id: e }) => e === t.variantId);
	r === -1 && W(e, t.variantId), n.splice(r, 1);
	for (let e of n) e.sourceVariantId === t.variantId && delete e.sourceVariantId;
	if (e.activeVariantId !== t.variantId) return Ft(e), !0;
	let i = n[Math.min(r, n.length - 1)];
	return i ? (e.activeVariantId = i.id, Mt(e, i)) : delete e.activeVariantId, Ft(e), !0;
}
function Dt(e, t, n) {
	let r = W(e, t.sourceVariantId), i = t.name.trim();
	if (!i) throw At("A branch variant needs a name.");
	let a = r.waypointIds ?? [], o = a.indexOf(t.startWaypointId), s = a.indexOf(t.endWaypointId);
	if (o === -1 || s <= o) throw At("The branch must rejoin at a later waypoint.");
	if (t.legs.length !== t.via.length + 1) throw At("The routed branch does not match its shaping points.");
	let c = Pt(e), l = n.createId(), u = t.via.map((e) => ({
		id: n.createId(),
		coordinate: e
	}));
	c.waypoints.push(...V(u));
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
	c.segments.push(...V(f));
	let p = r.traversal ?? [];
	if (s > p.length) throw At("The source variant has an incomplete traversal.");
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
	c.branches ??= [], c.branches.push(V({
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
	return e.variants ??= [], e.variants.push(V(b)), e.activeVariantId = l, Mt(e, V(b)), !0;
}
function Ot(e, t) {
	let n = ft(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Mt(e, W(e, t.variantId)), n;
}
function kt(e, t) {
	let n = pt(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Mt(e, W(e, t.variantId)), n;
}
function At(e) {
	return new u("invalid_variant_branch", e);
}
function W(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new u("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function jt(e) {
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
function Mt(e, t) {
	let n = Pt(e), r = e.style.gradientAnimation;
	e.style = {
		...t.style,
		gradientAnimation: r
	}, t.color && !e.style.color && (e.style.color = t.color), e.closed = t.closed ?? !1, e.geometryLocked = t.geometryLocked ?? !1, e.waypoints = V((t.waypointIds ?? []).flatMap((e) => {
		let t = n.waypoints.find((t) => t.id === e);
		return t ? [t] : [];
	})), e.segments = V((t.traversal ?? []).flatMap(({ segmentId: e, direction: t }) => {
		let r = n.segments.find(({ id: t }) => t === e);
		return r ? [t === "forward" ? r : Lt(r)] : [];
	})), e.sections = V(t.sections ?? []), e.markers = V(t.markers ?? []);
}
function Nt(e) {
	let t = e.variants?.find(({ id: t }) => t === e.activeVariantId);
	if (!t) return;
	let n = Pt(e), r = new Map(t.traversal?.map(({ segmentId: e, direction: t }) => [e, t]));
	It(n.waypoints, e.waypoints), It(n.segments, e.segments.map((e) => r.get(e.id) === "reverse" ? Lt(e) : e)), Object.assign(t, V(jt(e))), t.traversal = e.segments.map(({ id: e }) => ({
		segmentId: e,
		direction: r.get(e) ?? "forward"
	}));
}
function Pt(e) {
	return e.variantNetwork ??= {
		waypoints: V([...e.waypoints]),
		segments: V([...e.segments])
	}, e.variantNetwork;
}
function Ft(e) {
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
function It(e, t) {
	for (let n of t) {
		let t = e.findIndex(({ id: e }) => e === n.id);
		t === -1 ? e.push(n) : e[t] = n;
	}
}
function Lt(e) {
	return V({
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
function Rt(e, t) {
	G(e);
	let n = new Set(e.waypoints.map(({ id: e }) => e)), r = t.segments.find(({ startWaypointId: e, endWaypointId: t }) => !n.has(e) || !n.has(t));
	if (r) throw new u("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	return e.segments = V(t.segments), !0;
}
function zt(e, t) {
	let n = t.name.trim();
	if (!n) throw new u("invalid_route_name", "Route name cannot be empty.");
	return n !== e.name && (e.name = n, !0);
}
function Bt(e, t) {
	return Object.assign(e.style, V(t.style)), t.style.gradientAnimation && Vt(e, t.style.gradientAnimation), !0;
}
function Vt(e, t) {
	e.style.gradientAnimation = { ...t };
	for (let n of e.variants ?? []) n.style ??= {}, n.style.gradientAnimation = { ...t };
}
function Ht(e, t) {
	return e.labels ??= {}, Object.assign(e.labels, t.labels), !0;
}
function Ut(e) {
	return G(e), e.waypoints.length < 2 ? !1 : (e.waypoints.reverse(), Mn(e, new Set(e.segments.map(({ id: e }) => e))), !0);
}
function Wt(e) {
	if (G(e), e.closed) return !1;
	if (e.waypoints.length < 2) throw new u("insufficient_waypoints", "A loop requires at least two waypoints.");
	return e.closed = !0, !0;
}
function Gt(e) {
	if (G(e), !e.closed) return !1;
	e.closed = !1;
	let t = e.waypoints[0], n = e.waypoints.at(-1);
	return t && n && Mn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: r }) => e === n.id && r === t.id).map(({ id: e }) => e))), !0;
}
function Kt(e) {
	return !e.closed && !e.geometryLocked && e.waypoints.length === 0 && e.segments.length === 0 && e.sections.length === 0 && e.markers.length === 0 && (e.variants?.length ?? 0) === 0 ? !1 : (e.closed = !1, e.geometryLocked = !1, e.waypoints = [], e.segments = [], e.sections = [], e.markers = [], e.variants = [], delete e.activeVariantId, delete e.variantNetwork, !0);
}
function qt(e, t) {
	return e.geometryLocked !== t.locked && (e.geometryLocked = t.locked, !0);
}
function Jt(e, t, n) {
	G(e);
	let r = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.push(V(r)), !0;
}
function Yt(e, t, n) {
	G(e);
	let r = e.segments.find(({ id: e }) => e === t.segmentId);
	if (!r) throw new u("segment_not_found", `Segment ${t.segmentId} was not found.`);
	let i = e.waypoints.findIndex(({ id: e }) => e === r.startWaypointId);
	if (i === -1) throw new u("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	let a = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.splice(i + 1, 0, V(a)), Xt(e, r, a, n.createId()), !0;
}
function Xt(e, t, n, r) {
	let i = rt(t.geometry, n.coordinate), a = it(t.geometry, 0, i), o = it(t.geometry, i, 1), s = e.waypoints.find(({ id: e }) => e === t.startWaypointId)?.coordinate, c = e.waypoints.find(({ id: e }) => e === t.endWaypointId)?.coordinate, l = e.segments.findIndex(({ id: e }) => e === t.id);
	e.segments.splice(l, 1, V({
		id: t.id,
		startWaypointId: t.startWaypointId,
		endWaypointId: n.id,
		geometry: Zt(a, n.coordinate, "end", s),
		...t.source ? { source: t.source } : {}
	}), V({
		id: r,
		startWaypointId: n.id,
		endWaypointId: t.endWaypointId,
		geometry: Zt(o, n.coordinate, "start", c),
		...t.source ? { source: t.source } : {}
	})), Qt(e, t.id, r, i);
}
function Zt(e, t, n, r) {
	let i = [...e.coordinates];
	return i.length === 0 && r ? {
		type: "LineString",
		coordinates: n === "start" ? [t, r] : [r, t]
	} : (n === "start" ? i[0] = t : i[i.length - 1] = t, {
		type: "LineString",
		coordinates: i
	});
}
function Qt(e, t, n, r) {
	let i = [...e.markers.map(({ anchor: e }) => e), ...e.sections.flatMap(({ start: e, end: t }) => [e, t])];
	for (let e of i) e.segmentId === t && (e.offset <= r ? e.offset = r === 0 ? 1 : e.offset / r : (e.segmentId = n, e.offset = r === 1 ? 0 : (e.offset - r) / (1 - r)));
}
function $t(e, t) {
	G(e);
	let n = e.waypoints.find(({ id: e }) => e === t.waypointId);
	if (!n) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	let { latitude: r, longitude: i } = t.coordinate;
	return n.coordinate.latitude === r && n.coordinate.longitude === i ? !1 : (n.coordinate = V(t.coordinate), !0);
}
function en(e, t) {
	G(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	return e.waypoints.splice(n, 1), Mn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: n }) => e === t.waypointId || n === t.waypointId).map(({ id: e }) => e))), !0;
}
function tn(e, t) {
	G(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new u("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	if (!Number.isInteger(t.toIndex) || t.toIndex < 0 || t.toIndex >= e.waypoints.length) throw new u("invalid_waypoint_index", `Waypoint index ${t.toIndex} is outside the route.`);
	if (n === t.toIndex) return !1;
	let [r] = e.waypoints.splice(n, 1);
	return r ? (e.waypoints.splice(t.toIndex, 0, r), Mn(e, new Set(e.segments.map(({ id: e }) => e))), !0) : !1;
}
function nn(e, t, n) {
	let r = t.label.trim();
	if (!r) throw new u("invalid_route_name", "Annotation type label cannot be empty.");
	let i = {
		id: n.createId(),
		label: r,
		color: t.color,
		...t.icon?.trim() ? { icon: t.icon.trim() } : {},
		...t.markerPresentation ? { markerPresentation: t.markerPresentation } : {}
	};
	return e.annotationTypes.push(V(i)), !0;
}
function rn(e, t) {
	let n = e.annotationTypes.find(({ id: e }) => e === t.annotationTypeId);
	if (!n) throw on(t.annotationTypeId);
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
	return t.markerPresentation === null && n.markerPresentation !== void 0 ? (delete n.markerPresentation, r = !0) : t.markerPresentation && JSON.stringify(t.markerPresentation) !== JSON.stringify(n.markerPresentation) && (n.markerPresentation = V(t.markerPresentation), r = !0), r;
}
function an(e, t) {
	let n = e.annotationTypes.findIndex(({ id: e }) => e === t.annotationTypeId);
	if (n === -1) throw on(t.annotationTypeId);
	if (e.sections.some(({ annotationTypeId: e }) => e === t.annotationTypeId) || e.markers.some(({ annotationTypeId: e }) => e === t.annotationTypeId)) throw new u("annotation_type_in_use", `Annotation type ${t.annotationTypeId} is in use.`);
	return e.annotationTypes.splice(n, 1), !0;
}
function on(e) {
	return new u("annotation_type_not_found", `Annotation type ${e} was not found.`);
}
function sn(e, t, n) {
	hn(e, t.anchor), mn(e, t.annotationTypeId);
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
	return e.markers.push(V(r)), t.variantScope === "all" && dn(e, r), !0;
}
function cn(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = !1;
	if (t.kind === null && n.kind !== void 0 ? (delete n.kind, r = !0) : typeof t.kind == "string" && t.kind !== n.kind && (n.kind = t.kind, r = !0), t.anchor && (hn(e, t.anchor), (n.anchor.segmentId !== t.anchor.segmentId || n.anchor.offset !== t.anchor.offset) && (n.anchor = V(t.anchor), r = !0)), t.annotationTypeId === null && n.annotationTypeId !== void 0 ? (delete n.annotationTypeId, r = !0) : typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId && (mn(e, t.annotationTypeId), n.annotationTypeId = t.annotationTypeId, r = !0), t.label === null && n.label !== void 0) delete n.label, r = !0;
	else if (typeof t.label == "string") {
		let e = t.label.trim();
		n.label !== e && (n.label = e, r = !0);
	}
	return t.presentation === null && n.presentation !== void 0 ? (delete n.presentation, r = !0) : t.presentation && JSON.stringify(t.presentation) !== JSON.stringify(n.presentation) && (n.presentation = V(t.presentation), r = !0), t.data === null && n.data !== void 0 ? (delete n.data, r = !0) : t.data && JSON.stringify(t.data) !== JSON.stringify(n.data) && (n.data = t.data, r = !0), r && fn(e, n), r;
}
function ln(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) W(e, t);
	let a = pn(e.segments, n.anchor);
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
		let c = t.id === e.activeVariantId ? n.anchor : kn(e, t, [a, a], [n.anchor, n.anchor])?.[0];
		if (!c) throw new u("invalid_route_anchor", `Marker could not be placed on route ${t.name}.`);
		let l = V({
			...s,
			anchor: c
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.markers ??= [], t.markers.push(l));
	}
	return o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, n.variantIds = [...i], !0;
}
function un(e, t) {
	let n = e.markers.findIndex(({ id: e }) => e === t.markerId);
	if (n === -1) throw new u("marker_not_found", `Marker ${t.markerId} was not found.`);
	let [r] = e.markers.splice(n, 1);
	if (r?.variantIds) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.markers = t.markers?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function dn(e, t) {
	let n = pn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = kn(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && (r.markers ??= [], r.markers.push(V({
			...t,
			anchor: i
		})));
	}
}
function fn(e, t) {
	if (!t.variantIds) return;
	let n = pn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId || !t.variantIds.includes(r.id)) continue;
		let i = r.markers?.find(({ id: e }) => e === t.id), a = kn(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && a && (Object.assign(i, V({
			...t,
			anchor: a
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function pn(e, t) {
	let n = e.map(({ geometry: e }) => H(e)), r = n.reduce((e, t) => e + t, 0), i = e.findIndex(({ id: e }) => e === t.segmentId);
	if (r !== 0 && i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
}
function mn(e, t) {
	if (t !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t)) throw on(t);
}
function hn(e, t) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId) || !bn(t.offset)) throw new u("invalid_route_anchor", "Marker anchor must be on the route.");
}
function gn(e, t, n) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId)) throw new u("segment_not_found", `Segment ${t.segmentId} was not found.`);
	return vn(e, {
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
function _n(e, t, n) {
	return vn(e, t, n);
}
function vn(e, t, n) {
	let [r, i] = yn(e, t.start, t.end);
	if (t.annotationTypeId !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw on(t.annotationTypeId);
	let a = {
		id: n.createId(),
		start: r,
		end: i,
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.name === void 0 ? {} : { name: t.name.trim() },
		...t.style === void 0 ? {} : { style: t.style },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope }
	};
	return e.sections.push(V(a)), t.variantScope === "all" && En(e, a), !0;
}
function yn(e, t, n) {
	let r = e.segments.findIndex(({ id: e }) => e === t.segmentId), i = e.segments.findIndex(({ id: e }) => e === n.segmentId);
	if (r === -1 || i === -1 || !bn(t.offset) || !bn(n.offset)) throw new u("invalid_route_anchor", "Section anchors must be on the route.");
	return r > i || r === i && t.offset > n.offset ? [n, t] : [t, n];
}
function bn(e) {
	return Number.isFinite(e) && e >= 0 && e <= 1;
}
function xn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = !1;
	if (t.start || t.end) {
		let [i, a] = yn(e, t.start ?? n.start, t.end ?? n.end);
		(i.segmentId !== n.start.segmentId || i.offset !== n.start.offset || a.segmentId !== n.end.segmentId || a.offset !== n.end.offset) && (n.start = V(i), n.end = V(a), r = !0);
	}
	if (t.name === null && n.name !== void 0 && (delete n.name, r = !0), typeof t.name == "string") {
		let e = t.name.trim();
		n.name !== e && (n.name = e, r = !0);
	}
	if (t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, V(t.style)), r = !0), t.annotationTypeId === null && n.annotationTypeId !== void 0) delete n.annotationTypeId, r = !0;
	else if (typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId) {
		if (!e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw on(t.annotationTypeId);
		n.annotationTypeId = t.annotationTypeId, r = !0;
	}
	if (t.externalReferences !== void 0) {
		let e = t.externalReferences?.map(Sn) ?? [];
		Cn(n.externalReferences ?? [], e) || (e.length === 0 ? delete n.externalReferences : n.externalReferences = V(e), r = !0);
	}
	return r && t.applyTo === "linked" && Dn(e, n), r;
}
function Sn(e) {
	let t = e.providerId.trim(), n = e.externalId.trim(), r = e.url.trim();
	if (!t || !n || !r) throw new u("invalid_external_reference", "External references require a provider, identifier, and URL.");
	return {
		providerId: t,
		externalId: n,
		url: r,
		...e.label?.trim() ? { label: e.label.trim() } : {}
	};
}
function Cn(e, t) {
	return e.length === t.length && e.every((e, n) => {
		let r = t[n];
		return r !== void 0 && e.providerId === r.providerId && e.externalId === r.externalId && e.url === r.url && e.label === r.label;
	});
}
function wn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) W(e, t);
	let a = On(e.segments, n);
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
		let c = t.id === e.activeVariantId ? [n.start, n.end] : kn(e, t, a, [n.start, n.end]);
		if (!c) throw new u("invalid_route_anchor", `Section could not be placed on route ${t.name}.`);
		let l = V({
			...s,
			start: c[0],
			end: c[1]
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.sections ??= [], t.sections.push(l));
	}
	let c = e.activeVariantId;
	return c && !i.has(c) ? e.sections = e.sections.filter(({ id: e }) => e !== n.id) : o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, !0;
}
function Tn(e, t) {
	let n = e.sections.findIndex(({ id: e }) => e === t.sectionId);
	if (n === -1) throw new u("section_not_found", `Section ${t.sectionId} was not found.`);
	let [r] = e.sections.splice(n, 1);
	if (r) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.sections = t.sections?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function En(e, t) {
	let n = On(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = kn(e, r, n, [t.start, t.end]);
		i && (r.sections ??= [], r.sections.push(V({
			...t,
			start: i[0],
			end: i[1]
		})));
	}
}
function Dn(e, t) {
	let n = On(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = r.sections?.find(({ id: e }) => e === t.id), a = kn(e, r, n, [t.start, t.end]);
		i && a && (Object.assign(i, V({
			...t,
			start: a[0],
			end: a[1]
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function On(e, t) {
	let n = e.map(({ geometry: e }) => H(e)), r = n.reduce((e, t) => e + t, 0);
	if (r === 0) return;
	let i = (t) => {
		let i = e.findIndex(({ id: e }) => e === t.segmentId);
		if (i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
	}, a = i(t.start), o = i(t.end);
	return a === void 0 || o === void 0 ? void 0 : [a, o];
}
function kn(e, t, n, r) {
	let i = e.variantNetwork;
	if (!i || !t.traversal) return;
	let a = t.traversal.flatMap(({ segmentId: e, direction: t }) => {
		let n = i.segments.find(({ id: t }) => t === e);
		return n ? [{
			segmentId: e,
			direction: t,
			length: H(n.geometry)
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
	}, c = An(e, t, r[0]) ?? s(n[0]), l = An(e, t, r[1]) ?? s(n[1]);
	if (c && l) return jn(t, c, l);
}
function An(e, t, n) {
	let r = e.variantNetwork, i = e.segments.find(({ id: e }) => e === n.segmentId), a = i ? at(i.geometry, n.offset) : void 0;
	if (!r || !a) return;
	let o;
	for (let { segmentId: e, direction: n } of t.traversal ?? []) {
		let t = r.segments.find(({ id: t }) => t === e);
		if (!t) continue;
		let i = rt(t.geometry, a), s = at(t.geometry, i);
		if (!s) continue;
		let c = U(a, s);
		(!o || c < o.distanceMeters) && (o = {
			anchor: {
				segmentId: e,
				offset: n === "forward" ? i : 1 - i
			},
			distanceMeters: c
		});
	}
	return o && o.distanceMeters <= gt ? o.anchor : void 0;
}
function jn(e, t, n) {
	let r = e.traversal ?? [], i = r.findIndex(({ segmentId: e }) => e === t.segmentId), a = r.findIndex(({ segmentId: e }) => e === n.segmentId);
	return i > a || i === a && t.offset > n.offset ? [n, t] : [t, n];
}
function Mn(e, t) {
	e.segments = e.segments.filter(({ id: e }) => !t.has(e)), e.sections = e.sections.filter(({ start: e, end: n }) => !t.has(e.segmentId) && !t.has(n.segmentId)), e.markers = e.markers.filter(({ anchor: e }) => !t.has(e.segmentId));
}
function G(e) {
	if (e.geometryLocked) throw new u("geometry_locked", "Route geometry is locked.");
}
function Nn(e) {
	throw Error(`Unhandled command: ${JSON.stringify(e)}`);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/route-editor.ts
var Pn = class {
	#e;
	#t = new Ze();
	#n = /* @__PURE__ */ new Set();
	#r;
	#i;
	constructor(e, t = {}) {
		this.#e = N(i(e), !0), this.#r = t.createId ?? (() => crypto.randomUUID()), this.#i = t.now ?? (() => /* @__PURE__ */ new Date());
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
		let n = this.#e, [r, i, a] = Ye(this.#e, (t) => {
			_t(t, e, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, Fn(e) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "command",
			command: e
		}), r;
	}
	executeAll(e, t = {}) {
		let n = this.#e, [r, i, a] = Ye(this.#e, (t) => {
			for (let n of e) _t(t, n, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, e.some(Fn) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "commands",
			commands: e
		}), r;
	}
	replaceDocument(e) {
		return this.#e = N(i(e), !0), this.#t.clear(), this.#a({ type: "document.replace" }), this.#e;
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
function Fn(e) {
	return e.type.startsWith("waypoint.") || e.type === "segments.replace" || [
		"route.clear",
		"route.reverse",
		"route.closeLoop",
		"route.openLoop",
		"variant.add",
		"variant.remove",
		"variant.select",
		"variant.branch.add",
		"variant.branch.assign",
		"variant.branch.unassign"
	].includes(e.type);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/coordinate.ts
function In(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function Ln(e, t) {
	let n;
	for (let r of e.segments) {
		let e = rt(r.geometry, t), i = at(r.geometry, e);
		if (!i) continue;
		let a = U(i, t);
		(!n || a < n.distanceMeters) && (n = {
			anchor: {
				segmentId: r.id,
				offset: e
			},
			distanceMeters: a
		});
	}
	return n?.anchor;
}
function Rn(e, t) {
	let n = e.segments.map(({ geometry: e }) => H(e)), r = Vn(n), i = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (i !== -1 && r !== 0) return (Vn(n.slice(0, i)) + (n[i] ?? 0) * Bn(t.offset)) / r;
}
function zn(e, t) {
	let n = e.segments.map(({ geometry: e }) => H(e)), r = Vn(n);
	if (r === 0) return;
	let i = r * Bn(t), a = 0;
	for (let [t, r] of e.segments.entries()) {
		let o = n[t] ?? 0;
		if (a + o >= i || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: o === 0 ? 0 : (i - a) / o
		};
		a += o;
	}
}
function Bn(e) {
	return Math.max(0, Math.min(1, e));
}
function Vn(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-line-style.ts
function Hn(e, t = 0) {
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
function Un(e, t, n, r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Map()) {
	let a = new Map(e.segments.map((e) => [e.id, e])), o = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.markers.flatMap((e) => {
			let s = a.get(e.anchor.segmentId), c = s ? at(s.geometry, e.anchor.offset) : void 0;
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
					coordinates: e.id === t && n ? n : qn(c)
				}
			}];
		})
	};
}
function Wn(e, t, n) {
	let r = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((i) => {
			let a = i.annotationTypeId ? r.get(i.annotationTypeId) : void 0;
			return ["start", "end"].flatMap((r) => {
				let o = i[r], s = e.segments.find(({ id: e }) => e === o.segmentId), c = s ? at(s.geometry, o.offset) : void 0;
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
						coordinates: l || qn(c)
					}
				}];
			});
		})
	};
}
function Gn(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = Kn(e, n);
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
					coordinates: r.map(qn)
				}
			}];
		})
	};
}
function Kn(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return [];
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = it(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.longitude !== e.longitude || t.latitude !== e.latitude) && i.push(e);
		}
	}
	return i;
}
function qn(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var K = "the-mapper-route-alternatives", Jn = "the-mapper-route-alternatives-casing", Yn = "the-mapper-route-alternatives", Xn = "the-mapper-route-alternatives-labels", Zn = "the-mapper-route-alternatives-hit-area", q = "the-mapper-route", Qn = "the-mapper-route-shadow", $n = "the-mapper-route-casing", er = "the-mapper-route", tr = "the-mapper-route-pattern", J = "the-mapper-route-arrows", nr = "the-mapper-route-label", rr = "the-mapper-route-overlays", ir = "the-mapper-route-overlays-dashed", ar = "the-mapper-route-overlays-dotted", or = "the-mapper-direction-", sr = "the-mapper-pattern-", cr = "the-mapper-route-drag", lr = "the-mapper-route-drag", ur = "the-mapper-route-hit-area", dr = "the-mapper-route-hit-area", fr = "the-mapper-sections", pr = "the-mapper-section-casing", mr = "the-mapper-sections", hr = "the-mapper-section-patterns", gr = "the-mapper-section-labels", _r = "the-mapper-section-boundaries", vr = "the-mapper-section-boundary-shadows", yr = "the-mapper-section-boundaries", br = "the-mapper-section-boundary-labels", xr = "the-mapper-markers", Sr = "the-mapper-marker-shadows", Cr = "the-mapper-markers", wr = "the-mapper-marker-assets", Tr = "the-mapper-marker-overlap-assets", Er = "the-mapper-marker-labels", Dr = "the-mapper-marker-text", Or = "the-mapper-marker-asset-", Y = "the-mapper-waypoints", kr = "the-mapper-waypoint-hit-area", Ar = "the-mapper-waypoint-shadows", jr = "the-mapper-waypoints", Mr = "the-mapper-waypoint-labels", Nr = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new Pr(e, t, this.runtime, this.options);
	}
}, Pr = class {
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
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? li(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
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
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && X(this.map, cr).setData(ni())), this.document = this.options.decorativePatterns === !1 ? li(e) : e, this.render();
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
			X(this.map, K).setData(ei(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(jr, "visibility", t), this.map.setLayoutProperty(kr, "visibility", t), this.map.setLayoutProperty(Ar, "visibility", t), this.map.setLayoutProperty(Mr, "visibility", t);
	}
	fitToRoute() {
		let e = Xr(this.document), t = e[0];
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
		this.map.addSource(K, {
			type: "geojson",
			data: ei(this.alternatives)
		}), this.map.addLayer({
			id: Jn,
			type: "line",
			source: K,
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
			id: Yn,
			type: "line",
			source: K,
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
			id: Xn,
			type: "symbol",
			source: K,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 11,
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#334155",
				"text-halo-color": "rgba(255,255,255,0.92)",
				"text-halo-width": 3
			}
		}), this.map.addLayer({
			id: Zn,
			type: "line",
			source: K,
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
		}), this.map.on("mouseenter", Zn, () => {
			this.map.getCanvas().style.cursor = "pointer";
		}), this.map.on("mouseleave", Zn, () => {
			this.map.getCanvas().style.cursor = "";
		}), this.renderAlternativeStyles(), this.map.addSource(q, {
			type: "geojson",
			data: Zr(this.document),
			lineMetrics: !0
		}), this.map.addLayer({
			id: Qn,
			type: "line",
			source: q,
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
			id: $n,
			type: "line",
			source: q,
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
			id: er,
			type: "line",
			source: q,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			}
		});
		for (let e of Rr()) {
			let t = Hr(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		for (let e of this.options.linePatterns ?? []) {
			let t = Hr(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		this.map.addLayer({
			id: tr,
			type: "line",
			source: q,
			layout: {
				"line-cap": "round",
				"line-join": "round",
				visibility: "none"
			},
			paint: {
				"line-pattern": Hr("dots"),
				"line-width": 5
			}
		});
		for (let e of Lr()) {
			let t = Vr(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		for (let e of this.options.directionIcons ?? []) {
			let t = Vr(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		this.map.addLayer({
			id: rr,
			type: "line",
			source: K,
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
			id: ir,
			type: "line",
			source: K,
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
			id: ar,
			type: "line",
			source: K,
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
			id: J,
			type: "symbol",
			source: q,
			layout: {
				"symbol-placement": "line",
				"symbol-spacing": 160,
				"icon-image": Vr("chevron"),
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
			id: nr,
			type: "symbol",
			source: q,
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
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#0f172a",
				"text-halo-color": "rgba(255,255,255,0.96)",
				"text-halo-width": 2
			}
		}), this.map.addSource(cr, {
			type: "geojson",
			data: ni()
		}), this.map.addLayer({
			id: lr,
			type: "line",
			source: cr,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#f59e0b",
				"line-dasharray": [2, 2],
				"line-width": 4
			}
		}), this.map.addSource(ur, {
			type: "geojson",
			data: ri(this.document)
		}), this.map.addLayer({
			id: dr,
			type: "line",
			source: ur,
			paint: {
				"line-color": "#000000",
				"line-opacity": .01,
				"line-width": 20
			}
		}), this.map.addSource(fr, {
			type: "geojson",
			data: Gn(this.document)
		}), this.map.addLayer({
			id: pr,
			type: "line",
			source: fr,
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
			id: mr,
			type: "line",
			source: fr,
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
			id: hr,
			type: "line",
			source: fr,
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
					sr,
					["get", "pattern"]
				]],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: gr,
			type: "symbol",
			source: fr,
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
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#111827",
				"text-halo-color": "#ffffff",
				"text-halo-width": 2
			}
		}), this.map.addSource(_r, {
			type: "geojson",
			data: Wn(this.document)
		}), this.map.addLayer({
			id: vr,
			type: "circle",
			source: _r,
			paint: Fr(10)
		}), this.map.addLayer({
			id: yr,
			type: "circle",
			source: _r,
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": 7,
				"circle-stroke-color": "#ffffff",
				"circle-stroke-width": 2
			}
		}), this.map.addLayer({
			id: br,
			type: "symbol",
			source: _r,
			layout: {
				"text-field": ["get", "label"],
				"text-size": 10,
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": "#ffffff" }
		}), this.map.addSource(xr, {
			type: "geojson",
			data: Un(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())
		}), this.map.addLayer({
			id: Sr,
			type: "circle",
			source: xr,
			filter: ["!", ["has", "assetId"]],
			paint: Fr(12)
		}), this.map.addLayer({
			id: Cr,
			type: "circle",
			source: xr,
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
			id: Er,
			type: "symbol",
			source: xr,
			filter: ["!", ["has", "assetId"]],
			layout: {
				"text-field": ["get", "glyph"],
				"text-size": [
					"*",
					11,
					["get", "size"]
				],
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#ffffff",
				"text-opacity": ["get", "opacity"]
			}
		}), this.map.addLayer(si(wr, !1)), this.map.addLayer(si(Tr, !0)), this.map.addLayer({
			id: Dr,
			type: "symbol",
			source: xr,
			filter: [
				"==",
				["get", "labelVisible"],
				!0
			],
			layout: {
				"text-field": ["get", "label"],
				"text-size": ["get", "labelSize"],
				"text-offset": ["get", "labelOffset"],
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": ["get", "labelColor"],
				"text-halo-color": ["get", "labelHaloColor"],
				"text-halo-width": ["get", "labelHaloWidth"]
			}
		}), this.map.on("mouseenter", dr, () => {
			this.map.getCanvas().style.cursor = this.document.geometryLocked ? "pointer" : "grab";
		}), this.map.on("mouseleave", dr, () => {
			this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		}), this.map.addSource(Y, {
			type: "geojson",
			data: this.waypointData()
		}), this.map.addLayer({
			id: kr,
			type: "circle",
			source: Y,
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
			id: Ar,
			type: "circle",
			source: Y,
			filter: [
				"!=",
				["get", "kind"],
				"via"
			],
			paint: {
				...Fr(7),
				"circle-radius": [
					"+",
					["get", "radius"],
					2
				]
			}
		}), this.map.addLayer({
			id: jr,
			type: "circle",
			source: Y,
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
			id: Mr,
			type: "symbol",
			source: Y,
			filter: [
				"!=",
				["get", "icon"],
				""
			],
			layout: {
				"text-field": ["get", "icon"],
				"text-size": 10,
				...ci(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": ["get", "textColor"] }
		});
	}
	addWaypointDragging() {
		this.map.on("mouseenter", kr, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", kr, () => {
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
			let i = this.map.project(Z(this.waypointDragCoordinate));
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
			}, X(this.map, Y).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = (e) => {
			let t = this.draggedWaypointId, n = this.waypointDragCoordinate, r = this.waypointDragStart;
			t && n && r && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, X(this.map, Y).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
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
		this.map.on("mousedown", kr, e), this.map.on("touchstart", kr, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), X(this.map, Y).setData(this.waypointData());
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: Y,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: Y,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			Cr,
			wr,
			Tr,
			yr
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			Cr,
			wr,
			Tr
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", yr, (e) => {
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
			t.kind === "marker" ? X(this.map, xr).setData(Un(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : X(this.map, _r).setData(Wn(this.document, t, n));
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
			}, n && X(this.map, cr).setData(ti(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", X(this.map, cr).setData(ni()), this.suppressClickUntil = Date.now() + 500;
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
		return ai(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? ii(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, kr), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, Tr) ?? this.featureAt(e, wr) ?? this.featureAt(e, Cr), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, yr)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, mr), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Zn), u = l?.properties?.alternativeId ?? l?.id;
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
			kr,
			Cr,
			wr,
			Tr,
			yr
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = Ir(e, this.map.project(Z(i)), this.map.project(Z(a)));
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
				imageId: (e, t) => `${t === "direction" ? or : t === "pattern" ? sr : Or}${e}`,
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
			Or,
			or,
			sr
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			Or,
			or,
			sr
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
			let i = `${K}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				lineMetrics: !0,
				data: ei([t])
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
				}, Xn), e.push(n), !r.pattern?.id && (r.gradient?.length ?? 0) < 2) {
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
					}, Xn), e.push(n);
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
						"line-gradient": Hn(r),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, Xn), e.push(n);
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
						"line-pattern": Hr(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, Xn), e.push(n);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			this.alternatives.forEach(({ style: e }, n) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let r = `${K}-style-${n}-gradient`;
				if (!this.map.getLayer(r)) return;
				let i = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), a = 1 - (t - this.alternativeAnimationStartedAt) / i % 1;
				this.map.setPaintProperty(r, "line-gradient", Hn(e, a));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		let e = this.renderedDocument, t = !e || e.segments !== this.document.segments;
		(t || e?.labels?.routeName !== this.document.labels?.routeName || Qr(e) !== Qr(this.document)) && X(this.map, q).setData(Zr(this.document)), t && X(this.map, ur).setData(ri(this.document)), X(this.map, fr).setData(Gn(this.document)), this.renderSectionAnimation(), X(this.map, _r).setData(Wn(this.document)), X(this.map, xr).setData(Un(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!e || e.waypoints !== this.document.waypoints || t) && X(this.map, Y).setData(this.waypointData()), this.renderedDocument = this.document, this.renderGradient(), this.map.setPaintProperty(er, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(tr, "line-opacity", this.document.style.opacity ?? 1);
		let n = this.document.style.width ?? 5, r = this.document.style.dash, i = n + (this.options.routeAppearance?.casingWidth ?? 4), a = n + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty($n, "line-dasharray", r?.map((e) => e * n / i) ?? [1, 0]), this.map.setPaintProperty(Qn, "line-dasharray", r?.map((e) => e * n / a) ?? [1, 0]), this.map.setPaintProperty(tr, "line-dasharray", r ? [...r] : [1, 0]);
		let o = this.document.style.opacity ?? 1;
		this.map.setPaintProperty($n, "line-opacity", o * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(Qn, "line-opacity", o * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(er, "line-width", n), this.map.setPaintProperty(tr, "line-width", n), this.map.setPaintProperty($n, "line-width", n + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(Qn, "line-width", n + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(er, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let s = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(tr, "visibility", s ? "visible" : "none"), s) {
			let e = Hr(s);
			this.map.hasImage(e) && this.map.setPaintProperty(tr, "line-pattern", e);
		}
		let c = this.document.style.direction;
		this.map.setLayoutProperty(J, "visibility", c?.enabled === !1 ? "none" : "visible");
		let l = Vr(c?.icon ?? "chevron");
		this.map.setLayoutProperty(J, "icon-image", this.map.hasImage(l) ? l : Vr("chevron")), this.map.setPaintProperty(J, "icon-color", c?.color ?? "#ffffff"), this.map.setPaintProperty(J, "icon-halo-color", c?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(J, "icon-halo-width", c?.haloWidth ?? 0), this.map.setPaintProperty(J, "icon-opacity", c?.opacity ?? 1), this.map.setLayoutProperty(J, "icon-size", c?.size ?? .95), this.map.setLayoutProperty(J, "symbol-spacing", c?.spacing ?? 160);
	}
	renderGradient() {
		if (!(this.document.style.gradientAnimation?.enabled === !0 && (this.document.style.gradient?.length ?? 0) >= 2)) {
			this.gradientAnimationFrame !== void 0 && (cancelAnimationFrame(this.gradientAnimationFrame), this.gradientAnimationFrame = void 0), this.map.setPaintProperty(er, "line-gradient", Hn(this.document.style));
			return;
		}
		if (this.gradientAnimationFrame !== void 0) return;
		this.gradientAnimationStartedAt = this.animationEpoch;
		let e = (t) => {
			if (!this.ready || !this.map.getLayer(er)) {
				this.gradientAnimationFrame = requestAnimationFrame(e);
				return;
			}
			let n = Math.max(250, Math.min(6e4, this.document.style.gradientAnimation?.durationMs ?? 3e3)), r = 1 - (t - this.gradientAnimationStartedAt) / n % 1;
			this.map.setPaintProperty(er, "line-gradient", Hn(this.document.style, r)), this.gradientAnimationFrame = requestAnimationFrame(e);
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
		this.map.setPaintProperty(mr, "line-opacity", [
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
		]), this.map.setPaintProperty(mr, "line-width", [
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
		for (let n of Rr(e)) {
			if (t.has(n.id)) continue;
			let e = Hr(n.id);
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
function Fr(e) {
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
function Ir(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
function Lr() {
	return [
		Br("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		Br("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		Br("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function Rr(e = 0) {
	return [
		{
			id: "dots",
			image: zr(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: Ur(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: Wr(16, e),
			pixelRatio: 2
		}
	];
}
function zr(e, t, n) {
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
function Br(e, t) {
	return {
		id: e,
		image: qr(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function Vr(e) {
	return `${or}${e}`;
}
function Hr(e) {
	return `${sr}${e}`;
}
function Ur(e, t, n) {
	return Gr(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function Wr(e, t) {
	return Gr(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function Gr(e, t) {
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
function Kr(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function qr(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = Jr(r + .5, n + .5, e), a = Yr(r + .5, n + .5, e), o = Kr(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function Jr(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Yr(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, Ir({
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
function Xr(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function Zr(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && $r(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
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
				label: e.labels?.routeName === !0 && r === 0 ? Qr(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(Z)
			}
		}))
	};
}
function Qr(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function $r(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function ei(e) {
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
function ti(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? ni() : {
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
function ni() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function ri(e) {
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
function ii(e, t) {
	let n = new Map(e.waypoints.map((e) => [e.id, e.coordinate])), r = new Map(n), i = /* @__PURE__ */ new Map();
	for (let a of e.segments) {
		let e = n.get(a.startWaypointId), o = n.get(a.endWaypointId);
		if (!e || !o) continue;
		let s = t.get(a.geometry);
		s || (s = {
			start: e,
			end: o
		}, t.set(a.geometry, s));
		for (let [t, n, c, l] of [[
			a.startWaypointId,
			e,
			s.start,
			a.geometry.coordinates[0]
		], [
			a.endWaypointId,
			o,
			s.end,
			a.geometry.coordinates.at(-1)
		]]) {
			if (!l || n.longitude !== c.longitude || n.latitude !== c.latitude) continue;
			let e = U(n, l);
			e < (i.get(t) ?? Infinity) && (r.set(t, l), i.set(t, e));
		}
	}
	return r;
}
function ai(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = ii(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = oi(c, r, e.style.color);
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
					coordinates: i.id === t && n ? n : Z(a.get(i.id) ?? i.coordinate)
				}
			};
		})
	};
}
function oi(e, t, n) {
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
function si(e, t) {
	return {
		id: e,
		type: "symbol",
		source: xr,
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
				Or,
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
function ci(e) {
	return e ? { "text-font": [...e] } : {};
}
function li(e) {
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
var { Map: ui, NavigationControl: di, LngLatBounds: fi } = await new Promise((e, t) => {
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
}), pi = {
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
}, mi = class extends Nr {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: pi.standard,
			createMap: (t) => new ui({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new di(),
			createBounds: (e) => new fi(e, e)
		}, t);
	}
}, hi = /* @__PURE__ */ new WeakMap();
function gi(e) {
	let t = hi.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return hi.set(e.segments, a), a;
}
function _i(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === gi(e) ? n.report : void 0;
}
function vi(e, t) {
	if (!Array.isArray(t?.segments) || !t.segments.length || !Number.isFinite(t.totalMeters) || !(t.totalMeters > 0) || !($e(e) > 0)) return;
	let n = 0;
	return t.segments.flatMap((r, i) => {
		let a = zn(e, Math.min(1, n / t.totalMeters));
		n += r.lengthMeters;
		let o = zn(e, Math.min(1, n / t.totalMeters));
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
function yi(e) {
	return vi(e, _i(e));
}
function bi(e) {
	return e.data?.unpaved === !0 || [
		"compacted",
		"dirt",
		"gravel",
		"path",
		"impassable",
		"unpaved"
	].includes(String(e.value));
}
function xi(e) {
	return e.split("_").map((e) => e.charAt(0).toUpperCase() + e.slice(1)).join(" ");
}
//#endregion
//#region web/mapper/route-document.ts
var Si = () => crypto.randomUUID(), Ci = (e) => In(e.lng ?? e[0], e.lat ?? e[1]), wi = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function Ti(e) {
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
function Ei(e, n) {
	let r = {
		...t({
			id: n,
			name: e.Name || "Untitled route"
		}),
		style: Ti(e.Annotations)
	}, i = (e.Geometry || []).map((e) => ({
		coordinate: Ci(e),
		elevation: e.elevation ?? e[2]
	}));
	if (i.length < 2) return r;
	let a = e.Waypoints || [];
	if (a.length < 2) {
		let e = Math.max(1, Math.ceil(i.length / 49));
		a = i.filter((t, n) => n % e === 0 || n === i.length - 1).map((e) => wi(e.coordinate));
	}
	let o = Ci(a[0]), s = Ci(a.at(-1));
	r.closed = a.length > 2 && U(o, s) < 1, r.closed && (a = a.slice(0, -1)), r.waypoints = a.map((e) => ({
		id: Si(),
		coordinate: Ci(e)
	}));
	let c = 0;
	r.segments = [];
	for (let e = 1; e < (r.closed ? r.waypoints.length + 1 : r.waypoints.length); e++) {
		let t = i.length - 1;
		if (e < (r.closed ? r.waypoints.length : r.waypoints.length - 1)) {
			let n = Infinity;
			for (let a = c; a < i.length; a++) {
				let o = U(i[a].coordinate, r.waypoints[e].coordinate);
				o < n && (n = o, t = a);
			}
		}
		let n = i.slice(c, t + 1);
		n.length < 2 && n.push(n[0] || i[c]);
		let a = {
			type: "LineString",
			coordinates: n.map((e) => e.coordinate)
		};
		r.segments.push({
			id: Si(),
			startWaypointId: r.waypoints[e - 1].id,
			endWaypointId: r.waypoints[e % r.waypoints.length].id,
			geometry: a,
			distanceMeters: H(a),
			source: { providerId: "saved" },
			...n.every((e) => Number.isFinite(e.elevation)) ? { elevations: n.map((e) => e.elevation) } : {}
		}), c = t;
	}
	let l = e.Annotations || {}, u = $e(r);
	return r.annotationTypes = (l.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (l.sections || []).flatMap((e) => {
		let t = zn(r, e.startM / u), n = zn(r, e.endM / u);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (l.markers || []).flatMap((e) => {
		let t = zn(r, e.distanceM / u);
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
	}), l.surface && (r.extensions = { "retki.surfaces": { primary: {
		geometry: gi(r),
		report: l.surface
	} } }), r;
}
function Di(e, t = e?.ID || "new") {
	if (e?.Variants?.mapperDocument) return e.Variants.mapperDocument;
	let n = t, r = Ei(e || {}, n);
	if (e?.Variants?.version === 1 && e.Variants.variants?.length) {
		let t = e.Variants.variants;
		r.variants = t.map((e, t) => {
			let r = Ei({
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
function Oi(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => wi(n, e.elevations?.[r + +!!t])));
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function ki(e, t, n) {
	let r = await window.RetkiRouteVisuals.enrichElevationFromTerrain(e, Oi(t), { signal: n });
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
function Ai(e, t, n) {
	let r = 0, i = null, a = !1, o = null, s = /* @__PURE__ */ new Map(), c = () => {
		r && cancelAnimationFrame(r), r = 0, i = null, a && n()?.clearHover(), a = !1;
	}, l = () => {
		r = 0;
		let l = i;
		i = null;
		let u = n();
		if (!l || !u || l.originalEvent?.buttons || e.isMoving() || !e.getLayer("the-mapper-route-hit-area")) {
			c();
			return;
		}
		let d = l.originalEvent?.target;
		if (d instanceof Element && d.closest("button, a, input, select, textarea, .mapboxgl-ctrl")) {
			c();
			return;
		}
		let f = e.queryRenderedFeatures(l.point, { layers: ["the-mapper-route-hit-area"] })[0];
		if (!f) {
			c();
			return;
		}
		let p = t();
		if (p.segments !== o) {
			s.clear();
			let e = 0;
			for (let t of p.segments) s.has(t.id) || s.set(t.id, {
				offset: e,
				points: t.geometry.coordinates.map((e) => ({
					lng: e.longitude,
					lat: e.latitude
				}))
			}), e += H(t.geometry);
			o = p.segments;
		}
		let m = s.get(String(f.properties?.segmentId));
		if (!m) {
			c();
			return;
		}
		let h = window.RetkiRouteVisuals, g = m.offset + h.nearestRouteDistance(m.points, {
			lng: l.lngLat.lng,
			lat: l.lngLat.lat
		});
		a = u.focusDistance(g);
	}, u = (e) => {
		i = e, r ||= requestAnimationFrame(l);
	};
	return e.on("mousemove", u), e.on("mouseout", c), e.on("movestart", c), () => {
		c(), e.off("mousemove", u), e.off("mouseout", c), e.off("movestart", c);
	};
}
//#endregion
//#region web/mapper/elevation-range.ts
function ji(e, t, n) {
	let r = e.at(t).point, i = e.at(n).point;
	return [
		[r.lng, r.lat],
		...e.points.flatMap((r, i) => e.samples[i].distance > t && e.samples[i].distance < n ? [[r.lng, r.lat]] : []),
		[i.lng, i.lat]
	];
}
//#endregion
//#region web/mapper/map-climbs.ts
var Q = "retki-map-climbs", Mi = [
	`${Q}-halo`,
	`${Q}-line`,
	`${Q}-ends`,
	`${Q}-labels`
];
function Ni(e) {
	let t = null, n = !1, r = null, i = {
		type: "FeatureCollection",
		features: []
	}, a = () => {
		if (e.getLayer("the-mapper-route")) {
			e.getSource(Q) || (e.addSource(Q, {
				type: "geojson",
				data: i
			}), e.addLayer({
				id: Mi[0],
				type: "line",
				source: Q,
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
				id: Mi[1],
				type: "line",
				source: Q,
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
					"line-color": "#ea580c",
					"line-width": 7,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: Mi[2],
				type: "circle",
				source: Q,
				filter: [
					"==",
					["get", "role"],
					"end"
				],
				paint: {
					"circle-radius": 4,
					"circle-color": "#ea580c",
					"circle-stroke-color": "#fff",
					"circle-stroke-width": 2
				}
			}), e.addLayer({
				id: Mi[3],
				type: "symbol",
				source: Q,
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
					"text-color": "#9a3412",
					"text-halo-color": "#fff",
					"text-halo-width": 2
				}
			})), e.getSource(Q).setData(i);
			for (let r of Mi) e.setLayoutProperty(r, "visibility", n && t?.climbs.length ? "visible" : "none");
		}
	};
	return e.on("style.load", a), {
		update: (e, o) => {
			t = e, n = o, e !== r && (r = e, i = {
				type: "FeatureCollection",
				features: e?.climbs.flatMap((t, n) => {
					let r = ji(e, t.startM, t.endM), i = e.at((t.startM + t.endM) / 2).point, a = {
						climb: n + 1,
						grade: t.grade,
						distanceMeters: t.distanceM,
						gainMeters: t.gainM,
						label: `Climb ${n + 1} · ${Number(t.grade.toFixed(1))}%`
					};
					return [
						{
							type: "Feature",
							properties: a,
							geometry: {
								type: "LineString",
								coordinates: r
							}
						},
						{
							type: "Feature",
							properties: {
								...a,
								role: "label"
							},
							geometry: {
								type: "Point",
								coordinates: [i.lng, i.lat]
							}
						},
						...[r[0], r.at(-1)].map((e) => ({
							type: "Feature",
							properties: {
								...a,
								role: "end"
							},
							geometry: {
								type: "Point",
								coordinates: e
							}
						}))
					];
				}) || []
			}), a();
		},
		destroy() {
			e.off("style.load", a);
			for (let t of [...Mi].reverse()) e.getLayer(t) && e.removeLayer(t);
			e.getSource(Q) && e.removeSource(Q);
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var Pi = class {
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
function Fi(e) {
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
function Ii(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n > 0 && t[n].name || e.name;
}
function Li(e) {
	let t = e.style.gradient;
	return !t || t.length < 2 ? e.style.color ?? "#2563eb" : `linear-gradient(90deg, ${t.map(({ offset: e, color: t }) => `${t} ${Math.round(e * 100)}%`).join(", ")})`;
}
var Ri = new Pi([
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
function zi(e, t) {
	return t.filter(bi).flatMap((t) => {
		let n = Bi(e, t), r = Ui(String(t.value));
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
function Bi(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return;
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = it(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.latitude !== e.latitude || t.longitude !== e.longitude) && i.push(e);
		}
	}
	return i.length < 2 ? void 0 : {
		type: "LineString",
		coordinates: i
	};
}
function Vi(e) {
	return [...new Set(e.filter(bi).map(({ value: e }) => String(e)))].map((e) => {
		let t = Ui(e);
		return {
			id: `surface:${e}`,
			label: `${xi(e)} surface`,
			color: t.color,
			decoration: t.decoration
		};
	});
}
function Hi(e) {
	let t = e.filter(bi).length;
	return t === 0 ? e.some((e) => e.value === "unknown") ? "Surfaces checked · some coverage unknown" : "Surfaces checked · no mapped unpaved spans" : `Surfaces checked · ${t} unpaved ${t === 1 ? "span" : "spans"}`;
}
function Ui(e) {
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
function Wi(e) {
	return new mi({
		decorativePatterns: !1,
		style: pi.outdoors,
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
export { rt as A, pi as C, In as D, zn as E, et as F, r as I, n as L, U as M, H as N, Pn as O, $e as P, t as R, _i as S, Rn as T, gi as _, Ri as a, yi as b, Li as c, Ai as d, ki as f, wi as g, Ei as h, Hi as i, it as j, at as k, Ni as l, Oi as m, Vi as n, Fi as o, Di as p, zi as r, Ii as s, Wi as t, ji as u, bi as v, Ln as w, xi as x, vi as y, e as z };

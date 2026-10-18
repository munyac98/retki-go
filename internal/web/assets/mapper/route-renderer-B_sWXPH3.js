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
		}, p = Math.max(50, a / 6e3), m = [], h = u(0), g = h, _ = () => {
			let e = d(h.distance, g.distance);
			e && e.distanceM >= 500 - 1e-6 && e.netM >= 20 - 1e-6 && e.grade >= 3 - 1e-6 && m.push({
				...e,
				gainM: e.netM
			});
		};
		for (let e = p; e < a + p; e += p) {
			let t = u(Math.min(a, e));
			if (t.elevation < h.elevation - .1 ? (_(), h = t, g = t) : t.elevation > g.elevation + .1 ? g = t : (g.elevation - t.elevation >= 8 || t.distance - g.distance >= 200) && (_(), h = t, g = t), e >= a) break;
		}
		_();
		let v = {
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
		return r.set(t, v), v;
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
		let { samples: u, total: d } = l, f = s.get(e), p = f?.points === t ? [...f.view] : [0, d], m = p[0], h = !1, g = !1, _ = null, v = null, y = f?.points === t && !!f.grades, b = 0, x = 0, ee = 0, S = 0, C = 0, w = 0, te = 0, ne = 1, T = (e, t = {}) => {
			let n = document.createElementNS("http://www.w3.org/2000/svg", e);
			for (let [e, r] of Object.entries(t)) n.setAttribute(e, String(r));
			return n;
		}, E = T("svg", { "aria-hidden": "true" }), D = `elevation-fill-${++o}`, re = T("defs"), O = T("linearGradient", {
			id: D,
			x1: 0,
			y1: 0,
			x2: 0,
			y2: 1
		});
		O.append(T("stop", {
			offset: "0%",
			"stop-color": "#40947c",
			"stop-opacity": .28
		}), T("stop", {
			offset: "100%",
			"stop-color": "#40947c",
			"stop-opacity": .025
		})), re.append(O);
		let k = T("g", { class: "elevation-profile__grid" }), ie = T("path", {
			class: "elevation-profile__fill",
			fill: `url(#${D})`
		}), A = T("path", { class: "elevation-profile__line" }), j = T("g", { class: "elevation-profile__grades" }), M = T("line", {
			class: "elevation-profile__cursor",
			visibility: "hidden"
		}), N = T("circle", {
			class: "elevation-profile__cursor-point",
			r: 4.5,
			visibility: "hidden"
		}), P = T("rect", {
			class: "elevation-profile__selection",
			visibility: "hidden",
			fill: "#0f766e",
			"fill-opacity": .15
		});
		E.append(re, k, ie, P, A, j, M, N);
		let ae = document.createElement("div");
		ae.className = "elevation-profile__header";
		let oe = document.createElement("span");
		oe.className = "elevation-profile__title", oe.textContent = "Elevation";
		let se = document.createElement("div");
		se.className = "elevation-profile__actions";
		let F = document.createElement("span");
		F.className = "elevation-profile__totals";
		let I = (e, t, n, r) => {
			let i = document.createElement("button");
			i.type = "button", i.className = "elevation-profile__action", i.setAttribute("aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
			let a = document.createElement("span");
			return a.textContent = t, i.append(a), i.addEventListener("click", r), se.append(i), i;
		}, L = I("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
			g = !g, L.setAttribute("aria-pressed", String(g)), L.title = g ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", E.style.touchAction = g ? "none" : "pan-y", E.style.cursor = g ? "zoom-in" : "crosshair";
		});
		L.setAttribute("aria-pressed", "false"), L.disabled = !!c.onSelectRange;
		let ce = I("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => pe(0, d));
		ce.hidden = p[0] === 0 && p[1] === d, c.onToggleSelection && I("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", c.onToggleSelection).setAttribute("aria-pressed", String(!!c.onSelectRange)), c.onManageSections && I(c.sectionCount == null ? "Manage sections" : "Show sections", c.sectionCount == null ? "Sections" : `Sections ${c.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", c.onManageSections).setAttribute("aria-pressed", String(!!c.sectionsOpen)), c.onToggleClimbs && I("Inspect climbs", `Climbs ${l.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", c.onToggleClimbs).setAttribute("aria-pressed", String(!!c.climbsOpen));
		let le = document.createElement("div");
		le.className = "elevation-profile__grade-legend";
		let ue = [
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
		for (let e of ue) {
			let t = document.createElement("span"), n = document.createElement("i");
			n.style.backgroundColor = e.color, n.setAttribute("aria-hidden", "true"), t.title = e.detail, t.setAttribute("aria-label", e.detail), t.append(n, document.createTextNode(e.label)), le.append(t);
		}
		let de = I("Color elevation by grade", "Grade", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
			y = !y, s.set(e, {
				points: t,
				view: p,
				grades: y
			}), fe();
		});
		de.setAttribute("aria-pressed", String(y)), de.disabled = d < 50, d < 50 && (de.title = "Grade coloring needs at least 50 metres of elevation data."), ae.append(oe, se, F);
		let R = document.createElement("span");
		R.className = "elevation-profile__detail", R.hidden = !0, e.replaceChildren(ae, le, E, R), e.setAttribute("role", "region"), e.setAttribute("aria-label", `Elevation profile over ${(d / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), e.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
		let z = (e) => ({
			x: 48 + (e.distance - p[0]) / (p[1] - p[0]) * (C - 48),
			y: w - (e.elevation - te) / (ne - te) * (w - 8)
		});
		function B() {
			h = !1, M.setAttribute("visibility", "hidden"), N.setAttribute("visibility", "hidden"), R.hidden = !0, r?.(null);
		}
		function V(e, t = !0) {
			m = Math.max(p[0], Math.min(p[1], e)), h = !0;
			let n = l.at(m), i = z(n), a = l.gradeAt(m);
			M.setAttribute("x1", i.x), M.setAttribute("x2", i.x), N.setAttribute("cx", i.x), N.setAttribute("cy", i.y), M.setAttribute("visibility", "visible"), N.setAttribute("visibility", "visible");
			let o = a === null ? "" : ` · ~${a >= 0 ? "+" : ""}${a.toFixed(1)}% grade`;
			R.textContent = `${Number((n.distance / 1e3).toFixed(2))} km · ${Math.round(n.elevation)} m${o}`, R.hidden = !1;
			let s = R.offsetWidth / 2 + 8;
			R.style.left = `${ee + Math.max(s, Math.min(b - s, i.x))}px`;
			let c = S + i.y - R.offsetHeight - 12;
			R.style.top = `${c >= S - 2 ? c : S + i.y + 12}px`, t && r?.({
				...n.point,
				elevation: n.elevation
			});
		}
		function H(e, t) {
			v = [e, t];
			let n = Math.max(p[0], Math.min(e, t) * d), r = Math.min(p[1], Math.max(e, t) * d);
			r <= n ? P.setAttribute("visibility", "hidden") : (P.setAttribute("x", z({
				distance: n,
				elevation: te
			}).x), P.setAttribute("width", (r - n) / (p[1] - p[0]) * (C - 48)), P.setAttribute("y", 8), P.setAttribute("height", w - 8), P.setAttribute("visibility", "visible"));
		}
		function fe() {
			e.classList.toggle("is-grade", y), le.hidden = !y, de.setAttribute("aria-pressed", String(y));
			let t = E.getBoundingClientRect();
			if (!t.width || !t.height) return;
			b = t.width, x = t.height;
			let n = e.getBoundingClientRect();
			ee = t.left - n.left, S = t.top - n.top, C = b - 16, w = x - 22;
			let r = [
				l.at(p[0]),
				...u.filter((e) => e.distance > p[0] && e.distance < p[1]),
				l.at(p[1])
			], i = Infinity, a = -Infinity;
			for (let e of r) i = Math.min(i, e.elevation), a = Math.max(a, e.elevation);
			let o = Math.max(a - i, 10);
			te = i - o * .08, ne = a + o * .12;
			let s = l.range(...p);
			F.innerHTML = `<span title="${p[0] || p[1] < d ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(s.ascentM)} m</span><span title="${p[0] || p[1] < d ? "Visible range descent" : "Total descent"}">↓ ${Math.round(s.descentM)} m</span>`, E.setAttribute("viewBox", `0 0 ${b} ${x}`), k.replaceChildren();
			for (let e = 0; e < 3; e++) {
				let t = i + (a - i) * e / 2, n = z({
					distance: p[0],
					elevation: t
				}).y;
				if (k.append(T("line", {
					x1: 48,
					x2: C,
					y1: n,
					y2: n
				})), e === 0 || a - i >= 4) {
					let e = T("text", {
						x: 39,
						y: n + 3,
						"text-anchor": "end"
					});
					e.textContent = `${Math.round(t)} m`, k.append(e);
				}
			}
			let c = b < 500 ? 2 : 5;
			for (let e = 0; e <= c; e++) {
				let t = T("text", {
					x: 48 + e / c * (C - 48),
					y: x - 4,
					"text-anchor": e === 0 ? "start" : e === c ? "end" : "middle"
				});
				t.textContent = `${Number(((p[0] + (p[1] - p[0]) * e / c) / 1e3).toFixed(2))} km`, k.append(t);
			}
			let f = r;
			if (r.length > b * 2) {
				let e = /* @__PURE__ */ new Map();
				r.forEach((t, n) => {
					let i = Math.floor(z(t).x), a = e.get(i);
					a ? (t.elevation < r[a[0]].elevation && (a[0] = n), t.elevation > r[a[1]].elevation && (a[1] = n)) : e.set(i, [n, n]);
				}), f = [.../* @__PURE__ */ new Set([
					0,
					...[...e.values()].flat(),
					r.length - 1
				])].sort((e, t) => e - t).map((e) => r[e]);
			}
			let g = f.map((e, t) => {
				let n = z(e);
				return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
			}).join(" ");
			if (A.style.display = y ? "none" : "", j.replaceChildren(), y) {
				let e = ue.map(() => []);
				for (let t = 1; t < f.length; t++) {
					let n = f[t - 1], r = f[t], i = Math.round((l.gradeAt((n.distance + r.distance) / 2) ?? 0) * 10) / 10, a = i < -3 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3, o = z(n), s = z(r);
					e[a].push(`M${o.x.toFixed(1)},${o.y.toFixed(1)} L${s.x.toFixed(1)},${s.y.toFixed(1)}`);
				}
				e.forEach((e, t) => {
					e.length && j.append(T("path", {
						d: e.join(" "),
						fill: "none",
						stroke: ue[t].color,
						"stroke-width": 2,
						"stroke-linecap": "round",
						"vector-effect": "non-scaling-stroke"
					}));
				});
			}
			A.setAttribute("d", g), ie.setAttribute("d", `${g} L${C},${w} L48,${w} Z`), M.setAttribute("y1", 8), M.setAttribute("y2", w), h && V(m, !1), v && H(...v);
		}
		function pe(n, r) {
			let i = Math.max(0, Math.min(d, n)), a = Math.max(0, Math.min(d, r));
			a - i < Math.min(25, d) || (p = [i, a], s.set(e, {
				points: t,
				view: p,
				grades: y
			}), g = !1, L.setAttribute("aria-pressed", "false"), L.title = "Zoom profile", E.style.touchAction = c.onSelectRange ? "none" : "pan-y", E.style.cursor = "crosshair", ce.hidden = i === 0 && a === d, B(), fe());
		}
		let U = (e) => {
			let t = Math.max(0, Math.min(1, (e.clientX - E.getBoundingClientRect().left - 48) / (C - 48)));
			return (p[0] + t * (p[1] - p[0])) / d;
		}, me = (e) => {
			V(U(e) * d), (c.onSelectRange || g) && e.button === 0 && (_ = {
				start: U(e),
				x: e.clientX,
				id: e.pointerId,
				zoom: g
			}, E.setPointerCapture(e.pointerId));
		}, he = (e) => {
			V(U(e) * d), _ && H(_.start, U(e));
		}, ge = (e) => {
			if (!_) return;
			let { start: t, x: n, zoom: r } = _, i = U(e);
			_ = null, E.hasPointerCapture(e.pointerId) && E.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(i - t) * d >= (r ? 25 : 1) ? r ? (v = null, P.setAttribute("visibility", "hidden"), pe(Math.min(t, i) * d, Math.max(t, i) * d)) : c.onSelectRange(Math.min(t, i), Math.max(t, i)) : (v = null, P.setAttribute("visibility", "hidden"));
		}, _e = () => {
			_ && E.hasPointerCapture(_.id) && E.releasePointerCapture(_.id), _ = null, v = null, P.setAttribute("visibility", "hidden"), B();
		}, ve = () => V(m), ye = (t) => {
			if (t.target === e) {
				if (t.key === "Escape") _e(), g = !1, L.setAttribute("aria-pressed", "false"), E.style.touchAction = c.onSelectRange ? "none" : "pan-y", E.style.cursor = "crosshair";
				else if ([
					"ArrowLeft",
					"ArrowRight",
					"Home",
					"End"
				].includes(t.key)) t.preventDefault(), V(t.key === "Home" ? p[0] : t.key === "End" ? p[1] : m + (t.key === "ArrowRight" ? 1 : -1) * (p[1] - p[0]) / 100);
				else if ([
					"+",
					"=",
					"-"
				].includes(t.key)) {
					t.preventDefault();
					let e = Math.min(d, Math.max(25, (p[1] - p[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(d - e, m - e / 2));
					pe(n, n + e);
				}
			}
		};
		c.onSelectRange && (E.style.touchAction = "none", E.style.cursor = "crosshair"), E.addEventListener("pointermove", he), E.addEventListener("pointerdown", me), E.addEventListener("pointerup", ge), E.addEventListener("pointerleave", () => {
			_ || B();
		}), E.addEventListener("pointercancel", _e), e.addEventListener("focus", ve), e.addEventListener("blur", B), e.addEventListener("keydown", ye), e.classList.toggle("is-grade", y), le.hidden = !y;
		let be = new ResizeObserver(fe);
		return be.observe(E), fe(), a.set(e, () => {
			_e(), be.disconnect(), e.removeEventListener("focus", ve), e.removeEventListener("blur", B), e.removeEventListener("keydown", ye), a.delete(e);
		}), {
			setSelection(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? H(e, t) : (v = null, P.setAttribute("visibility", "hidden"));
			},
			zoomTo(e, t) {
				Number.isFinite(e) && Number.isFinite(t) && pe(e * d, t * d);
			},
			getViewport() {
				return [p[0] / d, p[1] / d];
			},
			focusDistance(e) {
				return !Number.isFinite(e) || e < p[0] || e > p[1] ? (B(), !1) : (V(e), !0);
			},
			clearHover() {
				B();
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
		r.textContent = `Valhalla / OpenStreetMap estimate${Number.isNaN(i.getTime()) ? "" : ` · Checked ${i.toLocaleDateString()}`}`, t.append(r);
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
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function n({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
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
function r(e, t) {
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
function i(e, t) {
	let n = [];
	for (let i of r(e, t)) {
		let e = i.geometry.coordinates;
		if (e.length < 2) continue;
		let t = n.at(-1), r = t?.at(-1), a = e[0];
		t && r && a && r.latitude === a.latitude && r.longitude === a.longitude ? t.push(...e.slice(1)) : n.push([...e]);
	}
	return n.map((e) => ({
		type: "LineString",
		coordinates: e
	}));
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/variant-migration.ts
function a(e) {
	let t = o(e);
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
function o(e) {
	let t = e.variants ?? [];
	if (t.length === 0 || e.variantNetwork && t.every(({ path: e }) => !e)) return e;
	let n = [...e.variantNetwork?.waypoints ?? []], i = [...e.variantNetwork?.segments ?? []], a = t.map((e) => s(e, n, i)), o = {
		waypoints: n,
		segments: i
	}, c = a.find(({ id: t }) => t === e.activeVariantId), l = {
		...e,
		variants: a,
		variantNetwork: o
	};
	return c ? {
		...l,
		closed: c.closed ?? !1,
		geometryLocked: c.geometryLocked ?? !1,
		waypoints: (c.waypointIds ?? []).flatMap((e) => {
			let t = n.find((t) => t.id === e);
			return t ? [t] : [];
		}),
		segments: r(c, o),
		sections: c.sections ?? [],
		markers: c.markers ?? []
	} : l;
}
function s(e, t, n) {
	if (!e.path) return e;
	let r = /* @__PURE__ */ new Map();
	for (let n of e.path.waypoints) {
		let i = c(n, t, e.id, l);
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
		}, o = c(a, n, e.id, u);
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
function c(e, t, n, r) {
	let i = t.find(({ id: t }) => t === e.id);
	if (!i || r(i, e)) return e.id;
	let a = `${n}:${e.id}`, o = 2;
	for (; t.some(({ id: e }) => e === a);) a = `${n}:${e.id}:${o++}`;
	return a;
}
function l(e, t) {
	return e.coordinate.latitude === t.coordinate.latitude && e.coordinate.longitude === t.coordinate.longitude && e.name === t.name;
}
function u(e, t) {
	return e.startWaypointId === t.startWaypointId && e.endWaypointId === t.endWaypointId && JSON.stringify(e.geometry) === JSON.stringify(t.geometry);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/error.ts
var d = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "RouteEditorError", this.code = e;
	}
}, f = Symbol.for("immer-nothing"), p = Symbol.for("immer-draftable"), m = Symbol.for("immer-state");
function h(e, ...t) {
	throw Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`);
}
var g = Object, _ = g.getPrototypeOf, v = "constructor", y = "prototype", b = "configurable", x = "enumerable", ee = "writable", S = "value", C = (e) => !!e && !!e[m];
function w(e) {
	return e ? T(e) || A(e) || !!e[p] || !!e[v]?.[p] || j(e) || M(e) : !1;
}
var te = g[y][v].toString(), ne = /* @__PURE__ */ new WeakMap();
function T(e) {
	if (!e || !N(e)) return !1;
	let t = _(e);
	if (t === null || t === g[y]) return !0;
	let n = g.hasOwnProperty.call(t, v) && t[v];
	if (n === Object) return !0;
	if (!P(n)) return !1;
	let r = ne.get(n);
	return r === void 0 && (r = Function.toString.call(n), ne.set(n, r)), r === te;
}
function E(e, t, n = !0) {
	D(e) === 0 ? (n ? Reflect.ownKeys(e) : g.keys(e)).forEach((n) => {
		t(n, e[n], e);
	}) : e.forEach((n, r) => t(r, n, e));
}
function D(e) {
	let t = e[m];
	return t ? t.type_ : A(e) ? 1 : j(e) ? 2 : M(e) ? 3 : 0;
}
var re = (e, t, n = D(e)) => n === 2 ? e.has(t) : g[y].hasOwnProperty.call(e, t), O = (e, t, n = D(e)) => n === 2 ? e.get(t) : e[t], k = (e, t, n, r = D(e)) => {
	r === 2 ? e.set(t, n) : r === 3 ? e.add(n) : e[t] = n;
};
function ie(e, t) {
	return e === t ? e !== 0 || 1 / e == 1 / t : e !== e && t !== t;
}
var A = Array.isArray, j = (e) => e instanceof Map, M = (e) => e instanceof Set, N = (e) => typeof e == "object", P = (e) => typeof e == "function", ae = (e) => typeof e == "boolean";
function oe(e) {
	let t = +e;
	return Number.isInteger(t) && String(t) === e;
}
var se = (e) => N(e) ? e?.[m] : null, F = (e) => e.copy_ || e.base_, I = (e) => e.modified_ ? e.copy_ : e.base_;
function L(e, t) {
	if (j(e)) return new Map(e);
	if (M(e)) return new Set(e);
	if (A(e)) return Array[y].slice.call(e);
	let n = T(e);
	if (t === !0 || t === "class_only" && !n) {
		let t = g.getOwnPropertyDescriptors(e);
		delete t[m];
		let n = Reflect.ownKeys(t);
		for (let r = 0; r < n.length; r++) {
			let i = n[r], a = t[i];
			a[ee] === !1 && (a[ee] = !0, a[b] = !0), (a.get || a.set) && (t[i] = {
				[b]: !0,
				[ee]: !0,
				[x]: a[x],
				[S]: e[i]
			});
		}
		return g.create(_(e), t);
	}
	{
		let t = _(e);
		if (t !== null && n) return { ...e };
		let r = g.create(t);
		return g.assign(r, e);
	}
}
function ce(e, t = !1) {
	return de(e) || C(e) || !w(e) || (D(e) > 1 && g.defineProperties(e, {
		set: ue,
		add: ue,
		clear: ue,
		delete: ue
	}), g.freeze(e), t && E(e, (e, t) => {
		ce(t, !0);
	}, !1)), e;
}
function le() {
	h(2);
}
var ue = { [S]: le };
function de(e) {
	return e === null || !N(e) || g.isFrozen(e);
}
var R = "MapSet", z = "Patches", B = "ArrayMethods", V = {};
function H(e) {
	let t = V[e];
	return t || h(0, e), t;
}
var fe = (e) => !!V[e];
function pe(e, t) {
	V[e] || (V[e] = t);
}
var U, me = () => U, he = (e, t) => ({
	drafts_: [],
	parent_: e,
	immer_: t,
	canAutoFreeze_: !0,
	unfinalizedDrafts_: 0,
	handledSet_: /* @__PURE__ */ new Set(),
	processedForPatches_: /* @__PURE__ */ new Set(),
	mapSetPlugin_: fe(R) ? H(R) : void 0,
	arrayMethodsPlugin_: fe(B) ? H(B) : void 0
});
function ge(e, t) {
	t && (e.patchPlugin_ = H(z), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t);
}
function _e(e) {
	ve(e), e.drafts_.forEach(be), e.drafts_ = null;
}
function ve(e) {
	e === U && (U = e.parent_);
}
var ye = (e) => U = he(U, e);
function be(e) {
	let t = e[m];
	t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0;
}
function xe(e, t) {
	t.unfinalizedDrafts_ = t.drafts_.length;
	let n = t.drafts_[0];
	if (e !== void 0 && e !== n) {
		n[m].modified_ && (_e(t), h(4)), w(e) && (e = Se(t, e));
		let { patchPlugin_: r } = t;
		r && r.generateReplacementPatches_(n[m].base_, e, t);
	} else e = Se(t, n);
	return Ce(t, e, !0), _e(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e === f ? void 0 : e;
}
function Se(e, t) {
	if (de(t)) return t;
	let n = t[m];
	if (!n) return je(t, e.handledSet_, e);
	if (!Te(n, e)) return t;
	if (!n.modified_) return n.base_;
	if (!n.finalized_) {
		let { callbacks_: t } = n;
		if (t) for (; t.length > 0;) t.pop()(e);
		ke(n, e);
	}
	return n.copy_;
}
function Ce(e, t, n = !1) {
	!e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && ce(t, n);
}
function we(e) {
	e.finalized_ = !0, e.scope_.unfinalizedDrafts_--;
}
var Te = (e, t) => e.scope_ === t, Ee = [];
function De(e, t, n, r) {
	let i = F(e), a = e.type_;
	if (r !== void 0 && O(i, r, a) === t) {
		k(i, r, n, a);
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
	let o = e.draftLocations_.get(t) ?? Ee;
	for (let e of o) k(i, e, n, a);
}
function Oe(e, t, n) {
	e.callbacks_.push(function(r) {
		let i = t;
		if (!i || !Te(i, r)) return;
		r.mapSetPlugin_?.fixSetContents(i);
		let a = I(i);
		De(e, i.draft_ ?? i, a, n), ke(i, r);
	});
}
function ke(e, t) {
	if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (e.assigned_?.size ?? 0) > 0)) {
		let { patchPlugin_: n } = t;
		if (n) {
			let r = n.getPath(e);
			r && n.generatePatches_(e, r, t);
		}
		we(e);
	}
}
function Ae(e, t, n) {
	let { scope_: r } = e;
	if (C(n)) {
		let i = n[m];
		Te(i, r) && i.callbacks_.push(function() {
			Be(e), De(e, n, I(i), t);
		});
	} else w(n) && e.callbacks_.push(function() {
		let i = F(e);
		e.type_ === 3 ? i.has(n) && je(n, r.handledSet_, r) : O(i, t, e.type_) === n && r.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && je(O(e.copy_, t, e.type_), r.handledSet_, r);
	});
}
function je(e, t, n) {
	return !n.immer_.autoFreeze_ && n.unfinalizedDrafts_ < 1 || C(e) || t.has(e) || !w(e) || de(e) || (t.add(e), E(e, (r, i) => {
		if (C(i)) {
			let t = i[m];
			Te(t, n) && (k(e, r, I(t), e.type_), we(t));
		} else w(i) && je(i, t, n);
	})), e;
}
function Me(e, t) {
	let n = A(e), r = {
		type_: +!!n,
		scope_: t ? t.scope_ : me(),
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
	}, i = r, a = Ne;
	n && (i = [r], a = Pe);
	let { revoke: o, proxy: s } = Proxy.revocable(i, a);
	return r.draft_ = s, r.revoke_ = o, [s, r];
}
var Ne = {
	get(e, t) {
		if (t === m) return e;
		let n = e.scope_.arrayMethodsPlugin_, r = e.type_ === 1 && typeof t == "string";
		if (r && n?.isArrayOperationMethod(t)) return n.createMethodInterceptor(e, t);
		let i = F(e);
		if (!re(i, t, e.type_)) return Le(e, i, t);
		let a = i[t];
		if (e.finalized_ || !w(a) || r && e.operationMethod && n?.isMutatingArrayMethod(e.operationMethod) && oe(t)) return a;
		if (a === Fe(e.base_, t) || Ie(e, t, a)) {
			Be(e);
			let n = e.type_ === 1 ? +t : t, r = He(e.scope_, a, e, n);
			return e.copy_[n] = r;
		}
		return a;
	},
	has(e, t) {
		return t in F(e);
	},
	ownKeys(e) {
		return Reflect.ownKeys(F(e));
	},
	set(e, t, n) {
		let r = Re(F(e), t);
		if (r?.set) return r.set.call(e.draft_, n), !0;
		if (!e.modified_) {
			let r = Fe(F(e), t), i = r?.[m];
			if (i && i.base_ === n) return e.copy_[t] = n, e.assigned_.set(t, !1), !0;
			if (ie(n, r) && (n !== void 0 || re(e.base_, t, e.type_))) return !0;
			Be(e), ze(e);
		}
		return e.copy_[t] === n && (n !== void 0 || re(e.copy_, t, e.type_)) || Number.isNaN(n) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = n, e.assigned_.set(t, !0), Ae(e, t, n)), !0;
	},
	deleteProperty(e, t) {
		return Be(e), Fe(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), ze(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = F(e), r = Reflect.getOwnPropertyDescriptor(n, t);
		return r && {
			[ee]: !0,
			[b]: e.type_ !== 1 || t !== "length",
			[x]: r[x],
			[S]: n[t]
		};
	},
	defineProperty() {
		h(11);
	},
	getPrototypeOf(e) {
		return _(e.base_);
	},
	setPrototypeOf() {
		h(12);
	}
}, Pe = {};
for (let e in Ne) {
	let t = Ne[e];
	Pe[e] = function() {
		let e = arguments;
		return e[0] = e[0][0], t.apply(this, e);
	};
}
Pe.deleteProperty = function(e, t) {
	return Pe.set.call(this, e, t, void 0);
}, Pe.set = function(e, t, n) {
	return Ne.set.call(this, e[0], t, n, e[0]);
};
function Fe(e, t) {
	let n = e[m];
	return (n ? F(n) : e)[t];
}
function Ie(e, t, n) {
	return e.type_ !== 1 || !e.allIndicesReassigned_ || e.assigned_?.get(t) || !w(n) || n[m] ? !1 : e.baseRefs_.has(n);
}
function Le(e, t, n) {
	let r = Re(t, n);
	return r ? S in r ? r[S] : r.get?.call(e.draft_) : void 0;
}
function Re(e, t) {
	if (!(t in e)) return;
	let n = _(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptor(n, t);
		if (e) return e;
		n = _(n);
	}
}
function ze(e) {
	e.modified_ || (e.modified_ = !0, e.parent_ && ze(e.parent_));
}
function Be(e) {
	e.copy_ ||= (e.assigned_ = /* @__PURE__ */ new Map(), L(e.base_, e.scope_.immer_.useStrictShallowCopy_));
}
var Ve = class {
	constructor(e) {
		this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (e, t, n) => {
			if (P(e) && !P(t)) {
				let n = t;
				t = e;
				let r = this;
				return function(e = n, ...i) {
					return r.produce(e, (e) => t.call(this, e, ...i));
				};
			}
			P(t) || h(6), n !== void 0 && !P(n) && h(7);
			let r;
			if (w(e)) {
				let i = ye(this), a = He(i, e, void 0), o = !0;
				try {
					r = t(a), o = !1;
				} finally {
					o ? _e(i) : ve(i);
				}
				return ge(i, n), xe(r, i);
			}
			if (!e || !N(e)) {
				if (r = t(e), r === void 0 && (r = e), r === f && (r = void 0), this.autoFreeze_ && ce(r, !0), n) {
					let t = [], i = [];
					H(z).generateReplacementPatches_(e, r, {
						patches_: t,
						inversePatches_: i
					}), n(t, i);
				}
				return r;
			}
			h(1, e);
		}, this.produceWithPatches = (e, t) => {
			if (P(e)) return (t, ...n) => this.produceWithPatches(t, (t) => e(t, ...n));
			let n, r;
			return [
				this.produce(e, t, (e, t) => {
					n = e, r = t;
				}),
				n,
				r
			];
		}, ae(e?.autoFreeze) && this.setAutoFreeze(e.autoFreeze), ae(e?.useStrictShallowCopy) && this.setUseStrictShallowCopy(e.useStrictShallowCopy), ae(e?.useStrictIteration) && this.setUseStrictIteration(e.useStrictIteration);
	}
	createDraft(e) {
		w(e) || h(8), C(e) && (e = Ue(e));
		let t = ye(this), n = He(t, e, void 0);
		return n[m].isManual_ = !0, ve(t), n;
	}
	finishDraft(e, t) {
		let n = e && e[m];
		(!n || !n.isManual_) && h(9);
		let { scope_: r } = n;
		return ge(r, t), xe(void 0, r);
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
		let r = H(z).applyPatches_;
		return C(e) ? r(e, t) : this.produce(e, (e) => r(e, t));
	}
};
function He(e, t, n, r) {
	let [i, a] = j(t) ? H(R).proxyMap_(t, n) : M(t) ? H(R).proxySet_(t, n) : Me(t, n);
	return (n?.scope_ ?? me()).drafts_.push(i), a.callbacks_ = n?.callbacks_ ?? [], a.key_ = r, n && r !== void 0 ? Oe(n, a, r) : a.callbacks_.push(function(e) {
		e.mapSetPlugin_?.fixSetContents(a);
		let { patchPlugin_: t } = e;
		a.modified_ && t && t.generatePatches_(a, [], e);
	}), i;
}
function Ue(e) {
	return C(e) || h(10, e), We(e);
}
function We(e) {
	if (!w(e) || de(e)) return e;
	let t = e[m], n, r = !0;
	if (t) {
		if (!t.modified_) return t.base_;
		t.finalized_ = !0, n = L(e, t.scope_.immer_.useStrictShallowCopy_), r = t.scope_.immer_.shouldUseStrictIteration();
	} else n = L(e, !0);
	return E(n, (e, t) => {
		k(n, e, We(t));
	}, r), t && (t.finalized_ = !1), n;
}
function Ge() {
	function e(n, r = []) {
		if (n.key_ !== void 0) {
			let e = n.parent_.copy_ ?? n.parent_.base_, t = se(O(e, n.key_)), i = O(e, n.key_);
			if (i === void 0 || i !== n.draft_ && i !== n.base_ && i !== n.copy_ || t != null && t.base_ !== n.base_) return null;
			let a = n.parent_.type_ === 3, o;
			if (a) {
				let e = n.parent_;
				o = Array.from(e.drafts_.keys()).indexOf(n.key_);
			} else o = n.key_;
			if (!(a && e.size > o || re(e, o))) return null;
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
			if (n = O(n, r), !N(n) || n === null) throw Error(`Cannot resolve path at '${t.join("/")}'`);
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
				let o = r?.[m];
				if (o && o.modified_) continue;
				let s = t.concat([e]);
				i.push({
					op: n,
					path: s,
					value: d(r)
				}), a.push({
					op: n,
					path: s,
					value: d(u)
				});
			}
		}
		for (let e = o.length; e < c.length; e++) {
			let n = t.concat([e]);
			i.push({
				op: "add",
				path: n,
				value: d(c[e])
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
			let u = O(o, e, c), f = O(s, e, c), p = l ? re(o, e) ? n : "add" : r;
			if (u === f && p === n) return;
			let m = t.concat(e);
			i.push(p === r ? {
				op: p,
				path: m
			} : {
				op: p,
				path: m,
				value: d(f)
			}), a.push(p === "add" ? {
				op: r,
				path: m
			} : p === r ? {
				op: "add",
				path: m,
				value: d(u)
			} : {
				op: n,
				path: m,
				value: d(u)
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
			value: t === f ? void 0 : t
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
				typeof n != "string" && typeof n != "number" && (n = "" + n), (t === 0 || t === 1) && (n === "__proto__" || n === v) && h(19), P(o) && n === y && h(19), o = O(o, n), (o === null || !N(o)) && h(18, i.join("/"));
			}
			let s = D(o), c = u(t.value), l = i[i.length - 1];
			switch (a) {
				case n: switch (s) {
					case 2: return o.set(l, c);
					case 3: h(16);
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
				default: h(17, a);
			}
		}), e;
	}
	function u(e) {
		if (!w(e)) return e;
		if (A(e)) return e.map(u);
		if (j(e)) return new Map(Array.from(e.entries()).map(([e, t]) => [e, u(t)]));
		if (M(e)) return new Set(Array.from(e).map(u));
		let t = Object.create(_(e));
		for (let n in e) t[n] = u(e[n]);
		return re(e, p) && (t[p] = e[p]), t;
	}
	function d(e) {
		return C(e) ? u(e) : e;
	}
	pe(z, {
		applyPatches_: l,
		generatePatches_: i,
		generateReplacementPatches_: c,
		getPath: e
	});
}
globalThis.Iterator?.from;
var Ke = new Ve();
Ke.produce;
var qe = /* @__PURE__ */ Ke.produceWithPatches.bind(Ke), Je = /* @__PURE__ */ Ke.applyPatches.bind(Ke), W = (e) => e;
//#endregion
//#region web/mapper/upstream/packages/engine/src/history/patch-history.ts
Ge();
var Ye = class {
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
		}), t.before ?? Je(e, t.inversePatches)) : e;
	}
	redo(e) {
		let t = this.#t.pop();
		return t ? (this.#e.push(t), t.after ?? Je(e, t.patches)) : e;
	}
}, Xe = 6371008.8;
function Ze(e) {
	return e.segments.reduce((e, t) => e + (t.distanceMeters ?? G(t.geometry)), 0);
}
function Qe(e) {
	let t = $e(e);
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
function $e(e) {
	if (e.segments.length === 0) return;
	let t = [];
	for (let [n, r] of e.segments.entries()) {
		if (!r.elevations || r.elevations.length !== r.geometry.coordinates.length) return;
		t.push(...r.elevations.slice(n === 0 ? 0 : 1));
	}
	return t.length > 0 ? t : void 0;
}
function G(e) {
	return e.coordinates.slice(1).reduce((t, n, r) => {
		let i = e.coordinates[r];
		return i ? t + et(i, n) : t;
	}, 0);
}
function et(e, t) {
	let n = tt(t.latitude - e.latitude), r = tt(t.longitude - e.longitude), i = tt(e.latitude), a = tt(t.latitude), o = Math.sin(n / 2) ** 2 + Math.cos(i) * Math.cos(a) * Math.sin(r / 2) ** 2;
	return 2 * Xe * Math.asin(Math.sqrt(o));
}
function tt(e) {
	return e * Math.PI / 180;
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/line-position.ts
function nt(e, t) {
	let n = ot(e), r = ut(n);
	if (r === 0) return 0;
	let i = 0, a = {
		distanceSquared: Infinity,
		offset: 0
	};
	for (let o = 0; o < e.coordinates.length - 1; o += 1) {
		let s = e.coordinates[o], c = e.coordinates[o + 1], l = n[o] ?? 0;
		if (!s || !c) continue;
		let u = st(t, s, c);
		u.distanceSquared < a.distanceSquared && (a = {
			distanceSquared: u.distanceSquared,
			offset: (i + l * u.ratio) / r
		}), i += l;
	}
	return a.offset;
}
function rt(e, t, n) {
	let r = lt(Math.min(t, n)), i = lt(Math.max(t, n)), a = ot(e), o = ut(a);
	if (o === 0) return {
		type: "LineString",
		coordinates: []
	};
	let s = [at(e, a, o, r)], c = 0;
	for (let t = 1; t < e.coordinates.length - 1; t += 1) {
		c += a[t - 1] ?? 0;
		let n = c / o, l = e.coordinates[t];
		l && n > r && n < i && s.push(l);
	}
	return s.push(at(e, a, o, i)), {
		type: "LineString",
		coordinates: s
	};
}
function it(e, t) {
	let n = e.coordinates[0];
	if (!n) return;
	let r = ot(e), i = ut(r);
	return i === 0 ? n : at(e, r, i, lt(t));
}
function at(e, t, n, r) {
	let i = n * r, a = 0;
	for (let n = 0; n < t.length; n += 1) {
		let r = t[n] ?? 0, o = e.coordinates[n], s = e.coordinates[n + 1];
		if (o && s && a + r >= i) return ct(o, s, r === 0 ? 0 : (i - a) / r);
		a += r;
	}
	return e.coordinates.at(-1) ?? {
		longitude: 0,
		latitude: 0
	};
}
function ot(e) {
	return e.coordinates.slice(1).map((t, n) => et(e.coordinates[n] ?? t, t));
}
function st(e, t, n) {
	let r = Math.cos(e.latitude * Math.PI / 180), i = (e.longitude - t.longitude) * r, a = e.latitude - t.latitude, o = (n.longitude - t.longitude) * r, s = n.latitude - t.latitude, c = o * o + s * s, l = c === 0 ? 0 : lt((i * o + a * s) / c);
	return {
		ratio: l,
		distanceSquared: (i - o * l) ** 2 + (a - s * l) ** 2
	};
}
function ct(e, t, n) {
	return {
		longitude: e.longitude + (t.longitude - e.longitude) * n,
		latitude: e.latitude + (t.latitude - e.latitude) * n
	};
}
function lt(e) {
	return Math.max(0, Math.min(1, e));
}
function ut(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/variant-branch-assignment.ts
function dt(e, t, n) {
	let r = pt(e, t);
	if (r.branchAssignments?.some((e) => e.branchId === n)) return !1;
	let i = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!i) throw mt(`Branch ${n} was not found.`);
	let a = r.waypointIds ?? [], o = r.traversal ?? [], s = a.indexOf(i.startWaypointId), c = a.indexOf(i.endWaypointId);
	if (s === -1 || c <= s || c > o.length) throw mt("This branch does not connect to the selected variant.");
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
function ft(e, t, n) {
	let r = pt(e, t), i = r.branchAssignments ?? [], a = i.findIndex((e) => e.branchId === n);
	if (a === -1) return !1;
	let o = i[a], s = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!s) throw mt(`Branch ${n} was not found.`);
	let c = r.waypointIds ?? [], l = r.traversal ?? [], u = c.indexOf(s.startWaypointId), d = c.indexOf(s.endWaypointId), f = l.slice(u, d);
	if (u === -1 || d <= u || f.length !== s.traversal.length || f.some(({ segmentId: e }, t) => e !== s.traversal[t]?.segmentId)) throw mt("Remove the newer branch choice first.");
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
function pt(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new d("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function mt(e) {
	return new d("invalid_variant_branch", e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/apply-command.ts
var ht = 10;
function gt(e, t, n) {
	_t(t) && vt(e, n);
	let r = yt(e, t, n);
	return r && (Mt(e), e.updatedAt = n.now()), r;
}
function _t(e) {
	return e.type === "waypoint.move" || e.type === "waypoint.insert" || e.type === "segments.replace";
}
function vt(e, t) {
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
	r.waypoints.push(...W(d)), r.segments.push(...W(f));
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
function yt(e, t, n) {
	switch (t.type) {
		case "route.rename": return Rt(e, t);
		case "route.style.update": return zt(e, t);
		case "route.labels.update": return Vt(e, t);
		case "route.extension.set": return bt(e, t);
		case "route.reverse": return Ht(e);
		case "route.closeLoop": return Ut(e);
		case "route.openLoop": return Wt(e);
		case "route.clear": return Gt(e);
		case "route.geometryLock": return Kt(e, t);
		case "variant.add": return xt(e, t, n);
		case "variant.update": return St(e, t);
		case "variant.select": return Ct(e, t);
		case "variant.remove": return Tt(e, t);
		case "variant.branch.add": return Et(e, t, n);
		case "variant.branch.assign": return Dt(e, t);
		case "variant.branch.unassign": return Ot(e, t);
		case "waypoint.add": return qt(e, t, n);
		case "waypoint.insert": return Jt(e, t, n);
		case "waypoint.move": return Qt(e, t);
		case "waypoint.remove": return $t(e, t);
		case "waypoint.reorder": return en(e, t);
		case "annotationType.add": return tn(e, t, n);
		case "annotationType.update": return nn(e, t);
		case "annotationType.remove": return rn(e, t);
		case "marker.add": return on(e, t, n);
		case "marker.update": return sn(e, t);
		case "marker.variants.set": return cn(e, t);
		case "marker.remove": return ln(e, t);
		case "section.add": return hn(e, t, n);
		case "section.addRange": return gn(e, t, n);
		case "section.update": return bn(e, t);
		case "section.variants.set": return Cn(e, t);
		case "section.remove": return wn(e, t);
		case "segments.replace": return Lt(e, t);
		default: return Mn(t);
	}
}
function bt(e, t) {
	let n = t.pluginId.trim(), r = e;
	if (!n) throw new d("invalid_plugin_id", "A route extension needs a plugin id.");
	return t.value === null ? r.extensions?.[n] !== void 0 && (delete r.extensions[n], Object.keys(r.extensions).length === 0 && delete r.extensions, !0) : (r.extensions ??= {}, r.extensions[n] = t.value, !0);
}
function xt(e, t, n) {
	let r = t.name.trim();
	if (!r) throw new d("invalid_variant_name", "Variant name cannot be empty.");
	e.variants ??= [], Nt(e);
	let i = e.activeVariantId, a = n.createId();
	return e.variants.push({
		id: a,
		name: r,
		...i === void 0 ? {} : { sourceVariantId: i },
		...At(e),
		style: {
			...e.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? e.style.color
	}), e.activeVariantId = a, e.style = { ...e.variants.at(-1).style }, !0;
}
function St(e, t) {
	let n = K(e, t.variantId), r = !1;
	if (t.name !== void 0) {
		let e = t.name.trim();
		if (!e) throw new d("invalid_variant_name", "Variant name cannot be empty.");
		n.name !== e && (n.name = e, r = !0);
	}
	return t.color === null && n.color !== void 0 && (delete n.color, n.style && delete n.style.color, r = !0), typeof t.color == "string" && n.color !== t.color && (n.color = t.color, n.style ??= {}, n.style.color = t.color, r = !0), t.style?.gradientAnimation && Bt(e, t.style.gradientAnimation), t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, W(t.style)), typeof t.style.color == "string" && (n.color = t.style.color), r = !0), r && e.activeVariantId === n.id && (e.style = { ...n.style }, n.color && (e.style.color = n.color)), r;
}
function Ct(e, t) {
	if (e.activeVariantId === t.variantId) return !1;
	let n = K(e, t.variantId);
	return wt(e, n), e.activeVariantId = n.id, jt(e, n), !0;
}
function wt(e, t) {
	for (let n of t.sections ?? []) {
		let r = e.sections.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = kn(e, t, r.start), a = kn(e, t, r.end);
		if (!i || !a) continue;
		let o = An(t, i, a);
		n.start = W(o[0]), n.end = W(o[1]);
	}
	for (let n of t.markers ?? []) {
		let r = e.markers.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = kn(e, t, r.anchor);
		i && (n.anchor = W(i));
	}
}
function Tt(e, t) {
	let n = e.variants ?? [], r = n.findIndex(({ id: e }) => e === t.variantId);
	r === -1 && K(e, t.variantId), n.splice(r, 1);
	for (let e of n) e.sourceVariantId === t.variantId && delete e.sourceVariantId;
	if (e.activeVariantId !== t.variantId) return Pt(e), !0;
	let i = n[Math.min(r, n.length - 1)];
	return i ? (e.activeVariantId = i.id, jt(e, i)) : delete e.activeVariantId, Pt(e), !0;
}
function Et(e, t, n) {
	let r = K(e, t.sourceVariantId), i = t.name.trim();
	if (!i) throw kt("A branch variant needs a name.");
	let a = r.waypointIds ?? [], o = a.indexOf(t.startWaypointId), s = a.indexOf(t.endWaypointId);
	if (o === -1 || s <= o) throw kt("The branch must rejoin at a later waypoint.");
	if (t.legs.length !== t.via.length + 1) throw kt("The routed branch does not match its shaping points.");
	let c = Nt(e), l = n.createId(), u = t.via.map((e) => ({
		id: n.createId(),
		coordinate: e
	}));
	c.waypoints.push(...W(u));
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
	c.segments.push(...W(f));
	let p = r.traversal ?? [];
	if (s > p.length) throw kt("The source variant has an incomplete traversal.");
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
	c.branches ??= [], c.branches.push(W({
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
	return e.variants ??= [], e.variants.push(W(b)), e.activeVariantId = l, jt(e, W(b)), !0;
}
function Dt(e, t) {
	let n = dt(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && jt(e, K(e, t.variantId)), n;
}
function Ot(e, t) {
	let n = ft(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && jt(e, K(e, t.variantId)), n;
}
function kt(e) {
	return new d("invalid_variant_branch", e);
}
function K(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new d("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function At(e) {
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
function jt(e, t) {
	let n = Nt(e), r = e.style.gradientAnimation;
	e.style = {
		...t.style,
		gradientAnimation: r
	}, t.color && !e.style.color && (e.style.color = t.color), e.closed = t.closed ?? !1, e.geometryLocked = t.geometryLocked ?? !1, e.waypoints = W((t.waypointIds ?? []).flatMap((e) => {
		let t = n.waypoints.find((t) => t.id === e);
		return t ? [t] : [];
	})), e.segments = W((t.traversal ?? []).flatMap(({ segmentId: e, direction: t }) => {
		let r = n.segments.find(({ id: t }) => t === e);
		return r ? [t === "forward" ? r : It(r)] : [];
	})), e.sections = W(t.sections ?? []), e.markers = W(t.markers ?? []);
}
function Mt(e) {
	let t = e.variants?.find(({ id: t }) => t === e.activeVariantId);
	if (!t) return;
	let n = Nt(e), r = new Map(t.traversal?.map(({ segmentId: e, direction: t }) => [e, t]));
	Ft(n.waypoints, e.waypoints), Ft(n.segments, e.segments.map((e) => r.get(e.id) === "reverse" ? It(e) : e)), Object.assign(t, W(At(e))), t.traversal = e.segments.map(({ id: e }) => ({
		segmentId: e,
		direction: r.get(e) ?? "forward"
	}));
}
function Nt(e) {
	return e.variantNetwork ??= {
		waypoints: W([...e.waypoints]),
		segments: W([...e.segments])
	}, e.variantNetwork;
}
function Pt(e) {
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
function Ft(e, t) {
	for (let n of t) {
		let t = e.findIndex(({ id: e }) => e === n.id);
		t === -1 ? e.push(n) : e[t] = n;
	}
}
function It(e) {
	return W({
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
function Lt(e, t) {
	q(e);
	let n = new Set(e.waypoints.map(({ id: e }) => e)), r = t.segments.find(({ startWaypointId: e, endWaypointId: t }) => !n.has(e) || !n.has(t));
	if (r) throw new d("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	return e.segments = W(t.segments), !0;
}
function Rt(e, t) {
	let n = t.name.trim();
	if (!n) throw new d("invalid_route_name", "Route name cannot be empty.");
	return n !== e.name && (e.name = n, !0);
}
function zt(e, t) {
	return Object.assign(e.style, W(t.style)), t.style.gradientAnimation && Bt(e, t.style.gradientAnimation), !0;
}
function Bt(e, t) {
	e.style.gradientAnimation = { ...t };
	for (let n of e.variants ?? []) n.style ??= {}, n.style.gradientAnimation = { ...t };
}
function Vt(e, t) {
	return e.labels ??= {}, Object.assign(e.labels, t.labels), !0;
}
function Ht(e) {
	return q(e), e.waypoints.length < 2 ? !1 : (e.waypoints.reverse(), jn(e, new Set(e.segments.map(({ id: e }) => e))), !0);
}
function Ut(e) {
	if (q(e), e.closed) return !1;
	if (e.waypoints.length < 2) throw new d("insufficient_waypoints", "A loop requires at least two waypoints.");
	return e.closed = !0, !0;
}
function Wt(e) {
	if (q(e), !e.closed) return !1;
	e.closed = !1;
	let t = e.waypoints[0], n = e.waypoints.at(-1);
	return t && n && jn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: r }) => e === n.id && r === t.id).map(({ id: e }) => e))), !0;
}
function Gt(e) {
	return !e.closed && !e.geometryLocked && e.waypoints.length === 0 && e.segments.length === 0 && e.sections.length === 0 && e.markers.length === 0 && (e.variants?.length ?? 0) === 0 ? !1 : (e.closed = !1, e.geometryLocked = !1, e.waypoints = [], e.segments = [], e.sections = [], e.markers = [], e.variants = [], delete e.activeVariantId, delete e.variantNetwork, !0);
}
function Kt(e, t) {
	return e.geometryLocked !== t.locked && (e.geometryLocked = t.locked, !0);
}
function qt(e, t, n) {
	q(e);
	let r = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.push(W(r)), !0;
}
function Jt(e, t, n) {
	q(e);
	let r = e.segments.find(({ id: e }) => e === t.segmentId);
	if (!r) throw new d("segment_not_found", `Segment ${t.segmentId} was not found.`);
	let i = e.waypoints.findIndex(({ id: e }) => e === r.startWaypointId);
	if (i === -1) throw new d("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	let a = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.splice(i + 1, 0, W(a)), Yt(e, r, a, n.createId()), !0;
}
function Yt(e, t, n, r) {
	let i = nt(t.geometry, n.coordinate), a = rt(t.geometry, 0, i), o = rt(t.geometry, i, 1), s = e.waypoints.find(({ id: e }) => e === t.startWaypointId)?.coordinate, c = e.waypoints.find(({ id: e }) => e === t.endWaypointId)?.coordinate, l = e.segments.findIndex(({ id: e }) => e === t.id);
	e.segments.splice(l, 1, W({
		id: t.id,
		startWaypointId: t.startWaypointId,
		endWaypointId: n.id,
		geometry: Xt(a, n.coordinate, "end", s),
		...t.source ? { source: t.source } : {}
	}), W({
		id: r,
		startWaypointId: n.id,
		endWaypointId: t.endWaypointId,
		geometry: Xt(o, n.coordinate, "start", c),
		...t.source ? { source: t.source } : {}
	})), Zt(e, t.id, r, i);
}
function Xt(e, t, n, r) {
	let i = [...e.coordinates];
	return i.length === 0 && r ? {
		type: "LineString",
		coordinates: n === "start" ? [t, r] : [r, t]
	} : (n === "start" ? i[0] = t : i[i.length - 1] = t, {
		type: "LineString",
		coordinates: i
	});
}
function Zt(e, t, n, r) {
	let i = [...e.markers.map(({ anchor: e }) => e), ...e.sections.flatMap(({ start: e, end: t }) => [e, t])];
	for (let e of i) e.segmentId === t && (e.offset <= r ? e.offset = r === 0 ? 1 : e.offset / r : (e.segmentId = n, e.offset = r === 1 ? 0 : (e.offset - r) / (1 - r)));
}
function Qt(e, t) {
	q(e);
	let n = e.waypoints.find(({ id: e }) => e === t.waypointId);
	if (!n) throw new d("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	let { latitude: r, longitude: i } = t.coordinate;
	return n.coordinate.latitude === r && n.coordinate.longitude === i ? !1 : (n.coordinate = W(t.coordinate), !0);
}
function $t(e, t) {
	q(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new d("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	return e.waypoints.splice(n, 1), jn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: n }) => e === t.waypointId || n === t.waypointId).map(({ id: e }) => e))), !0;
}
function en(e, t) {
	q(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new d("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	if (!Number.isInteger(t.toIndex) || t.toIndex < 0 || t.toIndex >= e.waypoints.length) throw new d("invalid_waypoint_index", `Waypoint index ${t.toIndex} is outside the route.`);
	if (n === t.toIndex) return !1;
	let [r] = e.waypoints.splice(n, 1);
	return r ? (e.waypoints.splice(t.toIndex, 0, r), jn(e, new Set(e.segments.map(({ id: e }) => e))), !0) : !1;
}
function tn(e, t, n) {
	let r = t.label.trim();
	if (!r) throw new d("invalid_route_name", "Annotation type label cannot be empty.");
	let i = {
		id: n.createId(),
		label: r,
		color: t.color,
		...t.icon?.trim() ? { icon: t.icon.trim() } : {},
		...t.markerPresentation ? { markerPresentation: t.markerPresentation } : {}
	};
	return e.annotationTypes.push(W(i)), !0;
}
function nn(e, t) {
	let n = e.annotationTypes.find(({ id: e }) => e === t.annotationTypeId);
	if (!n) throw an(t.annotationTypeId);
	let r = !1;
	if (t.label !== void 0) {
		let e = t.label.trim();
		if (!e) throw new d("invalid_route_name", "Annotation type label cannot be empty.");
		n.label !== e && (n.label = e, r = !0);
	}
	if (t.color !== void 0 && n.color !== t.color && (n.color = t.color, r = !0), t.icon === null && n.icon !== void 0 && (delete n.icon, r = !0), typeof t.icon == "string") {
		let e = t.icon.trim();
		n.icon !== e && (n.icon = e, r = !0);
	}
	return t.markerPresentation === null && n.markerPresentation !== void 0 ? (delete n.markerPresentation, r = !0) : t.markerPresentation && JSON.stringify(t.markerPresentation) !== JSON.stringify(n.markerPresentation) && (n.markerPresentation = W(t.markerPresentation), r = !0), r;
}
function rn(e, t) {
	let n = e.annotationTypes.findIndex(({ id: e }) => e === t.annotationTypeId);
	if (n === -1) throw an(t.annotationTypeId);
	if (e.sections.some(({ annotationTypeId: e }) => e === t.annotationTypeId) || e.markers.some(({ annotationTypeId: e }) => e === t.annotationTypeId)) throw new d("annotation_type_in_use", `Annotation type ${t.annotationTypeId} is in use.`);
	return e.annotationTypes.splice(n, 1), !0;
}
function an(e) {
	return new d("annotation_type_not_found", `Annotation type ${e} was not found.`);
}
function on(e, t, n) {
	mn(e, t.anchor), pn(e, t.annotationTypeId);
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
	return e.markers.push(W(r)), t.variantScope === "all" && un(e, r), !0;
}
function sn(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new d("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = !1;
	if (t.kind === null && n.kind !== void 0 ? (delete n.kind, r = !0) : typeof t.kind == "string" && t.kind !== n.kind && (n.kind = t.kind, r = !0), t.anchor && (mn(e, t.anchor), (n.anchor.segmentId !== t.anchor.segmentId || n.anchor.offset !== t.anchor.offset) && (n.anchor = W(t.anchor), r = !0)), t.annotationTypeId === null && n.annotationTypeId !== void 0 ? (delete n.annotationTypeId, r = !0) : typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId && (pn(e, t.annotationTypeId), n.annotationTypeId = t.annotationTypeId, r = !0), t.label === null && n.label !== void 0) delete n.label, r = !0;
	else if (typeof t.label == "string") {
		let e = t.label.trim();
		n.label !== e && (n.label = e, r = !0);
	}
	return t.presentation === null && n.presentation !== void 0 ? (delete n.presentation, r = !0) : t.presentation && JSON.stringify(t.presentation) !== JSON.stringify(n.presentation) && (n.presentation = W(t.presentation), r = !0), t.data === null && n.data !== void 0 ? (delete n.data, r = !0) : t.data && JSON.stringify(t.data) !== JSON.stringify(n.data) && (n.data = t.data, r = !0), r && dn(e, n), r;
}
function cn(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new d("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) K(e, t);
	let a = fn(e.segments, n.anchor);
	if (a === void 0) throw new d("invalid_route_anchor", "Marker anchor must be on the route.");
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
		let c = t.id === e.activeVariantId ? n.anchor : On(e, t, [a, a], [n.anchor, n.anchor])?.[0];
		if (!c) throw new d("invalid_route_anchor", `Marker could not be placed on route ${t.name}.`);
		let l = W({
			...s,
			anchor: c
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.markers ??= [], t.markers.push(l));
	}
	return o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, n.variantIds = [...i], !0;
}
function ln(e, t) {
	let n = e.markers.findIndex(({ id: e }) => e === t.markerId);
	if (n === -1) throw new d("marker_not_found", `Marker ${t.markerId} was not found.`);
	let [r] = e.markers.splice(n, 1);
	if (r?.variantIds) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.markers = t.markers?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function un(e, t) {
	let n = fn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = On(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && (r.markers ??= [], r.markers.push(W({
			...t,
			anchor: i
		})));
	}
}
function dn(e, t) {
	if (!t.variantIds) return;
	let n = fn(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId || !t.variantIds.includes(r.id)) continue;
		let i = r.markers?.find(({ id: e }) => e === t.id), a = On(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && a && (Object.assign(i, W({
			...t,
			anchor: a
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function fn(e, t) {
	let n = e.map(({ geometry: e }) => G(e)), r = n.reduce((e, t) => e + t, 0), i = e.findIndex(({ id: e }) => e === t.segmentId);
	if (r !== 0 && i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
}
function pn(e, t) {
	if (t !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t)) throw an(t);
}
function mn(e, t) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId) || !yn(t.offset)) throw new d("invalid_route_anchor", "Marker anchor must be on the route.");
}
function hn(e, t, n) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId)) throw new d("segment_not_found", `Segment ${t.segmentId} was not found.`);
	return _n(e, {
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
function gn(e, t, n) {
	return _n(e, t, n);
}
function _n(e, t, n) {
	let [r, i] = vn(e, t.start, t.end);
	if (t.annotationTypeId !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw an(t.annotationTypeId);
	let a = {
		id: n.createId(),
		start: r,
		end: i,
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.name === void 0 ? {} : { name: t.name.trim() },
		...t.style === void 0 ? {} : { style: t.style },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope }
	};
	return e.sections.push(W(a)), t.variantScope === "all" && Tn(e, a), !0;
}
function vn(e, t, n) {
	let r = e.segments.findIndex(({ id: e }) => e === t.segmentId), i = e.segments.findIndex(({ id: e }) => e === n.segmentId);
	if (r === -1 || i === -1 || !yn(t.offset) || !yn(n.offset)) throw new d("invalid_route_anchor", "Section anchors must be on the route.");
	return r > i || r === i && t.offset > n.offset ? [n, t] : [t, n];
}
function yn(e) {
	return Number.isFinite(e) && e >= 0 && e <= 1;
}
function bn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new d("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = !1;
	if (t.start || t.end) {
		let [i, a] = vn(e, t.start ?? n.start, t.end ?? n.end);
		(i.segmentId !== n.start.segmentId || i.offset !== n.start.offset || a.segmentId !== n.end.segmentId || a.offset !== n.end.offset) && (n.start = W(i), n.end = W(a), r = !0);
	}
	if (t.name === null && n.name !== void 0 && (delete n.name, r = !0), typeof t.name == "string") {
		let e = t.name.trim();
		n.name !== e && (n.name = e, r = !0);
	}
	if (t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, W(t.style)), r = !0), t.annotationTypeId === null && n.annotationTypeId !== void 0) delete n.annotationTypeId, r = !0;
	else if (typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId) {
		if (!e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw an(t.annotationTypeId);
		n.annotationTypeId = t.annotationTypeId, r = !0;
	}
	if (t.externalReferences !== void 0) {
		let e = t.externalReferences?.map(xn) ?? [];
		Sn(n.externalReferences ?? [], e) || (e.length === 0 ? delete n.externalReferences : n.externalReferences = W(e), r = !0);
	}
	return r && t.applyTo === "linked" && En(e, n), r;
}
function xn(e) {
	let t = e.providerId.trim(), n = e.externalId.trim(), r = e.url.trim();
	if (!t || !n || !r) throw new d("invalid_external_reference", "External references require a provider, identifier, and URL.");
	return {
		providerId: t,
		externalId: n,
		url: r,
		...e.label?.trim() ? { label: e.label.trim() } : {}
	};
}
function Sn(e, t) {
	return e.length === t.length && e.every((e, n) => {
		let r = t[n];
		return r !== void 0 && e.providerId === r.providerId && e.externalId === r.externalId && e.url === r.url && e.label === r.label;
	});
}
function Cn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new d("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) K(e, t);
	let a = Dn(e.segments, n);
	if (!a) throw new d("invalid_route_anchor", "Section anchors must be on the route.");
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
		let c = t.id === e.activeVariantId ? [n.start, n.end] : On(e, t, a, [n.start, n.end]);
		if (!c) throw new d("invalid_route_anchor", `Section could not be placed on route ${t.name}.`);
		let l = W({
			...s,
			start: c[0],
			end: c[1]
		});
		r ? (Object.assign(r, l), o || delete r.variantScope) : (t.sections ??= [], t.sections.push(l));
	}
	let c = e.activeVariantId;
	return c && !i.has(c) ? e.sections = e.sections.filter(({ id: e }) => e !== n.id) : o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, !0;
}
function wn(e, t) {
	let n = e.sections.findIndex(({ id: e }) => e === t.sectionId);
	if (n === -1) throw new d("section_not_found", `Section ${t.sectionId} was not found.`);
	let [r] = e.sections.splice(n, 1);
	if (r) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.sections = t.sections?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function Tn(e, t) {
	let n = Dn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = On(e, r, n, [t.start, t.end]);
		i && (r.sections ??= [], r.sections.push(W({
			...t,
			start: i[0],
			end: i[1]
		})));
	}
}
function En(e, t) {
	let n = Dn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = r.sections?.find(({ id: e }) => e === t.id), a = On(e, r, n, [t.start, t.end]);
		i && a && (Object.assign(i, W({
			...t,
			start: a[0],
			end: a[1]
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function Dn(e, t) {
	let n = e.map(({ geometry: e }) => G(e)), r = n.reduce((e, t) => e + t, 0);
	if (r === 0) return;
	let i = (t) => {
		let i = e.findIndex(({ id: e }) => e === t.segmentId);
		if (i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
	}, a = i(t.start), o = i(t.end);
	return a === void 0 || o === void 0 ? void 0 : [a, o];
}
function On(e, t, n, r) {
	let i = e.variantNetwork;
	if (!i || !t.traversal) return;
	let a = t.traversal.flatMap(({ segmentId: e, direction: t }) => {
		let n = i.segments.find(({ id: t }) => t === e);
		return n ? [{
			segmentId: e,
			direction: t,
			length: G(n.geometry)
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
	}, c = kn(e, t, r[0]) ?? s(n[0]), l = kn(e, t, r[1]) ?? s(n[1]);
	if (c && l) return An(t, c, l);
}
function kn(e, t, n) {
	let r = e.variantNetwork, i = e.segments.find(({ id: e }) => e === n.segmentId), a = i ? it(i.geometry, n.offset) : void 0;
	if (!r || !a) return;
	let o;
	for (let { segmentId: e, direction: n } of t.traversal ?? []) {
		let t = r.segments.find(({ id: t }) => t === e);
		if (!t) continue;
		let i = nt(t.geometry, a), s = it(t.geometry, i);
		if (!s) continue;
		let c = et(a, s);
		(!o || c < o.distanceMeters) && (o = {
			anchor: {
				segmentId: e,
				offset: n === "forward" ? i : 1 - i
			},
			distanceMeters: c
		});
	}
	return o && o.distanceMeters <= ht ? o.anchor : void 0;
}
function An(e, t, n) {
	let r = e.traversal ?? [], i = r.findIndex(({ segmentId: e }) => e === t.segmentId), a = r.findIndex(({ segmentId: e }) => e === n.segmentId);
	return i > a || i === a && t.offset > n.offset ? [n, t] : [t, n];
}
function jn(e, t) {
	e.segments = e.segments.filter(({ id: e }) => !t.has(e)), e.sections = e.sections.filter(({ start: e, end: n }) => !t.has(e.segmentId) && !t.has(n.segmentId)), e.markers = e.markers.filter(({ anchor: e }) => !t.has(e.segmentId));
}
function q(e) {
	if (e.geometryLocked) throw new d("geometry_locked", "Route geometry is locked.");
}
function Mn(e) {
	throw Error(`Unhandled command: ${JSON.stringify(e)}`);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/route-editor.ts
var Nn = class {
	#e;
	#t = new Ye();
	#n = /* @__PURE__ */ new Set();
	#r;
	#i;
	constructor(e, t = {}) {
		this.#e = ce(a(e), !0), this.#r = t.createId ?? (() => crypto.randomUUID()), this.#i = t.now ?? (() => /* @__PURE__ */ new Date());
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
		let n = this.#e, [r, i, a] = qe(this.#e, (t) => {
			gt(t, e, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, Pn(e) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "command",
			command: e
		}), r;
	}
	executeAll(e, t = {}) {
		let n = this.#e, [r, i, a] = qe(this.#e, (t) => {
			for (let n of e) gt(t, n, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, e.some(Pn) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "commands",
			commands: e
		}), r;
	}
	replaceDocument(e) {
		return this.#e = ce(a(e), !0), this.#t.clear(), this.#a({ type: "document.replace" }), this.#e;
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
function Pn(e) {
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
function Fn(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/route-position.ts
function In(e, t) {
	let n;
	for (let r of e.segments) {
		let e = nt(r.geometry, t), i = it(r.geometry, e);
		if (!i) continue;
		let a = et(i, t);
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
function Ln(e, t) {
	let n = e.segments.map(({ geometry: e }) => G(e)), r = Bn(n), i = e.segments.findIndex(({ id: e }) => e === t.segmentId);
	if (i !== -1 && r !== 0) return (Bn(n.slice(0, i)) + (n[i] ?? 0) * zn(t.offset)) / r;
}
function Rn(e, t) {
	let n = e.segments.map(({ geometry: e }) => G(e)), r = Bn(n);
	if (r === 0) return;
	let i = r * zn(t), a = 0;
	for (let [t, r] of e.segments.entries()) {
		let o = n[t] ?? 0;
		if (a + o >= i || t === e.segments.length - 1) return {
			segmentId: r.id,
			offset: o === 0 ? 0 : (i - a) / o
		};
		a += o;
	}
}
function zn(e) {
	return Math.max(0, Math.min(1, e));
}
function Bn(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/annotation-geo-json.ts
function Vn(e, t, n, r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Map()) {
	let a = new Map(e.segments.map((e) => [e.id, e])), o = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.markers.flatMap((e) => {
			let s = a.get(e.anchor.segmentId), c = s ? it(s.geometry, e.anchor.offset) : void 0;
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
					coordinates: e.id === t && n ? n : Gn(c)
				}
			}];
		})
	};
}
function Hn(e, t, n) {
	let r = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((i) => {
			let a = i.annotationTypeId ? r.get(i.annotationTypeId) : void 0;
			return ["start", "end"].flatMap((r) => {
				let o = i[r], s = e.segments.find(({ id: e }) => e === o.segmentId), c = s ? it(s.geometry, o.offset) : void 0;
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
						coordinates: l || Gn(c)
					}
				}];
			});
		})
	};
}
function Un(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = Wn(e, n);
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
					coordinates: r.map(Gn)
				}
			}];
		})
	};
}
function Wn(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return [];
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = rt(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.longitude !== e.longitude || t.latitude !== e.latitude) && i.push(e);
		}
	}
	return i;
}
function Gn(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var J = "the-mapper-route-alternatives", Kn = "the-mapper-route-alternatives-casing", qn = "the-mapper-route-alternatives", Jn = "the-mapper-route-alternatives-labels", Yn = "the-mapper-route-alternatives-hit-area", Xn = "the-mapper-route", Zn = "the-mapper-route-shadow", Qn = "the-mapper-route-casing", $n = "the-mapper-route", er = "the-mapper-route-pattern", Y = "the-mapper-route-arrows", tr = "the-mapper-route-label", nr = "the-mapper-route-overlays", rr = "the-mapper-route-overlays-dashed", ir = "the-mapper-route-overlays-dotted", ar = "the-mapper-direction-", or = "the-mapper-pattern-", sr = "the-mapper-route-drag", cr = "the-mapper-route-drag", lr = "the-mapper-route-hit-area", ur = "the-mapper-route-hit-area", dr = "the-mapper-sections", fr = "the-mapper-section-casing", pr = "the-mapper-sections", mr = "the-mapper-section-patterns", hr = "the-mapper-section-labels", gr = "the-mapper-section-boundaries", _r = "the-mapper-section-boundary-shadows", vr = "the-mapper-section-boundaries", yr = "the-mapper-section-boundary-labels", br = "the-mapper-markers", xr = "the-mapper-marker-shadows", Sr = "the-mapper-markers", Cr = "the-mapper-marker-assets", wr = "the-mapper-marker-overlap-assets", Tr = "the-mapper-marker-labels", Er = "the-mapper-marker-text", Dr = "the-mapper-marker-asset-", X = "the-mapper-waypoints", Or = "the-mapper-waypoint-hit-area", kr = "the-mapper-waypoint-shadows", Ar = "the-mapper-waypoints", jr = "the-mapper-waypoint-labels", Mr = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new Nr(e, t, this.runtime, this.options);
	}
}, Nr = class {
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
	interactionsMounted = !1;
	unsubscribeAssets;
	unsubscribeMarkerKinds;
	unsubscribeContributions;
	constructor(e, t, n, r) {
		this.container = e, this.runtime = n, this.options = r, this.document = r.decorativePatterns === !1 ? si(t) : t, this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render()), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: Q(r.center ?? {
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
			let n = this.targetAt(e.point), r = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}, i = {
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
			this.cancelPendingMapClicks(), e.originalEvent.preventDefault(), this.emit({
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
			if (this.addRouteLayers(), this.setWaypointVisibility(this.waypointsVisible), !this.interactionsMounted) {
				this.interactionsMounted = !0, this.addWaypointDragging(), this.addAnnotationDragging(), this.addLineDragging();
				for (let e of this.options.contributions?.values() ?? []) this.mountContribution(e);
			}
			this.render();
		});
	}
	setDocument(e) {
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && Z(this.map, sr).setData(ti())), this.document = this.options.decorativePatterns === !1 ? si(e) : e, this.render();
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
			Z(this.map, J).setData($r(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		this.map.setLayoutProperty(Ar, "visibility", t), this.map.setLayoutProperty(Or, "visibility", t), this.map.setLayoutProperty(kr, "visibility", t), this.map.setLayoutProperty(jr, "visibility", t);
	}
	fitToRoute() {
		let e = Yr(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(Q(t));
		for (let t of e.slice(1)) n.extend(Q(t));
		this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48
		});
	}
	focus(e) {
		this.map.flyTo({
			center: Q(e),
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
		this.map.addSource(J, {
			type: "geojson",
			data: $r(this.alternatives)
		}), this.map.addLayer({
			id: Kn,
			type: "line",
			source: J,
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
			id: qn,
			type: "line",
			source: J,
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
			id: Jn,
			type: "symbol",
			source: J,
			filter: [
				"!=",
				["get", "label"],
				""
			],
			layout: {
				"symbol-placement": "line-center",
				"text-field": ["get", "label"],
				"text-size": 11,
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#334155",
				"text-halo-color": "rgba(255,255,255,0.92)",
				"text-halo-width": 3
			}
		}), this.map.addLayer({
			id: Yn,
			type: "line",
			source: J,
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
		}), this.map.on("mouseenter", Yn, () => {
			this.map.getCanvas().style.cursor = "pointer";
		}), this.map.on("mouseleave", Yn, () => {
			this.map.getCanvas().style.cursor = "";
		}), this.renderAlternativeStyles(), this.map.addSource(Xn, {
			type: "geojson",
			data: Xr(this.document),
			lineMetrics: !0
		}), this.map.addLayer({
			id: Zn,
			type: "line",
			source: Xn,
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
			id: Qn,
			type: "line",
			source: Xn,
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
			id: $n,
			type: "line",
			source: Xn,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			}
		});
		for (let e of Lr()) {
			let t = Vr(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		for (let e of this.options.linePatterns ?? []) {
			let t = Vr(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, { pixelRatio: e.pixelRatio ?? 1 });
		}
		this.map.addLayer({
			id: er,
			type: "line",
			source: Xn,
			layout: {
				"line-cap": "round",
				"line-join": "round",
				visibility: "none"
			},
			paint: {
				"line-pattern": Vr("dots"),
				"line-width": 5
			}
		});
		for (let e of Ir()) {
			let t = Br(e.id);
			this.map.hasImage(t) || this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		for (let e of this.options.directionIcons ?? []) {
			let t = Br(e.id);
			this.map.hasImage(t) && this.map.removeImage(t), this.map.addImage(t, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
		this.map.addLayer({
			id: nr,
			type: "line",
			source: J,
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
			id: rr,
			type: "line",
			source: J,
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
			id: ir,
			type: "line",
			source: J,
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
			id: Y,
			type: "symbol",
			source: Xn,
			layout: {
				"symbol-placement": "line",
				"symbol-spacing": 160,
				"icon-image": Br("chevron"),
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
			id: tr,
			type: "symbol",
			source: Xn,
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
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#0f172a",
				"text-halo-color": "rgba(255,255,255,0.96)",
				"text-halo-width": 2
			}
		}), this.map.addSource(sr, {
			type: "geojson",
			data: ti()
		}), this.map.addLayer({
			id: cr,
			type: "line",
			source: sr,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": "#f59e0b",
				"line-dasharray": [2, 2],
				"line-width": 4
			}
		}), this.map.addSource(lr, {
			type: "geojson",
			data: ni(this.document)
		}), this.map.addLayer({
			id: ur,
			type: "line",
			source: lr,
			paint: {
				"line-color": "#000000",
				"line-opacity": .01,
				"line-width": 20
			}
		}), this.map.addSource(dr, {
			type: "geojson",
			data: Un(this.document)
		}), this.map.addLayer({
			id: fr,
			type: "line",
			source: dr,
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
			id: pr,
			type: "line",
			source: dr,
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
			id: mr,
			type: "line",
			source: dr,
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
					or,
					["get", "pattern"]
				]],
				"line-opacity": ["get", "opacity"],
				"line-width": ["get", "width"]
			}
		}), this.map.addLayer({
			id: hr,
			type: "symbol",
			source: dr,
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
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#111827",
				"text-halo-color": "#ffffff",
				"text-halo-width": 2
			}
		}), this.map.addSource(gr, {
			type: "geojson",
			data: Hn(this.document)
		}), this.map.addLayer({
			id: _r,
			type: "circle",
			source: gr,
			paint: Pr(10)
		}), this.map.addLayer({
			id: vr,
			type: "circle",
			source: gr,
			paint: {
				"circle-color": ["get", "color"],
				"circle-radius": 7,
				"circle-stroke-color": "#ffffff",
				"circle-stroke-width": 2
			}
		}), this.map.addLayer({
			id: yr,
			type: "symbol",
			source: gr,
			layout: {
				"text-field": ["get", "label"],
				"text-size": 10,
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": "#ffffff" }
		}), this.map.addSource(br, {
			type: "geojson",
			data: Vn(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())
		}), this.map.addLayer({
			id: xr,
			type: "circle",
			source: br,
			filter: ["!", ["has", "assetId"]],
			paint: Pr(12)
		}), this.map.addLayer({
			id: Sr,
			type: "circle",
			source: br,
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
			id: Tr,
			type: "symbol",
			source: br,
			filter: ["!", ["has", "assetId"]],
			layout: {
				"text-field": ["get", "glyph"],
				"text-size": [
					"*",
					11,
					["get", "size"]
				],
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": "#ffffff",
				"text-opacity": ["get", "opacity"]
			}
		}), this.map.addLayer(ai(Cr, !1)), this.map.addLayer(ai(wr, !0)), this.map.addLayer({
			id: Er,
			type: "symbol",
			source: br,
			filter: [
				"==",
				["get", "labelVisible"],
				!0
			],
			layout: {
				"text-field": ["get", "label"],
				"text-size": ["get", "labelSize"],
				"text-offset": ["get", "labelOffset"],
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: {
				"text-color": ["get", "labelColor"],
				"text-halo-color": ["get", "labelHaloColor"],
				"text-halo-width": ["get", "labelHaloWidth"]
			}
		}), this.map.on("mouseenter", ur, () => {
			this.map.getCanvas().style.cursor = this.document.geometryLocked ? "pointer" : "grab";
		}), this.map.on("mouseleave", ur, () => {
			this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		}), this.map.addSource(X, {
			type: "geojson",
			data: ri(this.document, void 0, void 0, this.options.waypointStyle)
		}), this.map.addLayer({
			id: Or,
			type: "circle",
			source: X,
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
			id: kr,
			type: "circle",
			source: X,
			filter: [
				"!=",
				["get", "kind"],
				"via"
			],
			paint: {
				...Pr(7),
				"circle-radius": [
					"+",
					["get", "radius"],
					2
				]
			}
		}), this.map.addLayer({
			id: Ar,
			type: "circle",
			source: X,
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
			id: jr,
			type: "symbol",
			source: X,
			filter: [
				"!=",
				["get", "icon"],
				""
			],
			layout: {
				"text-field": ["get", "icon"],
				"text-size": 10,
				...oi(this.options.textFont ?? this.runtime.defaultTextFont)
			},
			paint: { "text-color": ["get", "textColor"] }
		});
	}
	addWaypointDragging() {
		this.map.on("mouseenter", Or, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", Or, () => {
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
			}, Z(this.map, X).setData(ri(this.document, this.draggedWaypointId, [e.lngLat.lng, e.lngLat.lat], this.options.waypointStyle))));
		}, n = (e) => {
			let t = this.draggedWaypointId, n = this.waypointDragCoordinate, r = this.waypointDragStart;
			t && n && r && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, Z(this.map, X).setData(ri(this.document, void 0, void 0, this.options.waypointStyle)), this.waypointDragMoved ? this.emit({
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
		this.map.on("mousedown", Or, e), this.map.on("touchstart", Or, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), Z(this.map, X).setData(ri(this.document, void 0, void 0, this.options.waypointStyle));
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: X,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: X,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			Sr,
			Cr,
			wr,
			vr
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			Sr,
			Cr,
			wr
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", vr, (e) => {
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
			t.kind === "marker" ? Z(this.map, br).setData(Vn(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : Z(this.map, gr).setData(Hn(this.document, t, n));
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
			}, n && Z(this.map, sr).setData(ei(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", Z(this.map, sr).setData(ti()), this.suppressClickUntil = Date.now() + 500;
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
	targetAt(e) {
		let t = this.featureAt(e, Or), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, wr) ?? this.featureAt(e, Cr) ?? this.featureAt(e, Sr), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, vr)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, pr), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, Yn), u = l?.properties?.alternativeId ?? l?.id;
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
			Or,
			Sr,
			Cr,
			wr,
			vr
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = Fr(e, this.map.project(Q(i)), this.map.project(Q(a)));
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
				imageId: (e, t) => `${t === "direction" ? ar : t === "pattern" ? or : Dr}${e}`,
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
			Dr,
			ar,
			or
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render();
	}
	setRendererImage(e) {
		for (let t of [
			Dr,
			ar,
			or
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
			let a = `${J}-style-${r}`;
			this.map.addSource(a, {
				type: "geojson",
				lineMetrics: !0,
				data: $r([n])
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
				}, Jn), e.push(t), !i.pattern?.id && (i.gradient?.length ?? 0) < 2) {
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
					}, Jn), e.push(t);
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
				}, Jn), e.push(r);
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
						"line-pattern": Vr(i.pattern.id),
						"line-opacity": i.opacity ?? n.opacity ?? .72,
						"line-width": o,
						...i.dash ? { "line-dasharray": [...i.dash] } : {}
					}
				}, Jn), e.push(t);
			}
		}), this.alternativeStyleResources = e, this.renderAlternativeAnimation();
	}
	renderAlternativeAnimation() {
		if (!this.alternatives.some(({ style: e }) => e?.gradientAnimation?.enabled === !0 && (e.gradient?.length ?? 0) >= 2) || this.alternativeAnimationFrame !== void 0) return;
		this.alternativeAnimationStartedAt = this.animationEpoch;
		let e = (n) => {
			this.alternatives.forEach(({ style: e }, r) => {
				if (e?.gradientAnimation?.enabled !== !0 || (e.gradient?.length ?? 0) < 2) return;
				let i = `${J}-style-${r}-gradient`;
				if (!this.map.getLayer(i)) return;
				let a = Math.max(250, Math.min(6e4, e.gradientAnimation.durationMs ?? 3e3)), o = 1 - (n - this.alternativeAnimationStartedAt) / a % 1;
				this.map.setPaintProperty(i, "line-gradient", t(e, o));
			}), this.alternativeAnimationFrame = requestAnimationFrame(e);
		};
		this.alternativeAnimationFrame = requestAnimationFrame(e);
	}
	render() {
		if (!this.ready) return;
		Z(this.map, Xn).setData(Xr(this.document)), Z(this.map, lr).setData(ni(this.document)), Z(this.map, dr).setData(Un(this.document)), this.renderSectionAnimation(), Z(this.map, gr).setData(Hn(this.document)), Z(this.map, br).setData(Vn(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), Z(this.map, X).setData(ri(this.document, void 0, void 0, this.options.waypointStyle)), this.renderGradient(), this.map.setPaintProperty($n, "line-opacity", this.document.style.opacity ?? 1), this.map.setPaintProperty(er, "line-opacity", this.document.style.opacity ?? 1);
		let e = this.document.style.width ?? 5, t = this.document.style.dash, n = e + (this.options.routeAppearance?.casingWidth ?? 4), r = e + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(Qn, "line-dasharray", t?.map((t) => t * e / n) ?? [1, 0]), this.map.setPaintProperty(Zn, "line-dasharray", t?.map((t) => t * e / r) ?? [1, 0]), this.map.setPaintProperty(er, "line-dasharray", t ? [...t] : [1, 0]);
		let i = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(Qn, "line-opacity", i * (this.options.routeAppearance?.casingOpacity ?? .88)), this.map.setPaintProperty(Zn, "line-opacity", i * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty($n, "line-width", e), this.map.setPaintProperty(er, "line-width", e), this.map.setPaintProperty(Qn, "line-width", e + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(Zn, "line-width", e + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty($n, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let a = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(er, "visibility", a ? "visible" : "none"), a) {
			let e = Vr(a);
			this.map.hasImage(e) && this.map.setPaintProperty(er, "line-pattern", e);
		}
		let o = this.document.style.direction;
		this.map.setLayoutProperty(Y, "visibility", o?.enabled === !1 ? "none" : "visible");
		let s = Br(o?.icon ?? "chevron");
		this.map.setLayoutProperty(Y, "icon-image", this.map.hasImage(s) ? s : Br("chevron")), this.map.setPaintProperty(Y, "icon-color", o?.color ?? "#ffffff"), this.map.setPaintProperty(Y, "icon-halo-color", o?.haloColor ?? "rgba(0,0,0,0)"), this.map.setPaintProperty(Y, "icon-halo-width", o?.haloWidth ?? 0), this.map.setPaintProperty(Y, "icon-opacity", o?.opacity ?? 1), this.map.setLayoutProperty(Y, "icon-size", o?.size ?? .95), this.map.setLayoutProperty(Y, "symbol-spacing", o?.spacing ?? 160);
	}
	renderGradient() {
		if (!(this.document.style.gradientAnimation?.enabled === !0 && (this.document.style.gradient?.length ?? 0) >= 2)) {
			this.gradientAnimationFrame !== void 0 && (cancelAnimationFrame(this.gradientAnimationFrame), this.gradientAnimationFrame = void 0), this.map.setPaintProperty($n, "line-gradient", t(this.document.style));
			return;
		}
		if (this.gradientAnimationFrame !== void 0) return;
		this.gradientAnimationStartedAt = this.animationEpoch;
		let e = (n) => {
			if (!this.ready || !this.map.getLayer($n)) {
				this.gradientAnimationFrame = requestAnimationFrame(e);
				return;
			}
			let r = Math.max(250, Math.min(6e4, this.document.style.gradientAnimation?.durationMs ?? 3e3)), i = 1 - (n - this.gradientAnimationStartedAt) / r % 1;
			this.map.setPaintProperty($n, "line-gradient", t(this.document.style, i)), this.gradientAnimationFrame = requestAnimationFrame(e);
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
		this.map.setPaintProperty(pr, "line-opacity", [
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
		]), this.map.setPaintProperty(pr, "line-width", [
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
		for (let n of Lr(e)) {
			if (t.has(n.id)) continue;
			let e = Vr(n.id);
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
function Pr(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function Q(e) {
	return [e.longitude, e.latitude];
}
function Fr(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
function Ir() {
	return [
		zr("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		zr("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		zr("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function Lr(e = 0) {
	return [
		{
			id: "dots",
			image: Rr(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: Hr(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: Ur(16, e),
			pixelRatio: 2
		}
	];
}
function Rr(e, t, n) {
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
function zr(e, t) {
	return {
		id: e,
		image: Kr(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function Br(e) {
	return `${ar}${e}`;
}
function Vr(e) {
	return `${or}${e}`;
}
function Hr(e, t, n) {
	return Wr(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function Ur(e, t) {
	return Wr(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function Wr(e, t) {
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
function Gr(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function Kr(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = qr(r + .5, n + .5, e), a = Jr(r + .5, n + .5, e), o = Gr(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function qr(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Jr(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, Fr({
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
function Yr(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function Xr(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && Qr(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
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
				label: e.labels?.routeName === !0 && r === 0 ? Zr(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(Q)
			}
		}))
	};
}
function Zr(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function Qr(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function $r(e) {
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
				coordinates: t.coordinates.map(Q)
			}
		}])
	};
}
function ei(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? ti() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(Q)
		}
	};
}
function ti() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function ni(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Q)
			}
		}))
	};
}
function ri(e, t, n, r = {}) {
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, a) => {
			let o = a === e.waypoints.length - 1, s = e.closed && a === 0 ? "loop" : a === 0 ? "start" : o && !e.closed ? "finish" : "via", c = ii(s, r, e.style.color);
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
					coordinates: i.id === t && n ? n : Q(i.coordinate)
				}
			};
		})
	};
}
function ii(e, t, n) {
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
function ai(e, t) {
	return {
		id: e,
		type: "symbol",
		source: br,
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
				Dr,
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
function oi(e) {
	return e ? { "text-font": [...e] } : {};
}
function si(e) {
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
var { Map: ci, NavigationControl: li, LngLatBounds: ui } = await new Promise((e, t) => {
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
}), di = {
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
}, fi = class extends Mr {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: di.standard,
			createMap: (t) => new ci({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new li(),
			createBounds: (e) => new ui(e, e)
		}, t);
	}
}, pi = /* @__PURE__ */ new WeakMap();
function mi(e) {
	let t = pi.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return pi.set(e.segments, a), a;
}
function hi(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === mi(e) ? n.report : void 0;
}
function gi(e, t) {
	return t?.segments?.flatMap((t, n) => {
		let r = t.geometry[0], i = t.geometry.at(-1), a = In(e, Fn(r[0], r[1])), o = In(e, Fn(i[0], i[1]));
		return a && o ? [{
			id: `surface-${n}`,
			kind: "span",
			category: "surface",
			value: t.kind,
			start: a,
			end: o
		}] : [];
	});
}
function _i(e) {
	return gi(e, hi(e));
}
function vi(e) {
	return e.data?.unpaved === !0 || [
		"compacted",
		"dirt",
		"gravel",
		"path",
		"impassable",
		"unpaved"
	].includes(String(e.value));
}
function yi(e) {
	return e.split("_").map((e) => e.charAt(0).toUpperCase() + e.slice(1)).join(" ");
}
//#endregion
//#region web/mapper/route-document.ts
var bi = () => crypto.randomUUID(), xi = (e) => Fn(e.lng ?? e[0], e.lat ?? e[1]), Si = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function Ci(e) {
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
function wi(e, t) {
	let r = {
		...n({
			id: t,
			name: e.Name || "Untitled route"
		}),
		style: Ci(e.Annotations)
	}, i = (e.Geometry || []).map((e) => ({
		coordinate: xi(e),
		elevation: e.elevation ?? e[2]
	}));
	if (i.length < 2) return r;
	let a = e.Waypoints || [];
	if (a.length < 2) {
		let e = Math.max(1, Math.ceil(i.length / 49));
		a = i.filter((t, n) => n % e === 0 || n === i.length - 1).map((e) => Si(e.coordinate));
	}
	let o = xi(a[0]), s = xi(a.at(-1));
	r.closed = a.length > 2 && et(o, s) < 1, r.closed && (a = a.slice(0, -1)), r.waypoints = a.map((e) => ({
		id: bi(),
		coordinate: xi(e)
	}));
	let c = 0;
	r.segments = [];
	for (let e = 1; e < (r.closed ? r.waypoints.length + 1 : r.waypoints.length); e++) {
		let t = i.length - 1;
		if (e < (r.closed ? r.waypoints.length : r.waypoints.length - 1)) {
			let n = Infinity;
			for (let a = c; a < i.length; a++) {
				let o = et(i[a].coordinate, r.waypoints[e].coordinate);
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
			id: bi(),
			startWaypointId: r.waypoints[e - 1].id,
			endWaypointId: r.waypoints[e % r.waypoints.length].id,
			geometry: a,
			distanceMeters: G(a),
			source: { providerId: "saved" },
			...n.every((e) => Number.isFinite(e.elevation)) ? { elevations: n.map((e) => e.elevation) } : {}
		}), c = t;
	}
	let l = e.Annotations || {}, u = Ze(r);
	return r.annotationTypes = (l.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (l.sections || []).flatMap((e) => {
		let t = Rn(r, e.startM / u), n = Rn(r, e.endM / u);
		return t && n ? [{
			id: e.id,
			start: t,
			end: n,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (l.markers || []).flatMap((e) => {
		let t = Rn(r, e.distanceM / u);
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
		geometry: mi(r),
		report: l.surface
	} } }), r;
}
function Ti(e, t = e?.ID || "new") {
	if (e?.Variants?.mapperDocument) return e.Variants.mapperDocument;
	let n = t, r = wi(e || {}, n);
	if (e?.Variants?.version === 1 && e.Variants.variants?.length) {
		let t = e.Variants.variants;
		r.variants = t.map((e, t) => {
			let r = wi({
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
function Ei(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => Si(n, e.elevations?.[r + +!!t])));
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function Di(e, t, n) {
	let r = await window.RetkiRouteVisuals.enrichElevationFromTerrain(e, Ei(t), { signal: n });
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
function Oi(e, t, n) {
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
			}), e += G(t.geometry);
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
function ki(e, t, n) {
	let r = e.at(t).point, i = e.at(n).point;
	return [
		[r.lng, r.lat],
		...e.points.flatMap((r, i) => e.samples[i].distance > t && e.samples[i].distance < n ? [[r.lng, r.lat]] : []),
		[i.lng, i.lat]
	];
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var Ai = class {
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
function ji(e) {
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
function Mi(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n > 0 && t[n].name || e.name;
}
function Ni(e) {
	let t = e.style.gradient;
	return !t || t.length < 2 ? e.style.color ?? "#2563eb" : `linear-gradient(90deg, ${t.map(({ offset: e, color: t }) => `${t} ${Math.round(e * 100)}%`).join(", ")})`;
}
var Pi = new Ai([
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
function Fi(e, t) {
	return t.filter(vi).flatMap((t) => {
		let n = Ii(e, t), r = zi(String(t.value));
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
function Ii(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return;
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = rt(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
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
function Li(e) {
	return [...new Set(e.filter(vi).map(({ value: e }) => String(e)))].map((e) => {
		let t = zi(e);
		return {
			id: `surface:${e}`,
			label: `${yi(e)} surface`,
			color: t.color,
			decoration: t.decoration
		};
	});
}
function Ri(e) {
	let t = e.filter(vi).length;
	return t === 0 ? "Surfaces checked · no mapped gravel" : `Surfaces checked · ${t} unpaved ${t === 1 ? "span" : "spans"}`;
}
function zi(e) {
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
function Bi(e) {
	return new fi({
		decorativePatterns: !1,
		style: di.outdoors,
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
export { rt as A, In as C, Nn as D, Fn as E, i as F, r as I, n as L, G as M, Ze as N, it as O, Qe as P, e as R, di as S, Rn as T, vi as _, Pi as a, yi as b, Ni as c, Di as d, Ti as f, mi as g, Si as h, Ri as i, et as j, nt as k, ki as l, wi as m, Li as n, ji as o, Ei as p, Fi as r, Mi as s, Bi as t, Oi as u, gi as v, Ln as w, hi as x, _i as y };

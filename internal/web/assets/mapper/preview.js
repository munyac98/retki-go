import { $ as e, $t as t, A as n, B as r, C as i, Ct as a, D as o, Dt as s, E as c, Et as l, G as u, I as d, Jt as f, K as p, Mt as ee, Q as m, T as h, Tt as g, V as _, Wt as te, X as ne, Z as re, _ as ie, _t as v, b as ae, bt as y, ct as oe, d as b, en as se, et as ce, f as le, g as ue, gt as x, h as S, i as de, it as fe, k as C, kt as pe, l as w, m as me, ot as he, pt as T, q as ge, rt as _e, s as ve, t as ye, tt as be, u as E, v as xe, w as Se, x as Ce, xt as we, y as Te } from "./stop-popup-Cnf53Uh4.js";
import { c as Ee, t as De } from "./mapper-shared-Bg45vT3c.js";
// web/mapper/PublicWeather.tsx
var D = a(), O = g();
function Oe({ route: e, rideType: t, map: n }) {
	let r = (0, D.useMemo)(() => le(e), [e]), i = (0, D.useMemo)(() => r && b(e, r, t), [
		e,
		r,
		t
	]);
	return (0, D.useEffect)(() => {
		if (n && i && r?.showWind) return E(n, i.points);
	}, [
		n,
		i,
		r?.showWind
	]), !r || !i ? null : /* @__PURE__ */ (0, O.jsxs)("details", {
		className: "public-route-weather",
		children: [
			/* @__PURE__ */ (0, O.jsxs)("summary", { children: ["Wind & weather ", /* @__PURE__ */ (0, O.jsx)("span", { children: new Date(r.start).toLocaleString([], {
				dateStyle: "medium",
				timeStyle: "short"
			}) })] }),
			/* @__PURE__ */ (0, O.jsx)(w, { weather: i }),
			/* @__PURE__ */ (0, O.jsxs)("p", {
				className: "control-hint",
				children: [
					"Saved forecast · checked ",
					new Date(i.checkedAt).toLocaleString(),
					". Conditions may change."
				]
			})
		]
	});
}
// web/mapper/public-stops.ts
var k = (e) => `${(e / 1e3).toFixed(1)} km`;
function ke(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${k(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = k(e.distanceM);
		let o = document.createElement("span");
		o.className = "public-route-stop__label";
		let s = document.createElement("strong");
		s.textContent = e.name;
		let c = document.createElement("small");
		c.textContent = e.address ? `${e.kindLabel} · ${e.address}` : e.kindLabel, o.append(s, c);
		let l = document.createElement("span");
		l.className = "public-route-stop__arrow", l.setAttribute("aria-hidden", "true"), l.textContent = "↗", r.append(i, o, l), r.addEventListener("click", () => n(e)), t.append(r), a.append(t);
	}
	if (e.append(r, a), t.some((e) => e.source === "osm")) {
		let t = document.createElement("p");
		t.className = "public-route-stops__attribution";
		let n = document.createElement("a");
		n.href = "https://www.openstreetmap.org/copyright", n.textContent = "© OpenStreetMap contributors", t.append(n), e.append(t);
	}
}
function Ae(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${k(e.distanceM)} along route`, t.append(n, r, i), e.address) {
		let n = document.createElement("p");
		n.className = "retki-stop-popup__address", n.textContent = e.address, t.append(n);
	}
	if (e.openingHours.length) {
		let n = document.createElement("details"), r = document.createElement("summary");
		n.className = "retki-stop-popup__hours", r.textContent = "Business hours";
		let i = document.createElement("ul");
		for (let t of e.openingHours) {
			let e = document.createElement("li");
			e.textContent = t, i.append(e);
		}
		let a = document.createElement("p");
		a.className = "retki-stop-popup__hours-note", a.textContent = "Local business times. Holiday hours may differ.", n.append(r, i, a), t.append(n);
	}
	return t;
}
// web/mapper/PublicPresentation.tsx
var je = p();
function Me({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, D.useState)(!1), [u, d] = (0, D.useState)(!1);
	(0, D.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, D.useRef)(null), p = (0, D.useRef)(null), ee = (0, D.useRef)(!1), m = (0, D.useRef)(!1), h = (0, D.useRef)(!1), g = (0, D.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, D.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = y(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = x(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (m.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: g });
		let _ = () => {
			s.matches ? g() : document.hidden || h.current || d.finished || d.play();
		}, te = () => {
			document.hidden ? g() : s.matches || h.current || d.finished || d.play();
		};
		return s.addEventListener("change", _), document.addEventListener("visibilitychange", te), d.restart(), s.matches || document.hidden || h.current || d.finished || d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", _), document.removeEventListener("visibilitychange", te);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		g,
		o,
		u
	]);
	let _ = (0, D.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), te = (0, D.useCallback)((e) => {
		m.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			m.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, O.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, O.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				g(), h.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, O.jsx)(v, {
			readOnly: !0,
			initialClip: t.music,
			onReady: _,
			onPlaying: te
		}) : /* @__PURE__ */ (0, O.jsx)("button", {
			type: "button",
			onClick: () => {
				g(), p.current?.restart(), h.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
// web/mapper/public-route-style.ts
function Ne(e) {
	return {
		...e,
		geometryLocked: !0,
		style: {
			...e.style,
			direction: {
				...e.style.direction,
				icon: "chevron",
				size: .85,
				spacing: 200,
				color: "#ffffff",
				haloColor: "rgba(30,55,42,.45)",
				haloWidth: .4,
				opacity: .95
			}
		}
	};
}
// web/mapper/variant-tabs.ts
function Pe(e) {
	if (!e) return () => {};
	let t = 0, n = () => {
		cancelAnimationFrame(t), t = requestAnimationFrame(() => {
			let t = e.querySelector("[aria-current=\"true\"], [aria-pressed=\"true\"]");
			if (!t) return;
			let n = e.getBoundingClientRect(), r = t.getBoundingClientRect();
			r.left < n.left + 6 ? e.scrollLeft += r.left - n.left - 6 : r.right > n.right - 6 && (e.scrollLeft += r.right - n.right + 6);
		});
	}, r = new ResizeObserver(n);
	r.observe(e);
	let i = new MutationObserver(n);
	return i.observe(e, {
		subtree: !0,
		childList: !0,
		attributes: !0,
		attributeFilter: ["aria-current", "aria-pressed"]
	}), n(), () => {
		cancelAnimationFrame(t), r.disconnect(), i.disconnect();
	};
}
// web/mapper/preview.ts
var A = S(document), j = document.getElementById("public-route-map"), M = document.getElementById("public-route");
if (j && M) {
	let a = JSON.parse(M.textContent), p = C(a);
	{
		let g = new De(p), v = a.Variants?.variants || [{
			id: "primary",
			name: a.Name || "Route",
			distanceMeters: a.DistanceM || 0,
			elevationGainMeters: a.ElevationGainM || 0
		}], y = a.VariantID || p.variants?.[0]?.id;
		y && p.variants?.some((e) => e.id === y) && g.execute({
			type: "variant.select",
			variantId: y
		}, { history: "ignore" });
		let b = Ne(g.document), le = new u(), x = null, S = null, C = null, w = !0, E = !1, O = !1, k = null, M = null, Fe = null, N = () => {
			M?.pause(), Fe?.pause();
		}, Ie = document.createElement("div");
		Ie.className = "public-route-presentation", j.parentElement.append(Ie);
		let Le = (0, je.createRoot)(Ie), Re = document.getElementById("public-route-weather"), ze = Re ? (0, je.createRoot)(Re) : null, Be = document.getElementById("public-route-pace-comparison"), Ve = Be ? (0, je.createRoot)(Be) : null, He = document.createElement("div");
		j.parentElement.append(He);
		let P = n(b), Ue = A.memeMode ? pe(b) : l, We = () => x, Ge = (e) => S?.show(w ? e : null), Ke = (e) => {
			w = e, N(), S?.show(null), S?.refresh(), qe();
		}, qe = () => {
			if (!A.memeMode) {
				Ve?.render(null);
				return;
			}
			let e = n(b);
			(e.length !== P.length || e.some((e, t) => e.lng !== P[t].lng || e.lat !== P[t].lat)) && (P = e), Ve?.render((0, D.createElement)(we, {
				controlsHost: He,
				enabled: w,
				points: P,
				splits: A.sections ? te(b) : void 0,
				getMap: We,
				onStart: Qe,
				onPlaying: Ye,
				onControls: Ze
			}));
		}, Je = (e) => {
			E = e, k?.setPlaying(E || O);
		}, Ye = (e) => {
			O = e, k?.setPlaying(E || O);
		}, Xe = (e) => {
			M = e;
		}, Ze = (e) => {
			Fe = e;
		}, Qe = () => {
			M?.pause(), S?.show(null), I(), C?.remove(), j.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, F = [], I = () => {};
		function $e(e) {
			if (!x) return;
			N(), I(), C?.remove(), Y = null, lt(), $();
			let t = j.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && j.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), x.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(x.getZoom(), 15)
			});
			let n = Ae(e);
			C = new fe({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(x), I = ye(x, C, n), C.on("close", I);
		}
		function et() {
			F.forEach((e) => e.remove()), F = [];
			let e = de(b), t = document.getElementById("public-route-stops");
			if (t && ke(t, e, $e), x) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ve(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), $e(t);
				}), F.push(new _e({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(x));
			}
		}
		let L, R = null, z, tt = document.getElementById("public-route-details"), nt = tt ? m(tt, ".public-route-details__header", () => tt.parentElement.getBoundingClientRect()) : void 0, B, rt = () => {}, V = null, H = null, U = !1, W = !1, it, G, at = b.segments, ot = () => {
			if (at === b.segments && G || (G?.abort(), at = b.segments, !x || Ee(b))) return;
			let e = b, t = new AbortController();
			G = t, o(x, e, t.signal).then((n) => {
				n && !t.signal.aborted && b === e && (g.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), b = Ne(g.document), at = b.segments, K.setDocument(b), q());
			}).catch(() => {});
		}, st = () => {
			if (!x) return;
			let e = A.surfaces ? r(b) : void 0, t = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(Ce(b, d(b, e) || [])), ct(), _(e, t, { repeats: oe(b) > 1 || T(b).length > 0 }), t && (t.hidden = !e);
		};
		le.register({
			id: "retki-public",
			mount(e) {
				x = e.map, ze?.render((0, D.createElement)(Oe, {
					route: b,
					rideType: a.RideType || "road",
					map: x
				}));
				let r = t(x, () => b);
				k = r, r.setPlaying(E || O), x.setLayoutProperty(se, "icon-allow-overlap", !1), x.setLayoutProperty(se, "icon-ignore-placement", !1), z = ce(x, "retki-public-range"), L = ce(x, "retki-public-profile-zoom"), R && L.show(R, "#0f766e");
				let i = A.crits ? re(x) : void 0;
				i?.update(b);
				let o = (e) => (t, n) => {
					Z(e), ut(`${e}:${n}`, t.startM, t.endM);
				};
				V = Se(x, "climbs", o("climbs")), H = Se(x, "descents", o("descents")), j.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: e }) => {
					x && (it = e(x, () => n(b)));
				}), V.update(J, U), H.update(J, W), x.scrollZoom.enable(), st(), ot();
				let l = ee(x, (e) => new _e({ element: e }), () => s(w ? Ue : {
					...Ue,
					enabled: !1
				}));
				S = l, w && Ue.enabled && l.show(n(b)[0] ?? null), et();
				let u = c(x, () => b, () => B ?? null);
				return {
					setDocument() {
						i?.update(b), st(), ot();
					},
					destroy() {
						r.destroy(), k === r && (k = null), F.forEach((e) => e.remove()), F = [], I(), N(), Ve?.unmount(), He.remove(), ze?.unmount(), Le.unmount(), Ie.remove(), rt(), nt?.(), B?.destroy(), i?.destroy(), it?.destroy(), z?.destroy(), L?.destroy(), x = null, V?.destroy(), V = null, H?.destroy(), H = null, G?.abort(), u(), l.destroy(), S === l && (S = null), C?.remove();
					}
				};
			}
		});
		let K = me({
			sectionsVisible: A.sections,
			accessToken: j.dataset.mapboxToken,
			markerKinds: ue,
			contributions: le,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(j, b);
		K.setWaypointVisibility?.(!0), K.fitToRoute(), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !x) return;
			let t = e.target.markerId, n = b.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || ue.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? ue.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			C?.remove(), C = new fe().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(x);
		});
		function ct() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ie(A.sections ? b : {
				...b,
				sections: []
			}), n = A.surfaces ? ae(d(b, r(b)) || []) : [];
			e.hidden = t.length === 0 && n.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = Te(b);
			let s = document.createElement("strong");
			s.textContent = xe(b), a.append(o, s), i.append(a);
			for (let e of t) {
				let t = document.createElement("li"), n = document.createElement("span");
				n.className = "public-route-legend__marker", n.style.background = e.color, n.textContent = e.icon ?? "", t.append(n, e.label), i.append(t);
			}
			for (let e of n) {
				let t = document.createElement("li");
				t.title = e.description;
				let n = document.createElement("span");
				n.className = `public-route-legend__surface is-${e.decoration}`, n.style.backgroundColor = e.color, t.append(n, e.label), i.append(t);
			}
			e.replaceChildren(i);
		}
		let q = () => {
			ze?.render((0, D.createElement)(Oe, {
				route: b,
				rideType: a.RideType || "road",
				map: x
			})), et(), it?.update(), S?.show(null);
			let e = n(b);
			S?.refresh(), qe(), Le.render(A.memeMode ? (0, D.createElement)(Me, {
				onEnabledChange: Ke,
				musicEnabled: A.memeMusic,
				points: P,
				settings: Ue,
				getMap: We,
				onPoint: Ge,
				onPlaying: Je,
				onControls: Xe
			}) : null);
			let t = T(b), r = v.find((e) => e.id === b.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? a.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? a.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Ee(b) ? ne(e) : null, V?.update(J, U), H?.update(J, W);
			let o = document.getElementById("public-route-elevation-profile");
			o && (B = ge(o, e, !!Ee(b), (e) => {
				!E && !O && S?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (R = J && e ? h(J, e[0] * J.total, e[1] * J.total) : null, R ? L?.show(R, "#0f766e") : L?.clear(), t && x && J) {
						let e = R ?? h(J, 0, J.total);
						be(x, e, {
							padding: {
								top: 40,
								bottom: 40,
								left: 40,
								right: 56
							},
							duration: 250
						});
					}
				},
				laps: oe(b),
				circuitRepeats: t.length > 0,
				circuits: A.crits ? he(b) : [],
				onToggleMapClimbs: () => {
					U = !U, q();
				},
				mapClimbsVisible: U,
				onToggleClimbs: () => Z(Y === "climbs" ? null : "climbs"),
				climbsOpen: Y === "climbs",
				onToggleMapDescents: () => {
					W = !W, q();
				},
				mapDescentsVisible: W,
				onToggleSteepDrops: () => Z(Y === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: Y === "steepDrops",
				onToggleDescents: () => Z(Y === "descents" ? null : "descents"),
				descentsOpen: Y === "descents",
				...A.sections && b.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: b.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", lt = () => {
			X = "", B?.clearSelection(), z?.clear();
		}, ut = (t, n, r) => {
			if (!J || !x || r <= n) return;
			x.stop(), C?.remove(), X = t;
			let i = t.startsWith("steepDrops:") ? "#b45309" : t.startsWith("descents:") ? "#2563eb" : t.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			t.startsWith("climbs:") || t.startsWith("descents:") || t.startsWith("steepDrops:") ? B?.zoomTo(n / J.total, r / J.total, { gradient: !0 }) : B?.setSelection(n / J.total, r / J.total);
			let a = h(J, n, r), o = document.getElementById("public-route-details"), s = o && !o.hidden ? o.getBoundingClientRect().width : 0, c = e(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, x.getContainer().clientWidth * .48);
			z?.show(a, i, {
				padding: {
					top: 48,
					bottom: c && !l && o && !o.hidden ? o.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), $();
		}, Z = (t) => {
			let n = !!X;
			Y = t, lt(), C?.remove(), n && x && (x.stop(), K.fitToRoute()), q(), t && e() && window.innerHeight <= 500 && j.getBoundingClientRect().top < 0 && j.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), C?.remove());
		});
		let Q = (e) => `${Number((e / 1e3).toFixed(1))} km`, $ = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !Y || !J, e.hidden || !J) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (Y === "climbs" || Y === "descents" || Y === "steepDrops") {
				let e = Y !== "climbs", r = J[Y], i = e ? "Descent" : "Climb", a = e ? "Descents" : "Climbs";
				Y === "steepDrops" && (i = "Steep drop", a = "Steep drops"), t.textContent = `${a} (${r.length})`, r.slice(0, 20).forEach((t, r) => n.push({
					key: `${Y}:${r}`,
					title: `${i} ${r + 1}`,
					meta: `${Q(t.startM)}–${Q(t.endM)}`,
					detail: `${Q(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${b.sections.length})`, b.sections.forEach((e, t) => {
				let r = f(b, e.start), i = f(b, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, s = J.range(a, o), c = b.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${Q(a)}–${Q(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						Q(o - a),
						s ? `${Math.round(s.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = Y === "climbs" || Y === "descents" || Y === "steepDrops" ? n.length ? "" : `No sustained ${Y} detected.` : "Sections are marked by the organizer.", Y === "steepDrops" && (r.textContent = "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.");
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(X === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (lt(), x?.stop(), K.fitToRoute(), $()) : ut(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Z(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), $(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let l = document.createElement("div");
			l.className = "public-route-details__body", l.hidden = c, l.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, l);
		}, dt = [...document.querySelectorAll("[data-public-variant]")];
		rt = Pe(dt[0]?.parentElement ?? null);
		let ft = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !p.variants?.some((t) => t.id === e)) return !1;
			N(), g.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = Ne(g.document), C?.remove(), lt(), K.setDocument(b), K.fitToRoute(), q(), ct();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${oe(b) > 1 ? ` · ${oe(b)} laps` : ""}${T(b).length ? ` · ${T(b).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, a] of [["[data-public-route-name]", i(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = a);
			}
			for (let t of dt) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of dt) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !p.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (ft(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || v[0].id;
			e !== b.activeVariantId && ft(e);
		}), q(), ct();
	}
}

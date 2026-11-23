import { $ as e, A as t, At as n, D as r, Dt as i, E as a, Et as o, Gt as s, H as c, J as l, K as u, L as d, Nt as f, O as p, Ot as ee, Q as te, S as m, St as h, T as g, V as _, Yt as ne, Z as re, _ as ie, _t as v, at as ae, b as oe, d as y, en as se, et as ce, f as le, g as ue, h as de, i as fe, it as pe, j as b, l as x, lt as me, mt as he, nt as ge, p as _e, q as ve, s as ye, st as be, t as xe, tn as Se, tt as Ce, u as S, v as we, vt as C, w as Te, wt as w, x as Ee, xt as T, y as De } from "./stop-popup-y12iLlOR.js";
import { c as Oe, t as ke } from "./mapper-shared-Bg45vT3c.js";
// web/mapper/PublicWeather.tsx
var E = w(), D = o();
function Ae({ route: e, rideType: t, map: n }) {
	let r = (0, E.useMemo)(() => _e(e), [e]), i = (0, E.useMemo)(() => r && y(e, r, t), [
		e,
		r,
		t
	]);
	return (0, E.useEffect)(() => {
		if (n && i && r?.showWind) return S(n, i.points);
	}, [
		n,
		i,
		r?.showWind
	]), !r || !i ? null : /* @__PURE__ */ (0, D.jsxs)("details", {
		className: "public-route-weather",
		children: [
			/* @__PURE__ */ (0, D.jsxs)("summary", { children: ["Wind & weather ", /* @__PURE__ */ (0, D.jsx)("span", { children: new Date(r.start).toLocaleString([], {
				dateStyle: "medium",
				timeStyle: "short"
			}) })] }),
			/* @__PURE__ */ (0, D.jsx)(x, { weather: i }),
			/* @__PURE__ */ (0, D.jsxs)("p", {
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
var je = (e) => `${(e / 1e3).toFixed(1)} km`;
function Me(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${je(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = je(e.distanceM);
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
function Ne(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${je(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
var Pe = ve();
function Fe({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, E.useState)(!1), [u, d] = (0, E.useState)(!1);
	(0, E.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, E.useRef)(null), p = (0, E.useRef)(null), ee = (0, E.useRef)(!1), te = (0, E.useRef)(!1), m = (0, E.useRef)(!1), h = (0, E.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = T(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = v(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (te.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: h });
		let g = () => {
			s.matches ? h() : document.hidden || m.current || d.finished || d.play();
		}, _ = () => {
			document.hidden ? h() : s.matches || m.current || d.finished || d.play();
		};
		return s.addEventListener("change", g), document.addEventListener("visibilitychange", _), d.restart(), s.matches || document.hidden || m.current || d.finished || d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", g), document.removeEventListener("visibilitychange", _);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		h,
		o,
		u
	]);
	let g = (0, E.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), _ = (0, E.useCallback)((e) => {
		te.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			te.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, D.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				h(), m.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, D.jsx)(C, {
			readOnly: !0,
			initialClip: t.music,
			onReady: g,
			onPlaying: _
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			onClick: () => {
				h(), p.current?.restart(), m.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
// web/mapper/public-route-style.ts
function Ie(e) {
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
function Le(e) {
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
var O = ue(document), k = document.getElementById("public-route-map"), Re = document.getElementById("public-route");
if (k && Re) {
	let o = JSON.parse(Re.textContent), v = t(o);
	{
		let t = new ke(v), y = o.Variants?.variants || [{
			id: "primary",
			name: o.Name || "Route",
			distanceMeters: o.DistanceM || 0,
			elevationGainMeters: o.ElevationGainM || 0
		}], ue = o.VariantID || v.variants?.[0]?.id;
		ue && v.variants?.some((e) => e.id === ue) && t.execute({
			type: "variant.select",
			variantId: ue
		}, { history: "ignore" });
		let x = Ie(t.document), ve = new u(), S = null, C = null, w = null, T = document.getElementById("public-route-info"), D = () => {
			T?.open && T.close();
		}, je = () => {
			T && !T.open && T.showModal(), We?.scrollIntoView({ block: "start" });
		}, Re = !1, A = !0, j = !1, M = !1, N = null, ze = null, Be = null, P = () => {
			ze?.pause(), Be?.pause();
		}, F = document.createElement("div");
		F.className = "public-route-presentation", k.parentElement.append(F);
		let Ve = (0, Pe.createRoot)(F), He = document.getElementById("public-route-weather"), Ue = He ? (0, Pe.createRoot)(He) : null, We = document.getElementById("public-route-pace-comparison"), Ge = We ? (0, Pe.createRoot)(We) : null, Ke = document.createElement("div");
		k.parentElement.append(Ke);
		let I = b(x), qe = O.memeMode ? n(x) : i, Je = () => S, Ye = (e) => C?.show(A ? e : null), Xe = (e) => {
			A = e, P(), C?.show(null), C?.refresh(), Ze();
		}, Ze = () => {
			if (!O.memeMode) {
				Ge?.render(null);
				return;
			}
			let e = b(x);
			(e.length !== I.length || e.some((e, t) => e.lng !== I[t].lng || e.lat !== I[t].lat)) && (I = e), Ge?.render((0, E.createElement)(h, {
				controlsHost: Ke,
				enabled: A,
				points: I,
				splits: O.sections ? s(x) : void 0,
				getMap: Je,
				onStart: nt,
				onEditRiders: je,
				onPlaying: $e,
				onControls: tt
			}));
		}, Qe = (e) => {
			j = e, N?.setPlaying(j || M);
		}, $e = (e) => {
			M = e, N?.setPlaying(j || M);
		}, et = (e) => {
			ze = e;
		}, tt = (e) => {
			Be = e;
		}, nt = () => {
			D(), ze?.pause(), C?.show(null), R(), w?.remove();
		}, L = [], R = () => {};
		function rt(e) {
			if (!S) return;
			D(), P(), R(), w?.remove(), Y = null, ht(), $(), S.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(S.getZoom(), 15)
			});
			let t = Ne(e);
			w = new ae({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(t).addTo(S), R = xe(S, w, t), w.on("close", R);
		}
		function it() {
			L.forEach((e) => e.remove()), L = [];
			let e = fe(x), t = document.getElementById("public-route-stops");
			t && Me(t, e, rt);
			let n = _e(x), r = !!n?.forecast && n.forecast.key === le(x, n.start, n.speed, o.RideType || "road"), i = document.querySelector("[data-route-info-open]");
			if (i && (i.hidden = !(e.length || r || O.memeMode || y.length > 1 || O.surfaces && _(x))), S) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ye(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), rt(t);
				}), L.push(new pe({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(S));
			}
		}
		let z, B = null, at, ot = document.getElementById("public-route-details"), st = ot ? e(ot, ".public-route-details__header", () => ot.parentElement.getBoundingClientRect()) : void 0, V, ct = () => {}, H = null, U = null, W = !1, G = !1, lt, ut, dt = x.segments, ft = () => {
			if (dt === x.segments && ut || (ut?.abort(), dt = x.segments, !S || Oe(x))) return;
			let e = x, n = new AbortController();
			ut = n, p(S, e, n.signal).then((r) => {
				r && !n.signal.aborted && x === e && (t.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), x = Ie(t.document), dt = x.segments, K.setDocument(x), q());
			}).catch(() => {});
		}, pt = () => {
			if (!S) return;
			let e = O.surfaces ? _(x) : void 0, t = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(m(x, d(x, e) || [])), mt(), c(e, t, { repeats: me(x) > 1 || he(x).length > 0 }), t && (t.hidden = !e);
		};
		ve.register({
			id: "retki-public",
			mount(e) {
				S = e.map;
				let t = (e) => {
					e.originalEvent && (Re = !0);
				};
				S.on("movestart", t), Ue?.render((0, E.createElement)(Ae, {
					route: x,
					rideType: o.RideType || "road",
					map: S
				}));
				let n = se(S, () => x);
				N = n, n.setPlaying(j || M), S.setLayoutProperty(Se, "icon-allow-overlap", !1), S.setLayoutProperty(Se, "icon-ignore-placement", !1), at = Ce(S, "retki-public-range"), z = Ce(S, "retki-public-profile-zoom"), B && z.show(B, "#0f766e");
				let i = O.crits ? te(S) : void 0;
				i?.update(x);
				let a = (e) => (t, n) => {
					Z(e), gt(`${e}:${n}`, t.startM, t.endM);
				};
				H = g(S, "climbs", a("climbs")), U = g(S, "descents", a("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: e }) => {
					S && (lt = e(S, () => b(x)));
				}), H.update(J, W), U.update(J, G), S.scrollZoom.enable(), pt(), ft();
				let s = f(S, (e) => new pe({ element: e }), () => ee(A ? qe : {
					...qe,
					enabled: !1
				}));
				C = s, A && qe.enabled && s.show(b(x)[0] ?? null), it();
				let c = r(S, () => x, () => V ?? null);
				return {
					setDocument() {
						i?.update(x), pt(), ft();
					},
					destroy() {
						e.map.off("movestart", t), n.destroy(), N === n && (N = null), L.forEach((e) => e.remove()), L = [], R(), P(), Ge?.unmount(), Ke.remove(), Ue?.unmount(), Ve.unmount(), F.remove(), ct(), st?.(), V?.destroy(), i?.destroy(), lt?.destroy(), at?.destroy(), z?.destroy(), S = null, H?.destroy(), H = null, U?.destroy(), U = null, ut?.abort(), c(), s.destroy(), C === s && (C = null), w?.remove();
					}
				};
			}
		});
		let K = de({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: ie,
			contributions: ve,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, x);
		K.setWaypointVisibility?.(!0), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !S) return;
			let t = e.target.markerId, n = x.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || ie.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? ie.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			w?.remove(), w = new ae().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(S);
		});
		function mt() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = we(O.sections ? x : {
				...x,
				sections: []
			}), n = O.surfaces ? Ee(d(x, _(x)) || []) : [];
			e.hidden = t.length === 0 && n.length === 0;
			let r = document.createElement("ul"), i = document.createElement("li");
			i.className = "public-route-legend__route";
			let a = document.createElement("span");
			a.className = "public-route-legend__line", a.style.background = oe(x);
			let o = document.createElement("strong");
			o.textContent = De(x), i.append(a, o), r.append(i);
			for (let e of t) {
				let t = document.createElement("li"), n = document.createElement("span");
				n.className = "public-route-legend__marker", n.style.background = e.color, n.textContent = e.icon ?? "", t.append(n, e.label), r.append(t);
			}
			for (let e of n) {
				let t = document.createElement("li");
				t.title = e.description;
				let n = document.createElement("span");
				n.className = `public-route-legend__surface is-${e.decoration}`, n.style.backgroundColor = e.color, t.append(n, e.label), r.append(t);
			}
			e.replaceChildren(r);
		}
		let q = () => {
			Ue?.render((0, E.createElement)(Ae, {
				route: x,
				rideType: o.RideType || "road",
				map: S
			})), it(), lt?.update(), C?.show(null);
			let e = b(x);
			C?.refresh(), Ze(), Ve.render(O.memeMode ? (0, E.createElement)(Fe, {
				onEnabledChange: Xe,
				musicEnabled: O.memeMusic,
				points: I,
				settings: qe,
				getMap: Je,
				onPoint: Ye,
				onPlaying: Qe,
				onControls: et
			}) : null);
			let t = he(x), n = y.find((e) => e.id === x.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? o.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? o.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Oe(x) ? re(e) : null, H?.update(J, W), U?.update(J, G);
			let i = document.getElementById("public-route-elevation-profile"), s = i?.hidden;
			i && (V = l(i, e, !!Oe(x), (e) => {
				!j && !M && C?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (B = J && e ? a(J, e[0] * J.total, e[1] * J.total) : null, B ? z?.show(B, "#0f766e") : z?.clear(), t && S && J) {
						let e = B ?? a(J, 0, J.total);
						ge(S, e, {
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
				laps: me(x),
				circuitRepeats: t.length > 0,
				circuits: O.crits ? be(x) : [],
				onToggleMapClimbs: () => {
					W = !W, q();
				},
				mapClimbsVisible: W,
				onToggleClimbs: () => Z(Y === "climbs" ? null : "climbs"),
				climbsOpen: Y === "climbs",
				onToggleMapDescents: () => {
					G = !G, q();
				},
				mapDescentsVisible: G,
				onToggleSteepDrops: () => Z(Y === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: Y === "steepDrops",
				onToggleDescents: () => Z(Y === "descents" ? null : "descents"),
				descentsOpen: Y === "descents",
				...O.sections && x.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: x.sections.length
				} : {}
			})), i && s !== i.hidden && S && !Re && !j && !M && K.fitToRoute({ animate: !1 }), $();
		}, J = null, Y = null, X = "", ht = () => {
			X = "", V?.clearSelection(), at?.clear();
		}, gt = (e, t, n) => {
			if (!J || !S || n <= t) return;
			S.stop(), w?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			e.startsWith("climbs:") || e.startsWith("descents:") || e.startsWith("steepDrops:") ? V?.zoomTo(t / J.total, n / J.total, { gradient: !0 }) : V?.setSelection(t / J.total, n / J.total);
			let i = a(J, t, n), o = document.getElementById("public-route-details"), s = o && !o.hidden ? o.getBoundingClientRect().width : 0, c = ce(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, S.getContainer().clientWidth * .48);
			at?.show(i, r, {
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
		}, Z = (e) => {
			let t = !!X;
			Y = e, ht(), w?.remove(), t && S && (S.stop(), K.fitToRoute()), q(), e && ce() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), w?.remove());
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
			} else t.textContent = `Sections (${x.sections.length})`, x.sections.forEach((e, t) => {
				let r = ne(x, e.start), i = ne(x, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, s = J.range(a, o), c = x.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ht(), S?.stop(), K.fitToRoute(), $()) : gt(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, _t = [...document.querySelectorAll("[data-public-variant]")];
		ct = Le(_t[0]?.parentElement ?? null);
		let vt = (e) => {
			let n = y.find((t) => t.id === e);
			if (!n || !v.variants?.some((t) => t.id === e)) return !1;
			P(), t.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), x = Ie(t.document), w?.remove(), ht(), K.setDocument(x), q(), K.fitToRoute(), mt();
			let r = `${(n.distanceMeters / 1e3).toFixed(1)} km${me(x) > 1 ? ` · ${me(x)} laps` : ""}${he(x).length ? ` · ${he(x).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${n.elevationGainMeters} m`;
			for (let [e, t] of [["[data-public-route-name]", Te(n.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let n = document.querySelector(e);
				n && (n.textContent = t, e === "[data-public-route-name]" && n.setAttribute("title", t));
			}
			for (let t of _t) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of _t) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !v.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (vt(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || y[0].id;
			e !== x.activeVariantId && vt(e);
		}), q(), K.fitToRoute({ animate: !1 }), mt();
	}
}

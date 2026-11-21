import { $ as e, $t as t, A as n, B as r, C as i, Ct as a, D as o, Dt as s, E as c, Et as l, G as u, I as d, Jt as f, K as p, Mt as ee, Q as te, T as m, Tt as h, V as ne, Wt as re, X as ie, Z as ae, _ as oe, _t as g, b as se, bt as _, ct as v, d as y, en as ce, et as le, f as ue, g as de, gt as b, h as x, i as fe, it as pe, k as S, kt as me, l as C, m as he, ot as ge, pt as w, q as _e, rt as ve, s as ye, t as be, tt as xe, u as Se, v as Ce, w as we, x as Te, xt as Ee, y as De } from "./stop-popup-DkDPN8cL.js";
import { c as Oe, t as ke } from "./mapper-shared-Bg45vT3c.js";
// web/mapper/PublicWeather.tsx
var T = a(), E = h();
function Ae({ route: e, rideType: t, map: n }) {
	let r = (0, T.useMemo)(() => ue(e), [e]), i = (0, T.useMemo)(() => r && y(e, r, t), [
		e,
		r,
		t
	]);
	return (0, T.useEffect)(() => {
		if (n && i && r?.showWind) return Se(n, i.points);
	}, [
		n,
		i,
		r?.showWind
	]), !r || !i ? null : /* @__PURE__ */ (0, E.jsxs)("details", {
		className: "public-route-weather",
		children: [
			/* @__PURE__ */ (0, E.jsxs)("summary", { children: ["Wind & weather ", /* @__PURE__ */ (0, E.jsx)("span", { children: new Date(r.start).toLocaleString([], {
				dateStyle: "medium",
				timeStyle: "short"
			}) })] }),
			/* @__PURE__ */ (0, E.jsx)(C, { weather: i }),
			/* @__PURE__ */ (0, E.jsxs)("p", {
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
var D = (e) => `${(e / 1e3).toFixed(1)} km`;
function je(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${D(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = D(e.distanceM);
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
function Me(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${D(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
var Ne = p();
function Pe({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, T.useState)(!1), [u, d] = (0, T.useState)(!1);
	(0, T.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, T.useRef)(null), p = (0, T.useRef)(null), ee = (0, T.useRef)(!1), te = (0, T.useRef)(!1), m = (0, T.useRef)(!1), h = (0, T.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, T.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = _(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = b(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (te.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: h });
		let ne = () => {
			s.matches ? h() : document.hidden || m.current || d.finished || d.play();
		}, re = () => {
			document.hidden ? h() : s.matches || m.current || d.finished || d.play();
		};
		return s.addEventListener("change", ne), document.addEventListener("visibilitychange", re), d.restart(), s.matches || document.hidden || m.current || d.finished || d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", ne), document.removeEventListener("visibilitychange", re);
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
	let ne = (0, T.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), re = (0, T.useCallback)((e) => {
		te.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			te.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, E.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				h(), m.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, E.jsx)(g, {
			readOnly: !0,
			initialClip: t.music,
			onReady: ne,
			onPlaying: re
		}) : /* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			onClick: () => {
				h(), p.current?.restart(), m.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
// web/mapper/public-route-style.ts
function Fe(e) {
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
function Ie(e) {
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
var O = x(document), k = document.getElementById("public-route-map"), A = document.getElementById("public-route");
if (k && A) {
	let a = JSON.parse(A.textContent), p = S(a);
	{
		let h = new ke(p), g = a.Variants?.variants || [{
			id: "primary",
			name: a.Name || "Route",
			distanceMeters: a.DistanceM || 0,
			elevationGainMeters: a.ElevationGainM || 0
		}], _ = a.VariantID || p.variants?.[0]?.id;
		_ && p.variants?.some((e) => e.id === _) && h.execute({
			type: "variant.select",
			variantId: _
		}, { history: "ignore" });
		let y = Fe(h.document), ue = new u(), b = null, x = null, S = null, C = document.getElementById("public-route-info"), Se = () => {
			C?.open && C.close();
		}, E = () => {
			C && !C.open && C.showModal(), He?.scrollIntoView({ block: "start" });
		}, D = !1, A = !0, j = !1, M = !1, N = null, Le = null, Re = null, P = () => {
			Le?.pause(), Re?.pause();
		}, F = document.createElement("div");
		F.className = "public-route-presentation", k.parentElement.append(F);
		let ze = (0, Ne.createRoot)(F), Be = document.getElementById("public-route-weather"), Ve = Be ? (0, Ne.createRoot)(Be) : null, He = document.getElementById("public-route-pace-comparison"), Ue = He ? (0, Ne.createRoot)(He) : null, We = document.createElement("div");
		k.parentElement.append(We);
		let I = n(y), Ge = O.memeMode ? me(y) : l, Ke = () => b, qe = (e) => x?.show(A ? e : null), Je = (e) => {
			A = e, P(), x?.show(null), x?.refresh(), Ye();
		}, Ye = () => {
			if (!O.memeMode) {
				Ue?.render(null);
				return;
			}
			let e = n(y);
			(e.length !== I.length || e.some((e, t) => e.lng !== I[t].lng || e.lat !== I[t].lat)) && (I = e), Ue?.render((0, T.createElement)(Ee, {
				controlsHost: We,
				enabled: A,
				points: I,
				splits: O.sections ? re(y) : void 0,
				getMap: Ke,
				onStart: et,
				onEditRiders: E,
				onPlaying: Ze,
				onControls: $e
			}));
		}, Xe = (e) => {
			j = e, N?.setPlaying(j || M);
		}, Ze = (e) => {
			M = e, N?.setPlaying(j || M);
		}, Qe = (e) => {
			Le = e;
		}, $e = (e) => {
			Re = e;
		}, et = () => {
			Se(), Le?.pause(), x?.show(null), R(), S?.remove();
		}, L = [], R = () => {};
		function tt(e) {
			if (!b) return;
			Se(), P(), R(), S?.remove(), Y = null, pt(), $(), b.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(b.getZoom(), 15)
			});
			let t = Me(e);
			S = new pe({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(t).addTo(b), R = be(b, S, t), S.on("close", R);
		}
		function nt() {
			L.forEach((e) => e.remove()), L = [];
			let e = fe(y), t = document.getElementById("public-route-stops");
			if (t && je(t, e, tt), b) for (let t of e) {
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
					e.stopPropagation(), tt(t);
				}), L.push(new ve({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(b));
			}
		}
		let z, B = null, rt, it = document.getElementById("public-route-details"), at = it ? te(it, ".public-route-details__header", () => it.parentElement.getBoundingClientRect()) : void 0, V, ot = () => {}, H = null, U = null, W = !1, G = !1, st, ct, lt = y.segments, ut = () => {
			if (lt === y.segments && ct || (ct?.abort(), lt = y.segments, !b || Oe(y))) return;
			let e = y, t = new AbortController();
			ct = t, o(b, e, t.signal).then((n) => {
				n && !t.signal.aborted && y === e && (h.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), y = Fe(h.document), lt = y.segments, K.setDocument(y), q());
			}).catch(() => {});
		}, dt = () => {
			if (!b) return;
			let e = O.surfaces ? r(y) : void 0, t = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(Te(y, d(y, e) || [])), ft(), ne(e, t, { repeats: v(y) > 1 || w(y).length > 0 }), t && (t.hidden = !e);
		};
		ue.register({
			id: "retki-public",
			mount(e) {
				b = e.map;
				let r = (e) => {
					e.originalEvent && (D = !0);
				};
				b.on("movestart", r), Ve?.render((0, T.createElement)(Ae, {
					route: y,
					rideType: a.RideType || "road",
					map: b
				}));
				let i = t(b, () => y);
				N = i, i.setPlaying(j || M), b.setLayoutProperty(ce, "icon-allow-overlap", !1), b.setLayoutProperty(ce, "icon-ignore-placement", !1), rt = le(b, "retki-public-range"), z = le(b, "retki-public-profile-zoom"), B && z.show(B, "#0f766e");
				let o = O.crits ? ae(b) : void 0;
				o?.update(y);
				let l = (e) => (t, n) => {
					Z(e), mt(`${e}:${n}`, t.startM, t.endM);
				};
				H = we(b, "climbs", l("climbs")), U = we(b, "descents", l("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: e }) => {
					b && (st = e(b, () => n(y)));
				}), H.update(J, W), U.update(J, G), b.scrollZoom.enable(), dt(), ut();
				let u = ee(b, (e) => new ve({ element: e }), () => s(A ? Ge : {
					...Ge,
					enabled: !1
				}));
				x = u, A && Ge.enabled && u.show(n(y)[0] ?? null), nt();
				let d = c(b, () => y, () => V ?? null);
				return {
					setDocument() {
						o?.update(y), dt(), ut();
					},
					destroy() {
						e.map.off("movestart", r), i.destroy(), N === i && (N = null), L.forEach((e) => e.remove()), L = [], R(), P(), Ue?.unmount(), We.remove(), Ve?.unmount(), ze.unmount(), F.remove(), ot(), at?.(), V?.destroy(), o?.destroy(), st?.destroy(), rt?.destroy(), z?.destroy(), b = null, H?.destroy(), H = null, U?.destroy(), U = null, ct?.abort(), d(), u.destroy(), x === u && (x = null), S?.remove();
					}
				};
			}
		});
		let K = he({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: de,
			contributions: ue,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, y);
		K.setWaypointVisibility?.(!0), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !b) return;
			let t = e.target.markerId, n = y.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || de.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? de.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			S?.remove(), S = new pe().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(b);
		});
		function ft() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = oe(O.sections ? y : {
				...y,
				sections: []
			}), n = O.surfaces ? se(d(y, r(y)) || []) : [];
			e.hidden = t.length === 0 && n.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = De(y);
			let s = document.createElement("strong");
			s.textContent = Ce(y), a.append(o, s), i.append(a);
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
			Ve?.render((0, T.createElement)(Ae, {
				route: y,
				rideType: a.RideType || "road",
				map: b
			})), nt(), st?.update(), x?.show(null);
			let e = n(y);
			x?.refresh(), Ye(), ze.render(O.memeMode ? (0, T.createElement)(Pe, {
				onEnabledChange: Je,
				musicEnabled: O.memeMusic,
				points: I,
				settings: Ge,
				getMap: Ke,
				onPoint: qe,
				onPlaying: Xe,
				onControls: Qe
			}) : null);
			let t = w(y), r = g.find((e) => e.id === y.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? a.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? a.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Oe(y) ? ie(e) : null, H?.update(J, W), U?.update(J, G);
			let o = document.getElementById("public-route-elevation-profile"), s = o?.hidden;
			o && (V = _e(o, e, !!Oe(y), (e) => {
				!j && !M && x?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (B = J && e ? m(J, e[0] * J.total, e[1] * J.total) : null, B ? z?.show(B, "#0f766e") : z?.clear(), t && b && J) {
						let e = B ?? m(J, 0, J.total);
						xe(b, e, {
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
				laps: v(y),
				circuitRepeats: t.length > 0,
				circuits: O.crits ? ge(y) : [],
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
				...O.sections && y.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: y.sections.length
				} : {}
			})), o && s !== o.hidden && b && !D && !j && !M && K.fitToRoute(), $();
		}, J = null, Y = null, X = "", pt = () => {
			X = "", V?.clearSelection(), rt?.clear();
		}, mt = (t, n, r) => {
			if (!J || !b || r <= n) return;
			b.stop(), S?.remove(), X = t;
			let i = t.startsWith("steepDrops:") ? "#b45309" : t.startsWith("descents:") ? "#2563eb" : t.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			t.startsWith("climbs:") || t.startsWith("descents:") || t.startsWith("steepDrops:") ? V?.zoomTo(n / J.total, r / J.total, { gradient: !0 }) : V?.setSelection(n / J.total, r / J.total);
			let a = m(J, n, r), o = document.getElementById("public-route-details"), s = o && !o.hidden ? o.getBoundingClientRect().width : 0, c = e(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, b.getContainer().clientWidth * .48);
			rt?.show(a, i, {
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
			Y = t, pt(), S?.remove(), n && b && (b.stop(), K.fitToRoute()), q(), t && e() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), S?.remove());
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
			} else t.textContent = `Sections (${y.sections.length})`, y.sections.forEach((e, t) => {
				let r = f(y, e.start), i = f(y, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, s = J.range(a, o), c = y.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (pt(), b?.stop(), K.fitToRoute(), $()) : mt(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, ht = [...document.querySelectorAll("[data-public-variant]")];
		ot = Ie(ht[0]?.parentElement ?? null);
		let gt = (e) => {
			let t = g.find((t) => t.id === e);
			if (!t || !p.variants?.some((t) => t.id === e)) return !1;
			P(), h.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), y = Fe(h.document), S?.remove(), pt(), K.setDocument(y), q(), K.fitToRoute(), ft();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${v(y) > 1 ? ` · ${v(y)} laps` : ""}${w(y).length ? ` · ${w(y).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, a] of [["[data-public-route-name]", i(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) for (let t of document.querySelectorAll(e)) t.textContent = a, e === "[data-public-route-name]" && t.setAttribute("title", a);
			for (let t of ht) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of ht) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !p.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (gt(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || g[0].id;
			e !== y.activeVariantId && gt(e);
		}), q(), K.fitToRoute(), ft();
	}
}

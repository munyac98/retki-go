import { A as e, B as t, C as n, Ct as r, F as i, G as a, H as o, J as s, K as c, P as l, St as u, U as d, V as f, W as p, X as m, _ as h, at as g, b as _, c as v, ct as y, d as ee, dt as te, f as ne, ft as re, h as ie, i as ae, it as b, l as x, lt as oe, m as se, mt as ce, p as le, s as ue, t as de, tt as fe, u as pe, v as me, w as S, x as he, y as ge, z as _e } from "./stop-popup-D_3pouFD.js";
import { a as ve, b as ye, i as C, r as be, t as w, w as xe } from "./client-LRIkRyaZ.js";
import { a as Se, r as Ce } from "./mapbox-global-BGz4vdkh.js";
import { c as we, t as Te } from "./mapper-shared-DNJzcQCn.js";
// web/mapper/public-stops.ts
var T = (e) => `${(e / 1e3).toFixed(1)} km`;
function Ee(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${T(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = T(e.distanceM);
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
function De(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${T(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
var Oe = w(), E = be(), D = C();
function ke({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, E.useState)(!1), [u, d] = (0, E.useState)(!1);
	(0, E.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, E.useRef)(null), p = (0, E.useRef)(null), m = (0, E.useRef)(!1), h = (0, E.useRef)(!1), _ = (0, E.useRef)(!1), v = (0, E.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = y(e, (e) => {
			if (r(e), !o || !e || !m.current || !f.current || l) return;
			let i = n();
			!c && i && (c = b(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			m.current = e, i(e), e || (h.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: v });
		let g = () => {
			s.matches ? v() : document.hidden || _.current || d.finished || d.play();
		}, ee = () => {
			document.hidden ? v() : s.matches || _.current || d.finished || d.play();
		};
		return s.addEventListener("change", g), document.addEventListener("visibilitychange", ee), d.restart(), s.matches || document.hidden || _.current || d.finished || d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", g), document.removeEventListener("visibilitychange", ee);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		v,
		o,
		u
	]);
	let ee = (0, E.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), te = (0, E.useCallback)((e) => {
		h.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			h.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, D.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				v(), _.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, D.jsx)(g, {
			readOnly: !0,
			initialClip: t.music,
			onReady: ee,
			onPlaying: te
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			onClick: () => {
				v(), p.current?.restart(), _.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
// web/mapper/public-route-style.ts
function Ae(e) {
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
function je(e) {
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
	let g = JSON.parse(A.textContent), y = n(g);
	{
		let n = new Te(y), b = g.Variants?.variants || [{
			id: "primary",
			name: g.Name || "Route",
			distanceMeters: g.DistanceM || 0,
			elevationGainMeters: g.ElevationGainM || 0
		}], x = g.VariantID || y.variants?.[0]?.id;
		x && y.variants?.some((e) => e.id === x) && n.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let C = Ae(n.document), be = new _e(), w = null, T = null, D = null, A = !0, j = !1, M = !1, N = null, Me = null, Ne = null, P = () => {
			Me?.pause(), Ne?.pause();
		}, F = document.createElement("div");
		F.className = "public-route-presentation", k.parentElement.append(F);
		let Pe = (0, Oe.createRoot)(F), Fe = document.getElementById("public-route-pace-comparison"), Ie = Fe ? (0, Oe.createRoot)(Fe) : null, Le = document.createElement("div");
		k.parentElement.append(Le);
		let I = S(C), Re = O.memeMode ? ce(C) : te, ze = () => w, Be = (e) => T?.show(A ? e : null), Ve = (e) => {
			A = e, P(), T?.show(null), T?.refresh(), He();
		}, He = () => {
			if (!O.memeMode) {
				Ie?.render(null);
				return;
			}
			let e = S(C);
			(e.length !== I.length || e.some((e, t) => e.lng !== I[t].lng || e.lat !== I[t].lat)) && (I = e), Ie?.render((0, E.createElement)(oe, {
				controlsHost: Le,
				enabled: A,
				points: I,
				splits: O.sections ? ye(C) : void 0,
				getMap: ze,
				onStart: qe,
				onPlaying: We,
				onControls: Ke
			}));
		}, Ue = (e) => {
			j = e, N?.setPlaying(j || M);
		}, We = (e) => {
			M = e, N?.setPlaying(j || M);
		}, Ge = (e) => {
			Me = e;
		}, Ke = (e) => {
			Ne = e;
		}, qe = () => {
			Me?.pause(), T?.show(null), R(), D?.remove(), k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, L = [], R = () => {};
		function Je(e) {
			if (!w) return;
			P(), R(), D?.remove(), Y = null, ot(), $();
			let t = k.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), w.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(w.getZoom(), 15)
			});
			let n = De(e);
			D = new Se({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(w), R = de(w, D, n), D.on("close", R);
		}
		function Ye() {
			L.forEach((e) => e.remove()), L = [];
			let e = ae(C), t = document.getElementById("public-route-stops");
			if (t && Ee(t, e, Je), w) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ue(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Je(t);
				}), L.push(new Ce({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(w));
			}
		}
		let z, B = null, Xe, Ze = document.getElementById("public-route-details"), Qe = Ze ? d(Ze, ".public-route-details__header", () => Ze.parentElement.getBoundingClientRect()) : void 0, V, $e = () => {}, H = null, U = null, W = !1, G = !1, et, tt, nt = C.segments, rt = () => {
			if (nt === C.segments && tt || (tt?.abort(), nt = C.segments, !w || we(C))) return;
			let e = C, t = new AbortController();
			tt = t, he(w, e, t.signal).then((r) => {
				r && !t.signal.aborted && C === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), C = Ae(n.document), nt = C.segments, K.setDocument(C), q());
			}).catch(() => {});
		}, it = () => {
			if (!w) return;
			let t = O.surfaces ? l(C) : void 0, n = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(ie(C, e(C, t) || [])), at(), i(t, n, { repeats: m(C) > 1 || fe(C).length > 0 }), n && (n.hidden = !t);
		};
		be.register({
			id: "retki-public",
			mount(e) {
				w = e.map;
				let t = u(w, () => C);
				N = t, t.setPlaying(j || M), w.setLayoutProperty(r, "icon-allow-overlap", !1), w.setLayoutProperty(r, "icon-ignore-placement", !1), Xe = a(w, "retki-public-range"), z = a(w, "retki-public-profile-zoom"), B && z.show(B, "#0f766e");
				let n = O.crits ? o(w) : void 0;
				n?.update(C);
				let i = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				H = me(w, "climbs", i("climbs")), U = me(w, "descents", i("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-6XIqc7Ao.js").then(({ mountRouteFlyover: e }) => {
					w && (et = e(w, () => S(C)));
				}), H.update(J, W), U.update(J, G), w.scrollZoom.enable(), it(), rt();
				let s = ve(w, (e) => new Ce({ element: e }), () => re(A ? Re : {
					...Re,
					enabled: !1
				}));
				T = s, A && Re.enabled && s.show(S(C)[0] ?? null), Ye();
				let c = _(w, () => C, () => V ?? null);
				return {
					setDocument() {
						n?.update(C), it(), rt();
					},
					destroy() {
						t.destroy(), N === t && (N = null), L.forEach((e) => e.remove()), L = [], R(), P(), Ie?.unmount(), Le.remove(), Pe.unmount(), F.remove(), $e(), Qe?.(), V?.destroy(), n?.destroy(), et?.destroy(), Xe?.destroy(), z?.destroy(), w = null, H?.destroy(), H = null, U?.destroy(), U = null, tt?.abort(), c(), s.destroy(), T === s && (T = null), D?.remove();
					}
				};
			}
		});
		let K = v({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: pe,
			contributions: be,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, C);
		K.setWaypointVisibility?.(!0), K.fitToRoute(), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !w) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || pe.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? pe.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new Se().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(w);
		});
		function at() {
			let t = document.getElementById("public-route-legend");
			if (!t) return;
			let n = ee(O.sections ? C : {
				...C,
				sections: []
			}), r = O.surfaces ? se(e(C, l(C)) || []) : [];
			t.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = le(C);
			let s = document.createElement("strong");
			s.textContent = ne(C), a.append(o, s), i.append(a);
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("span");
				n.className = "public-route-legend__marker", n.style.background = e.color, n.textContent = e.icon ?? "", t.append(n, e.label), i.append(t);
			}
			for (let e of r) {
				let t = document.createElement("li");
				t.title = e.description;
				let n = document.createElement("span");
				n.className = `public-route-legend__surface is-${e.decoration}`, n.style.backgroundColor = e.color, t.append(n, e.label), i.append(t);
			}
			t.replaceChildren(i);
		}
		let q = () => {
			Ye(), et?.update(), T?.show(null);
			let e = S(C);
			T?.refresh(), He(), Pe.render(O.memeMode ? (0, E.createElement)(ke, {
				onEnabledChange: Ve,
				musicEnabled: O.memeMusic,
				points: I,
				settings: Re,
				getMap: ze,
				onPoint: Be,
				onPlaying: Ue,
				onControls: Ge
			}) : null);
			let n = fe(C), r = b.find((e) => e.id === C.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			n.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? g.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? g.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = we(C) ? f(e) : null, H?.update(J, W), U?.update(J, G);
			let a = document.getElementById("public-route-elevation-profile");
			a && (V = t(a, e, !!we(C), (e) => {
				!j && !M && T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (B = J && e ? ge(J, e[0] * J.total, e[1] * J.total) : null, B ? z?.show(B, "#0f766e") : z?.clear(), t && w && J) {
						let e = B ?? ge(J, 0, J.total);
						c(w, e, {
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
				laps: m(C),
				circuitRepeats: n.length > 0,
				circuits: O.crits ? s(C) : [],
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
				...O.sections && C.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: C.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", ot = () => {
			X = "", V?.clearSelection(), Xe?.clear();
		}, st = (e, t, n) => {
			if (!J || !w || n <= t) return;
			w.stop(), D?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			V?.setSelection(t / J.total, n / J.total);
			let i = ge(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = p(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			Xe?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), $();
		}, Z = (e) => {
			let t = !!X;
			Y = e, ot(), D?.remove(), t && w && (w.stop(), K.fitToRoute()), q(), e && p() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), D?.remove());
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
			} else t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let r = xe(C, e.start), i = xe(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, s = J.range(a, o), c = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ot(), w?.stop(), K.fitToRoute(), $()) : st(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, ct = [...document.querySelectorAll("[data-public-variant]")];
		$e = je(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !y.variants?.some((t) => t.id === e)) return !1;
			P(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = Ae(n.document), D?.remove(), ot(), K.setDocument(C), K.fitToRoute(), q(), at();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${m(C) > 1 ? ` · ${m(C)} laps` : ""}${fe(C).length ? ` · ${fe(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", h(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of ct) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of ct) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !y.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (lt(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || b[0].id;
			e !== C.activeVariantId && lt(e);
		}), q(), at();
	}
}

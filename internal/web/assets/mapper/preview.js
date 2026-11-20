import { A as e, B as t, C as n, F as r, G as i, J as a, K as o, P as s, Q as c, Tt as l, U as u, W as d, X as f, _ as p, b as ee, c as m, d as h, dt as g, f as _, gt as te, h as ne, i as re, l as v, m as ie, mt as ae, ot as y, p as oe, pt as se, q as ce, rt as le, s as ue, st as b, t as de, u as fe, ut as x, v as pe, w as S, wt as me, x as he, y as ge, z as _e } from "./stop-popup-DjggoroH.js";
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
	let f = (0, E.useRef)(null), p = (0, E.useRef)(null), ee = (0, E.useRef)(!1), m = (0, E.useRef)(!1), h = (0, E.useRef)(!1), g = (0, E.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = x(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = y(i, () => {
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
	let _ = (0, E.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), te = (0, E.useCallback)((e) => {
		m.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			m.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, D.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				g(), h.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, D.jsx)(b, {
			readOnly: !0,
			initialClip: t.music,
			onReady: _,
			onPlaying: te
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
			type: "button",
			onClick: () => {
				g(), p.current?.restart(), h.current = !0, l(!0);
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
var O = v(document), k = document.getElementById("public-route-map"), A = document.getElementById("public-route");
if (k && A) {
	let v = JSON.parse(A.textContent), y = n(v);
	{
		let n = new Te(y), b = v.Variants?.variants || [{
			id: "primary",
			name: v.Name || "Route",
			distanceMeters: v.DistanceM || 0,
			elevationGainMeters: v.ElevationGainM || 0
		}], x = v.VariantID || y.variants?.[0]?.id;
		x && y.variants?.some((e) => e.id === x) && n.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let C = Ae(n.document), be = new _e(), w = null, T = null, D = null, A = !0, j = !1, M = !1, N = null, Me = null, Ne = null, P = () => {
			Me?.pause(), Ne?.pause();
		}, Pe = document.createElement("div");
		Pe.className = "public-route-presentation", k.parentElement.append(Pe);
		let Fe = (0, Oe.createRoot)(Pe), Ie = document.getElementById("public-route-pace-comparison"), Le = Ie ? (0, Oe.createRoot)(Ie) : null, Re = document.createElement("div");
		k.parentElement.append(Re);
		let F = S(C), ze = O.memeMode ? te(C) : se, Be = () => w, Ve = (e) => T?.show(A ? e : null), He = (e) => {
			A = e, P(), T?.show(null), T?.refresh(), Ue();
		}, Ue = () => {
			if (!O.memeMode) {
				Le?.render(null);
				return;
			}
			let e = S(C);
			(e.length !== F.length || e.some((e, t) => e.lng !== F[t].lng || e.lat !== F[t].lat)) && (F = e), Le?.render((0, E.createElement)(g, {
				controlsHost: Re,
				enabled: A,
				points: F,
				splits: O.sections ? ye(C) : void 0,
				getMap: Be,
				onStart: Je,
				onPlaying: Ge,
				onControls: qe
			}));
		}, We = (e) => {
			j = e, N?.setPlaying(j || M);
		}, Ge = (e) => {
			M = e, N?.setPlaying(j || M);
		}, Ke = (e) => {
			Me = e;
		}, qe = (e) => {
			Ne = e;
		}, Je = () => {
			Me?.pause(), T?.show(null), L(), D?.remove(), k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, I = [], L = () => {};
		function Ye(e) {
			if (!w) return;
			P(), L(), D?.remove(), Y = null, ot(), $();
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
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(w), L = de(w, D, n), D.on("close", L);
		}
		function Xe() {
			I.forEach((e) => e.remove()), I = [];
			let e = re(C), t = document.getElementById("public-route-stops");
			if (t && Ee(t, e, Ye), w) for (let t of e) {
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
					e.stopPropagation(), Ye(t);
				}), I.push(new Ce({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(w));
			}
		}
		let R, z = null, Ze, Qe = document.getElementById("public-route-details"), $e = Qe ? i(Qe, ".public-route-details__header", () => Qe.parentElement.getBoundingClientRect()) : void 0, B, et = () => {}, V = null, H = null, U = !1, W = !1, tt, G, nt = C.segments, rt = () => {
			if (nt === C.segments && G || (G?.abort(), nt = C.segments, !w || we(C))) return;
			let e = C, t = new AbortController();
			G = t, he(w, e, t.signal).then((r) => {
				r && !t.signal.aborted && C === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), C = Ae(n.document), nt = C.segments, K.setDocument(C), q());
			}).catch(() => {});
		}, it = () => {
			if (!w) return;
			let t = O.surfaces ? s(C) : void 0, n = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(ne(C, e(C, t) || [])), at(), r(t, n, { repeats: c(C) > 1 || le(C).length > 0 }), n && (n.hidden = !t);
		};
		be.register({
			id: "retki-public",
			mount(e) {
				w = e.map;
				let t = me(w, () => C);
				N = t, t.setPlaying(j || M), w.setLayoutProperty(l, "icon-allow-overlap", !1), w.setLayoutProperty(l, "icon-ignore-placement", !1), Ze = ce(w, "retki-public-range"), R = ce(w, "retki-public-profile-zoom"), z && R.show(z, "#0f766e");
				let n = O.crits ? d(w) : void 0;
				n?.update(C);
				let r = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				V = pe(w, "climbs", r("climbs")), H = pe(w, "descents", r("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-6XIqc7Ao.js").then(({ mountRouteFlyover: e }) => {
					w && (tt = e(w, () => S(C)));
				}), V.update(J, U), H.update(J, W), w.scrollZoom.enable(), it(), rt();
				let i = ve(w, (e) => new Ce({ element: e }), () => ae(A ? ze : {
					...ze,
					enabled: !1
				}));
				T = i, A && ze.enabled && i.show(S(C)[0] ?? null), Xe();
				let a = ee(w, () => C, () => B ?? null);
				return {
					setDocument() {
						n?.update(C), it(), rt();
					},
					destroy() {
						t.destroy(), N === t && (N = null), I.forEach((e) => e.remove()), I = [], L(), P(), Le?.unmount(), Re.remove(), Fe.unmount(), Pe.remove(), et(), $e?.(), B?.destroy(), n?.destroy(), tt?.destroy(), Ze?.destroy(), R?.destroy(), w = null, V?.destroy(), V = null, H?.destroy(), H = null, G?.abort(), a(), i.destroy(), T === i && (T = null), D?.remove();
					}
				};
			}
		});
		let K = m({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: fe,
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
			i.textContent = n.label || fe.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? fe.get(n.kind) : void 0;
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
			let n = h(O.sections ? C : {
				...C,
				sections: []
			}), r = O.surfaces ? ie(e(C, s(C)) || []) : [];
			t.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = oe(C);
			let c = document.createElement("strong");
			c.textContent = _(C), a.append(o, c), i.append(a);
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
			Xe(), tt?.update(), T?.show(null);
			let e = S(C);
			T?.refresh(), Ue(), Fe.render(O.memeMode ? (0, E.createElement)(ke, {
				onEnabledChange: He,
				musicEnabled: O.memeMusic,
				points: F,
				settings: ze,
				getMap: Be,
				onPoint: Ve,
				onPlaying: We,
				onControls: Ke
			}) : null);
			let n = le(C), r = b.find((e) => e.id === C.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			n.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? v.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? v.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = we(C) ? u(e) : null, V?.update(J, U), H?.update(J, W);
			let o = document.getElementById("public-route-elevation-profile");
			o && (B = t(o, e, !!we(C), (e) => {
				!j && !M && T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (z = J && e ? ge(J, e[0] * J.total, e[1] * J.total) : null, z ? R?.show(z, "#0f766e") : R?.clear(), t && w && J) {
						let e = z ?? ge(J, 0, J.total);
						a(w, e, {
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
				laps: c(C),
				circuitRepeats: n.length > 0,
				circuits: O.crits ? f(C) : [],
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
				...O.sections && C.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: C.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", ot = () => {
			X = "", B?.clearSelection(), Ze?.clear();
		}, st = (e, t, n) => {
			if (!J || !w || n <= t) return;
			w.stop(), D?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			e.startsWith("climbs:") || e.startsWith("descents:") || e.startsWith("steepDrops:") ? B?.zoomTo(t / J.total, n / J.total, { gradient: !0 }) : B?.setSelection(t / J.total, n / J.total);
			let i = ge(J, t, n), a = document.getElementById("public-route-details"), s = a && !a.hidden ? a.getBoundingClientRect().width : 0, c = o(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, w.getContainer().clientWidth * .48);
			Ze?.show(i, r, {
				padding: {
					top: 48,
					bottom: c && !l && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), $();
		}, Z = (e) => {
			let t = !!X;
			Y = e, ot(), D?.remove(), t && w && (w.stop(), K.fitToRoute()), q(), e && o() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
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
		et = je(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !y.variants?.some((t) => t.id === e)) return !1;
			P(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = Ae(n.document), D?.remove(), ot(), K.setDocument(C), K.fitToRoute(), q(), at();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${c(C) > 1 ? ` · ${c(C)} laps` : ""}${le(C).length ? ` · ${le(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", p(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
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

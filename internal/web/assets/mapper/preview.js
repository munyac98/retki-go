import { A as e, B as t, C as n, Ct as r, Et as i, F as a, G as o, Ht as s, J as c, Jt as l, K as u, P as d, Q as f, Rt as p, V as ee, W as m, Y as h, Z as g, _ as te, _t as _, b as ne, bt as re, c as ie, d as ae, dt as v, et as oe, f as se, h as ce, ht as le, i as ue, l as y, m as de, mt as b, nt as x, p as fe, q as pe, qt as me, s as he, st as ge, t as _e, u as ve, ut as ye, v as be, w as S, x as xe, xt as Se, y as Ce, yt as C, z as we } from "./stop-popup-Dlwux75f.js";
import { c as Te, t as Ee } from "./mapper-shared-Bg45vT3c.js";
// web/mapper/public-stops.ts
var w = (e) => `${(e / 1e3).toFixed(1)} km`;
function De(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${w(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = w(e.distanceM);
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
function Oe(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${w(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
var ke = t(), T = _(), E = C();
function Ae({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, T.useState)(!1), [u, d] = (0, T.useState)(!1);
	(0, T.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, T.useRef)(null), p = (0, T.useRef)(null), ee = (0, T.useRef)(!1), m = (0, T.useRef)(!1), h = (0, T.useRef)(!1), g = (0, T.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, T.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = b(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = ye(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (m.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: g });
		let te = () => {
			s.matches ? g() : document.hidden || h.current || d.finished || d.play();
		}, _ = () => {
			document.hidden ? g() : s.matches || h.current || d.finished || d.play();
		};
		return s.addEventListener("change", te), document.addEventListener("visibilitychange", _), d.restart(), s.matches || document.hidden || h.current || d.finished || d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", te), document.removeEventListener("visibilitychange", _);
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
	let te = (0, T.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), _ = (0, T.useCallback)((e) => {
		m.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			m.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, E.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				g(), h.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, E.jsx)(v, {
			readOnly: !0,
			initialClip: t.music,
			onReady: te,
			onPlaying: _
		}) : /* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			onClick: () => {
				g(), p.current?.restart(), h.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
// web/mapper/public-route-style.ts
function je(e) {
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
function Me(e) {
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
var D = y(document), O = document.getElementById("public-route-map"), k = document.getElementById("public-route");
if (O && k) {
	let t = JSON.parse(k.textContent), _ = n(t);
	{
		let n = new Ee(_), v = t.Variants?.variants || [{
			id: "primary",
			name: t.Name || "Route",
			distanceMeters: t.DistanceM || 0,
			elevationGainMeters: t.ElevationGainM || 0
		}], y = t.VariantID || _.variants?.[0]?.id;
		y && _.variants?.some((e) => e.id === y) && n.execute({
			type: "variant.select",
			variantId: y
		}, { history: "ignore" });
		let b = je(n.document), ye = new we(), C = null, w = null, E = null, k = !0, A = !1, j = !1, M = null, Ne = null, Pe = null, Fe = () => {
			Ne?.pause(), Pe?.pause();
		}, N = document.createElement("div");
		N.className = "public-route-presentation", O.parentElement.append(N);
		let Ie = (0, ke.createRoot)(N), Le = document.getElementById("public-route-pace-comparison"), Re = Le ? (0, ke.createRoot)(Le) : null, ze = document.createElement("div");
		O.parentElement.append(ze);
		let P = S(b), Be = D.memeMode ? r(b) : re, Ve = () => C, He = (e) => w?.show(k ? e : null), Ue = (e) => {
			k = e, Fe(), w?.show(null), w?.refresh(), We();
		}, We = () => {
			if (!D.memeMode) {
				Re?.render(null);
				return;
			}
			let e = S(b);
			(e.length !== P.length || e.some((e, t) => e.lng !== P[t].lng || e.lat !== P[t].lat)) && (P = e), Re?.render((0, T.createElement)(le, {
				controlsHost: ze,
				enabled: k,
				points: P,
				splits: D.sections ? p(b) : void 0,
				getMap: Ve,
				onStart: Ye,
				onPlaying: Ke,
				onControls: Je
			}));
		}, Ge = (e) => {
			A = e, M?.setPlaying(A || j);
		}, Ke = (e) => {
			j = e, M?.setPlaying(A || j);
		}, qe = (e) => {
			Ne = e;
		}, Je = (e) => {
			Pe = e;
		}, Ye = () => {
			Ne?.pause(), w?.show(null), I(), E?.remove(), O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, F = [], I = () => {};
		function Xe(e) {
			if (!C) return;
			Fe(), I(), E?.remove(), Y = null, ot(), $();
			let t = O.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), C.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(C.getZoom(), 15)
			});
			let n = Oe(e);
			E = new f({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(C), I = _e(C, E, n), E.on("close", I);
		}
		function Ze() {
			F.forEach((e) => e.remove()), F = [];
			let e = ue(b), t = document.getElementById("public-route-stops");
			if (t && De(t, e, Xe), C) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = he(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Xe(t);
				}), F.push(new g({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(C));
			}
		}
		let L, R = null, z, Qe = document.getElementById("public-route-details"), $e = Qe ? u(Qe, ".public-route-details__header", () => Qe.parentElement.getBoundingClientRect()) : void 0, B, et = () => {}, V = null, H = null, U = !1, W = !1, tt, G, nt = b.segments, rt = () => {
			if (nt === b.segments && G || (G?.abort(), nt = b.segments, !C || Te(b))) return;
			let e = b, t = new AbortController();
			G = t, xe(C, e, t.signal).then((r) => {
				r && !t.signal.aborted && b === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), b = je(n.document), nt = b.segments, K.setDocument(b), q());
			}).catch(() => {});
		}, it = () => {
			if (!C) return;
			let t = D.surfaces ? d(b) : void 0, n = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(ce(b, e(b, t) || [])), at(), a(t, n, { repeats: x(b) > 1 || ge(b).length > 0 }), n && (n.hidden = !t);
		};
		ye.register({
			id: "retki-public",
			mount(e) {
				C = e.map;
				let t = me(C, () => b);
				M = t, t.setPlaying(A || j), C.setLayoutProperty(l, "icon-allow-overlap", !1), C.setLayoutProperty(l, "icon-ignore-placement", !1), z = c(C, "retki-public-range"), L = c(C, "retki-public-profile-zoom"), R && L.show(R, "#0f766e");
				let n = D.crits ? o(C) : void 0;
				n?.update(b);
				let r = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				V = be(C, "climbs", r("climbs")), H = be(C, "descents", r("descents")), O.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: e }) => {
					C && (tt = e(C, () => S(b)));
				}), V.update(J, U), H.update(J, W), C.scrollZoom.enable(), it(), rt();
				let a = i(C, (e) => new g({ element: e }), () => Se(k ? Be : {
					...Be,
					enabled: !1
				}));
				w = a, k && Be.enabled && a.show(S(b)[0] ?? null), Ze();
				let s = ne(C, () => b, () => B ?? null);
				return {
					setDocument() {
						n?.update(b), it(), rt();
					},
					destroy() {
						t.destroy(), M === t && (M = null), F.forEach((e) => e.remove()), F = [], I(), Fe(), Re?.unmount(), ze.remove(), Ie.unmount(), N.remove(), et(), $e?.(), B?.destroy(), n?.destroy(), tt?.destroy(), z?.destroy(), L?.destroy(), C = null, V?.destroy(), V = null, H?.destroy(), H = null, G?.abort(), s(), a.destroy(), w === a && (w = null), E?.remove();
					}
				};
			}
		});
		let K = ie({
			sectionsVisible: D.sections,
			accessToken: O.dataset.mapboxToken,
			markerKinds: ve,
			contributions: ye,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(O, b);
		K.setWaypointVisibility?.(!0), K.fitToRoute(), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !C) return;
			let t = e.target.markerId, n = b.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || ve.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? ve.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			E?.remove(), E = new f().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(C);
		});
		function at() {
			let t = document.getElementById("public-route-legend");
			if (!t) return;
			let n = ae(D.sections ? b : {
				...b,
				sections: []
			}), r = D.surfaces ? de(e(b, d(b)) || []) : [];
			t.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = fe(b);
			let s = document.createElement("strong");
			s.textContent = se(b), a.append(o, s), i.append(a);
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
			Ze(), tt?.update(), w?.show(null);
			let e = S(b);
			w?.refresh(), We(), Ie.render(D.memeMode ? (0, T.createElement)(Ae, {
				onEnabledChange: Ue,
				musicEnabled: D.memeMusic,
				points: P,
				settings: Be,
				getMap: Ve,
				onPoint: He,
				onPlaying: Ge,
				onControls: qe
			}) : null);
			let n = ge(b), r = v.find((e) => e.id === b.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			n.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? t.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? t.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Te(b) ? m(e) : null, V?.update(J, U), H?.update(J, W);
			let a = document.getElementById("public-route-elevation-profile");
			a && (B = ee(a, e, !!Te(b), (e) => {
				!A && !j && w?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (R = J && e ? Ce(J, e[0] * J.total, e[1] * J.total) : null, R ? L?.show(R, "#0f766e") : L?.clear(), t && C && J) {
						let e = R ?? Ce(J, 0, J.total);
						h(C, e, {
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
				laps: x(b),
				circuitRepeats: n.length > 0,
				circuits: D.crits ? oe(b) : [],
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
				...D.sections && b.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: b.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", ot = () => {
			X = "", B?.clearSelection(), z?.clear();
		}, st = (e, t, n) => {
			if (!J || !C || n <= t) return;
			C.stop(), E?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			e.startsWith("climbs:") || e.startsWith("descents:") || e.startsWith("steepDrops:") ? B?.zoomTo(t / J.total, n / J.total, { gradient: !0 }) : B?.setSelection(t / J.total, n / J.total);
			let i = Ce(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = pe(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, C.getContainer().clientWidth * .48);
			z?.show(i, r, {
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
			Y = e, ot(), E?.remove(), t && C && (C.stop(), K.fitToRoute()), q(), e && pe() && window.innerHeight <= 500 && O.getBoundingClientRect().top < 0 && O.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), E?.remove());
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
				let r = s(b, e.start), i = s(b, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, c = J.range(a, o), l = b.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${Q(a)}–${Q(o)}`,
					detail: [
						l && l !== e.name ? l : "",
						Q(o - a),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ot(), C?.stop(), K.fitToRoute(), $()) : st(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Z(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), $(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, c, a);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, u);
		}, ct = [...document.querySelectorAll("[data-public-variant]")];
		et = Me(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !_.variants?.some((t) => t.id === e)) return !1;
			Fe(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = je(n.document), E?.remove(), ot(), K.setDocument(b), K.fitToRoute(), q(), at();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${x(b) > 1 ? ` · ${x(b)} laps` : ""}${ge(b).length ? ` · ${ge(b).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", te(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !_.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || v[0].id;
			e !== b.activeVariantId && lt(e);
		}), q(), at();
	}
}

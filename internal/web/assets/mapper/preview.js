import { a as e, b as t, i as n, r, t as i, w as a } from "./client-DWuVMq92.js";
import { A as o, B as s, C as c, Ct as l, F as u, G as d, H as f, K as p, P as m, St as ee, U as h, V as g, W as te, Y as ne, Z as _, _ as re, at as v, b as ie, c as ae, d as oe, f as se, ft as ce, h as le, ht as ue, i as de, l as y, lt as fe, m as pe, nt as b, ot as x, p as me, pt as he, q as ge, s as _e, t as ve, u as ye, ut as be, v as xe, w as S, x as Se, y as Ce } from "./stop-popup-wFpUg6SR.js";
import { c as we, t as Te } from "./mapper-shared-D9TN81mb.js";
import { a as Ee, r as De } from "./mapbox-global-C6vdzS76.js";
//#region web/mapper/public-stops.ts
var C = (e) => `${(e / 1e3).toFixed(1)} km`;
function Oe(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${C(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = C(e.distanceM);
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
function ke(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${C(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
//#endregion
//#region web/mapper/PublicPresentation.tsx
var Ae = i(), w = r(), T = n();
function je({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, w.useState)(!1), [u, d] = (0, w.useState)(!1);
	(0, w.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, w.useRef)(null), p = (0, w.useRef)(null), m = (0, w.useRef)(!1), ee = (0, w.useRef)(!1), h = (0, w.useRef)(!1), g = (0, w.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, w.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = fe(e, (e) => {
			if (r(e), !o || !e || !m.current || !f.current || l) return;
			let i = n();
			!c && i && (c = v(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			m.current = e, i(e), e || (ee.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: g });
		let te = () => {
			s.matches ? g() : !document.hidden && !h.current && !d.finished && d.play();
		}, ne = () => {
			document.hidden ? g() : !s.matches && !h.current && !d.finished && d.play();
		};
		return s.addEventListener("change", te), document.addEventListener("visibilitychange", ne), d.restart(), !s.matches && !document.hidden && !h.current && !d.finished && d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", te), document.removeEventListener("visibilitychange", ne);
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
	let te = (0, w.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), ne = (0, w.useCallback)((e) => {
		ee.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			ee.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, T.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, T.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				g(), h.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Memes off" : "Memes on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, T.jsx)(x, {
			readOnly: !0,
			initialClip: t.music,
			onReady: te,
			onPlaying: ne
		}) : /* @__PURE__ */ (0, T.jsx)("button", {
			type: "button",
			onClick: () => {
				g(), p.current?.restart(), h.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
//#endregion
//#region web/mapper/public-route-style.ts
function Me(e) {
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
//#endregion
//#region web/mapper/variant-tabs.ts
function Ne(e) {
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
//#endregion
//#region web/mapper/preview.ts
var E = y(document), D = document.getElementById("public-route-map"), O = document.getElementById("public-route");
if (D && O) {
	let n = JSON.parse(O.textContent), r = c(n);
	{
		let i = new Te(r), c = n.Variants?.variants || [{
			id: "primary",
			name: n.Name || "Route",
			distanceMeters: n.DistanceM || 0,
			elevationGainMeters: n.ElevationGainM || 0
		}], v = n.VariantID || r.variants?.[0]?.id;
		v && r.variants?.some((e) => e.id === v) && i.execute({
			type: "variant.select",
			variantId: v
		}, { history: "ignore" });
		let y = Me(i.document), fe = new s(), x = null, C = null, T = null, O = !0, k = !1, A = !1, j = null, Pe = null, Fe = null, M = () => {
			Pe?.pause(), Fe?.pause();
		}, N = document.createElement("div");
		N.className = "public-route-presentation", D.parentElement.append(N);
		let Ie = (0, Ae.createRoot)(N), Le = document.getElementById("public-route-pace-comparison"), Re = Le ? (0, Ae.createRoot)(Le) : null, ze = document.createElement("div");
		D.parentElement.append(ze);
		let P = S(y), Be = E.memeMode ? ue(y) : ce, Ve = () => x, He = (e) => C?.show(O ? e : null), Ue = (e) => {
			O = e, M(), C?.show(null), C?.refresh(), We();
		}, We = () => {
			if (!E.memeMode) {
				Re?.render(null);
				return;
			}
			let e = S(y);
			(e.length !== P.length || e.some((e, t) => e.lng !== P[t].lng || e.lat !== P[t].lat)) && (P = e), Re?.render((0, w.createElement)(be, {
				controlsHost: ze,
				enabled: O,
				points: P,
				splits: E.sections ? t(y) : void 0,
				getMap: Ve,
				onStart: Ye,
				onPlaying: Ke,
				onControls: Je
			}));
		}, Ge = (e) => {
			k = e, j?.setPlaying(k || A);
		}, Ke = (e) => {
			A = e, j?.setPlaying(k || A);
		}, qe = (e) => {
			Pe = e;
		}, Je = (e) => {
			Fe = e;
		}, Ye = () => {
			Pe?.pause(), C?.show(null), I(), T?.remove(), D.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, F = [], I = () => {};
		function Xe(e) {
			if (!x) return;
			M(), I(), T?.remove(), Y = null, ot(), $();
			let t = D.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && D.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), x.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(x.getZoom(), 15)
			});
			let n = ke(e);
			T = new Ee({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(x), I = ve(x, T, n), T.on("close", I);
		}
		function Ze() {
			F.forEach((e) => e.remove()), F = [];
			let e = de(y), t = document.getElementById("public-route-stops");
			if (t && Oe(t, e, Xe), x) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = _e(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Xe(t);
				}), F.push(new De({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(x));
			}
		}
		let L, R = null, z, Qe = document.getElementById("public-route-details"), $e = Qe ? te(Qe, ".public-route-details__header", () => Qe.parentElement.getBoundingClientRect()) : void 0, B, et = () => {}, V = null, H = null, U = !1, W = !1, tt, G, nt = y.segments, rt = () => {
			if (nt === y.segments && G || (G?.abort(), nt = y.segments, !x || we(y))) return;
			let e = y, t = new AbortController();
			G = t, Se(x, e, t.signal).then((n) => {
				n && !t.signal.aborted && y === e && (i.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), y = Me(i.document), nt = y.segments, K.setDocument(y), q());
			}).catch(() => {});
		}, it = () => {
			if (!x) return;
			let e = E.surfaces ? m(y) : void 0, t = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(le(y, o(y, e) || [])), at(), u(e, t, { repeats: _(y) > 1 || b(y).length > 0 }), t && (t.hidden = !e);
		};
		fe.register({
			id: "retki-public",
			mount(t) {
				x = t.map;
				let n = ee(x, () => y);
				j = n, n.setPlaying(k || A), x.setLayoutProperty(l, "icon-allow-overlap", !1), x.setLayoutProperty(l, "icon-ignore-placement", !1), z = p(x, "retki-public-range"), L = p(x, "retki-public-profile-zoom"), R && L.show(R, "#0f766e");
				let r = E.crits ? h(x) : void 0;
				r?.update(y);
				let i = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				V = xe(x, "climbs", i("climbs")), H = xe(x, "descents", i("descents")), D.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					x && (tt = e(x, () => S(y)));
				}), V.update(J, U), H.update(J, W), x.scrollZoom.enable(), it(), rt();
				let a = e(x, (e) => new De({ element: e }), () => he(O ? Be : {
					...Be,
					enabled: !1
				}));
				C = a, O && Be.enabled && a.show(S(y)[0] ?? null), Ze();
				let o = ie(x, () => y, () => B ?? null);
				return {
					setDocument() {
						r?.update(y), it(), rt();
					},
					destroy() {
						n.destroy(), j === n && (j = null), F.forEach((e) => e.remove()), F = [], I(), M(), Re?.unmount(), ze.remove(), Ie.unmount(), N.remove(), et(), $e?.(), B?.destroy(), r?.destroy(), tt?.destroy(), z?.destroy(), L?.destroy(), x = null, V?.destroy(), V = null, H?.destroy(), H = null, G?.abort(), o(), a.destroy(), C === a && (C = null), T?.remove();
					}
				};
			}
		});
		let K = ae({
			sectionsVisible: E.sections,
			accessToken: D.dataset.mapboxToken,
			markerKinds: ye,
			contributions: fe,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(D, y);
		K.setWaypointVisibility?.(!0), K.fitToRoute(), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !x) return;
			let t = e.target.markerId, n = y.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || ye.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? ye.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			T?.remove(), T = new Ee().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(x);
		});
		function at() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = oe(E.sections ? y : {
				...y,
				sections: []
			}), n = E.surfaces ? pe(o(y, m(y)) || []) : [];
			e.hidden = t.length === 0 && n.length === 0;
			let r = document.createElement("ul"), i = document.createElement("li");
			i.className = "public-route-legend__route";
			let a = document.createElement("span");
			a.className = "public-route-legend__line", a.style.background = me(y);
			let s = document.createElement("strong");
			s.textContent = se(y), i.append(a, s), r.append(i);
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
			Ze(), tt?.update(), C?.show(null);
			let e = S(y);
			C?.refresh(), We(), Ie.render(E.memeMode ? (0, w.createElement)(je, {
				onEnabledChange: Ue,
				musicEnabled: E.memeMusic,
				points: P,
				settings: Be,
				getMap: Ve,
				onPoint: He,
				onPlaying: Ge,
				onControls: qe
			}) : null);
			let t = b(y), r = c.find((e) => e.id === y.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? n.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? n.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = we(y) ? f(e) : null, V?.update(J, U), H?.update(J, W);
			let a = document.getElementById("public-route-elevation-profile");
			a && (B = g(a, e, !!we(y), (e) => {
				!k && !A && C?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (R = J && e ? Ce(J, e[0] * J.total, e[1] * J.total) : null, R ? L?.show(R, "#0f766e") : L?.clear(), t && x && J) {
						let e = R ?? Ce(J, 0, J.total);
						ge(x, e, {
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
				laps: _(y),
				circuitRepeats: t.length > 0,
				circuits: E.crits ? ne(y) : [],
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
				...E.sections && y.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: y.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", ot = () => {
			X = "", B?.clearSelection(), z?.clear();
		}, st = (e, t, n) => {
			if (!J || !x || n <= t) return;
			x.stop(), T?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			B?.setSelection(t / J.total, n / J.total);
			let i = Ce(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = d(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, x.getContainer().clientWidth * .48);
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
			Y = e, ot(), T?.remove(), t && x && (x.stop(), K.fitToRoute()), q(), e && d() && window.innerHeight <= 500 && D.getBoundingClientRect().top < 0 && D.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (Y && Z(null), T?.remove());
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
				let r = a(y, e.start), i = a(y, e.end);
				if (r === void 0 || i === void 0) return;
				let o = Math.min(r, i) * J.total, s = Math.max(r, i) * J.total, c = J.range(o, s), l = y.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${Q(o)}–${Q(s)}`,
					detail: [
						l && l !== e.name ? l : "",
						Q(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ot(), x?.stop(), K.fitToRoute(), $()) : st(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Z(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.tabIndex = 0, s.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), $(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), s.append(t, c, o);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(s, u);
		}, ct = [...document.querySelectorAll("[data-public-variant]")];
		et = Ne(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = c.find((t) => t.id === e);
			if (!t || !r.variants?.some((t) => t.id === e)) return !1;
			M(), i.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), y = Me(i.document), T?.remove(), ot(), K.setDocument(y), K.fitToRoute(), q(), at();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${_(y) > 1 ? ` · ${_(y)} laps` : ""}${b(y).length ? ` · ${b(y).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, a = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", re(t.name)], ["[data-public-route-summary]", `${n} · ${a} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = r);
			}
			for (let t of ct) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let o = document.querySelector("[data-public-gpx]");
			if (o) {
				let t = new URL(o.href);
				t.searchParams.set("variant", e), o.href = t.href;
			}
			return !0;
		};
		for (let e of ct) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !r.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || c[0].id;
			e !== y.activeVariantId && lt(e);
		}), q(), at();
	}
}
//#endregion

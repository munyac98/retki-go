import { a as e, b as t, i as n, r, t as i, w as a } from "./client-DWuVMq92.js";
import { A as o, B as s, C as c, F as l, G as u, H as d, J as f, K as p, P as m, St as h, U as g, V as _, W as v, X as y, _ as ee, at as b, b as te, c as ne, ct as x, d as re, dt as ie, f as ae, ft as oe, h as se, i as ce, it as le, l as S, lt as ue, m as de, mt as fe, p as pe, s as me, t as he, tt as ge, u as _e, v as ve, w as C, x as ye, xt as be, y as xe, z as Se } from "./stop-popup-FNqYcUnb.js";
import { c as Ce, t as we } from "./mapper-shared-D9TN81mb.js";
import { a as Te, r as Ee } from "./mapbox-global-C6vdzS76.js";
//#region web/mapper/public-stops.ts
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
//#endregion
//#region web/mapper/PublicPresentation.tsx
var ke = i(), T = r(), E = n();
function Ae({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, T.useState)(!1), [u, d] = (0, T.useState)(!1);
	(0, T.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, T.useRef)(null), p = (0, T.useRef)(null), m = (0, T.useRef)(!1), h = (0, T.useRef)(!1), g = (0, T.useRef)(!1), _ = (0, T.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, T.useEffect)(() => {
		if (!t.enabled || u) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = x(e, (e) => {
			if (r(e), !o || !e || !m.current || !f.current || l) return;
			let i = n();
			!c && i && (c = le(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			m.current = e, i(e), e || (h.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: _ });
		let v = () => {
			s.matches ? _() : !document.hidden && !g.current && !d.finished && d.play();
		}, y = () => {
			document.hidden ? _() : !s.matches && !g.current && !d.finished && d.play();
		};
		return s.addEventListener("change", v), document.addEventListener("visibilitychange", y), d.restart(), !s.matches && !document.hidden && !g.current && !d.finished && d.play(), () => {
			d.destroy(), c?.destroy(), r(null), p.current = null, a(null), s.removeEventListener("change", v), document.removeEventListener("visibilitychange", y);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		_,
		o,
		u
	]);
	let v = (0, T.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), y = (0, T.useCallback)((e) => {
		h.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? p.current?.play() : p.current?.pause();
		} finally {
			h.current = !1;
		}
	}, []);
	return t.enabled ? /* @__PURE__ */ (0, E.jsxs)("div", {
		className: "route-presentation",
		children: [/* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			className: "route-presentation__toggle",
			"aria-pressed": !u,
			onClick: () => {
				_(), g.current = !1, l(!1), d((e) => !e);
			},
			children: u ? "Playback off" : "Playback on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, E.jsx)(b, {
			readOnly: !0,
			initialClip: t.music,
			onReady: v,
			onPlaying: y
		}) : /* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			onClick: () => {
				_(), p.current?.restart(), g.current = !0, l(!0);
			},
			children: "Play with music"
		}))]
	}) : null;
}
//#endregion
//#region web/mapper/public-route-style.ts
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
//#endregion
//#region web/mapper/variant-tabs.ts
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
//#endregion
//#region web/mapper/preview.ts
var D = S(document), O = document.getElementById("public-route-map"), k = document.getElementById("public-route");
if (O && k) {
	let n = JSON.parse(k.textContent), r = c(n);
	{
		let i = new we(r), c = n.Variants?.variants || [{
			id: "primary",
			name: n.Name || "Route",
			distanceMeters: n.DistanceM || 0,
			elevationGainMeters: n.ElevationGainM || 0
		}], b = n.VariantID || r.variants?.[0]?.id;
		b && r.variants?.some((e) => e.id === b) && i.execute({
			type: "variant.select",
			variantId: b
		}, { history: "ignore" });
		let x = je(i.document), le = new Se(), S = null, w = null, E = null, k = !0, A = !1, j = !1, M = null, Ne = null, Pe = null, N = () => {
			Ne?.pause(), Pe?.pause();
		}, P = document.createElement("div");
		P.className = "public-route-presentation", O.parentElement.append(P);
		let Fe = (0, ke.createRoot)(P), Ie = document.getElementById("public-route-pace-comparison"), Le = Ie ? (0, ke.createRoot)(Ie) : null, Re = document.createElement("div");
		O.parentElement.append(Re);
		let F = C(x), I = D.memeMode ? fe(x) : ie, ze = () => S, Be = (e) => w?.show(k ? e : null), Ve = (e) => {
			k = e, N(), w?.show(null), w?.refresh(), He();
		}, He = () => {
			if (!D.memeMode) {
				Le?.render(null);
				return;
			}
			let e = C(x);
			(e.length !== F.length || e.some((e, t) => e.lng !== F[t].lng || e.lat !== F[t].lat)) && (F = e), Le?.render((0, T.createElement)(ue, {
				controlsHost: Re,
				enabled: k,
				points: F,
				splits: D.sections ? t(x) : void 0,
				getMap: ze,
				onStart: qe,
				onPlaying: We,
				onControls: Ke
			}));
		}, Ue = (e) => {
			A = e, M?.setPlaying(A || j);
		}, We = (e) => {
			j = e, M?.setPlaying(A || j);
		}, Ge = (e) => {
			Ne = e;
		}, Ke = (e) => {
			Pe = e;
		}, qe = () => {
			Ne?.pause(), w?.show(null), R(), E?.remove(), O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, L = [], R = () => {};
		function Je(e) {
			if (!S) return;
			N(), R(), E?.remove(), Y = null, ot(), $();
			let t = O.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), S.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(S.getZoom(), 15)
			});
			let n = Oe(e);
			E = new Te({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(S), R = he(S, E, n), E.on("close", R);
		}
		function Ye() {
			L.forEach((e) => e.remove()), L = [];
			let e = ce(x), t = document.getElementById("public-route-stops");
			if (t && De(t, e, Je), S) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = me(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Je(t);
				}), L.push(new Ee({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(S));
			}
		}
		let z, B = null, Xe, Ze = document.getElementById("public-route-details"), Qe = Ze ? g(Ze, ".public-route-details__header", () => Ze.parentElement.getBoundingClientRect()) : void 0, V, $e = () => {}, H = null, U = null, W = !1, G = !1, et, tt, nt = x.segments, rt = () => {
			if (nt === x.segments && tt || (tt?.abort(), nt = x.segments, !S || Ce(x))) return;
			let e = x, t = new AbortController();
			tt = t, ye(S, e, t.signal).then((n) => {
				n && !t.signal.aborted && x === e && (i.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), x = je(i.document), nt = x.segments, K.setDocument(x), q());
			}).catch(() => {});
		}, it = () => {
			if (!S) return;
			let e = D.surfaces ? m(x) : void 0, t = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(se(x, o(x, e) || [])), at(), l(e, t, { repeats: y(x) > 1 || ge(x).length > 0 }), t && (t.hidden = !e);
		};
		le.register({
			id: "retki-public",
			mount(t) {
				S = t.map;
				let n = be(S, () => x);
				M = n, n.setPlaying(A || j), S.setLayoutProperty(h, "icon-allow-overlap", !1), S.setLayoutProperty(h, "icon-ignore-placement", !1), Xe = u(S, "retki-public-range"), z = u(S, "retki-public-profile-zoom"), B && z.show(B, "#0f766e");
				let r = D.crits ? d(S) : void 0;
				r?.update(x);
				let i = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				H = ve(S, "climbs", i("climbs")), U = ve(S, "descents", i("descents")), O.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					S && (et = e(S, () => C(x)));
				}), H.update(J, W), U.update(J, G), S.scrollZoom.enable(), it(), rt();
				let a = e(S, (e) => new Ee({ element: e }), () => oe(k ? I : {
					...I,
					enabled: !1
				}));
				w = a, k && I.enabled && a.show(C(x)[0] ?? null), Ye();
				let o = te(S, () => x, () => V ?? null);
				return {
					setDocument() {
						r?.update(x), it(), rt();
					},
					destroy() {
						n.destroy(), M === n && (M = null), L.forEach((e) => e.remove()), L = [], R(), N(), Le?.unmount(), Re.remove(), Fe.unmount(), P.remove(), $e(), Qe?.(), V?.destroy(), r?.destroy(), et?.destroy(), Xe?.destroy(), z?.destroy(), S = null, H?.destroy(), H = null, U?.destroy(), U = null, tt?.abort(), o(), a.destroy(), w === a && (w = null), E?.remove();
					}
				};
			}
		});
		let K = ne({
			sectionsVisible: D.sections,
			accessToken: O.dataset.mapboxToken,
			markerKinds: _e,
			contributions: le,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(O, x);
		K.setWaypointVisibility?.(!0), K.fitToRoute(), K.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !S) return;
			let t = e.target.markerId, n = x.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || _e.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? _e.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			E?.remove(), E = new Te().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(S);
		});
		function at() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = re(D.sections ? x : {
				...x,
				sections: []
			}), n = D.surfaces ? de(o(x, m(x)) || []) : [];
			e.hidden = t.length === 0 && n.length === 0;
			let r = document.createElement("ul"), i = document.createElement("li");
			i.className = "public-route-legend__route";
			let a = document.createElement("span");
			a.className = "public-route-legend__line", a.style.background = pe(x);
			let s = document.createElement("strong");
			s.textContent = ae(x), i.append(a, s), r.append(i);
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
			Ye(), et?.update(), w?.show(null);
			let e = C(x);
			w?.refresh(), He(), Fe.render(D.memeMode ? (0, T.createElement)(Ae, {
				onEnabledChange: Ve,
				musicEnabled: D.memeMusic,
				points: F,
				settings: I,
				getMap: ze,
				onPoint: Be,
				onPlaying: Ue,
				onControls: Ge
			}) : null);
			let t = ge(x), r = c.find((e) => e.id === x.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? n.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? n.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Ce(x) ? _(e) : null, H?.update(J, W), U?.update(J, G);
			let a = document.getElementById("public-route-elevation-profile");
			a && (V = s(a, e, !!Ce(x), (e) => {
				!A && !j && w?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (B = J && e ? xe(J, e[0] * J.total, e[1] * J.total) : null, B ? z?.show(B, "#0f766e") : z?.clear(), t && S && J) {
						let e = B ?? xe(J, 0, J.total);
						p(S, e, {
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
				laps: y(x),
				circuitRepeats: t.length > 0,
				circuits: D.crits ? f(x) : [],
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
				...D.sections && x.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: x.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", ot = () => {
			X = "", V?.clearSelection(), Xe?.clear();
		}, st = (e, t, n) => {
			if (!J || !S || n <= t) return;
			S.stop(), E?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			V?.setSelection(t / J.total, n / J.total);
			let i = xe(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = v(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, S.getContainer().clientWidth * .48);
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
			Y = e, ot(), E?.remove(), t && S && (S.stop(), K.fitToRoute()), q(), e && v() && window.innerHeight <= 500 && O.getBoundingClientRect().top < 0 && O.scrollIntoView({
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
			} else t.textContent = `Sections (${x.sections.length})`, x.sections.forEach((e, t) => {
				let r = a(x, e.start), i = a(x, e.end);
				if (r === void 0 || i === void 0) return;
				let o = Math.min(r, i) * J.total, s = Math.max(r, i) * J.total, c = J.range(o, s), l = x.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ot(), S?.stop(), K.fitToRoute(), $()) : st(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		$e = Me(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = c.find((t) => t.id === e);
			if (!t || !r.variants?.some((t) => t.id === e)) return !1;
			N(), i.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), x = je(i.document), E?.remove(), ot(), K.setDocument(x), K.fitToRoute(), q(), at();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${y(x) > 1 ? ` · ${y(x)} laps` : ""}${ge(x).length ? ` · ${ge(x).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, a = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", ee(t.name)], ["[data-public-route-summary]", `${n} · ${a} climbing`]]) {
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
			e !== x.activeVariantId && lt(e);
		}), q(), at();
	}
}
//#endregion

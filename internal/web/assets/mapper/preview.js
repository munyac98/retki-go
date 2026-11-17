import { $ as e, A as t, B as n, C as r, F as i, G as a, Gt as o, H as s, J as c, K as l, Kt as u, Lt as d, P as f, St as p, Tt as ee, U as m, V as h, Vt as g, W as te, X as _, Z as ne, _ as re, a as ie, b as ae, bt as oe, c as se, d as ce, f as le, gt as v, h as ue, l as y, lt as b, m as de, mt as fe, ot as pe, p as me, pt as x, q as he, s as ge, t as _e, tt as ve, u as ye, ut as be, v as xe, vt as S, w as C, x as Se, y as Ce, yt as we } from "./stop-popup-O79Gkpyx.js";
import { c as Te, t as Ee } from "./mapper-shared-D9TN81mb.js";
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
var ke = h(), T = v(), E = S();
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
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, l = !1, d = x(e, (e) => {
			if (r(e), !o || !e || !ee.current || !f.current || l) return;
			let i = n();
			!c && i && (c = b(i, () => {
				l = !0;
			})), c?.show(e, f.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (m.current || f.current?.pause(), c?.reset());
		});
		p.current = d, d.setSpeed(t.speed), d.setRepeat(t.repeat), a({ pause: g });
		let te = () => {
			s.matches ? g() : !document.hidden && !h.current && !d.finished && d.play();
		}, _ = () => {
			document.hidden ? g() : !s.matches && !h.current && !d.finished && d.play();
		};
		return s.addEventListener("change", te), document.addEventListener("visibilitychange", _), d.restart(), !s.matches && !document.hidden && !h.current && !d.finished && d.play(), () => {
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
			children: u ? "Memes off" : "Memes on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, E.jsx)(be, {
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
var D = y(document), O = document.getElementById("public-route-map"), k = document.getElementById("public-route");
if (O && k) {
	let h = JSON.parse(k.textContent), v = r(h);
	{
		let r = new Ee(v), y = h.Variants?.variants || [{
			id: "primary",
			name: h.Name || "Route",
			distanceMeters: h.DistanceM || 0,
			elevationGainMeters: h.ElevationGainM || 0
		}], b = h.VariantID || v.variants?.[0]?.id;
		b && v.variants?.some((e) => e.id === b) && r.execute({
			type: "variant.select",
			variantId: b
		}, { history: "ignore" });
		let x = je(r.document), be = new n(), S = null, w = null, E = null, k = !0, A = !1, j = !1, M = null, Ne = null, Pe = null, N = () => {
			Ne?.pause(), Pe?.pause();
		}, P = document.createElement("div");
		P.className = "public-route-presentation", O.parentElement.append(P);
		let Fe = (0, ke.createRoot)(P), Ie = document.getElementById("public-route-pace-comparison"), Le = Ie ? (0, ke.createRoot)(Ie) : null, Re = document.createElement("div");
		O.parentElement.append(Re);
		let F = C(x), I = D.memeMode ? p(x) : we, ze = () => S, Be = (e) => w?.show(k ? e : null), Ve = (e) => {
			k = e, N(), w?.show(null), w?.refresh(), He();
		}, He = () => {
			if (!D.memeMode) {
				Le?.render(null);
				return;
			}
			let e = C(x);
			(e.length !== F.length || e.some((e, t) => e.lng !== F[t].lng || e.lat !== F[t].lat)) && (F = e), Le?.render((0, T.createElement)(fe, {
				controlsHost: Re,
				enabled: k,
				points: F,
				splits: D.sections ? d(x) : void 0,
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
			E = new ne({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(S), R = _e(S, E, n), E.on("close", R);
		}
		function Ye() {
			L.forEach((e) => e.remove()), L = [];
			let e = ge(x), t = document.getElementById("public-route-stops");
			if (t && De(t, e, Je), S) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ie(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Je(t);
				}), L.push(new _({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(S));
			}
		}
		let z, B = null, Xe, Ze = document.getElementById("public-route-details"), Qe = Ze ? a(Ze, ".public-route-details__header", () => Ze.parentElement.getBoundingClientRect()) : void 0, V, $e = () => {}, H = null, U = null, W = !1, G = !1, et, tt, nt = x.segments, rt = () => {
			if (nt === x.segments && tt || (tt?.abort(), nt = x.segments, !S || Te(x))) return;
			let e = x, t = new AbortController();
			tt = t, Se(S, e, t.signal).then((n) => {
				n && !t.signal.aborted && x === e && (r.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), x = je(r.document), nt = x.segments, K.setDocument(x), q());
			}).catch(() => {});
		}, it = () => {
			if (!S) return;
			let e = D.surfaces ? f(x) : void 0, n = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(ue(x, t(x, e) || [])), at(), i(e, n, { repeats: ve(x) > 1 || pe(x).length > 0 }), n && (n.hidden = !e);
		};
		be.register({
			id: "retki-public",
			mount(e) {
				S = e.map;
				let t = o(S, () => x);
				M = t, t.setPlaying(A || j), S.setLayoutProperty(u, "icon-allow-overlap", !1), S.setLayoutProperty(u, "icon-ignore-placement", !1), Xe = he(S, "retki-public-range"), z = he(S, "retki-public-profile-zoom"), B && z.show(B, "#0f766e");
				let n = D.crits ? te(S) : void 0;
				n?.update(x);
				let r = (e) => (t, n) => {
					Z(e), st(`${e}:${n}`, t.startM, t.endM);
				};
				H = xe(S, "climbs", r("climbs")), U = xe(S, "descents", r("descents")), O.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					S && (et = e(S, () => C(x)));
				}), H.update(J, W), U.update(J, G), S.scrollZoom.enable(), it(), rt();
				let i = ee(S, (e) => new _({ element: e }), () => oe(k ? I : {
					...I,
					enabled: !1
				}));
				w = i, k && I.enabled && i.show(C(x)[0] ?? null), Ye();
				let a = ae(S, () => x, () => V ?? null);
				return {
					setDocument() {
						n?.update(x), it(), rt();
					},
					destroy() {
						t.destroy(), M === t && (M = null), L.forEach((e) => e.remove()), L = [], R(), N(), Le?.unmount(), Re.remove(), Fe.unmount(), P.remove(), $e(), Qe?.(), V?.destroy(), n?.destroy(), et?.destroy(), Xe?.destroy(), z?.destroy(), S = null, H?.destroy(), H = null, U?.destroy(), U = null, tt?.abort(), a(), i.destroy(), w === i && (w = null), E?.remove();
					}
				};
			}
		});
		let K = se({
			sectionsVisible: D.sections,
			accessToken: O.dataset.mapboxToken,
			markerKinds: ye,
			contributions: be,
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
			i.textContent = n.label || ye.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? ye.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			E?.remove(), E = new ne().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(S);
		});
		function at() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ce(D.sections ? x : {
				...x,
				sections: []
			}), r = D.surfaces ? de(t(x, f(x)) || []) : [];
			e.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = me(x);
			let s = document.createElement("strong");
			s.textContent = le(x), a.append(o, s), i.append(a);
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
			e.replaceChildren(i);
		}
		let q = () => {
			Ye(), et?.update(), w?.show(null);
			let t = C(x);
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
			let n = pe(x), r = y.find((e) => e.id === x.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			n.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? h.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? h.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Te(x) ? m(t) : null, H?.update(J, W), U?.update(J, G);
			let a = document.getElementById("public-route-elevation-profile");
			a && (V = s(a, t, !!Te(x), (e) => {
				!A && !j && w?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (B = J && e ? Ce(J, e[0] * J.total, e[1] * J.total) : null, B ? z?.show(B, "#0f766e") : z?.clear(), t && S && J) {
						let e = B ?? Ce(J, 0, J.total);
						c(S, e, {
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
				laps: ve(x),
				circuitRepeats: n.length > 0,
				circuits: D.crits ? e(x) : [],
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
			let i = Ce(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = l(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = s && !c ? 40 : Math.min(o + 80, S.getContainer().clientWidth * .48);
			Xe?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), $();
		}, Z = (e) => {
			let t = !!X;
			Y = e, ot(), E?.remove(), t && S && (S.stop(), K.fitToRoute()), q(), e && l() && window.innerHeight <= 500 && O.getBoundingClientRect().top < 0 && O.scrollIntoView({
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
				let r = g(x, e.start), i = g(x, e.end);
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (ot(), S?.stop(), K.fitToRoute(), $()) : st(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		$e = Me(ct[0]?.parentElement ?? null);
		let lt = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !v.variants?.some((t) => t.id === e)) return !1;
			N(), r.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), x = je(r.document), E?.remove(), ot(), K.setDocument(x), K.fitToRoute(), q(), at();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${ve(x) > 1 ? ` · ${ve(x)} laps` : ""}${pe(x).length ? ` · ${pe(x).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", re(t.name)], ["[data-public-route-summary]", `${n} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = r);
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !v.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || y[0].id;
			e !== x.activeVariantId && lt(e);
		}), q(), at();
	}
}
//#endregion

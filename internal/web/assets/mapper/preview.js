import { A as e, B as t, C as n, F as r, G as i, Gt as a, J as o, K as s, Kt as c, Lt as l, P as u, Q as d, St as f, Tt as p, U as m, V as h, Vt as g, W as ee, Y as te, Z as ne, _ as re, a as ie, b as ae, bt as oe, c as se, d as ce, dt as _, et as le, f as ue, gt as v, h as de, ht as fe, l as y, m as pe, mt as b, nt as x, p as me, q as he, s as ge, st as S, t as _e, u as ve, ut as ye, v as be, vt as C, w as xe, x as Se, y as Ce } from "./stop-popup-DJlfJIVw.js";
import { c as we, t as Te } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var w = (e) => `${(e / 1e3).toFixed(1)} km`;
function Ee(e, t, n) {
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
function De(e) {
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
var Oe = h(), T = v(), E = C();
function ke({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1 }) {
	let [s, c] = (0, T.useState)(!1), l = (0, T.useRef)(null), u = (0, T.useRef)(null), d = (0, T.useRef)(!1), f = (0, T.useRef)(!1), p = (0, T.useRef)(!1), m = (0, T.useCallback)(() => {
		l.current?.pause(), u.current?.pause();
	}, []);
	(0, T.useEffect)(() => {
		if (!t.enabled) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, h = !1, g = b(e, (e) => {
			if (r(e), !o || !e || !d.current || !l.current || h) return;
			let i = n();
			!c && i && (c = ye(i, () => {
				h = !0;
			})), c?.show(e, l.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			d.current = e, i(e), e || (f.current || l.current?.pause(), c?.reset());
		});
		u.current = g, g.setSpeed(t.speed), g.setRepeat(t.repeat), a({ pause: m });
		let ee = () => {
			s.matches ? m() : !document.hidden && !p.current && !g.finished && g.play();
		}, te = () => {
			document.hidden ? m() : !s.matches && !p.current && !g.finished && g.play();
		};
		return s.addEventListener("change", ee), document.addEventListener("visibilitychange", te), g.restart(), !s.matches && !document.hidden && !p.current && !g.finished && g.play(), () => {
			g.destroy(), c?.destroy(), u.current = null, a(null), s.removeEventListener("change", ee), document.removeEventListener("visibilitychange", te);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		m,
		o
	]);
	let h = (0, T.useCallback)((e) => {
		l.current = e, e && e.play();
	}, []), g = (0, T.useCallback)((e) => {
		f.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? u.current?.play() : u.current?.pause();
		} finally {
			f.current = !1;
		}
	}, []);
	return !o || !t.enabled || !t.music ? null : /* @__PURE__ */ (0, E.jsx)("div", {
		className: "route-presentation",
		children: s ? /* @__PURE__ */ (0, E.jsx)(_, {
			readOnly: !0,
			initialClip: t.music,
			onReady: h,
			onPlaying: g
		}) : /* @__PURE__ */ (0, E.jsx)("button", {
			type: "button",
			onClick: () => {
				m(), u.current?.restart(), p.current = !0, c(!0);
			},
			children: "Play with music"
		})
	});
}
//#endregion
//#region web/mapper/public-route-style.ts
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
//#endregion
//#region web/mapper/variant-tabs.ts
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
//#endregion
//#region web/mapper/preview.ts
var D = y(document), O = document.getElementById("public-route-map"), k = document.getElementById("public-route");
if (O && k) {
	let h = JSON.parse(k.textContent), _ = n(h);
	{
		let n = new Te(_), v = h.Variants?.variants || [{
			id: "primary",
			name: h.Name || "Route",
			distanceMeters: h.DistanceM || 0,
			elevationGainMeters: h.ElevationGainM || 0
		}], y = h.VariantID || _.variants?.[0]?.id;
		y && _.variants?.some((e) => e.id === y) && n.execute({
			type: "variant.select",
			variantId: y
		}, { history: "ignore" });
		let b = Ae(n.document), ye = new t(), C = null, w = null, E = null, k = !1, A = !1, j = null, Me = null, Ne = null, M = () => {
			Me?.pause(), Ne?.pause();
		}, N = document.createElement("div");
		N.className = "public-route-presentation", O.parentElement.append(N);
		let Pe = (0, Oe.createRoot)(N), Fe = document.getElementById("public-route-pace-comparison"), Ie = Fe ? (0, Oe.createRoot)(Fe) : null, Le = () => C, Re = (e) => w?.show(e), ze = (e) => {
			k = e, j?.setPlaying(k || A);
		}, Be = (e) => {
			A = e, j?.setPlaying(k || A);
		}, Ve = (e) => {
			Me = e;
		}, He = (e) => {
			Ne = e;
		}, Ue = () => {
			Me?.pause(), w?.show(null), F(), E?.remove(), O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, P = [], F = () => {};
		function We(e) {
			if (!C) return;
			M(), F(), E?.remove(), J = null, X(), $();
			let t = O.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), C.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(C.getZoom(), 15)
			});
			let n = De(e);
			E = new d({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(C), F = _e(C, E, n), E.on("close", F);
		}
		function Ge() {
			P.forEach((e) => e.remove()), P = [];
			let e = ge(b), t = document.getElementById("public-route-stops");
			if (t && Ee(t, e, We), C) for (let t of e) {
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
					e.stopPropagation(), We(t);
				}), P.push(new ne({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(C));
			}
		}
		let I, L = null, R, Ke = document.getElementById("public-route-details"), qe = Ke ? s(Ke, ".public-route-details__header", () => Ke.parentElement.getBoundingClientRect()) : void 0, z, Je = () => {}, B = null, V = null, H = !1, U = !1, Ye, W, Xe = b.segments, Ze = () => {
			if (Xe === b.segments && W || (W?.abort(), Xe = b.segments, !C || we(b))) return;
			let e = b, t = new AbortController();
			W = t, Se(C, e, t.signal).then((r) => {
				r && !t.signal.aborted && b === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), b = Ae(n.document), Xe = b.segments, G.setDocument(b), K());
			}).catch(() => {});
		}, Qe = () => {
			if (!C) return;
			let t = D.surfaces ? u(b) : void 0, n = document.getElementById("public-route-surface-summary");
			G.setRouteAlternatives?.(de(b, e(b, t) || [])), $e(), r(t, n, { repeats: x(b) > 1 || S(b).length > 0 }), n && (n.hidden = !t);
		};
		ye.register({
			id: "retki-public",
			mount(e) {
				C = e.map;
				let t = a(C, () => b);
				j = t, t.setPlaying(k || A), C.setLayoutProperty(c, "icon-allow-overlap", !1), C.setLayoutProperty(c, "icon-ignore-placement", !1), R = o(C, "retki-public-range"), I = o(C, "retki-public-profile-zoom"), L && I.show(L, "#0f766e");
				let n = D.crits ? i(C) : void 0;
				n?.update(b);
				let r = (e) => (t, n) => {
					Z(e), et(`${e}:${n}`, t.startM, t.endM);
				};
				B = be(C, "climbs", r("climbs")), V = be(C, "descents", r("descents")), O.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					C && (Ye = e(C, () => xe(b)));
				}), B.update(q, H), V.update(q, U), C.scrollZoom.enable(), Qe(), Ze();
				let s = p(C, (e) => new ne({ element: e }), () => oe(f(b)));
				w = s, f(b).enabled && s.show(xe(b)[0] ?? null), Ge();
				let l = ae(C, () => b, () => z ?? null);
				return {
					setDocument() {
						n?.update(b), Qe(), Ze();
					},
					destroy() {
						t.destroy(), j === t && (j = null), P.forEach((e) => e.remove()), P = [], F(), M(), Ie?.unmount(), Pe.unmount(), N.remove(), Je(), qe?.(), z?.destroy(), n?.destroy(), Ye?.destroy(), R?.destroy(), I?.destroy(), C = null, B?.destroy(), B = null, V?.destroy(), V = null, W?.abort(), l(), s.destroy(), w === s && (w = null), E?.remove();
					}
				};
			}
		});
		let G = se({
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
		G.setWaypointVisibility?.(!0), G.fitToRoute(), G.subscribe((e) => {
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
			E?.remove(), E = new d().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(C);
		});
		function $e() {
			let t = document.getElementById("public-route-legend");
			if (!t) return;
			let n = ce(D.sections ? b : {
				...b,
				sections: []
			}), r = D.surfaces ? pe(e(b, u(b)) || []) : [];
			t.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = me(b);
			let s = document.createElement("strong");
			s.textContent = ue(b), a.append(o, s), i.append(a);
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
		let K = () => {
			Ge(), Ye?.update(), w?.show(null);
			let e = xe(b);
			M(), w?.refresh(), Pe.render((0, T.createElement)(ke, {
				musicEnabled: D.memeMusic,
				points: e,
				settings: f(b),
				getMap: Le,
				onPoint: Re,
				onPlaying: ze,
				onControls: Ve
			})), Ie?.render((0, T.createElement)(fe, {
				points: e,
				splits: D.sections ? l(b) : void 0,
				getMap: Le,
				onStart: Ue,
				onPlaying: Be,
				onControls: He
			}));
			let t = S(b), n = v.find((e) => e.id === b.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? h.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? h.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = we(b) ? ee(e) : null, B?.update(q, H), V?.update(q, U);
			let i = document.getElementById("public-route-elevation-profile");
			i && (z = m(i, e, !!we(b), (e) => {
				!k && !A && w?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (L = q && e ? Ce(q, e[0] * q.total, e[1] * q.total) : null, L ? I?.show(L, "#0f766e") : I?.clear(), t && C && q) {
						let e = L ?? Ce(q, 0, q.total);
						te(C, e, {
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
				circuitRepeats: t.length > 0,
				circuits: D.crits ? le(b) : [],
				onToggleMapClimbs: () => {
					H = !H, K();
				},
				mapClimbsVisible: H,
				onToggleClimbs: () => Z(J === "climbs" ? null : "climbs"),
				climbsOpen: J === "climbs",
				onToggleMapDescents: () => {
					U = !U, K();
				},
				mapDescentsVisible: U,
				onToggleSteepDrops: () => Z(J === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: J === "steepDrops",
				onToggleDescents: () => Z(J === "descents" ? null : "descents"),
				descentsOpen: J === "descents",
				...D.sections && b.sections.length ? {
					onManageSections: () => Z(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: b.sections.length
				} : {}
			})), $();
		}, q = null, J = null, Y = "", X = () => {
			Y = "", z?.clearSelection(), R?.clear();
		}, et = (e, t, n) => {
			if (!q || !C || n <= t) return;
			C.stop(), E?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			z?.setSelection(t / q.total, n / q.total);
			let i = Ce(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = he(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, C.getContainer().clientWidth * .48);
			R?.show(i, r, {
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
			let t = !!Y;
			J = e, X(), E?.remove(), t && C && (C.stop(), G.fitToRoute()), K(), e && he() && window.innerHeight <= 500 && O.getBoundingClientRect().top < 0 && O.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (J && Z(null), E?.remove());
		});
		let Q = (e) => `${Number((e / 1e3).toFixed(1))} km`, $ = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !J || !q, e.hidden || !q) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (J === "climbs" || J === "descents" || J === "steepDrops") {
				let e = J !== "climbs", r = q[J], i = e ? "Descent" : "Climb", a = e ? "Descents" : "Climbs";
				J === "steepDrops" && (i = "Steep drop", a = "Steep drops"), t.textContent = `${a} (${r.length})`, r.slice(0, 20).forEach((t, r) => n.push({
					key: `${J}:${r}`,
					title: `${i} ${r + 1}`,
					meta: `${Q(t.startM)}–${Q(t.endM)}`,
					detail: `${Q(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${b.sections.length})`, b.sections.forEach((e, t) => {
				let r = g(b, e.start), i = g(b, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * q.total, o = Math.max(r, i) * q.total, s = q.range(a, o), c = b.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			r.className = "public-route-details__note", r.textContent = J === "climbs" || J === "descents" || J === "steepDrops" ? n.length ? "" : `No sustained ${J} detected.` : "Sections are marked by the organizer.", J === "steepDrops" && (r.textContent = "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.");
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(Y === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (X(), C?.stop(), G.fitToRoute(), $()) : et(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, tt = [...document.querySelectorAll("[data-public-variant]")];
		Je = je(tt[0]?.parentElement ?? null);
		let nt = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !_.variants?.some((t) => t.id === e)) return !1;
			M(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = Ae(n.document), E?.remove(), X(), G.setDocument(b), G.fitToRoute(), K(), $e();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${x(b) > 1 ? ` · ${x(b)} laps` : ""}${S(b).length ? ` · ${S(b).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", re(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of tt) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of tt) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !_.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (nt(e.dataset.publicVariant)) {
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
			e !== b.activeVariantId && nt(e);
		}), K(), $e();
	}
}
//#endregion

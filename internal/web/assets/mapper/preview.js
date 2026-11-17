import { $ as e, A as t, C as n, Ct as r, Et as i, F as a, G as o, H as s, Ht as c, J as l, K as u, P as d, Q as f, R as p, Rt as m, V as h, W as g, X as ee, Y as _, _ as te, _t as v, a as ne, b as re, c as ie, ct as y, d as ae, dt as b, f as oe, ft as x, gt as se, h as ce, ht as S, l as le, m as ue, p as de, q as fe, rt as C, s as pe, t as me, tt as he, u as ge, v as _e, w as ve, x as ye, xt as be, y as xe, yt as w } from "./stop-popup-BgAlIcQO.js";
import { c as Se, t as Ce } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var T = (e) => `${(e / 1e3).toFixed(1)} km`;
function we(e, t, n) {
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
function Te(e) {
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
//#endregion
//#region web/mapper/PublicPresentation.tsx
var Ee = s(), E = v(), D = w();
function De({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1 }) {
	let [s, c] = (0, E.useState)(!1), l = (0, E.useRef)(null), u = (0, E.useRef)(null), d = (0, E.useRef)(!1), f = (0, E.useRef)(!1), p = (0, E.useRef)(!1), m = (0, E.useCallback)(() => {
		l.current?.pause(), u.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
		if (!t.enabled) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, h = !1, g = S(e, (e) => {
			if (r(e), !o || !e || !d.current || !l.current || h) return;
			let i = n();
			!c && i && (c = b(i, () => {
				h = !0;
			})), c?.show(e, l.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			d.current = e, i(e), e || (f.current || l.current?.pause(), c?.reset());
		});
		u.current = g, g.setSpeed(t.speed), g.setRepeat(t.repeat), a({ pause: m });
		let ee = () => {
			s.matches ? m() : !document.hidden && !p.current && !g.finished && g.play();
		}, _ = () => {
			document.hidden ? m() : !s.matches && !p.current && !g.finished && g.play();
		};
		return s.addEventListener("change", ee), document.addEventListener("visibilitychange", _), g.restart(), !s.matches && !document.hidden && !p.current && !g.finished && g.play(), () => {
			g.destroy(), c?.destroy(), u.current = null, a(null), s.removeEventListener("change", ee), document.removeEventListener("visibilitychange", _);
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
	let h = (0, E.useCallback)((e) => {
		l.current = e, e && e.play();
	}, []), g = (0, E.useCallback)((e) => {
		f.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? u.current?.play() : u.current?.pause();
		} finally {
			f.current = !1;
		}
	}, []);
	return !o || !t.enabled || !t.music ? null : /* @__PURE__ */ (0, D.jsx)("div", {
		className: "route-presentation",
		children: s ? /* @__PURE__ */ (0, D.jsx)(x, {
			readOnly: !0,
			initialClip: t.music,
			onReady: h,
			onPlaying: g
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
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
function Oe(e) {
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
function ke(e) {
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
var O = le(document), k = document.getElementById("public-route-map"), A = document.getElementById("public-route");
if (k && A) {
	let s = JSON.parse(A.textContent), v = n(s);
	{
		let n = new Ce(v), b = s.Variants?.variants || [{
			id: "primary",
			name: s.Name || "Route",
			distanceMeters: s.DistanceM || 0,
			elevationGainMeters: s.ElevationGainM || 0
		}], x = s.VariantID || v.variants?.[0]?.id;
		x && v.variants?.some((e) => e.id === x) && n.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let S = Oe(n.document), le = new h(), w = null, T = null, D = null, A = !1, Ae = null, je = null, j = () => {
			Ae?.pause(), je?.pause();
		}, M = document.createElement("div");
		M.className = "public-route-presentation", k.parentElement.append(M);
		let Me = (0, Ee.createRoot)(M), Ne = document.getElementById("public-route-pace-comparison"), Pe = Ne ? (0, Ee.createRoot)(Ne) : null, Fe = () => w, Ie = (e) => T?.show(e), Le = (e) => {
			A = e;
		}, Re = (e) => {
			Ae = e;
		}, ze = (e) => {
			je = e;
		}, Be = () => {
			Ae?.pause(), T?.show(null), P(), D?.remove(), k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, N = [], P = () => {};
		function Ve(t) {
			if (!w) return;
			j(), P(), D?.remove(), J = null, X(), $();
			let n = k.getBoundingClientRect();
			(n.top < 0 || n.bottom > window.innerHeight) && k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), w.flyTo({
				center: [t.coordinate.longitude, t.coordinate.latitude],
				zoom: Math.max(w.getZoom(), 15)
			});
			let r = Te(t);
			D = new e({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(r).addTo(w), P = me(w, D, r), D.on("close", P);
		}
		function He() {
			N.forEach((e) => e.remove()), N = [];
			let e = pe(S), t = document.getElementById("public-route-stops");
			if (t && we(t, e, Ve), w) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ne(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Ve(t);
				}), N.push(new f({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(w));
			}
		}
		let F, I = null, L, Ue = document.getElementById("public-route-details"), We = Ue ? fe(Ue, ".public-route-details__header", () => Ue.parentElement.getBoundingClientRect()) : void 0, R, Ge = () => {}, z = null, B = null, V = !1, H = !1, Ke, U, qe = S.segments, Je = () => {
			if (qe === S.segments && U || (U?.abort(), qe = S.segments, !w || Se(S))) return;
			let e = S, t = new AbortController();
			U = t, ye(w, e, t.signal).then((r) => {
				r && !t.signal.aborted && S === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), S = Oe(n.document), qe = S.segments, W.setDocument(S), K());
			}).catch(() => {});
		}, Ye = () => {
			if (!w) return;
			let e = O.surfaces ? d(S) : void 0, n = document.getElementById("public-route-surface-summary");
			W.setRouteAlternatives?.(ce(S, t(S, e) || [])), G(), a(e, n, { repeats: C(S) > 1 || y(S).length > 0 }), n && (n.hidden = !e);
		};
		le.register({
			id: "retki-public",
			mount(e) {
				w = e.map, w.setLayoutProperty(p, "icon-allow-overlap", !1), w.setLayoutProperty(p, "icon-ignore-placement", !1), L = _(w, "retki-public-range"), F = _(w, "retki-public-profile-zoom"), I && F.show(I, "#0f766e");
				let t = O.crits ? u(w) : void 0;
				t?.update(S);
				let n = (e) => (t, n) => {
					Z(e), Xe(`${e}:${n}`, t.startM, t.endM);
				};
				z = _e(w, "climbs", n("climbs")), B = _e(w, "descents", n("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					w && (Ke = e(w, () => ve(S)));
				}), z.update(q, V), B.update(q, H), w.scrollZoom.enable(), Ye(), Je();
				let a = i(w, (e) => new f({ element: e }), () => be(r(S)));
				T = a, r(S).enabled && a.show(ve(S)[0] ?? null), He();
				let o = re(w, () => S, () => R ?? null);
				return {
					setDocument() {
						t?.update(S), Ye(), Je();
					},
					destroy() {
						N.forEach((e) => e.remove()), N = [], P(), j(), Pe?.unmount(), Me.unmount(), M.remove(), Ge(), We?.(), R?.destroy(), t?.destroy(), Ke?.destroy(), L?.destroy(), F?.destroy(), w = null, z?.destroy(), z = null, B?.destroy(), B = null, U?.abort(), o(), a.destroy(), T === a && (T = null), D?.remove();
					}
				};
			}
		});
		let W = ie({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: ge,
			contributions: le,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, S);
		W.setWaypointVisibility?.(!0), W.fitToRoute(), W.subscribe((t) => {
			if (t.type !== "target.activate" || t.target.kind !== "marker" || !w) return;
			let n = t.target.markerId, r = S.markers.find((e) => e.id === n);
			if (!r) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = r.label || ge.values().find((e) => e.id === r.kind)?.label || "Route stop", i.append(a);
			let o = r.kind ? ge.get(r.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = r.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let n = document.createElement("p");
				n.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(n);
			}
			D?.remove(), D = new e().setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(i).addTo(w);
		});
		function G() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ae(O.sections ? S : {
				...S,
				sections: []
			}), r = O.surfaces ? ue(t(S, d(S)) || []) : [];
			e.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = de(S);
			let s = document.createElement("strong");
			s.textContent = oe(S), a.append(o, s), i.append(a);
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
		let K = () => {
			He(), Ke?.update(), T?.show(null);
			let e = ve(S);
			j(), T?.refresh(), Me.render((0, E.createElement)(De, {
				musicEnabled: O.memeMusic,
				points: e,
				settings: r(S),
				getMap: Fe,
				onPoint: Ie,
				onPlaying: Le,
				onControls: Re
			})), Pe?.render((0, E.createElement)(se, {
				points: e,
				splits: O.sections ? m(S) : void 0,
				getMap: Fe,
				onStart: Be,
				onControls: ze
			}));
			let t = y(S), n = b.find((e) => e.id === S.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((n?.distanceMeters ?? s.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? s.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = Se(S) ? o(e) : null, z?.update(q, V), B?.update(q, H);
			let a = document.getElementById("public-route-elevation-profile");
			a && (R = g(a, e, !!Se(S), (e) => {
				A || T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (I = q && e ? xe(q, e[0] * q.total, e[1] * q.total) : null, I ? F?.show(I, "#0f766e") : F?.clear(), t && w && q) {
						let e = I ?? xe(q, 0, q.total);
						ee(w, e, {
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
				laps: C(S),
				circuitRepeats: t.length > 0,
				circuits: O.crits ? he(S) : [],
				onToggleMapClimbs: () => {
					V = !V, K();
				},
				mapClimbsVisible: V,
				onToggleClimbs: () => Z(J === "climbs" ? null : "climbs"),
				climbsOpen: J === "climbs",
				onToggleMapDescents: () => {
					H = !H, K();
				},
				mapDescentsVisible: H,
				onToggleSteepDrops: () => Z(J === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: J === "steepDrops",
				onToggleDescents: () => Z(J === "descents" ? null : "descents"),
				descentsOpen: J === "descents",
				...O.sections && S.sections.length ? {
					onManageSections: () => Z(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: S.sections.length
				} : {}
			})), $();
		}, q = null, J = null, Y = "", X = () => {
			Y = "", R?.clearSelection(), L?.clear();
		}, Xe = (e, t, n) => {
			if (!q || !w || n <= t) return;
			w.stop(), D?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			R?.setSelection(t / q.total, n / q.total);
			let i = xe(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = l(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = s && !c ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			L?.show(i, r, {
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
			let t = !!Y;
			J = e, X(), D?.remove(), t && w && (w.stop(), W.fitToRoute()), K(), e && l() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (J && Z(null), D?.remove());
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
			} else t.textContent = `Sections (${S.sections.length})`, S.sections.forEach((e, t) => {
				let r = c(S, e.start), i = c(S, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * q.total, o = Math.max(r, i) * q.total, s = q.range(a, o), l = S.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${Q(a)}–${Q(o)}`,
					detail: [
						l && l !== e.name ? l : "",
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (X(), w?.stop(), W.fitToRoute(), $()) : Xe(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Z(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			s.textContent = l ? "＋" : "−", s.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!l)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!l), $(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, u);
		}, Ze = [...document.querySelectorAll("[data-public-variant]")];
		Ge = ke(Ze[0]?.parentElement ?? null);
		let Qe = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !v.variants?.some((t) => t.id === e)) return !1;
			j(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), S = Oe(n.document), D?.remove(), X(), W.setDocument(S), W.fitToRoute(), K(), G();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${C(S) > 1 ? ` · ${C(S)} laps` : ""}${y(S).length ? ` · ${y(S).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", te(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of Ze) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of Ze) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !v.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (Qe(e.dataset.publicVariant)) {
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
			e !== S.activeVariantId && Qe(e);
		}), K(), G();
	}
}
//#endregion

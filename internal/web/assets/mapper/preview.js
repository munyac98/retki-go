import { $ as e, A as t, C as n, Ct as r, Et as i, F as a, G as o, H as s, J as c, K as l, Ot as u, P as d, Q as f, R as p, V as m, W as h, X as g, Y as _, _ as ee, a as te, b as ne, c as re, ct as v, d as ie, dt as y, f as ae, ft as b, h as oe, ht as x, jt as se, l as ce, m as le, p as ue, q as de, rt as S, s as fe, t as pe, tt as me, u as he, v as ge, w as _e, wt as C, x as ve, y as ye, yt as be } from "./stop-popup-z8Kb2T1t.js";
import { c as xe, t as Se } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var w = (e) => `${(e / 1e3).toFixed(1)} km`;
function Ce(e, t, n) {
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
function we(e) {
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
var Te = s(), T = C(), E = r();
function Ee({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1 }) {
	let [s, c] = (0, T.useState)(!1), l = (0, T.useRef)(null), u = (0, T.useRef)(null), d = (0, T.useRef)(!1), f = (0, T.useRef)(!1), p = (0, T.useRef)(!1), m = (0, T.useCallback)(() => {
		l.current?.pause(), u.current?.pause();
	}, []);
	(0, T.useEffect)(() => {
		if (!t.enabled) return;
		let s = window.matchMedia("(prefers-reduced-motion: reduce)"), c = null, h = !1, g = x(e, (e) => {
			if (r(e), !o || !e || !d.current || !l.current || h) return;
			let i = n();
			!c && i && (c = y(i, () => {
				h = !0;
			})), c?.show(e, l.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			d.current = e, i(e), e || (f.current || l.current?.pause(), c?.reset());
		});
		u.current = g, g.setSpeed(t.speed), a({ pause: m });
		let _ = () => {
			s.matches ? m() : !document.hidden && !p.current && g.play();
		}, ee = () => {
			document.hidden ? m() : !s.matches && !p.current && g.play();
		};
		return s.addEventListener("change", _), document.addEventListener("visibilitychange", ee), g.restart(), !s.matches && !document.hidden && !p.current && g.play(), () => {
			g.destroy(), c?.destroy(), u.current = null, a(null), s.removeEventListener("change", _), document.removeEventListener("visibilitychange", ee);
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
		children: s ? /* @__PURE__ */ (0, E.jsx)(b, {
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
function De(e) {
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
function Oe(e) {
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
var D = ce(document), O = document.getElementById("public-route-map"), k = document.getElementById("public-route");
if (O && k) {
	let r = JSON.parse(k.textContent), s = n(r);
	{
		let n = new Se(s), y = r.Variants?.variants || [{
			id: "primary",
			name: r.Name || "Route",
			distanceMeters: r.DistanceM || 0,
			elevationGainMeters: r.ElevationGainM || 0
		}], b = r.VariantID || s.variants?.[0]?.id;
		b && s.variants?.some((e) => e.id === b) && n.execute({
			type: "variant.select",
			variantId: b
		}, { history: "ignore" });
		let x = De(n.document), ce = new m(), C = null, w = null, E = null, k = !1, A = null, j = document.createElement("div");
		j.className = "public-route-presentation", O.parentElement.append(j);
		let ke = (0, Te.createRoot)(j), Ae = () => C, je = (e) => w?.show(e), Me = (e) => {
			k = e;
		}, Ne = (e) => {
			A = e;
		}, M = [], N = () => {};
		function Pe(t) {
			if (!C) return;
			A?.pause(), N(), E?.remove(), J = null, X(), $();
			let n = O.getBoundingClientRect();
			(n.top < 0 || n.bottom > window.innerHeight) && O.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), C.flyTo({
				center: [t.coordinate.longitude, t.coordinate.latitude],
				zoom: Math.max(C.getZoom(), 15)
			});
			let r = we(t);
			E = new e({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(r).addTo(C), N = pe(C, E, r), E.on("close", N);
		}
		function Fe() {
			M.forEach((e) => e.remove()), M = [];
			let e = fe(x), t = document.getElementById("public-route-stops");
			if (t && Ce(t, e, Pe), C) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = te(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Pe(t);
				}), M.push(new f({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(C));
			}
		}
		let P, F = null, I, Ie = document.getElementById("public-route-details"), Le = Ie ? de(Ie, ".public-route-details__header", () => Ie.parentElement.getBoundingClientRect()) : void 0, L, Re = () => {}, R = null, z = null, B = !1, V = !1, H, U, ze = x.segments, Be = () => {
			if (ze === x.segments && U || (U?.abort(), ze = x.segments, !C || xe(x))) return;
			let e = x, t = new AbortController();
			U = t, ve(C, e, t.signal).then((r) => {
				r && !t.signal.aborted && x === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), x = De(n.document), ze = x.segments, W.setDocument(x), K());
			}).catch(() => {});
		}, Ve = () => {
			if (!C) return;
			let e = D.surfaces ? d(x) : void 0, n = document.getElementById("public-route-surface-summary");
			W.setRouteAlternatives?.(oe(x, t(x, e) || [])), G(), a(e, n, { repeats: S(x) > 1 || v(x).length > 0 }), n && (n.hidden = !e);
		};
		ce.register({
			id: "retki-public",
			mount(e) {
				C = e.map, C.setLayoutProperty(p, "icon-allow-overlap", !1), C.setLayoutProperty(p, "icon-ignore-placement", !1), I = _(C, "retki-public-range"), P = _(C, "retki-public-profile-zoom"), F && P.show(F, "#0f766e");
				let t = D.crits ? l(C) : void 0;
				t?.update(x);
				let n = (e) => (t, n) => {
					Z(e), He(`${e}:${n}`, t.startM, t.endM);
				};
				R = ge(C, "climbs", n("climbs")), z = ge(C, "descents", n("descents")), O.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					C && (H = e(C, () => _e(x)));
				}), R.update(q, B), z.update(q, V), C.scrollZoom.enable(), Ve(), Be();
				let r = se(C, (e) => new f({ element: e }), () => i(u(x)));
				w = r, u(x).enabled && r.show(_e(x)[0] ?? null), Fe();
				let a = ne(C, () => x, () => L ?? null);
				return {
					setDocument() {
						t?.update(x), Ve(), Be();
					},
					destroy() {
						M.forEach((e) => e.remove()), M = [], N(), A?.pause(), ke.unmount(), j.remove(), Re(), Le?.(), L?.destroy(), t?.destroy(), H?.destroy(), I?.destroy(), P?.destroy(), C = null, R?.destroy(), R = null, z?.destroy(), z = null, U?.abort(), a(), r.destroy(), w === r && (w = null), E?.remove();
					}
				};
			}
		});
		let W = re({
			sectionsVisible: D.sections,
			accessToken: O.dataset.mapboxToken,
			markerKinds: he,
			contributions: ce,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(O, x);
		W.setWaypointVisibility?.(!0), W.fitToRoute(), W.subscribe((t) => {
			if (t.type !== "target.activate" || t.target.kind !== "marker" || !C) return;
			let n = t.target.markerId, r = x.markers.find((e) => e.id === n);
			if (!r) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = r.label || he.values().find((e) => e.id === r.kind)?.label || "Route stop", i.append(a);
			let o = r.kind ? he.get(r.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = r.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let n = document.createElement("p");
				n.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(n);
			}
			E?.remove(), E = new e().setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(i).addTo(C);
		});
		function G() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ie(D.sections ? x : {
				...x,
				sections: []
			}), r = D.surfaces ? le(t(x, d(x)) || []) : [];
			e.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = ue(x);
			let s = document.createElement("strong");
			s.textContent = ae(x), a.append(o, s), i.append(a);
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
			Fe(), H?.update(), w?.show(null);
			let e = _e(x);
			A?.pause(), w?.refresh(), ke.render((0, T.createElement)(Ee, {
				musicEnabled: D.memeMusic,
				points: e,
				settings: u(x),
				getMap: Ae,
				onPoint: je,
				onPlaying: Me,
				onControls: Ne
			}));
			let t = v(x), n = y.find((e) => e.id === x.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((n?.distanceMeters ?? r.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? r.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = xe(x) ? o(e) : null, R?.update(q, B), z?.update(q, V);
			let a = document.getElementById("public-route-elevation-profile");
			a && (L = h(a, e, !!xe(x), (e) => {
				k || w?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (F = q && e ? ye(q, e[0] * q.total, e[1] * q.total) : null, F ? P?.show(F, "#0f766e") : P?.clear(), t && C && q) {
						let e = F ?? ye(q, 0, q.total);
						g(C, e, {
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
				laps: S(x),
				circuitRepeats: t.length > 0,
				circuits: D.crits ? me(x) : [],
				onToggleMapClimbs: () => {
					B = !B, K();
				},
				mapClimbsVisible: B,
				onToggleClimbs: () => Z(J === "climbs" ? null : "climbs"),
				climbsOpen: J === "climbs",
				onToggleMapDescents: () => {
					V = !V, K();
				},
				mapDescentsVisible: V,
				onToggleSteepDrops: () => Z(J === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: J === "steepDrops",
				onToggleDescents: () => Z(J === "descents" ? null : "descents"),
				descentsOpen: J === "descents",
				...D.sections && x.sections.length ? {
					onManageSections: () => Z(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: x.sections.length
				} : {}
			})), $();
		}, q = null, J = null, Y = "", X = () => {
			Y = "", L?.clearSelection(), I?.clear();
		}, He = (e, t, n) => {
			if (!q || !C || n <= t) return;
			C.stop(), E?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			L?.setSelection(t / q.total, n / q.total);
			let i = ye(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = c(), l = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = s && !l ? 40 : Math.min(o + 80, C.getContainer().clientWidth * .48);
			I?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !l && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), $();
		}, Z = (e) => {
			let t = !!Y;
			J = e, X(), E?.remove(), t && C && (C.stop(), W.fitToRoute()), K(), e && c() && window.innerHeight <= 500 && O.getBoundingClientRect().top < 0 && O.scrollIntoView({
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
			} else t.textContent = `Sections (${x.sections.length})`, x.sections.forEach((e, t) => {
				let r = be(x, e.start), i = be(x, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * q.total, o = Math.max(r, i) * q.total, s = q.range(a, o), c = x.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (X(), C?.stop(), W.fitToRoute(), $()) : He(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, Ue = [...document.querySelectorAll("[data-public-variant]")];
		Re = Oe(Ue[0]?.parentElement ?? null);
		let We = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !s.variants?.some((t) => t.id === e)) return !1;
			A?.pause(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), x = De(n.document), E?.remove(), X(), W.setDocument(x), W.fitToRoute(), K(), G();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${S(x) > 1 ? ` · ${S(x)} laps` : ""}${v(x).length ? ` · ${v(x).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", ee(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of Ue) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of Ue) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !s.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (We(e.dataset.publicVariant)) {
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
			e !== x.activeVariantId && We(e);
		}), K(), G();
	}
}
//#endregion

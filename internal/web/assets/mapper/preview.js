import { $ as e, A as t, C as n, Ct as r, Et as i, F as a, G as o, H as s, J as c, K as l, Ot as u, P as d, Q as f, R as p, V as m, W as h, X as ee, Y as g, _ as te, a as ne, b as re, c as ie, ct as _, d as ae, dt as v, f as oe, ft as y, h as se, ht as b, jt as ce, l as x, m as le, p as ue, q as de, rt as S, s as fe, t as pe, tt as me, u as C, v as he, w as ge, wt as w, x as _e, y as T, yt as ve } from "./stop-popup-CIKPGiO4.js";
import { c as ye, t as be } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var E = (e) => `${(e / 1e3).toFixed(1)} km`;
function xe(e, t, n) {
	if (e.replaceChildren(), e.hidden = t.length === 0, !t.length) return;
	let r = document.createElement("h2");
	r.textContent = "Stops along the route";
	let i = document.createElement("span");
	i.textContent = String(t.length), r.append(i);
	let a = document.createElement("ol");
	for (let e of t) {
		let t = document.createElement("li"), r = document.createElement("button");
		r.type = "button", r.setAttribute("aria-label", `Show ${e.name} at ${E(e.distanceM)} on the map`);
		let i = document.createElement("span");
		i.className = "public-route-stop__distance", i.textContent = E(e.distanceM);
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
function Se(e) {
	let t = document.createElement("div");
	t.className = "retki-stop-popup";
	let n = document.createElement("span");
	n.className = "retki-stop-popup__category", n.textContent = e.kindLabel;
	let r = document.createElement("h3");
	r.className = "retki-stop-popup__title", r.textContent = e.name;
	let i = document.createElement("p");
	if (i.className = "retki-stop-popup__distance", i.textContent = `${E(e.distanceM)} along route`, t.append(n, r, i), e.address) {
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
var Ce = s(), D = w(), O = r();
function we({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a }) {
	let [o, s] = (0, D.useState)(!1), c = (0, D.useRef)(null), l = (0, D.useRef)(null), u = (0, D.useRef)(!1), d = (0, D.useRef)(!1), f = (0, D.useRef)(!1), p = (0, D.useCallback)(() => {
		c.current?.pause(), l.current?.pause();
	}, []);
	(0, D.useEffect)(() => {
		if (!t.enabled) return;
		let o = window.matchMedia("(prefers-reduced-motion: reduce)"), s = null, m = !1, h = b(e, (e) => {
			if (r(e), !e || !u.current || !c.current || m) return;
			let i = n();
			!s && i && (s = v(i, () => {
				m = !0;
			})), s?.show(e, c.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			u.current = e, i(e), e || (d.current || c.current?.pause(), s?.reset());
		});
		l.current = h, h.setSpeed(t.speed), a({ pause: p });
		let ee = () => {
			o.matches ? p() : !document.hidden && !f.current && h.play();
		}, g = () => {
			document.hidden ? p() : !o.matches && !f.current && h.play();
		};
		return o.addEventListener("change", ee), document.addEventListener("visibilitychange", g), h.restart(), !o.matches && !document.hidden && !f.current && h.play(), () => {
			h.destroy(), s?.destroy(), l.current = null, a(null), o.removeEventListener("change", ee), document.removeEventListener("visibilitychange", g);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		p
	]);
	let m = (0, D.useCallback)((e) => {
		c.current = e, e && e.play();
	}, []), h = (0, D.useCallback)((e) => {
		d.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? l.current?.play() : l.current?.pause();
		} finally {
			d.current = !1;
		}
	}, []);
	return !t.enabled || !t.music ? null : /* @__PURE__ */ (0, O.jsx)("div", {
		className: "route-presentation",
		children: o ? /* @__PURE__ */ (0, O.jsx)(y, {
			readOnly: !0,
			initialClip: t.music,
			onReady: m,
			onPlaying: h
		}) : /* @__PURE__ */ (0, O.jsx)("button", {
			type: "button",
			onClick: () => {
				p(), l.current?.restart(), f.current = !0, s(!0);
			},
			children: "Play with music"
		})
	});
}
//#endregion
//#region web/mapper/public-route-style.ts
function Te(e) {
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
function Ee(e) {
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
var k = x(document), A = document.getElementById("public-route-map"), j = document.getElementById("public-route");
if (A && j) {
	let r = JSON.parse(j.textContent), s = n(r);
	{
		let n = new be(s), v = r.Variants?.variants || [{
			id: "primary",
			name: r.Name || "Route",
			distanceMeters: r.DistanceM || 0,
			elevationGainMeters: r.ElevationGainM || 0
		}], y = r.VariantID || s.variants?.[0]?.id;
		y && s.variants?.some((e) => e.id === y) && n.execute({
			type: "variant.select",
			variantId: y
		}, { history: "ignore" });
		let b = Te(n.document), x = new m(), w = null, E = null, O = null, j = !1, M = null, N = document.createElement("div");
		N.className = "public-route-presentation", A.parentElement.append(N);
		let De = (0, Ce.createRoot)(N), Oe = () => w, ke = (e) => E?.show(e), Ae = (e) => {
			j = e;
		}, je = (e) => {
			M = e;
		}, P = [], F = () => {};
		function Me(t) {
			if (!w) return;
			M?.pause(), F(), O?.remove(), J = null, X(), $();
			let n = A.getBoundingClientRect();
			(n.top < 0 || n.bottom > window.innerHeight) && A.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), w.flyTo({
				center: [t.coordinate.longitude, t.coordinate.latitude],
				zoom: Math.max(w.getZoom(), 15)
			});
			let r = Se(t);
			O = new e({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(r).addTo(w), F = pe(w, O, r), O.on("close", F);
		}
		function Ne() {
			P.forEach((e) => e.remove()), P = [];
			let e = fe(b), t = document.getElementById("public-route-stops");
			if (t && xe(t, e, Me), w) for (let t of e) {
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
					e.stopPropagation(), Me(t);
				}), P.push(new f({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(w));
			}
		}
		let I, L = null, R, Pe = document.getElementById("public-route-details"), Fe = Pe ? de(Pe, ".public-route-details__header", () => Pe.parentElement.getBoundingClientRect()) : void 0, z, Ie = () => {}, B = null, V = null, H = !1, U = !1, Le, W, Re = b.segments, ze = () => {
			if (Re === b.segments && W || (W?.abort(), Re = b.segments, !w || ye(b))) return;
			let e = b, t = new AbortController();
			W = t, _e(w, e, t.signal).then((r) => {
				r && !t.signal.aborted && b === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), b = Te(n.document), Re = b.segments, G.setDocument(b), K());
			}).catch(() => {});
		}, Be = () => {
			if (!w) return;
			let e = k.surfaces ? d(b) : void 0, n = document.getElementById("public-route-surface-summary");
			G.setRouteAlternatives?.(se(b, t(b, e) || [])), Ve(), a(e, n, { repeats: S(b) > 1 || _(b).length > 0 }), n && (n.hidden = !e);
		};
		x.register({
			id: "retki-public",
			mount(e) {
				w = e.map, w.setLayoutProperty(p, "icon-allow-overlap", !1), w.setLayoutProperty(p, "icon-ignore-placement", !1), R = g(w, "retki-public-range"), I = g(w, "retki-public-profile-zoom"), L && I.show(L, "#0f766e");
				let t = k.crits ? l(w) : void 0;
				t?.update(b);
				let n = (e) => (t, n) => {
					Z(e), He(`${e}:${n}`, t.startM, t.endM);
				};
				B = he(w, "climbs", n("climbs")), V = he(w, "descents", n("descents")), A.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					w && (Le = e(w, () => ge(b)));
				}), B.update(q, H), V.update(q, U), w.scrollZoom.enable(), Be(), ze();
				let r = ce(w, (e) => new f({ element: e }), () => i(u(b)));
				E = r, u(b).enabled && r.show(ge(b)[0] ?? null), Ne();
				let a = re(w, () => b, () => z ?? null);
				return {
					setDocument() {
						t?.update(b), Be(), ze();
					},
					destroy() {
						P.forEach((e) => e.remove()), P = [], F(), M?.pause(), De.unmount(), N.remove(), Ie(), Fe?.(), z?.destroy(), t?.destroy(), Le?.destroy(), R?.destroy(), I?.destroy(), w = null, B?.destroy(), B = null, V?.destroy(), V = null, W?.abort(), a(), r.destroy(), E === r && (E = null), O?.remove();
					}
				};
			}
		});
		let G = ie({
			sectionsVisible: k.sections,
			accessToken: A.dataset.mapboxToken,
			markerKinds: C,
			contributions: x,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(A, b);
		G.setWaypointVisibility?.(!0), G.fitToRoute(), G.subscribe((t) => {
			if (t.type !== "target.activate" || t.target.kind !== "marker" || !w) return;
			let n = t.target.markerId, r = b.markers.find((e) => e.id === n);
			if (!r) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = r.label || C.values().find((e) => e.id === r.kind)?.label || "Route stop", i.append(a);
			let o = r.kind ? C.get(r.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = r.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let n = document.createElement("p");
				n.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(n);
			}
			O?.remove(), O = new e().setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(i).addTo(w);
		});
		function Ve() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ae(k.sections ? b : {
				...b,
				sections: []
			}), r = k.surfaces ? le(t(b, d(b)) || []) : [];
			e.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = ue(b);
			let s = document.createElement("strong");
			s.textContent = oe(b), a.append(o, s), i.append(a);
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
			Ne(), Le?.update(), E?.show(null);
			let e = ge(b);
			M?.pause(), E?.refresh(), De.render((0, D.createElement)(we, {
				points: e,
				settings: u(b),
				getMap: Oe,
				onPoint: ke,
				onPlaying: Ae,
				onControls: je
			}));
			let t = _(b), n = v.find((e) => e.id === b.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((n?.distanceMeters ?? r.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? r.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = ye(b) ? o(e) : null, B?.update(q, H), V?.update(q, U);
			let a = document.getElementById("public-route-elevation-profile");
			a && (z = h(a, e, !!ye(b), (e) => {
				j || E?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (L = q && e ? T(q, e[0] * q.total, e[1] * q.total) : null, L ? I?.show(L, "#0f766e") : I?.clear(), t && w && q) {
						let e = L ?? T(q, 0, q.total);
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
				laps: S(b),
				circuitRepeats: t.length > 0,
				circuits: k.crits ? me(b) : [],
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
				...k.sections && b.sections.length ? {
					onManageSections: () => Z(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: b.sections.length
				} : {}
			})), $();
		}, q = null, J = null, Y = "", X = () => {
			Y = "", z?.clearSelection(), R?.clear();
		}, He = (e, t, n) => {
			if (!q || !w || n <= t) return;
			w.stop(), O?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			z?.setSelection(t / q.total, n / q.total);
			let i = T(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = c(), l = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = s && !l ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			R?.show(i, r, {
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
			J = e, X(), O?.remove(), t && w && (w.stop(), G.fitToRoute()), K(), e && c() && window.innerHeight <= 500 && A.getBoundingClientRect().top < 0 && A.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (J && Z(null), O?.remove());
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
				let r = ve(b, e.start), i = ve(b, e.end);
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (X(), w?.stop(), G.fitToRoute(), $()) : He(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		Ie = Ee(Ue[0]?.parentElement ?? null);
		let We = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !s.variants?.some((t) => t.id === e)) return !1;
			M?.pause(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = Te(n.document), O?.remove(), X(), G.setDocument(b), G.fitToRoute(), K(), Ve();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${S(b) > 1 ? ` · ${S(b)} laps` : ""}${_(b).length ? ` · ${_(b).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", te(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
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
			let e = new URL(location.href).searchParams.get("variant") || v[0].id;
			e !== b.activeVariantId && We(e);
		}), K(), Ve();
	}
}
//#endregion

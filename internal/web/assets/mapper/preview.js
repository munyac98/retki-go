import { $ as e, A as t, At as n, C as r, Ct as i, Dt as a, F as o, G as s, H as c, J as l, K as u, P as d, Q as f, R as p, St as m, Tt as h, V as ee, W as te, X as ne, Y as re, _ as ie, a as ae, b as oe, c as se, ct as g, d as ce, dt as _, f as le, ft as v, h as ue, l as y, m as de, mt as b, p as fe, q as pe, rt as x, s as me, t as he, tt as ge, u as S, v as _e, vt as ve, w as C, x as ye, y as w } from "./stop-popup-BmL2BZYH.js";
import { c as be, t as xe } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var T = (e) => `${(e / 1e3).toFixed(1)} km`;
function Se(e, t, n) {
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
function Ce(e) {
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
var we = c(), E = i(), D = m();
function Te({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a }) {
	let [o, s] = (0, E.useState)(!1), c = (0, E.useRef)(null), l = (0, E.useRef)(null), u = (0, E.useRef)(!1), d = (0, E.useRef)(!1), f = (0, E.useRef)(!1), p = (0, E.useCallback)(() => {
		c.current?.pause(), l.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
		if (!t.enabled) return;
		let o = window.matchMedia("(prefers-reduced-motion: reduce)"), s = null, m = !1, h = b(e, (e) => {
			if (r(e), !e || !u.current || !c.current || m) return;
			let i = n();
			!s && i && (s = _(i, () => {
				m = !0;
			})), s?.show(e, c.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			u.current = e, i(e), e || (d.current || c.current?.pause(), s?.reset());
		});
		l.current = h, h.setSpeed(t.speed), a({ pause: p });
		let ee = () => {
			o.matches ? p() : !document.hidden && !f.current && h.play();
		}, te = () => {
			document.hidden ? p() : !o.matches && !f.current && h.play();
		};
		return o.addEventListener("change", ee), document.addEventListener("visibilitychange", te), h.restart(), !o.matches && !document.hidden && !f.current && h.play(), () => {
			h.destroy(), s?.destroy(), l.current = null, a(null), o.removeEventListener("change", ee), document.removeEventListener("visibilitychange", te);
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
	let m = (0, E.useCallback)((e) => {
		c.current = e, e && e.play();
	}, []), h = (0, E.useCallback)((e) => {
		d.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? l.current?.play() : l.current?.pause();
		} finally {
			d.current = !1;
		}
	}, []);
	return !t.enabled || !t.music ? null : /* @__PURE__ */ (0, D.jsx)("div", {
		className: "route-presentation",
		children: o ? /* @__PURE__ */ (0, D.jsx)(v, {
			readOnly: !0,
			initialClip: t.music,
			onReady: m,
			onPlaying: h
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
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
function Ee(e) {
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
function De(e) {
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
var O = y(document), k = document.getElementById("public-route-map"), A = document.getElementById("public-route");
if (k && A) {
	let i = JSON.parse(A.textContent), c = r(i);
	{
		let r = new xe(c), m = i.Variants?.variants || [{
			id: "primary",
			name: i.Name || "Route",
			distanceMeters: i.DistanceM || 0,
			elevationGainMeters: i.ElevationGainM || 0
		}], _ = i.VariantID || c.variants?.[0]?.id;
		_ && c.variants?.some((e) => e.id === _) && r.execute({
			type: "variant.select",
			variantId: _
		}, { history: "ignore" });
		let v = Ee(r.document), y = new ee(), b = null, T = null, D = null, A = !1, j = null, M = document.createElement("div");
		M.className = "public-route-presentation", k.parentElement.append(M);
		let Oe = (0, we.createRoot)(M), ke = () => b, Ae = (e) => T?.show(e), je = (e) => {
			A = e;
		}, Me = (e) => {
			j = e;
		}, N = [], P = () => {};
		function Ne(t) {
			if (!b) return;
			j?.pause(), P(), D?.remove(), J = null, X(), $();
			let n = k.getBoundingClientRect();
			(n.top < 0 || n.bottom > window.innerHeight) && k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), b.flyTo({
				center: [t.coordinate.longitude, t.coordinate.latitude],
				zoom: Math.max(b.getZoom(), 15)
			});
			let r = Ce(t);
			D = new e({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(r).addTo(b), P = he(b, D, r), D.on("close", P);
		}
		function Pe() {
			N.forEach((e) => e.remove()), N = [];
			let e = me(v), t = document.getElementById("public-route-stops");
			if (t && Se(t, e, Ne), b) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = ae(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Ne(t);
				}), N.push(new f({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(b));
			}
		}
		let F, I = null, L, R = document.getElementById("public-route-details"), Fe = R ? pe(R, ".public-route-details__header", () => R.parentElement.getBoundingClientRect()) : void 0, z, Ie = () => {}, B = null, V = null, H = !1, U = !1, Le, W, Re = v.segments, ze = () => {
			if (Re === v.segments && W || (W?.abort(), Re = v.segments, !b || be(v))) return;
			let e = v, t = new AbortController();
			W = t, ye(b, e, t.signal).then((n) => {
				n && !t.signal.aborted && v === e && (r.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), v = Ee(r.document), Re = v.segments, G.setDocument(v), K());
			}).catch(() => {});
		}, Be = () => {
			if (!b) return;
			let e = O.surfaces ? d(v) : void 0, n = document.getElementById("public-route-surface-summary");
			G.setRouteAlternatives?.(ue(v, t(v, e) || [])), Ve(), o(e, n, { repeats: x(v) > 1 || g(v).length > 0 }), n && (n.hidden = !e);
		};
		y.register({
			id: "retki-public",
			mount(e) {
				b = e.map, b.setLayoutProperty(p, "icon-allow-overlap", !1), b.setLayoutProperty(p, "icon-ignore-placement", !1), L = re(b, "retki-public-range"), F = re(b, "retki-public-profile-zoom"), I && F.show(I, "#0f766e");
				let t = O.crits ? u(b) : void 0;
				t?.update(v);
				let r = (e) => (t, n) => {
					Z(e), He(`${e}:${n}`, t.startM, t.endM);
				};
				B = _e(b, "climbs", r("climbs")), V = _e(b, "descents", r("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					b && (Le = e(b, () => C(v)));
				}), B.update(q, H), V.update(q, U), b.scrollZoom.enable(), Be(), ze();
				let i = n(b, (e) => new f({ element: e }), () => h(a(v)));
				T = i, a(v).enabled && i.show(C(v)[0] ?? null), Pe();
				let o = oe(b, () => v, () => z ?? null);
				return {
					setDocument() {
						t?.update(v), Be(), ze();
					},
					destroy() {
						N.forEach((e) => e.remove()), N = [], P(), j?.pause(), Oe.unmount(), M.remove(), Ie(), Fe?.(), z?.destroy(), t?.destroy(), Le?.destroy(), L?.destroy(), F?.destroy(), b = null, B?.destroy(), B = null, V?.destroy(), V = null, W?.abort(), o(), i.destroy(), T === i && (T = null), D?.remove();
					}
				};
			}
		});
		let G = se({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: S,
			contributions: y,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, v);
		G.setWaypointVisibility?.(!0), G.fitToRoute(), G.subscribe((t) => {
			if (t.type !== "target.activate" || t.target.kind !== "marker" || !b) return;
			let n = t.target.markerId, r = v.markers.find((e) => e.id === n);
			if (!r) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = r.label || S.values().find((e) => e.id === r.kind)?.label || "Route stop", i.append(a);
			let o = r.kind ? S.get(r.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = r.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let n = document.createElement("p");
				n.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(n);
			}
			D?.remove(), D = new e().setLngLat([t.coordinate.longitude, t.coordinate.latitude]).setDOMContent(i).addTo(b);
		});
		function Ve() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ce(O.sections ? v : {
				...v,
				sections: []
			}), r = O.surfaces ? de(t(v, d(v)) || []) : [];
			e.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = fe(v);
			let s = document.createElement("strong");
			s.textContent = le(v), a.append(o, s), i.append(a);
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
			Pe(), Le?.update(), T?.show(null);
			let e = C(v);
			j?.pause(), T?.refresh(), Oe.render((0, E.createElement)(Te, {
				points: e,
				settings: a(v),
				getMap: ke,
				onPoint: Ae,
				onPlaying: je,
				onControls: Me
			}));
			let t = g(v), n = m.find((e) => e.id === v.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? i.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? i.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = be(v) ? s(e) : null, B?.update(q, H), V?.update(q, U);
			let o = document.getElementById("public-route-elevation-profile");
			o && (z = te(o, e, !!be(v), (e) => {
				A || T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (I = q && e ? w(q, e[0] * q.total, e[1] * q.total) : null, I ? F?.show(I, "#0f766e") : F?.clear(), t && b && q) {
						let e = I ?? w(q, 0, q.total);
						ne(b, e, {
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
				laps: x(v),
				circuitRepeats: t.length > 0,
				circuits: O.crits ? ge(v) : [],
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
				...O.sections && v.sections.length ? {
					onManageSections: () => Z(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: v.sections.length
				} : {}
			})), $();
		}, q = null, J = null, Y = "", X = () => {
			Y = "", z?.clearSelection(), L?.clear();
		}, He = (e, t, n) => {
			if (!q || !b || n <= t) return;
			b.stop(), D?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			z?.setSelection(t / q.total, n / q.total);
			let i = w(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = l(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = s && !c ? 40 : Math.min(o + 80, b.getContainer().clientWidth * .48);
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
			J = e, X(), D?.remove(), t && b && (b.stop(), G.fitToRoute()), K(), e && l() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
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
			} else t.textContent = `Sections (${v.sections.length})`, v.sections.forEach((e, t) => {
				let r = ve(v, e.start), i = ve(v, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * q.total, o = Math.max(r, i) * q.total, s = q.range(a, o), c = v.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (X(), b?.stop(), G.fitToRoute(), $()) : He(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		Ie = De(Ue[0]?.parentElement ?? null);
		let We = (e) => {
			let t = m.find((t) => t.id === e);
			if (!t || !c.variants?.some((t) => t.id === e)) return !1;
			j?.pause(), r.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), v = Ee(r.document), D?.remove(), X(), G.setDocument(v), G.fitToRoute(), K(), Ve();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${x(v) > 1 ? ` · ${x(v)} laps` : ""}${g(v).length ? ` · ${g(v).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", ie(t.name)], ["[data-public-route-summary]", `${n} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = r);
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !c.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || m[0].id;
			e !== v.activeVariantId && We(e);
		}), K(), Ve();
	}
}
//#endregion

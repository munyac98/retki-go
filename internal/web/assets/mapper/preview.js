import { A as e, B as t, C as n, F as r, G as i, Gt as a, J as o, K as s, Kt as c, Lt as l, P as u, Q as d, St as f, Tt as p, U as ee, V as m, Vt as h, W as g, Y as te, Z as _, _ as ne, a as re, b as ie, bt as ae, c as oe, d as se, dt as v, et as ce, f as le, gt as y, h as ue, ht as de, l as fe, m as pe, mt as b, nt as x, p as me, q as he, s as ge, st as S, t as _e, u as ve, ut as ye, v as be, vt as C, w, x as xe, y as Se } from "./stop-popup-CvKqpeMT.js";
import { c as Ce, t as we } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/public-stops.ts
var T = (e) => `${(e / 1e3).toFixed(1)} km`;
function Te(e, t, n) {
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
function Ee(e) {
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
var De = m(), E = y(), D = C();
function Oe({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a, musicEnabled: o = !1, onEnabledChange: s }) {
	let [c, l] = (0, E.useState)(!1), [u, d] = (0, E.useState)(!1);
	(0, E.useEffect)(() => {
		s?.(!u);
	}, [u, s]);
	let f = (0, E.useRef)(null), p = (0, E.useRef)(null), ee = (0, E.useRef)(!1), m = (0, E.useRef)(!1), h = (0, E.useRef)(!1), g = (0, E.useCallback)(() => {
		f.current?.pause(), p.current?.pause();
	}, []);
	(0, E.useEffect)(() => {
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
	let te = (0, E.useCallback)((e) => {
		f.current = e, e && e.play();
	}, []), _ = (0, E.useCallback)((e) => {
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
			children: u ? "Memes off" : "Memes on"
		}), !u && o && t.music && (c ? /* @__PURE__ */ (0, D.jsx)(v, {
			readOnly: !0,
			initialClip: t.music,
			onReady: te,
			onPlaying: _
		}) : /* @__PURE__ */ (0, D.jsx)("button", {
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
function ke(e) {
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
function Ae(e) {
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
var O = fe(document), k = document.getElementById("public-route-map"), A = document.getElementById("public-route");
if (k && A) {
	let m = JSON.parse(A.textContent), v = n(m);
	{
		let n = new we(v), y = m.Variants?.variants || [{
			id: "primary",
			name: m.Name || "Route",
			distanceMeters: m.DistanceM || 0,
			elevationGainMeters: m.ElevationGainM || 0
		}], fe = m.VariantID || v.variants?.[0]?.id;
		fe && v.variants?.some((e) => e.id === fe) && n.execute({
			type: "variant.select",
			variantId: fe
		}, { history: "ignore" });
		let b = ke(n.document), ye = new t(), C = null, T = null, D = null, A = !0, j = !1, M = !1, N = null, je = null, Me = null, P = () => {
			je?.pause(), Me?.pause();
		}, Ne = document.createElement("div");
		Ne.className = "public-route-presentation", k.parentElement.append(Ne);
		let Pe = (0, De.createRoot)(Ne), Fe = document.getElementById("public-route-pace-comparison"), Ie = Fe ? (0, De.createRoot)(Fe) : null, Le = () => C, Re = (e) => T?.show(A ? e : null), ze = (e) => {
			A = e, P(), T?.show(null), T?.refresh(), Be();
		}, Be = () => Ie?.render((0, E.createElement)(de, {
			enabled: A,
			points: w(b),
			splits: O.sections ? l(b) : void 0,
			getMap: Le,
			onStart: Ge,
			onPlaying: He,
			onControls: We
		})), Ve = (e) => {
			j = e, N?.setPlaying(j || M);
		}, He = (e) => {
			M = e, N?.setPlaying(j || M);
		}, Ue = (e) => {
			je = e;
		}, We = (e) => {
			Me = e;
		}, Ge = () => {
			je?.pause(), T?.show(null), I(), D?.remove(), k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			});
		}, F = [], I = () => {};
		function Ke(e) {
			if (!C) return;
			P(), I(), D?.remove(), Y = null, nt(), $();
			let t = k.getBoundingClientRect();
			(t.top < 0 || t.bottom > window.innerHeight) && k.scrollIntoView({
				block: "start",
				behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
			}), C.flyTo({
				center: [e.coordinate.longitude, e.coordinate.latitude],
				zoom: Math.max(C.getZoom(), 15)
			});
			let n = Ee(e);
			D = new d({
				anchor: "bottom",
				offset: 18,
				maxWidth: "300px",
				className: "retki-place-popup"
			}).setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(C), I = _e(C, D, n), D.on("close", I);
		}
		function qe() {
			F.forEach((e) => e.remove()), F = [];
			let e = ge(b), t = document.getElementById("public-route-stops");
			if (t && Te(t, e, Ke), C) for (let t of e) {
				if (!t.id.startsWith("waypoint:")) continue;
				let e = document.createElement("button");
				if (e.type = "button", e.className = "public-route-stop-pin", e.setAttribute("aria-label", `Show ${t.name}`), t.kind === "cafe" || t.kind === "food" || t.kind === "water") {
					let n = {
						cafe: "#92400e",
						food: "#ea580c",
						water: "#0284c7"
					}[t.kind];
					e.innerHTML = re(t.kind), e.style.setProperty("--stop-color", n);
				} else e.textContent = "S";
				e.addEventListener("click", (e) => {
					e.stopPropagation(), Ke(t);
				}), F.push(new _({ element: e }).setLngLat([t.coordinate.longitude, t.coordinate.latitude]).addTo(C));
			}
		}
		let L, R = null, z, Je = document.getElementById("public-route-details"), Ye = Je ? s(Je, ".public-route-details__header", () => Je.parentElement.getBoundingClientRect()) : void 0, B, Xe = () => {}, V = null, H = null, U = !1, W = !1, Ze, G, Qe = b.segments, $e = () => {
			if (Qe === b.segments && G || (G?.abort(), Qe = b.segments, !C || Ce(b))) return;
			let e = b, t = new AbortController();
			G = t, xe(C, e, t.signal).then((r) => {
				r && !t.signal.aborted && b === e && (n.execute({
					type: "segments.replace",
					segments: r
				}, { history: "ignore" }), b = ke(n.document), Qe = b.segments, K.setDocument(b), q());
			}).catch(() => {});
		}, et = () => {
			if (!C) return;
			let t = O.surfaces ? u(b) : void 0, n = document.getElementById("public-route-surface-summary");
			K.setRouteAlternatives?.(ue(b, e(b, t) || [])), tt(), r(t, n, { repeats: x(b) > 1 || S(b).length > 0 }), n && (n.hidden = !t);
		};
		ye.register({
			id: "retki-public",
			mount(e) {
				C = e.map;
				let t = a(C, () => b);
				N = t, t.setPlaying(j || M), C.setLayoutProperty(c, "icon-allow-overlap", !1), C.setLayoutProperty(c, "icon-ignore-placement", !1), z = o(C, "retki-public-range"), L = o(C, "retki-public-profile-zoom"), R && L.show(R, "#0f766e");
				let n = O.crits ? i(C) : void 0;
				n?.update(b);
				let r = (e) => (t, n) => {
					Z(e), rt(`${e}:${n}`, t.startM, t.endM);
				};
				V = be(C, "climbs", r("climbs")), H = be(C, "descents", r("descents")), k.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: e }) => {
					C && (Ze = e(C, () => w(b)));
				}), V.update(J, U), H.update(J, W), C.scrollZoom.enable(), et(), $e();
				let s = p(C, (e) => new _({ element: e }), () => ae(A ? f(b) : {
					...f(b),
					enabled: !1
				}));
				T = s, A && f(b).enabled && s.show(w(b)[0] ?? null), qe();
				let l = ie(C, () => b, () => B ?? null);
				return {
					setDocument() {
						n?.update(b), et(), $e();
					},
					destroy() {
						t.destroy(), N === t && (N = null), F.forEach((e) => e.remove()), F = [], I(), P(), Ie?.unmount(), Pe.unmount(), Ne.remove(), Xe(), Ye?.(), B?.destroy(), n?.destroy(), Ze?.destroy(), z?.destroy(), L?.destroy(), C = null, V?.destroy(), V = null, H?.destroy(), H = null, G?.abort(), l(), s.destroy(), T === s && (T = null), D?.remove();
					}
				};
			}
		});
		let K = oe({
			sectionsVisible: O.sections,
			accessToken: k.dataset.mapboxToken,
			markerKinds: ve,
			contributions: ye,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(k, b);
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
			D?.remove(), D = new d().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(C);
		});
		function tt() {
			let t = document.getElementById("public-route-legend");
			if (!t) return;
			let n = se(O.sections ? b : {
				...b,
				sections: []
			}), r = O.surfaces ? pe(e(b, u(b)) || []) : [];
			t.hidden = n.length === 0 && r.length === 0;
			let i = document.createElement("ul"), a = document.createElement("li");
			a.className = "public-route-legend__route";
			let o = document.createElement("span");
			o.className = "public-route-legend__line", o.style.background = me(b);
			let s = document.createElement("strong");
			s.textContent = le(b), a.append(o, s), i.append(a);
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
			qe(), Ze?.update(), T?.show(null);
			let e = w(b);
			P(), T?.refresh(), Pe.render((0, E.createElement)(Oe, {
				onEnabledChange: ze,
				musicEnabled: O.memeMusic,
				points: e,
				settings: f(b),
				getMap: Le,
				onPoint: Re,
				onPlaying: Ve,
				onControls: Ue
			})), Be();
			let t = S(b), n = y.find((e) => e.id === b.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? m.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? m.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), J = Ce(b) ? g(e) : null, V?.update(J, U), H?.update(J, W);
			let i = document.getElementById("public-route-elevation-profile");
			i && (B = ee(i, e, !!Ce(b), (e) => {
				!j && !M && T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (R = J && e ? Se(J, e[0] * J.total, e[1] * J.total) : null, R ? L?.show(R, "#0f766e") : L?.clear(), t && C && J) {
						let e = R ?? Se(J, 0, J.total);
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
				circuits: O.crits ? ce(b) : [],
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
				...O.sections && b.sections.length ? {
					onManageSections: () => Z(Y === "sections" ? null : "sections"),
					sectionsOpen: Y === "sections",
					sectionCount: b.sections.length
				} : {}
			})), $();
		}, J = null, Y = null, X = "", nt = () => {
			X = "", B?.clearSelection(), z?.clear();
		}, rt = (e, t, n) => {
			if (!J || !C || n <= t) return;
			C.stop(), D?.remove(), X = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			B?.setSelection(t / J.total, n / J.total);
			let i = Se(J, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = he(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, C.getContainer().clientWidth * .48);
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
			Y = e, nt(), D?.remove(), t && C && (C.stop(), K.fitToRoute()), q(), e && he() && window.innerHeight <= 500 && k.getBoundingClientRect().top < 0 && k.scrollIntoView({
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
			} else t.textContent = `Sections (${b.sections.length})`, b.sections.forEach((e, t) => {
				let r = h(b, e.start), i = h(b, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * J.total, o = Math.max(r, i) * J.total, s = J.range(a, o), c = b.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => X === e.key ? (nt(), C?.stop(), K.fitToRoute(), $()) : rt(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		}, it = [...document.querySelectorAll("[data-public-variant]")];
		Xe = Ae(it[0]?.parentElement ?? null);
		let at = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !v.variants?.some((t) => t.id === e)) return !1;
			P(), n.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = ke(n.document), D?.remove(), nt(), K.setDocument(b), K.fitToRoute(), q(), tt();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${x(b) > 1 ? ` · ${x(b)} laps` : ""}${S(b).length ? ` · ${S(b).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", ne(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of it) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of it) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !v.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (at(e.dataset.publicVariant)) {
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
			e !== b.activeVariantId && at(e);
		}), q(), tt();
	}
}
//#endregion

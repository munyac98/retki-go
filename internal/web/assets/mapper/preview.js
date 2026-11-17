import { B as e, C as t, Ct as n, D as r, F as i, G as a, H as o, J as s, K as c, L as l, O as ee, P as u, R as d, U as f, V as p, X as m, _ as h, a as g, at as _, bt as te, c as ne, d as re, dt as ie, f as v, g as y, gt as b, ht as x, i as ae, it as S, j as oe, m as se, n as ce, o as le, p as ue, r as C, s as de, st as w, t as fe, tt as T, u as pe, vt as me, z as he } from "./route-renderer-xy1xUihL.js";
import { c as E, t as ge } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/PublicPresentation.tsx
var _e = i(), D = b(), O = x();
function ve({ points: e, settings: t, getMap: n, onPoint: r, onPlaying: i, onControls: a }) {
	let [o, s] = (0, D.useState)(!1), c = (0, D.useRef)(null), l = (0, D.useRef)(null), ee = (0, D.useRef)(!1), u = (0, D.useRef)(!1), d = (0, D.useRef)(!1), f = (0, D.useCallback)(() => {
		c.current?.pause(), l.current?.pause();
	}, []);
	(0, D.useEffect)(() => {
		if (!t.enabled) return;
		let o = window.matchMedia("(prefers-reduced-motion: reduce)"), s = null, p = !1, m = w(e, (e) => {
			if (r(e), !e || !ee.current || !c.current || p) return;
			let i = n();
			!s && i && (s = S(i, () => {
				p = !0;
			})), s?.show(e, c.current.time() - t.beatOffset, t.bpm, t.intensity);
		}, (e) => {
			ee.current = e, i(e), e || (u.current || c.current?.pause(), s?.reset());
		});
		l.current = m, m.setSpeed(t.speed), a({ pause: f });
		let h = () => {
			o.matches ? f() : !document.hidden && !d.current && m.play();
		}, g = () => {
			document.hidden ? f() : !o.matches && !d.current && m.play();
		};
		return o.addEventListener("change", h), document.addEventListener("visibilitychange", g), m.restart(), !o.matches && !document.hidden && !d.current && m.play(), () => {
			m.destroy(), s?.destroy(), l.current = null, a(null), o.removeEventListener("change", h), document.removeEventListener("visibilitychange", g);
		};
	}, [
		e,
		t,
		n,
		r,
		i,
		a,
		f
	]);
	let p = (0, D.useCallback)((e) => {
		c.current = e, e && e.play();
	}, []), m = (0, D.useCallback)((e) => {
		u.current = !0;
		try {
			e && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? l.current?.play() : l.current?.pause();
		} finally {
			u.current = !1;
		}
	}, []);
	return !t.enabled || !t.music ? null : /* @__PURE__ */ (0, O.jsx)("div", {
		className: "route-presentation",
		children: o ? /* @__PURE__ */ (0, O.jsx)(_, {
			readOnly: !0,
			initialClip: t.music,
			onReady: p,
			onPlaying: m
		}) : /* @__PURE__ */ (0, O.jsx)("button", {
			type: "button",
			onClick: () => {
				f(), l.current?.restart(), d.current = !0, s(!0);
			},
			children: "Play with music"
		})
	});
}
//#endregion
//#region web/mapper/public-route-style.ts
function ye(e) {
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
function be(e) {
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
var k = ce(document), A = document.getElementById("public-route-map"), j = document.getElementById("public-route");
if (A && j) {
	let i = JSON.parse(j.textContent), _ = y(i);
	{
		let y = new ge(_), b = i.Variants?.variants || [{
			id: "primary",
			name: i.Name || "Route",
			distanceMeters: i.DistanceM || 0,
			elevationGainMeters: i.ElevationGainM || 0
		}], x = i.VariantID || _.variants?.[0]?.id;
		x && _.variants?.some((e) => e.id === x) && y.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let S = ye(y.document), ce = new u(), w = null, O = null, j = null, xe = !1, M = null, N = document.createElement("div");
		N.className = "public-route-presentation", A.parentElement.append(N);
		let Se = (0, _e.createRoot)(N), Ce = () => w, we = (e) => O?.show(e), Te = (e) => {
			xe = e;
		}, Ee = (e) => {
			M = e;
		}, P, F = null, I, L = document.getElementById("public-route-details"), De = L ? e(L, ".public-route-details__header", () => L.parentElement.getBoundingClientRect()) : void 0, R, Oe = () => {}, z = null, B = null, V = !1, H = !1, U, W, ke = S.segments, Ae = () => {
			if (ke === S.segments && W || (W?.abort(), ke = S.segments, !w || E(S))) return;
			let e = S, t = new AbortController();
			W = t, se(w, e, t.signal).then((n) => {
				n && !t.signal.aborted && S === e && (y.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), S = ye(y.document), ke = S.segments, G.setDocument(S), K());
			}).catch(() => {});
		}, je = () => {
			if (!w) return;
			let e = k.surfaces ? r(S) : void 0, n = document.getElementById("public-route-surface-summary");
			G.setRouteAlternatives?.(ne(S, t(S, e) || [])), Me(), ee(e, n, { repeats: m(S) > 1 || T(S).length > 0 }), n && (n.hidden = !e);
		};
		ce.register({
			id: "retki-public",
			mount(e) {
				w = e.map, w.setLayoutProperty(oe, "icon-allow-overlap", !1), w.setLayoutProperty(oe, "icon-ignore-placement", !1), I = o(w, "retki-public-range"), P = o(w, "retki-public-profile-zoom"), F && P.show(F, "#0f766e");
				let t = k.crits ? he(w) : void 0;
				t?.update(S);
				let r = (e) => (t, n) => {
					X(e), Pe(`${e}:${n}`, t.startM, t.endM);
				};
				z = re(w, "climbs", r("climbs")), B = re(w, "descents", r("descents")), A.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					w && (U = e(w, () => h(S)));
				}), z.update(q, V), B.update(q, H), w.scrollZoom.enable(), je(), Ae();
				let i = n(w, (e) => new a({ element: e }), () => me(te(S)));
				O = i, te(S).enabled && i.show(h(S)[0] ?? null);
				let s = ue(w, () => S, () => R ?? null);
				return {
					setDocument() {
						t?.update(S), je(), Ae();
					},
					destroy() {
						M?.pause(), Se.unmount(), N.remove(), Oe(), De?.(), R?.destroy(), t?.destroy(), U?.destroy(), I?.destroy(), P?.destroy(), w = null, z?.destroy(), z = null, B?.destroy(), B = null, W?.abort(), s(), i.destroy(), O === i && (O = null), j?.remove();
					}
				};
			}
		});
		let G = fe({
			sectionsVisible: k.sections,
			accessToken: A.dataset.mapboxToken,
			markerKinds: C,
			contributions: ce,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(A, S);
		G.setWaypointVisibility?.(!0), G.fitToRoute(), G.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !w) return;
			let t = e.target.markerId, n = S.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || C.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? C.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			j?.remove(), j = new c().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(w);
		});
		function Me() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let n = ae(k.sections ? S : {
				...S,
				sections: []
			}), i = k.surfaces ? de(t(S, r(S)) || []) : [];
			e.hidden = n.length === 0 && i.length === 0;
			let a = document.createElement("ul"), o = document.createElement("li");
			o.className = "public-route-legend__route";
			let s = document.createElement("span");
			s.className = "public-route-legend__line", s.style.background = le(S);
			let c = document.createElement("strong");
			c.textContent = g(S), o.append(s, c), a.append(o);
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("span");
				n.className = "public-route-legend__marker", n.style.background = e.color, n.textContent = e.icon ?? "", t.append(n, e.label), a.append(t);
			}
			for (let e of i) {
				let t = document.createElement("li");
				t.title = e.description;
				let n = document.createElement("span");
				n.className = `public-route-legend__surface is-${e.decoration}`, n.style.backgroundColor = e.color, t.append(n, e.label), a.append(t);
			}
			e.replaceChildren(a);
		}
		let K = () => {
			U?.update(), O?.show(null);
			let e = h(S);
			M?.pause(), O?.refresh(), Se.render((0, D.createElement)(ve, {
				points: e,
				settings: te(S),
				getMap: Ce,
				onPoint: we,
				onPlaying: Te,
				onControls: Ee
			}));
			let t = T(S), n = b.find((e) => e.id === S.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? i.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? i.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), q = E(S) ? d(e) : null, z?.update(q, V), B?.update(q, H);
			let a = document.getElementById("public-route-elevation-profile");
			a && (R = l(a, e, !!E(S), (e) => {
				xe || O?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (F = q && e ? v(q, e[0] * q.total, e[1] * q.total) : null, F ? P?.show(F, "#0f766e") : P?.clear(), t && w && q) {
						let e = F ?? v(q, 0, q.total);
						f(w, e, {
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
				laps: m(S),
				circuitRepeats: t.length > 0,
				circuits: k.crits ? s(S) : [],
				onToggleMapClimbs: () => {
					V = !V, K();
				},
				mapClimbsVisible: V,
				onToggleClimbs: () => X(J === "climbs" ? null : "climbs"),
				climbsOpen: J === "climbs",
				onToggleMapDescents: () => {
					H = !H, K();
				},
				mapDescentsVisible: H,
				onToggleSteepDrops: () => X(J === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: J === "steepDrops",
				onToggleDescents: () => X(J === "descents" ? null : "descents"),
				descentsOpen: J === "descents",
				...k.sections && S.sections.length ? {
					onManageSections: () => X(J === "sections" ? null : "sections"),
					sectionsOpen: J === "sections",
					sectionCount: S.sections.length
				} : {}
			})), Q();
		}, q = null, J = null, Y = "", Ne = () => {
			Y = "", R?.clearSelection(), I?.clear();
		}, Pe = (e, t, n) => {
			if (!q || !w || n <= t) return;
			w.stop(), j?.remove(), Y = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			R?.setSelection(t / q.total, n / q.total);
			let i = v(q, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = p(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			I?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Q();
		}, X = (e) => {
			let t = !!Y;
			J = e, Ne(), j?.remove(), t && w && (w.stop(), G.fitToRoute()), K(), e && p() && window.innerHeight <= 500 && A.getBoundingClientRect().top < 0 && A.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (J && X(null), j?.remove());
		});
		let Z = (e) => `${Number((e / 1e3).toFixed(1))} km`, Q = () => {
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
					meta: `${Z(t.startM)}–${Z(t.endM)}`,
					detail: `${Z(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${S.sections.length})`, S.sections.forEach((e, t) => {
				let r = ie(S, e.start), i = ie(S, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * q.total, o = Math.max(r, i) * q.total, s = q.range(a, o), c = S.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${Z(a)}–${Z(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						Z(o - a),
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => Y === e.key ? (Ne(), w?.stop(), G.fitToRoute(), Q()) : Pe(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => X(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), Q(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let l = document.createElement("div");
			l.className = "public-route-details__body", l.hidden = c, l.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, l);
		}, $ = [...document.querySelectorAll("[data-public-variant]")];
		Oe = be($[0]?.parentElement ?? null);
		let Fe = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !_.variants?.some((t) => t.id === e)) return !1;
			M?.pause(), y.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), S = ye(y.document), j?.remove(), Ne(), G.setDocument(S), G.fitToRoute(), K(), Me();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${m(S) > 1 ? ` · ${m(S)} laps` : ""}${T(S).length ? ` · ${T(S).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", pe(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = i);
			}
			for (let t of $) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of $) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !_.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (Fe(e.dataset.publicVariant)) {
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
			e !== S.activeVariantId && Fe(e);
		}), K(), Me();
	}
}
//#endregion

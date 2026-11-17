import { B as e, C as t, D as n, F as r, G as i, H as a, J as o, K as s, L as c, O as l, P as ee, R as te, U as ne, V as re, X as u, _ as d, a as ie, c as ae, d as oe, f, g as p, i as se, it as ce, j as le, lt as ue, m as de, mt as m, n as h, o as fe, p as pe, pt as me, r as g, s as he, t as ge, tt as _, u as _e, z as ve } from "./route-renderer-Dg9pmgGf.js";
import { c as v, t as ye } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/public-route-style.ts
var be = m(), xe = r();
function y(e) {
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
function Se(e) {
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
var b = h(document), x = document.getElementById("public-route-map"), S = document.getElementById("public-route");
if (x && S) {
	let r = JSON.parse(S.textContent), m = p(r);
	{
		let p = new ye(m), h = r.Variants?.variants || [{
			id: "primary",
			name: r.Name || "Route",
			distanceMeters: r.DistanceM || 0,
			elevationGainMeters: r.ElevationGainM || 0
		}], S = r.VariantID || m.variants?.[0]?.id;
		S && m.variants?.some((e) => e.id === S) && p.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = y(p.document), Ce = new ee(), w = null, T = null, E = null, we = !1, D = null, O = document.createElement("div");
		O.className = "public-route-playback", x.parentElement.append(O);
		let k = (0, xe.createRoot)(O), Te = () => w, Ee = (e) => T?.show(e), De = (e) => {
			we = e;
		}, Oe = (e) => {
			D = e;
		}, A, j = null, M, N = document.getElementById("public-route-details"), ke = N ? e(N, ".public-route-details__header", () => N.parentElement.getBoundingClientRect()) : void 0, P, Ae = () => {}, F = null, I = null, L = !1, R = !1, z, B, V = C.segments, je = () => {
			if (V === C.segments && B || (B?.abort(), V = C.segments, !w || v(C))) return;
			let e = C, t = new AbortController();
			B = t, de(w, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = y(p.document), V = C.segments, H.setDocument(C), W());
			}).catch(() => {});
		}, Me = () => {
			if (!w) return;
			let e = b.surfaces ? n(C) : void 0, r = document.getElementById("public-route-surface-summary");
			H.setRouteAlternatives?.(ae(C, t(C, e) || [])), U(), l(e, r, { repeats: u(C) > 1 || _(C).length > 0 }), r && (r.hidden = !e);
		};
		Ce.register({
			id: "retki-public",
			mount(e) {
				w = e.map, w.setLayoutProperty(le, "icon-allow-overlap", !1), w.setLayoutProperty(le, "icon-ignore-placement", !1), M = a(w, "retki-public-range"), A = a(w, "retki-public-profile-zoom"), j && A.show(j, "#0f766e");
				let t = b.crits ? ve(w) : void 0;
				t?.update(C);
				let n = (e) => (t, n) => {
					Y(e), Ne(`${e}:${n}`, t.startM, t.endM);
				};
				F = oe(w, "climbs", n("climbs")), I = oe(w, "descents", n("descents")), x.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					w && (z = e(w, () => d(C)));
				}), F.update(G, L), I.update(G, R), w.scrollZoom.enable(), Me(), je();
				let r = me(w, (e) => new i({ element: e }));
				T = r;
				let o = pe(w, () => C, () => P ?? null);
				return {
					setDocument() {
						t?.update(C), Me(), je();
					},
					destroy() {
						D?.pause(), k.unmount(), O.remove(), Ae(), ke?.(), P?.destroy(), t?.destroy(), z?.destroy(), M?.destroy(), A?.destroy(), w = null, F?.destroy(), F = null, I?.destroy(), I = null, B?.abort(), o(), r.destroy(), T === r && (T = null), E?.remove();
					}
				};
			}
		});
		let H = ge({
			sectionsVisible: b.sections,
			accessToken: x.dataset.mapboxToken,
			markerKinds: g,
			contributions: Ce,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(x, C);
		H.setWaypointVisibility?.(!0), H.fitToRoute(), H.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !w) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || g.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? g.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			E?.remove(), E = new s().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(w);
		});
		function U() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let r = se(b.sections ? C : {
				...C,
				sections: []
			}), i = b.surfaces ? he(t(C, n(C)) || []) : [];
			e.hidden = r.length === 0 && i.length === 0;
			let a = document.createElement("ul"), o = document.createElement("li");
			o.className = "public-route-legend__route";
			let s = document.createElement("span");
			s.className = "public-route-legend__line", s.style.background = fe(C);
			let c = document.createElement("strong");
			c.textContent = ie(C), o.append(s, c), a.append(o);
			for (let e of r) {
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
		let W = () => {
			z?.update(), T?.show(null);
			let e = d(C);
			D?.pause(), k.render((0, be.createElement)(ce, {
				points: e,
				getMap: Te,
				onPoint: Ee,
				onPlaying: De,
				onControls: Oe
			}));
			let t = _(C), n = h.find((e) => e.id === C.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((n?.distanceMeters ?? r.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? r.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), G = v(C) ? te(e) : null, F?.update(G, L), I?.update(G, R);
			let a = document.getElementById("public-route-elevation-profile");
			a && (P = c(a, e, !!v(C), (e) => {
				we || T?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (j = G && e ? f(G, e[0] * G.total, e[1] * G.total) : null, j ? A?.show(j, "#0f766e") : A?.clear(), t && w && G) {
						let e = j ?? f(G, 0, G.total);
						ne(w, e, {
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
				laps: u(C),
				circuitRepeats: t.length > 0,
				circuits: b.crits ? o(C) : [],
				onToggleMapClimbs: () => {
					L = !L, W();
				},
				mapClimbsVisible: L,
				onToggleClimbs: () => Y(K === "climbs" ? null : "climbs"),
				climbsOpen: K === "climbs",
				onToggleMapDescents: () => {
					R = !R, W();
				},
				mapDescentsVisible: R,
				onToggleSteepDrops: () => Y(K === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: K === "steepDrops",
				onToggleDescents: () => Y(K === "descents" ? null : "descents"),
				descentsOpen: K === "descents",
				...b.sections && C.sections.length ? {
					onManageSections: () => Y(K === "sections" ? null : "sections"),
					sectionsOpen: K === "sections",
					sectionCount: C.sections.length
				} : {}
			})), Z();
		}, G = null, K = null, q = "", J = () => {
			q = "", P?.clearSelection(), M?.clear();
		}, Ne = (e, t, n) => {
			if (!G || !w || n <= t) return;
			w.stop(), E?.remove(), q = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			P?.setSelection(t / G.total, n / G.total);
			let i = f(G, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = re(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			M?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!q;
			K = e, J(), E?.remove(), t && w && (w.stop(), H.fitToRoute()), W(), e && re() && window.innerHeight <= 500 && x.getBoundingClientRect().top < 0 && x.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (K && Y(null), E?.remove());
		});
		let X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !K || !G, e.hidden || !G) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (K === "climbs" || K === "descents" || K === "steepDrops") {
				let e = K !== "climbs", r = G[K], i = e ? "Descent" : "Climb", a = e ? "Descents" : "Climbs";
				K === "steepDrops" && (i = "Steep drop", a = "Steep drops"), t.textContent = `${a} (${r.length})`, r.slice(0, 20).forEach((t, r) => n.push({
					key: `${K}:${r}`,
					title: `${i} ${r + 1}`,
					meta: `${X(t.startM)}–${X(t.endM)}`,
					detail: `${X(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let r = ue(C, e.start), i = ue(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * G.total, o = Math.max(r, i) * G.total, s = G.range(a, o), c = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${X(a)}–${X(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						X(o - a),
						s ? `${Math.round(s.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = K === "climbs" || K === "descents" || K === "steepDrops" ? n.length ? "" : `No sustained ${K} detected.` : "Sections are marked by the organizer.", K === "steepDrops" && (r.textContent = "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.");
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(q === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => q === e.key ? (J(), w?.stop(), H.fitToRoute(), Z()) : Ne(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Y(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let l = document.createElement("div");
			l.className = "public-route-details__body", l.hidden = c, l.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, l);
		}, Q = [...document.querySelectorAll("[data-public-variant]")];
		Ae = Se(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = h.find((t) => t.id === e);
			if (!t || !m.variants?.some((t) => t.id === e)) return !1;
			D?.pause(), p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = y(p.document), E?.remove(), J(), H.setDocument(C), H.fitToRoute(), W(), U();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${u(C) > 1 ? ` · ${u(C)} laps` : ""}${_(C).length ? ` · ${_(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", _e(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = i);
			}
			for (let t of Q) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of Q) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !m.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if ($(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || h[0].id;
			e !== C.activeVariantId && $(e);
		}), W(), U();
	}
}
//#endregion

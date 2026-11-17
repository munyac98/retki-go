import { $ as e, B as t, C as n, D as r, F as i, I as a, J as o, K as s, L as c, O as l, P as ee, R as te, U as ne, V as re, W as ie, _ as u, a as ae, at as d, c as oe, d as se, f, g as p, i as ce, j as le, lt as ue, m as de, n as m, o as fe, p as pe, r as h, s as me, t as he, u as ge, z as g } from "./route-renderer-DkowQgEV.js";
import { c as _, t as _e } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/public-route-style.ts
function v(e) {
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
function ve(e) {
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
var y = m(document), b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let m = JSON.parse(x.textContent), S = p(m);
	{
		let p = new _e(S), x = m.Variants?.variants || [{
			id: "primary",
			name: m.Name || "Route",
			distanceMeters: m.DistanceM || 0,
			elevationGainMeters: m.ElevationGainM || 0
		}], C = m.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && p.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = v(p.document), T = new ee(), E = null, D = null, O = null, k, A = null, j, M = document.getElementById("public-route-details"), ye = M ? te(M, ".public-route-details__header", () => M.parentElement.getBoundingClientRect()) : void 0, N, P = () => {}, F = null, I = null, L = !1, R = !1, z, B, V = w.segments, be = () => {
			if (V === w.segments && B || (B?.abort(), V = w.segments, !E || _(w))) return;
			let e = w, t = new AbortController();
			B = t, de(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = v(p.document), V = w.segments, H.setDocument(w), W());
			}).catch(() => {});
		}, xe = () => {
			if (!E) return;
			let t = y.surfaces ? r(w) : void 0, i = document.getElementById("public-route-surface-summary");
			H.setRouteAlternatives?.(oe(w, n(w, t) || [])), U(), l(t, i, { repeats: o(w) > 1 || e(w).length > 0 }), i && (i.hidden = !t);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map, E.setLayoutProperty(le, "icon-allow-overlap", !1), E.setLayoutProperty(le, "icon-ignore-placement", !1), j = t(E, "retki-public-range"), k = t(E, "retki-public-profile-zoom"), A && k.show(A, "#0f766e");
				let n = y.crits ? c(E) : void 0;
				n?.update(w);
				let r = (e) => (t, n) => {
					Y(e), Se(`${e}:${n}`, t.startM, t.endM);
				};
				F = se(E, "climbs", r("climbs")), I = se(E, "descents", r("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					E && (z = e(E, () => u(w)));
				}), F.update(G, L), I.update(G, R), E.scrollZoom.enable(), xe(), be();
				let i = ue(E, (e) => new ne({ element: e }));
				D = i;
				let a = pe(E, () => w, () => N ?? null);
				return {
					setDocument() {
						n?.update(w), xe(), be();
					},
					destroy() {
						P(), ye?.(), N?.destroy(), n?.destroy(), z?.destroy(), j?.destroy(), k?.destroy(), E = null, F?.destroy(), F = null, I?.destroy(), I = null, B?.abort(), a(), i.destroy(), D === i && (D = null), O?.remove();
					}
				};
			}
		});
		let H = he({
			sectionsVisible: y.sections,
			accessToken: b.dataset.mapboxToken,
			markerKinds: h,
			contributions: T,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, w);
		H.setWaypointVisibility?.(!0), H.fitToRoute(), H.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = e.target.markerId, n = w.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || h.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? h.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			O?.remove(), O = new ie().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(E);
		});
		function U() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ce(y.sections ? w : {
				...w,
				sections: []
			}), i = y.surfaces ? me(n(w, r(w)) || []) : [];
			e.hidden = t.length === 0 && i.length === 0;
			let a = document.createElement("ul"), o = document.createElement("li");
			o.className = "public-route-legend__route";
			let s = document.createElement("span");
			s.className = "public-route-legend__line", s.style.background = fe(w);
			let c = document.createElement("strong");
			c.textContent = ae(w), o.append(s, c), a.append(o);
			for (let e of t) {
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
			z?.update(), D?.show(null);
			let t = u(w), n = e(w), r = x.find((e) => e.id === w.activeVariantId), c = document.querySelector("[data-public-route-summary]");
			n.length && c && (c.textContent = `${Number(((r?.distanceMeters ?? m.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? m.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), G = _(w) ? a(t) : null, F?.update(G, L), I?.update(G, R);
			let l = document.getElementById("public-route-elevation-profile");
			l && (N = i(l, t, !!_(w), (e) => {
				D?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (A = G && e ? f(G, e[0] * G.total, e[1] * G.total) : null, A ? k?.show(A, "#0f766e") : k?.clear(), t && E && G) {
						let e = A ?? f(G, 0, G.total);
						re(E, e, {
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
				laps: o(w),
				circuitRepeats: n.length > 0,
				circuits: y.crits ? s(w) : [],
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
				...y.sections && w.sections.length ? {
					onManageSections: () => Y(K === "sections" ? null : "sections"),
					sectionsOpen: K === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Z();
		}, G = null, K = null, q = "", J = () => {
			q = "", N?.clearSelection(), j?.clear();
		}, Se = (e, t, n) => {
			if (!G || !E || n <= t) return;
			E.stop(), O?.remove(), q = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			N?.setSelection(t / G.total, n / G.total);
			let i = f(G, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = g(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, E.getContainer().clientWidth * .48);
			j?.show(i, r, {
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
			K = e, J(), O?.remove(), t && E && (E.stop(), H.fitToRoute()), W(), e && g() && window.innerHeight <= 500 && b.getBoundingClientRect().top < 0 && b.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (K && Y(null), O?.remove());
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
			} else t.textContent = `Sections (${w.sections.length})`, w.sections.forEach((e, t) => {
				let r = d(w, e.start), i = d(w, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * G.total, o = Math.max(r, i) * G.total, s = G.range(a, o), c = w.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => q === e.key ? (J(), E?.stop(), H.fitToRoute(), Z()) : Se(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		P = ve(Q[0]?.parentElement ?? null);
		let $ = (t) => {
			let n = x.find((e) => e.id === t);
			if (!n || !S.variants?.some((e) => e.id === t)) return !1;
			p.execute({
				type: "variant.select",
				variantId: t
			}, { history: "ignore" }), w = v(p.document), O?.remove(), J(), H.setDocument(w), H.fitToRoute(), W(), U();
			let r = `${(n.distanceMeters / 1e3).toFixed(1)} km${o(w) > 1 ? ` · ${o(w)} laps` : ""}${e(w).length ? ` · ${e(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${n.elevationGainMeters} m`;
			for (let [e, t] of [["[data-public-route-name]", ge(n.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let n = document.querySelector(e);
				n && (n.textContent = t);
			}
			for (let e of Q) e.setAttribute("aria-current", String(e.dataset.publicVariant === t));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let e = new URL(a.href);
				e.searchParams.set("variant", t), a.href = e.href;
			}
			return !0;
		};
		for (let e of Q) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !S.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || x[0].id;
			e !== w.activeVariantId && $(e);
		}), W(), U();
	}
}
//#endregion

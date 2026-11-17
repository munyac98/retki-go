import { $ as e, B as t, C as n, D as r, F as i, I as a, J as o, K as s, L as c, O as l, P as ee, R as te, U as ne, V as re, W as ie, _ as ae, a as oe, at as u, c as se, d as ce, f as d, g as f, i as le, j as ue, m as de, n as p, o as fe, p as pe, r as m, s as me, t as he, u as ge, z as h } from "./route-renderer-BovxjhqE.js";
import { c as g, t as _e } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/public-route-style.ts
function _(e) {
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
var v = p(document), y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let p = JSON.parse(b.textContent), x = f(p);
	{
		let f = new _e(x), b = p.Variants?.variants || [{
			id: "primary",
			name: p.Name || "Route",
			distanceMeters: p.DistanceM || 0,
			elevationGainMeters: p.ElevationGainM || 0
		}], S = p.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && f.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = _(f.document), w = new ee(), T = null, E = null, D = null, O, k = null, A, j = document.getElementById("public-route-details"), ye = j ? te(j, ".public-route-details__header", () => j.parentElement.getBoundingClientRect()) : void 0, M, N = () => {}, P = null, F = null, I = !1, L = !1, R, z, B = C.segments, V = () => {
			if (B === C.segments && z || (z?.abort(), B = C.segments, !T || g(C))) return;
			let e = C, t = new AbortController();
			z = t, de(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (f.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = _(f.document), B = C.segments, U.setDocument(C), G());
			}).catch(() => {});
		}, H = () => {
			if (!T) return;
			let t = v.surfaces ? r(C) : void 0, i = document.getElementById("public-route-surface-summary");
			U.setRouteAlternatives?.(se(C, n(C, t) || [])), W(), l(t, i, { repeats: o(C) > 1 || e(C).length > 0 }), i && (i.hidden = !t);
		};
		w.register({
			id: "retki-public",
			mount(e) {
				T = e.map, T.setLayoutProperty(ue, "icon-allow-overlap", !1), T.setLayoutProperty(ue, "icon-ignore-placement", !1), A = t(T, "retki-public-range"), O = t(T, "retki-public-profile-zoom"), k && O.show(k, "#0f766e");
				let n = v.crits ? c(T) : void 0;
				n?.update(C);
				let r = (e) => (t, n) => {
					X(e), be(`${e}:${n}`, t.startM, t.endM);
				};
				P = ce(T, "climbs", r("climbs")), F = ce(T, "descents", r("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					T && (R = e(T, () => ae(C)));
				}), P.update(K, I), F.update(K, L), T.scrollZoom.enable(), H(), V();
				let i = pe(T, () => C, () => M ?? null);
				return {
					setDocument() {
						n?.update(C), H(), V();
					},
					destroy() {
						N(), ye?.(), M?.destroy(), n?.destroy(), R?.destroy(), A?.destroy(), O?.destroy(), T = null, P?.destroy(), P = null, F?.destroy(), F = null, z?.abort(), i(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let U = he({
			sectionsVisible: v.sections,
			accessToken: y.dataset.mapboxToken,
			markerKinds: m,
			contributions: w,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, C);
		U.setWaypointVisibility?.(!0), U.fitToRoute(), U.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || m.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? m.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new ie().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(T);
		});
		function W() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = le(v.sections ? C : {
				...C,
				sections: []
			}), i = v.surfaces ? me(n(C, r(C)) || []) : [];
			e.hidden = t.length === 0 && i.length === 0;
			let a = document.createElement("ul"), o = document.createElement("li");
			o.className = "public-route-legend__route";
			let s = document.createElement("span");
			s.className = "public-route-legend__line", s.style.background = fe(C);
			let c = document.createElement("strong");
			c.textContent = oe(C), o.append(s, c), a.append(o);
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
		let G = () => {
			R?.update(), E?.remove(), E = null;
			let t = ae(C), n = e(C), r = b.find((e) => e.id === C.activeVariantId), c = document.querySelector("[data-public-route-summary]");
			n.length && c && (c.textContent = `${Number(((r?.distanceMeters ?? p.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? p.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), K = g(C) ? a(t) : null, P?.update(K, I), F?.update(K, L);
			let l = document.getElementById("public-route-elevation-profile");
			l && (M = i(l, t, !!g(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new ne({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				onZoomRange: (e, t) => {
					if (k = K && e ? d(K, e[0] * K.total, e[1] * K.total) : null, k ? O?.show(k, "#0f766e") : O?.clear(), t && T && K) {
						let e = k ?? d(K, 0, K.total);
						re(T, e, {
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
				laps: o(C),
				circuitRepeats: n.length > 0,
				circuits: v.crits ? s(C) : [],
				onToggleMapClimbs: () => {
					I = !I, G();
				},
				mapClimbsVisible: I,
				onToggleClimbs: () => X(q === "climbs" ? null : "climbs"),
				climbsOpen: q === "climbs",
				onToggleMapDescents: () => {
					L = !L, G();
				},
				mapDescentsVisible: L,
				onToggleSteepDrops: () => X(q === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: q === "steepDrops",
				onToggleDescents: () => X(q === "descents" ? null : "descents"),
				descentsOpen: q === "descents",
				...v.sections && C.sections.length ? {
					onManageSections: () => X(q === "sections" ? null : "sections"),
					sectionsOpen: q === "sections",
					sectionCount: C.sections.length
				} : {}
			})), Q();
		}, K = null, q = null, J = "", Y = () => {
			J = "", M?.clearSelection(), A?.clear();
		}, be = (e, t, n) => {
			if (!K || !T || n <= t) return;
			T.stop(), D?.remove(), J = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			M?.setSelection(t / K.total, n / K.total);
			let i = d(K, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = h(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, T.getContainer().clientWidth * .48);
			A?.show(i, r, {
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
			let t = !!J;
			q = e, Y(), D?.remove(), t && T && (T.stop(), U.fitToRoute()), G(), e && h() && window.innerHeight <= 500 && y.getBoundingClientRect().top < 0 && y.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (q && X(null), D?.remove());
		});
		let Z = (e) => `${Number((e / 1e3).toFixed(1))} km`, Q = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !q || !K, e.hidden || !K) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (q === "climbs" || q === "descents" || q === "steepDrops") {
				let e = q !== "climbs", r = K[q], i = e ? "Descent" : "Climb", a = e ? "Descents" : "Climbs";
				q === "steepDrops" && (i = "Steep drop", a = "Steep drops"), t.textContent = `${a} (${r.length})`, r.slice(0, 20).forEach((t, r) => n.push({
					key: `${q}:${r}`,
					title: `${i} ${r + 1}`,
					meta: `${Z(t.startM)}–${Z(t.endM)}`,
					detail: `${Z(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let r = u(C, e.start), i = u(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * K.total, o = Math.max(r, i) * K.total, s = K.range(a, o), c = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			r.className = "public-route-details__note", r.textContent = q === "climbs" || q === "descents" || q === "steepDrops" ? n.length ? "" : `No sustained ${q} detected.` : "Sections are marked by the organizer.", q === "steepDrops" && (r.textContent = "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.");
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(J === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => J === e.key ? (Y(), T?.stop(), U.fitToRoute(), Q()) : be(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		N = ve($[0]?.parentElement ?? null);
		let xe = (t) => {
			let n = b.find((e) => e.id === t);
			if (!n || !x.variants?.some((e) => e.id === t)) return !1;
			f.execute({
				type: "variant.select",
				variantId: t
			}, { history: "ignore" }), C = _(f.document), D?.remove(), Y(), U.setDocument(C), U.fitToRoute(), G(), W();
			let r = `${(n.distanceMeters / 1e3).toFixed(1)} km${o(C) > 1 ? ` · ${o(C)} laps` : ""}${e(C).length ? ` · ${e(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${n.elevationGainMeters} m`;
			for (let [e, t] of [["[data-public-route-name]", ge(n.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let n = document.querySelector(e);
				n && (n.textContent = t);
			}
			for (let e of $) e.setAttribute("aria-current", String(e.dataset.publicVariant === t));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let e = new URL(a.href);
				e.searchParams.set("variant", t), a.href = e.href;
			}
			return !0;
		};
		for (let e of $) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !x.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (xe(e.dataset.publicVariant)) {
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
			e !== C.activeVariantId && xe(e);
		}), G(), W();
	}
}
//#endregion

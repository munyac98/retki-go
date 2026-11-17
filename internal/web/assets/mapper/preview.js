import { B as e, C as t, D as n, F as r, G as i, H as a, J as o, K as s, L as c, O as l, P as ee, R as te, U as ne, V as re, X as u, _ as d, a as ie, c as ae, ct as f, d as oe, f as p, g as m, i as se, it as ce, j as le, m as ue, mt as h, n as g, o as de, p as fe, pt as pe, r as _, s as me, t as he, tt as v, u as ge, z as _e } from "./route-renderer-DhaD-SAC.js";
import { c as y, t as ve } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/public-route-style.ts
var ye = h(), be = r();
function b(e) {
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
function xe(e) {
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
var x = g(document), S = document.getElementById("public-route-map"), C = document.getElementById("public-route");
if (S && C) {
	let r = JSON.parse(C.textContent), h = m(r);
	{
		let m = new ve(h), g = r.Variants?.variants || [{
			id: "primary",
			name: r.Name || "Route",
			distanceMeters: r.DistanceM || 0,
			elevationGainMeters: r.ElevationGainM || 0
		}], C = r.VariantID || h.variants?.[0]?.id;
		C && h.variants?.some((e) => e.id === C) && m.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = b(m.document), Se = new ee(), T = null, E = null, D = null, Ce = !1, O = null, k = document.createElement("div");
		k.className = "public-route-playback", S.parentElement.append(k);
		let A = (0, be.createRoot)(k), we = () => T, Te = (e) => E?.show(e), Ee = (e) => {
			Ce = e;
		}, De = (e) => {
			O = e;
		}, j, M = null, N, P = document.getElementById("public-route-details"), Oe = P ? e(P, ".public-route-details__header", () => P.parentElement.getBoundingClientRect()) : void 0, F, ke = () => {}, I = null, L = null, R = !1, z = !1, B, V, H = w.segments, Ae = () => {
			if (H === w.segments && V || (V?.abort(), H = w.segments, !T || y(w))) return;
			let e = w, t = new AbortController();
			V = t, ue(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (m.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = b(m.document), H = w.segments, U.setDocument(w), G());
			}).catch(() => {});
		}, je = () => {
			if (!T) return;
			let e = x.surfaces ? n(w) : void 0, r = document.getElementById("public-route-surface-summary");
			U.setRouteAlternatives?.(ae(w, t(w, e) || [])), W(), l(e, r, { repeats: u(w) > 1 || v(w).length > 0 }), r && (r.hidden = !e);
		};
		Se.register({
			id: "retki-public",
			mount(e) {
				T = e.map, T.setLayoutProperty(le, "icon-allow-overlap", !1), T.setLayoutProperty(le, "icon-ignore-placement", !1), N = a(T, "retki-public-range"), j = a(T, "retki-public-profile-zoom"), M && j.show(M, "#0f766e");
				let t = x.crits ? _e(T) : void 0;
				t?.update(w);
				let n = (e) => (t, n) => {
					X(e), Me(`${e}:${n}`, t.startM, t.endM);
				};
				I = oe(T, "climbs", n("climbs")), L = oe(T, "descents", n("descents")), S.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					T && (B = e(T, () => d(w)));
				}), I.update(K, R), L.update(K, z), T.scrollZoom.enable(), je(), Ae();
				let r = pe(T, (e) => new i({ element: e }));
				E = r;
				let o = fe(T, () => w, () => F ?? null);
				return {
					setDocument() {
						t?.update(w), je(), Ae();
					},
					destroy() {
						O?.pause(), A.unmount(), k.remove(), ke(), Oe?.(), F?.destroy(), t?.destroy(), B?.destroy(), N?.destroy(), j?.destroy(), T = null, I?.destroy(), I = null, L?.destroy(), L = null, V?.abort(), o(), r.destroy(), E === r && (E = null), D?.remove();
					}
				};
			}
		});
		let U = he({
			sectionsVisible: x.sections,
			accessToken: S.dataset.mapboxToken,
			markerKinds: _,
			contributions: Se,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(S, w);
		U.setWaypointVisibility?.(!0), U.fitToRoute(), U.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = w.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || _.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? _.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new s().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(T);
		});
		function W() {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let r = se(x.sections ? w : {
				...w,
				sections: []
			}), i = x.surfaces ? me(t(w, n(w)) || []) : [];
			e.hidden = r.length === 0 && i.length === 0;
			let a = document.createElement("ul"), o = document.createElement("li");
			o.className = "public-route-legend__route";
			let s = document.createElement("span");
			s.className = "public-route-legend__line", s.style.background = de(w);
			let c = document.createElement("strong");
			c.textContent = ie(w), o.append(s, c), a.append(o);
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
		let G = () => {
			B?.update(), E?.show(null);
			let e = d(w);
			O?.pause(), A.render((0, ye.createElement)(ce, {
				points: e,
				getMap: we,
				onPoint: Te,
				onPlaying: Ee,
				onControls: De
			}));
			let t = v(w), n = g.find((e) => e.id === w.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((n?.distanceMeters ?? r.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? r.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), K = y(w) ? te(e) : null, I?.update(K, R), L?.update(K, z);
			let a = document.getElementById("public-route-elevation-profile");
			a && (F = c(a, e, !!y(w), (e) => {
				Ce || E?.show(e);
			}, {
				onZoomRange: (e, t) => {
					if (M = K && e ? p(K, e[0] * K.total, e[1] * K.total) : null, M ? j?.show(M, "#0f766e") : j?.clear(), t && T && K) {
						let e = M ?? p(K, 0, K.total);
						ne(T, e, {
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
				laps: u(w),
				circuitRepeats: t.length > 0,
				circuits: x.crits ? o(w) : [],
				onToggleMapClimbs: () => {
					R = !R, G();
				},
				mapClimbsVisible: R,
				onToggleClimbs: () => X(q === "climbs" ? null : "climbs"),
				climbsOpen: q === "climbs",
				onToggleMapDescents: () => {
					z = !z, G();
				},
				mapDescentsVisible: z,
				onToggleSteepDrops: () => X(q === "steepDrops" ? null : "steepDrops"),
				steepDropsOpen: q === "steepDrops",
				onToggleDescents: () => X(q === "descents" ? null : "descents"),
				descentsOpen: q === "descents",
				...x.sections && w.sections.length ? {
					onManageSections: () => X(q === "sections" ? null : "sections"),
					sectionsOpen: q === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Q();
		}, K = null, q = null, J = "", Y = () => {
			J = "", F?.clearSelection(), N?.clear();
		}, Me = (e, t, n) => {
			if (!K || !T || n <= t) return;
			T.stop(), D?.remove(), J = e;
			let r = e.startsWith("steepDrops:") ? "#b45309" : e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			F?.setSelection(t / K.total, n / K.total);
			let i = p(K, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = re(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, T.getContainer().clientWidth * .48);
			N?.show(i, r, {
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
			q = e, Y(), D?.remove(), t && T && (T.stop(), U.fitToRoute()), G(), e && re() && window.innerHeight <= 500 && S.getBoundingClientRect().top < 0 && S.scrollIntoView({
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
			} else t.textContent = `Sections (${w.sections.length})`, w.sections.forEach((e, t) => {
				let r = f(w, e.start), i = f(w, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * K.total, o = Math.max(r, i) * K.total, s = K.range(a, o), c = w.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => J === e.key ? (Y(), T?.stop(), U.fitToRoute(), Q()) : Me(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		ke = xe($[0]?.parentElement ?? null);
		let Ne = (e) => {
			let t = g.find((t) => t.id === e);
			if (!t || !h.variants?.some((t) => t.id === e)) return !1;
			O?.pause(), m.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = b(m.document), D?.remove(), Y(), U.setDocument(w), U.fitToRoute(), G(), W();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${u(w) > 1 ? ` · ${u(w)} laps` : ""}${v(w).length ? ` · ${v(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", ge(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !h.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (Ne(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || g[0].id;
			e !== w.activeVariantId && Ne(e);
		}), G(), W();
	}
}
//#endregion

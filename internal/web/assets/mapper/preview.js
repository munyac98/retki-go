import { A as e, D as t, E as n, F as r, G as i, H as a, I as o, L as s, N as c, P as l, Q as u, R as d, S as ee, U as te, a as ne, d as re, f as ie, g as f, h as p, i as ae, it as oe, l as se, n as m, p as ce, q as h, r as le, s as ue, t as de, u as g, z as fe } from "./route-renderer-Db5TdV2e.js";
import { c as _, t as pe } from "./mapper-shared-BdFc_xi_.js";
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
function me(e) {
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
var y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let x = JSON.parse(b.textContent), S = p(x);
	{
		let p = new pe(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name || "Route",
			distanceMeters: x.DistanceM || 0,
			elevationGainMeters: x.ElevationGainM || 0
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && p.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = v(p.document), T = new c(), E = null, D = null, O = null, k, A = document.getElementById("public-route-details"), he = A ? s(A, ".public-route-details__header", () => A.parentElement.getBoundingClientRect()) : void 0, j, M = () => {}, N = null, P = null, F = !1, I = !1, L, R, z = w.segments, B = () => {
			if (z === w.segments && R || (R?.abort(), z = w.segments, !E || _(w))) return;
			let e = w, t = new AbortController();
			R = t, ce(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = v(p.document), z = w.segments, H.setDocument(w), W());
			}).catch(() => {});
		}, V = () => {
			if (!E) return;
			let e = n(w), r = document.getElementById("public-route-surface-summary");
			H.setRouteAlternatives?.(ue(w, ee(w, e) || [])), t(e, r, { repeats: h(w) > 1 || u(w).length > 0 }), r && (r.hidden = !e);
		};
		T.register({
			id: "retki-public",
			mount(t) {
				E = t.map, E.setLayoutProperty(e, "icon-allow-overlap", !1), E.setLayoutProperty(e, "icon-ignore-placement", !1), k = fe(E, "retki-public-range");
				let n = o(E);
				n.update(w);
				let r = (e) => (t, n) => {
					X(e), Y(`${e}:${n}`, t.startM, t.endM);
				};
				N = g(E, "climbs", r("climbs")), P = g(E, "descents", r("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bq1QJSK4.js").then(({ mountRouteFlyover: e }) => {
					E && (L = e(E, () => f(w)));
				}), N.update(G, F), P.update(G, I), E.scrollZoom.disable(), V(), B();
				let i = ie(E, () => w, () => j ?? null);
				return {
					setDocument() {
						n.update(w), V(), B();
					},
					destroy() {
						M(), he?.(), j?.destroy(), n.destroy(), L?.destroy(), k?.destroy(), E = null, N?.destroy(), N = null, P?.destroy(), P = null, R?.abort(), i(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let H = de({
			accessToken: y.dataset.mapboxToken,
			markerKinds: m,
			contributions: T,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, w);
		H.setWaypointVisibility?.(!0), H.fitToRoute(), H.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = e.target.markerId, n = w.markers.find((e) => e.id === t);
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
			O?.remove(), O = new te().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(E);
		});
		let U = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = le(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = ne(w);
			let a = document.createElement("strong");
			a.textContent = ae(w), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, W = () => {
			L?.update(), D?.remove(), D = null;
			let e = f(w), t = u(w), n = b.find((e) => e.id === w.activeVariantId), o = document.querySelector("[data-public-route-summary]");
			t.length && o && (o.textContent = `${Number(((n?.distanceMeters ?? x.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? x.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), G = _(w) ? r(e) : null, N?.update(G, F), P?.update(G, I);
			let s = document.getElementById("public-route-elevation-profile");
			s && (j = l(s, e, !!_(w), (e) => {
				if (!e) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", D = new a({ element: t }).setLngLat([e.lng, e.lat]).addTo(E);
					}
				}
			}, {
				laps: h(w),
				circuitRepeats: t.length > 0,
				circuits: i(w),
				onToggleMapClimbs: () => {
					F = !F, W();
				},
				mapClimbsVisible: F,
				onToggleClimbs: () => X(K === "climbs" ? null : "climbs"),
				climbsOpen: K === "climbs",
				onToggleMapDescents: () => {
					I = !I, W();
				},
				mapDescentsVisible: I,
				onToggleDescents: () => X(K === "descents" ? null : "descents"),
				descentsOpen: K === "descents",
				...w.sections.length ? {
					onManageSections: () => X(K === "sections" ? null : "sections"),
					sectionsOpen: K === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Q();
		}, G = null, K = null, q = "", J = () => {
			q = "", j?.clearSelection(), k?.clear();
		}, Y = (e, t, n) => {
			if (!G || !E || n <= t) return;
			E.stop(), O?.remove(), q = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			j?.setSelection(t / G.total, n / G.total);
			let i = re(G, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = d(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, E.getContainer().clientWidth * .48);
			k?.show(i, r, {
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
			let t = !!q;
			K = e, J(), O?.remove(), t && E && (E.stop(), H.fitToRoute()), W(), e && d() && window.innerHeight <= 500 && y.getBoundingClientRect().top < 0 && y.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (K && X(null), O?.remove());
		});
		let Z = (e) => `${Number((e / 1e3).toFixed(1))} km`, Q = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !K || !G, e.hidden || !G) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (K === "climbs" || K === "descents") {
				let e = K === "descents", r = e ? "Descent" : "Climb", i = G[K];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${K}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${Z(t.startM)}–${Z(t.endM)}`,
					detail: `${Z(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${w.sections.length})`, w.sections.forEach((e, t) => {
				let r = oe(w, e.start), i = oe(w, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * G.total, o = Math.max(r, i) * G.total, s = G.range(a, o), c = w.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			r.className = "public-route-details__note", r.textContent = K === "climbs" || K === "descents" ? n.length ? "" : `No sustained ${K} detected.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(q === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => q === e.key ? (J(), E?.stop(), H.fitToRoute(), Q()) : Y(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		M = me($[0]?.parentElement ?? null);
		let ge = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !S.variants?.some((t) => t.id === e)) return !1;
			p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = v(p.document), O?.remove(), J(), H.setDocument(w), H.fitToRoute(), W(), U();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${h(w) > 1 ? ` · ${h(w)} laps` : ""}${u(w).length ? ` · ${u(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", se(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !S.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (ge(e.dataset.publicVariant)) {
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
			e !== w.activeVariantId && ge(e);
		}), W(), U();
	}
}
//#endregion

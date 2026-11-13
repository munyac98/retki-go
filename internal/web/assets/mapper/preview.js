import { A as e, B as t, D as n, E as r, F as i, H as a, I as o, M as s, N as c, P as l, S as u, W as d, Y as f, a as ee, d as te, f as ne, g as p, h as m, i as re, j as ie, l as ae, n as h, p as oe, r as se, s as ce, t as le, tt as g, u as _, z as ue } from "./route-renderer-BwqIJo67.js";
import { c as v, t as de } from "./src-BdFc_xi_.js";
//#region web/mapper/variant-tabs.ts
function fe(e) {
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
	let x = JSON.parse(b.textContent), S = m(x);
	{
		let m = new de(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name || "Route",
			distanceMeters: x.DistanceM || 0,
			elevationGainMeters: x.ElevationGainM || 0
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && m.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = {
			...m.document,
			geometryLocked: !0
		}, T = new e(), E = null, D = null, O = null, k, A = document.getElementById("public-route-details"), pe = A ? l(A, ".public-route-details__header", () => A.parentElement.getBoundingClientRect()) : void 0, j, M = () => {}, N = null, P = null, F = !1, I = !1, L, R, z = w.segments, B = () => {
			if (z === w.segments && R || (R?.abort(), z = w.segments, !E || v(w))) return;
			let e = w, t = new AbortController();
			R = t, oe(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (m.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...m.document,
					geometryLocked: !0
				}, z = w.segments, H.setDocument(w), W());
			}).catch(() => {});
		}, V = () => {
			if (!E) return;
			let e = r(w), t = document.getElementById("public-route-surface-summary");
			H.setRouteAlternatives?.(ce(w, u(w, e) || [])), n(e, t, { repeats: d(w) > 1 || f(w).length > 0 }), t && (t.hidden = !e);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map, k = o(E, "retki-public-range");
				let t = c(E);
				t.update(w);
				let n = (e) => (t, n) => {
					X(e), Y(`${e}:${n}`, t.startM, t.endM);
				};
				N = _(E, "climbs", n("climbs")), P = _(E, "descents", n("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-fdcT_L36.js").then(({ mountRouteFlyover: e }) => {
					E && (L = e(E, () => p(w)));
				}), N.update(G, F), P.update(G, I), E.scrollZoom.disable(), V(), B();
				let r = ne(E, () => w, () => j ?? null);
				return {
					setDocument() {
						t.update(w), V(), B();
					},
					destroy() {
						M(), pe?.(), j?.destroy(), t.destroy(), L?.destroy(), k?.destroy(), E = null, N?.destroy(), N = null, P?.destroy(), P = null, R?.abort(), r(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let H = le({
			accessToken: y.dataset.mapboxToken,
			markerKinds: h,
			contributions: T,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, w);
		H.setWaypointVisibility?.(!0), H.fitToRoute(), document.addEventListener("retki:print", () => {
			let e = document.getElementById("public-route-print-map"), t = !1, n = () => {
				t || (t = !0, window.print());
			};
			!E || !e ? n() : (e.onload = n, E.once("render", () => {
				try {
					e.src = E.getCanvas().toDataURL("image/png");
				} catch {
					n();
				}
			}), E.triggerRepaint(), window.setTimeout(n, 2e3));
		}), H.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let n = e.target.markerId, r = w.markers.find((e) => e.id === n);
			if (!r) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = r.label || h.values().find((e) => e.id === r.kind)?.label || "Route stop", i.append(a);
			let o = r.kind ? h.get(r.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = r.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let n = document.createElement("p");
				n.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(n);
			}
			O?.remove(), O = new t().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(i).addTo(E);
		});
		let U = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = se(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = ee(w);
			let a = document.createElement("strong");
			a.textContent = re(w), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, W = () => {
			L?.update(), D?.remove(), D = null;
			let e = p(w), t = f(w), n = b.find((e) => e.id === w.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? x.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? x.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), G = v(w) ? s(e) : null, N?.update(G, F), P?.update(G, I);
			let i = document.getElementById("public-route-elevation-profile");
			i && (j = ie(i, e, !!v(w), (e) => {
				if (!e) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", D = new ue({ element: t }).setLngLat([e.lng, e.lat]).addTo(E);
					}
				}
			}, {
				laps: d(w),
				circuitRepeats: t.length > 0,
				circuits: a(w),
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
			let a = te(G, t, n), o = document.getElementById("public-route-details"), s = o && !o.hidden ? o.getBoundingClientRect().width : 0, c = i(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, E.getContainer().clientWidth * .48);
			k?.show(a, r, {
				padding: {
					top: 48,
					bottom: c && !l && o && !o.hidden ? o.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Q();
		}, X = (e) => {
			let t = !!q;
			K = e, J(), O?.remove(), t && E && (E.stop(), H.fitToRoute()), W(), e && i() && window.innerHeight <= 500 && y.getBoundingClientRect().top < 0 && y.scrollIntoView({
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
				let r = g(w, e.start), i = g(w, e.end);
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
		M = fe($[0]?.parentElement ?? null);
		let me = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !S.variants?.some((t) => t.id === e)) return !1;
			m.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...m.document,
				geometryLocked: !0
			}, O?.remove(), J(), H.setDocument(w), H.fitToRoute(), W(), U();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${d(w) > 1 ? ` · ${d(w)} laps` : ""}${f(w).length ? ` · ${f(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", ae(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
			if (me(e.dataset.publicVariant)) {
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
			e !== w.activeVariantId && me(e);
		}), W(), U();
	}
}
//#endregion

import { $ as e, A as t, D as n, E as r, G as i, M as a, P as o, Q as s, S as c, X as l, Y as u, Z as d, a as f, d as ee, f as p, g as m, h, i as te, j as ne, k as re, l as ie, n as g, p as ae, r as oe, s as se, t as ce, u as _, z as v } from "./route-renderer-BDi3iNoy.js";
import { c as y, t as le } from "./src-D8jfUQyg.js";
//#region web/mapper/variant-tabs.ts
function ue(e) {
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
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = h(S);
	{
		let h = new le(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name,
			distanceMeters: S.DistanceM,
			elevationGainMeters: S.ElevationGainM
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && h.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = {
			...h.document,
			geometryLocked: !0
		}, de = new re(), E = null, D = null, O = null, k = document.getElementById("public-route-details"), fe = k ? s(k, ".public-route-details__header", () => k.parentElement.getBoundingClientRect()) : void 0, A, j = () => {}, M = null, N = null, P = !1, F = !1, I, L, R = T.segments, z = () => {
			if (R === T.segments && L || (L?.abort(), R = T.segments, !E || y(T))) return;
			let e = T, t = new AbortController();
			L = t, ae(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (h.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = {
					...h.document,
					geometryLocked: !0
				}, R = T.segments, V.setDocument(T), U());
			}).catch(() => {});
		}, B = () => {
			if (!E) return;
			let e = x.find((e) => e.id === T.activeVariantId), t = r(T) || e?.path?.annotations?.surface, i = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(se(T, c(T, t) || [])), n(t, i, { repeats: o(T) > 1 || v(T).length > 0 }), i && (i.hidden = !t);
		};
		de.register({
			id: "retki-public",
			mount(e) {
				E = e.map;
				let t = a(E);
				t.update(T);
				let n = (e) => (t, n) => {
					X(e), Y(`${e}:${n}`, t.startM, t.endM);
				};
				M = _(E, "climbs", n("climbs")), N = _(E, "descents", n("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-DcujBTDv.js").then(({ mountRouteFlyover: e }) => {
					E && (I = e(E, () => m(T)));
				}), M.update(W, P), N.update(W, F), E.scrollZoom.disable(), B(), z();
				let r = p(E, () => T, () => A ?? null);
				return {
					setDocument() {
						t.update(T), B(), z();
					},
					destroy() {
						j(), fe?.(), A?.destroy(), t.destroy(), I?.destroy(), E = null, M?.destroy(), M = null, N?.destroy(), N = null, L?.abort(), r(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let V = ce({
			accessToken: b.dataset.mapboxToken,
			markerKinds: g,
			contributions: de,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, T);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = e.target.markerId, n = T.markers.find((e) => e.id === t);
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
			O?.remove(), O = new d().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(E);
		});
		let H = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = oe(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = f(T);
			let a = document.createElement("strong");
			a.textContent = te(T), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), D?.remove(), D = null;
			let e = m(T), n = v(T), r = x.find((e) => e.id === T.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			n.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? S.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = y(T) ? ne(e) : null, M?.update(W, P), N?.update(W, F);
			let a = document.getElementById("public-route-elevation-profile");
			a && (A = t(a, e, !!y(T), (e) => {
				if (!e) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", D = new l({ element: t }).setLngLat([e.lng, e.lat]).addTo(E);
					}
				}
			}, {
				laps: o(T),
				circuitRepeats: n.length > 0,
				onToggleMapClimbs: () => {
					P = !P, U();
				},
				mapClimbsVisible: P,
				onToggleClimbs: () => X(G === "climbs" ? null : "climbs"),
				climbsOpen: G === "climbs",
				onToggleMapDescents: () => {
					F = !F, U();
				},
				mapDescentsVisible: F,
				onToggleDescents: () => X(G === "descents" ? null : "descents"),
				descentsOpen: G === "descents",
				...T.sections.length ? {
					onManageSections: () => X(G === "sections" ? null : "sections"),
					sectionsOpen: G === "sections",
					sectionCount: T.sections.length
				} : {}
			})), Q();
		}, W = null, G = null, K = "", q = "retki-public-range", J = () => {
			K = "", A?.clearSelection(), E?.getLayer(q) && E.removeLayer(q), E?.getSource(q) && E.removeSource(q);
		}, Y = (t, n, r) => {
			if (!W || !E || r <= n) return;
			E.stop(), O?.remove(), K = t;
			let i = t.startsWith("descents:") ? "#2563eb" : t.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(n / W.total, r / W.total);
			let a = ee(W, n, r), o = {
				type: "FeatureCollection",
				features: [{
					type: "Feature",
					properties: {},
					geometry: {
						type: "LineString",
						coordinates: a
					}
				}]
			};
			E.getSource(q) ? E.getSource(q).setData(o) : (E.addSource(q, {
				type: "geojson",
				data: o
			}), E.addLayer({
				id: q,
				type: "line",
				source: q,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": i,
					"line-width": 14,
					"line-opacity": .45
				}
			})), E.setPaintProperty(q, "line-color", i);
			let s = new u();
			for (let e of a) s.extend(e);
			let c = document.getElementById("public-route-details"), l = c && !c.hidden ? c.getBoundingClientRect().width : 0, d = e(), f = d && window.innerWidth > window.innerHeight && window.innerHeight <= 500, p = d && !f ? 40 : Math.min(l + 80, E.getContainer().clientWidth * .48);
			E.fitBounds(s, {
				padding: {
					top: 48,
					bottom: d && !f && c && !c.hidden ? c.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, p)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Q();
		}, X = (t) => {
			let n = !!K;
			G = t, J(), O?.remove(), n && E && (E.stop(), V.fitToRoute()), U(), t && e() && window.innerHeight <= 500 && b.getBoundingClientRect().top < 0 && b.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (G && X(null), O?.remove());
		});
		let Z = (e) => `${Number((e / 1e3).toFixed(1))} km`, Q = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !G || !W, e.hidden || !W) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (G === "climbs" || G === "descents") {
				let e = G === "descents", r = e ? "Descent" : "Climb", i = W[G];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${G}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${Z(t.startM)}–${Z(t.endM)}`,
					detail: `${Z(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${T.sections.length})`, T.sections.forEach((e, t) => {
				let r = i(T, e.start), a = i(T, e.end);
				if (r === void 0 || a === void 0) return;
				let o = Math.min(r, a) * W.total, s = Math.max(r, a) * W.total, c = W.range(o, s), l = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${Z(o)}–${Z(s)}`,
					detail: [
						l && l !== e.name ? l : "",
						Z(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = G === "climbs" || G === "descents" ? n.length ? "" : `No sustained ${G} detected.` : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(K === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => K === e.key ? (J(), E?.stop(), V.fitToRoute(), Q()) : Y(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => X(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.tabIndex = 0, s.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), Q(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), s.append(t, c, o);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [a] : []), e.replaceChildren(s, u);
		}, $ = [...document.querySelectorAll("[data-public-variant]")];
		j = ue($[0]?.parentElement ?? null);
		let pe = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			h.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = {
				...h.document,
				geometryLocked: !0
			}, O?.remove(), J(), V.setDocument(T), V.fitToRoute(), U(), H();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${o(T) > 1 ? ` · ${o(T)} laps` : ""}${v(T).length ? ` · ${v(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", ie(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !C.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (pe(e.dataset.publicVariant)) {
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
			e !== T.activeVariantId && pe(e);
		}), U(), H();
	}
}
//#endregion

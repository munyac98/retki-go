import { G as e, M as t, P as n, _ as r, a as i, c as a, d as o, f as s, g as c, j as l, k as u, m as ee, o as d, p as te, r as f, s as p, t as m, u as h, w as g, z as _ } from "./route-renderer-BMSdYARy.js";
import { c as v, t as ne } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let x = JSON.parse(b.textContent), S = c(x);
	{
		let c = new ne(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name,
			distanceMeters: x.DistanceM,
			elevationGainMeters: x.ElevationGainM
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && c.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = {
			...c.document,
			geometryLocked: !0
		}, T = new l(), E = null, D = null, O = null, k = null, A = null, j = null, M = !1, N = !1, P = window.RetkiRouteVisuals, F, I, L = w.segments, R = () => {
			if (L === w.segments && I || (I?.abort(), L = w.segments, !E || v(w))) return;
			let e = w, t = new AbortController();
			I = t, ee(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (c.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...c.document,
					geometryLocked: !0
				}, L = w.segments, B.setDocument(w), H());
			}).catch(() => {});
		}, z = () => {
			if (!E) return;
			let e = b.find((e) => e.id === w.activeVariantId), t = u(w) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(f(w, g(w, t) || [])), P.renderSurfaceSummary(t, r, { repeats: n(w) > 1 || _(w).length > 0 }), r && (r.hidden = !t);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map;
				let n = t(E);
				n.update(w);
				let i = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				A = o(E, "climbs", i("climbs")), j = o(E, "descents", i("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					E && (F = e(E, () => r(w)));
				}), A.update(U, M), j.update(U, N), E.scrollZoom.disable(), z(), R();
				let a = te(E, () => w, () => k);
				return {
					setDocument() {
						n.update(w), z(), R();
					},
					destroy() {
						n.destroy(), F?.destroy(), E = null, A?.destroy(), A = null, j?.destroy(), j = null, I?.abort(), a(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let B = m({
			accessToken: y.dataset.mapboxToken,
			markerKinds: i,
			contributions: T,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, w);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = w.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || i.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			let a = t.kind ? i.get(t.kind) : void 0;
			for (let e of a?.fields || []) {
				let r = t.data?.[e.key];
				if (r === void 0 || r === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === r)?.label || String(r)}`, n.append(i);
			}
			O?.remove(), O = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(E);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = d(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = a(w);
			let o = document.createElement("strong");
			o.textContent = p(w), r.append(i, o), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), D?.remove(), D = null;
			let e = r(w), t = _(w), i = b.find((e) => e.id === w.activeVariantId), a = document.querySelector("[data-public-route-summary]");
			t.length && a && (a.textContent = `${Number(((i?.distanceMeters ?? x.DistanceM) / 1e3).toFixed(1))} km · ${i?.elevationGainMeters ?? x.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = v(w) ? P.analyzeElevation(e) : null, A?.update(U, M), j?.update(U, N);
			let o = document.getElementById("public-route-elevation-profile");
			o && (k = P.renderElevationProfile(o, e, !!v(w), (e) => {
				if (!e) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", D = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(E);
					}
				}
			}, {
				laps: n(w),
				circuitRepeats: t.length > 0,
				onToggleMapClimbs: () => {
					M = !M, H();
				},
				mapClimbsVisible: M,
				onToggleClimbs: () => Y(W === "climbs" ? null : "climbs"),
				climbsOpen: W === "climbs",
				onToggleMapDescents: () => {
					N = !N, H();
				},
				mapDescentsVisible: N,
				onToggleDescents: () => Y(W === "descents" ? null : "descents"),
				descentsOpen: W === "descents",
				...w.sections.length ? {
					onManageSections: () => Y(W === "sections" ? null : "sections"),
					sectionsOpen: W === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Z();
		}, U = null, W = null, G = "", K = "retki-public-range", q = () => {
			G = "", k?.setSelection(NaN, NaN), E?.getLayer(K) && E.removeLayer(K), E?.getSource(K) && E.removeSource(K);
		}, J = (e, t, n) => {
			if (!U || !E || n <= t) return;
			E.stop(), O?.remove(), G = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			k?.setSelection(t / U.total, n / U.total);
			let i = s(U, t, n), a = {
				type: "FeatureCollection",
				features: [{
					type: "Feature",
					properties: {},
					geometry: {
						type: "LineString",
						coordinates: i
					}
				}]
			};
			E.getSource(K) ? E.getSource(K).setData(a) : (E.addSource(K, {
				type: "geojson",
				data: a
			}), E.addLayer({
				id: K,
				type: "line",
				source: K,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": r,
					"line-width": 14,
					"line-opacity": .45
				}
			})), E.setPaintProperty(K, "line-color", r);
			let o = new window.mapboxgl.LngLatBounds();
			for (let e of i) o.extend(e);
			let c = document.getElementById("public-route-details"), l = c && !c.hidden ? c.getBoundingClientRect().width : 0, u = Math.min(l + 80, E.getContainer().clientWidth * .48);
			E.fitBounds(o, {
				padding: {
					top: 48,
					bottom: 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!G;
			W = e, q(), O?.remove(), t && E && (E.stop(), B.fitToRoute()), H();
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (W && Y(null), O?.remove());
		});
		let X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
			let t = document.getElementById("public-route-details");
			if (!t) return;
			if (t.hidden = !W || !U, t.hidden || !U) {
				t.replaceChildren();
				return;
			}
			let n = document.createElement("h3"), r = [];
			if (W === "climbs" || W === "descents") {
				let e = W === "descents", t = e ? "Descent" : "Climb", i = U[W];
				n.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((n, i) => r.push({
					key: `${W}:${i}`,
					title: `${t} ${i + 1}`,
					meta: `${X(n.startM)}–${X(n.endM)}`,
					detail: `${X(n.distanceM)} · ${Math.round(e ? n.lossM : n.gainM)} m ${e ? "drop" : "rise"} · ${Number(n.grade.toFixed(1))}% average · ~${Number(n.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: n.startM,
					endM: n.endM
				}));
			} else n.textContent = `Sections (${w.sections.length})`, w.sections.forEach((t, n) => {
				let i = e(w, t.start), a = e(w, t.end);
				if (i === void 0 || a === void 0) return;
				let o = Math.min(i, a) * U.total, s = Math.max(i, a) * U.total, c = U.range(o, s), l = w.annotationTypes.find(({ id: e }) => e === t.annotationTypeId)?.label;
				r.push({
					key: `section:${t.id}`,
					title: t.name || l || `Section ${n + 1}`,
					meta: `${X(o)}–${X(s)}`,
					detail: [
						l && l !== t.name ? l : "",
						X(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
				});
			});
			let i = document.createElement("p");
			i.className = "public-route-details__note", i.textContent = W === "climbs" || W === "descents" ? r.length ? "" : `No sustained ${W} detected.` : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of r) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(G === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => G === e.key ? (q(), E?.stop(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Y(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.append(n, o), t.replaceChildren(s, ...i.textContent ? [i] : [], ...r.length ? [a] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !S.variants?.some((t) => t.id === e)) return !1;
			c.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...c.document,
				geometryLocked: !0
			}, O?.remove(), q(), B.setDocument(w), B.fitToRoute(), H(), V();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${n(w) > 1 ? ` · ${n(w)} laps` : ""}${_(w).length ? ` · ${_(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", h(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of Q) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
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
			let e = new URL(location.href).searchParams.get("variant") || b[0].id;
			e !== w.activeVariantId && $(e);
		}), H(), V();
	}
}
//#endregion

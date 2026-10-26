import { A as e, C as t, N as n, O as r, R as i, W as a, a as o, c as s, d as c, f as l, g as u, h as d, j as ee, m as f, o as te, p as ne, r as p, s as m, t as h, u as g } from "./route-renderer-BzStS-dT.js";
import { c as _, t as v } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let x = JSON.parse(b.textContent), S = d(x);
	{
		let d = new v(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name,
			distanceMeters: x.DistanceM,
			elevationGainMeters: x.ElevationGainM
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && d.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = {
			...d.document,
			geometryLocked: !0
		}, T = new e(), E = null, D = null, O = null, k = null, A = null, j = null, M = !1, N = !1, P = window.RetkiRouteVisuals, F, I, L = w.segments, R = () => {
			if (L === w.segments && I || (I?.abort(), L = w.segments, !E || _(w))) return;
			let e = w, t = new AbortController();
			I = t, f(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (d.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...d.document,
					geometryLocked: !0
				}, L = w.segments, B.setDocument(w), H());
			}).catch(() => {});
		}, z = () => {
			if (!E) return;
			let e = b.find((e) => e.id === w.activeVariantId), a = r(w) || e?.path?.annotations?.surface, o = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(p(w, t(w, a) || [])), P.renderSurfaceSummary(a, o, { repeats: n(w) > 1 || i(w).length > 0 }), o && (o.hidden = !a);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map;
				let t = ee(E);
				t.update(w);
				let n = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				A = c(E, "climbs", n("climbs")), j = c(E, "descents", n("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					E && (F = e(E, () => u(w)));
				}), A.update(U, M), j.update(U, N), E.scrollZoom.disable(), z(), R();
				let r = ne(E, () => w, () => k);
				return {
					setDocument() {
						t.update(w), z(), R();
					},
					destroy() {
						t.destroy(), F?.destroy(), E = null, A?.destroy(), A = null, j?.destroy(), j = null, I?.abort(), r(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let B = h({
			accessToken: y.dataset.mapboxToken,
			markerKinds: o,
			contributions: T,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, w);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = w.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || o.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			let i = t.kind ? o.get(t.kind) : void 0;
			for (let e of i?.fields || []) {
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
			let t = te(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = s(w);
			let a = document.createElement("strong");
			a.textContent = m(w), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), D?.remove(), D = null;
			let e = u(w), t = i(w), r = b.find((e) => e.id === w.activeVariantId), a = document.querySelector("[data-public-route-summary]");
			t.length && a && (a.textContent = `${Number(((r?.distanceMeters ?? x.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? x.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = _(w) ? P.analyzeElevation(e) : null, A?.update(U, M), j?.update(U, N);
			let o = document.getElementById("public-route-elevation-profile");
			o && (k = P.renderElevationProfile(o, e, !!_(w), (e) => {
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
			let i = l(U, t, n), a = {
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
			let s = document.getElementById("public-route-details"), c = s && !s.hidden ? s.getBoundingClientRect().width : 0, u = Math.min(c + 80, E.getContainer().clientWidth * .48);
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
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !W || !U, e.hidden || !U) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (W === "climbs" || W === "descents") {
				let e = W === "descents", r = e ? "Descent" : "Climb", i = U[W];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${W}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${X(t.startM)}–${X(t.endM)}`,
					detail: `${X(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${w.sections.length})`, w.sections.forEach((e, t) => {
				let r = a(w, e.start), i = a(w, e.end);
				if (r === void 0 || i === void 0) return;
				let o = Math.min(r, i) * U.total, s = Math.max(r, i) * U.total, c = U.range(o, s), l = w.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${X(o)}–${X(s)}`,
					detail: [
						l && l !== e.name ? l : "",
						X(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = W === "climbs" || W === "descents" ? n.length ? "" : `No sustained ${W} detected.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(G === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => G === e.key ? (q(), E?.stop(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Y(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.append(t, o), e.replaceChildren(s, ...r.textContent ? [r] : [], ...n.length ? [i] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !S.variants?.some((t) => t.id === e)) return !1;
			d.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...d.document,
				geometryLocked: !0
			}, O?.remove(), q(), B.setDocument(w), B.fitToRoute(), H(), V();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${n(w) > 1 ? ` · ${n(w)} laps` : ""}${i(w).length ? ` · ${i(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, a = `${t.elevationGainMeters} m`;
			for (let [e, n] of [
				["[data-public-route-name]", g(t.name)],
				["[data-public-route-summary]", `${r} · ${a} climbing`],
				["[data-public-distance]", r],
				["[data-public-climbing]", a]
			]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of Q) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let o = document.querySelector("[data-public-gpx]");
			if (o) {
				let t = new URL(o.href);
				t.searchParams.set("variant", e), o.href = t.href;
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

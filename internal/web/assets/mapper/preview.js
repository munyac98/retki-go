import { A as e, E as t, S as n, a as r, c as i, d as a, f as o, l as s, m as c, o as l, p as u, r as d, s as f, t as p, u as m, w as h, y as g } from "./route-renderer-DVuyTgEQ.js";
import { c as _, t as v } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let x = JSON.parse(b.textContent), S = u(x);
	{
		let u = new v(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name,
			distanceMeters: x.DistanceM,
			elevationGainMeters: x.ElevationGainM
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && u.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = {
			...u.document,
			geometryLocked: !0
		}, T = new h(), E = null, D = null, O = null, k = null, A = null, j = null, M = !1, N = !1, P = window.RetkiRouteVisuals, F, I, L = w.segments, R = () => {
			if (L === w.segments && I || (I?.abort(), L = w.segments, !E || _(w))) return;
			let e = w, t = new AbortController();
			I = t, o(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (u.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...u.document,
					geometryLocked: !0
				}, L = w.segments, B.setDocument(w), H());
			}).catch(() => {});
		}, z = () => {
			if (!E) return;
			let e = b.find((e) => e.id === w.activeVariantId), t = n(w) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(d(w, g(w, t) || [])), P.renderSurfaceSummary(t, r), r && (r.hidden = !t);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map, A = s(E, "climbs"), j = s(E, "descents"), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					E && (F = e(E, () => c(w)));
				}), A.update(U, M), j.update(U, N), E.scrollZoom.disable(), z(), R();
				let t = a(E, () => w, () => k);
				return {
					setDocument() {
						z(), R();
					},
					destroy() {
						F?.destroy(), E = null, A?.destroy(), A = null, j?.destroy(), j = null, I?.abort(), t(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let B = p({
			accessToken: y.dataset.mapboxToken,
			markerKinds: r,
			contributions: T
		}).mount(y, w);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = w.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), i = document.createElement("strong");
			i.textContent = t.label || r.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(i);
			let a = t.kind ? r.get(t.kind) : void 0;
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
			let t = l(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let a = document.createElement("span");
			a.className = "public-route-legend__line", a.style.background = i(w);
			let o = document.createElement("strong");
			o.textContent = f(w), r.append(a, o), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), D?.remove(), D = null;
			let e = c(w);
			U = _(w) ? P.analyzeElevation(e) : null, A?.update(U, M), j?.update(U, N);
			let n = document.getElementById("public-route-elevation-profile");
			n && (k = P.renderElevationProfile(n, e, !!_(w), (e) => {
				if (!e) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", D = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(E);
					}
				}
			}, {
				laps: t(w),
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
			G = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			k?.setSelection(t / U.total, n / U.total);
			let i = m(U, t, n), a = {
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
			E.fitBounds(o, {
				padding: 48,
				maxZoom: 15,
				duration: 400
			}), Z();
		}, Y = (e) => {
			W = e, q(), H();
		}, X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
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
					detail: `${X(n.distanceM)} · ${Math.round(e ? n.lossM : n.gainM)} m ${e ? "drop" : "rise"} · ${n.grade.toFixed(1)}% average`,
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
			i.className = "public-route-details__note", i.textContent = W === "climbs" || W === "descents" ? r.length ? "At least 1 km long and 3% average grade. Select one to inspect it." : `No ${W} meet these minimums.` : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of r) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(G === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => G === e.key ? (q(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			t.replaceChildren(n, i, ...r.length ? [a] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let n = b.find((t) => t.id === e);
			if (!n || !S.variants?.some((t) => t.id === e)) return !1;
			u.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...u.document,
				geometryLocked: !0
			}, O?.remove(), q(), B.setDocument(w), B.fitToRoute(), H(), V();
			let r = `${(n.distanceMeters / 1e3).toFixed(1)} km${t(w) > 1 ? ` · ${t(w)} laps` : ""}`, i = `${n.elevationGainMeters} m`;
			for (let [e, t] of [
				["[data-public-route-name]", n.name],
				["[data-public-route-summary]", `${r} · ${i} climbing`],
				["[data-public-distance]", r],
				["[data-public-climbing]", i]
			]) {
				let n = document.querySelector(e);
				n && (n.textContent = t);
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

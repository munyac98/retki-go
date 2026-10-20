import { A as e, E as t, S as n, a as r, c as i, d as a, f as o, l as s, m as c, o as l, p as u, r as d, s as f, t as p, u as m, w as h, y as g } from "./route-renderer-CwCc7Fhc.js";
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
		}, T = new h(), E = null, D = null, O = null, k = null, A = null, j = !1, M = window.RetkiRouteVisuals, N, P, F = w.segments, I = () => {
			if (F === w.segments && P || (P?.abort(), F = w.segments, !E || _(w))) return;
			let e = w, t = new AbortController();
			P = t, o(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (u.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...u.document,
					geometryLocked: !0
				}, F = w.segments, R.setDocument(w), B());
			}).catch(() => {});
		}, L = () => {
			if (!E) return;
			let e = b.find((e) => e.id === w.activeVariantId), t = n(w) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			R.setRouteAlternatives?.(d(w, g(w, t) || [])), M.renderSurfaceSummary(t, r), r && (r.hidden = !t);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map, A = s(E), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					E && (N = e(E, () => c(w)));
				}), A.update(V, j), E.scrollZoom.disable(), L(), I();
				let t = a(E, () => w, () => k);
				return {
					setDocument() {
						L(), I();
					},
					destroy() {
						N?.destroy(), E = null, A?.destroy(), A = null, P?.abort(), t(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let R = p({
			accessToken: y.dataset.mapboxToken,
			markerKinds: r,
			contributions: T
		}).mount(y, w);
		R.setWaypointVisibility?.(!0), R.fitToRoute(), R.subscribe((e) => {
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
		let z = () => {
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
		}, B = () => {
			N?.update(), D?.remove(), D = null;
			let e = c(w);
			V = _(w) ? M.analyzeElevation(e) : null, A?.update(V, j);
			let n = document.getElementById("public-route-elevation-profile");
			n && (k = M.renderElevationProfile(n, e, !!_(w), (e) => {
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
					j = !j, B();
				},
				mapClimbsVisible: j,
				onToggleClimbs: () => q(H === "climbs" ? null : "climbs"),
				climbsOpen: H === "climbs",
				...w.sections.length ? {
					onManageSections: () => q(H === "sections" ? null : "sections"),
					sectionsOpen: H === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Y();
		}, V = null, H = null, U = "", W = "retki-public-range", G = () => {
			U = "", k?.setSelection(NaN, NaN), E?.getLayer(W) && E.removeLayer(W), E?.getSource(W) && E.removeSource(W);
		}, K = (e, t, n) => {
			if (!V || !E || n <= t) return;
			U = e, k?.setSelection(t / V.total, n / V.total);
			let r = m(V, t, n), i = {
				type: "FeatureCollection",
				features: [{
					type: "Feature",
					properties: {},
					geometry: {
						type: "LineString",
						coordinates: r
					}
				}]
			};
			E.getSource(W) ? E.getSource(W).setData(i) : (E.addSource(W, {
				type: "geojson",
				data: i
			}), E.addLayer({
				id: W,
				type: "line",
				source: W,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": "#0f766e",
					"line-width": 14,
					"line-opacity": .45
				}
			}));
			let a = new window.mapboxgl.LngLatBounds();
			for (let e of r) a.extend(e);
			E.fitBounds(a, {
				padding: 48,
				maxZoom: 15,
				duration: 400
			}), Y();
		}, q = (e) => {
			H = e, G(), B();
		}, J = (e) => `${Number((e / 1e3).toFixed(1))} km`, Y = () => {
			let t = document.getElementById("public-route-details");
			if (!t) return;
			if (t.hidden = !H || !V, t.hidden || !V) {
				t.replaceChildren();
				return;
			}
			let n = document.createElement("h3"), r = [];
			H === "climbs" ? (n.textContent = `Climbs (${V.climbs.length})`, V.climbs.slice(0, 20).forEach((e, t) => r.push({
				key: `climb:${t}`,
				title: `Climb ${t + 1}`,
				meta: `${J(e.startM)}–${J(e.endM)}`,
				detail: `${J(e.distanceM)} · ${Math.round(e.gainM)} m rise · ${e.grade.toFixed(1)}% average`,
				startM: e.startM,
				endM: e.endM
			}))) : (n.textContent = `Sections (${w.sections.length})`, w.sections.forEach((t, n) => {
				let i = e(w, t.start), a = e(w, t.end);
				if (i === void 0 || a === void 0) return;
				let o = Math.min(i, a) * V.total, s = Math.max(i, a) * V.total, c = V.range(o, s), l = w.annotationTypes.find(({ id: e }) => e === t.annotationTypeId)?.label;
				r.push({
					key: `section:${t.id}`,
					title: t.name || l || `Section ${n + 1}`,
					meta: `${J(o)}–${J(s)}`,
					detail: [
						l && l !== t.name ? l : "",
						J(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
				});
			}));
			let i = document.createElement("p");
			i.className = "public-route-details__note", i.textContent = H === "climbs" ? r.length ? "Estimated from elevation: at least 1 km long and 3% average grade. Brief flatter sections and small dips stay within a climb." : "No sustained climbs on this route. Short ramps can still be steep." : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of r) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(U === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => U === e.key ? (G(), R.fitToRoute(), Y()) : K(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			t.replaceChildren(n, i, ...r.length ? [a] : []);
		}, X = [...document.querySelectorAll("[data-public-variant]")], Z = (e) => {
			let n = b.find((t) => t.id === e);
			if (!n || !S.variants?.some((t) => t.id === e)) return !1;
			u.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...u.document,
				geometryLocked: !0
			}, O?.remove(), G(), R.setDocument(w), R.fitToRoute(), B(), z();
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
			for (let t of X) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let a = document.querySelector("[data-public-gpx]");
			if (a) {
				let t = new URL(a.href);
				t.searchParams.set("variant", e), a.href = t.href;
			}
			return !0;
		};
		for (let e of X) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !S.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (Z(e.dataset.publicVariant)) {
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
			e !== w.activeVariantId && Z(e);
		}), B(), z();
	}
}
//#endregion

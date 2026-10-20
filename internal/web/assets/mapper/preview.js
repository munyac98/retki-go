import { F as e, O as t, S as n, T as r, a as i, c as a, d as o, f as s, l as c, m as l, o as u, p as d, r as f, s as p, t as m, u as h, y as g, z as _ } from "./route-renderer-BGL_eEp8.js";
//#region web/mapper/preview.ts
var v = document.getElementById("public-route-map"), y = document.getElementById("public-route");
if (v && y) {
	let b = JSON.parse(y.textContent), x = d(b);
	{
		let d = new t(x), y = b.Variants?.variants || [{
			id: "primary",
			name: b.Name,
			distanceMeters: b.DistanceM,
			elevationGainMeters: b.ElevationGainM
		}], S = b.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && d.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = {
			...d.document,
			geometryLocked: !0
		}, w = new _(), T = null, E = null, D = null, O = null, k = null, A = !1, j = window.RetkiRouteVisuals, M, N = C.segments, P = () => {
			if (N === C.segments && M || (M?.abort(), N = C.segments, !T || e(C))) return;
			let t = C, n = new AbortController();
			M = n, s(T, t, n.signal).then((e) => {
				e && !n.signal.aborted && C === t && (d.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), C = {
					...d.document,
					geometryLocked: !0
				}, N = C.segments, I.setDocument(C), R());
			}).catch(() => {});
		}, F = () => {
			if (!T) return;
			let e = y.find((e) => e.id === C.activeVariantId), t = n(C) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			I.setRouteAlternatives?.(f(C, g(C, t) || [])), j.renderSurfaceSummary(t, r), r && (r.hidden = !t);
		};
		w.register({
			id: "retki-public",
			mount(e) {
				T = e.map, k = c(T), k.update(z, A), T.scrollZoom.disable(), F(), P();
				let t = o(T, () => C, () => O);
				return {
					setDocument() {
						F(), P();
					},
					destroy() {
						k?.destroy(), k = null, M?.abort(), t(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let I = m({
			accessToken: v.dataset.mapboxToken,
			markerKinds: i,
			contributions: w
		}).mount(v, C);
		I.setWaypointVisibility?.(!0), I.fitToRoute(), I.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = C.markers.find((t) => t.id === e.target.markerId);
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
			D?.remove(), D = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(T);
		});
		let L = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = u(C);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = a(C);
			let o = document.createElement("strong");
			o.textContent = p(C), r.append(i, o), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, R = () => {
			E?.remove(), E = null;
			let t = l(C);
			z = e(C) ? j.analyzeElevation(t) : null, k?.update(z, A);
			let n = document.getElementById("public-route-elevation-profile");
			n && (O = j.renderElevationProfile(n, t, !!e(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				onToggleMapClimbs: () => {
					A = !A, R();
				},
				mapClimbsVisible: A,
				onToggleClimbs: () => G(B === "climbs" ? null : "climbs"),
				climbsOpen: B === "climbs",
				...C.sections.length ? {
					onManageSections: () => G(B === "sections" ? null : "sections"),
					sectionsOpen: B === "sections",
					sectionCount: C.sections.length
				} : {}
			})), q();
		}, z = null, B = null, V = "", H = "retki-public-range", U = () => {
			V = "", O?.setSelection(NaN, NaN), T?.getLayer(H) && T.removeLayer(H), T?.getSource(H) && T.removeSource(H);
		}, W = (e, t, n) => {
			if (!z || !T || n <= t) return;
			V = e, O?.setSelection(t / z.total, n / z.total);
			let r = h(z, t, n), i = {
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
			T.getSource(H) ? T.getSource(H).setData(i) : (T.addSource(H, {
				type: "geojson",
				data: i
			}), T.addLayer({
				id: H,
				type: "line",
				source: H,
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
			T.fitBounds(a, {
				padding: 48,
				maxZoom: 15,
				duration: 400
			}), q();
		}, G = (e) => {
			B = e, U(), R();
		}, K = (e) => `${Number((e / 1e3).toFixed(1))} km`, q = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !B || !z, e.hidden || !z) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			B === "climbs" ? (t.textContent = `Climbs (${z.climbs.length})`, z.climbs.slice(0, 20).forEach((e, t) => n.push({
				key: `climb:${t}`,
				title: `Climb ${t + 1}`,
				meta: `${K(e.startM)}–${K(e.endM)}`,
				detail: `${K(e.distanceM)} · ${Math.round(e.gainM)} m rise · ${e.grade.toFixed(1)}% average`,
				startM: e.startM,
				endM: e.endM
			}))) : (t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let i = r(C, e.start), a = r(C, e.end);
				if (i === void 0 || a === void 0) return;
				let o = Math.min(i, a) * z.total, s = Math.max(i, a) * z.total, c = z.range(o, s), l = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${K(o)}–${K(s)}`,
					detail: [
						l && l !== e.name ? l : "",
						K(s - o),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: o,
					endM: s
				});
			}));
			let i = document.createElement("p");
			i.className = "public-route-details__note", i.textContent = B === "climbs" ? n.length ? "Estimated from elevation: at least 250 m long, 15 m of rise and 2% average grade. Brief flatter sections and small dips stay within a climb." : "No sustained climbs on this route. Short ramps can still be steep." : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(V === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => V === e.key ? (U(), I.fitToRoute(), q()) : W(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			e.replaceChildren(t, i, ...n.length ? [a] : []);
		}, J = [...document.querySelectorAll("[data-public-variant]")], Y = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !x.variants?.some((t) => t.id === e)) return !1;
			d.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = {
				...d.document,
				geometryLocked: !0
			}, D?.remove(), U(), I.setDocument(C), I.fitToRoute(), R(), L();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [
				["[data-public-route-name]", t.name],
				["[data-public-route-summary]", `${n} · ${r} climbing`],
				["[data-public-distance]", n],
				["[data-public-climbing]", r]
			]) {
				let t = document.querySelector(e);
				t && (t.textContent = i);
			}
			for (let t of J) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of J) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !x.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (Y(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || y[0].id;
			e !== C.activeVariantId && Y(e);
		}), R(), L();
	}
}
//#endregion

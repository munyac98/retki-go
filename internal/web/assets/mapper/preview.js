import { D as e, P as t, R as n, a as r, c as i, d as a, f as o, l as s, o as c, p as l, r as u, s as d, t as f, u as p, v as m, w as h, x as g } from "./route-renderer-u7_VF1Ws.js";
//#region web/mapper/preview.ts
var _ = document.getElementById("public-route-map"), v = document.getElementById("public-route");
if (_ && v) {
	let y = JSON.parse(v.textContent), b = o(y);
	{
		let o = new e(b), v = y.Variants?.variants || [{
			id: "primary",
			name: y.Name,
			distanceMeters: y.DistanceM,
			elevationGainMeters: y.ElevationGainM
		}], x = y.VariantID || b.variants?.[0]?.id;
		x && b.variants?.some((e) => e.id === x) && o.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let S = {
			...o.document,
			geometryLocked: !0
		}, C = new n(), w = null, T = null, E = null, D = null, O = window.RetkiRouteVisuals, k, A = S.segments, j = () => {
			if (A === S.segments && k || (k?.abort(), A = S.segments, !w || t(S))) return;
			let e = S, n = new AbortController();
			k = n, a(w, e, n.signal).then((t) => {
				t && !n.signal.aborted && S === e && (o.execute({
					type: "segments.replace",
					segments: t
				}, { history: "ignore" }), S = {
					...o.document,
					geometryLocked: !0
				}, A = S.segments, N.setDocument(S), F());
			}).catch(() => {});
		}, M = () => {
			if (!w) return;
			let e = v.find((e) => e.id === S.activeVariantId), t = g(S) || e?.path?.annotations?.surface, n = document.getElementById("public-route-surface-summary");
			N.setRouteAlternatives?.(u(S, m(S, t) || [])), O.renderSurfaceSummary(t, n), n && (n.hidden = !t);
		};
		C.register({
			id: "retki-public",
			mount(e) {
				w = e.map, w.scrollZoom.disable(), M(), j();
				let t = p(w, () => S, () => D);
				return {
					setDocument() {
						M(), j();
					},
					destroy() {
						k?.abort(), t(), T?.remove(), E?.remove();
					}
				};
			}
		});
		let N = f({
			accessToken: _.dataset.mapboxToken,
			markerKinds: r,
			contributions: C
		}).mount(_, S);
		N.setWaypointVisibility?.(!0), N.fitToRoute(), N.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !w) return;
			let t = S.markers.find((t) => t.id === e.target.markerId);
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
			E?.remove(), E = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(w);
		});
		let P = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = c(S);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let a = document.createElement("span");
			a.className = "public-route-legend__line", a.style.background = i(S);
			let o = document.createElement("strong");
			o.textContent = d(S), r.append(a, o), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, F = () => {
			T?.remove(), T = null;
			let e = l(S);
			I = t(S) ? O.analyzeElevation(e) : null;
			let n = document.getElementById("public-route-elevation-profile");
			n && (D = O.renderElevationProfile(n, e, !!t(S), (e) => {
				if (!e) T?.remove(), T = null;
				else if (w) {
					if (T) T.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", T = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(w);
					}
				}
			}, {
				onToggleClimbs: () => H(L === "climbs" ? null : "climbs"),
				climbsOpen: L === "climbs",
				...S.sections.length ? {
					onManageSections: () => H(L === "sections" ? null : "sections"),
					sectionsOpen: L === "sections",
					sectionCount: S.sections.length
				} : {}
			})), W();
		}, I = null, L = null, R = "", z = "retki-public-range", B = () => {
			R = "", D?.setSelection(NaN, NaN), w?.getLayer(z) && w.removeLayer(z), w?.getSource(z) && w.removeSource(z);
		}, V = (e, t, n) => {
			if (!I || !w || n <= t) return;
			R = e, D?.setSelection(t / I.total, n / I.total);
			let r = s(I, t, n), i = {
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
			w.getSource(z) ? w.getSource(z).setData(i) : (w.addSource(z, {
				type: "geojson",
				data: i
			}), w.addLayer({
				id: z,
				type: "line",
				source: z,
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
			w.fitBounds(a, {
				padding: 48,
				maxZoom: 15,
				duration: 400
			}), W();
		}, H = (e) => {
			L = e, B(), F();
		}, U = (e) => `${Number((e / 1e3).toFixed(1))} km`, W = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !L || !I, e.hidden || !I) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			L === "climbs" ? (t.textContent = `Climbs (${I.climbs.length})`, I.climbs.slice(0, 20).forEach((e, t) => n.push({
				key: `climb:${t}`,
				title: `Climb ${t + 1}`,
				meta: `${U(e.startM)}–${U(e.endM)}`,
				detail: `${U(e.distanceM)} · ${Math.round(e.gainM)} m rise · ${e.grade.toFixed(1)}% average`,
				startM: e.startM,
				endM: e.endM
			}))) : (t.textContent = `Sections (${S.sections.length})`, S.sections.forEach((e, t) => {
				let r = h(S, e.start), i = h(S, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * I.total, o = Math.max(r, i) * I.total, s = I.range(a, o), c = S.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${U(a)}–${U(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						U(o - a),
						s ? `${Math.round(s.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			}));
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = L === "climbs" ? n.length ? "Estimated from elevation: at least 500 m long, 20 m of rise and 3% average grade." : "No sustained climbs on this route. Short ramps can still be steep." : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(R === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => R === e.key ? (B(), N.fitToRoute(), W()) : V(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			e.replaceChildren(t, r, ...n.length ? [i] : []);
		}, G = [...document.querySelectorAll("[data-public-variant]")], K = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !b.variants?.some((t) => t.id === e)) return !1;
			o.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), S = {
				...o.document,
				geometryLocked: !0
			}, E?.remove(), B(), N.setDocument(S), N.fitToRoute(), F(), P();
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
			for (let t of G) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of G) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !b.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (K(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || v[0].id;
			e !== S.activeVariantId && K(e);
		}), F(), P();
	}
}
//#endregion

import { S as e, a as t, f as n, s as r, t as i, y as a } from "./marker-kinds-BjnBF5q2.js";
//#region web/mapper/preview.ts
var o = document.getElementById("public-route-map"), s = document.getElementById("public-route");
if (o && s) {
	let c = JSON.parse(s.textContent), l = c.Variants?.mapperDocument;
	if (l) {
		let s = new n(l), u = c.Variants.variants, d = c.VariantID || l.variants?.[0]?.id;
		d && l.variants?.some((e) => e.id === d) && s.execute({
			type: "variant.select",
			variantId: d
		}, { history: "ignore" });
		let f = {
			...s.document,
			geometryLocked: !0
		}, p = new e(), m = null, h = null, g = null, _ = window.RetkiRouteVisuals, v = () => {
			if (!m) return;
			let e = u.find((e) => e.id === f.activeVariantId), n = t(f) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			_.renderRouteSurfaces(m, { surface: n }, "retki-public", r), r && (r.hidden = !n);
		};
		p.register({
			id: "retki-public",
			mount(e) {
				return m = e.map, m.scrollZoom.disable(), v(), {
					setDocument() {
						v();
					},
					destroy() {
						h?.remove(), g?.remove();
					}
				};
			}
		});
		let y = new r({
			decorativePatterns: !1,
			waypointStyle: {
				endpointRadius: 8,
				viaRadius: 2.5,
				startColor: "#285b4d",
				finishColor: "#285b4d",
				loopColor: "#285b4d"
			},
			accessToken: o.dataset.mapboxToken,
			style: "mapbox://styles/mapbox/outdoors-v12",
			markerKinds: i,
			contributions: p
		}).mount(o, f);
		y.setWaypointVisibility?.(!0), y.fitToRoute(), y.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !m) return;
			let t = f.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || i.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			for (let [e, r] of Object.entries(t.data || {})) {
				let t = document.createElement("p");
				t.textContent = `${e}: ${String(r)}`, n.append(t);
			}
			g?.remove(), g = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(m);
		});
		let b = () => {
			h?.remove(), h = null;
			let e = f.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
				lng: n.longitude,
				lat: n.latitude,
				elevation: e.elevations?.[r + +!!t]
			}))), t = document.getElementById("public-route-elevation-profile");
			t && _.renderElevationProfile(t, e, !!a(f), (e) => {
				if (!e) h?.remove(), h = null;
				else if (m) {
					if (h) h.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", h = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(m);
					}
				}
			});
		}, x = [...document.querySelectorAll("[data-public-variant]")], S = (e) => {
			let t = u.find((t) => t.id === e);
			if (!t || !l.variants.some((t) => t.id === e)) return !1;
			s.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), f = {
				...s.document,
				geometryLocked: !0
			}, g?.remove(), y.setDocument(f), y.fitToRoute(), b();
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
			for (let t of x) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of x) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !l.variants.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (S(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || u[0].id;
			e !== f.activeVariantId && S(e);
		}), b();
	}
}
//#endregion

import { d as e, i as t, m as n, r, t as i } from "./marker-kinds-dF0Bd-46.js";
//#region web/mapper/preview.ts
var a = document.getElementById("public-route-map"), o = document.getElementById("public-route");
if (a && o) {
	let s = JSON.parse(o.textContent), c = s.Variants?.mapperDocument;
	if (c) {
		let o = new t(c), l = s.VariantID || c.variants?.[0]?.id;
		l && c.variants?.some((e) => e.id === l) && o.execute({
			type: "variant.select",
			variantId: l
		}, { history: "ignore" });
		let u = {
			...o.document,
			geometryLocked: !0
		}, d = new n(), f = null, p = null;
		d.register({
			id: "retki-public",
			mount(e) {
				return f = e.map, f.scrollZoom.disable(), s.Annotations?.surface && window.RetkiRouteVisuals.renderRouteSurfaces(f, s.Annotations, "retki-public", document.getElementById("public-route-surface-summary")), { destroy() {
					p?.remove();
				} };
			}
		});
		let m = new r({
			decorativePatterns: !1,
			waypointStyle: {
				endpointRadius: 8,
				viaRadius: 2.5,
				startColor: "#285b4d",
				finishColor: "#285b4d",
				loopColor: "#285b4d"
			},
			accessToken: a.dataset.mapboxToken,
			style: "mapbox://styles/mapbox/outdoors-v12",
			markerKinds: i,
			contributions: d
		}).mount(a, u);
		m.setWaypointVisibility?.(!0), m.fitToRoute(), m.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !f) return;
			let t = u.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || i.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			for (let [e, r] of Object.entries(t.data || {})) {
				let t = document.createElement("p");
				t.textContent = `${e}: ${String(r)}`, n.append(t);
			}
			new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(f);
		});
		let h = u.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
			lng: n.longitude,
			lat: n.latitude,
			elevation: e.elevations?.[r + +!!t]
		}))), g = document.getElementById("public-route-elevation-profile");
		g && window.RetkiRouteVisuals.renderElevationProfile(g, h, !!e(u), (e) => {
			if (!e) p?.remove(), p = null;
			else if (f) {
				if (p) p.setLngLat([e.lng, e.lat]);
				else {
					let t = document.createElement("span");
					t.className = "route-profile-marker", p = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(f);
				}
			}
		});
	}
}
//#endregion

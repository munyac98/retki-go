import { C as e, b as t, c as n, n as r, o as i, p as a, t as o } from "./marker-kinds-BG1o-XAR.js";
//#region web/mapper/preview.ts
var s = document.getElementById("public-route-map"), c = document.getElementById("public-route");
if (s && c) {
	let l = JSON.parse(c.textContent), u = l.Variants?.mapperDocument;
	if (u) {
		let c = new a(u), d = l.Variants.variants, f = l.VariantID || u.variants?.[0]?.id;
		f && u.variants?.some((e) => e.id === f) && c.execute({
			type: "variant.select",
			variantId: f
		}, { history: "ignore" });
		let p = {
			...c.document,
			geometryLocked: !0
		}, m = new e(), h = null, g = null, _ = null, v = null, y = window.RetkiRouteVisuals, b = () => {
			if (!h) return;
			let e = d.find((e) => e.id === p.activeVariantId), t = i(p) || e?.path?.annotations?.surface, n = document.getElementById("public-route-surface-summary");
			y.renderRouteSurfaces(h, { surface: t }, "retki-public", n), n && (n.hidden = !t);
		};
		m.register({
			id: "retki-public",
			mount(e) {
				h = e.map, h.scrollZoom.disable(), b();
				let t = r(h, () => p, () => v);
				return {
					setDocument() {
						b();
					},
					destroy() {
						t(), g?.remove(), _?.remove();
					}
				};
			}
		});
		let x = new n({
			decorativePatterns: !1,
			waypointStyle: {
				endpointRadius: 8,
				viaRadius: 2.5,
				startColor: "#285b4d",
				finishColor: "#285b4d",
				loopColor: "#285b4d"
			},
			accessToken: s.dataset.mapboxToken,
			style: "mapbox://styles/mapbox/outdoors-v12",
			markerKinds: o,
			contributions: m
		}).mount(s, p);
		x.setWaypointVisibility?.(!0), x.fitToRoute(), x.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !h) return;
			let t = p.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || o.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			for (let [e, r] of Object.entries(t.data || {})) {
				let t = document.createElement("p");
				t.textContent = `${e}: ${String(r)}`, n.append(t);
			}
			_?.remove(), _ = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(h);
		});
		let S = () => {
			g?.remove(), g = null;
			let e = p.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
				lng: n.longitude,
				lat: n.latitude,
				elevation: e.elevations?.[r + +!!t]
			}))), n = document.getElementById("public-route-elevation-profile");
			n && (v = y.renderElevationProfile(n, e, !!t(p), (e) => {
				if (!e) g?.remove(), g = null;
				else if (h) {
					if (g) g.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", g = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(h);
					}
				}
			}));
		}, C = [...document.querySelectorAll("[data-public-variant]")], w = (e) => {
			let t = d.find((t) => t.id === e);
			if (!t || !u.variants.some((t) => t.id === e)) return !1;
			c.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), p = {
				...c.document,
				geometryLocked: !0
			}, _?.remove(), x.setDocument(p), x.fitToRoute(), S();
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
			for (let t of C) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of C) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !u.variants.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (w(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || d[0].id;
			e !== p.activeVariantId && w(e);
		}), S();
	}
}
//#endregion

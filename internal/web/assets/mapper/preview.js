import { A as e, C as t, P as n, _ as r, a as i, c as a, l as o, m as s, o as c, r as l, s as u, t as d } from "./route-renderer-CE5TTqmR.js";
//#region web/mapper/preview.ts
var f = document.getElementById("public-route-map"), p = document.getElementById("public-route");
if (f && p) {
	let m = JSON.parse(p.textContent), h = a(m);
	{
		let a = new t(h), p = m.Variants?.variants || [{
			id: "primary",
			name: m.Name,
			distanceMeters: m.DistanceM,
			elevationGainMeters: m.ElevationGainM
		}], g = m.VariantID || h.variants?.[0]?.id;
		g && h.variants?.some((e) => e.id === g) && a.execute({
			type: "variant.select",
			variantId: g
		}, { history: "ignore" });
		let _ = {
			...a.document,
			geometryLocked: !0
		}, v = new n(), y = null, b = null, x = null, S = null, C = window.RetkiRouteVisuals, w, T = _.segments, E = () => {
			if (T === _.segments && w || (w?.abort(), T = _.segments, !y || e(_))) return;
			let t = _, n = new AbortController();
			w = n, u(y, t, n.signal).then((e) => {
				e && !n.signal.aborted && _ === t && (a.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), _ = {
					...a.document,
					geometryLocked: !0
				}, T = _.segments, O.setDocument(_), k());
			}).catch(() => {});
		}, D = () => {
			if (!y) return;
			let e = p.find((e) => e.id === _.activeVariantId), t = r(_) || e?.path?.annotations?.surface, n = document.getElementById("public-route-surface-summary");
			O.setRouteAlternatives?.(l(_, s(_, t) || [])), C.renderSurfaceSummary(t, n), n && (n.hidden = !t);
		};
		v.register({
			id: "retki-public",
			mount(e) {
				y = e.map, y.scrollZoom.disable(), D(), E();
				let t = c(y, () => _, () => S);
				return {
					setDocument() {
						D(), E();
					},
					destroy() {
						w?.abort(), t(), b?.remove(), x?.remove();
					}
				};
			}
		});
		let O = d({
			accessToken: f.dataset.mapboxToken,
			markerKinds: i,
			contributions: v
		}).mount(f, _);
		O.setWaypointVisibility?.(!0), O.fitToRoute(), O.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !y) return;
			let t = _.markers.find((t) => t.id === e.target.markerId);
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
			x?.remove(), x = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(y);
		});
		let k = () => {
			b?.remove(), b = null;
			let t = o(_), n = document.getElementById("public-route-elevation-profile");
			n && (S = C.renderElevationProfile(n, t, !!e(_), (e) => {
				if (!e) b?.remove(), b = null;
				else if (y) {
					if (b) b.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", b = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(y);
					}
				}
			}));
		}, A = [...document.querySelectorAll("[data-public-variant]")], j = (e) => {
			let t = p.find((t) => t.id === e);
			if (!t || !h.variants?.some((t) => t.id === e)) return !1;
			a.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), _ = {
				...a.document,
				geometryLocked: !0
			}, x?.remove(), O.setDocument(_), O.fitToRoute(), k();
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
			for (let t of A) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of A) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !h.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (j(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || p[0].id;
			e !== _.activeVariantId && j(e);
		}), k();
	}
}
//#endregion

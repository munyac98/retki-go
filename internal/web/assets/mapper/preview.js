import { E as e, L as t, N as n, _ as r, a as i, b as a, c as o, d as s, f as c, l, o as u, r as d, s as f, t as p, u as m } from "./route-renderer-Dnpy6AZh.js";
//#region web/mapper/preview.ts
var h = document.getElementById("public-route-map"), g = document.getElementById("public-route");
if (h && g) {
	let _ = JSON.parse(g.textContent), v = s(_);
	{
		let s = new e(v), g = _.Variants?.variants || [{
			id: "primary",
			name: _.Name,
			distanceMeters: _.DistanceM,
			elevationGainMeters: _.ElevationGainM
		}], y = _.VariantID || v.variants?.[0]?.id;
		y && v.variants?.some((e) => e.id === y) && s.execute({
			type: "variant.select",
			variantId: y
		}, { history: "ignore" });
		let b = {
			...s.document,
			geometryLocked: !0
		}, x = new t(), S = null, C = null, w = null, T = null, E = window.RetkiRouteVisuals, D, O = b.segments, k = () => {
			if (O === b.segments && D || (D?.abort(), O = b.segments, !S || n(b))) return;
			let e = b, t = new AbortController();
			D = t, m(S, e, t.signal).then((n) => {
				n && !t.signal.aborted && b === e && (s.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), b = {
					...s.document,
					geometryLocked: !0
				}, O = b.segments, j.setDocument(b), N());
			}).catch(() => {});
		}, A = () => {
			if (!S) return;
			let e = g.find((e) => e.id === b.activeVariantId), t = a(b) || e?.path?.annotations?.surface, n = document.getElementById("public-route-surface-summary");
			j.setRouteAlternatives?.(d(b, r(b, t) || [])), E.renderSurfaceSummary(t, n), n && (n.hidden = !t);
		};
		x.register({
			id: "retki-public",
			mount(e) {
				S = e.map, S.scrollZoom.disable(), A(), k();
				let t = l(S, () => b, () => T);
				return {
					setDocument() {
						A(), k();
					},
					destroy() {
						D?.abort(), t(), C?.remove(), w?.remove();
					}
				};
			}
		});
		let j = p({
			accessToken: h.dataset.mapboxToken,
			markerKinds: i,
			contributions: x
		}).mount(h, b);
		j.setWaypointVisibility?.(!0), j.fitToRoute(), j.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !S) return;
			let t = b.markers.find((t) => t.id === e.target.markerId);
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
			w?.remove(), w = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(S);
		});
		let M = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = u(b);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = o(b);
			let a = document.createElement("strong");
			a.textContent = f(b), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, N = () => {
			C?.remove(), C = null;
			let e = c(b), t = document.getElementById("public-route-elevation-profile");
			t && (T = E.renderElevationProfile(t, e, !!n(b), (e) => {
				if (!e) C?.remove(), C = null;
				else if (S) {
					if (C) C.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", C = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(S);
					}
				}
			}));
		}, P = [...document.querySelectorAll("[data-public-variant]")], F = (e) => {
			let t = g.find((t) => t.id === e);
			if (!t || !v.variants?.some((t) => t.id === e)) return !1;
			s.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), b = {
				...s.document,
				geometryLocked: !0
			}, w?.remove(), j.setDocument(b), j.fitToRoute(), N(), M();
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
			for (let t of P) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of P) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !v.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (F(e.dataset.publicVariant)) {
				let t = new URL(e.href), r = new URL(location.href);
				for (let e of ["dates_after", "dates_before"]) r.searchParams.has(e) && t.searchParams.set(e, r.searchParams.get(e));
				t.hash = "", history.pushState(null, "", t), window.scrollTo({
					top: n,
					behavior: "instant"
				});
			}
		});
		window.addEventListener("popstate", () => {
			let e = new URL(location.href).searchParams.get("variant") || g[0].id;
			e !== b.activeVariantId && F(e);
		}), N(), M();
	}
}
//#endregion

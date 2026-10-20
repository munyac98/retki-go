import { E as e, H as t, I as n, O as r, a as i, c as a, d as o, f as s, j as c, k as l, l as u, m as d, o as f, p, r as ee, s as m, t as h, u as g, x as _ } from "./route-renderer-C422ZDmK.js";
import { c as v, t as y } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = p(S);
	{
		let p = new y(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name,
			distanceMeters: S.DistanceM,
			elevationGainMeters: S.ElevationGainM
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && p.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = {
			...p.document,
			geometryLocked: !0
		}, E = new r(), D = null, O = null, k = null, A = null, j = null, M = null, N = !1, P = !1, F = window.RetkiRouteVisuals, I, L, R = T.segments, z = () => {
			if (R === T.segments && L || (L?.abort(), R = T.segments, !D || v(T))) return;
			let e = T, t = new AbortController();
			L = t, s(D, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = {
					...p.document,
					geometryLocked: !0
				}, R = T.segments, V.setDocument(T), U());
			}).catch(() => {});
		}, B = () => {
			if (!D) return;
			let t = x.find((e) => e.id === T.activeVariantId), r = e(T) || t?.path?.annotations?.surface, i = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(ee(T, _(T, r) || [])), F.renderSurfaceSummary(r, i, { repeats: c(T) > 1 || n(T).length > 0 }), i && (i.hidden = !r);
		};
		E.register({
			id: "retki-public",
			mount(e) {
				D = e.map;
				let t = l(D);
				t.update(T), j = u(D, "climbs"), M = u(D, "descents"), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					D && (I = e(D, () => d(T)));
				}), j.update(W, N), M.update(W, P), D.scrollZoom.disable(), B(), z();
				let n = o(D, () => T, () => A);
				return {
					setDocument() {
						t.update(T), B(), z();
					},
					destroy() {
						t.destroy(), I?.destroy(), D = null, j?.destroy(), j = null, M?.destroy(), M = null, L?.abort(), n(), O?.remove(), k?.remove();
					}
				};
			}
		});
		let V = h({
			accessToken: b.dataset.mapboxToken,
			markerKinds: i,
			contributions: E
		}).mount(b, T);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !D) return;
			let t = T.markers.find((t) => t.id === e.target.markerId);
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
			k?.remove(), k = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(D);
		});
		let H = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = f(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = a(T);
			let o = document.createElement("strong");
			o.textContent = m(T), r.append(i, o), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), O?.remove(), O = null;
			let e = d(T), t = n(T), r = x.find((e) => e.id === T.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? S.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = v(T) ? F.analyzeElevation(e) : null, j?.update(W, N), M?.update(W, P);
			let a = document.getElementById("public-route-elevation-profile");
			a && (A = F.renderElevationProfile(a, e, !!v(T), (e) => {
				if (!e) O?.remove(), O = null;
				else if (D) {
					if (O) O.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", O = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(D);
					}
				}
			}, {
				laps: c(T),
				circuitRepeats: t.length > 0,
				onToggleMapClimbs: () => {
					N = !N, U();
				},
				mapClimbsVisible: N,
				onToggleClimbs: () => Y(G === "climbs" ? null : "climbs"),
				climbsOpen: G === "climbs",
				onToggleMapDescents: () => {
					P = !P, U();
				},
				mapDescentsVisible: P,
				onToggleDescents: () => Y(G === "descents" ? null : "descents"),
				descentsOpen: G === "descents",
				...T.sections.length ? {
					onManageSections: () => Y(G === "sections" ? null : "sections"),
					sectionsOpen: G === "sections",
					sectionCount: T.sections.length
				} : {}
			})), Z();
		}, W = null, G = null, K = "", q = "retki-public-range", J = () => {
			K = "", A?.setSelection(NaN, NaN), D?.getLayer(q) && D.removeLayer(q), D?.getSource(q) && D.removeSource(q);
		}, te = (e, t, n) => {
			if (!W || !D || n <= t) return;
			K = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / W.total, n / W.total);
			let i = g(W, t, n), a = {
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
			D.getSource(q) ? D.getSource(q).setData(a) : (D.addSource(q, {
				type: "geojson",
				data: a
			}), D.addLayer({
				id: q,
				type: "line",
				source: q,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": r,
					"line-width": 14,
					"line-opacity": .45
				}
			})), D.setPaintProperty(q, "line-color", r);
			let o = new window.mapboxgl.LngLatBounds();
			for (let e of i) o.extend(e);
			D.fitBounds(o, {
				padding: 48,
				maxZoom: 15,
				duration: 400
			}), Z();
		}, Y = (e) => {
			G = e, J(), U();
		}, X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !G || !W, e.hidden || !W) {
				e.replaceChildren();
				return;
			}
			let n = document.createElement("h3"), r = [];
			if (G === "climbs" || G === "descents") {
				let e = G === "descents", t = e ? "Descent" : "Climb", i = W[G];
				n.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((n, i) => r.push({
					key: `${G}:${i}`,
					title: `${t} ${i + 1}`,
					meta: `${X(n.startM)}–${X(n.endM)}`,
					detail: `${X(n.distanceM)} · ${Math.round(e ? n.lossM : n.gainM)} m ${e ? "drop" : "rise"} · ${Number(n.grade.toFixed(1))}% average · ~${Number(n.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: n.startM,
					endM: n.endM
				}));
			} else n.textContent = `Sections (${T.sections.length})`, T.sections.forEach((e, n) => {
				let i = t(T, e.start), a = t(T, e.end);
				if (i === void 0 || a === void 0) return;
				let o = Math.min(i, a) * W.total, s = Math.max(i, a) * W.total, c = W.range(o, s), l = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				r.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${n + 1}`,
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
			let i = document.createElement("p");
			i.className = "public-route-details__note", i.textContent = G === "climbs" || G === "descents" ? r.length ? "At least 1 km long and 3% average grade. Maximum/steepest grade is estimated over 100 m. Select one to inspect it." : `No ${G} meet these minimums.` : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of r) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(K === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => K === e.key ? (J(), V.fitToRoute(), Z()) : te(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			e.replaceChildren(n, i, ...r.length ? [a] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = {
				...p.document,
				geometryLocked: !0
			}, k?.remove(), J(), V.setDocument(T), V.fitToRoute(), U(), H();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${c(T) > 1 ? ` · ${c(T)} laps` : ""}${n(T).length ? ` · ${n(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [
				["[data-public-route-name]", t.name],
				["[data-public-route-summary]", `${r} · ${i} climbing`],
				["[data-public-distance]", r],
				["[data-public-climbing]", i]
			]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !C.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || x[0].id;
			e !== T.activeVariantId && $(e);
		}), U(), H();
	}
}
//#endregion

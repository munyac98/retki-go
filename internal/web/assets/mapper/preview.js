import { A as e, C as t, N as n, O as r, R as i, W as a, a as o, c as s, d as c, f as l, g as u, h as d, j as f, m as p, o as m, p as h, r as ee, s as te, t as g, u as _ } from "./route-renderer-CTZuwRGu.js";
import { c as v, t as y } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = d(S);
	{
		let d = new y(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name,
			distanceMeters: S.DistanceM,
			elevationGainMeters: S.ElevationGainM
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && d.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = {
			...d.document,
			geometryLocked: !0
		}, E = new e(), D = null, O = null, k = null, A = null, j = null, M = null, N = !1, P = !1, F = window.RetkiRouteVisuals, I, L, R = T.segments, z = () => {
			if (R === T.segments && L || (L?.abort(), R = T.segments, !D || v(T))) return;
			let e = T, t = new AbortController();
			L = t, p(D, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (d.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = {
					...d.document,
					geometryLocked: !0
				}, R = T.segments, V.setDocument(T), U());
			}).catch(() => {});
		}, B = () => {
			if (!D) return;
			let e = x.find((e) => e.id === T.activeVariantId), a = r(T) || e?.path?.annotations?.surface, o = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(ee(T, t(T, a) || [])), F.renderSurfaceSummary(a, o, { repeats: n(T) > 1 || i(T).length > 0 }), o && (o.hidden = !a);
		};
		E.register({
			id: "retki-public",
			mount(e) {
				D = e.map;
				let t = f(D);
				t.update(T);
				let n = (e) => (t, n, r) => {
					let i = document.createElement("div");
					i.className = "route-slope-popup";
					let a = document.createElement("strong");
					a.textContent = `${e === "climbs" ? "Climb" : "Descent"} ${n + 1}`;
					let o = document.createElement("p");
					o.textContent = `${Number((t.distanceM / 1e3).toFixed(1))} km · ${Math.round(e === "climbs" ? t.gainM : t.lossM)} m ${e === "climbs" ? "rise" : "drop"}`;
					let s = document.createElement("p");
					s.textContent = `${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% steepest (100 m)`, i.append(a, o, s), k?.remove(), k = new window.mapboxgl.Popup().setLngLat(r).setDOMContent(i).addTo(D);
				};
				j = c(D, "climbs", n("climbs")), M = c(D, "descents", n("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					D && (I = e(D, () => u(T)));
				}), j.update(W, N), M.update(W, P), D.scrollZoom.disable(), B(), z();
				let r = h(D, () => T, () => A);
				return {
					setDocument() {
						t.update(T), B(), z();
					},
					destroy() {
						t.destroy(), I?.destroy(), D = null, j?.destroy(), j = null, M?.destroy(), M = null, L?.abort(), r(), O?.remove(), k?.remove();
					}
				};
			}
		});
		let V = g({
			accessToken: b.dataset.mapboxToken,
			markerKinds: o,
			contributions: E,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, T);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !D) return;
			let t = T.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || o.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			let i = t.kind ? o.get(t.kind) : void 0;
			for (let e of i?.fields || []) {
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
			let t = m(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = s(T);
			let a = document.createElement("strong");
			a.textContent = te(T), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), O?.remove(), O = null;
			let e = u(T), t = i(T), r = x.find((e) => e.id === T.activeVariantId), a = document.querySelector("[data-public-route-summary]");
			t.length && a && (a.textContent = `${Number(((r?.distanceMeters ?? S.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = v(T) ? F.analyzeElevation(e) : null, j?.update(W, N), M?.update(W, P);
			let o = document.getElementById("public-route-elevation-profile");
			o && (A = F.renderElevationProfile(o, e, !!v(T), (e) => {
				if (!e) O?.remove(), O = null;
				else if (D) {
					if (O) O.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", O = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(D);
					}
				}
			}, {
				laps: n(T),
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
		}, ne = (e, t, n) => {
			if (!W || !D || n <= t) return;
			K = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / W.total, n / W.total);
			let i = l(W, t, n), a = {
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
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (G && Y(null), k?.remove());
		});
		let X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !G || !W, e.hidden || !W) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (G === "climbs" || G === "descents") {
				let e = G === "descents", r = e ? "Descent" : "Climb", i = W[G];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${G}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${X(t.startM)}–${X(t.endM)}`,
					detail: `${X(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${T.sections.length})`, T.sections.forEach((e, t) => {
				let r = a(T, e.start), i = a(T, e.end);
				if (r === void 0 || i === void 0) return;
				let o = Math.min(r, i) * W.total, s = Math.max(r, i) * W.total, c = W.range(o, s), l = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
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
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = G === "climbs" || G === "descents" ? n.length ? "At least 1 km long and 3% average grade. Maximum/steepest grade is estimated over 100 m. Select one to inspect it." : `No ${G} meet these minimums.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(K === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => K === e.key ? (J(), V.fitToRoute(), Z()) : ne(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.textContent = "Close", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Y(null)), e.replaceChildren(o, t, r, ...n.length ? [i] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			d.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = {
				...d.document,
				geometryLocked: !0
			}, k?.remove(), J(), V.setDocument(T), V.fitToRoute(), U(), H();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${n(T) > 1 ? ` · ${n(T)} laps` : ""}${i(T).length ? ` · ${i(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, a = `${t.elevationGainMeters} m`;
			for (let [e, n] of [
				["[data-public-route-name]", _(t.name)],
				["[data-public-route-summary]", `${r} · ${a} climbing`],
				["[data-public-distance]", r],
				["[data-public-climbing]", a]
			]) {
				let t = document.querySelector(e);
				t && (t.textContent = n);
			}
			for (let t of Q) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let o = document.querySelector("[data-public-gpx]");
			if (o) {
				let t = new URL(o.href);
				t.searchParams.set("variant", e), o.href = t.href;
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

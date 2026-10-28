import { A as e, F as t, H as n, J as r, L as i, M as a, N as o, P as s, _ as c, a as l, d as u, f as d, g as f, i as p, k as ee, m as te, n as m, p as h, r as g, s as ne, t as re, u as _, w as v } from "./route-renderer-DVLhS7th.js";
import { c as y, t as ie } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = f(S);
	{
		let f = new ie(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name,
			distanceMeters: S.DistanceM,
			elevationGainMeters: S.ElevationGainM
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && f.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = {
			...f.document,
			geometryLocked: !0
		}, E = new a(), D = null, O = null, k = null, A, j = null, M = null, N = !1, P = !1, F, I, L = T.segments, R = () => {
			if (L === T.segments && I || (I?.abort(), L = T.segments, !D || y(T))) return;
			let e = T, t = new AbortController();
			I = t, te(D, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (f.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = {
					...f.document,
					geometryLocked: !0
				}, L = T.segments, B.setDocument(T), H());
			}).catch(() => {});
		}, z = () => {
			if (!D) return;
			let t = x.find((e) => e.id === T.activeVariantId), r = ee(T) || t?.path?.annotations?.surface, a = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(ne(T, v(T, r) || [])), e(r, a, { repeats: i(T) > 1 || n(T).length > 0 }), a && (a.hidden = !r);
		};
		E.register({
			id: "retki-public",
			mount(e) {
				D = e.map;
				let n = t(D);
				n.update(T);
				let r = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				j = u(D, "climbs", r("climbs")), M = u(D, "descents", r("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					D && (F = e(D, () => c(T)));
				}), j.update(U, N), M.update(U, P), D.scrollZoom.disable(), z(), R();
				let i = h(D, () => T, () => A);
				return {
					setDocument() {
						n.update(T), z(), R();
					},
					destroy() {
						A?.destroy(), n.destroy(), F?.destroy(), D = null, j?.destroy(), j = null, M?.destroy(), M = null, I?.abort(), i(), O?.remove(), k?.remove();
					}
				};
			}
		});
		let B = re({
			accessToken: b.dataset.mapboxToken,
			markerKinds: m,
			contributions: E,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, T);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !D) return;
			let t = T.markers.find((t) => t.id === e.target.markerId);
			if (!t) return;
			let n = document.createElement("div"), r = document.createElement("strong");
			r.textContent = t.label || m.values().find((e) => e.id === t.kind)?.label || "Route stop", n.append(r);
			let i = t.kind ? m.get(t.kind) : void 0;
			for (let e of i?.fields || []) {
				let r = t.data?.[e.key];
				if (r === void 0 || r === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === r)?.label || String(r)}`, n.append(i);
			}
			k?.remove(), k = new window.mapboxgl.Popup().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(n).addTo(D);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = g(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = l(T);
			let a = document.createElement("strong");
			a.textContent = p(T), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), O?.remove(), O = null;
			let e = c(T), t = n(T), r = x.find((e) => e.id === T.activeVariantId), a = document.querySelector("[data-public-route-summary]");
			t.length && a && (a.textContent = `${Number(((r?.distanceMeters ?? S.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = y(T) ? s(e) : null, j?.update(U, N), M?.update(U, P);
			let l = document.getElementById("public-route-elevation-profile");
			l && (A = o(l, e, !!y(T), (e) => {
				if (!e) O?.remove(), O = null;
				else if (D) {
					if (O) O.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", O = new window.mapboxgl.Marker({ element: t }).setLngLat([e.lng, e.lat]).addTo(D);
					}
				}
			}, {
				laps: i(T),
				circuitRepeats: t.length > 0,
				onToggleMapClimbs: () => {
					N = !N, H();
				},
				mapClimbsVisible: N,
				onToggleClimbs: () => Y(W === "climbs" ? null : "climbs"),
				climbsOpen: W === "climbs",
				onToggleMapDescents: () => {
					P = !P, H();
				},
				mapDescentsVisible: P,
				onToggleDescents: () => Y(W === "descents" ? null : "descents"),
				descentsOpen: W === "descents",
				...T.sections.length ? {
					onManageSections: () => Y(W === "sections" ? null : "sections"),
					sectionsOpen: W === "sections",
					sectionCount: T.sections.length
				} : {}
			})), Z();
		}, U = null, W = null, G = "", K = "retki-public-range", q = () => {
			G = "", A?.clearSelection(), D?.getLayer(K) && D.removeLayer(K), D?.getSource(K) && D.removeSource(K);
		}, J = (e, t, n) => {
			if (!U || !D || n <= t) return;
			D.stop(), k?.remove(), G = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / U.total, n / U.total);
			let i = d(U, t, n), a = {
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
			D.getSource(K) ? D.getSource(K).setData(a) : (D.addSource(K, {
				type: "geojson",
				data: a
			}), D.addLayer({
				id: K,
				type: "line",
				source: K,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": r,
					"line-width": 14,
					"line-opacity": .45
				}
			})), D.setPaintProperty(K, "line-color", r);
			let o = new window.mapboxgl.LngLatBounds();
			for (let e of i) o.extend(e);
			let s = document.getElementById("public-route-details"), c = s && !s.hidden ? s.getBoundingClientRect().width : 0, l = Math.min(c + 80, D.getContainer().clientWidth * .48);
			D.fitBounds(o, {
				padding: {
					top: 48,
					bottom: 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!G;
			W = e, q(), k?.remove(), t && D && (D.stop(), B.fitToRoute()), H();
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (W && Y(null), k?.remove());
		});
		let X = (e) => `${Number((e / 1e3).toFixed(1))} km`, Z = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !W || !U, e.hidden || !U) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (W === "climbs" || W === "descents") {
				let e = W === "descents", r = e ? "Descent" : "Climb", i = U[W];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${W}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${X(t.startM)}–${X(t.endM)}`,
					detail: `${X(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${T.sections.length})`, T.sections.forEach((e, t) => {
				let i = r(T, e.start), a = r(T, e.end);
				if (i === void 0 || a === void 0) return;
				let o = Math.min(i, a) * U.total, s = Math.max(i, a) * U.total, c = U.range(o, s), l = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			let i = document.createElement("p");
			i.className = "public-route-details__note", i.textContent = W === "climbs" || W === "descents" ? n.length ? "" : `No sustained ${W} detected.` : "Sections are marked by the organizer.";
			let a = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(G === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let i = document.createElement("span");
				i.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => G === e.key ? (q(), D?.stop(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Y(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.append(t, o), e.replaceChildren(s, ...i.textContent ? [i] : [], ...n.length ? [a] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			f.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = {
				...f.document,
				geometryLocked: !0
			}, k?.remove(), q(), B.setDocument(T), B.fitToRoute(), H(), V();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${i(T) > 1 ? ` · ${i(T)} laps` : ""}${n(T).length ? ` · ${n(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, a = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", _(t.name)], ["[data-public-route-summary]", `${r} · ${a} climbing`]]) {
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
		}), H(), V();
	}
}
//#endregion

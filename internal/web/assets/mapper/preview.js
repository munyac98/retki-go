import { $ as e, A as t, F as n, H as r, J as i, L as a, M as o, N as s, P as c, Q as l, _ as u, a as ee, d, et as f, f as p, g as m, i as h, k as g, m as _, n as v, p as te, r as ne, s as re, t as ie, u as ae, w as oe } from "./route-renderer-CGoR9BNu.js";
import { c as y, t as se } from "./src-DXkpWk1i.js";
//#region web/mapper/preview.ts
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = m(S);
	{
		let m = new se(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name,
			distanceMeters: S.DistanceM,
			elevationGainMeters: S.ElevationGainM
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && m.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = {
			...m.document,
			geometryLocked: !0
		}, E = new o(), D = null, O = null, k = null, A, j = null, M = null, N = !1, P = !1, F, I, L = T.segments, R = () => {
			if (L === T.segments && I || (I?.abort(), L = T.segments, !D || y(T))) return;
			let e = T, t = new AbortController();
			I = t, _(D, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (m.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = {
					...m.document,
					geometryLocked: !0
				}, L = T.segments, B.setDocument(T), H());
			}).catch(() => {});
		}, z = () => {
			if (!D) return;
			let e = x.find((e) => e.id === T.activeVariantId), n = g(T) || e?.path?.annotations?.surface, i = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(re(T, oe(T, n) || [])), t(n, i, { repeats: a(T) > 1 || r(T).length > 0 }), i && (i.hidden = !n);
		};
		E.register({
			id: "retki-public",
			mount(e) {
				D = e.map;
				let t = n(D);
				t.update(T);
				let r = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				j = d(D, "climbs", r("climbs")), M = d(D, "descents", r("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r-YaVzk9.js").then(({ mountRouteFlyover: e }) => {
					D && (F = e(D, () => u(T)));
				}), j.update(U, N), M.update(U, P), D.scrollZoom.disable(), z(), R();
				let i = te(D, () => T, () => A ?? null);
				return {
					setDocument() {
						t.update(T), z(), R();
					},
					destroy() {
						A?.destroy(), t.destroy(), F?.destroy(), D = null, j?.destroy(), j = null, M?.destroy(), M = null, I?.abort(), i(), O?.remove(), k?.remove();
					}
				};
			}
		});
		let B = ie({
			accessToken: b.dataset.mapboxToken,
			markerKinds: v,
			contributions: E,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, T);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !D) return;
			let t = e.target.markerId, n = T.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || v.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? v.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			k?.remove(), k = new f().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(D);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ne(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = ee(T);
			let a = document.createElement("strong");
			a.textContent = h(T), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), O?.remove(), O = null;
			let t = u(T), n = r(T), i = x.find((e) => e.id === T.activeVariantId), o = document.querySelector("[data-public-route-summary]");
			n.length && o && (o.textContent = `${Number(((i?.distanceMeters ?? S.DistanceM) / 1e3).toFixed(1))} km · ${i?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = y(T) ? c(t) : null, j?.update(U, N), M?.update(U, P);
			let l = document.getElementById("public-route-elevation-profile");
			l && (A = s(l, t, !!y(T), (t) => {
				if (!t) O?.remove(), O = null;
				else if (D) {
					if (O) O.setLngLat([t.lng, t.lat]);
					else {
						let n = document.createElement("span");
						n.className = "route-profile-marker", O = new e({ element: n }).setLngLat([t.lng, t.lat]).addTo(D);
					}
				}
			}, {
				laps: a(T),
				circuitRepeats: n.length > 0,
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
			let i = p(U, t, n), a = {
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
			let o = new l();
			for (let e of i) o.extend(e);
			let s = document.getElementById("public-route-details"), c = s && !s.hidden ? s.getBoundingClientRect().width : 0, u = Math.min(c + 80, D.getContainer().clientWidth * .48);
			D.fitBounds(o, {
				padding: {
					top: 48,
					bottom: 48,
					left: 40,
					right: Math.max(48, u)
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
				let r = i(T, e.start), a = i(T, e.end);
				if (r === void 0 || a === void 0) return;
				let o = Math.min(r, a) * U.total, s = Math.max(r, a) * U.total, c = U.range(o, s), l = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			r.className = "public-route-details__note", r.textContent = W === "climbs" || W === "descents" ? n.length ? "" : `No sustained ${W} detected.` : "Sections are marked by the organizer.";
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
			s.className = "public-route-details__header", s.append(t, o), e.replaceChildren(s, ...r.textContent ? [r] : [], ...n.length ? [a] : []);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			m.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = {
				...m.document,
				geometryLocked: !0
			}, k?.remove(), q(), B.setDocument(T), B.fitToRoute(), H(), V();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${a(T) > 1 ? ` · ${a(T)} laps` : ""}${r(T).length ? ` · ${r(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", ae(t.name)], ["[data-public-route-summary]", `${n} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = r);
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

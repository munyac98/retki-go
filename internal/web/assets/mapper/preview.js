import { $ as e, A as t, F as n, I as r, N as i, P as a, R as o, T as s, U as c, Y as l, _ as u, a as d, d as f, et as ee, f as p, h as te, i as ne, j as re, m as ie, n as m, nt as ae, p as oe, r as se, rt as h, s as ce, t as le, tt as ue, u as de, v as g } from "./route-renderer-CUTZf1R1.js";
import { c as _, t as fe } from "./src-D8jfUQyg.js";
//#region web/mapper/preview.ts
var v = document.getElementById("public-route-map"), y = document.getElementById("public-route");
if (v && y) {
	let b = JSON.parse(y.textContent), x = u(b);
	{
		let u = new fe(x), y = b.Variants?.variants || [{
			id: "primary",
			name: b.Name,
			distanceMeters: b.DistanceM,
			elevationGainMeters: b.ElevationGainM
		}], S = b.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && u.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = {
			...u.document,
			geometryLocked: !0
		}, w = new i(), T = null, E = null, D = null, O = document.getElementById("public-route-details"), pe = O ? ae(O, ".public-route-details__header", () => O.parentElement.getBoundingClientRect()) : void 0, k, A = () => {}, j = null, M = null, N = !1, P = !1, F, I, L = C.segments, R = () => {
			if (L === C.segments && I || (I?.abort(), L = C.segments, !T || _(C))) return;
			let e = C, t = new AbortController();
			I = t, te(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (u.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = {
					...u.document,
					geometryLocked: !0
				}, L = C.segments, B.setDocument(C), H());
			}).catch(() => {});
		}, z = () => {
			if (!T) return;
			let e = y.find((e) => e.id === C.activeVariantId), n = t(C) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(ce(C, s(C, n) || [])), re(n, r, { repeats: o(C) > 1 || c(C).length > 0 }), r && (r.hidden = !n);
		};
		w.register({
			id: "retki-public",
			mount(e) {
				T = e.map;
				let t = r(T);
				t.update(C);
				let n = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				j = p(T, "climbs", n("climbs")), M = p(T, "descents", n("descents")), v.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-DcujBTDv.js").then(({ mountRouteFlyover: e }) => {
					T && (F = e(T, () => g(C)));
				}), j.update(U, N), M.update(U, P), T.scrollZoom.disable(), z(), R();
				let i = ie(T, () => C, () => k ?? null);
				return {
					setDocument() {
						t.update(C), z(), R();
					},
					destroy() {
						A(), pe?.(), k?.destroy(), t.destroy(), F?.destroy(), T = null, j?.destroy(), j = null, M?.destroy(), M = null, I?.abort(), i(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let B = le({
			accessToken: v.dataset.mapboxToken,
			markerKinds: m,
			contributions: w,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(v, C);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || m.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? m.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new ue().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(T);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = se(C);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = d(C);
			let a = document.createElement("strong");
			a.textContent = ne(C), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), E?.remove(), E = null;
			let e = g(C), t = c(C), r = y.find((e) => e.id === C.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? b.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? b.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = _(C) ? n(e) : null, j?.update(U, N), M?.update(U, P);
			let s = document.getElementById("public-route-elevation-profile");
			s && (k = a(s, e, !!_(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new ee({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				laps: o(C),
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
				...C.sections.length ? {
					onManageSections: () => Y(W === "sections" ? null : "sections"),
					sectionsOpen: W === "sections",
					sectionCount: C.sections.length
				} : {}
			})), Z();
		}, U = null, W = null, G = "", K = "retki-public-range", q = () => {
			G = "", k?.clearSelection(), T?.getLayer(K) && T.removeLayer(K), T?.getSource(K) && T.removeSource(K);
		}, J = (t, n, r) => {
			if (!U || !T || r <= n) return;
			T.stop(), D?.remove(), G = t;
			let i = t.startsWith("descents:") ? "#2563eb" : t.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			k?.setSelection(n / U.total, r / U.total);
			let a = oe(U, n, r), o = {
				type: "FeatureCollection",
				features: [{
					type: "Feature",
					properties: {},
					geometry: {
						type: "LineString",
						coordinates: a
					}
				}]
			};
			T.getSource(K) ? T.getSource(K).setData(o) : (T.addSource(K, {
				type: "geojson",
				data: o
			}), T.addLayer({
				id: K,
				type: "line",
				source: K,
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": i,
					"line-width": 14,
					"line-opacity": .45
				}
			})), T.setPaintProperty(K, "line-color", i);
			let s = new e();
			for (let e of a) s.extend(e);
			let c = document.getElementById("public-route-details"), l = c && !c.hidden ? c.getBoundingClientRect().width : 0, u = h(), d = u && window.innerWidth > window.innerHeight && window.innerHeight <= 500, f = u && !d ? 40 : Math.min(l + 80, T.getContainer().clientWidth * .48);
			T.fitBounds(s, {
				padding: {
					top: 48,
					bottom: u && !d && c && !c.hidden ? c.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, f)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!G;
			W = e, q(), D?.remove(), t && T && (T.stop(), B.fitToRoute()), H(), e && h() && window.innerHeight <= 500 && v.getBoundingClientRect().top < 0 && v.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (W && Y(null), D?.remove());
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
			} else t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let r = l(C, e.start), i = l(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * U.total, o = Math.max(r, i) * U.total, s = U.range(a, o), c = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${X(a)}–${X(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						X(o - a),
						s ? `${Math.round(s.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = W === "climbs" || W === "descents" ? n.length ? "" : `No sustained ${W} detected.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(G === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => G === e.key ? (q(), T?.stop(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Y(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = c, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, u);
		}, Q = [...document.querySelectorAll("[data-public-variant]")];
		A = f(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !x.variants?.some((t) => t.id === e)) return !1;
			u.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = {
				...u.document,
				geometryLocked: !0
			}, D?.remove(), q(), B.setDocument(C), B.fitToRoute(), H(), V();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${o(C) > 1 ? ` · ${o(C)} laps` : ""}${c(C).length ? ` · ${c(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", de(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = i);
			}
			for (let t of Q) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of Q) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !x.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || y[0].id;
			e !== C.activeVariantId && $(e);
		}), H(), V();
	}
}
//#endregion

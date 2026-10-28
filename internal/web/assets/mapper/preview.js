import { $ as e, A as t, B as n, C as r, D as i, F as a, K as o, M as s, N as c, O as l, Q as u, X as ee, Z as d, _ as f, a as te, d as p, et as m, f as ne, g as h, i as re, j as ie, l as ae, m as oe, n as g, p as se, r as ce, s as le, t as ue, u as de } from "./route-renderer-DERb4peo.js";
import { c as _, t as fe } from "./src-D8jfUQyg.js";
//#region web/mapper/preview.ts
var v = document.getElementById("public-route-map"), y = document.getElementById("public-route");
if (v && y) {
	let b = JSON.parse(y.textContent), x = h(b);
	{
		let h = new fe(x), y = b.Variants?.variants || [{
			id: "primary",
			name: b.Name,
			distanceMeters: b.DistanceM,
			elevationGainMeters: b.ElevationGainM
		}], S = b.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && h.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = {
			...h.document,
			geometryLocked: !0
		}, w = new t(), T = null, E = null, D = null, O = document.getElementById("public-route-details"), pe = O ? e(O, ".public-route-details__header", () => O.parentElement.getBoundingClientRect()) : void 0, k, A = () => {}, j = null, M = null, N = !1, P = !1, F, I, L = C.segments, R = () => {
			if (L === C.segments && I || (I?.abort(), L = C.segments, !T || _(C))) return;
			let e = C, t = new AbortController();
			I = t, oe(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (h.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = {
					...h.document,
					geometryLocked: !0
				}, L = C.segments, B.setDocument(C), H());
			}).catch(() => {});
		}, z = () => {
			if (!T) return;
			let e = y.find((e) => e.id === C.activeVariantId), t = i(C) || e?.path?.annotations?.surface, o = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(le(C, r(C, t) || [])), l(t, o, { repeats: a(C) > 1 || n(C).length > 0 }), o && (o.hidden = !t);
		};
		w.register({
			id: "retki-public",
			mount(e) {
				T = e.map;
				let t = c(T);
				t.update(C);
				let n = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				j = p(T, "climbs", n("climbs")), M = p(T, "descents", n("descents")), v.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-DcujBTDv.js").then(({ mountRouteFlyover: e }) => {
					T && (F = e(T, () => f(C)));
				}), j.update(U, N), M.update(U, P), T.scrollZoom.disable(), z(), R();
				let r = se(T, () => C, () => k ?? null);
				return {
					setDocument() {
						t.update(C), z(), R();
					},
					destroy() {
						A(), pe?.(), k?.destroy(), t.destroy(), F?.destroy(), T = null, j?.destroy(), j = null, M?.destroy(), M = null, I?.abort(), r(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let B = ue({
			accessToken: v.dataset.mapboxToken,
			markerKinds: g,
			contributions: w,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(v, C);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || g.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? g.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new u().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(T);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ce(C);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = te(C);
			let a = document.createElement("strong");
			a.textContent = re(C), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), E?.remove(), E = null;
			let e = f(C), t = n(C), r = y.find((e) => e.id === C.activeVariantId), i = document.querySelector("[data-public-route-summary]");
			t.length && i && (i.textContent = `${Number(((r?.distanceMeters ?? b.DistanceM) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? b.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = _(C) ? s(e) : null, j?.update(U, N), M?.update(U, P);
			let o = document.getElementById("public-route-elevation-profile");
			o && (k = ie(o, e, !!_(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new d({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				laps: a(C),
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
		}, J = (e, t, n) => {
			if (!U || !T || n <= t) return;
			T.stop(), D?.remove(), G = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			k?.setSelection(t / U.total, n / U.total);
			let i = ne(U, t, n), a = {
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
			T.getSource(K) ? T.getSource(K).setData(a) : (T.addSource(K, {
				type: "geojson",
				data: a
			}), T.addLayer({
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
			})), T.setPaintProperty(K, "line-color", r);
			let o = new ee();
			for (let e of i) o.extend(e);
			let s = document.getElementById("public-route-details"), c = s && !s.hidden ? s.getBoundingClientRect().width : 0, l = m(), u = l && window.innerWidth > window.innerHeight && window.innerHeight <= 500, d = l && !u ? 40 : Math.min(c + 80, T.getContainer().clientWidth * .48);
			T.fitBounds(o, {
				padding: {
					top: 48,
					bottom: l && !u && s && !s.hidden ? s.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, d)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!G;
			W = e, q(), D?.remove(), t && T && (T.stop(), B.fitToRoute()), H(), e && m() && window.innerHeight <= 500 && v.getBoundingClientRect().top < 0 && v.scrollIntoView({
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
				let r = o(C, e.start), i = o(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * U.total, s = Math.max(r, i) * U.total, c = U.range(a, s), l = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${X(a)}–${X(s)}`,
					detail: [
						l && l !== e.name ? l : "",
						X(s - a),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: s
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
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.tabIndex = 0, s.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), s.append(t, c, a);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(s, u);
		}, Q = [...document.querySelectorAll("[data-public-variant]")];
		A = de(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !x.variants?.some((t) => t.id === e)) return !1;
			h.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = {
				...h.document,
				geometryLocked: !0
			}, D?.remove(), q(), B.setDocument(C), B.fitToRoute(), H(), V();
			let r = `${(t.distanceMeters / 1e3).toFixed(1)} km${a(C) > 1 ? ` · ${a(C)} laps` : ""}${n(C).length ? ` · ${n(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, n] of [["[data-public-route-name]", ae(t.name)], ["[data-public-route-summary]", `${r} · ${i} climbing`]]) {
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

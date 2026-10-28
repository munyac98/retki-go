import { $ as e, A as t, F as n, H as r, J as i, L as a, M as o, N as s, P as c, Q as l, _ as u, a as d, d as f, et as ee, f as te, g as p, i as ne, k as m, m as re, n as h, nt as ie, p as g, r as ae, s as oe, t as se, tt as _, u as ce, w as le } from "./route-renderer-CRiqZvAa.js";
import { c as v, t as ue } from "./src-D8jfUQyg.js";
//#region web/mapper/preview.ts
var y = document.getElementById("public-route-map"), b = document.getElementById("public-route");
if (y && b) {
	let x = JSON.parse(b.textContent), S = p(x);
	{
		let p = new ue(S), b = x.Variants?.variants || [{
			id: "primary",
			name: x.Name,
			distanceMeters: x.DistanceM,
			elevationGainMeters: x.ElevationGainM
		}], C = x.VariantID || S.variants?.[0]?.id;
		C && S.variants?.some((e) => e.id === C) && p.execute({
			type: "variant.select",
			variantId: C
		}, { history: "ignore" });
		let w = {
			...p.document,
			geometryLocked: !0
		}, T = new o(), E = null, D = null, O = null, k = document.getElementById("public-route-details"), de = k ? _(k, ".public-route-details__header", () => k.parentElement.getBoundingClientRect()) : void 0, A, j = null, M = null, N = !1, P = !1, F, I, L = w.segments, R = () => {
			if (L === w.segments && I || (I?.abort(), L = w.segments, !E || v(w))) return;
			let e = w, t = new AbortController();
			I = t, re(E, e, t.signal).then((n) => {
				n && !t.signal.aborted && w === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), w = {
					...p.document,
					geometryLocked: !0
				}, L = w.segments, B.setDocument(w), H());
			}).catch(() => {});
		}, z = () => {
			if (!E) return;
			let e = b.find((e) => e.id === w.activeVariantId), n = m(w) || e?.path?.annotations?.surface, i = document.getElementById("public-route-surface-summary");
			B.setRouteAlternatives?.(oe(w, le(w, n) || [])), t(n, i, { repeats: a(w) > 1 || r(w).length > 0 }), i && (i.hidden = !n);
		};
		T.register({
			id: "retki-public",
			mount(e) {
				E = e.map;
				let t = n(E);
				t.update(w);
				let r = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				j = f(E, "climbs", r("climbs")), M = f(E, "descents", r("descents")), y.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-DcujBTDv.js").then(({ mountRouteFlyover: e }) => {
					E && (F = e(E, () => u(w)));
				}), j.update(U, N), M.update(U, P), E.scrollZoom.disable(), z(), R();
				let i = g(E, () => w, () => A ?? null);
				return {
					setDocument() {
						t.update(w), z(), R();
					},
					destroy() {
						de?.(), A?.destroy(), t.destroy(), F?.destroy(), E = null, j?.destroy(), j = null, M?.destroy(), M = null, I?.abort(), i(), D?.remove(), O?.remove();
					}
				};
			}
		});
		let B = se({
			accessToken: y.dataset.mapboxToken,
			markerKinds: h,
			contributions: T,
			waypointStyle: { hideViaPoints: !0 }
		}).mount(y, w);
		B.setWaypointVisibility?.(!0), B.fitToRoute(), B.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !E) return;
			let t = e.target.markerId, n = w.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || h.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? h.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			O?.remove(), O = new ee().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(E);
		});
		let V = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ae(w);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = d(w);
			let a = document.createElement("strong");
			a.textContent = ne(w), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, H = () => {
			F?.update(), D?.remove(), D = null;
			let t = u(w), n = r(w), i = b.find((e) => e.id === w.activeVariantId), o = document.querySelector("[data-public-route-summary]");
			n.length && o && (o.textContent = `${Number(((i?.distanceMeters ?? x.DistanceM) / 1e3).toFixed(1))} km · ${i?.elevationGainMeters ?? x.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), U = v(w) ? c(t) : null, j?.update(U, N), M?.update(U, P);
			let l = document.getElementById("public-route-elevation-profile");
			l && (A = s(l, t, !!v(w), (t) => {
				if (!t) D?.remove(), D = null;
				else if (E) {
					if (D) D.setLngLat([t.lng, t.lat]);
					else {
						let n = document.createElement("span");
						n.className = "route-profile-marker", D = new e({ element: n }).setLngLat([t.lng, t.lat]).addTo(E);
					}
				}
			}, {
				laps: a(w),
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
				...w.sections.length ? {
					onManageSections: () => Y(W === "sections" ? null : "sections"),
					sectionsOpen: W === "sections",
					sectionCount: w.sections.length
				} : {}
			})), Z();
		}, U = null, W = null, G = "", K = "retki-public-range", q = () => {
			G = "", A?.clearSelection(), E?.getLayer(K) && E.removeLayer(K), E?.getSource(K) && E.removeSource(K);
		}, J = (e, t, n) => {
			if (!U || !E || n <= t) return;
			E.stop(), O?.remove(), G = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / U.total, n / U.total);
			let i = te(U, t, n), a = {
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
			E.getSource(K) ? E.getSource(K).setData(a) : (E.addSource(K, {
				type: "geojson",
				data: a
			}), E.addLayer({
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
			})), E.setPaintProperty(K, "line-color", r);
			let o = new l();
			for (let e of i) o.extend(e);
			let s = document.getElementById("public-route-details"), c = s && !s.hidden ? s.getBoundingClientRect().width : 0, u = ie(), d = u ? 40 : Math.min(c + 80, E.getContainer().clientWidth * .48);
			E.fitBounds(o, {
				padding: {
					top: 48,
					bottom: u && s && !s.hidden ? s.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, d)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!G;
			W = e, q(), O?.remove(), t && E && (E.stop(), B.fitToRoute()), H();
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (W && Y(null), O?.remove());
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
			} else t.textContent = `Sections (${w.sections.length})`, w.sections.forEach((e, t) => {
				let r = i(w, e.start), a = i(w, e.end);
				if (r === void 0 || a === void 0) return;
				let o = Math.min(r, a) * U.total, s = Math.max(r, a) * U.total, c = U.range(o, s), l = w.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, i, o), n.addEventListener("click", () => G === e.key ? (q(), E?.stop(), B.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), a.append(t);
			}
			let o = document.createElement("button");
			o.type = "button", o.className = "public-route-details__close", o.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", o.setAttribute("aria-label", "Close route details"), o.addEventListener("click", () => Y(null));
			let s = document.createElement("div");
			s.className = "public-route-details__header", s.tabIndex = 0, s.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), s.append(t, c, o);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [a] : []), e.replaceChildren(s, u);
		}, Q = [...document.querySelectorAll("[data-public-variant]")], $ = (e) => {
			let t = b.find((t) => t.id === e);
			if (!t || !S.variants?.some((t) => t.id === e)) return !1;
			p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), w = {
				...p.document,
				geometryLocked: !0
			}, O?.remove(), q(), B.setDocument(w), B.fitToRoute(), H(), V();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${a(w) > 1 ? ` · ${a(w)} laps` : ""}${r(w).length ? ` · ${r(w).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", ce(t.name)], ["[data-public-route-summary]", `${n} · ${i} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !S.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || b[0].id;
			e !== w.activeVariantId && $(e);
		}), H(), V();
	}
}
//#endregion

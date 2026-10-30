import { $ as e, F as t, I as n, R as r, S as i, T as a, U as o, Y as s, _ as c, a as l, b as u, d, f as ee, g as te, h as ne, i as f, j as re, l as ie, n as p, nt as ae, p as oe, r as se, rt as ce, s as le, t as ue, u as m, v as de, w as h, y as g } from "./route-renderer-DqNzWVDq.js";
import { c as _, t as fe } from "./src-DogzMRB5.js";
//#region web/mapper/variant-tabs.ts
function pe(e) {
	if (!e) return () => {};
	let t = 0, n = () => {
		cancelAnimationFrame(t), t = requestAnimationFrame(() => {
			let t = e.querySelector("[aria-current=\"true\"], [aria-pressed=\"true\"]");
			if (!t) return;
			let n = e.getBoundingClientRect(), r = t.getBoundingClientRect();
			r.left < n.left + 6 ? e.scrollLeft += r.left - n.left - 6 : r.right > n.right - 6 && (e.scrollLeft += r.right - n.right + 6);
		});
	}, r = new ResizeObserver(n);
	r.observe(e);
	let i = new MutationObserver(n);
	return i.observe(e, {
		subtree: !0,
		childList: !0,
		attributes: !0,
		attributeFilter: ["aria-current", "aria-pressed"]
	}), n(), () => {
		cancelAnimationFrame(t), r.disconnect(), i.disconnect();
	};
}
//#endregion
//#region web/mapper/preview.ts
var v = document.getElementById("public-route-map"), y = document.getElementById("public-route");
if (v && y) {
	let b = JSON.parse(y.textContent), x = h(b);
	{
		let h = new fe(x), y = b.Variants?.variants || [{
			id: "primary",
			name: b.Name || "Route",
			distanceMeters: b.DistanceM || 0,
			elevationGainMeters: b.ElevationGainM || 0
		}], S = b.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && h.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = {
			...h.document,
			geometryLocked: !0
		}, w = new ne(), T = null, E = null, D = null, O, k = document.getElementById("public-route-details"), me = k ? g(k, ".public-route-details__header", () => k.parentElement.getBoundingClientRect()) : void 0, A, j = () => {}, M = null, N = null, P = !1, F = !1, I, L, R = C.segments, z = () => {
			if (R === C.segments && L || (L?.abort(), R = C.segments, !T || _(C))) return;
			let e = C, t = new AbortController();
			L = t, oe(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (h.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = {
					...h.document,
					geometryLocked: !0
				}, R = C.segments, V.setDocument(C), U());
			}).catch(() => {});
		}, B = () => {
			if (!T) return;
			let e = y.find((e) => e.id === C.activeVariantId), i = t(C) || e?.path?.annotations?.surface, a = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(le(C, re(C, i) || [])), n(i, a, { repeats: r(C) > 1 || o(C).length > 0 }), a && (a.hidden = !i);
		};
		w.register({
			id: "retki-public",
			mount(t) {
				T = t.map, O = e(T, "retki-public-range");
				let n = de(T);
				n.update(C);
				let r = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				M = m(T, "climbs", r("climbs")), N = m(T, "descents", r("descents")), v.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r_5Y4g2b.js").then(({ mountRouteFlyover: e }) => {
					T && (I = e(T, () => a(C)));
				}), M.update(W, P), N.update(W, F), T.scrollZoom.disable(), B(), z();
				let i = ee(T, () => C, () => A ?? null);
				return {
					setDocument() {
						n.update(C), B(), z();
					},
					destroy() {
						j(), me?.(), A?.destroy(), n.destroy(), I?.destroy(), O?.destroy(), T = null, M?.destroy(), M = null, N?.destroy(), N = null, L?.abort(), i(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let V = ue({
			accessToken: v.dataset.mapboxToken,
			markerKinds: p,
			contributions: w,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(v, C);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let r = document.createElement("div"), i = document.createElement("strong");
			i.textContent = n.label || p.values().find((e) => e.id === n.kind)?.label || "Route stop", r.append(i);
			let a = n.kind ? p.get(n.kind) : void 0;
			for (let e of a?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let i = document.createElement("p");
				i.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, r.append(i);
			}
			D?.remove(), D = new ce().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(T);
		});
		let H = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = se(C);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = l(C);
			let a = document.createElement("strong");
			a.textContent = f(C), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), E?.remove(), E = null;
			let e = a(C), t = o(C), n = y.find((e) => e.id === C.activeVariantId), s = document.querySelector("[data-public-route-summary]");
			t.length && s && (s.textContent = `${Number(((n?.distanceMeters ?? b.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? b.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = _(C) ? c(e) : null, M?.update(W, P), N?.update(W, F);
			let l = document.getElementById("public-route-elevation-profile");
			l && (A = te(l, e, !!_(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new ae({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				laps: r(C),
				circuitRepeats: t.length > 0,
				circuits: i(C),
				onToggleMapClimbs: () => {
					P = !P, U();
				},
				mapClimbsVisible: P,
				onToggleClimbs: () => Y(G === "climbs" ? null : "climbs"),
				climbsOpen: G === "climbs",
				onToggleMapDescents: () => {
					F = !F, U();
				},
				mapDescentsVisible: F,
				onToggleDescents: () => Y(G === "descents" ? null : "descents"),
				descentsOpen: G === "descents",
				...C.sections.length ? {
					onManageSections: () => Y(G === "sections" ? null : "sections"),
					sectionsOpen: G === "sections",
					sectionCount: C.sections.length
				} : {}
			})), Z();
		}, W = null, G = null, K = "", q = () => {
			K = "", A?.clearSelection(), O?.clear();
		}, J = (e, t, n) => {
			if (!W || !T || n <= t) return;
			T.stop(), D?.remove(), K = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / W.total, n / W.total);
			let i = d(W, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = u(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, T.getContainer().clientWidth * .48);
			O?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!K;
			G = e, q(), D?.remove(), t && T && (T.stop(), V.fitToRoute()), U(), e && u() && window.innerHeight <= 500 && v.getBoundingClientRect().top < 0 && v.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (G && Y(null), D?.remove());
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
			} else t.textContent = `Sections (${C.sections.length})`, C.sections.forEach((e, t) => {
				let r = s(C, e.start), i = s(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * W.total, o = Math.max(r, i) * W.total, c = W.range(a, o), l = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || l || `Section ${t + 1}`,
					meta: `${X(a)}–${X(o)}`,
					detail: [
						l && l !== e.name ? l : "",
						X(o - a),
						c ? `${Math.round(c.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = G === "climbs" || G === "descents" ? n.length ? "" : `No sustained ${G} detected.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(K === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => K === e.key ? (q(), T?.stop(), V.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => Y(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let c = document.createElement("button");
			c.type = "button", c.className = "public-route-details__close";
			let l = e.dataset.minimized === "true";
			c.textContent = l ? "＋" : "−", c.setAttribute("aria-label", l ? "Expand route details" : "Minimize route details"), c.setAttribute("aria-expanded", String(!l)), c.addEventListener("click", () => {
				e.dataset.minimized = String(!l), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, c, a);
			let u = document.createElement("div");
			u.className = "public-route-details__body", u.hidden = l, u.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, u);
		}, Q = [...document.querySelectorAll("[data-public-variant]")];
		j = pe(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !x.variants?.some((t) => t.id === e)) return !1;
			h.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = {
				...h.document,
				geometryLocked: !0
			}, D?.remove(), q(), V.setDocument(C), V.fitToRoute(), U(), H();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${r(C) > 1 ? ` · ${r(C)} laps` : ""}${o(C).length ? ` · ${o(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, i = `${t.elevationGainMeters} m`;
			for (let [e, r] of [["[data-public-route-name]", ie(t.name)], ["[data-public-route-summary]", `${n} · ${i} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = r);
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
		}), U(), H();
	}
}
//#endregion

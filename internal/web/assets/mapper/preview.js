import { D as e, E as t, F as n, H as r, I as i, K as a, L as o, M as s, N as c, P as l, R as u, S as ee, V as te, W as ne, Z as d, a as re, d as ie, f as ae, g as f, h as p, i as oe, l as se, n as m, p as ce, r as le, rt as h, s as ue, t as de, u as g } from "./route-renderer-BXZjVqVa.js";
import { c as _, t as fe } from "./mapper-shared-BdFc_xi_.js";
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
	let b = JSON.parse(y.textContent), x = p(b);
	{
		let p = new fe(x), y = b.Variants?.variants || [{
			id: "primary",
			name: b.Name || "Route",
			distanceMeters: b.DistanceM || 0,
			elevationGainMeters: b.ElevationGainM || 0
		}], S = b.VariantID || x.variants?.[0]?.id;
		S && x.variants?.some((e) => e.id === S) && p.execute({
			type: "variant.select",
			variantId: S
		}, { history: "ignore" });
		let C = {
			...p.document,
			geometryLocked: !0
		}, w = new s(), T = null, E = null, D = null, O, k = document.getElementById("public-route-details"), me = k ? i(k, ".public-route-details__header", () => k.parentElement.getBoundingClientRect()) : void 0, A, j = () => {}, M = null, N = null, P = !1, F = !1, I, L, R = C.segments, z = () => {
			if (R === C.segments && L || (L?.abort(), R = C.segments, !T || _(C))) return;
			let e = C, t = new AbortController();
			L = t, ce(T, e, t.signal).then((n) => {
				n && !t.signal.aborted && C === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), C = {
					...p.document,
					geometryLocked: !0
				}, R = C.segments, V.setDocument(C), U());
			}).catch(() => {});
		}, B = () => {
			if (!T) return;
			let n = t(C), r = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(ue(C, ee(C, n) || [])), e(n, r, { repeats: a(C) > 1 || d(C).length > 0 }), r && (r.hidden = !n);
		};
		w.register({
			id: "retki-public",
			mount(e) {
				T = e.map, O = u(T, "retki-public-range");
				let t = n(T);
				t.update(C);
				let r = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				M = g(T, "climbs", r("climbs")), N = g(T, "descents", r("descents")), v.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bq1QJSK4.js").then(({ mountRouteFlyover: e }) => {
					T && (I = e(T, () => f(C)));
				}), M.update(W, P), N.update(W, F), T.scrollZoom.disable(), B(), z();
				let i = ae(T, () => C, () => A ?? null);
				return {
					setDocument() {
						t.update(C), B(), z();
					},
					destroy() {
						j(), me?.(), A?.destroy(), t.destroy(), I?.destroy(), O?.destroy(), T = null, M?.destroy(), M = null, N?.destroy(), N = null, L?.abort(), i(), E?.remove(), D?.remove();
					}
				};
			}
		});
		let V = de({
			accessToken: v.dataset.mapboxToken,
			markerKinds: m,
			contributions: w,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(v, C);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), document.addEventListener("retki:print", () => {
			let e = document.getElementById("public-route-print-map"), t = !1, n = () => {
				t || (t = !0, window.print());
			};
			!T || !e ? n() : (e.onload = n, T.once("render", () => {
				try {
					e.src = T.getCanvas().toDataURL("image/png");
				} catch {
					n();
				}
			}), T.triggerRepaint(), window.setTimeout(n, 2e3));
		}), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !T) return;
			let t = e.target.markerId, n = C.markers.find((e) => e.id === t);
			if (!n) return;
			let i = document.createElement("div"), a = document.createElement("strong");
			a.textContent = n.label || m.values().find((e) => e.id === n.kind)?.label || "Route stop", i.append(a);
			let o = n.kind ? m.get(n.kind) : void 0;
			for (let e of o?.fields || []) {
				let t = n.data?.[e.key];
				if (t === void 0 || t === "") continue;
				let r = document.createElement("p");
				r.textContent = `${e.label}: ${e.options?.find((e) => e.value === t)?.label || String(t)}`, i.append(r);
			}
			D?.remove(), D = new r().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(i).addTo(T);
		});
		let H = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = le(C);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = re(C);
			let a = document.createElement("strong");
			a.textContent = oe(C), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), E?.remove(), E = null;
			let e = f(C), t = d(C), n = y.find((e) => e.id === C.activeVariantId), r = document.querySelector("[data-public-route-summary]");
			t.length && r && (r.textContent = `${Number(((n?.distanceMeters ?? b.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${n?.elevationGainMeters ?? b.ElevationGainM} m climbing · ${t.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = _(C) ? l(e) : null, M?.update(W, P), N?.update(W, F);
			let i = document.getElementById("public-route-elevation-profile");
			i && (A = c(i, e, !!_(C), (e) => {
				if (!e) E?.remove(), E = null;
				else if (T) {
					if (E) E.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", E = new te({ element: t }).setLngLat([e.lng, e.lat]).addTo(T);
					}
				}
			}, {
				laps: a(C),
				circuitRepeats: t.length > 0,
				circuits: ne(C),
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
			let i = ie(W, t, n), a = document.getElementById("public-route-details"), s = a && !a.hidden ? a.getBoundingClientRect().width : 0, c = o(), l = c && window.innerWidth > window.innerHeight && window.innerHeight <= 500, u = c && !l ? 40 : Math.min(s + 80, T.getContainer().clientWidth * .48);
			O?.show(i, r, {
				padding: {
					top: 48,
					bottom: c && !l && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, u)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Z();
		}, Y = (e) => {
			let t = !!K;
			G = e, q(), D?.remove(), t && T && (T.stop(), V.fitToRoute()), U(), e && o() && window.innerHeight <= 500 && v.getBoundingClientRect().top < 0 && v.scrollIntoView({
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
				let r = h(C, e.start), i = h(C, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * W.total, o = Math.max(r, i) * W.total, s = W.range(a, o), c = C.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), Z(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let l = document.createElement("div");
			l.className = "public-route-details__body", l.hidden = c, l.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, l);
		}, Q = [...document.querySelectorAll("[data-public-variant]")];
		j = pe(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = y.find((t) => t.id === e);
			if (!t || !x.variants?.some((t) => t.id === e)) return !1;
			p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), C = {
				...p.document,
				geometryLocked: !0
			}, D?.remove(), q(), V.setDocument(C), V.fitToRoute(), U(), H();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${a(C) > 1 ? ` · ${a(C)} laps` : ""}${d(C).length ? ` · ${d(C).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", se(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
		}), U(), H();
	}
}
//#endregion

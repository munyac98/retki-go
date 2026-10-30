import { A as e, B as t, C as n, D as r, E as i, I as a, J as o, S as s, U as c, V as l, _ as ee, a as te, b as u, d as ne, et as d, f, g as re, h as ie, i as ae, k as p, l as oe, n as m, p as se, r as ce, s as le, t as ue, u as h, v as de, y as fe } from "./route-renderer-BxMuSVby.js";
import { c as g, t as pe } from "./src-DogzMRB5.js";
//#region web/mapper/variant-tabs.ts
function me(e) {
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
var _ = document.getElementById("public-route-map"), v = document.getElementById("public-route");
if (_ && v) {
	let y = JSON.parse(v.textContent), b = p(y);
	{
		let p = new pe(b), v = y.Variants?.variants || [{
			id: "primary",
			name: y.Name || "Route",
			distanceMeters: y.DistanceM || 0,
			elevationGainMeters: y.ElevationGainM || 0
		}], x = y.VariantID || b.variants?.[0]?.id;
		x && b.variants?.some((e) => e.id === x) && p.execute({
			type: "variant.select",
			variantId: x
		}, { history: "ignore" });
		let S = {
			...p.document,
			geometryLocked: !0
		}, C = new ie(), w = null, T = null, E = null, D, O = document.getElementById("public-route-details"), k = O ? fe(O, ".public-route-details__header", () => O.parentElement.getBoundingClientRect()) : void 0, A, j = () => {}, M = null, N = null, P = !1, F = !1, I, L, R = S.segments, z = () => {
			if (R === S.segments && L || (L?.abort(), R = S.segments, !w || g(S))) return;
			let e = S, t = new AbortController();
			L = t, se(w, e, t.signal).then((n) => {
				n && !t.signal.aborted && S === e && (p.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), S = {
					...p.document,
					geometryLocked: !0
				}, R = S.segments, V.setDocument(S), U());
			}).catch(() => {});
		}, B = () => {
			if (!w) return;
			let e = v.find((e) => e.id === S.activeVariantId), n = t(S) || e?.path?.annotations?.surface, r = document.getElementById("public-route-surface-summary");
			V.setRouteAlternatives?.(le(S, a(S, n) || [])), l(n, r, { repeats: c(S) > 1 || o(S).length > 0 }), r && (r.hidden = !n);
		};
		C.register({
			id: "retki-public",
			mount(t) {
				w = t.map, D = n(w, "retki-public-range");
				let r = de(w);
				r.update(S);
				let i = (e) => (t, n) => {
					Y(e), J(`${e}:${n}`, t.startM, t.endM);
				};
				M = h(w, "climbs", i("climbs")), N = h(w, "descents", i("descents")), _.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-r_5Y4g2b.js").then(({ mountRouteFlyover: t }) => {
					w && (I = t(w, () => e(S)));
				}), M.update(W, P), N.update(W, F), w.scrollZoom.disable(), B(), z();
				let a = f(w, () => S, () => A ?? null);
				return {
					setDocument() {
						r.update(S), B(), z();
					},
					destroy() {
						j(), k?.(), A?.destroy(), r.destroy(), I?.destroy(), D?.destroy(), w = null, M?.destroy(), M = null, N?.destroy(), N = null, L?.abort(), a(), T?.remove(), E?.remove();
					}
				};
			}
		});
		let V = ue({
			accessToken: _.dataset.mapboxToken,
			markerKinds: m,
			contributions: C,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(_, S);
		V.setWaypointVisibility?.(!0), V.fitToRoute(), V.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !w) return;
			let t = e.target.markerId, n = S.markers.find((e) => e.id === t);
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
			E?.remove(), E = new r().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(i).addTo(w);
		});
		let H = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ce(S);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = te(S);
			let a = document.createElement("strong");
			a.textContent = ae(S), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, U = () => {
			I?.update(), T?.remove(), T = null;
			let t = e(S), n = o(S), r = v.find((e) => e.id === S.activeVariantId), a = document.querySelector("[data-public-route-summary]");
			n.length && a && (a.textContent = `${Number(((r?.distanceMeters ?? y.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? y.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), W = g(S) ? ee(t) : null, M?.update(W, P), N?.update(W, F);
			let l = document.getElementById("public-route-elevation-profile");
			l && (A = re(l, t, !!g(S), (e) => {
				if (!e) T?.remove(), T = null;
				else if (w) {
					if (T) T.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", T = new i({ element: t }).setLngLat([e.lng, e.lat]).addTo(w);
					}
				}
			}, {
				laps: c(S),
				circuitRepeats: n.length > 0,
				circuits: s(S),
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
				...S.sections.length ? {
					onManageSections: () => Y(G === "sections" ? null : "sections"),
					sectionsOpen: G === "sections",
					sectionCount: S.sections.length
				} : {}
			})), Z();
		}, W = null, G = null, K = "", q = () => {
			K = "", A?.clearSelection(), D?.clear();
		}, J = (e, t, n) => {
			if (!W || !w || n <= t) return;
			w.stop(), E?.remove(), K = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			A?.setSelection(t / W.total, n / W.total);
			let i = ne(W, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = u(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, w.getContainer().clientWidth * .48);
			D?.show(i, r, {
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
			G = e, q(), E?.remove(), t && w && (w.stop(), V.fitToRoute()), U(), e && u() && window.innerHeight <= 500 && _.getBoundingClientRect().top < 0 && _.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (G && Y(null), E?.remove());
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
			} else t.textContent = `Sections (${S.sections.length})`, S.sections.forEach((e, t) => {
				let r = d(S, e.start), i = d(S, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * W.total, o = Math.max(r, i) * W.total, s = W.range(a, o), c = S.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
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
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => K === e.key ? (q(), w?.stop(), V.fitToRoute(), Z()) : J(e.key, e.startM, e.endM)), t.append(n), i.append(t);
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
		j = me(Q[0]?.parentElement ?? null);
		let $ = (e) => {
			let t = v.find((t) => t.id === e);
			if (!t || !b.variants?.some((t) => t.id === e)) return !1;
			p.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), S = {
				...p.document,
				geometryLocked: !0
			}, E?.remove(), q(), V.setDocument(S), V.fitToRoute(), U(), H();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${c(S) > 1 ? ` · ${c(S)} laps` : ""}${o(S).length ? ` · ${o(S).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", oe(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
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
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !b.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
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
			let e = new URL(location.href).searchParams.get("variant") || v[0].id;
			e !== S.activeVariantId && $(e);
		}), U(), H();
	}
}
//#endregion

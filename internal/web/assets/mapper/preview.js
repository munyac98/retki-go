import { A as e, B as t, D as n, E as r, F as i, G as a, H as o, I as s, L as c, N as l, P as ee, Q as u, R as d, S as te, U as ne, a as re, d as f, f as ie, g as p, h as m, i as ae, it as h, l as oe, n as g, p as se, q as _, r as ce, s as le, t as ue, u as de, z as fe } from "./route-renderer-Cwh2-Arm.js";
import { c as v, t as pe } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/public-route-style.ts
function y(e) {
	return {
		...e,
		geometryLocked: !0,
		style: {
			...e.style,
			direction: {
				...e.style.direction,
				icon: "chevron",
				size: .85,
				spacing: 200,
				color: "#ffffff",
				haloColor: "rgba(30,55,42,.45)",
				haloWidth: .4,
				opacity: .95
			}
		}
	};
}
//#endregion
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
var b = document.getElementById("public-route-map"), x = document.getElementById("public-route");
if (b && x) {
	let S = JSON.parse(x.textContent), C = m(S);
	{
		let m = new pe(C), x = S.Variants?.variants || [{
			id: "primary",
			name: S.Name || "Route",
			distanceMeters: S.DistanceM || 0,
			elevationGainMeters: S.ElevationGainM || 0
		}], w = S.VariantID || C.variants?.[0]?.id;
		w && C.variants?.some((e) => e.id === w) && m.execute({
			type: "variant.select",
			variantId: w
		}, { history: "ignore" });
		let T = y(m.document), E = new l(), D = null, O = null, k = null, A, j = null, M, N = document.getElementById("public-route-details"), he = N ? c(N, ".public-route-details__header", () => N.parentElement.getBoundingClientRect()) : void 0, P, ge = () => {}, F = null, I = null, L = !1, R = !1, z, B, V = T.segments, H = () => {
			if (V === T.segments && B || (B?.abort(), V = T.segments, !D || v(T))) return;
			let e = T, t = new AbortController();
			B = t, se(D, e, t.signal).then((n) => {
				n && !t.signal.aborted && T === e && (m.execute({
					type: "segments.replace",
					segments: n
				}, { history: "ignore" }), T = y(m.document), V = T.segments, W.setDocument(T), G());
			}).catch(() => {});
		}, U = () => {
			if (!D) return;
			let e = r(T), t = document.getElementById("public-route-surface-summary");
			W.setRouteAlternatives?.(le(T, te(T, e) || [])), n(e, t, { repeats: _(T) > 1 || u(T).length > 0 }), t && (t.hidden = !e);
		};
		E.register({
			id: "retki-public",
			mount(t) {
				D = t.map, D.setLayoutProperty(e, "icon-allow-overlap", !1), D.setLayoutProperty(e, "icon-ignore-placement", !1), M = fe(D, "retki-public-range"), A = fe(D, "retki-public-profile-zoom"), j && A.show(j, "#0f766e");
				let n = s(D);
				n.update(T);
				let r = (e) => (t, n) => {
					X(e), ve(`${e}:${n}`, t.startM, t.endM);
				};
				F = de(D, "climbs", r("climbs")), I = de(D, "descents", r("descents")), b.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: e }) => {
					D && (z = e(D, () => p(T)));
				}), F.update(K, L), I.update(K, R), D.scrollZoom.disable(), U(), H();
				let i = ie(D, () => T, () => P ?? null);
				return {
					setDocument() {
						n.update(T), U(), H();
					},
					destroy() {
						ge(), he?.(), P?.destroy(), n.destroy(), z?.destroy(), M?.destroy(), A?.destroy(), D = null, F?.destroy(), F = null, I?.destroy(), I = null, B?.abort(), i(), O?.remove(), k?.remove();
					}
				};
			}
		});
		let W = ue({
			accessToken: b.dataset.mapboxToken,
			markerKinds: g,
			contributions: E,
			fitPadding: () => ({
				top: 24,
				bottom: 24,
				left: 24,
				right: 56
			}),
			waypointStyle: { hideViaPoints: !0 }
		}).mount(b, T);
		W.setWaypointVisibility?.(!0), W.fitToRoute(), W.subscribe((e) => {
			if (e.type !== "target.activate" || e.target.kind !== "marker" || !D) return;
			let t = e.target.markerId, n = T.markers.find((e) => e.id === t);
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
			k?.remove(), k = new ne().setLngLat([e.coordinate.longitude, e.coordinate.latitude]).setDOMContent(r).addTo(D);
		});
		let _e = () => {
			let e = document.getElementById("public-route-legend");
			if (!e) return;
			let t = ce(T);
			e.hidden = t.length === 0;
			let n = document.createElement("ul"), r = document.createElement("li");
			r.className = "public-route-legend__route";
			let i = document.createElement("span");
			i.className = "public-route-legend__line", i.style.background = re(T);
			let a = document.createElement("strong");
			a.textContent = ae(T), r.append(i, a), n.append(r);
			for (let e of t) {
				let t = document.createElement("li"), r = document.createElement("span");
				r.className = "public-route-legend__marker", r.style.background = e.color, r.textContent = e.icon ?? "", t.append(r, e.label), n.append(t);
			}
			e.replaceChildren(n);
		}, G = () => {
			z?.update(), O?.remove(), O = null;
			let e = p(T), n = u(T), r = x.find((e) => e.id === T.activeVariantId), s = document.querySelector("[data-public-route-summary]");
			n.length && s && (s.textContent = `${Number(((r?.distanceMeters ?? S.DistanceM ?? 0) / 1e3).toFixed(1))} km · ${r?.elevationGainMeters ?? S.ElevationGainM} m climbing · ${n.map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}`), K = v(T) ? i(e) : null, F?.update(K, L), I?.update(K, R);
			let c = document.getElementById("public-route-elevation-profile");
			c && (P = ee(c, e, !!v(T), (e) => {
				if (!e) O?.remove(), O = null;
				else if (D) {
					if (O) O.setLngLat([e.lng, e.lat]);
					else {
						let t = document.createElement("span");
						t.className = "route-profile-marker", O = new o({ element: t }).setLngLat([e.lng, e.lat]).addTo(D);
					}
				}
			}, {
				onZoomRange: (e, n) => {
					if (j = K && e ? f(K, e[0] * K.total, e[1] * K.total) : null, j ? A?.show(j, "#0f766e") : A?.clear(), n && D && K) {
						let e = j ?? f(K, 0, K.total);
						t(D, e, {
							padding: {
								top: 40,
								bottom: 40,
								left: 40,
								right: 56
							},
							duration: 250
						});
					}
				},
				laps: _(T),
				circuitRepeats: n.length > 0,
				circuits: a(T),
				onToggleMapClimbs: () => {
					L = !L, G();
				},
				mapClimbsVisible: L,
				onToggleClimbs: () => X(q === "climbs" ? null : "climbs"),
				climbsOpen: q === "climbs",
				onToggleMapDescents: () => {
					R = !R, G();
				},
				mapDescentsVisible: R,
				onToggleDescents: () => X(q === "descents" ? null : "descents"),
				descentsOpen: q === "descents",
				...T.sections.length ? {
					onManageSections: () => X(q === "sections" ? null : "sections"),
					sectionsOpen: q === "sections",
					sectionCount: T.sections.length
				} : {}
			})), Q();
		}, K = null, q = null, J = "", Y = () => {
			J = "", P?.clearSelection(), M?.clear();
		}, ve = (e, t, n) => {
			if (!K || !D || n <= t) return;
			D.stop(), k?.remove(), J = e;
			let r = e.startsWith("descents:") ? "#2563eb" : e.startsWith("climbs:") ? "#ea580c" : "#0f766e";
			P?.setSelection(t / K.total, n / K.total);
			let i = f(K, t, n), a = document.getElementById("public-route-details"), o = a && !a.hidden ? a.getBoundingClientRect().width : 0, s = d(), c = s && window.innerWidth > window.innerHeight && window.innerHeight <= 500, l = s && !c ? 40 : Math.min(o + 80, D.getContainer().clientWidth * .48);
			M?.show(i, r, {
				padding: {
					top: 48,
					bottom: s && !c && a && !a.hidden ? a.getBoundingClientRect().height + 16 : 48,
					left: 40,
					right: Math.max(48, l)
				},
				maxZoom: 15,
				duration: 400,
				retainPadding: !1
			}), Q();
		}, X = (e) => {
			let t = !!J;
			q = e, Y(), k?.remove(), t && D && (D.stop(), W.fitToRoute()), G(), e && d() && window.innerHeight <= 500 && b.getBoundingClientRect().top < 0 && b.scrollIntoView({
				block: "start",
				behavior: "instant"
			});
		};
		document.addEventListener("keydown", (e) => {
			e.key === "Escape" && (q && X(null), k?.remove());
		});
		let Z = (e) => `${Number((e / 1e3).toFixed(1))} km`, Q = () => {
			let e = document.getElementById("public-route-details");
			if (!e) return;
			if (e.hidden = !q || !K, e.hidden || !K) {
				e.replaceChildren();
				return;
			}
			let t = document.createElement("h3"), n = [];
			if (q === "climbs" || q === "descents") {
				let e = q === "descents", r = e ? "Descent" : "Climb", i = K[q];
				t.textContent = `${e ? "Descents" : "Climbs"} (${i.length})`, i.slice(0, 20).forEach((t, i) => n.push({
					key: `${q}:${i}`,
					title: `${r} ${i + 1}`,
					meta: `${Z(t.startM)}–${Z(t.endM)}`,
					detail: `${Z(t.distanceM)} · ${Math.round(e ? t.lossM : t.gainM)} m ${e ? "drop" : "rise"} · ${Number(t.grade.toFixed(1))}% average · ~${Number(t.maxGrade.toFixed(1))}% ${e ? "steepest" : "max"}`,
					startM: t.startM,
					endM: t.endM
				}));
			} else t.textContent = `Sections (${T.sections.length})`, T.sections.forEach((e, t) => {
				let r = h(T, e.start), i = h(T, e.end);
				if (r === void 0 || i === void 0) return;
				let a = Math.min(r, i) * K.total, o = Math.max(r, i) * K.total, s = K.range(a, o), c = T.annotationTypes.find(({ id: t }) => t === e.annotationTypeId)?.label;
				n.push({
					key: `section:${e.id}`,
					title: e.name || c || `Section ${t + 1}`,
					meta: `${Z(a)}–${Z(o)}`,
					detail: [
						c && c !== e.name ? c : "",
						Z(o - a),
						s ? `${Math.round(s.ascentM)} m climbing` : ""
					].filter(Boolean).join(" · "),
					startM: a,
					endM: o
				});
			});
			let r = document.createElement("p");
			r.className = "public-route-details__note", r.textContent = q === "climbs" || q === "descents" ? n.length ? "" : `No sustained ${q} detected.` : "Sections are marked by the organizer.";
			let i = document.createElement("ol");
			for (let e of n) {
				let t = document.createElement("li"), n = document.createElement("button");
				n.type = "button", n.setAttribute("aria-pressed", String(J === e.key));
				let r = document.createElement("strong");
				r.textContent = e.title;
				let a = document.createElement("span");
				a.textContent = e.meta;
				let o = document.createElement("small");
				o.textContent = e.detail, n.append(r, a, o), n.addEventListener("click", () => J === e.key ? (Y(), D?.stop(), W.fitToRoute(), Q()) : ve(e.key, e.startM, e.endM)), t.append(n), i.append(t);
			}
			let a = document.createElement("button");
			a.type = "button", a.className = "public-route-details__close", a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>", a.setAttribute("aria-label", "Close route details"), a.addEventListener("click", () => X(null));
			let o = document.createElement("div");
			o.className = "public-route-details__header", o.tabIndex = 0, o.setAttribute("aria-label", "Move route details with arrow keys");
			let s = document.createElement("button");
			s.type = "button", s.className = "public-route-details__close";
			let c = e.dataset.minimized === "true";
			s.textContent = c ? "＋" : "−", s.setAttribute("aria-label", c ? "Expand route details" : "Minimize route details"), s.setAttribute("aria-expanded", String(!c)), s.addEventListener("click", () => {
				e.dataset.minimized = String(!c), Q(), e.querySelector("button[aria-expanded]")?.focus({ preventScroll: !0 });
			}), o.append(t, s, a);
			let l = document.createElement("div");
			l.className = "public-route-details__body", l.hidden = c, l.append(...r.textContent ? [r] : [], ...n.length ? [i] : []), e.replaceChildren(o, l);
		}, $ = [...document.querySelectorAll("[data-public-variant]")];
		ge = me($[0]?.parentElement ?? null);
		let ye = (e) => {
			let t = x.find((t) => t.id === e);
			if (!t || !C.variants?.some((t) => t.id === e)) return !1;
			m.execute({
				type: "variant.select",
				variantId: e
			}, { history: "ignore" }), T = y(m.document), k?.remove(), Y(), W.setDocument(T), W.fitToRoute(), G(), _e();
			let n = `${(t.distanceMeters / 1e3).toFixed(1)} km${_(T) > 1 ? ` · ${_(T)} laps` : ""}${u(T).length ? ` · ${u(T).map((e) => `${e.name || "Circuit"} ×${e.laps}`).join(" · ")}` : ""}`, r = `${t.elevationGainMeters} m`;
			for (let [e, i] of [["[data-public-route-name]", oe(t.name)], ["[data-public-route-summary]", `${n} · ${r} climbing`]]) {
				let t = document.querySelector(e);
				t && (t.textContent = i);
			}
			for (let t of $) t.setAttribute("aria-current", String(t.dataset.publicVariant === e));
			let i = document.querySelector("[data-public-gpx]");
			if (i) {
				let t = new URL(i.href);
				t.searchParams.set("variant", e), i.href = t.href;
			}
			return !0;
		};
		for (let e of $) e.addEventListener("click", (t) => {
			if (t.button !== 0 || t.metaKey || t.ctrlKey || t.shiftKey || t.altKey || !C.variants?.some((t) => t.id === e.dataset.publicVariant)) return;
			t.preventDefault();
			let n = window.scrollY;
			if (ye(e.dataset.publicVariant)) {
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
			e !== T.activeVariantId && ye(e);
		}), G(), _e();
	}
}
//#endregion

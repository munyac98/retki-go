import { A as e, At as t, B as n, Bt as r, C as i, Ct as a, D as o, Dt as s, E as c, Et as l, Ft as u, G as d, Gt as f, H as p, Ht as m, I as h, It as g, J as _, K as v, L as y, Lt as b, M as x, Mt as S, N as C, Nt as w, O as T, Ot as E, Pt as D, Q as O, Rt as k, S as A, St as ee, T as j, Tt as te, U as ne, Ut as M, V as re, Vt as N, W as ie, Wt as P, X as ae, Y as F, Z as I, _ as oe, _t as se, a as ce, at as le, b as L, bt as ue, c as de, ct as R, d as fe, dt as pe, et as z, f as B, ft as me, g as he, gt as ge, h as _e, ht as ve, i as ye, it as be, j as V, jt as xe, k as Se, kt as Ce, l as we, lt as Te, m as Ee, mt as De, n as H, nt as Oe, o as ke, ot as Ae, p as je, pt as Me, q as Ne, r as Pe, rt as Fe, st as Ie, t as Le, tt as Re, u as ze, ut as Be, v as Ve, vt as He, w as Ue, wt as We, x as Ge, y as Ke, yt as qe, z as Je, zt as Ye } from "./stop-popup-BgAlIcQO.js";
import { a as Xe, c as Ze, i as Qe, l as $e, n as et, o as tt, r as nt, s as rt, t as it } from "./mapper-shared-D9TN81mb.js";
//#region web/mapper/upstream/packages/engine/src/routing/result-cache.ts
var at = class {
	maximumEntries;
	#e = /* @__PURE__ */ new Map();
	constructor(e = 128) {
		if (this.maximumEntries = e, !Number.isInteger(e) || e < 1) throw RangeError("A routing cache needs at least one entry.");
	}
	get(e) {
		let t = this.#e.get(e);
		if (t) return this.#e.delete(e), this.#e.set(e, t), t;
	}
	set(e, t) {
		for (this.#e.delete(e), this.#e.set(e, t); this.#e.size > this.maximumEntries;) {
			let e = this.#e.keys().next().value;
			if (e === void 0) return;
			this.#e.delete(e);
		}
	}
};
function ot(e, t) {
	return `${e}:${st(t)}`;
}
function st(e) {
	return Array.isArray(e) ? `[${e.map(st).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${st(t)}`).join(",")}}` : JSON.stringify(e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/routing/route-planner.ts
var ct = class {
	editor;
	provider;
	options;
	#e = { status: "idle" };
	#t;
	#n;
	#r;
	#i = [];
	#a;
	#o = /* @__PURE__ */ new Map();
	#s = /* @__PURE__ */ new Set();
	#c;
	#l;
	#u;
	#d;
	constructor(e, t, n = {}) {
		this.editor = e, this.provider = t, this.options = n, this.#l = n.createId ?? (() => crypto.randomUUID()), this.#u = n.debounceMs ?? 250, this.#d = n.resultCache ?? new at(), this.#r = ft(e.document), this.rememberDocumentPairs(e.document), this.#c = e.subscribe((e, t) => {
			e.geometryLocked ? this.cancelRouting() : (t.type === "history.undo" || t.type === "history.redo") && ft(e) !== this.#r || t.type === "document.replace" ? (this.#r = ft(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting(), mt(e).some(([t, n]) => !vt(e, t, n)) && this.schedule()) : (t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : []).some((e) => e.type === "variant.add" && !!e.path || e.type === "variant.select" || e.type === "variant.remove" || e.type === "variant.branch.add") ? (this.#r = ft(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting()) : dt(e, t, this.#r) && (this.#r = ft(e), this.schedule());
		}), !e.document.geometryLocked && e.document.waypoints.length >= 2 && this.schedule();
	}
	get state() {
		return this.#e;
	}
	subscribe(e) {
		return this.#s.add(e), () => this.#s.delete(e);
	}
	recalculate() {
		this.#o.clear(), this.schedule();
	}
	async insertWaypoint(e, t) {
		let { segmentId: n, coordinate: r } = e, i = this.editor.document, a = i.segments.find((e) => e.id === n), o = i.waypoints.find((e) => e.id === a?.startWaypointId), s = i.waypoints.find((e) => e.id === a?.endWaypointId);
		if (!a || !o || !s) throw Error("The route changed. Search for stops again.");
		let c = new AbortController(), l = AbortSignal.any([t, c.signal]);
		try {
			let t = await Promise.all([[o.coordinate, r], [r, s.coordinate]].map(async (e) => {
				let t = (await this.routeRequest({
					waypoints: e,
					...this.options.profileId ? { profileId: this.options.profileId } : {},
					...this.options.routingOptions ? { options: this.options.routingOptions } : {}
				}, l)).routes.find((e) => e.legs.length === 1);
				if (!t) throw Error(`${this.provider.id} returned no route leg.`);
				return t.legs[0];
			}));
			if (l.throwIfAborted(), this.editor.document !== i) throw Error("The route changed. Add the stop again.");
			let n = this.editor.execute(e), a = n.waypoints.find((e) => !i.waypoints.some((t) => t.id === e.id));
			return this.replacePairs(n, /* @__PURE__ */ new Map([[ht(o, a), t[0]], [ht(a, s), t[1]]])), this.acceptCurrentGeometry(), this.editor.document;
		} catch (e) {
			throw c.abort(), e;
		}
	}
	acceptCurrentGeometry() {
		this.#r = ft(this.editor.document), this.rememberDocumentPairs(this.editor.document), this.#i = [], this.#a = void 0, this.cancelRouting(), this.editor.document.segments.length > 0 && this.setSuccess(0);
	}
	selectAlternative(e) {
		let t = this.#i[e];
		if (!t) throw RangeError(`Route alternative ${e} was not found.`);
		if (this.#a) {
			let [e, n] = this.#a, r = this.editor.document, i = r.waypoints.find(({ id: t }) => t === e), a = r.waypoints.find(({ id: e }) => e === n), o = t.legs[0];
			if (!i || !a || !o) throw Error("The route changed before selecting an alternative.");
			this.replacePairs(r, /* @__PURE__ */ new Map([[ht(i, a), o]])), this.#o.set(ht(i, a), gt(i, a));
		} else this.applyCandidate(this.editor.document, t);
		this.setSuccess(e);
	}
	async recalculateSegment(e) {
		this.#t && clearTimeout(this.#t), this.#t = void 0, this.#n?.abort();
		let t = this.editor.document, n = t.segments.find(({ id: t }) => t === e), r = t.waypoints.find(({ id: e }) => e === n?.startWaypointId), i = t.waypoints.find(({ id: e }) => e === n?.endWaypointId);
		if (!n || !r || !i) {
			this.setState({
				status: "error",
				error: /* @__PURE__ */ Error(`Segment ${e} was not found.`)
			});
			return;
		}
		let a = new AbortController();
		this.#n = a, this.setState({
			status: "routing",
			pendingLegs: [_t(r, i)]
		});
		try {
			let n = await this.routeRequest({
				waypoints: [r.coordinate, i.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, a.signal), o = n.routes[0]?.legs[0];
			if (!o) throw Error(`${this.provider.id} returned no route leg.`);
			if (a.signal.aborted || ft(this.editor.document) !== ft(t)) return;
			this.editor.execute({
				type: "segments.replace",
				segments: t.segments.map((t) => t.id === e ? this.createSegment(r, i, o, t) : t)
			}, { history: "ignore" }), this.#o.set(ht(r, i), gt(r, i)), this.#a = [r.id, i.id], this.#i = n.routes, this.setSuccess(0);
		} catch (e) {
			if (a.signal.aborted) return;
			this.setState({
				status: "error",
				error: e instanceof Error ? e : Error(String(e))
			});
		} finally {
			this.#n === a && (this.#n = void 0);
		}
	}
	destroy() {
		this.#c(), this.cancelRouting(), this.#s.clear();
	}
	cancelRouting() {
		this.#t && clearTimeout(this.#t), this.#t = void 0, this.#n?.abort(), this.#n = void 0, this.#e.status !== "idle" && this.setState({ status: "idle" });
	}
	schedule() {
		this.#t && clearTimeout(this.#t), this.#n?.abort(), this.#i = [], this.#a = void 0, this.#t = setTimeout(() => {
			this.#t = void 0, this.route(this.editor.document);
		}, this.#u);
	}
	async route(e) {
		if (e.waypoints.length < 2) {
			this.#o.clear(), this.#i = [], this.#a = void 0, this.editor.execute({
				type: "segments.replace",
				segments: []
			}, { history: "ignore" }), this.setState({ status: "idle" });
			return;
		}
		let t = mt(e).filter(([t, n]) => this.#o.get(ht(t, n)) !== gt(t, n) || !vt(e, t, n));
		if (t.length === 0) {
			this.setState({
				status: "success",
				providerId: this.provider.id,
				routeCount: 1,
				selectedIndex: 0,
				alternatives: []
			});
			return;
		}
		let n = new AbortController();
		this.#n = n, this.setState({
			status: "routing",
			pendingLegs: t.map(([e, t]) => _t(e, t))
		});
		try {
			this.#o.size === 0 && e.segments.length === 0 ? await this.routeAll(e, n.signal) : await this.routePairs(e, t, n.signal);
		} catch (e) {
			if (n.signal.aborted) return;
			this.setState({
				status: "error",
				error: e instanceof Error ? e : Error(String(e))
			});
		} finally {
			this.#n === n && (this.#n = void 0);
		}
	}
	async routeAll(e, t) {
		let n = mt(e), r = (await this.routeRequest({
			waypoints: pt(e),
			...this.options.profileId ? { profileId: this.options.profileId } : {},
			...this.options.alternatives ? { alternatives: this.options.alternatives } : {},
			...this.options.routingOptions ? { options: this.options.routingOptions } : {}
		}, t)).routes.filter(({ legs: e }) => e.length === n.length), i = r[0];
		if (!i) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
		t.aborted || ft(this.editor.document) !== ft(e) || (this.#i = r, this.#a = void 0, this.applyCandidate(e, i), this.rememberRoutedPairs(e), this.setSuccess(0));
	}
	async routePairs(e, t, n) {
		let r = t.length === 1 ? this.options.alternatives : void 0, i = await Promise.all(t.map(async ([e, t]) => {
			let i = (await this.routeRequest({
				waypoints: [e.coordinate, t.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...r ? { alternatives: r } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, n)).routes.filter(({ legs: e }) => e.length === 1), a = i[0]?.legs[0];
			if (!a) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
			return {
				start: e,
				end: t,
				leg: a,
				candidates: i
			};
		}));
		if (n.aborted || ft(this.editor.document) !== ft(e)) return;
		this.replacePairs(e, new Map(i.map(({ start: e, end: t, leg: n }) => [ht(e, t), n])));
		for (let { start: e, end: t } of i) this.#o.set(ht(e, t), gt(e, t));
		this.forgetRemovedPairs(e);
		let a = i[0];
		a && i.length === 1 ? (this.#i = a.candidates, this.#a = [a.start.id, a.end.id], this.setSuccess(0)) : (this.#i = [], this.#a = void 0, this.setState({
			status: "success",
			providerId: this.provider.id,
			routeCount: 1,
			selectedIndex: 0,
			alternatives: []
		}));
	}
	applyCandidate(e, t) {
		let n = mt(e), r = [];
		for (let i = 0; i < n.length; i += 1) {
			let [a, o] = n[i] ?? [], s = t.legs[i];
			if (!a || !o || !s) continue;
			let c = e.segments.find((e) => e.startWaypointId === a.id && e.endWaypointId === o.id);
			r.push(this.createSegment(a, o, s, c));
		}
		this.editor.execute({
			type: "segments.replace",
			segments: r
		}, { history: "ignore" });
	}
	replacePairs(e, t) {
		let n = mt(e).flatMap(([n, r]) => {
			let i = t.get(ht(n, r));
			if (i) return [this.createSegment(n, r, i, vt(e, n, r))];
			let a = vt(e, n, r);
			return a ? [a] : [];
		});
		this.editor.execute({
			type: "segments.replace",
			segments: n
		}, { history: "ignore" });
	}
	rememberDocumentPairs(e) {
		this.#o.clear();
		for (let [t, n] of mt(e)) vt(e, t, n) && this.#o.set(ht(t, n), gt(t, n));
	}
	rememberRoutedPairs(e) {
		this.#o.clear();
		for (let [t, n] of mt(e)) this.#o.set(ht(t, n), gt(t, n));
	}
	forgetRemovedPairs(e) {
		let t = new Set(mt(e).map(([e, t]) => ht(e, t)));
		for (let e of this.#o.keys()) t.has(e) || this.#o.delete(e);
	}
	async routeRequest(e, t) {
		let n = ot(this.provider.id, e), r = this.#d.get(n);
		if (r) return r;
		let i = await this.provider.route(e, { signal: t });
		return t.aborted || this.#d.set(n, i), i;
	}
	setSuccess(e) {
		this.setState({
			status: "success",
			providerId: this.provider.id,
			routeCount: this.#i.length,
			selectedIndex: e,
			alternatives: this.#i.map(lt)
		});
	}
	createSegment(e, t, n, r) {
		return {
			id: r?.id ?? this.#l(),
			startWaypointId: e.id,
			endWaypointId: t.id,
			geometry: n.geometry,
			source: {
				providerId: this.provider.id,
				...this.options.profileId ? { profileId: this.options.profileId } : {}
			},
			...n.distanceMeters === void 0 ? {} : { distanceMeters: n.distanceMeters },
			...n.durationSeconds === void 0 ? {} : { durationSeconds: n.durationSeconds },
			...n.elevations === void 0 ? {} : { elevations: n.elevations }
		};
	}
	setState(e) {
		this.#e = e;
		for (let t of this.#s) t(e);
	}
};
function lt(e, t) {
	return {
		index: t,
		geometry: e.geometry,
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { climbingMeters: ut(e.elevations) }
	};
}
function ut(e) {
	let t = 0;
	for (let n = 1; n < e.length; n += 1) t += Math.max(0, (e[n] ?? 0) - (e[n - 1] ?? 0));
	return t;
}
function dt(e, t, n) {
	return t.type === "command" && t.command.type === "segments.replace" ? !1 : ft(e) !== n;
}
function ft(e) {
	let t = e.waypoints.map(({ id: e, coordinate: t }) => `${e}:${t.longitude},${t.latitude}`).join(";");
	return `${e.activeVariantId ?? "primary"}:${e.closed ? "closed" : "open"}:${t}`;
}
function pt(e) {
	let t = e.waypoints.map(({ coordinate: e }) => e), n = t[0];
	return e.closed && n ? [...t, n] : t;
}
function mt(e) {
	let t = [];
	for (let n = 0; n < e.waypoints.length - 1; n += 1) {
		let r = e.waypoints[n], i = e.waypoints[n + 1];
		r && i && t.push([r, i]);
	}
	let n = e.waypoints[0], r = e.waypoints.at(-1);
	return e.closed && n && r && t.push([r, n]), t;
}
function ht(e, t) {
	return `${e.id}->${t.id}`;
}
function gt(e, t) {
	return [e, t].map(({ coordinate: e }) => `${e.longitude},${e.latitude}`).join(";");
}
function _t(e, t) {
	return {
		startWaypointId: e.id,
		endWaypointId: t.id,
		geometry: {
			type: "LineString",
			coordinates: [e.coordinate, t.coordinate]
		}
	};
}
function vt(e, t, n) {
	return e.segments.find(({ startWaypointId: e, endWaypointId: r }) => e === t.id && r === n.id);
}
//#endregion
//#region web/mapper/CustomCursorPicker.tsx
var U = se(), W = qe();
function yt({ selected: e }) {
	let n = (0, U.useSyncExternalStore)(b, D, () => null), [r, i] = (0, U.useState)(!1), [a, o] = (0, U.useState)(""), s = (0, U.useRef)(0);
	(0, U.useEffect)(() => () => {
		s.current++;
	}, []);
	async function c(e) {
		let n = ++s.current, r = Ce();
		i(!0), o("");
		try {
			let i = await w(e);
			if (n !== s.current) {
				u(i);
				return;
			}
			let a = Ce() === r;
			g(i), a && t("custom");
		} catch (e) {
			n === s.current && o(e.message);
		} finally {
			n === s.current && i(!1);
		}
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "route-custom-cursor",
		children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Use your own image" }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "route-custom-cursor__controls",
			children: [
				/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: "A face, bike, pet—whatever. PNG, JPG, WebP or GIF, up to 2 MB and 2048 × 2048 pixels. Saved with the route. When the route is shared, public viewers can see this image."
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Choose image", /* @__PURE__ */ (0, W.jsx)("input", {
					type: "file",
					accept: "image/png,image/jpeg,image/webp,image/gif",
					disabled: r,
					onChange: (e) => {
						let t = e.target.files?.[0];
						e.target.value = "", t && c(t);
					}
				})] }),
				r && /* @__PURE__ */ (0, W.jsx)("p", {
					role: "status",
					children: "Preparing image…"
				}),
				a && /* @__PURE__ */ (0, W.jsx)("p", {
					className: "notice is-error",
					role: "alert",
					children: a
				}),
				n && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("div", {
						className: "route-custom-cursor__preview",
						children: [
							/* @__PURE__ */ (0, W.jsx)("img", {
								src: n.stillURL,
								alt: "Your custom route marker",
								className: n.circle ? "is-circle" : ""
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								"aria-pressed": e === "custom",
								onClick: () => t("custom"),
								children: "Use custom image"
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								disabled: r,
								onClick: () => {
									g(null), t("dot"), o("");
								},
								children: "Remove"
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Size ",
							/* @__PURE__ */ (0, W.jsxs)("output", { children: [n.size, " px"] }),
							/* @__PURE__ */ (0, W.jsx)("input", {
								"aria-label": "Custom marker size",
								type: "range",
								min: "16",
								max: "64",
								step: "1",
								value: n.size,
								onChange: (e) => S({ size: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Vertical position ",
							/* @__PURE__ */ (0, W.jsxs)("output", { children: [n.offset, " px"] }),
							/* @__PURE__ */ (0, W.jsx)("input", {
								"aria-label": "Custom marker vertical position",
								type: "range",
								min: "-32",
								max: "32",
								step: "1",
								value: n.offset,
								onChange: (e) => S({ offset: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Shape", /* @__PURE__ */ (0, W.jsxs)("select", {
						value: n.circle ? "circle" : "original",
						onChange: (e) => S({ circle: e.target.value === "circle" }),
						children: [/* @__PURE__ */ (0, W.jsx)("option", {
							value: "original",
							children: "Original"
						}), /* @__PURE__ */ (0, W.jsx)("option", {
							value: "circle",
							children: "Circle crop"
						})]
					})] }),
					/* @__PURE__ */ (0, W.jsxs)("label", {
						className: "route-custom-cursor__checkbox",
						children: [/* @__PURE__ */ (0, W.jsx)("input", {
							type: "checkbox",
							checked: n.flip,
							onChange: (e) => S({ flip: e.target.checked })
						}), "Flip with travel direction"]
					})
				] })
			]
		})]
	});
}
//#endregion
//#region web/mapper/MemeMode.tsx
function bt({ points: e, onPoint: n, onPlaying: r, getMap: i, onControls: a, presentation: o, onPresentationChange: c, musicEnabled: l = !1, comparisonSplits: u, fitPadding: d }) {
	let [f] = (0, U.useState)(() => o ?? ue), [p, m] = (0, U.useState)(!1), [h, _] = (0, U.useState)(f.enabled), [v, y] = (0, U.useState)(f.repeat), [x, S] = (0, U.useState)(f.music), [C, w] = (0, U.useState)(f.beatOffset), T = (0, U.useSyncExternalStore)(b, D, () => null), [O, k] = (0, U.useState)(!1), [A, ee] = (0, U.useState)(!1), [j, ne] = (0, U.useState)(f.speed), [M, re] = (0, U.useState)(String(f.bpm)), [N, ie] = (0, U.useState)(f.intensity), P = Math.max(40, Math.min(240, Number(M) || 128)), [ae, F] = (0, U.useState)(!1), I = (0, U.useRef)(null), oe = (0, U.useRef)(null), se = (0, U.useRef)([]), ce = (0, U.useRef)(f.beatOffset), le = (0, U.useRef)({
		speed: j,
		bpm: P,
		intensity: N,
		repeat: v
	});
	le.current = {
		speed: j,
		bpm: P,
		intensity: N,
		repeat: v
	};
	let L = (0, U.useRef)(!1), de = (0, U.useRef)(!1), R = (0, U.useRef)(null), fe = (0, U.useRef)(null), z = (0, U.useCallback)((e) => {
		fe.current = e;
	}, []), B = (0, U.useCallback)(() => {
		I.current?.pause(), R.current?.pause(), fe.current?.pause();
	}, []);
	(0, U.useEffect)(() => (a?.({ pause: B }), () => a?.(null)), [B, a]), (0, U.useEffect)(() => {
		let t = null, a = () => {
			let e = i();
			return !t && e && (t = pe(e, B), oe.current = t), t;
		}, o = ve(e, (e) => {
			n(e), l && e && L.current && I.current && a()?.show(e, I.current.time() - ce.current, le.current.bpm, le.current.intensity);
		}, (e) => {
			L.current = e, k(e), r(e), e || (de.current || I.current?.pause(), t?.reset());
		});
		o.setSpeed(le.current.speed), o.setRepeat(le.current.repeat), R.current = o, ee(o.available);
		let s = () => {
			document.hidden && B();
		};
		return document.addEventListener("visibilitychange", s), () => {
			o.destroy(), t?.destroy(), oe.current = null, R.current = null, document.removeEventListener("visibilitychange", s);
		};
	}, [
		e,
		n,
		r,
		i,
		B,
		l
	]), (0, U.useEffect)(() => {
		R.current?.setSpeed(j);
	}, [j]), (0, U.useEffect)(() => {
		R.current?.setRepeat(v);
	}, [v]), (0, U.useEffect)(() => {
		N === 0 && oe.current?.reset();
	}, [N]);
	let he = (0, U.useCallback)((e) => {
		R.current?.pause(), I.current = e, F(!!e);
	}, []), _e = (0, U.useCallback)((e) => {
		de.current = !0;
		try {
			e ? R.current?.play() : R.current?.pause();
		} finally {
			de.current = !1;
		}
	}, []);
	function ye() {
		let e = performance.now(), t = se.current.at(-1);
		ce.current = Math.min(120, I.current?.time() ?? 0), w(ce.current), (t === void 0 || e - t >= 2e3) && (se.current = []), se.current = [...se.current.slice(-7), e];
		let n = De(se.current);
		n && re(String(n));
	}
	function be(e) {
		let t = Me(ce.current, e, P);
		ce.current = t, w(t);
	}
	let V = (0, U.useSyncExternalStore)(xe, Ce, () => "dot");
	return (0, U.useEffect)(() => {
		g(We(f.custom)), t(f.cursor), m(!0);
	}, [f]), (0, U.useEffect)(() => {
		p && c?.({
			version: 1,
			enabled: h,
			repeat: v,
			cursor: V,
			speed: j,
			bpm: P,
			intensity: N,
			beatOffset: C,
			music: x,
			custom: te(T)
		});
	}, [
		p,
		h,
		v,
		V,
		j,
		P,
		N,
		C,
		x,
		T,
		c
	]), /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group route-cursor-picker",
		onToggle: (e) => {
			e.currentTarget.open || B();
		},
		children: [/* @__PURE__ */ (0, W.jsxs)("summary", { children: ["Meme mode ", /* @__PURE__ */ (0, W.jsx)("small", { children: "Experiment" })] }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: "Choose how this route looks when shared. Save the route to update its public presentation."
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", {
					className: "route-custom-cursor__checkbox",
					children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: h,
						onChange: (e) => _(e.target.checked)
					}), "Show this presentation on the public page"]
				}),
				/* @__PURE__ */ (0, W.jsx)(He, {
					playing: O,
					disabled: !A,
					repeat: v,
					onRepeatChange: y,
					onPlayPause: () => {
						O ? R.current?.pause() : I.current ? I.current.play() : R.current?.play();
					},
					onRestart: () => {
						R.current?.restart(), I.current?.restart();
					}
				}),
				/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: A ? `One lap in ${Math.round(60 / j)} seconds. ${v === "loop" ? "Loops until paused." : "Stops at the finish."}` : "Draw or import a route to play it."
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", {
					className: "route-music__slider",
					children: [
						"Playback speed ",
						/* @__PURE__ */ (0, W.jsxs)("output", { children: [j, "×"] }),
						/* @__PURE__ */ (0, W.jsx)("input", {
							"aria-label": "Playback speed",
							type: "range",
							min: ".5",
							max: "16",
							step: ".5",
							value: j,
							onChange: (e) => ne(Number(e.target.value))
						})
					]
				}),
				/* @__PURE__ */ (0, W.jsx)(ge, {
					fitPadding: d,
					points: e,
					getMap: i,
					splits: u,
					onControls: z,
					onStart: () => {
						B(), n(null);
					}
				}),
				l && /* @__PURE__ */ (0, W.jsx)(me, {
					initialClip: f.music,
					onClipChange: S,
					onReady: he,
					onPlaying: _e
				}),
				l && ae && /* @__PURE__ */ (0, W.jsxs)("div", {
					className: "route-music__settings",
					children: [
						/* @__PURE__ */ (0, W.jsxs)("div", {
							className: "route-music__row",
							children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Tempo (BPM)", /* @__PURE__ */ (0, W.jsx)("input", {
								type: "number",
								min: "40",
								max: "240",
								step: ".1",
								value: M,
								onChange: (e) => re(e.target.value),
								onBlur: () => re(String(P))
							})] }), /* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								onClick: ye,
								children: "Tap beat"
							})]
						}),
						/* @__PURE__ */ (0, W.jsxs)("label", {
							className: "route-music__slider",
							children: [
								"Camera pulse ",
								/* @__PURE__ */ (0, W.jsx)("output", { children: N === 0 ? "Off" : `${Math.round(N / .6 * 100)}%` }),
								/* @__PURE__ */ (0, W.jsx)("input", {
									"aria-label": "Camera pulse intensity",
									type: "range",
									min: "0",
									max: ".6",
									step: ".05",
									value: N,
									onChange: (e) => ie(Number(e.target.value))
								})
							]
						}),
						/* @__PURE__ */ (0, W.jsxs)("div", {
							className: "route-music__row",
							role: "group",
							"aria-label": "Adjust beat timing",
							children: [/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								onClick: () => be(-.025),
								children: "25 ms earlier"
							}), /* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								onClick: () => be(.025),
								children: "25 ms later"
							})]
						}),
						/* @__PURE__ */ (0, W.jsx)("p", {
							className: "control-hint",
							children: "Set the tempo, then tap on the beat to align it. Use the timing buttons to fine-tune. This follows your tempo, not automatic audio detection. Reduced motion disables camera movement; dragging pauses the preview."
						})
					]
				}),
				/* @__PURE__ */ (0, W.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, W.jsx)("legend", {
					className: "visually-hidden",
					children: "Moving route marker"
				}), /* @__PURE__ */ (0, W.jsx)("div", {
					className: "route-cursor-picker__choices",
					children: E.map((e) => /* @__PURE__ */ (0, W.jsxs)("label", { children: [
						/* @__PURE__ */ (0, W.jsx)("input", {
							type: "radio",
							name: "route-cursor",
							value: e.id,
							checked: V === e.id,
							onChange: () => t(e.id)
						}),
						/* @__PURE__ */ (0, W.jsx)("span", {
							className: "route-cursor-picker__art",
							"aria-hidden": "true",
							dangerouslySetInnerHTML: { __html: s(e.id, !1) }
						}),
						/* @__PURE__ */ (0, W.jsx)("span", { children: e.label })
					] }, e.id))
				})] }),
				/* @__PURE__ */ (0, W.jsx)(yt, { selected: V }),
				/* @__PURE__ */ (0, W.jsxs)("small", {
					className: "control-hint",
					children: [
						"Animal artwork from ",
						/* @__PURE__ */ (0, W.jsx)("a", {
							href: "https://github.com/tonybaloney/vscode-pets#credits",
							target: "_blank",
							rel: "noopener noreferrer",
							children: "VS Code Pets"
						}),
						"."
					]
				})
			]
		})]
	});
}
//#endregion
//#region web/mapper/circuit-selection.ts
function xt(e, t) {
	let n = r(e), i, a = Infinity;
	for (let e = 1; e < n.length; e++) {
		let r = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, o = et(r, nt(r, t));
		if (!o) continue;
		let s = Xe(t, o);
		s < a && (a = s, i = o);
	}
	if (!i || a > 30) return;
	let o = [], s = 0, c;
	for (let e = 1; e < n.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, r = Xe(t.coordinates[0], t.coordinates[1]), a = nt(t, i), l = et(t, a), u = Xe(i, l);
		u <= 10 ? (!c || u < c.distance) && (c = {
			metres: s + r * a,
			distance: u,
			coordinate: l
		}) : c &&= (o.push(c), void 0), c && Xe(i, t.coordinates[1]) > 10 && (o.push(c), c = void 0), s += r;
	}
	c && o.push(c);
	for (let e = 1; e < o.length; e++) {
		let t = o[e - 1], n = o[e];
		if (n.metres - t.metres >= 50 && Xe(t.coordinate, n.coordinate) <= 20) return [t.metres / s, n.metres / s];
	}
}
//#endregion
//#region web/mapper/upstream/editor/ColorPicker.tsx
var St = p(), Ct = ne(), wt = [
	"#285b4d",
	"#059669",
	"#84cc16",
	"#facc15",
	"#f97316",
	"#dc2626",
	"#e11d48",
	"#db2777",
	"#8b5cf6",
	"#2563eb",
	"#0891b2",
	"#111827",
	"#64748b",
	"#ffffff"
];
function Tt({ value: e, compact: t = !1, onChange: n, "aria-label": r = "Color" }) {
	let [i, a] = (0, U.useState)(!1), [o, s] = (0, U.useState)(e), [c, l] = (0, U.useState)({
		top: 0,
		left: 0
	}), u = (0, U.useRef)(null), d = (0, U.useRef)(null), f = (0, U.useRef)(null), p = (0, U.useRef)(""), m = (0, U.useId)(), h = /^#[0-9a-f]{6}$/i.test(o);
	(0, U.useEffect)(() => {
		s(e);
	}, [e]), (0, U.useEffect)(() => {
		if (!i) return;
		let e = () => {
			let e = u.current.getBoundingClientRect(), t = d.current?.offsetHeight ?? 260;
			l({
				left: Math.max(8, Math.min(e.left, window.innerWidth - 264)),
				top: e.bottom + t + 16 <= window.innerHeight ? e.bottom + 8 : Math.max(8, e.top - t - 8)
			});
		};
		e(), f.current?.focus({ preventScroll: !0 });
		let t = (e) => {
			!d.current?.contains(e.target) && !u.current?.contains(e.target) && a(!1);
		}, n = (e) => {
			e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), a(!1), u.current?.focus({ preventScroll: !0 }));
		};
		return document.addEventListener("pointerdown", t), document.addEventListener("keydown", n, !0), window.addEventListener("resize", e), document.addEventListener("scroll", e, !0), () => {
			document.removeEventListener("pointerdown", t), document.removeEventListener("keydown", n, !0), window.removeEventListener("resize", e), document.removeEventListener("scroll", e, !0);
		};
	}, [i]);
	function g() {
		h && o.toLowerCase() !== e.toLowerCase() && n(o.toLowerCase(), p.current);
	}
	return /* @__PURE__ */ (0, W.jsxs)("span", {
		className: `color-control${t ? " is-compact" : ""}`,
		children: [/* @__PURE__ */ (0, W.jsxs)("button", {
			ref: u,
			type: "button",
			className: "color-trigger",
			"aria-label": r,
			title: `${r}: ${e.toUpperCase()}`,
			"aria-expanded": i,
			"aria-controls": i ? m : void 0,
			"aria-haspopup": "dialog",
			onClick: () => {
				p.current = crypto.randomUUID(), s(e), a(!i);
			},
			children: [/* @__PURE__ */ (0, W.jsx)("span", {
				className: "color-chip",
				style: { background: e }
			}), /* @__PURE__ */ (0, W.jsx)("span", {
				className: "color-value",
				children: e.toUpperCase()
			})]
		}), i && (0, Ct.createPortal)(/* @__PURE__ */ (0, W.jsxs)("div", {
			ref: d,
			id: m,
			role: "dialog",
			"aria-label": `${r} picker`,
			className: "retki-color-popover",
			style: c,
			children: [
				/* @__PURE__ */ (0, W.jsxs)("div", {
					className: "color-popover-heading",
					children: [/* @__PURE__ */ (0, W.jsx)("span", { children: r }), /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						"aria-label": "Close color picker",
						onClick: () => {
							a(!1), u.current?.focus();
						},
						children: "×"
					})]
				}),
				/* @__PURE__ */ (0, W.jsx)("div", {
					className: "color-palette",
					"aria-label": "Preset colors",
					children: wt.map((t) => /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						"aria-label": `Use ${t}`,
						"aria-pressed": e.toLowerCase() === t,
						style: { background: t },
						onClick: () => {
							n(t, p.current), a(!1), u.current?.focus({ preventScroll: !0 });
						}
					}, t))
				}),
				/* @__PURE__ */ (0, W.jsxs)("div", {
					className: "color-custom-row",
					children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Hex color", /* @__PURE__ */ (0, W.jsx)("input", {
						ref: f,
						value: o,
						maxLength: 7,
						spellCheck: !1,
						"aria-invalid": !h,
						onChange: (e) => s(e.target.value),
						onBlur: g,
						onKeyDown: (e) => {
							e.key === "Enter" && h && (e.preventDefault(), g(), a(!1), u.current?.focus());
						}
					})] }), /* @__PURE__ */ (0, W.jsxs)("label", {
						className: "color-native",
						title: "Choose a custom color",
						children: [/* @__PURE__ */ (0, W.jsx)("span", { children: "Custom" }), /* @__PURE__ */ (0, W.jsx)("input", {
							type: "color",
							"aria-label": "Custom color",
							value: e,
							onChange: (e) => n(e.target.value, p.current)
						})]
					})]
				}),
				!h && /* @__PURE__ */ (0, W.jsx)("small", {
					role: "status",
					children: "Enter a six-digit hex color, such as #285b4d."
				})
			]
		}), document.body)]
	});
}
//#endregion
//#region web/mapper/upstream/editor/DeleteButton.tsx
function Et({ label: e, ...t }) {
	return /* @__PURE__ */ (0, W.jsx)("button", {
		...t,
		type: "button",
		className: "delete-icon-button",
		"aria-label": e,
		title: t.title ?? e,
		children: /* @__PURE__ */ (0, W.jsx)("svg", {
			width: "18",
			height: "18",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, W.jsx)("path", { d: "M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" })
		})
	});
}
//#endregion
//#region web/mapper/upstream/editor/AnnotationTypesEditor.tsx
function Dt({ editor: e, route: t }) {
	let n = [
		...t.sections,
		...t.markers,
		...(t.variants ?? []).flatMap((e) => [...e.sections ?? [], ...e.markers ?? []])
	], r = new Set(n.map((e) => e.annotationTypeId));
	function i() {
		e.execute({
			type: "annotationType.add",
			label: "Social",
			color: "#0f766e"
		});
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Section types" }), /* @__PURE__ */ (0, W.jsxs)("section", {
			className: "control-body",
			"aria-label": "Section types",
			children: [
				/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: "Edit section names and colors here. Choose a type when adding a section in the elevation profile."
				}),
				t.annotationTypes.map((t) => {
					let n = r.has(t.id);
					return /* @__PURE__ */ (0, W.jsxs)("div", {
						className: "annotation-type-row",
						children: [
							/* @__PURE__ */ (0, W.jsx)("input", {
								"aria-label": `${t.label} section type name`,
								defaultValue: t.label,
								onBlur: (n) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									label: n.target.value
								})
							}, `${t.id}:${t.label}`),
							/* @__PURE__ */ (0, W.jsx)(Tt, {
								compact: !0,
								"aria-label": `${t.label} color`,
								value: t.color,
								onChange: (n, r) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									color: n
								}, { historyGroup: r })
							}),
							/* @__PURE__ */ (0, W.jsx)(Et, {
								label: `Remove ${t.label} section type`,
								disabled: n,
								title: n ? "Remove its route annotations first" : void 0,
								onClick: () => {
									e.execute({
										type: "annotationType.remove",
										annotationTypeId: t.id
									});
								}
							})
						]
					}, t.id);
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					onClick: i,
					children: "Add section type"
				})
			]
		})]
	});
}
//#endregion
//#region web/mapper/upstream/editor/SectionSettings.tsx
function Ot({ editor: e, route: t, section: n, scope: r, onScopeChange: i, onClose: a }) {
	let o = t.variants?.filter((e) => e.id === t.activeVariantId ? t.sections.some((e) => e.id === n.id) : e.sections?.some((e) => e.id === n.id)).map((e) => e.id) ?? [], s = t.annotationTypes.find((e) => e.id === n.annotationTypeId);
	return /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "control-card",
		"aria-labelledby": "section-editor-heading",
		children: [
			/* @__PURE__ */ (0, W.jsx)("h3", {
				id: "section-editor-heading",
				children: "Selected section"
			}),
			o.length > 1 && /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Apply edits to", /* @__PURE__ */ (0, W.jsxs)("select", {
				value: r,
				onChange: (e) => i(e.target.value),
				children: [/* @__PURE__ */ (0, W.jsx)("option", {
					value: "active",
					children: "This route only"
				}), /* @__PURE__ */ (0, W.jsx)("option", {
					value: "linked",
					children: "All routes using this section"
				})]
			})] }),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, W.jsxs)("fieldset", {
				className: "section-route-scope",
				children: [/* @__PURE__ */ (0, W.jsx)("legend", { children: "Applies to routes" }), t.variants?.map((r) => {
					let i = o.includes(r.id);
					return /* @__PURE__ */ (0, W.jsxs)("label", { children: [
						/* @__PURE__ */ (0, W.jsx)("input", {
							type: "checkbox",
							checked: i,
							onChange: (i) => {
								let s = i.target.checked ? [.../* @__PURE__ */ new Set([...o, r.id])] : o.filter((e) => e !== r.id);
								e.execute({
									type: "section.variants.set",
									sectionId: n.id,
									variantIds: s
								}), r.id === t.activeVariantId && !i.target.checked && a();
							}
						}),
						/* @__PURE__ */ (0, W.jsx)("span", {
							className: "variant-swatch",
							style: { background: r.color ?? "#64748b" }
						}),
						r.name
					] }, r.id);
				})]
			}),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section name", /* @__PURE__ */ (0, W.jsx)("input", {
				defaultValue: n.name ?? "",
				onBlur: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					name: t.target.value.trim() || null
				})
			}, `${n.id}:${n.name}`)] }),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, W.jsxs)("select", {
				value: n.annotationTypeId ?? "",
				onChange: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					annotationTypeId: t.target.value || null
				}),
				children: [/* @__PURE__ */ (0, W.jsx)("option", {
					value: "",
					children: "No type"
				}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
					value: e.id,
					children: e.label
				}, e.id))]
			})] }),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section color", /* @__PURE__ */ (0, W.jsx)(Tt, {
				"aria-label": "Section color",
				value: n.style?.color ?? s?.color ?? t.style.color ?? "#2563eb",
				onChange: (t, i) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					style: { color: t }
				}, { historyGroup: i })
			})] }),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section width", /* @__PURE__ */ (0, W.jsx)("input", {
				type: "range",
				min: "2",
				max: "18",
				step: "1",
				value: n.style?.width ?? 6,
				onChange: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					style: { width: t.target.valueAsNumber }
				})
			})] }),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section opacity", /* @__PURE__ */ (0, W.jsx)("input", {
				type: "range",
				min: "0.1",
				max: "1",
				step: "0.05",
				value: n.style?.opacity ?? 1,
				onChange: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					style: { opacity: t.target.valueAsNumber }
				})
			})] }),
			/* @__PURE__ */ (0, W.jsx)(Et, {
				label: "Remove section",
				onClick: () => {
					e.execute({
						type: "section.remove",
						sectionId: n.id
					}), a();
				}
			})
		]
	});
}
//#endregion
//#region web/mapper/SectionManager.tsx
function kt({ document: e, editor: t, selectedId: n, onSelect: r, onAdd: i, onClose: a }) {
	let o = (0, U.useRef)(null), [s, c] = (0, U.useState)("active"), l = e.sections.find((e) => e.id === n), u = rt(e);
	(0, U.useEffect)(() => (o.current?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Manage sections\"]")?.focus();
		});
	}), []), (0, U.useEffect)(() => c("active"), [n]), (0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && !window.document.querySelector(".retki-color-popover") && (e.preventDefault(), a());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [a]);
	let d = (e) => e === void 0 ? "?" : String(Number((e * u / 1e3).toFixed(2)));
	return /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "retki-climb-inspector retki-section-manager",
		"aria-label": "Route sections",
		children: [
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: ["Sections ", /* @__PURE__ */ (0, W.jsx)("small", { children: e.sections.length })] }), /* @__PURE__ */ (0, W.jsx)("button", {
					ref: o,
					type: "button",
					"aria-label": "Close sections",
					onClick: a,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, W.jsx)("p", { children: "Select a section to edit its details. Add sections by selecting a distance range in the elevation profile." }),
			/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				className: "retki-section-add",
				disabled: u < 1,
				onClick: i,
				children: "Add section from profile"
			}),
			e.sections.length === 0 ? /* @__PURE__ */ (0, W.jsx)("p", { children: "No sections yet." }) : /* @__PURE__ */ (0, W.jsx)("ol", {
				"aria-label": "Saved sections",
				children: e.sections.map((t, i) => /* @__PURE__ */ (0, W.jsx)("li", { children: /* @__PURE__ */ (0, W.jsxs)("button", {
					type: "button",
					"aria-pressed": t.id === n,
					onClick: () => r(t.id),
					children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: [t.name || `Section ${i + 1}`, /* @__PURE__ */ (0, W.jsx)("small", { children: e.annotationTypes.find((e) => e.id === t.annotationTypeId)?.label || "No type" })] }), /* @__PURE__ */ (0, W.jsxs)("span", { children: [
						d(m(e, t.start)),
						"–",
						d(m(e, t.end)),
						" km"
					] })]
				}) }, t.id))
			}),
			l && /* @__PURE__ */ (0, W.jsx)(Ot, {
				editor: t,
				route: e,
				section: l,
				scope: s,
				onScopeChange: c,
				onClose: () => r(void 0)
			}, l.id),
			/* @__PURE__ */ (0, W.jsx)(Dt, {
				editor: t,
				route: e
			})
		]
	});
}
//#endregion
//#region web/mapper/DraftRecoveryPrompt.tsx
function At({ name: e, error: t, onChoose: n, stale: r = !1 }) {
	let i = (0, U.useRef)(null);
	return (0, U.useEffect)(() => {
		let e = i.current;
		return e?.showModal(), () => e?.close();
	}, []), /* @__PURE__ */ (0, W.jsxs)("dialog", {
		ref: i,
		className: "retki-draft-recovery",
		"aria-labelledby": "draft-recovery-title",
		"aria-describedby": "draft-recovery-description",
		onCancel: (e) => e.preventDefault(),
		children: [
			/* @__PURE__ */ (0, W.jsx)("h2", {
				id: "draft-recovery-title",
				children: r ? "Saved route has changed" : "Unfinished route found"
			}),
			/* @__PURE__ */ (0, W.jsx)("p", {
				id: "draft-recovery-description",
				children: r ? "There are local edits based on an older saved version. Restore them to export or save as a new route; the latest saved route will stay untouched." : /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					"You have an unfinished route on this device",
					e && e !== "Untitled route" ? `: ${e}` : "",
					". Restore it, or discard the draft and start with an empty map."
				] })
			}),
			t && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: t
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				autoFocus: !0,
				onClick: () => n(!0),
				children: "Restore draft"
			}), /* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				onClick: () => n(!1),
				children: r ? "Use latest saved route" : "Start fresh"
			})] })
		]
	});
}
//#endregion
//#region web/mapper/ProfileSectionEditor.tsx
var jt = (e) => String(Number((e / 1e3).toFixed(3)));
function Mt(e) {
	return e.segments.reduce((e, t) => e + tt(t.geometry), 0);
}
function Nt({ analysis: e, document: t, editor: n, range: r, getMap: i, onRangeChange: a, onClose: o, onAdded: s, purpose: c = "section", circuitId: l, pickingCircuit: u = !1, circuitPickError: d = "", onPickCircuit: f }) {
	(0, U.useEffect)(() => (c !== "circuit" && window.document.querySelector(".retki-range-editor input")?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Select section\"]")?.focus();
		});
	}), []);
	let p = Mt(t), [m, h] = (0, U.useState)(jt(r[0] * p)), [g, _] = (0, U.useState)(jt(r[1] * p)), [v, y] = (0, U.useState)(t.annotationTypes[0]?.id ?? ""), b = R(t).find((e) => e.id === l), [x, S] = (0, U.useState)(b?.name || ""), [C, w] = (0, U.useState)(String(b?.laps || 2)), [T, E] = (0, U.useState)("");
	(0, U.useEffect)(() => {
		h(jt(r[0] * p)), _(jt(r[1] * p)), E("");
	}, [r, p]);
	let D = Number(m) * 1e3, O = Number(g) * 1e3, k = m.trim() !== "" && g.trim() !== "" && Number.isFinite(D) && Number.isFinite(O) && D >= 0 && O > D && O <= p + .5 && O - D >= 1, A = k ? e?.range(D, Math.min(O, p)) : null, ee = k ? M(t, D / p) : void 0, j = k ? M(t, Math.min(O, p) / p) : void 0;
	(0, U.useEffect)(() => {
		a(k && !u ? D / p : null, k && !u ? Math.min(O, p) / p : null);
	}, [
		m,
		g,
		p,
		k,
		u
	]), (0, U.useEffect)(() => {
		let e = i();
		if (!e) return;
		let n = [];
		if (ee && j && !u) {
			let e = t.segments.findIndex((e) => e.id === ee.segmentId), r = t.segments.findIndex((e) => e.id === j.segmentId);
			for (let i = e; i <= r; i++) {
				let a = Qe(t.segments[i].geometry, i === e ? ee.offset : 0, i === r ? j.offset : 1);
				for (let e of a.coordinates) n.push([e.longitude, e.latitude]);
			}
		}
		let r = F(e, "retki-profile-selection");
		return r.show(n, "#0f766e"), () => r.destroy();
	}, [
		t.segments,
		m,
		g,
		u
	]), (0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && (e.preventDefault(), o());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [o]);
	let te = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["From (km)", /* @__PURE__ */ (0, W.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: m,
		onChange: (e) => {
			h(e.target.value), E("");
		},
		onBlur: () => {
			m.trim() !== "" && Number.isFinite(D) && h(jt(D));
		}
	})] }), /* @__PURE__ */ (0, W.jsxs)("label", { children: ["To (km)", /* @__PURE__ */ (0, W.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: g,
		onChange: (e) => {
			_(e.target.value), E("");
		},
		onBlur: () => {
			g.trim() !== "" && Number.isFinite(O) && _(jt(O));
		}
	})] })] });
	return /* @__PURE__ */ (0, W.jsxs)("form", {
		className: "retki-range-editor",
		"aria-label": c === "circuit" ? "Circuit range editor" : "Elevation section editor",
		onSubmit: (e) => {
			if (e.preventDefault(), !k || !ee || !j) E(`Choose at least 1 metre, within 0–${jt(p)} km.`);
			else if (c === "circuit") {
				let e = {
					id: l || crypto.randomUUID(),
					name: x.trim() || b?.name || `Circuit ${R(t).length + 1}`,
					start: ee,
					end: j,
					laps: Number(C)
				}, r = l ? R(t).map((t) => t.id === l ? e : t) : [...R(t), e];
				try {
					Ae({
						...t,
						extensions: {
							...t.extensions,
							"retki.circuitSections": {
								...t.extensions?.["retki.circuitSections"] || {},
								[t.activeVariantId || "primary"]: r
							}
						}
					});
				} catch (e) {
					E(e.message);
					return;
				}
				Be(n, t, r), s();
			} else v && !t.annotationTypes.some((e) => e.id === v) ? E("Choose an available section type.") : (n.execute({
				type: "section.addRange",
				start: ee,
				end: j,
				annotationTypeId: v || void 0,
				name: x.trim() || t.annotationTypes.find((e) => e.id === v)?.label || "Route section"
			}), s());
		},
		children: [
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, W.jsx)("span", { children: c === "circuit" ? "Repeat a circuit" : "Add a route section" }), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Cancel section selection",
					onClick: o,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, W.jsx)("p", { children: c === "circuit" ? u ? "Click the point where your route enters and leaves the loop. We’ll select the lap for you." : "The highlighted loop is one lap. Choose the total number of laps; the ride to and from the loop happens once." : "Drag across the elevation profile or enter a distance range." }),
			c === "circuit" && /* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				"aria-pressed": u,
				onClick: f,
				children: u ? "Waiting for a map click…" : "Choose a different loop on map"
			}),
			d && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: d
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-fields",
				children: [
					c !== "circuit" && te,
					c === "circuit" ? /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Circuit total laps", /* @__PURE__ */ (0, W.jsx)("input", {
						"aria-label": "Circuit total laps",
						type: "number",
						min: "2",
						max: "50",
						value: C,
						onChange: (e) => w(e.target.value)
					})] }) : /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, W.jsxs)("select", {
						value: v,
						onChange: (e) => y(e.target.value),
						children: [/* @__PURE__ */ (0, W.jsx)("option", {
							value: "",
							children: "No type"
						}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Name (optional)", /* @__PURE__ */ (0, W.jsx)("input", {
						value: x,
						maxLength: c === "circuit" ? 80 : 120,
						onChange: (e) => S(e.target.value)
					})] })
				]
			}),
			c === "circuit" && !u && /* @__PURE__ */ (0, W.jsxs)("details", {
				className: "retki-circuit-adjust",
				children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Adjust lap distances" }), /* @__PURE__ */ (0, W.jsx)("div", {
					className: "retki-range-fields",
					children: te
				})]
			}),
			k && !u && /* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-stats",
				"aria-label": "Selected range statistics",
				children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: [
					String(Number(((O - D) / 1e3).toFixed(3))),
					" km ",
					/* @__PURE__ */ (0, W.jsx)("small", { children: c === "circuit" ? "One lap" : "Distance" })
				] }), A ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						"↑ ",
						Math.round(A.ascentM),
						" m ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Ascent" })
					] }),
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						"↓ ",
						Math.round(A.descentM),
						" m ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Descent" })
					] }),
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						A.grade >= 0 ? "+" : "",
						A.grade.toFixed(1),
						"% ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Average grade" })
					] })
				] }) : /* @__PURE__ */ (0, W.jsx)("span", {
					className: "retki-range-no-height",
					children: "Elevation unavailable for this range."
				})]
			}),
			T && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: T
			}),
			/* @__PURE__ */ (0, W.jsx)("button", {
				className: "retki-range-add",
				type: "submit",
				disabled: c === "circuit" && u,
				children: c === "circuit" ? l ? "Update circuit" : "Add circuit" : "Add section"
			})
		]
	});
}
//#endregion
//#region web/mapper/ElevationInspector.tsx
function Pt({ analysis: e, kind: t, getMap: n, onInspect: r, onClose: i, showRanges: a, onToggleMapRanges: o }) {
	let s = e[t], c = "Descents", l = "Descent", u = "#2563eb";
	t === "climbs" && (c = "Climbs", l = "Climb", u = "#ea580c"), t === "steepDrops" && (c = "Steep drops", l = "Steep drop", u = "#b45309");
	let d = c.toLowerCase(), f = (0, U.useRef)(null), [p, m] = (0, U.useState)(!1);
	(0, U.useEffect)(() => {
		if (f.current) return Ne(f.current, ".retki-range-heading", () => n()?.getContainer().getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight - 120));
	}, []);
	let [h, g] = (0, U.useState)(null);
	return (0, U.useEffect)(() => (document.querySelector(`[aria-label="Close ${d}"]`)?.focus(), () => {
		requestAnimationFrame(() => {
			document.activeElement === document.body && document.querySelector(`[aria-label^="Inspect ${d} ("]`)?.focus();
		});
	}), [t]), (0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), i());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [i]), (0, U.useEffect)(() => {
		let r = n(), i = h === null ? void 0 : s[h];
		if (!r || !i) return;
		let a = F(r, `retki-${t}-selection`);
		return a.show(Ke(e, i.startM, i.endM), u), () => a.destroy();
	}, [
		e,
		h,
		t
	]), /* @__PURE__ */ (0, W.jsxs)("section", {
		ref: f,
		"data-minimized": p,
		className: "retki-climb-inspector",
		"aria-label": `Route ${d}`,
		children: [/* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-range-heading",
			tabIndex: 0,
			"aria-label": `Move ${d} panel with arrow keys`,
			children: [
				/* @__PURE__ */ (0, W.jsxs)("span", { children: [
					c,
					" ",
					/* @__PURE__ */ (0, W.jsx)("small", { children: s.length })
				] }),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": p ? `Expand ${d}` : `Minimize ${d}`,
					"aria-expanded": !p,
					onClick: () => m(!p),
					children: p ? "＋" : "−"
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": `Close ${d}`,
					onClick: i,
					children: "×"
				})
			]
		}), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-climb-body",
			hidden: p,
			children: [
				t !== "steepDrops" && /* @__PURE__ */ (0, W.jsxs)("label", {
					className: "retki-climb-toggle",
					children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: a,
						onChange: o
					}), `Show ${t} on map`]
				}),
				t === "steepDrops" && /* @__PURE__ */ (0, W.jsx)("p", { children: "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile." }),
				s.length === 0 ? /* @__PURE__ */ (0, W.jsx)("p", { children: `No ${d} meet these minimums.` }) : /* @__PURE__ */ (0, W.jsx)("ol", { children: s.slice(0, 20).map((e, n) => /* @__PURE__ */ (0, W.jsx)("li", { children: /* @__PURE__ */ (0, W.jsxs)("button", {
					type: "button",
					"aria-pressed": h === n,
					onClick: () => {
						g(n), r(e.startM, e.endM);
					},
					children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						l,
						" ",
						n + 1,
						/* @__PURE__ */ (0, W.jsxs)("small", { children: [
							Number((e.startM / 1e3).toFixed(1)),
							"–",
							Number((e.endM / 1e3).toFixed(1)),
							" km"
						] })
					] }), /* @__PURE__ */ (0, W.jsxs)("span", { children: [
						Number((e.distanceM / 1e3).toFixed(2)),
						" km · ",
						Math.round(t === "climbs" ? e.gainM : e.lossM),
						" m ",
						t === "climbs" ? "rise" : "drop",
						/* @__PURE__ */ (0, W.jsxs)("small", { children: [
							Number(e.grade.toFixed(1)),
							"% average · ~",
							Number(e.maxGrade.toFixed(1)),
							"% ",
							t === "climbs" ? "max" : "steepest"
						] })
					] })]
				}) }, n)) }),
				s.length > 20 && /* @__PURE__ */ (0, W.jsx)("p", { children: `Showing the first 20 ${d}.` })
			]
		})]
	});
}
//#endregion
//#region web/mapper/routing-activity.ts
var Ft = 0, It = /* @__PURE__ */ new Set(), Lt = () => It.forEach((e) => e());
async function Rt(e) {
	Ft++, Lt();
	try {
		return await e;
	} finally {
		Ft--, Lt();
	}
}
var zt = (e) => (It.add(e), () => {
	It.delete(e);
});
function Bt(e = 150) {
	let t = (0, U.useSyncExternalStore)(zt, () => Ft > 0, () => !1), [n, r] = (0, U.useState)(!1);
	return (0, U.useEffect)(() => {
		if (!t) {
			r(!1);
			return;
		}
		let n = window.setTimeout(() => r(!0), e);
		return () => window.clearTimeout(n);
	}, [t, e]), n;
}
//#endregion
//#region web/mapper/upstream/editor/MapTools.tsx
var Vt = {
	undo: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "M4 9h10a6 6 0 0 1 0 12h-3" })] }),
	redo: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "m15 14 5-5-5-5" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "M20 9H10a6 6 0 0 0 0 12h3" })] }),
	reverse: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M7 4 3 8l4 4" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M3 8h14" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "m17 20 4-4-4-4" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M21 16H7" })
	] }),
	loop: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M17 2l4 4-4 4" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M3 11V9a3 3 0 0 1 3-3h15" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "m7 22-4-4 4-4" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M21 13v2a3 3 0 0 1-3 3H3" })
	] }),
	fit: /* @__PURE__ */ (0, W.jsx)(W.Fragment, { children: /* @__PURE__ */ (0, W.jsx)("path", { d: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" }) }),
	points: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("circle", {
			cx: "6",
			cy: "17",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, W.jsx)("circle", {
			cx: "18",
			cy: "7",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M8 15.5 16 8.5" })
	] }),
	clear: /* @__PURE__ */ (0, W.jsx)(W.Fragment, { children: /* @__PURE__ */ (0, W.jsx)("path", { d: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" }) }),
	layers: /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "m12 3 9 5-9 5-9-5 9-5Z" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "m3 13 9 5 9-5" })] })
};
function Ht({ name: e }) {
	return /* @__PURE__ */ (0, W.jsx)("svg", {
		className: "retki-tool-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: Vt[e]
	});
}
function Ut({ icon: e, label: t, onClick: n, disabled: r, pressed: i, danger: a }) {
	return /* @__PURE__ */ (0, W.jsx)("button", {
		type: "button",
		className: a ? "retki-tool retki-tool--danger" : "retki-tool",
		"aria-label": t,
		title: t,
		disabled: r,
		"aria-pressed": i,
		onClick: n,
		children: /* @__PURE__ */ (0, W.jsx)(Ht, { name: e })
	});
}
function Wt({ route: e, editor: t, distanceKm: n, climbingM: r, pointsVisible: i, onTogglePoints: a, onToggleLoop: o, onClear: s, onFit: c, mapSettings: l }) {
	let u = (0, U.useRef)(null), [d, f] = (0, U.useState)(!1), [p, m] = (0, U.useState)(!1), h = !!e.geometryLocked, g = e.segments.length > 0, _ = Bt();
	return (0, U.useEffect)(() => {
		if (!d) return;
		let e = (e) => {
			let t = e.target;
			u.current?.contains(t) || (f(!1), t.closest(".route-map") && (e.preventDefault(), e.stopPropagation()));
		}, t = (e) => {
			e.key !== "Escape" || e.defaultPrevented || (e.preventDefault(), f(!1), u.current?.querySelector("[data-tool-trigger]")?.focus({ preventScroll: !0 }));
		};
		return document.addEventListener("click", e, !0), document.addEventListener("keydown", t), () => {
			document.removeEventListener("click", e, !0), document.removeEventListener("keydown", t);
		};
	}, [d]), (0, U.useEffect)(() => {
		if (!p) return;
		let e = window.setTimeout(() => m(!1), 4e3);
		return () => window.clearTimeout(e);
	}, [p]), /* @__PURE__ */ (0, W.jsxs)("div", {
		ref: u,
		className: "retki-map-tools",
		"aria-label": "Map tools",
		"data-expanded": d,
		children: [
			_ ? /* @__PURE__ */ (0, W.jsxs)("p", {
				className: "retki-map-tools__stats retki-map-tools__stats--routing",
				role: "status",
				children: [/* @__PURE__ */ (0, W.jsx)("span", {
					className: "retki-routing-spinner",
					"aria-hidden": "true"
				}), "Routing…"]
			}) : g && /* @__PURE__ */ (0, W.jsxs)("p", {
				className: "retki-map-tools__stats",
				"aria-label": "Route summary",
				children: [/* @__PURE__ */ (0, W.jsxs)("strong", { children: [n.toFixed(1), " km"] }), r != null && /* @__PURE__ */ (0, W.jsxs)("span", { children: [
					"↑ ",
					Math.round(r),
					" m"
				] })]
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-map-tools__group",
				role: "toolbar",
				"aria-label": "Route tools",
				children: [
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "undo",
						label: "Undo (⌘Z)",
						disabled: !t.canUndo,
						onClick: () => t.undo()
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "redo",
						label: "Redo (⇧⌘Z)",
						disabled: !t.canRedo,
						onClick: () => t.redo()
					}),
					/* @__PURE__ */ (0, W.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "reverse",
						label: "Reverse direction",
						disabled: h || e.waypoints.length < 2,
						onClick: () => t.execute({ type: "route.reverse" })
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "loop",
						label: e.closed ? "Open loop" : "Close loop",
						pressed: e.closed,
						disabled: h || !e.closed && e.waypoints.length < 2,
						onClick: o
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "fit",
						label: "Fit route to screen",
						disabled: e.waypoints.length === 0,
						onClick: c
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "points",
						label: i ? "Hide map markers" : "Show map markers",
						pressed: !i,
						onClick: a
					}),
					/* @__PURE__ */ (0, W.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, W.jsx)(Ut, {
						icon: "clear",
						danger: p,
						label: p ? "Click again to clear the route" : "Clear route",
						disabled: !Gt(e),
						onClick: () => {
							p ? (m(!1), s()) : m(!0);
						}
					})
				]
			}),
			/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				className: "retki-tool retki-tool--menu",
				"data-tool-trigger": "map",
				"aria-label": "Map settings",
				title: "Map settings",
				"aria-expanded": d,
				"aria-controls": "map-settings-panel",
				onClick: () => f((e) => !e),
				children: /* @__PURE__ */ (0, W.jsx)(Ht, { name: "layers" })
			}),
			/* @__PURE__ */ (0, W.jsx)("section", {
				id: "map-settings-panel",
				className: "retki-map-tools__body",
				"aria-label": "Map settings",
				hidden: !d,
				children: l
			}),
			p && /* @__PURE__ */ (0, W.jsx)("p", {
				className: "retki-map-tools__confirm",
				role: "status",
				children: "Click the bin again to clear the route."
			})
		]
	});
}
function Gt(e) {
	return e.waypoints.length > 0 || e.segments.length > 0 || e.sections.length > 0 || e.markers.length > 0;
}
//#endregion
//#region web/mapper/upstream/editor/route-context-actions.ts
function Kt(e) {
	let { route: t, routeAction: n, editor: r, planner: i, branch: a, onEditSection: o, setRouteAction: s, extendRouteAt: c, addWaypointAt: l, applyRouteAction: u, removeWaypoint: d } = e, { branchDraft: f, setBranchDraft: p, startBranch: m, finishBranch: h, startBranchFromSegment: g, finishBranchAtSegment: _ } = a;
	if (!n) return [];
	let v = n.target, y = v.kind === "section" ? N(t, n.coordinate) : void 0, b = t.segments.find((e) => e.id === (v.kind === "segment" ? v.segmentId : y?.segmentId)), x = b ? et(b.geometry, nt(b.geometry, n.coordinate)) ?? n.coordinate : n.coordinate, S = !t.closed && t.waypoints.length > 1 ? [{
		id: "waypoint.return",
		label: "Route back here",
		group: "route",
		icon: "route.return",
		disabled: t.geometryLocked || i.state.status === "routing",
		run: () => c(x)
	}] : [];
	if (v.kind === "map") return [{
		id: "waypoint.add",
		label: "Add waypoint here",
		group: "route",
		icon: "waypoint.add",
		disabled: t.geometryLocked,
		run: () => l(n.coordinate)
	}];
	if (v.kind === "waypoint") {
		let e = t.waypoints.findIndex(({ id: e }) => e === v.waypointId), a = t.waypoints[e];
		if (f) return [{
			id: "branch.finish",
			label: "Rejoin alternate path here",
			group: "alternate",
			icon: "branch.finish",
			disabled: f.status === "routing" || i.state.status === "routing" || e <= t.waypoints.findIndex(({ id: e }) => e === f.startWaypointId),
			run: () => h(v.waypointId)
		}];
		let o = e < t.waypoints.length - 1 ? [...S] : [];
		!t.closed && e > 0 && o.push({
			id: "waypoint.makeStart",
			label: "Make route start",
			group: "route",
			icon: "waypoint.start",
			disabled: t.geometryLocked,
			run: () => {
				r.execute({
					type: "waypoint.reorder",
					waypointId: v.waypointId,
					toIndex: 0
				});
			}
		}), !t.closed && e !== t.waypoints.length - 1 && o.push({
			id: "waypoint.makeFinish",
			label: "Make route finish",
			group: "route",
			icon: "waypoint.finish",
			disabled: t.geometryLocked,
			run: () => {
				r.execute({
					type: "waypoint.reorder",
					waypointId: v.waypointId,
					toIndex: t.waypoints.length - 1
				});
			}
		}), e < t.waypoints.length - 1 && o.push({
			id: "branch.start",
			label: "Draw alternate from here",
			group: "alternate",
			icon: "branch.start",
			disabled: t.geometryLocked || i.state.status === "routing",
			run: () => m(v.waypointId)
		});
		let c = t.segments.find(({ startWaypointId: e }) => e === v.waypointId);
		if (c && o.push({
			id: "segment.recalculateNext",
			label: "Route next segment again",
			group: "routing",
			icon: "route.refresh",
			disabled: i.state.status === "routing",
			run: () => i.recalculateSegment(c.id)
		}), a && t.segments.length > 0) {
			let e = N(t, a.coordinate);
			e && o.push({
				id: "marker.add",
				label: "Add marker here",
				group: "annotations",
				icon: "marker.add",
				closeOnRun: !1,
				run: () => {
					let t = r.execute({
						type: "marker.add",
						anchor: e
					}).markers.at(-1)?.id;
					t && s({
						...n,
						target: {
							kind: "marker",
							markerId: t
						}
					});
				}
			});
		}
		return o.push({
			id: "waypoint.remove",
			label: "Remove waypoint",
			group: "danger",
			icon: "delete",
			tone: "danger",
			disabled: t.geometryLocked,
			run: () => d(v.waypointId)
		}), o;
	}
	return v.kind === "marker" ? [{
		id: "marker.remove",
		label: "Remove marker",
		group: "danger",
		icon: "delete",
		tone: "danger",
		run: () => {
			r.execute({
				type: "marker.remove",
				markerId: v.markerId
			});
		}
	}] : v.kind === "section" && !e.sectionsEnabled ? S : v.kind === "section" ? [
		...S,
		{
			id: "section.edit",
			label: "Edit section",
			group: "section",
			icon: "section.edit",
			run: () => o(v.sectionId)
		},
		{
			id: "section.remove",
			label: "Remove section",
			group: "danger",
			icon: "delete",
			tone: "danger",
			run: () => {
				r.execute({
					type: "section.remove",
					sectionId: v.sectionId
				});
			}
		}
	] : v.kind === "segment" ? f ? [{
		id: "branch.shape.add",
		label: "Add shaping point here",
		group: "alternate",
		icon: "point.add",
		run: () => p({
			...f,
			via: [...f.via, n.coordinate],
			error: void 0
		})
	}, {
		id: "branch.finish",
		label: "Rejoin alternate path here",
		group: "alternate",
		icon: "branch.finish",
		disabled: f.status === "routing" || i.state.status === "routing",
		run: () => _(v.segmentId, n.coordinate)
	}] : [
		...S,
		{
			id: "branch.start",
			label: "Draw alternate from here",
			group: "alternate",
			icon: "branch.start",
			disabled: t.geometryLocked || i.state.status === "routing",
			run: () => g(v.segmentId, n.coordinate)
		},
		{
			id: "marker.add",
			label: "Add marker",
			group: "annotations",
			icon: "marker.add",
			closeOnRun: !1,
			run: () => u(v.segmentId, n.coordinate, "marker")
		},
		{
			id: "waypoint.insert",
			label: "Insert waypoint",
			group: "route",
			icon: "waypoint.add",
			disabled: t.geometryLocked,
			run: () => u(v.segmentId, n.coordinate, "waypoint")
		},
		{
			id: "segment.recalculate",
			label: "Route this segment again",
			group: "routing",
			icon: "route.refresh",
			disabled: i.state.status === "routing",
			run: () => i.recalculateSegment(v.segmentId)
		}
	] : [];
}
function qt(e, t) {
	let n = t?.target;
	if (n?.kind === "waypoint") {
		let t = e.waypoints.findIndex(({ id: e }) => e === n.waypointId);
		return t === 0 ? "Route start" : t === e.waypoints.length - 1 ? "Route finish" : `Waypoint ${t + 1}`;
	}
	if (n?.kind === "marker") return e.markers.find(({ id: e }) => e === n.markerId)?.label ?? "Marker";
	if (n?.kind === "section") return e.sections.find(({ id: e }) => e === n.sectionId)?.name ?? "Route section";
}
//#endregion
//#region web/mapper/upstream/editor/route-overlays.ts
function Jt(e, { compareVariants: t, branchDraft: n, surfaceFacts: r }) {
	let i = t ? (e.variants ?? []).flatMap((t) => t.id === e.activeVariantId ? [] : $e(t, e.variantNetwork).map((e, n) => ({
		id: `variant:${t.id}:${n}`,
		geometry: e,
		style: t.style ?? { color: t.color },
		label: n === 0 ? oe(t.name) : ""
	}))) : [], a = e.variants?.find(({ id: t }) => t === e.activeVariantId), o = new Set(a?.branchAssignments?.map(({ branchId: e }) => e)), s = t && a ? (e.variantNetwork?.branches ?? []).flatMap((t) => {
		let n = a.waypointIds?.indexOf(t.startWaypointId) ?? -1, r = a.waypointIds?.indexOf(t.endWaypointId) ?? -1;
		if (o.has(t.id) || n === -1 || r <= n) return [];
		let i = e.variants?.find(({ id: e }) => e === t.id);
		return $e(t, e.variantNetwork).map((e, n) => ({
			id: `branch:${t.id}:${n}`,
			geometry: e,
			style: i?.style ?? { color: i?.color ?? "#f59e0b" },
			label: n === 0 ? `Use ${oe(t.name)}` : ""
		}));
	}) : [], c = e.waypoints.find(({ id: e }) => e === n?.startWaypointId)?.coordinate, l = c && n && n.via.length > 0 ? [{
		id: "draft:branch",
		geometry: {
			type: "LineString",
			coordinates: [c, ...n.via]
		},
		color: "#f59e0b",
		opacity: .9,
		width: 4,
		label: "Branch draft"
	}] : [], u = _e(e, r ?? []);
	return [
		...i,
		...s,
		...l,
		...u
	];
}
//#endregion
//#region web/mapper/CircuitLaps.tsx
function Yt({ route: e, editor: t, onSelect: n }) {
	let r = Fe(e), i = R(e), [a, o] = (0, U.useState)(String(r)), [s, c] = (0, U.useState)(""), [l, u] = (0, U.useState)(!1);
	if ((0, U.useEffect)(() => {
		o(String(r)), c("");
	}, [r, e.activeVariantId]), e.waypoints.length < 2) return null;
	let d = e.segments.reduce((e, t) => e + t.geometry.coordinates.length, 0), f = Math.min(50, Math.floor(Oe / Math.max(1, d)));
	function p() {
		if (!e.closed || i.length) return;
		let n = Number(a);
		!Number.isInteger(n) || n < 1 || n > f ? c(`Use 1–${f} total laps.`) : (c(""), n !== r && t.execute({
			type: "route.extension.set",
			pluginId: "retki.circuit",
			value: {
				...e.extensions?.["retki.circuit"] || {},
				[e.activeVariantId || "primary"]: n
			}
		}));
	}
	let m = Te(e), h = be(e);
	return !l && r <= 1 && !i.length ? /* @__PURE__ */ (0, W.jsxs)("div", {
		className: "circuit-laps circuit-laps--intro",
		children: [/* @__PURE__ */ (0, W.jsx)("p", {
			className: "control-hint",
			children: "For crits and loop races. Repeat a lap and distance, climbing, elevation and GPX count every lap."
		}), /* @__PURE__ */ (0, W.jsx)("button", {
			type: "button",
			onClick: () => u(!0),
			children: "Set up laps"
		})]
	}) : /* @__PURE__ */ (0, W.jsxs)("fieldset", {
		className: "circuit-laps",
		children: [
			/* @__PURE__ */ (0, W.jsx)("legend", {
				className: "visually-hidden",
				children: "Laps"
			}),
			i.length > 0 && /* @__PURE__ */ (0, W.jsx)("ol", {
				className: "circuit-repeat-list",
				children: i.map((r, i) => /* @__PURE__ */ (0, W.jsx)(Xt, {
					section: r,
					index: i,
					route: e,
					editor: t,
					onEdit: () => n(r.id)
				}, r.id))
			}),
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Laps of the whole loop", /* @__PURE__ */ (0, W.jsx)("input", {
				"aria-label": "Total laps",
				type: "number",
				min: "1",
				max: f,
				value: a,
				disabled: !e.closed || !!i.length,
				onChange: (e) => o(e.target.value),
				onBlur: p,
				onKeyDown: (e) => {
					e.key === "Enter" && (e.preventDefault(), p()), e.key === "Escape" && (o(String(r)), c(""));
				}
			})] }),
			/* @__PURE__ */ (0, W.jsx)("p", {
				className: "control-hint",
				children: i.length ? `Circuit repeats included · ${Number((m.distance / 1e3).toFixed(1))} km total.` : e.closed ? `${r} ${r === 1 ? "lap" : "laps"} of the whole route · ${Number((m.distance / 1e3).toFixed(1))} km total.` : "Close the loop (Route tools › Close loop) to ride it more than once."
			}),
			(s || h) && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: s || h
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "circuit-laps__part",
				children: [/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: "Ride in, repeat one loop, then ride out: draw one full lap, then pick where it starts and ends."
				}), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					disabled: r > 1 || i.length >= 8 || !e.segments.length,
					onClick: () => n(),
					children: "Repeat part of the route"
				})]
			})
		]
	});
}
function Xt({ section: e, index: t, route: n, editor: r, onEdit: i }) {
	let [a, o] = (0, U.useState)(String(e.laps)), [s, c] = (0, U.useState)("");
	(0, U.useEffect)(() => {
		o(String(e.laps)), c("");
	}, [e.laps]);
	let l = Re(n).find((t) => t.id === e.id), u = m(n, e.start), d = m(n, e.end), f = e.name || `Circuit ${t + 1}`;
	function p() {
		let t = Number(a);
		!Number.isInteger(t) || t < 2 || t > 50 ? c("Use 2–50 total laps.") : (c(""), t !== e.laps && Be(r, n, R(n).map((n) => n.id === e.id ? {
			...n,
			laps: t
		} : n)));
	}
	return /* @__PURE__ */ (0, W.jsxs)("li", { children: [
		/* @__PURE__ */ (0, W.jsxs)("div", {
			className: "circuit-repeat-heading",
			children: [/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				onClick: i,
				children: f
			}), /* @__PURE__ */ (0, W.jsx)(Et, {
				label: `Remove ${f}`,
				onClick: () => Be(r, n, R(n).filter((t) => t.id !== e.id))
			})]
		}),
		/* @__PURE__ */ (0, W.jsxs)("label", { children: [
			f,
			" total laps",
			/* @__PURE__ */ (0, W.jsx)("input", {
				type: "number",
				min: "2",
				max: "50",
				value: a,
				onChange: (e) => o(e.target.value),
				onBlur: p,
				onKeyDown: (t) => {
					t.key === "Enter" && (t.preventDefault(), p()), t.key === "Escape" && o(String(e.laps));
				}
			})
		] }),
		/* @__PURE__ */ (0, W.jsx)("small", { children: u === void 0 || d === void 0 ? "Select the circuit again after changing its route points." : l ? `${z(l.distanceMeters)} per lap × ${e.laps} laps = ${z(l.distanceMeters * e.laps)}. Select the name to adjust.` : `${Number((u * rt(n) / 1e3).toFixed(2))}–${Number((d * rt(n) / 1e3).toFixed(2))} km` }),
		s && /* @__PURE__ */ (0, W.jsx)("p", {
			role: "alert",
			children: s
		})
	] });
}
//#endregion
//#region web/mapper/upstream/error-message.ts
function Zt(e, t) {
	return e instanceof Error ? e.message : t ?? String(e);
}
//#endregion
//#region web/mapper/upstream/editor/useRouteBranch.ts
var Qt = [
	"#2563eb",
	"#f97316",
	"#8b5cf6",
	"#059669",
	"#e11d48"
];
function $t({ editor: e, route: t, routingProvider: n, onStart: r, onMenuClose: i }) {
	let [a, o] = (0, U.useState)(), s = (0, U.useRef)(void 0);
	(0, U.useEffect)(() => () => s.current?.abort(), []), (0, U.useEffect)(() => {
		a && t.activeVariantId !== a.sourceVariantId && (s.current?.abort(), o(void 0));
	}, [a, t.activeVariantId]);
	function c(t) {
		let n = e.document;
		n.activeVariantId || (n = e.execute({
			type: "variant.add",
			name: e.document.name,
			color: Qt[0]
		}));
		let a = n.activeVariantId;
		a && (r(), o({
			sourceVariantId: a,
			startWaypointId: t,
			via: [],
			status: "drawing"
		}), i());
	}
	function l(t, n) {
		let r = new Set(e.document.waypoints.map(({ id: e }) => e)), i = e.execute({
			type: "waypoint.insert",
			segmentId: t,
			coordinate: n,
			name: `Waypoint ${e.document.waypoints.length + 1}`
		}).waypoints.find(({ id: e }) => !r.has(e));
		i && c(i.id);
	}
	function u(t, n) {
		let r = a;
		if (!r || r.status === "routing") return;
		let s = e.document, c = s.waypoints.findIndex(({ id: e }) => e === r.startWaypointId), l = s.segments.findIndex(({ id: e }) => e === t);
		if (c === -1 || l < c) {
			o({
				...r,
				error: "Choose a rejoin point later in the route."
			}), i();
			return;
		}
		let u = new Set(s.waypoints.map(({ id: e }) => e)), f = e.execute({
			type: "waypoint.insert",
			segmentId: t,
			coordinate: n,
			name: `Waypoint ${s.waypoints.length + 1}`
		}).waypoints.find(({ id: e }) => !u.has(e));
		f && d(f.id);
	}
	async function d(t) {
		let r = a, c = e.document;
		if (!r || r.status === "routing" || c.activeVariantId !== r.sourceVariantId) return;
		let l = c.waypoints.findIndex(({ id: e }) => e === r.startWaypointId), u = c.waypoints.findIndex(({ id: e }) => e === t);
		if (l === -1 || u <= l) {
			o({
				...r,
				error: "Choose a waypoint later in the route."
			}), i();
			return;
		}
		let d = c.waypoints[l], f = c.waypoints[u];
		if (!d || !f) return;
		s.current?.abort();
		let p = new AbortController();
		s.current = p, o({
			...r,
			status: "routing",
			error: void 0
		}), i();
		try {
			let i = await n.route({ waypoints: [
				d.coordinate,
				...r.via,
				f.coordinate
			] }, { signal: p.signal });
			if (p.signal.aborted) return;
			let a = i.routes[0];
			if (!a) throw Error(`${n.id} returned no branch route.`);
			let s = c.variants ?? [];
			e.execute({
				type: "variant.branch.add",
				sourceVariantId: r.sourceVariantId,
				name: he("Alternate path", s),
				color: Qt[s.length % Qt.length],
				startWaypointId: r.startWaypointId,
				endWaypointId: t,
				via: r.via,
				legs: a.legs,
				providerId: n.id
			}), o(void 0);
		} catch (e) {
			if (p.signal.aborted) return;
			o({
				...r,
				status: "drawing",
				error: Zt(e)
			});
		} finally {
			s.current === p && (s.current = void 0);
		}
	}
	function f() {
		s.current?.abort(), o(void 0);
	}
	return {
		branchDraft: a,
		setBranchDraft: o,
		startBranch: c,
		startBranchFromSegment: l,
		finishBranchAtSegment: u,
		finishBranch: d,
		cancelBranch: f
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/context-actions.ts
var en = class {
	#e = /* @__PURE__ */ new Map();
	register(e) {
		return this.#e.set(e.id, e), () => {
			this.#e.get(e.id) === e && this.#e.delete(e.id);
		};
	}
	resolve(e, t = []) {
		let n = [...this.#e.values()].sort((e, t) => (t.priority ?? 0) - (e.priority ?? 0)), r = /* @__PURE__ */ new Map();
		for (let t of n) for (let n of t.actions(e)) r.has(n.id) || r.set(n.id, n);
		for (let e of t) r.has(e.id) || r.set(e.id, e);
		return [...r.values()];
	}
}, tn = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	constructor(e = []) {
		for (let t of e) this.#e.set(t.id, t);
	}
	get(e) {
		return this.#e.get(e);
	}
	values() {
		return [...this.#e.values()];
	}
	set(e) {
		if (!e.id.trim()) throw Error("A renderer image needs an id.");
		this.#e.set(e.id, e), this.#n({
			type: "set",
			asset: e
		});
	}
	remove(e) {
		return this.#e.delete(e) ? (this.#n({
			type: "remove",
			id: e
		}), !0) : !1;
	}
	subscribe(e) {
		return this.#t.add(e), () => this.#t.delete(e);
	}
	#n(e) {
		for (let t of this.#t) t(e);
	}
}, nn = /* @__PURE__ */ RegExp("^[:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
function rn(e, t) {
	let n = [], r = t.exec(e);
	for (; r;) {
		let i = [];
		i.startIndex = t.lastIndex - r[0].length;
		let a = r.length;
		for (let e = 0; e < a; e++) i.push(r[e]);
		n.push(i), r = t.exec(e);
	}
	return n;
}
var an = function(e) {
	return nn.exec(e) != null;
};
function on(e) {
	return e !== void 0;
}
var sn = [
	"hasOwnProperty",
	"toString",
	"valueOf",
	"__defineGetter__",
	"__defineSetter__",
	"__lookupGetter__",
	"__lookupSetter__"
], cn = [
	"__proto__",
	"constructor",
	"prototype"
], ln = {
	allowBooleanAttributes: !1,
	unpairedTags: []
};
function un(e, t) {
	t = Object.assign({}, ln, t);
	let n = [], r = !1, i = !1;
	e[0] === "﻿" && (e = e.substr(1));
	for (let a = 0; a < e.length; a++) if (e[a] === "<" && e[a + 1] === "?") {
		if (a += 2, a = fn(e, a), a.err) return a;
	} else if (e[a] === "<") {
		let o = a;
		if (a++, e[a] === "!") {
			a = pn(e, a);
			continue;
		}
		{
			let s = !1;
			e[a] === "/" && (s = !0, a++);
			let c = "";
			for (; a < e.length && e[a] !== ">" && e[a] !== " " && e[a] !== "	" && e[a] !== "\n" && e[a] !== "\r"; a++) c += e[a];
			if (c = c.trim(), c[c.length - 1] === "/" && (c = c.substring(0, c.length - 1), a--), !Sn(c)) {
				let t;
				return t = c.trim().length === 0 ? "Invalid space after '<'." : "Tag '" + c + "' is an invalid name.", G("InvalidTag", t, K(e, a));
			}
			let l = gn(e, a);
			if (l === !1) return G("InvalidAttr", "Attributes for '" + c + "' have open quote.", K(e, a));
			let u = l.value;
			if (a = l.index, u[u.length - 1] === "/") {
				let n = a - u.length;
				u = u.substring(0, u.length - 1);
				let i = vn(u, t);
				if (i === !0) r = !0;
				else return G(i.err.code, i.err.msg, K(e, n + i.err.line));
			} else if (s) {
				if (!l.tagClosed) return G("InvalidTag", "Closing tag '" + c + "' doesn't have proper closing.", K(e, a));
				if (u.trim().length > 0) return G("InvalidTag", "Closing tag '" + c + "' can't have attributes or invalid starting.", K(e, o));
				if (n.length === 0) return G("InvalidTag", "Closing tag '" + c + "' has not been opened.", K(e, o));
				{
					let t = n.pop();
					if (c !== t.tagName) {
						let n = K(e, t.tagStartPos);
						return G("InvalidTag", "Expected closing tag '" + t.tagName + "' (opened in line " + n.line + ", col " + n.col + ") instead of closing tag '" + c + "'.", K(e, o));
					}
					n.length == 0 && (i = !0);
				}
			} else {
				let s = vn(u, t);
				if (s !== !0) return G(s.err.code, s.err.msg, K(e, a - u.length + s.err.line));
				if (i === !0) return G("InvalidXml", "Multiple possible root nodes found.", K(e, a));
				t.unpairedTags.indexOf(c) !== -1 || n.push({
					tagName: c,
					tagStartPos: o
				}), r = !0;
			}
			for (a++; a < e.length; a++) if (e[a] === "<") {
				if (e[a + 1] === "!") {
					a++, a = pn(e, a);
					continue;
				}
				if (e[a + 1] === "?") {
					if (a = fn(e, ++a), a.err) return a;
				} else break;
			} else if (e[a] === "&") {
				let t = bn(e, a);
				if (t == -1) return G("InvalidChar", "char '&' is not expected.", K(e, a));
				a = t;
			} else if (i === !0 && !dn(e[a])) return G("InvalidXml", "Extra text at the end", K(e, a));
			e[a] === "<" && a--;
		}
	} else {
		if (dn(e[a])) continue;
		return G("InvalidChar", "char '" + e[a] + "' is not expected.", K(e, a));
	}
	return r ? n.length == 1 ? G("InvalidTag", "Unclosed tag '" + n[0].tagName + "'.", K(e, n[0].tagStartPos)) : n.length > 0 ? G("InvalidXml", "Invalid '" + JSON.stringify(n.map((e) => e.tagName), null, 4).replace(/\r?\n/g, "") + "' found.", {
		line: 1,
		col: 1
	}) : !0 : G("InvalidXml", "Start tag expected.", 1);
}
function dn(e) {
	return e === " " || e === "	" || e === "\n" || e === "\r";
}
function fn(e, t) {
	let n = t;
	for (; t < e.length; t++) if (e[t] == "?" || e[t] == " ") {
		let r = e.substr(n, t - n);
		if (t > 5 && r === "xml") return G("InvalidXml", "XML declaration allowed only at the start of the document.", K(e, t));
		if (e[t] == "?" && e[t + 1] == ">") {
			t++;
			break;
		}
		continue;
	}
	return t;
}
function pn(e, t) {
	if (e.length > t + 5 && e[t + 1] === "-" && e[t + 2] === "-") {
		for (t += 3; t < e.length; t++) if (e[t] === "-" && e[t + 1] === "-" && e[t + 2] === ">") {
			t += 2;
			break;
		}
	} else if (e.length > t + 8 && e[t + 1] === "D" && e[t + 2] === "O" && e[t + 3] === "C" && e[t + 4] === "T" && e[t + 5] === "Y" && e[t + 6] === "P" && e[t + 7] === "E") {
		let n = 1;
		for (t += 8; t < e.length; t++) if (e[t] === "<") n++;
		else if (e[t] === ">" && (n--, n === 0)) break;
	} else if (e.length > t + 9 && e[t + 1] === "[" && e[t + 2] === "C" && e[t + 3] === "D" && e[t + 4] === "A" && e[t + 5] === "T" && e[t + 6] === "A" && e[t + 7] === "[") {
		for (t += 8; t < e.length; t++) if (e[t] === "]" && e[t + 1] === "]" && e[t + 2] === ">") {
			t += 2;
			break;
		}
	}
	return t;
}
var mn = "\"", hn = "'";
function gn(e, t) {
	let n = "", r = "", i = !1;
	for (; t < e.length; t++) {
		if (e[t] === mn || e[t] === hn) r === "" ? r = e[t] : r !== e[t] || (r = "");
		else if (e[t] === ">" && r === "") {
			i = !0;
			break;
		}
		n += e[t];
	}
	return r === "" && {
		value: n,
		index: t,
		tagClosed: i
	};
}
function _n(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n;) {
		let i = r;
		for (; r < n && dn(e[r]);) r++;
		if (r >= n) break;
		if (e[r] === "=") {
			r = i + 1;
			continue;
		}
		let a = e.slice(i, r), o = r;
		for (; r < n && !dn(e[r]) && e[r] !== "=";) r++;
		let s = e.slice(o, r), c, l = r;
		for (; l < n && dn(e[l]);) l++;
		l < n && e[l] === "=" && (c = e.slice(r, l + 1), r = l + 1);
		let u, d, f = r;
		for (; f < n && dn(e[f]);) f++;
		if (f < n && (e[f] === "\"" || e[f] === "'")) {
			let t = f + 1, n = e.indexOf(e[f], t);
			n !== -1 && (u = e[f], d = e.slice(t, n), r = n + 1);
		}
		let p = { startIndex: i };
		p[1] = a, p[2] = s, p[3] = c, p[4] = u !== void 0 || void 0, p[5] = u, p[6] = d, t.push(p);
	}
	return t;
}
function vn(e, t) {
	let n = _n(e), r = {};
	for (let e = 0; e < n.length; e++) {
		if (n[e][1].length === 0) return G("InvalidAttr", "Attribute '" + n[e][2] + "' has no space in starting.", Cn(n[e]));
		if (n[e][3] !== void 0 && n[e][4] === void 0) return G("InvalidAttr", "Attribute '" + n[e][2] + "' is without value.", Cn(n[e]));
		if (n[e][3] === void 0 && !t.allowBooleanAttributes) return G("InvalidAttr", "boolean attribute '" + n[e][2] + "' is not allowed.", Cn(n[e]));
		let i = n[e][2];
		if (!xn(i)) return G("InvalidAttr", "Attribute '" + i + "' is an invalid name.", Cn(n[e]));
		if (!Object.prototype.hasOwnProperty.call(r, i)) r[i] = 1;
		else return G("InvalidAttr", "Attribute '" + i + "' is repeated.", Cn(n[e]));
	}
	return !0;
}
function yn(e, t) {
	let n = /\d/;
	for (e[t] === "x" && (t++, n = /[\da-fA-F]/); t < e.length; t++) {
		if (e[t] === ";") return t;
		if (!e[t].match(n)) break;
	}
	return -1;
}
function bn(e, t) {
	if (t++, e[t] === ";") return -1;
	if (e[t] === "#") return t++, yn(e, t);
	let n = 0;
	for (; t < e.length; t++, n++) if (!(e[t].match(/\w/) && n < 20)) {
		if (e[t] === ";") break;
		return -1;
	}
	return t;
}
function G(e, t, n) {
	return { err: {
		code: e,
		msg: t,
		line: n.line || n,
		col: n.col
	} };
}
function xn(e) {
	return an(e);
}
function Sn(e) {
	return an(e);
}
function K(e, t) {
	let n = e.substring(0, t).split(/\r?\n/);
	return {
		line: n.length,
		col: n[n.length - 1].length + 1
	};
}
function Cn(e) {
	return e.startIndex + e[1].length;
}
//#endregion
//#region node_modules/@nodable/entities/src/entities.js
var wn = {
	cent: "¢",
	pound: "£",
	curren: "¤",
	yen: "¥",
	euro: "€",
	dollar: "$",
	fnof: "ƒ",
	inr: "₹",
	af: "؋",
	birr: "ብር",
	peso: "₱",
	rub: "₽",
	won: "₩",
	yuan: "¥",
	cedil: "¸"
}, Tn = {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}, En = {
	nbsp: "\xA0",
	copy: "©",
	reg: "®",
	trade: "™",
	mdash: "—",
	ndash: "–",
	hellip: "…",
	laquo: "«",
	raquo: "»",
	lsquo: "‘",
	rsquo: "’",
	ldquo: "“",
	rdquo: "”",
	bull: "•",
	para: "¶",
	sect: "§",
	deg: "°",
	frac12: "½",
	frac14: "¼",
	frac34: "¾"
}, Dn = Object.freeze({
	ALLOW: "allow",
	BLOCK: "block",
	THROW: "throw"
}), On = /* @__PURE__ */ new Set("!?\\\\/[]$%{}^&*()<>|+");
function kn(e) {
	if (e[0] === "#") throw Error(`[EntityReplacer] Invalid character '#' in entity name: "${e}"`);
	for (let t of e) if (On.has(t)) throw Error(`[EntityReplacer] Invalid character '${t}' in entity name: "${e}"`);
	return e;
}
function An(...e) {
	let t = Object.create(null);
	for (let n of e) if (n) for (let e of Object.keys(n)) {
		let r = n[e];
		if (typeof r == "string") t[e] = r;
		else if (r && typeof r == "object" && r.val !== void 0) {
			let n = r.val;
			typeof n == "string" && (t[e] = n);
		}
	}
	return t;
}
var jn = "external", Mn = "base", Nn = "all";
function Pn(e) {
	return !e || e === jn ? /* @__PURE__ */ new Set([jn]) : e === Nn ? /* @__PURE__ */ new Set([Nn]) : e === Mn ? /* @__PURE__ */ new Set([Mn]) : Array.isArray(e) ? new Set(e) : /* @__PURE__ */ new Set([jn]);
}
var Fn = Object.freeze({
	allow: 0,
	leave: 1,
	remove: 2,
	throw: 3
}), In = /* @__PURE__ */ new Set([
	9,
	10,
	13
]);
function Ln(e) {
	if (!e) return {
		xmlVersion: 1,
		onLevel: Fn.allow,
		nullLevel: Fn.remove
	};
	let t = e.xmlVersion === 1.1 ? 1.1 : 1, n = Fn[e.onNCR] ?? Fn.allow, r = Fn[e.nullNCR] ?? Fn.remove;
	return {
		xmlVersion: t,
		onLevel: n,
		nullLevel: Math.max(r, Fn.remove)
	};
}
var Rn = class {
	constructor(e = {}) {
		this._limit = e.limit || {}, this._maxTotalExpansions = this._limit.maxTotalExpansions || 0, this._maxExpandedLength = this._limit.maxExpandedLength || 0, this._postCheck = typeof e.postCheck == "function" ? e.postCheck : (e) => e, this._limitTiers = Pn(this._limit.applyLimitsTo ?? jn), this._numericAllowed = e.numericAllowed ?? !0, this._baseMap = An(Tn, e.namedEntities || null), this._externalMap = Object.create(null), this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this._removeSet = new Set(e.remove && Array.isArray(e.remove) ? e.remove : []), this._leaveSet = new Set(e.leave && Array.isArray(e.leave) ? e.leave : []);
		let t = Ln(e.ncr);
		this._ncrXmlVersion = t.xmlVersion, this._ncrOnLevel = t.onLevel, this._ncrNullLevel = t.nullLevel, this._onExternalEntity = typeof e.onExternalEntity == "function" ? e.onExternalEntity : null, this._onInputEntity = typeof e.onInputEntity == "function" ? e.onInputEntity : null;
	}
	_applyRegistrationHook(e, t, n, r) {
		if (!e) return !0;
		let i = e(t, n);
		if (i === Dn.BLOCK) return !1;
		if (i === Dn.THROW) throw Error(`[EntityDecoder] Registration of ${r} entity "&${t};" was rejected by hook`);
		return !0;
	}
	setExternalEntities(e) {
		if (e) for (let t of Object.keys(e)) kn(t);
		if (!this._onExternalEntity) {
			this._externalMap = An(e);
			return;
		}
		let t = An(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onExternalEntity, e, r, "external") && (n[e] = r);
		this._externalMap = n;
	}
	addExternalEntity(e, t) {
		kn(e), typeof t == "string" && t.indexOf("&") === -1 && this._applyRegistrationHook(this._onExternalEntity, e, t, "external") && (this._externalMap[e] = t);
	}
	addInputEntities(e) {
		if (this._totalExpansions = 0, this._expandedLength = 0, !this._onInputEntity) {
			this._inputMap = An(e);
			return;
		}
		let t = An(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onInputEntity, e, r, "input") && (n[e] = r);
		this._inputMap = n;
	}
	reset() {
		return this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this;
	}
	setXmlVersion(e) {
		this._ncrXmlVersion = e === 1.1 ? 1.1 : 1;
	}
	decode(e) {
		if (typeof e != "string" || e.length === 0 || e.indexOf("&") === -1) return e;
		let t = e, n = [], r = e.length, i = 0, a = 0, o = this._maxTotalExpansions > 0, s = this._maxExpandedLength > 0, c = o || s;
		for (; a < r;) {
			if (e.charCodeAt(a) !== 38) {
				a++;
				continue;
			}
			let t = a + 1;
			for (; t < r && e.charCodeAt(t) !== 59 && t - a <= 32;) t++;
			if (t >= r || e.charCodeAt(t) !== 59) {
				a++;
				continue;
			}
			let l = e.slice(a + 1, t);
			if (l.length === 0) {
				a++;
				continue;
			}
			let u, d;
			if (this._removeSet.has(l)) u = "", d === void 0 && (d = jn);
			else if (this._leaveSet.has(l)) {
				a++;
				continue;
			} else if (l.charCodeAt(0) === 35) {
				let e = this._resolveNCR(l);
				if (e === void 0) {
					a++;
					continue;
				}
				u = e, d = Mn;
			} else {
				let e = this._resolveName(l);
				u = e?.value, d = e?.tier;
			}
			if (u === void 0) a++;
			else if (a > i && n.push(e.slice(i, a)), n.push(u), i = t + 1, a = i, c && this._tierCounts(d)) {
				if (o && (this._totalExpansions++, this._totalExpansions > this._maxTotalExpansions)) throw Error(`[EntityReplacer] Entity expansion count limit exceeded: ${this._totalExpansions} > ${this._maxTotalExpansions}`);
				if (s) {
					let e = u.length - (l.length + 2);
					if (e > 0 && (this._expandedLength += e, this._expandedLength > this._maxExpandedLength)) throw Error(`[EntityReplacer] Expanded content length limit exceeded: ${this._expandedLength} > ${this._maxExpandedLength}`);
				}
			}
		}
		i < r && n.push(e.slice(i));
		let l = n.length === 0 ? e : n.join("");
		return this._postCheck(l, t);
	}
	_tierCounts(e) {
		return this._limitTiers.has(Nn) ? !0 : this._limitTiers.has(e);
	}
	_resolveName(e) {
		if (e in this._inputMap) return {
			value: this._inputMap[e],
			tier: jn
		};
		if (e in this._externalMap) return {
			value: this._externalMap[e],
			tier: jn
		};
		if (e in this._baseMap) return {
			value: this._baseMap[e],
			tier: Mn
		};
	}
	_classifyNCR(e) {
		return e === 0 ? this._ncrNullLevel : e >= 55296 && e <= 57343 || this._ncrXmlVersion === 1 && e >= 1 && e <= 31 && !In.has(e) ? Fn.remove : -1;
	}
	_applyNCRAction(e, t, n) {
		switch (e) {
			case Fn.allow: return String.fromCodePoint(n);
			case Fn.remove: return "";
			case Fn.leave: return;
			case Fn.throw: throw Error(`[EntityDecoder] Prohibited numeric character reference &${t}; (U+${n.toString(16).toUpperCase().padStart(4, "0")})`);
			default: return String.fromCodePoint(n);
		}
	}
	_resolveNCR(e) {
		let t = e.charCodeAt(1), n;
		if (n = t === 120 || t === 88 ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), Number.isNaN(n) || n < 0 || n > 1114111) return;
		let r = this._classifyNCR(n);
		if (!this._numericAllowed && r < Fn.remove) return;
		let i = r === -1 ? this._ncrOnLevel : Math.max(this._ncrOnLevel, r);
		return this._applyNCRAction(i, e, n);
	}
}, zn = (e) => sn.includes(e) ? "__" + e : e, Bn = {
	preserveOrder: !1,
	attributeNamePrefix: "@_",
	attributesGroupName: !1,
	textNodeName: "#text",
	ignoreAttributes: !0,
	removeNSPrefix: !1,
	allowBooleanAttributes: !1,
	parseTagValue: !0,
	parseAttributeValue: !1,
	trimValues: !0,
	cdataPropName: !1,
	numberParseOptions: {
		hex: !0,
		leadingZeros: !0,
		eNotation: !0,
		unicode: !1
	},
	tagValueProcessor: function(e, t) {
		return t;
	},
	attributeValueProcessor: function(e, t) {
		return t;
	},
	stopNodes: [],
	alwaysCreateTextNode: !1,
	isArray: () => !1,
	commentPropName: !1,
	unpairedTags: [],
	processEntities: !0,
	htmlEntities: !1,
	entityDecoder: null,
	ignoreDeclaration: !1,
	ignorePiTags: !1,
	transformTagName: !1,
	transformAttributeName: !1,
	updateTag: function(e, t, n) {
		return e;
	},
	captureMetaData: !1,
	maxNestedTags: 100,
	strictReservedNames: !0,
	jPath: !0,
	onDangerousProperty: zn
};
function Vn(e, t) {
	if (typeof e != "string") return;
	let n = e.toLowerCase();
	if (sn.some((e) => n === e.toLowerCase()) || cn.some((e) => n === e.toLowerCase())) throw Error(`[SECURITY] Invalid ${t}: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
}
function Hn(e, t) {
	return typeof e == "boolean" ? {
		enabled: e,
		maxEntitySize: 1e4,
		maxExpansionDepth: 1e4,
		maxTotalExpansions: Infinity,
		maxExpandedLength: 1e5,
		maxEntityCount: 1e3,
		allowedTags: null,
		tagFilter: null,
		appliesTo: "all"
	} : typeof e == "object" && e ? {
		enabled: e.enabled !== !1,
		maxEntitySize: Math.max(1, e.maxEntitySize ?? 1e4),
		maxExpansionDepth: Math.max(1, e.maxExpansionDepth ?? 1e4),
		maxTotalExpansions: Math.max(1, e.maxTotalExpansions ?? Infinity),
		maxExpandedLength: Math.max(1, e.maxExpandedLength ?? 1e5),
		maxEntityCount: Math.max(1, e.maxEntityCount ?? 1e3),
		allowedTags: e.allowedTags ?? null,
		tagFilter: e.tagFilter ?? null,
		appliesTo: e.appliesTo ?? "all"
	} : Hn(!0);
}
var Un = function(e) {
	let t = Object.assign({}, Bn, e), n = [
		{
			value: t.attributeNamePrefix,
			name: "attributeNamePrefix"
		},
		{
			value: t.attributesGroupName,
			name: "attributesGroupName"
		},
		{
			value: t.textNodeName,
			name: "textNodeName"
		},
		{
			value: t.cdataPropName,
			name: "cdataPropName"
		},
		{
			value: t.commentPropName,
			name: "commentPropName"
		}
	];
	for (let { value: e, name: t } of n) e && Vn(e, t);
	return t.onDangerousProperty === null && (t.onDangerousProperty = zn), t.processEntities = Hn(t.processEntities, t.htmlEntities), t.unpairedTagsSet = new Set(t.unpairedTags), t.stopNodes && Array.isArray(t.stopNodes) && (t.stopNodes = t.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), t;
}, Wn = typeof Symbol == "function" ? Symbol("XML Node Metadata") : "@@xmlMetadata", Gn = class {
	constructor(e) {
		this.tagname = e, this.child = [], this[":@"] = Object.create(null);
	}
	add(e, t) {
		e === "__proto__" && (e = "#__proto__"), this.child.push({ [e]: t });
	}
	addChild(e, t) {
		e.tagname === "__proto__" && (e.tagname = "#__proto__"), e[":@"] && Object.keys(e[":@"]).length > 0 ? this.child.push({
			[e.tagname]: e.child,
			":@": e[":@"]
		}) : this.child.push({ [e.tagname]: e.child }), this.addStartIndex(t);
	}
	addStartIndex(e) {
		e !== void 0 && (this.child[this.child.length - 1][Wn] = { startIndex: e });
	}
	addEndIndex(e) {
		let t = this.child[this.child.length - 1];
		t !== void 0 && t[Wn] !== void 0 && t[Wn].endIndex === void 0 && (t[Wn].endIndex = e);
	}
	static getMetaDataSymbol() {
		return Wn;
	}
}, Kn = ":A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�", qn = Kn + "\\-\\.\\d·̀-ͯ‿-⁀", Jn = ":A-Za-z_À-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿", Yn = Jn + "\\-\\.\\d·̀-ͯ҇‿-⁀", Xn = (e, t, n = "") => {
	let r = `[${e.replace(":", "")}][${t.replace(":", "")}]*`;
	return {
		name: RegExp(`^[${e}][${t}]*$`, n),
		ncName: RegExp(`^${r}$`, n),
		qName: RegExp(`^${r}(?::${r})?$`, n),
		nmToken: RegExp(`^[${t}]+$`, n),
		nmTokens: RegExp(`^[${t}]+(?:\\s+[${t}]+)*$`, n)
	};
}, Zn = Xn(Kn, qn), Qn = Xn(Jn, Yn, "u"), $n = Xn(":A-Za-z_", ":A-Za-z_\\-\\.\\d"), er = (e = "1.0", t = !1) => t ? $n : e === "1.1" ? Qn : Zn, tr = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1 } = {}) => er(t, n).qName.test(e), nr = [
	"name",
	"ncName",
	"qName",
	"nmToken",
	"nmTokens"
], rr = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1, maxCacheSize: r = 2048 } = {}) => {
	if (!nr.includes(e)) throw TypeError(`Unknown production "${e}". Must be one of: ${nr.join(", ")}`);
	let i = er(t, n)[e], a = /* @__PURE__ */ new Map(), o = (e) => {
		let t = a.get(e);
		if (t !== void 0) return t;
		let n = i.test(e);
		return a.size < r && a.set(e, n), n;
	};
	return o.reset = () => {
		a = /* @__PURE__ */ new Map();
	}, o;
}, ir = class {
	constructor(e, t) {
		this.suppressValidationErr = !e, this.options = e, this.xmlVersion = t || 1;
	}
	setXmlVersion(e = 1) {
		this.xmlVersion = e;
	}
	readDocType(e, t) {
		let n = Object.create(null), r = 0;
		if (e[t + 3] === "O" && e[t + 4] === "C" && e[t + 5] === "T" && e[t + 6] === "Y" && e[t + 7] === "P" && e[t + 8] === "E") {
			t += 9;
			let i = 1, a = !1, o = !1, s = null, c = "";
			for (; t < e.length; t++) if (s !== null) e[t] === s && (s = null), c += e[t];
			else if (!a && !o && (e[t] === "\"" || e[t] === "'")) s = e[t], c += e[t];
			else if (e[t] === "<" && !o) {
				if (a && ar(e, "!ENTITY", t)) {
					t += 7;
					let i, a;
					if ([i, a, t] = this.readEntityExp(e, t + 1, this.suppressValidationErr), a.indexOf("&") === -1) {
						if (this.options.enabled !== !1 && this.options.maxEntityCount != null && r >= this.options.maxEntityCount) throw Error(`Entity count (${r + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`);
						n[i] = a, r++;
					}
				} else if (a && ar(e, "!ELEMENT", t)) {
					t += 8;
					let { index: n } = this.readElementExp(e, t + 1);
					t = n;
				} else if (a && ar(e, "!ATTLIST", t)) t += 8;
				else if (a && ar(e, "!NOTATION", t)) {
					t += 9;
					let { index: n } = this.readNotationExp(e, t + 1, this.suppressValidationErr);
					t = n;
				} else if (ar(e, "!--", t)) o = !0;
				else throw Error("Invalid DOCTYPE");
				i++, c = "";
			} else if (e[t] === ">") {
				if (o ? e[t - 1] === "-" && e[t - 2] === "-" && (o = !1, i--) : i--, i === 0) break;
			} else e[t] === "[" ? a = !0 : c += e[t];
			if (s !== null || i !== 0) throw Error("Unclosed DOCTYPE");
		} else throw Error("Invalid Tag instead of DOCTYPE");
		return {
			entities: n,
			i: t
		};
	}
	readEntityExp(e, t) {
		t = q(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]) && e[t] !== "\"" && e[t] !== "'";) t++;
		let r = e.substring(n, t);
		if (or(r, { xmlVersion: this.xmlVersion }), t = q(e, t), !this.suppressValidationErr) {
			if (e.substring(t, t + 6).toUpperCase() === "SYSTEM") throw Error("External entities are not supported");
			if (e[t] === "%") throw Error("Parameter entities are not supported");
		}
		let i = "";
		if ([t, i] = this.readIdentifierVal(e, t, "entity"), this.options.enabled !== !1 && this.options.maxEntitySize != null && i.length > this.options.maxEntitySize) throw Error(`Entity "${r}" size (${i.length}) exceeds maximum allowed size (${this.options.maxEntitySize})`);
		return t--, [
			r,
			i,
			t
		];
	}
	readNotationExp(e, t) {
		t = q(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		!this.suppressValidationErr && or(r, { xmlVersion: this.xmlVersion }), t = q(e, t);
		let i = e.substring(t, t + 6).toUpperCase();
		if (!this.suppressValidationErr && i !== "SYSTEM" && i !== "PUBLIC") throw Error(`Expected SYSTEM or PUBLIC, found "${i}"`);
		t += i.length, t = q(e, t);
		let a = null, o = null;
		if (i === "PUBLIC") [t, a] = this.readIdentifierVal(e, t, "publicIdentifier"), t = q(e, t), (e[t] === "\"" || e[t] === "'") && ([t, o] = this.readIdentifierVal(e, t, "systemIdentifier"));
		else if (i === "SYSTEM" && ([t, o] = this.readIdentifierVal(e, t, "systemIdentifier"), !this.suppressValidationErr && !o)) throw Error("Missing mandatory system identifier for SYSTEM notation");
		return {
			notationName: r,
			publicIdentifier: a,
			systemIdentifier: o,
			index: --t
		};
	}
	readIdentifierVal(e, t, n) {
		let r = "", i = e[t];
		if (i !== "\"" && i !== "'") throw Error(`Expected quoted string, found "${i}"`);
		t++;
		let a = t;
		for (; t < e.length && e[t] !== i;) t++;
		if (r = e.substring(a, t), e[t] !== i) throw Error(`Unterminated ${n} value`);
		return t++, [t, r];
	}
	readElementExp(e, t) {
		t = q(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		if (!this.suppressValidationErr && !tr(r, { xmlVersion: this.xmlVersion })) throw Error(`Invalid element name: "${r}"`);
		t = q(e, t);
		let i = "";
		if (e[t] === "E" && ar(e, "MPTY", t)) t += 4;
		else if (e[t] === "A" && ar(e, "NY", t)) t += 2;
		else if (e[t] === "(") {
			t++;
			let n = t;
			for (; t < e.length && e[t] !== ")";) t++;
			if (i = e.substring(n, t), e[t] !== ")") throw Error("Unterminated content model");
		} else if (!this.suppressValidationErr) throw Error(`Invalid Element Expression, found "${e[t]}"`);
		return {
			elementName: r,
			contentModel: i.trim(),
			index: t
		};
	}
	readAttlistExp(e, t) {
		t = q(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		for (or(r, { xmlVersion: this.xmlVersion }), t = q(e, t), n = t; t < e.length && !/\s/.test(e[t]);) t++;
		let i = e.substring(n, t);
		if (!or(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid attribute name: "${i}"`);
		t = q(e, t);
		let a = "";
		if (e.substring(t, t + 8).toUpperCase() === "NOTATION") {
			if (a = "NOTATION", t += 8, t = q(e, t), e[t] !== "(") throw Error(`Expected '(', found "${e[t]}"`);
			t++;
			let n = [];
			for (; t < e.length && e[t] !== ")";) {
				let r = t;
				for (; t < e.length && e[t] !== "|" && e[t] !== ")";) t++;
				let i = e.substring(r, t);
				if (i = i.trim(), !or(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid notation name: "${i}"`);
				n.push(i), e[t] === "|" && (t++, t = q(e, t));
			}
			if (e[t] !== ")") throw Error("Unterminated list of notations");
			t++, a += " (" + n.join("|") + ")";
		} else {
			let n = t;
			for (; t < e.length && !/\s/.test(e[t]);) t++;
			if (a += e.substring(n, t), !this.suppressValidationErr && ![
				"CDATA",
				"ID",
				"IDREF",
				"IDREFS",
				"ENTITY",
				"ENTITIES",
				"NMTOKEN",
				"NMTOKENS"
			].includes(a.toUpperCase())) throw Error(`Invalid attribute type: "${a}"`);
		}
		t = q(e, t);
		let o = "";
		return e.substring(t, t + 8).toUpperCase() === "#REQUIRED" ? (o = "#REQUIRED", t += 8) : e.substring(t, t + 7).toUpperCase() === "#IMPLIED" ? (o = "#IMPLIED", t += 7) : [t, o] = this.readIdentifierVal(e, t, "ATTLIST"), {
			elementName: r,
			attributeName: i,
			attributeType: a,
			defaultValue: o,
			index: t
		};
	}
}, q = (e, t) => {
	for (; t < e.length && /\s/.test(e[t]);) t++;
	return t;
};
function ar(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r] !== e[n + r + 1]) return !1;
	return !0;
}
function or(e, t) {
	if (tr(e, { xmlVersion: t })) return e;
	throw Error(`Invalid entity name ${e}`);
}
//#endregion
//#region node_modules/anynum/digitTable.js
var sr = [
	48,
	1632,
	1776,
	2406,
	2534,
	2662,
	2790,
	2918,
	3046,
	3174,
	3302,
	3430,
	3558,
	3664,
	3792,
	3872,
	4160,
	4240,
	6112,
	6160,
	6470,
	6608,
	6784,
	6800,
	6992,
	7088,
	7232,
	7248,
	65296,
	120782,
	120792,
	120802,
	120812,
	120822,
	66720,
	68912,
	69734,
	69872,
	69942,
	70096,
	70384,
	70736,
	70864,
	71248,
	71360,
	71472,
	71904,
	72016,
	72688,
	72784,
	73040,
	73120,
	73552,
	92768,
	92864,
	93008,
	123200,
	123632,
	124144,
	125264,
	130032
], cr = /* @__PURE__ */ new Map(), lr = 65535, ur = 1632, dr = (/* @__PURE__ */ new Uint8Array(63904)).fill(255);
for (let e of sr) for (let t = 0; t < 10; t++) {
	let n = e + t;
	n <= lr ? dr[n - ur] = t : cr.set(n, t);
}
//#endregion
//#region node_modules/anynum/anynum.js
var fr = 48, pr = 57, mr = 45, hr = /* @__PURE__ */ new Set([
	8722,
	65293,
	65123
]);
function gr(e) {
	if (typeof e != "string") return e;
	let t = e.length;
	if (t === 0) return e;
	let n = -1;
	for (let r = 0; r < t; r++) {
		let i = e.charCodeAt(r);
		if (!(i >= fr && i <= pr || i === mr)) {
			if (i < 1632) {
				if (hr.has(i)) {
					n = r;
					break;
				}
			} else if (i >= 55296 && i <= 56319) {
				if (r + 1 < t) {
					let t = e.charCodeAt(r + 1);
					if (t >= 56320 && t <= 57343) {
						let e = 65536 + (i - 55296 << 10) + (t - 56320);
						if (cr.has(e)) {
							n = r;
							break;
						}
					}
				}
			} else if (dr[i - 1632] !== 255 || hr.has(i)) {
				n = r;
				break;
			}
		}
	}
	if (n === -1) return e;
	let r = [];
	n > 0 && r.push(e.slice(0, n));
	for (let i = n; i < t; i++) {
		let n = e.charCodeAt(i);
		if (n >= fr && n <= pr || n === mr) {
			r.push(e[i]);
			continue;
		}
		if (n < 1632) {
			r.push(hr.has(n) ? "-" : e[i]);
			continue;
		}
		if (n >= 55296 && n <= 56319) {
			if (i + 1 < t) {
				let t = e.charCodeAt(i + 1);
				if (t >= 56320 && t <= 57343) {
					let e = 65536 + (n - 55296 << 10) + (t - 56320), a = cr.get(e);
					if (a !== void 0) {
						r.push(String.fromCharCode(a + 48)), i++;
						continue;
					}
				}
			}
			r.push(e[i]);
			continue;
		}
		if (hr.has(n)) {
			r.push("-");
			continue;
		}
		let a = dr[n - ur];
		r.push(a === 255 ? e[i] : String.fromCharCode(a + 48));
	}
	return r.join("");
}
//#endregion
//#region node_modules/strnum/strnum.js
var _r = /^[-+]?0x[a-fA-F0-9]+$/, vr = /^0b[01]+$/, yr = /^0o[0-7]+$/, br = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/, xr = {
	hex: !0,
	binary: !1,
	octal: !1,
	leadingZeros: !0,
	decimalPoint: ".",
	eNotation: !0,
	infinity: "original",
	unicode: !1
};
function Sr(e, t = {}) {
	if (t = Object.assign({}, xr, t), !e || typeof e != "string") return e;
	let n = e.trim();
	if (n.length === 0 || t.skipLike !== void 0 && t.skipLike.test(n)) return e;
	if (n === "0" || t.unicode && (n = gr(n), n === "0")) return 0;
	if (t.hex && _r.test(n)) return Er(n, 16);
	if (t.binary && vr.test(n)) return Er(n, 2);
	if (t.octal && yr.test(n)) return Er(n, 8);
	if (!isFinite(n)) {
		let r = Number(n);
		return Number.isNaN(r) ? e : Dr(e, r, t);
	}
	if (n.includes("e") || n.includes("E")) return wr(e, n, t);
	{
		let r = br.exec(n);
		if (r) {
			let i = r[1] || "", a = r[2], o = Tr(r[3]), s = i ? n[a.length + 1] === "." : n[a.length] === ".";
			if (!t.leadingZeros && (a.length > 1 || a.length === 1 && !s)) return e;
			{
				let r = Number(n), s = String(r);
				if (r === 0) return r;
				if (s.search(/[eE]/) !== -1) return t.eNotation ? r : e;
				if (n.indexOf(".") !== -1) return s === "0" || s === o || s === `${i}${o}` ? r : e;
				let c = a ? o : n;
				return a ? c === s || i + c === s ? r : e : c === s || c === i + s ? r : e;
			}
		}
		return e;
	}
}
var Cr = /^([-+])?(0*)(\d*(\.\d*)?[eE][-\+]?\d+)$/;
function wr(e, t, n) {
	if (!n.eNotation) return e;
	let r = t.match(Cr);
	if (r) {
		let i = r[1] || "", a = r[3].indexOf("e") === -1 ? "E" : "e", o = r[2], s = i ? t[o.length + 1] === a : t[o.length] === a;
		return o.length > 1 && s ? e : o.length === 1 && (r[3].startsWith(`.${a}`) || r[3][0] === a) ? Number(t) : o.length > 0 ? n.leadingZeros && !s ? Number(t) : e : Number(t);
	}
	return e;
}
function Tr(e) {
	if (e && e.indexOf(".") !== -1) {
		let t = e.length;
		for (; t > 0 && e.charCodeAt(t - 1) === 48;) t--;
		return e = e.slice(0, t), e === "." ? e = "0" : e[0] === "." ? e = "0" + e : e[e.length - 1] === "." && (e = e.substring(0, e.length - 1)), e;
	}
	return e;
}
function Er(e, t) {
	let n = e.trim();
	if ((t === 2 || t === 8) && (e = n.substring(2)), parseInt) return parseInt(e, t);
	if (Number.parseInt) return Number.parseInt(e, t);
	if (window && window.parseInt) return window.parseInt(e, t);
	throw Error("parseInt, Number.parseInt, window.parseInt are not supported");
}
function Dr(e, t, n) {
	let r = t === Infinity;
	switch (n.infinity.toLowerCase()) {
		case "null": return null;
		case "infinity": return t;
		case "string": return r ? "Infinity" : "-Infinity";
		default: return e;
	}
}
//#endregion
//#region node_modules/fast-xml-parser/src/ignoreAttributes.js
function Or(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/path-expression-matcher/src/Expression.js
var kr = class {
	constructor(e, t = {}, n) {
		this.pattern = e, this.separator = t.separator || ".", this.segments = this._parse(e), this.data = n, this._hasDeepWildcard = this.segments.some((e) => e.type === "deep-wildcard"), this._hasAttributeCondition = this.segments.some((e) => e.attrName !== void 0), this._hasPositionSelector = this.segments.some((e) => e.position !== void 0);
	}
	_parse(e) {
		let t = [], n = 0, r = "";
		for (; n < e.length;) e[n] === this.separator ? n + 1 < e.length && e[n + 1] === this.separator ? (r.trim() && (t.push(this._parseSegment(r.trim())), r = ""), t.push({ type: "deep-wildcard" }), n += 2) : (r.trim() && t.push(this._parseSegment(r.trim())), r = "", n++) : (r += e[n], n++);
		return r.trim() && t.push(this._parseSegment(r.trim())), t;
	}
	_parseSegment(e) {
		let t = { type: "tag" }, n = null, r = e, i = e.match(/^([^\[]+)(\[[^\]]*\])(.*)$/);
		if (i && (r = i[1] + i[3], i[2])) {
			let e = i[2].slice(1, -1);
			e && (n = e);
		}
		let a, o = r;
		if (r.includes("::")) {
			let t = r.indexOf("::");
			if (a = r.substring(0, t).trim(), o = r.substring(t + 2).trim(), !a) throw Error(`Invalid namespace in pattern: ${e}`);
		}
		let s, c = null;
		if (o.includes(":")) {
			let e = o.lastIndexOf(":"), t = o.substring(0, e).trim(), n = o.substring(e + 1).trim();
			[
				"first",
				"last",
				"odd",
				"even"
			].includes(n) || /^nth\(\d+\)$/.test(n) ? (s = t, c = n) : s = o;
		} else s = o;
		if (!s) throw Error(`Invalid segment pattern: ${e}`);
		if (t.tag = s, a && (t.namespace = a), n) {
			if (n.includes("=")) {
				let e = n.indexOf("=");
				t.attrName = n.substring(0, e).trim(), t.attrValue = n.substring(e + 1).trim();
			} else t.attrName = n.trim();
		}
		if (c) {
			let e = c.match(/^nth\((\d+)\)$/);
			e ? (t.position = "nth", t.positionValue = parseInt(e[1], 10)) : t.position = c;
		}
		return t;
	}
	get length() {
		return this.segments.length;
	}
	hasDeepWildcard() {
		return this._hasDeepWildcard;
	}
	hasAttributeCondition() {
		return this._hasAttributeCondition;
	}
	hasPositionSelector() {
		return this._hasPositionSelector;
	}
	toString() {
		return this.pattern;
	}
}, Ar = class {
	constructor() {
		this._byDepthAndTag = /* @__PURE__ */ new Map(), this._wildcardByDepth = /* @__PURE__ */ new Map(), this._deepWildcards = [], this._deepByTerminalTag = /* @__PURE__ */ new Map(), this._patterns = /* @__PURE__ */ new Set(), this._sealed = !1;
	}
	add(e) {
		if (this._sealed) throw TypeError("ExpressionSet is sealed. Create a new ExpressionSet to add more expressions.");
		if (this._patterns.has(e.pattern)) return this;
		if (this._patterns.add(e.pattern), e.hasDeepWildcard()) {
			let t = e.segments[e.segments.length - 1];
			if (t && t.type !== "deep-wildcard" && t.tag !== "*") {
				let n = t.tag;
				this._deepByTerminalTag.has(n) || this._deepByTerminalTag.set(n, []), this._deepByTerminalTag.get(n).push(e);
			} else this._deepWildcards.push(e);
			return this;
		}
		let t = e.length, n = e.segments[e.segments.length - 1]?.tag;
		if (!n || n === "*") this._wildcardByDepth.has(t) || this._wildcardByDepth.set(t, []), this._wildcardByDepth.get(t).push(e);
		else {
			let r = `${t}:${n}`;
			this._byDepthAndTag.has(r) || this._byDepthAndTag.set(r, []), this._byDepthAndTag.get(r).push(e);
		}
		return this;
	}
	addAll(e) {
		for (let t of e) this.add(t);
		return this;
	}
	has(e) {
		return this._patterns.has(e.pattern);
	}
	get size() {
		return this._patterns.size;
	}
	seal() {
		return this._sealed = !0, this;
	}
	get isSealed() {
		return this._sealed;
	}
	matchesAny(e) {
		return this.findMatch(e) !== null;
	}
	findMatch(e) {
		let t = e.getDepth(), n = e.getCurrentTag(), r = `${t}:${n}`, i = this._byDepthAndTag.get(r);
		if (i) {
			for (let t = 0; t < i.length; t++) if (e.matches(i[t])) return i[t];
		}
		let a = this._wildcardByDepth.get(t);
		if (a) {
			for (let t = 0; t < a.length; t++) if (e.matches(a[t])) return a[t];
		}
		let o = this._deepByTerminalTag.get(n);
		if (o) {
			for (let t = 0; t < o.length; t++) if (e.matches(o[t])) return o[t];
		}
		for (let t = 0; t < this._deepWildcards.length; t++) if (e.matches(this._deepWildcards[t])) return this._deepWildcards[t];
		return null;
	}
}, jr = class {
	constructor(e) {
		this._matcher = e;
	}
	get separator() {
		return this._matcher.separator;
	}
	getCurrentTag() {
		let e = this._matcher.path;
		return e.length > 0 ? e[e.length - 1].tag : void 0;
	}
	getCurrentNamespace() {
		let e = this._matcher.path;
		return e.length > 0 ? e[e.length - 1].namespace : void 0;
	}
	getAttrValue(e) {
		let t = this._matcher.path;
		if (t.length !== 0) return t[t.length - 1].values?.[e];
	}
	hasAttr(e) {
		let t = this._matcher.path;
		if (t.length === 0) return !1;
		let n = t[t.length - 1];
		return n.values !== void 0 && e in n.values;
	}
	getAnyParentAttr(e) {
		return this._matcher.getAnyParentAttr(e);
	}
	hasAnyParentAttr(e) {
		return this._matcher.hasAnyParentAttr(e);
	}
	getPosition() {
		let e = this._matcher.path;
		return e.length === 0 ? -1 : e[e.length - 1].position ?? 0;
	}
	getCounter() {
		let e = this._matcher.path;
		return e.length === 0 ? -1 : e[e.length - 1].counter ?? 0;
	}
	getIndex() {
		return this.getPosition();
	}
	getDepth() {
		return this._matcher.path.length;
	}
	toString(e, t = !0) {
		return this._matcher.toString(e, t);
	}
	toArray() {
		return this._matcher.path.map((e) => e.tag);
	}
	matches(e) {
		return this._matcher.matches(e);
	}
	matchesAny(e) {
		return e.matchesAny(this._matcher);
	}
}, Mr = class {
	constructor(e = {}) {
		this.separator = e.separator || ".", this.path = [], this.siblingStacks = [], this._pathStringCache = null, this._view = new jr(this), this._keptAttrs = [];
	}
	push(e, t = null, n = null, r = null) {
		this._pathStringCache = null, this.path.length > 0 && (this.path[this.path.length - 1].values = void 0);
		let i = this.path.length, a = this.siblingStacks[i];
		a || (a = {
			counts: /* @__PURE__ */ new Map(),
			total: 0
		}, this.siblingStacks[i] = a);
		let o = n ? `${n}:${e}` : e, s = a.counts.get(o) || 0, c = a.total;
		a.counts.set(o, s + 1), a.total++;
		let l = {
			tag: e,
			position: c,
			counter: s
		};
		n != null && (l.namespace = n), t != null && (l.values = t), this.path.push(l);
		let u = this.path.length, d = r === null ? null : r.keep;
		if (d != null && d.length > 0 && t) for (let e = 0; e < d.length; e++) {
			let n = d[e];
			t[n] !== void 0 && this._keptAttrs.push({
				depth: u,
				name: n,
				value: t[n]
			});
		}
	}
	pop() {
		if (this.path.length === 0) return;
		this._pathStringCache = null;
		let e = this.path.pop();
		this.siblingStacks.length > this.path.length + 1 && (this.siblingStacks.length = this.path.length + 1);
		let t = this.path.length + 1;
		for (; this._keptAttrs.length > 0 && this._keptAttrs[this._keptAttrs.length - 1].depth >= t;) this._keptAttrs.pop();
		return e;
	}
	updateCurrent(e) {
		if (this.path.length > 0) {
			let t = this.path[this.path.length - 1];
			e != null && (t.values = e);
		}
	}
	getCurrentTag() {
		return this.path.length > 0 ? this.path[this.path.length - 1].tag : void 0;
	}
	getCurrentNamespace() {
		return this.path.length > 0 ? this.path[this.path.length - 1].namespace : void 0;
	}
	getAttrValue(e) {
		if (this.path.length !== 0) return this.path[this.path.length - 1].values?.[e];
	}
	hasAttr(e) {
		if (this.path.length === 0) return !1;
		let t = this.path[this.path.length - 1];
		return t.values !== void 0 && e in t.values;
	}
	getAnyParentAttr(e) {
		let t = this._keptAttrs;
		for (let n = t.length - 1; n >= 0; n--) if (t[n].name === e) return t[n].value;
	}
	hasAnyParentAttr(e) {
		let t = this._keptAttrs;
		for (let n = t.length - 1; n >= 0; n--) if (t[n].name === e) return !0;
		return !1;
	}
	getPosition() {
		return this.path.length === 0 ? -1 : this.path[this.path.length - 1].position ?? 0;
	}
	getCounter() {
		return this.path.length === 0 ? -1 : this.path[this.path.length - 1].counter ?? 0;
	}
	getIndex() {
		return this.getPosition();
	}
	getDepth() {
		return this.path.length;
	}
	toString(e, t = !0) {
		let n = e || this.separator;
		if (n === this.separator && t === !0) {
			if (this._pathStringCache !== null) return this._pathStringCache;
			let e = this.path.map((e) => e.namespace ? `${e.namespace}:${e.tag}` : e.tag).join(n);
			return this._pathStringCache = e, e;
		}
		return this.path.map((e) => t && e.namespace ? `${e.namespace}:${e.tag}` : e.tag).join(n);
	}
	toArray() {
		return this.path.map((e) => e.tag);
	}
	reset() {
		this._pathStringCache = null, this.path = [], this.siblingStacks = [], this._keptAttrs = [];
	}
	matches(e) {
		let t = e.segments;
		return t.length === 0 ? !1 : e.hasDeepWildcard() ? this._matchWithDeepWildcard(t) : this._matchSimple(t);
	}
	_matchSimple(e) {
		if (this.path.length !== e.length) return !1;
		for (let t = 0; t < e.length; t++) if (!this._matchSegment(e[t], this.path[t], t === this.path.length - 1)) return !1;
		return !0;
	}
	_matchWithDeepWildcard(e) {
		let t = this.path.length - 1, n = e.length - 1;
		for (; n >= 0 && t >= 0;) {
			let r = e[n];
			if (r.type === "deep-wildcard") {
				if (n--, n < 0) return !0;
				let r = e[n], i = !1;
				for (let e = t; e >= 0; e--) if (this._matchSegment(r, this.path[e], e === this.path.length - 1)) {
					t = e - 1, n--, i = !0;
					break;
				}
				if (!i) return !1;
			} else {
				if (!this._matchSegment(r, this.path[t], t === this.path.length - 1)) return !1;
				t--, n--;
			}
		}
		return n < 0;
	}
	_matchSegment(e, t, n) {
		if (e.tag !== "*" && e.tag !== t.tag || e.namespace !== void 0 && e.namespace !== "*" && e.namespace !== t.namespace || e.attrName !== void 0 && (!n || !t.values || !(e.attrName in t.values) || e.attrValue !== void 0 && String(t.values[e.attrName]) !== String(e.attrValue))) return !1;
		if (e.position !== void 0) {
			if (!n) return !1;
			let r = t.counter ?? 0;
			if (e.position === "first" && r !== 0 || e.position === "odd" && r % 2 != 1 || e.position === "even" && r % 2 != 0 || e.position === "nth" && r !== e.positionValue) return !1;
		}
		return !0;
	}
	matchesAny(e) {
		return e.matchesAny(this);
	}
	snapshot() {
		return {
			path: this.path.map((e) => ({ ...e })),
			siblingStacks: this.siblingStacks.map((e) => e && {
				counts: new Map(e.counts),
				total: e.total
			}),
			keptAttrs: this._keptAttrs.map((e) => ({ ...e }))
		};
	}
	restore(e) {
		this._pathStringCache = null, this.path = e.path.map((e) => ({ ...e })), this.siblingStacks = e.siblingStacks.map((e) => e && {
			counts: new Map(e.counts),
			total: e.total
		}), this._keptAttrs = (e.keptAttrs || []).map((e) => ({ ...e }));
	}
	readOnly() {
		return this._view;
	}
}, Nr = [
	{
		id: "html-script-open",
		description: "<script opening tag",
		pattern: /<script[\s>/]/i
	},
	{
		id: "html-script-close",
		description: "<\/script closing tag",
		pattern: /<\/script[\s>]/i
	},
	{
		id: "html-javascript-protocol",
		description: "javascript: URI scheme (with optional whitespace/encoding)",
		pattern: /j[\t\n\r ]*a[\t\n\r ]*v[\t\n\r ]*a[\t\n\r ]*s[\t\n\r ]*c[\t\n\r ]*r[\t\n\r ]*i[\t\n\r ]*p[\t\n\r ]*t[\t\n\r ]*:/i
	},
	{
		id: "html-vbscript-protocol",
		description: "vbscript: URI scheme",
		pattern: /vbscript[\t\n\r ]*:/i
	},
	{
		id: "html-data-html",
		description: "data:text/html URI — can execute scripts in browsers",
		pattern: /data[\t\n\r ]*:[\t\n\r ]*text\/html/i
	},
	{
		id: "html-data-xhtml",
		description: "data:application/xhtml+xml URI",
		pattern: /data[\t\n\r ]*:[\t\n\r ]*application\/xhtml/i
	},
	{
		id: "html-data-svg",
		description: "data:image/svg+xml URI — can execute scripts",
		pattern: /data[\t\n\r ]*:[\t\n\r ]*image\/svg\+xml/i
	},
	{
		id: "html-inline-event-handler",
		description: "Inline event handler attributes: onclick=, onerror=, onload=, etc.",
		pattern: /\bon\w{1,30}\s*=/i
	},
	{
		id: "html-entity-obfuscated-script",
		description: "HTML-entity-encoded <script (e.g. &#x3C;script or &lt;script)",
		pattern: /(?:&#x0*3[Cc];?|&#0*60;?|&lt;)\s*script/i
	},
	{
		id: "html-entity-obfuscated-javascript",
		description: "HTML-entity-encoded javascript: (partial — catches common &#106; or &#x6a; for \"j\")",
		pattern: /(?:&#x0*6[Aa];?|&#0*106;?)\s*(?:&#x0*61;?|a)[\s\S]{0,80}script\s*:/i
	},
	{
		id: "html-style-expression",
		description: "CSS expression() — IE-era code execution in style attributes",
		pattern: /style[\s\S]{0,20}expression\s*\(/i
	},
	{
		id: "html-object-embed",
		description: "<object or <embed tags that can load active content",
		pattern: /<(?:object|embed)[\s>/]/i
	},
	{
		id: "html-base-tag",
		description: "<base href= — can hijack all relative URLs on a page",
		pattern: /<base[\s>]/i
	},
	{
		id: "html-meta-refresh",
		description: "<meta http-equiv=\"refresh\" — can redirect users",
		pattern: /<meta[\s\S]{0,40}http-equiv[\s\S]{0,20}refresh/i
	},
	{
		id: "html-srcdoc",
		description: "srcdoc= attribute on iframes — embeds HTML that can run scripts",
		pattern: /srcdoc\s*=/i
	},
	{
		id: "html-iframe",
		description: "<iframe tag",
		pattern: /<iframe[\s>/]/i
	},
	{
		id: "html-form",
		description: "<form tag — can be used for phishing / credential harvesting injection",
		pattern: /<form[\s>/]/i
	}
], Pr = [
	{
		id: "xml-cdata-injection",
		description: "CDATA section injection: <![CDATA[ breaks out of text node context",
		pattern: /<!\[CDATA\[/i
	},
	{
		id: "xml-cdata-close",
		description: "CDATA close sequence: ]]> can terminate an enclosing CDATA section",
		pattern: /\]\]>/
	},
	{
		id: "xml-processing-instruction",
		description: "XML processing instruction: <?xml-stylesheet or <?php etc.",
		pattern: /<\?(?:xml[\- ]|php|asp)/i
	},
	{
		id: "xml-doctype-injection",
		description: "DOCTYPE declaration embedded in content — can define entities",
		pattern: /<!DOCTYPE(?:[\s[]|$)/i
	},
	{
		id: "xml-entity-system",
		description: "SYSTEM keyword — used in external entity declarations (XXE)",
		pattern: /\bSYSTEM\s+["']/i
	},
	{
		id: "xml-entity-public",
		description: "PUBLIC keyword — used in external entity declarations (XXE)",
		pattern: /\bPUBLIC\s+["']/i
	},
	{
		id: "xml-entity-declaration",
		description: "<!ENTITY declaration — defines entities, potential XXE or entity expansion",
		pattern: /<!ENTITY[\s%]/i
	},
	{
		id: "xml-billion-laughs",
		description: "Entity reference chaining / billion laughs: repeated &eX; style references",
		pattern: /(?:&\w{1,20};){3,}/
	},
	{
		id: "xml-namespace-confusion",
		description: "xmlns: attribute injection — can redefine namespaces to confuse parsers",
		pattern: /\bxmlns(?::\w{1,40})?\s*=/i
	},
	{
		id: "xml-comment-injection",
		description: "<!-- comment injection — can hide content from some parsers",
		pattern: /<!--/
	},
	{
		id: "xml-comment-close",
		description: "--> closes an enclosing XML comment",
		pattern: /-->/
	},
	{
		id: "xml-pi-close",
		description: "?> closes an enclosing processing instruction",
		pattern: /\?>/
	}
], Fr = [
	{
		id: "svg-script-element",
		description: "<script element inside SVG executes JavaScript",
		pattern: /<script[\s>/]/i
	},
	{
		id: "svg-xlink-href-javascript",
		description: "xlink:href with javascript: — classic SVG XSS via <a> or <use>",
		pattern: /xlink\s*:\s*href\s*=\s*["']?\s*javascript\s*:/i
	},
	{
		id: "svg-href-javascript",
		description: "href= with javascript: in SVG context (<a>, <animate>, etc.)",
		pattern: /href\s*=\s*["']?\s*javascript\s*:/i
	},
	{
		id: "svg-foreignobject",
		description: "<foreignObject embeds HTML inside SVG — can execute scripts",
		pattern: /<foreignObject[\s>/]/i
	},
	{
		id: "svg-use-external",
		description: "<use xlink:href or href pointing to external resource (non-fragment URL)",
		pattern: /<use[\s\S]{0,60}(?:xlink\s*:\s*)?href\s*=\s*(?:["'][^#]|[^"'#\s>])/i
	},
	{
		id: "svg-animate-href",
		description: "<animate attributeName=\"href\" — can dynamically change href to javascript:",
		pattern: /<animate[\s\S]{0,80}attributeName\s*=\s*["'][\s]*href["']/i
	},
	{
		id: "svg-animate-xlinkhref",
		description: "<animate attributeName=\"xlink:href\"",
		pattern: /<animate[\s\S]{0,80}attributeName\s*=\s*["'][\s]*xlink\s*:\s*href["']/i
	},
	{
		id: "svg-set-javascript",
		description: "<set to=\"javascript:...\" — sets an attribute to a javascript: URI",
		pattern: /<set[\s\S]{0,80}to\s*=\s*["']?\s*javascript\s*:/i
	},
	{
		id: "svg-event-handler",
		description: "SVG-specific event handler attributes: onload=, onerror=, onactivate=, etc.",
		pattern: /\bon(?:load|error|activate|begin|end|repeat|focus|blur|click|mouse\w{1,20}|key\w{1,20})\s*=/i
	},
	{
		id: "svg-handler-generic",
		description: "Generic on* handler catch-all for SVG attributes",
		pattern: /\bon\w{1,30}\s*=/i
	},
	{
		id: "svg-filter-feimage",
		description: "<feImage href= — filter primitive that can load external resources",
		pattern: /<feImage[\s\S]{0,80}(?:xlink\s*:\s*)?href\s*=/i
	},
	{
		id: "svg-image-external",
		description: "<image xlink:href with http/https or javascript protocol",
		pattern: /<image[\s\S]{0,80}(?:xlink\s*:\s*)?href\s*=\s*["']?\s*(?:https?|javascript)\s*:/i
	},
	{
		id: "svg-style-javascript",
		description: "style= attribute containing javascript: (e.g. background:url(javascript:...))",
		pattern: /style\s*=[\s\S]{0,60}javascript\s*:/i
	}
], Ir = [
	{
		id: "sql-block-comment-open",
		description: "SQL block comment open: /* ... */ — unusual in legitimate user text",
		pattern: /\/\*/
	},
	{
		id: "sql-union-select",
		description: "UNION SELECT — most common SQL injection aggregation attack",
		pattern: /\bUNION\s{1,20}(?:ALL\s{1,20})?SELECT\b/i
	},
	{
		id: "sql-drop-table",
		description: "DROP TABLE — destructive DDL injection",
		pattern: /\bDROP\s{1,20}TABLE\b/i
	},
	{
		id: "sql-drop-database",
		description: "DROP DATABASE — destructive DDL injection",
		pattern: /\bDROP\s{1,20}DATABASE\b/i
	},
	{
		id: "sql-insert-into",
		description: "INSERT INTO — data injection",
		pattern: /\bINSERT\s{1,20}INTO\b/i
	},
	{
		id: "sql-delete-from",
		description: "DELETE FROM — data deletion injection",
		pattern: /\bDELETE\s{1,20}FROM\b/i
	},
	{
		id: "sql-update-set",
		description: "UPDATE ... SET — data modification injection",
		pattern: /\bUPDATE\b[\s\S]{1,60}\bSET\b/i
	},
	{
		id: "sql-exec-xp",
		description: "EXEC xp_ — MSSQL extended stored procedure execution",
		pattern: /\bEXEC(?:UTE)?\s{1,20}xp_/i
	},
	{
		id: "sql-tautology-string",
		description: "Classic string tautology: ' OR '1'='1 or \" OR \"1\"=\"1\"",
		pattern: /'\s{0,10}OR\s{0,10}'[^']{0,20}'\s*=\s*'[^']{0,20}/i
	},
	{
		id: "sql-tautology-numeric",
		description: "Numeric tautology: OR 1=1",
		pattern: /\bOR\s{1,10}1\s*=\s*1\b/i
	},
	{
		id: "sql-always-true-zero",
		description: "Numeric tautology: OR 0=0",
		pattern: /\bOR\s{1,10}0\s*=\s*0\b/i
	},
	{
		id: "sql-sleep-benchmark",
		description: "Time-based blind injection: SLEEP() or BENCHMARK()",
		pattern: /\b(?:SLEEP|BENCHMARK)\s*\(/i
	},
	{
		id: "sql-waitfor-delay",
		description: "MSSQL time-based blind injection: WAITFOR DELAY",
		pattern: /\bWAITFOR\s{1,20}DELAY\b/i
	},
	{
		id: "sql-char-function",
		description: "CHAR() function — used to obfuscate injected strings",
		pattern: /\bCHAR\s*\(\s*\d{1,3}/i
	},
	{
		id: "sql-information-schema",
		description: "INFORMATION_SCHEMA — reconnaissance query for table/column enumeration",
		pattern: /\bINFORMATION_SCHEMA\b/i
	}
], Lr = [
	{
		id: "shell-path-traversal-unix",
		description: "Unix path traversal: ../  — climbing the directory tree",
		pattern: /\.\.\//
	},
	{
		id: "shell-path-traversal-windows",
		description: "Windows path traversal: ..\\ — climbing the directory tree",
		pattern: /\.\.\\/
	},
	{
		id: "shell-path-traversal-encoded",
		description: "URL-encoded path traversal: %2e%2e or %2f variants",
		pattern: /%2e%2e|%2f\.\.|\.\.%2f/i
	},
	{
		id: "shell-null-byte",
		description: "Null byte injection: \\x00 or %00 — truncates strings in C-backed functions",
		pattern: /\x00|%00/
	},
	{
		id: "shell-semicolon",
		description: "Semicolon command separator: cmd1; cmd2",
		pattern: /;/
	},
	{
		id: "shell-pipe",
		description: "Pipe operator: cmd1 | cmd2",
		pattern: /\|/
	},
	{
		id: "shell-and-operator",
		description: "AND operator: cmd1 && cmd2",
		pattern: /&&/
	},
	{
		id: "shell-or-operator",
		description: "OR operator: cmd1 || cmd2",
		pattern: /\|\|/
	},
	{
		id: "shell-backtick",
		description: "Backtick command substitution: `cmd`",
		pattern: /`/
	},
	{
		id: "shell-dollar-paren",
		description: "Dollar-paren command substitution: $(cmd)",
		pattern: /\$\(/
	},
	{
		id: "shell-dollar-brace",
		description: "Dollar-brace variable expansion: ${var} — can be abused for injection",
		pattern: /\$\{/
	},
	{
		id: "shell-redirect-out",
		description: "Output redirection: cmd > file or cmd >> file",
		pattern: />{1,2}/
	},
	{
		id: "shell-redirect-in",
		description: "Input redirection: cmd < file",
		pattern: /</
	},
	{
		id: "shell-newline-injection",
		description: "Newline injection: \\n or \\r — can inject new shell commands",
		pattern: /[\n\r]/
	},
	{
		id: "shell-glob-star",
		description: "Glob expansion: * or ? — can expand to unintended files",
		pattern: /[/\\][*?]/
	},
	{
		id: "shell-absolute-root",
		description: "Absolute root path injection: string starting with / or \\ (Windows UNC)",
		pattern: /^(?:\/|\\\\)/
	},
	{
		id: "shell-windows-drive",
		description: "Windows drive letter path injection: C:\\ or D:/",
		pattern: /^[a-zA-Z]:[/\\]/
	},
	{
		id: "shell-curl-wget",
		description: "curl/wget with URL or flags — can exfiltrate data or download payloads",
		pattern: /\b(?:curl|wget)\s+(?:https?:\/\/|ftp:\/\/|-)/i
	}
], Rr = [
	{
		id: "redos-nested-quantifier-plus",
		description: "Nested + quantifier inside a group with outer quantifier: (a+)+, (.+b)*, etc.",
		pattern: /\([^)]*\+[^)]*\)[+*]/
	},
	{
		id: "redos-nested-quantifier-star",
		description: "Nested * quantifier: (a*)* or (a*)+ — catastrophic backtracking",
		pattern: /\([^)]*\*[^)]*\)[*+]/
	},
	{
		id: "redos-nested-groups",
		description: "Doubly nested quantified groups: ((a+)+) — guaranteed catastrophic",
		pattern: /\(\([^)]{0,40}\)[+*]\)[+*]/
	},
	{
		id: "redos-alternation-overlap",
		description: "Overlapping alternation under quantifier: (a|a)+ — ambiguous NFA paths",
		pattern: /\(([^|()]{1,20})\|(?:\1)(?:\|[^|()]{1,20}){0,5}\)[+*?]{1,2}/
	},
	{
		id: "redos-star-plus-concat",
		description: "(x*x)+ pattern — triggers super-linear backtracking",
		pattern: /\([^)]{0,10}\*[^)]{0,10}\)[+*]/
	},
	{
		id: "redos-dot-star-greedy",
		description: "(.*){n,} or (.+){n,} — repeated greedy dot quantifiers",
		pattern: /\(\.[*+]\)\{?\d/
	},
	{
		id: "redos-large-repetition",
		description: "Very large fixed or range repetition count {1000,} or {1000,n} — denial of service via backtracking",
		pattern: /\{\d{4,}(?:,\d*)?\}/
	},
	{
		id: "redos-catastrophic-alternation",
		description: "Long alternation with many similar branches — polynomial backtracking risk",
		pattern: /\([^)]{0,200}(?:\|[^|)]{0,50}){9,}\)/
	}
], zr = "[\"'\\s]*:", Br = [
	{
		id: "nosql-where-operator",
		description: "$where — executes arbitrary JavaScript server-side in MongoDB",
		pattern: RegExp(`\\$where${zr}`, "i")
	},
	{
		id: "nosql-ne-operator",
		description: "$ne — \"not equal\" operator used to bypass equality checks",
		pattern: RegExp(`\\$ne${zr}`, "i")
	},
	{
		id: "nosql-gt-operator",
		description: "$gt — \"greater than\" used to bypass password/value checks",
		pattern: RegExp(`\\$gte?${zr}`, "i")
	},
	{
		id: "nosql-lt-operator",
		description: "$lt / $lte — \"less than\" bypass variants",
		pattern: RegExp(`\\$lte?${zr}`, "i")
	},
	{
		id: "nosql-regex-operator",
		description: "$regex — can be used to extract data character by character (blind injection)",
		pattern: RegExp(`\\$regex${zr}`, "i")
	},
	{
		id: "nosql-or-operator",
		description: "$or — logical OR; used to create always-true conditions",
		pattern: RegExp(`\\$or${zr}\\s*\\[`, "i")
	},
	{
		id: "nosql-and-operator",
		description: "$and — logical AND operator injection",
		pattern: RegExp(`\\$and${zr}\\s*\\[`, "i")
	},
	{
		id: "nosql-nor-operator",
		description: "$nor — logical NOR operator injection",
		pattern: RegExp(`\\$nor${zr}\\s*\\[`, "i")
	},
	{
		id: "nosql-exists-operator",
		description: "$exists — can enumerate fields to determine schema",
		pattern: RegExp(`\\$exists${zr}`, "i")
	},
	{
		id: "nosql-in-operator",
		description: "$in — matches any value in a list; can enumerate values",
		pattern: RegExp(`\\$in${zr}\\s*\\[`, "i")
	},
	{
		id: "nosql-expr-operator",
		description: "$expr — allows aggregation expressions in queries (MongoDB 3.6+)",
		pattern: RegExp(`\\$expr${zr}`, "i")
	},
	{
		id: "nosql-function-operator",
		description: "$function — executes arbitrary JavaScript in MongoDB 4.4+",
		pattern: RegExp(`\\$function${zr}`, "i")
	},
	{
		id: "nosql-accumulator-operator",
		description: "$accumulator — custom aggregation with arbitrary JS execution",
		pattern: RegExp(`\\$accumulator${zr}`, "i")
	},
	{
		id: "nosql-proto-pollution",
		description: "__proto__ — prototype pollution via object key injection",
		pattern: /__proto__/
	},
	{
		id: "nosql-constructor-prototype",
		description: "constructor.prototype — alternative prototype pollution vector (dot notation or JSON key)",
		pattern: /constructor[\s"':.,{\[]*prototype/i
	},
	{
		id: "nosql-proto-bracket",
		description: "[\"__proto__\"] — bracket-notation prototype pollution",
		pattern: /\[["']__proto__["']\]/
	}
], Vr = [
	{
		id: "log-crlf-injection",
		description: "CRLF injection: literal \\r or \\n embeds fake log lines",
		pattern: /[\r\n]/
	},
	{
		id: "log-url-encoded-crlf",
		description: "URL-encoded CRLF: %0d, %0a, %0D, %0A — decoded by some log parsers",
		pattern: /%0[dDaA]/
	},
	{
		id: "log-unicode-newline",
		description: "Unicode newline variants: U+2028 (line separator), U+2029 (paragraph separator)",
		pattern: /[\u2028\u2029]/
	},
	{
		id: "log-log4shell-jndi",
		description: "Log4Shell: ${jndi:...} triggers remote code execution in Apache Log4j",
		pattern: /\$\{jndi\s*:/i
	},
	{
		id: "log-log4shell-obfuscated",
		description: "Obfuscated Log4Shell: ${::-j}... lookup-bypass prefix used to evade WAF detection",
		pattern: /\$\{::-/
	},
	{
		id: "log-log4j-lookup",
		description: "Log4j lookup syntax: ${env:...}, ${sys:...}, ${ctx:...} — data exfiltration",
		pattern: /\$\{(?:env|sys|ctx|main|map|sd|web|docker|k8s|spring)\s*:/i
	},
	{
		id: "log-ssti-double-brace",
		description: "SSTI double-brace: {{expression}} — Jinja2, Twig, Handlebars, etc.",
		pattern: /\{\{[\s\S]{0,80}\}\}/
	},
	{
		id: "log-ssti-hash-brace",
		description: "SSTI hash-brace: #{expression} — Thymeleaf, Velocity, Ruby ERB",
		pattern: /#\{[\s\S]{0,80}\}/
	},
	{
		id: "log-ssti-dollar-brace",
		description: "SSTI/EL injection: ${expression with operators or method calls} — JSP EL, Freemarker, SpEL",
		pattern: /\$\{[^}]*(?:\.|\(|\*|\+|\bclass\b|\bruntime\b|\bprocess\b|\bexec\b)[^}]{0,80}\}/i
	},
	{
		id: "log-ssti-percent-tag",
		description: "SSTI ERB/ASP tag: <%= expression %> — Ruby ERB, ASP",
		pattern: /<%=[\s\S]{0,80}%>/
	},
	{
		id: "log-null-byte",
		description: "Null byte: \\x00 or %00 — can truncate log entries in C-backed loggers",
		pattern: /\x00|%00/
	},
	{
		id: "log-ansi-escape",
		description: "ANSI escape sequence: ESC[ — can manipulate terminal output when logs are tailed",
		pattern: /\x1b\[/
	}
], Hr = [
	{
		id: "sql-line-comment",
		description: "SQL line comment: -- followed by whitespace or end of string",
		pattern: /--(?:\s|$)/
	},
	{
		id: "sql-stacked-query",
		description: "Stacked queries: semicolon immediately followed by a SQL keyword",
		pattern: /;\s{0,10}(?:SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC)\b/i
	},
	{
		id: "sql-hex-encoding",
		description: "Hex-encoded string injection: 0x41414141 style (MySQL)",
		pattern: /\b0x[0-9a-f]{4,}/i
	}
], Ur = [...Ir, ...Hr];
Nr.label = "HTML", Pr.label = "XML", Fr.label = "SVG", Ir.label = "SQL", Ur.label = "SQL-STRICT", Lr.label = "SHELL", Rr.label = "REDOS", Br.label = "NOSQL", Vr.label = "LOG", Object.freeze({
	HTML: Nr,
	XML: Pr,
	SVG: Fr,
	SQL: Ir,
	"SQL-STRICT": Ur,
	SHELL: Lr,
	REDOS: Rr,
	NOSQL: Br,
	LOG: Vr
});
function Wr(e) {
	if (typeof e != "string") throw TypeError(`is-unsafe: first argument must be a string, got ${typeof e}`);
}
function Gr(e) {
	if (!(e instanceof RegExp)) {
		if (Array.isArray(e)) {
			if (e.length === 0) throw TypeError("is-unsafe: context must not be an empty array");
			if (Array.isArray(e[0])) {
				for (let t of e) if (!Array.isArray(t) || t.length === 0) throw TypeError("is-unsafe: each context in the array must be a non-empty pattern array (PatternList)");
			}
		} else throw TypeError(`is-unsafe: second argument must be a PatternList (e.g. HTML), an array of PatternLists (e.g. [HTML, XML]), or a RegExp. Got: ${typeof e}`);
	}
}
function Kr(e) {
	return e instanceof RegExp ? {
		lists: null,
		regex: e
	} : Array.isArray(e[0]) ? {
		lists: e,
		regex: null
	} : {
		lists: [e],
		regex: null
	};
}
function qr(e, t) {
	let n = t.label ?? "CUSTOM";
	for (let r of t) if (r.pattern.test(e)) return {
		context: n,
		id: r.id,
		description: r.description,
		pattern: r.pattern
	};
	return null;
}
function Jr(e, t) {
	Wr(e), Gr(t);
	let { lists: n, regex: r } = Kr(t);
	if (r) return r.test(e);
	for (let t of n) if (qr(e, t) !== null) return !0;
	return !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/OrderedObjParser.js
function Yr(e, t) {
	if (!e) return {};
	let n = t.attributesGroupName ? e[t.attributesGroupName] : e;
	if (!n) return {};
	let r = {};
	for (let e in n) if (e.startsWith(t.attributeNamePrefix)) {
		let i = e.substring(t.attributeNamePrefix.length);
		r[i] = n[e];
	} else r[e] = n[e];
	return r;
}
function Xr(e) {
	if (!e || typeof e != "string") return;
	let t = e.indexOf(":");
	if (t !== -1 && t > 0) {
		let n = e.substring(0, t);
		if (n !== "xmlns") return n;
	}
}
var Zr = class {
	constructor(e, t) {
		this.options = e, this.currentNode = null, this.tagsNodeStack = [], this.parseXml = ni, this.parseTextData = Qr, this.resolveNameSpace = $r, this.buildAttributesMap = ti, this.isItStopNode = oi, this.replaceEntitiesValue = ii, this.readStopNodeData = di, this.saveTextToParentTag = ai, this.addChild = ri, this.ignoreAttributesFn = Or(this.options.ignoreAttributes), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
		let n = { ...Tn };
		this.options.entityDecoder ? this.entityDecoder = this.options.entityDecoder : (typeof this.options.htmlEntities == "object" ? n = this.options.htmlEntities : this.options.htmlEntities === !0 && (n = {
			...En,
			...wn
		}), this.entityDecoder = new Rn({
			namedEntities: {
				...n,
				...t
			},
			numericAllowed: this.options.htmlEntities,
			limit: {
				maxTotalExpansions: this.options.processEntities.maxTotalExpansions,
				maxExpandedLength: this.options.processEntities.maxExpandedLength,
				applyLimitsTo: this.options.processEntities.appliesTo
			},
			onInputEntity: (e, t) => Jr(t, [Nr, Pr]) ? Dn.BLOCK : Dn.ALLOW
		})), this.matcher = new Mr(), this.readonlyMatcher = this.matcher.readOnly(), this.isCurrentNodeStopNode = !1, this.stopNodeExpressionsSet = new Ar();
		let r = this.options.stopNodes;
		if (r && r.length > 0) {
			for (let e = 0; e < r.length; e++) {
				let t = r[e];
				typeof t == "string" ? this.stopNodeExpressionsSet.add(new kr(t)) : t instanceof kr && this.stopNodeExpressionsSet.add(t);
			}
			this.stopNodeExpressionsSet.seal();
		}
	}
};
function Qr(e, t, n, r, i, a, o) {
	let s = this.options;
	if (e !== void 0 && (s.trimValues && !r && (e = e.trim()), e.length > 0)) {
		o || (e = this.replaceEntitiesValue(e, t, n));
		let r = s.jPath ? n.toString() : n, c = s.tagValueProcessor(t, e, r, i, a);
		return c == null ? e : typeof c != typeof e || c !== e ? c : s.trimValues || e.trim() === e ? fi(e, s.parseTagValue, s.numberParseOptions) : e;
	}
}
function $r(e) {
	if (this.options.removeNSPrefix) {
		let t = e.split(":"), n = e.charAt(0) === "/" ? "/" : "";
		if (t[0] === "xmlns") return "";
		t.length === 2 && (e = n + t[1]);
	}
	return e;
}
var ei = /* @__PURE__ */ RegExp("([^\\s=]+)\\s*(=\\s*(['\"])([\\s\\S]*?)\\3)?", "gm");
function ti(e, t, n, r = !1) {
	let i = this.options;
	if (r === !0 || i.ignoreAttributes !== !0 && typeof e == "string") {
		let r = rn(e, ei), a = r.length, o = {}, s = Array(a), c = !1, l = {};
		for (let e = 0; e < a; e++) {
			let t = this.resolveNameSpace(r[e][1]), a = r[e][4];
			if (t.length && a !== void 0) {
				let r = a;
				i.trimValues && (r = r.trim()), r = this.replaceEntitiesValue(r, n, this.readonlyMatcher), s[e] = r, l[t] = r, c = !0;
			}
		}
		c && typeof t == "object" && t.updateCurrent && t.updateCurrent(l);
		let u = i.jPath ? t.toString() : this.readonlyMatcher, d = !1;
		for (let e = 0; e < a; e++) {
			let t = this.resolveNameSpace(r[e][1]);
			if (this.ignoreAttributesFn(t, u)) continue;
			let n = i.attributeNamePrefix + t;
			if (t.length) {
				if (i.transformAttributeName && (n = i.transformAttributeName(n)), n = mi(n, i), r[e][4] !== void 0) {
					let r = s[e], a = i.attributeValueProcessor(t, r, u);
					a == null ? o[n] = r : typeof a != typeof r || a !== r ? o[n] = a : o[n] = fi(r, i.parseAttributeValue, i.numberParseOptions), d = !0;
				} else i.allowBooleanAttributes && (o[n] = !0, d = !0);
			}
		}
		if (!d) return;
		if (i.attributesGroupName && !i.preserveOrder) {
			let e = {};
			return e[i.attributesGroupName] = o, e;
		}
		return o;
	}
}
var ni = function(e) {
	e = e.replace(/\r\n?/g, "\n");
	let t = new Gn("!xml"), n = t, r = "";
	this.matcher.reset(), this.entityDecoder.reset(), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
	let i = this.options, a = new ir(i.processEntities), o = e.length;
	for (let s = 0; s < o; s++) if (e[s] === "<") {
		let c = e.charCodeAt(s + 1);
		if (c === 47) {
			let a = ci(e, ">", s, "Closing Tag is not closed."), o = e.substring(s + 2, a).trim();
			if (i.removeNSPrefix) {
				let e = o.indexOf(":");
				e !== -1 && (o = o.substr(e + 1));
			}
			o = pi(i.transformTagName, o, "", i).tagName, n && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher));
			let c = this.matcher.getCurrentTag();
			if (o && i.unpairedTagsSet.has(o)) throw Error(`Unpaired tag can not be used as closing tag: </${o}>`);
			c && i.unpairedTagsSet.has(c) && (this.matcher.pop(), this.tagsNodeStack.pop()), this.matcher.pop(), this.isCurrentNodeStopNode = !1, n = this.tagsNodeStack.pop() || t, i.captureMetaData && n && n.addEndIndex(a + 1), r = "", s = a;
		} else if (c === 63) {
			let t = ui(e, s, !1, "?>");
			if (!t) throw Error("Pi Tag is not closed.");
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.buildAttributesMap(t.tagExp, this.matcher, t.tagName, !0);
			if (o) {
				let e = o[this.options.attributeNamePrefix + "version"];
				this.entityDecoder.setXmlVersion(Number(e) || 1), a.setXmlVersion(Number(e) || 1);
			}
			if (!(i.ignoreDeclaration && t.tagName === "?xml" || i.ignorePiTags)) {
				let e = new Gn(t.tagName);
				e.add(i.textNodeName, ""), t.tagName !== t.tagExp && t.attrExpPresent && i.ignoreAttributes !== !0 && (e[":@"] = o), this.addChild(n, e, this.readonlyMatcher, s), i.captureMetaData && n.addEndIndex(t.closeIndex + 2);
			}
			s = t.closeIndex + 1;
		} else if (c === 33 && e.charCodeAt(s + 2) === 45 && e.charCodeAt(s + 3) === 45) {
			let t = ci(e, "-->", s + 4, "Comment is not closed.");
			if (i.commentPropName) {
				let a = e.substring(s + 4, t - 2);
				r = this.saveTextToParentTag(r, n, this.readonlyMatcher), n.add(i.commentPropName, [{ [i.textNodeName]: a }]);
			}
			s = t;
		} else if (c === 33 && e.charCodeAt(s + 2) === 68) {
			if (this.doctypefound) throw Error("Multiple DOCTYPE declarations found.");
			this.doctypefound = !0;
			let t = a.readDocType(e, s);
			this.entityDecoder.addInputEntities(t.entities), s = t.i;
		} else if (c === 33 && e.charCodeAt(s + 2) === 91) {
			let t = ci(e, "]]>", s, "CDATA is not closed.") - 2, a = e.substring(s + 9, t);
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.parseTextData(a, n.tagname, this.readonlyMatcher, !0, !1, !0, !0);
			o ??= "", i.cdataPropName ? n.add(i.cdataPropName, [{ [i.textNodeName]: a }]) : n.add(i.textNodeName, o), s = t + 2;
		} else {
			let a = ui(e, s, i.removeNSPrefix);
			if (!a) {
				let t = e.substring(Math.max(0, s - 50), Math.min(o, s + 50));
				throw Error(`readTagExp returned undefined at position ${s}. Context: "${t}"`);
			}
			let c = a.tagName, l = a.rawTagName, u = a.tagExp, d = a.attrExpPresent, f = a.closeIndex;
			if ({tagName: c, tagExp: u} = pi(i.transformTagName, c, u, i), i.strictReservedNames && (c === i.commentPropName || c === i.cdataPropName || c === i.textNodeName || c === i.attributesGroupName)) throw Error(`Invalid tag name: ${c}`);
			n && r && n.tagname !== "!xml" && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher, !1));
			let p = n;
			p && i.unpairedTagsSet.has(p.tagname) && (n = this.tagsNodeStack.pop(), this.matcher.pop());
			let m = !1;
			u.length > 0 && u.lastIndexOf("/") === u.length - 1 && (m = !0, c[c.length - 1] === "/" ? (c = c.substr(0, c.length - 1), u = c) : u = u.substr(0, u.length - 1), d = c !== u);
			let h = null, g;
			g = Xr(l), c !== t.tagname && this.matcher.push(c, {}, g), c !== u && d && (h = this.buildAttributesMap(u, this.matcher, c), h && Yr(h, i)), c !== t.tagname && (this.isCurrentNodeStopNode = this.isItStopNode());
			let _ = s;
			if (this.isCurrentNodeStopNode) {
				let t = "";
				if (m) s = a.closeIndex;
				else if (i.unpairedTagsSet.has(c)) s = a.closeIndex;
				else {
					let n = this.readStopNodeData(e, l, f + 1);
					if (!n) throw Error(`Unexpected end of ${l}`);
					s = n.i, t = n.tagContent;
				}
				let r = new Gn(c);
				h && (r[":@"] = h), r.add(i.textNodeName, t), this.matcher.pop(), this.isCurrentNodeStopNode = !1, this.addChild(n, r, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(s + 1);
			} else {
				if (m) {
					({tagName: c, tagExp: u} = pi(i.transformTagName, c, u, i));
					let e = new Gn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(f + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1;
				} else if (i.unpairedTagsSet.has(c)) {
					let e = new Gn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(a.closeIndex + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1, s = a.closeIndex;
					continue;
				} else {
					let e = new Gn(c);
					if (this.tagsNodeStack.length > i.maxNestedTags) throw Error("Maximum nested tags exceeded");
					this.tagsNodeStack.push(n), h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), n = e;
				}
				r = "", s = f;
			}
		}
	} else r += e[s];
	return t.child;
};
function ri(e, t, n, r) {
	this.options.captureMetaData || (r = void 0);
	let i = this.options.jPath ? n.toString() : n, a = this.options.updateTag(t.tagname, i, t[":@"]);
	a === !1 || (typeof a == "string" && (t.tagname = a), e.addChild(t, r));
}
function ii(e, t, n) {
	let r = this.options.processEntities;
	if (!r || !r.enabled) return e;
	if (r.allowedTags) {
		let i = this.options.jPath ? n.toString() : n;
		if (!(Array.isArray(r.allowedTags) ? r.allowedTags.includes(t) : r.allowedTags(t, i))) return e;
	}
	if (r.tagFilter) {
		let i = this.options.jPath ? n.toString() : n;
		if (!r.tagFilter(t, i)) return e;
	}
	return this.entityDecoder.decode(e);
}
function ai(e, t, n, r) {
	return e &&= (r === void 0 && (r = t.child.length === 0), e = this.parseTextData(e, t.tagname, n, !1, t[":@"] ? Object.keys(t[":@"]).length !== 0 : !1, r), e !== void 0 && e !== "" && t.add(this.options.textNodeName, e), ""), e;
}
function oi() {
	return this.stopNodeExpressionsSet.size !== 0 && this.matcher.matchesAny(this.stopNodeExpressionsSet);
}
function si(e, t, n = ">") {
	let r = 0, i = e.length, a = n.charCodeAt(0), o = n.length > 1 ? n.charCodeAt(1) : -1, s = "", c = t;
	for (let n = t; n < i; n++) {
		let t = e.charCodeAt(n);
		if (r) t === r && (r = 0);
		else if (t === 34 || t === 39) r = t;
		else if (t === a) {
			if (o !== -1) {
				if (e.charCodeAt(n + 1) === o) return s += e.substring(c, n), {
					data: s,
					index: n
				};
			} else return s += e.substring(c, n), {
				data: s,
				index: n
			};
		} else t === 9 && !r && (s += e.substring(c, n) + " ", c = n + 1);
	}
}
function ci(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i + t.length - 1;
}
function li(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i;
}
function ui(e, t, n, r = ">") {
	let i = si(e, t + 1, r);
	if (!i) return;
	let a = i.data, o = i.index, s = a.search(/\s/), c = a, l = !0;
	s !== -1 && (c = a.substring(0, s), a = a.substring(s + 1).trimStart());
	let u = c;
	if (n) {
		let e = c.indexOf(":");
		e !== -1 && (c = c.substr(e + 1), l = c !== i.data.substr(e + 1));
	}
	return {
		tagName: c,
		tagExp: a,
		closeIndex: o,
		attrExpPresent: l,
		rawTagName: u
	};
}
function di(e, t, n) {
	let r = n, i = 1, a = e.length;
	for (; n < a; n++) if (e[n] === "<") {
		let a = e.charCodeAt(n + 1);
		if (a === 47) {
			let a = li(e, ">", n, `${t} is not closed`);
			if (e.substring(n + 2, a).trim() === t && (i--, i === 0)) return {
				tagContent: e.substring(r, n),
				i: a
			};
			n = a;
		} else if (a === 63) n = ci(e, "?>", n + 1, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 45 && e.charCodeAt(n + 3) === 45) n = ci(e, "-->", n + 3, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 91) n = ci(e, "]]>", n, "StopNode is not closed.") - 2;
		else {
			let r = ui(e, n, !1);
			r && ((r && r.tagName) === t && r.tagExp[r.tagExp.length - 1] !== "/" && i++, n = r.closeIndex);
		}
	}
}
function fi(e, t, n) {
	if (t && typeof e == "string") {
		let t = e.trim();
		return t === "true" || t !== "false" && Sr(e, n);
	}
	return on(e) ? e : "";
}
function pi(e, t, n, r) {
	if (e) {
		let r = e(t);
		n === t && (n = r), t = r;
	}
	return t = mi(t, r), {
		tagName: t,
		tagExp: n
	};
}
function mi(e, t) {
	if (cn.includes(e)) throw Error(`[SECURITY] Invalid name: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
	return sn.includes(e) ? t.onDangerousProperty(e) : e;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/node2json.js
var hi = Gn.getMetaDataSymbol();
function gi(e, t) {
	if (!e || typeof e != "object") return {};
	if (!t) return e;
	let n = {};
	for (let r in e) if (r.startsWith(t)) {
		let i = r.substring(t.length);
		n[i] = e[r];
	} else n[r] = e[r];
	return n;
}
function _i(e, t, n, r) {
	return vi(e, t, n, r);
}
function vi(e, t, n, r) {
	let i, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = yi(s);
		if (c !== void 0 && c !== t.textNodeName) {
			let e = gi(s[":@"] || {}, t.attributeNamePrefix);
			n.push(c, e);
		}
		if (c === t.textNodeName) i === void 0 ? i = s[c] : i += "" + s[c];
		else if (c === void 0) continue;
		else if (s[c]) {
			let e = vi(s[c], t, n, r), i = xi(e, t);
			if (Object.keys(e).length === 0 && t.alwaysCreateTextNode && (e[t.textNodeName] = ""), s[":@"] ? bi(e, s[":@"], r, t) : Object.keys(e).length === 1 && e[t.textNodeName] !== void 0 && !t.alwaysCreateTextNode ? e = e[t.textNodeName] : Object.keys(e).length === 0 && (t.alwaysCreateTextNode ? e[t.textNodeName] = "" : e = ""), s[hi] !== void 0 && typeof e == "object" && e && (e[hi] = s[hi]), a[c] !== void 0 && Object.prototype.hasOwnProperty.call(a, c)) Array.isArray(a[c]) || (a[c] = [a[c]]), a[c].push(e);
			else {
				let n = t.jPath ? r.toString() : r;
				a[c] = t.isArray(c, n, i) ? [e] : e;
			}
			c !== void 0 && c !== t.textNodeName && n.pop();
		}
	}
	return typeof i == "string" ? i.length > 0 && (a[t.textNodeName] = i) : i !== void 0 && (a[t.textNodeName] = i), a;
}
function yi(e) {
	let t = Object.keys(e);
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n !== ":@") return n;
	}
}
function bi(e, t, n, r) {
	if (t) {
		let i = Object.keys(t), a = i.length;
		for (let o = 0; o < a; o++) {
			let a = i[o], s = a.startsWith(r.attributeNamePrefix) ? a.substring(r.attributeNamePrefix.length) : a, c = r.jPath ? n.toString() + "." + s : n;
			e[a] = r.isArray(a, c, !0, !0) ? [t[a]] : t[a];
		}
	}
}
function xi(e, t) {
	let { textNodeName: n } = t, r = Object.keys(e).length;
	return !!(r === 0 || r === 1 && (e[n] || typeof e[n] == "boolean" || e[n] === 0));
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/XMLParser.js
var Si = class {
	constructor(e) {
		this.externalEntities = {}, this.options = Un(e);
	}
	parse(e, t) {
		if (typeof e != "string" && e.toString) e = e.toString();
		else if (typeof e != "string") throw Error("XML data is accepted in String or Bytes[] form.");
		if (t) {
			t === !0 && (t = {});
			let n = un(e, t);
			if (n !== !0) throw Error(`${n.err.msg}:${n.err.line}:${n.err.col}`);
		}
		let n = new Zr(this.options, this.externalEntities), r = n.parseXml(e);
		return this.options.preserveOrder || r === void 0 ? r : _i(r, this.options, n.matcher, n.readonlyMatcher);
	}
	addEntity(e, t) {
		if (t.indexOf("&") !== -1) throw Error("Entity value can't have '&'");
		if (e.indexOf("&") !== -1 || e.indexOf(";") !== -1) throw Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
		if (t === "&") throw Error("An entity with value '&' is not permitted");
		this.externalEntities[e] = t;
	}
	static getMetaDataSymbol() {
		return Gn.getMetaDataSymbol();
	}
};
//#endregion
//#region node_modules/fast-xml-builder/src/util.js
function J(e) {
	return typeof e == "number" && Object.is(e, -0) ? "-0" : String(e);
}
function Ci(e) {
	return J(e).replace(/--/g, "- -").replace(/--/g, "- -").replace(/-$/, "- ");
}
function wi(e) {
	return J(e).replace(/\]\]>/g, "]]]]><![CDATA[>");
}
function Ti(e) {
	return J(e).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
//#endregion
//#region node_modules/fast-xml-builder/src/orderedJs2Xml.js
var Ei = "\n";
function Di(e, t) {
	if (!Array.isArray(e) || e.length === 0) return "1.0";
	let n = e[0];
	if (Pi(n) === "?xml") {
		let e = n[":@"];
		if (e) {
			let n = t.attributeNamePrefix + "version";
			if (e[n]) return e[n];
		}
	}
	return "1.0";
}
function Oi(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
function ki(e, t) {
	let n = "";
	t.format && (n = Ei);
	let r = [];
	if (t.stopNodes && Array.isArray(t.stopNodes)) for (let e = 0; e < t.stopNodes.length; e++) {
		let n = t.stopNodes[e];
		typeof n == "string" ? r.push(new kr(n)) : n instanceof kr && r.push(n);
	}
	let i = rr("qName", { xmlVersion: Di(e, t) }), a = new Mr();
	return Ai(e, t, n, a, r, i);
}
function Ai(e, t, n, r, i, a) {
	let o = "", s = !1;
	if (t.maxNestedTags && r.getDepth() > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) {
		if (e != null) {
			let n = J(e);
			return n = Li(n, t), n;
		}
		return "";
	}
	for (let c = 0; c < e.length; c++) {
		let l = e[c], u = Pi(l);
		if (u === void 0) continue;
		let d = u === t.textNodeName || u === t.cdataPropName || u === t.commentPropName || u[0] === "?" ? u : Oi(u, !1, t, r, a), f = ji(l[":@"], t);
		r.push(d, f);
		let p = Ii(r, i);
		if (d === t.textNodeName) {
			let e = l[u];
			p || (e = t.tagValueProcessor(d, e), e = Li(e, t)), e = J(e), s && (o += n), o += e, s = !1, r.pop();
			continue;
		}
		if (d === t.cdataPropName) {
			s && (o += n);
			let e = l[u][0][t.textNodeName], i = wi(e);
			o += `<![CDATA[${i}]]>`, s = !1, r.pop();
			continue;
		}
		if (d === t.commentPropName) {
			let e = l[u][0][t.textNodeName], i = Ci(e);
			o += n + `<!--${i}-->`, s = !0, r.pop();
			continue;
		}
		if (d[0] === "?") {
			let e = Fi(l[":@"], t, p, r, a);
			o += (d === "?xml" ? "" : n) + `<${d}${e}?>`, s = !0, r.pop();
			continue;
		}
		let m = n;
		m !== "" && (m += t.indentBy);
		let h = n + `<${d}${Fi(l[":@"], t, p, r, a)}`, g;
		g = p ? Mi(l[u], t) : Ai(l[u], t, m, r, i, a), t.unpairedTags.indexOf(d) === -1 ? (!g || g.length === 0) && t.suppressEmptyNode ? o += h + "/>" : g && g.endsWith(">") ? o += h + `>${g}${n}</${d}>` : (o += h + ">", g && n !== "" && (g.includes("/>") || g.includes("</")) ? o += n + t.indentBy + g + n : o += g, o += `</${d}>`) : t.suppressUnpairedNode ? o += h + ">" : o += h + "/>", s = !0, r.pop();
	}
	return o;
}
function ji(e, t) {
	if (!e || t.ignoreAttributes) return null;
	let n = {}, r = !1;
	for (let i in e) {
		if (!Object.prototype.hasOwnProperty.call(e, i)) continue;
		let a = i.startsWith(t.attributeNamePrefix) ? i.substr(t.attributeNamePrefix.length) : i;
		n[a] = Ti(e[i]), r = !0;
	}
	return r ? n : null;
}
function Mi(e, t) {
	if (!Array.isArray(e)) return e == null ? "" : J(e);
	let n = "";
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = Pi(i);
		if (a === t.textNodeName) n += J(i[a]);
		else if (a === t.cdataPropName) n += i[a][0][t.textNodeName];
		else if (a === t.commentPropName) n += i[a][0][t.textNodeName];
		else if (a && a[0] === "?") continue;
		else if (a) {
			let e = Ni(i[":@"], t), r = Mi(i[a], t);
			!r || r.length === 0 ? n += `<${a}${e}/>` : n += `<${a}${e}>${r}</${a}>`;
		}
	}
	return n;
}
function Ni(e, t) {
	let n = "";
	if (e && !t.ignoreAttributes) for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = e[r];
		i === !0 && t.suppressBooleanAttributes ? n += ` ${r.substr(t.attributeNamePrefix.length)}` : n += ` ${r.substr(t.attributeNamePrefix.length)}="${Ti(i)}"`;
	}
	return n;
}
function Pi(e) {
	let t = Object.keys(e);
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (Object.prototype.hasOwnProperty.call(e, r) && r !== ":@") return r;
	}
}
function Fi(e, t, n, r, i) {
	let a = "";
	if (e && !t.ignoreAttributes) for (let o in e) {
		if (!Object.prototype.hasOwnProperty.call(e, o)) continue;
		let s = o.substr(t.attributeNamePrefix.length), c = n ? s : Oi(s, !0, t, r, i), l;
		n ? l = e[o] : (l = t.attributeValueProcessor(o, e[o]), l = Li(l, t)), l === !0 && t.suppressBooleanAttributes ? a += ` ${c}` : a += ` ${c}="${Ti(l)}"`;
	}
	return a;
}
function Ii(e, t) {
	if (!t || t.length === 0) return !1;
	for (let n = 0; n < t.length; n++) if (e.matches(t[n])) return !0;
	return !1;
}
function Li(e, t) {
	if (e && e.length > 0 && t.processEntities) for (let n = 0; n < t.entities.length; n++) {
		let r = t.entities[n];
		e = e.replace(r.regex, r.val);
	}
	return e;
}
//#endregion
//#region node_modules/fast-xml-builder/src/ignoreAttributes.js
function Ri(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/fast-xml-builder/src/fxb.js
var zi = {
	attributeNamePrefix: "@_",
	attributesGroupName: !1,
	textNodeName: "#text",
	ignoreAttributes: !0,
	cdataPropName: !1,
	format: !1,
	indentBy: "  ",
	suppressEmptyNode: !1,
	suppressUnpairedNode: !0,
	suppressBooleanAttributes: !0,
	tagValueProcessor: function(e, t) {
		return t;
	},
	attributeValueProcessor: function(e, t) {
		return t;
	},
	preserveOrder: !1,
	commentPropName: !1,
	unpairedTags: [],
	entities: [
		{
			regex: /* @__PURE__ */ RegExp("&", "g"),
			val: "&amp;"
		},
		{
			regex: /* @__PURE__ */ RegExp(">", "g"),
			val: "&gt;"
		},
		{
			regex: /* @__PURE__ */ RegExp("<", "g"),
			val: "&lt;"
		},
		{
			regex: /* @__PURE__ */ RegExp("'", "g"),
			val: "&apos;"
		},
		{
			regex: /* @__PURE__ */ RegExp("\"", "g"),
			val: "&quot;"
		}
	],
	processEntities: !0,
	stopNodes: [],
	oneListGroup: !1,
	maxNestedTags: 100,
	jPath: !0,
	sanitizeName: !1
};
function Bi(e) {
	if (this.options = Object.assign({}, zi, e), this.options.stopNodes && Array.isArray(this.options.stopNodes) && (this.options.stopNodes = this.options.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), this.stopNodeExpressions = [], this.options.stopNodes && Array.isArray(this.options.stopNodes)) for (let e = 0; e < this.options.stopNodes.length; e++) {
		let t = this.options.stopNodes[e];
		typeof t == "string" ? this.stopNodeExpressions.push(new kr(t)) : t instanceof kr && this.stopNodeExpressions.push(t);
	}
	this.options.ignoreAttributes === !0 || this.options.attributesGroupName ? this.isAttribute = function() {
		return !1;
	} : (this.ignoreAttributesFn = Ri(this.options.ignoreAttributes), this.attrPrefixLen = this.options.attributeNamePrefix.length, this.isAttribute = Gi), this.processTextOrObjNode = Ui, this.options.format ? (this.indentate = Wi, this.tagEndChar = ">\n", this.newLine = "\n") : (this.indentate = function() {
		return "";
	}, this.tagEndChar = ">", this.newLine = "");
}
function Vi(e, t) {
	let n = e["?xml"];
	if (n && typeof n == "object") {
		if (t.attributesGroupName && n[t.attributesGroupName]) {
			let e = n[t.attributesGroupName][t.attributeNamePrefix + "version"];
			if (e) return e;
		}
		let e = n[t.attributeNamePrefix + "version"];
		if (e) return e;
	}
	return "1.0";
}
function Hi(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
Bi.prototype.build = function(e) {
	if (this.options.preserveOrder) return ki(e, this.options);
	{
		Array.isArray(e) && this.options.arrayNodeName && this.options.arrayNodeName.length > 1 && (e = { [this.options.arrayNodeName]: e });
		let t = new Mr(), n = rr("qName", { xmlVersion: Vi(e, this.options) });
		return this.j2x(e, 0, t, n).val;
	}
}, Bi.prototype.j2x = function(e, t, n, r) {
	let i = "", a = "";
	if (this.options.maxNestedTags && n.getDepth() >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	let o = this.options.jPath ? n.toString() : n, s = this.checkStopNode(n);
	for (let c in e) {
		if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
		let l = c === this.options.textNodeName || c === this.options.cdataPropName || c === this.options.commentPropName || this.options.attributesGroupName && c === this.options.attributesGroupName || this.isAttribute(c) || c[0] === "?" ? c : Hi(c, !1, this.options, n, r);
		if (e[c] === void 0) this.isAttribute(c) && (a += "");
		else if (e[c] === null) this.isAttribute(c) || l === this.options.cdataPropName || l === this.options.commentPropName ? a += "" : l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
		else if (e[c] instanceof Date) a += this.buildTextValNode(e[c], l, "", t, n);
		else if (typeof e[c] != "object") {
			let u = this.isAttribute(c);
			if (u && !this.ignoreAttributesFn(u, o)) {
				let t = Hi(u, !0, this.options, n, r);
				i += this.buildAttrPairStr(t, J(e[c]), s);
			} else if (!u) {
				if (c === this.options.textNodeName) {
					let t = this.options.tagValueProcessor(c, J(e[c]));
					a += this.replaceEntitiesValue(t);
				} else {
					n.push(l);
					let r = this.checkStopNode(n);
					if (n.pop(), r) {
						let n = J(e[c]);
						a += n === "" ? this.indentate(t) + "<" + l + this.closeTag(l) + this.tagEndChar : this.indentate(t) + "<" + l + ">" + n + "</" + l + this.tagEndChar;
					} else a += this.buildTextValNode(e[c], l, "", t, n);
				}
			}
		} else if (Array.isArray(e[c])) {
			let i = e[c].length, o = "", s = "";
			for (let u = 0; u < i; u++) {
				let i = e[c][u];
				if (i !== void 0) {
					if (i === null) l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
					else if (typeof i == "object") {
						if (this.options.oneListGroup) {
							n.push(l);
							let e = this.j2x(i, t + 1, n, r);
							n.pop(), o += e.val, this.options.attributesGroupName && i.hasOwnProperty(this.options.attributesGroupName) && (s += e.attrStr);
						} else o += this.processTextOrObjNode(i, l, t, n, r);
					} else if (this.options.oneListGroup) {
						let e = this.options.tagValueProcessor(l, i);
						e = this.replaceEntitiesValue(e), e = J(e), o += e;
					} else {
						n.push(l);
						let e = this.checkStopNode(n);
						if (n.pop(), e) {
							let e = J(i);
							o += e === "" ? this.indentate(t) + "<" + l + this.closeTag(l) + this.tagEndChar : this.indentate(t) + "<" + l + ">" + e + "</" + l + this.tagEndChar;
						} else o += this.buildTextValNode(i, l, "", t, n);
					}
				}
			}
			this.options.oneListGroup && (o = this.buildObjectNode(o, l, s, t)), a += o;
		} else if (this.options.attributesGroupName && c === this.options.attributesGroupName) {
			let t = Object.keys(e[c]), a = t.length;
			for (let o = 0; o < a; o++) {
				let a = Hi(t[o], !0, this.options, n, r);
				i += this.buildAttrPairStr(a, J(e[c][t[o]]), s);
			}
		} else a += this.processTextOrObjNode(e[c], l, t, n, r);
	}
	return {
		attrStr: i,
		val: a
	};
}, Bi.prototype.buildAttrPairStr = function(e, t, n) {
	return n || (t = this.options.attributeValueProcessor(e, J(t)), t = this.replaceEntitiesValue(t)), this.options.suppressBooleanAttributes && t === "true" ? " " + e : " " + e + "=\"" + Ti(t) + "\"";
};
function Ui(e, t, n, r, i) {
	let a = this.extractAttributes(e);
	if (r.push(t, a), this.checkStopNode(r)) {
		let i = this.buildRawContent(e), a = this.buildAttributesForStopNode(e);
		return r.pop(), this.buildObjectNode(i, t, a, n);
	}
	let o = this.j2x(e, n + 1, r, i);
	return r.pop(), t[0] === "?" ? this.buildTextValNode("", t, o.attrStr, n, r) : e[this.options.textNodeName] !== void 0 && Object.keys(e).length === 1 ? this.buildTextValNode(e[this.options.textNodeName], t, o.attrStr, n, r) : this.buildObjectNode(o.val, t, o.attrStr, n);
}
Bi.prototype.extractAttributes = function(e) {
	if (!e || typeof e != "object") return null;
	let t = {}, n = !1;
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let r = e[this.options.attributesGroupName];
		for (let e in r) {
			if (!Object.prototype.hasOwnProperty.call(r, e)) continue;
			let i = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e;
			t[i] = Ti(r[e]), n = !0;
		}
	} else for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = this.isAttribute(r);
		i && (t[i] = Ti(e[r]), n = !0);
	}
	return n ? t : null;
}, Bi.prototype.buildRawContent = function(e) {
	if (typeof e == "string") return e;
	if (typeof e != "object" || !e) return String(e);
	if (e[this.options.textNodeName] !== void 0) return e[this.options.textNodeName];
	let t = "";
	for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n) || this.isAttribute(n) || this.options.attributesGroupName && n === this.options.attributesGroupName) continue;
		let r = e[n];
		if (n === this.options.textNodeName) t += r;
		else if (Array.isArray(r)) {
			for (let e of r) if (typeof e == "string" || typeof e == "number") t += `<${n}>${e}</${n}>`;
			else if (typeof e == "object" && e) {
				let r = this.buildRawContent(e), i = this.buildAttributesForStopNode(e);
				t += r === "" ? `<${n}${i}/>` : `<${n}${i}>${r}</${n}>`;
			}
		} else if (typeof r == "object" && r) {
			let e = this.buildRawContent(r), i = this.buildAttributesForStopNode(r);
			t += e === "" ? `<${n}${i}/>` : `<${n}${i}>${e}</${n}>`;
		} else t += `<${n}>${r}</${n}>`;
	}
	return t;
}, Bi.prototype.buildAttributesForStopNode = function(e) {
	if (!e || typeof e != "object") return "";
	let t = "";
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let n = e[this.options.attributesGroupName];
		for (let e in n) {
			if (!Object.prototype.hasOwnProperty.call(n, e)) continue;
			let r = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e, i = n[e];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Ti(i) + "\"";
		}
	} else for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n)) continue;
		let r = this.isAttribute(n);
		if (r) {
			let i = e[n];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Ti(i) + "\"";
		}
	}
	return t;
}, Bi.prototype.buildObjectNode = function(e, t, n, r) {
	if (e === "") return t[0] === "?" ? this.indentate(r) + "<" + t + n + "?" + this.tagEndChar : this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar;
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = "</" + t + this.tagEndChar, a = "";
		return t[0] === "?" && (a = "?", i = ""), (n || n === "") && e.indexOf("<") === -1 ? this.indentate(r) + "<" + t + n + a + ">" + e + i : this.options.commentPropName !== !1 && t === this.options.commentPropName && a.length === 0 ? this.indentate(r) + `<!--${Ci(e)}-->` + this.newLine : this.indentate(r) + "<" + t + n + a + this.tagEndChar + e + this.indentate(r) + i;
	}
}, Bi.prototype.closeTag = function(e) {
	let t = "";
	return this.options.unpairedTags.indexOf(e) === -1 ? t = this.options.suppressEmptyNode ? "/" : `></${e}` : this.options.suppressUnpairedNode || (t = "/"), t;
}, Bi.prototype.checkStopNode = function(e) {
	if (!this.stopNodeExpressions || this.stopNodeExpressions.length === 0) return !1;
	for (let t = 0; t < this.stopNodeExpressions.length; t++) if (e.matches(this.stopNodeExpressions[t])) return !0;
	return !1;
}, Bi.prototype.buildTextValNode = function(e, t, n, r, i) {
	if (this.options.cdataPropName !== !1 && t === this.options.cdataPropName) {
		let t = wi(e);
		return this.indentate(r) + `<![CDATA[${t}]]>` + this.newLine;
	}
	if (this.options.commentPropName !== !1 && t === this.options.commentPropName) {
		let t = Ci(e);
		return this.indentate(r) + `<!--${t}-->` + this.newLine;
	}
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = this.options.tagValueProcessor(t, e);
		return i = this.replaceEntitiesValue(i), i = J(i), i === "" ? this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar : this.indentate(r) + "<" + t + n + ">" + i + "</" + t + this.tagEndChar;
	}
}, Bi.prototype.replaceEntitiesValue = function(e) {
	if (e && e.length > 0 && this.options.processEntities) for (let t = 0; t < this.options.entities.length; t++) {
		let n = this.options.entities[t];
		e = e.replace(n.regex, n.val);
	}
	return e;
};
function Wi(e) {
	return this.options.indentBy.repeat(e);
}
function Gi(e) {
	return e.startsWith(this.options.attributeNamePrefix) && e !== this.options.textNodeName ? e.substr(this.attrPrefixLen) : !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js
var Ki = Bi;
//#endregion
//#region web/mapper/upstream/packages/gpx/src/portable-route-data.ts
function qi(e) {
	return {
		version: 1,
		closed: e.closed,
		style: e.style,
		annotationTypes: e.annotationTypes,
		sections: e.sections.flatMap((t) => {
			let n = m(e, t.start), r = m(e, t.end);
			return n === void 0 || r === void 0 ? [] : [{
				id: t.id,
				startOffset: n,
				endOffset: r,
				...t.annotationTypeId ? { annotationTypeId: t.annotationTypeId } : {},
				...t.name ? { name: t.name } : {},
				...t.style ? { style: t.style } : {},
				...t.data ? { data: t.data } : {}
			}];
		}),
		markers: e.markers.flatMap((t) => {
			let n = m(e, t.anchor);
			return n === void 0 ? [] : [{
				id: t.id,
				offset: n,
				...t.kind ? { kind: t.kind } : {},
				...t.annotationTypeId ? { annotationTypeId: t.annotationTypeId } : {},
				...t.label ? { label: t.label } : {},
				...t.data ? { data: t.data } : {}
			}];
		})
	};
}
function Ji(e) {
	if (typeof e == "string") try {
		let t = JSON.parse(e);
		return Yi(t) ? t : void 0;
	} catch {
		return;
	}
}
function Yi(e) {
	return aa(e) ? e.version === 1 && typeof e.closed == "boolean" && $i(e.style) && Array.isArray(e.annotationTypes) && e.annotationTypes.every(Xi) && Array.isArray(e.sections) && e.sections.every(Zi) && Array.isArray(e.markers) && e.markers.every(Qi) : !1;
}
function Xi(e) {
	return aa(e) && typeof e.id == "string" && typeof e.label == "string" && typeof e.color == "string" && na(e.icon);
}
function Zi(e) {
	return aa(e) && typeof e.id == "string" && ta(e.startOffset) && ta(e.endOffset) && na(e.annotationTypeId) && na(e.name) && (e.style === void 0 || $i(e.style)) && (e.data === void 0 || aa(e.data));
}
function Qi(e) {
	return aa(e) && typeof e.id == "string" && ta(e.offset) && na(e.kind) && na(e.annotationTypeId) && na(e.label) && (e.data === void 0 || aa(e.data));
}
function $i(e) {
	return aa(e) ? na(e.color) && na(e.casingColor) && na(e.gradientColor) && (e.colorBy === void 0 || e.colorBy === "elevation" || e.colorBy === "grade") && (e.gradientColors === void 0 || Array.isArray(e.gradientColors) && e.gradientColors.length <= 8 && e.gradientColors.every((e) => typeof e == "string")) && (e.gradientMode === void 0 || [
		"blend",
		"bands",
		"ribbon"
	].includes(e.gradientMode)) && (e.direction === void 0 || ea(e.direction)) && ra(e.opacity) && ra(e.width) && (e.dash === void 0 || Array.isArray(e.dash) && e.dash.every(ia)) : !1;
}
function ea(e) {
	return aa(e) && (e.enabled === void 0 || typeof e.enabled == "boolean") && na(e.color) && na(e.haloColor) && ra(e.haloWidth) && na(e.icon);
}
function ta(e) {
	return ia(e) && e >= 0 && e <= 1;
}
function na(e) {
	return e === void 0 || typeof e == "string";
}
function ra(e) {
	return e === void 0 || ia(e);
}
function ia(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function aa(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/export-gpx-route.ts
var oa = new Ki({
	attributeNamePrefix: "@_",
	format: !0,
	ignoreAttributes: !1,
	suppressEmptyNode: !0
});
function sa(e, t = {}) {
	let n = Ye(r(e), t.repeats, t.laps), i = n.points();
	if (i.length < 2) throw Error("A route requires at least two points to export.");
	let a = qi(e), o = n.spans.length > 1, s = /* @__PURE__ */ new Map(), c = (e, t) => n.distanceMeters > 0 ? (t.outputStartM + (e - t.startOffset) * n.baseDistance) / n.distanceMeters : 0, l = {
		...a,
		sections: n.spans.flatMap((e, t) => a.sections.flatMap((n) => {
			let r = Math.max(n.startOffset, e.startOffset), i = Math.min(n.endOffset, e.endOffset);
			return i > r ? [{
				...n,
				id: o ? `${n.id}-pass-${t + 1}` : n.id,
				startOffset: c(r, e),
				endOffset: c(i, e)
			}] : [];
		})),
		markers: a.markers.flatMap((e) => {
			let t = /* @__PURE__ */ new Set(), r = n.pointAtOffset(e.offset).coordinate;
			return n.spans.flatMap((n, i) => {
				if (e.offset < n.startOffset || e.offset > n.endOffset) return [];
				let a = c(e.offset, n), l = a.toFixed(10);
				if (t.has(l)) return [];
				t.add(l);
				let u = o ? `pass-${i + 1}:${e.id}` : e.id;
				return s.set(u, r), [{
					...e,
					id: u,
					offset: a
				}];
			});
		})
	};
	return oa.build({
		"?xml": {
			"@_version": "1.0",
			"@_encoding": "UTF-8"
		},
		gpx: {
			"@_version": "1.1",
			"@_creator": "The Mapper",
			"@_xmlns": "http://www.topografix.com/GPX/1/1",
			"@_xmlns:tm": "https://the-mapper.dev/gpx/1",
			metadata: {
				name: e.name,
				extensions: { "tm:route": { "#text": JSON.stringify(l) } }
			},
			wpt: l.markers.flatMap((e) => {
				let t = s.get(e.id);
				return t ? [{
					"@_lat": t.latitude,
					"@_lon": t.longitude,
					...e.label ? { name: e.label } : {}
				}] : [];
			}),
			trk: {
				name: e.name,
				trkseg: { trkpt: i.map(({ coordinate: e, elevation: t }) => ({
					"@_lat": e.latitude,
					"@_lon": e.longitude,
					...t === void 0 ? {} : { ele: t }
				})) }
			}
		}
	});
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/parse-gpx.ts
var ca = class extends Error {
	constructor(e) {
		super(e), this.name = "GpxParseError";
	}
}, la = new Si({
	ignoreAttributes: !1,
	attributeNamePrefix: "",
	parseAttributeValue: !0,
	removeNSPrefix: !0,
	trimValues: !0,
	isArray: (e) => [
		"trk",
		"trkseg",
		"trkpt",
		"rte",
		"rtept"
	].includes(e)
});
function ua(e) {
	let t;
	try {
		t = la.parse(e);
	} catch (e) {
		throw new ca(e instanceof Error ? e.message : "GPX could not be parsed.");
	}
	let n = fa(fa(t).gpx), r = pa(n.trk)[0], i = pa(n.rte)[0], a = (r ? pa(r.trkseg).flatMap((e) => pa(e.trkpt)) : i ? pa(i.rtept) : []).flatMap(da);
	if (a.length < 2) throw new ca("A GPX route requires at least two valid points.");
	let o = ha(r?.name ?? i?.name), s = Ji(fa(fa(n.metadata).extensions).route);
	return {
		...o ? { name: o } : {},
		points: a,
		...s ? { routeData: s } : {}
	};
}
function da(e) {
	let t = ma(e.lat), n = ma(e.lon);
	if (t === void 0 || n === void 0) return [];
	let r = ma(e.ele);
	return [{
		coordinate: P(n, t),
		...r === void 0 ? {} : { elevation: r }
	}];
}
function fa(e) {
	return typeof e == "object" && e ? e : {};
}
function pa(e) {
	return Array.isArray(e) ? e.map(fa) : [];
}
function ma(e) {
	let t = typeof e == "number" ? e : typeof e == "string" && e.trim() ? Number(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
}
function ha(e) {
	return typeof e == "string" && e.trim() ? e.trim() : void 0;
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/import-gpx-route.ts
function ga(e, t) {
	let n = ua(e), r = t.createId ?? (() => crypto.randomUUID()), i = f({
		id: t.id,
		...n.name ? { name: n.name } : {},
		...t.now ? { now: t.now } : {}
	}), a = n.points[0], o = n.points.at(-1);
	if (!a || !o) return i;
	let s = {
		id: r(),
		coordinate: a.coordinate,
		name: "Start"
	}, c = {
		id: r(),
		coordinate: o.coordinate,
		name: "Finish"
	}, l = {
		type: "LineString",
		coordinates: n.points.map(({ coordinate: e }) => e)
	}, u = n.points.every(({ elevation: e }) => e !== void 0) ? n.points.map(({ elevation: e }) => e) : void 0, d = r(), p = {
		...i,
		closed: n.routeData?.closed ?? _a(a.coordinate, o.coordinate),
		geometryLocked: !0,
		waypoints: [s, c],
		segments: [{
			id: d,
			startWaypointId: s.id,
			endWaypointId: c.id,
			geometry: l,
			source: { providerId: "gpx" },
			distanceMeters: tt(l),
			...u ? { elevations: u } : {}
		}],
		...n.routeData ? {
			style: n.routeData.style,
			annotationTypes: n.routeData.annotationTypes
		} : {}
	};
	return n.routeData ? {
		...p,
		sections: n.routeData.sections.flatMap((e) => {
			let t = M(p, e.startOffset), n = M(p, e.endOffset);
			return t && n ? [{
				id: e.id,
				start: t,
				end: n,
				...e.annotationTypeId ? { annotationTypeId: e.annotationTypeId } : {},
				...e.name ? { name: e.name } : {},
				...e.style ? { style: e.style } : {},
				...e.data ? { data: e.data } : {}
			}] : [];
		}),
		markers: n.routeData.markers.flatMap((e) => {
			let t = M(p, e.offset);
			return t ? [{
				id: e.id,
				anchor: t,
				...e.kind ? { kind: e.kind } : {},
				...e.annotationTypeId ? { annotationTypeId: e.annotationTypeId } : {},
				...e.label ? { label: e.label } : {},
				...e.data ? { data: e.data } : {}
			}] : [];
		})
	} : p;
}
function _a(e, t) {
	return e.longitude === t.longitude && e.latitude === t.latitude;
}
//#endregion
//#region web/mapper/upstream/editor/GpxTools.tsx
function va({ editor: e, route: t }) {
	let [n, r] = (0, U.useState)();
	async function i(n) {
		let i = n.target.files?.[0];
		if (i) try {
			if (i.size > 5242880) throw Error("Choose a GPX file smaller than 5 MiB.");
			e.replaceDocument(ga(await i.text(), { id: t.id })), r(void 0);
		} catch (e) {
			r(Zt(e, "GPX import failed."));
		} finally {
			n.target.value = "";
		}
	}
	function a() {
		let e = URL.createObjectURL(new Blob([sa(t, Ie(t))], { type: "application/gpx+xml" })), n = document.createElement("a");
		n.href = e, n.download = `${t.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route"}.gpx`, n.click(), URL.revokeObjectURL(e);
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "GPX import & export" }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Import GPX", /* @__PURE__ */ (0, W.jsx)("input", {
					type: "file",
					accept: ".gpx,application/gpx+xml",
					onChange: (e) => void i(e)
				})] }),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					disabled: !t.segments.length || !!be(t),
					onClick: a,
					children: "Export GPX"
				}),
				n && /* @__PURE__ */ (0, W.jsx)("p", {
					role: "alert",
					children: n
				}),
				t.geometryLocked && /* @__PURE__ */ (0, W.jsxs)("p", { children: [
					"Imported geometry is locked.",
					" ",
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						onClick: () => e.execute({
							type: "route.geometryLock",
							locked: !1
						}),
						children: "Unlock"
					})
				] })
			]
		})]
	});
}
//#endregion
//#region web/mapper/upstream/packages/react/src/RouteContextMenu.tsx
function ya({ registry: e, context: t, defaultActions: n = [], title: r, className: i, style: a, anchorPoint: o, boundary: s, renderIcon: c, onClose: l, children: u }) {
	let d = (0, U.useRef)(null), [f, p] = (0, U.useState)({
		left: 8,
		top: 8
	});
	(0, U.useLayoutEffect)(() => {
		let e = d.current, t = s ?? e?.offsetParent;
		if (!e || !(t instanceof HTMLElement) || !o) return;
		let n = () => {
			let n = t.getBoundingClientRect(), r = Math.max(8, Math.min(o.x + 8, t.clientWidth - e.offsetWidth - 8)) + (s ? n.left : 0), i = Math.max(8, Math.min(o.y + 8, t.clientHeight - e.offsetHeight - 8)) + (s ? n.top : 0), a = t.clientHeight - 16, c = t.clientWidth - 16;
			p((e) => e.left === r && e.top === i && e.maxHeight === a && e.maxWidth === c ? e : {
				left: r,
				top: i,
				maxHeight: a,
				maxWidth: c,
				...s ? { position: "fixed" } : {}
			});
		};
		n();
		let r = new ResizeObserver(n);
		return r.observe(e), r.observe(t), () => r.disconnect();
	}, [
		o?.x,
		o?.y,
		s
	]);
	let [m, h] = (0, U.useState)(), [g, _] = (0, U.useState)(), v = e.resolve(t, n);
	(0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && l();
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [l]);
	function y(e) {
		h(e.id), _(void 0), Promise.resolve(e.run()).then(() => {
			h(void 0), e.closeOnRun !== !1 && l();
		}).catch((e) => {
			h(void 0), _(e instanceof Error ? e.message : String(e));
		});
	}
	let b = /* @__PURE__ */ (0, W.jsxs)("div", {
		ref: d,
		className: i,
		style: o ? {
			...a,
			...f
		} : a,
		role: "dialog",
		"aria-label": "Route actions",
		children: [
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "route-context-menu-header",
				children: [r && /* @__PURE__ */ (0, W.jsx)("strong", { children: r }), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Close route actions",
					onClick: l,
					children: "×"
				})]
			}),
			u,
			v.map((e, t) => /* @__PURE__ */ (0, W.jsxs)("button", {
				type: "button",
				className: e.tone === "danger" ? "is-danger" : void 0,
				"data-action-group": e.group,
				"data-group-start": t > 0 && v[t - 1]?.group !== e.group ? "true" : void 0,
				disabled: e.disabled || m !== void 0,
				onClick: () => y(e),
				children: [e.icon && c?.(e.icon), /* @__PURE__ */ (0, W.jsx)("span", { children: m === e.id ? "Working…" : e.label })]
			}, e.id)),
			g && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: g
			})
		]
	});
	return s ? (0, Ct.createPortal)(b, document.body) : b;
}
//#endregion
//#region web/mapper/upstream/packages/react/src/RouteMap.tsx
function ba({ document: e, renderer: t, ref: n, className: r, focusCoordinate: i, routeAlternatives: a = [], waypointsVisible: o = !0, onMapClick: s, onRendererError: c, onSegmentMove: l, onTargetActivate: u, onWaypointMove: d, onMarkerMove: f, onSectionBoundaryMove: p }) {
	let m = (0, U.useRef)(null), h = (0, U.useRef)(null), g = (0, U.useRef)({
		onMapClick: s,
		onRendererError: c,
		onSegmentMove: l,
		onMarkerMove: f,
		onSectionBoundaryMove: p,
		onTargetActivate: u,
		onWaypointMove: d
	});
	return g.current = {
		onMapClick: s,
		onRendererError: c,
		onSegmentMove: l,
		onMarkerMove: f,
		onSectionBoundaryMove: p,
		onTargetActivate: u,
		onWaypointMove: d
	}, (0, U.useImperativeHandle)(n, () => ({
		fitToRoute: () => h.current?.fitToRoute(),
		focus: (e) => h.current?.focus(e)
	}), []), (0, U.useEffect)(() => {
		let n = m.current;
		if (!n) return;
		let r;
		try {
			r = t.mount(n, e);
		} catch (e) {
			g.current.onRendererError?.(e instanceof Error ? e : Error(String(e)));
			return;
		}
		h.current = r, r.setRouteAlternatives?.(a), r.setWaypointVisibility?.(o);
		let i = r.subscribe((e) => {
			e.type === "map.click" ? g.current.onMapClick(e.coordinate) : e.type === "renderer.error" ? g.current.onRendererError?.(e.error) : e.type === "target.activate" ? g.current.onTargetActivate(e.target, e.coordinate, e.screenPoint, e.trigger) : e.type === "segment.move" ? g.current.onSegmentMove(e.segmentId, e.coordinate) : e.type === "waypoint.move" ? g.current.onWaypointMove(e.waypointId, e.coordinate) : e.type === "marker.move" ? g.current.onMarkerMove(e.markerId, e.coordinate) : e.type === "section.boundary.move" && g.current.onSectionBoundaryMove(e.sectionId, e.boundary, e.coordinate);
		});
		return () => {
			i(), r.destroy(), h.current = null;
		};
	}, [t]), (0, U.useEffect)(() => {
		h.current?.setRouteAlternatives?.(a);
	}, [a]), (0, U.useEffect)(() => {
		h.current?.setWaypointVisibility?.(o);
	}, [o]), (0, U.useEffect)(() => {
		h.current?.setDocument(e);
	}, [e]), (0, U.useEffect)(() => {
		i && h.current?.focus(i);
	}, [i]), /* @__PURE__ */ (0, W.jsx)("div", {
		"aria-label": "Route map",
		className: r,
		ref: m,
		role: "region"
	});
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-editor-history-shortcuts.ts
function xa(e) {
	(0, U.useEffect)(() => {
		function t(t) {
			t.defaultPrevented || t.altKey || !(t.metaKey || t.ctrlKey) || t.key.toLowerCase() !== "z" || Sa(t.target) || (t.preventDefault(), t.shiftKey ? e.redo() : e.undo());
		}
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [e]);
}
function Sa(e) {
	return e instanceof HTMLElement && !!e.closest("input, select, textarea, [contenteditable='true']");
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-draft.ts
function Ca(e, t, n = 500) {
	let [r, i] = (0, U.useState)("loading");
	return (0, U.useEffect)(() => {
		let r = !1, a = !1, o, s = Promise.resolve(), c = e.document;
		function l(e) {
			clearTimeout(o), o = setTimeout(() => {
				s = s.then(async () => {
					if (!r) try {
						await t.save(e), r || i((e) => e === "error" ? "ready" : e);
					} catch {
						r || i("error");
					}
				});
			}, n);
		}
		let u = e.subscribe((e) => {
			a && l(e);
		});
		return t.load(c.id).then((t) => {
			if (r) return;
			let n = e.document !== c;
			t && !n ? (e.replaceDocument(t), i("recovered")) : i("ready"), a = !0, n && l(e.document);
		}).catch(() => {
			r || (a = !0, i("error"), e.document !== c && l(e.document));
		}), () => {
			r = !0, clearTimeout(o), u();
		};
	}, [
		n,
		e,
		t
	]), r;
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-editor.ts
function wa(e) {
	let t = (0, U.useCallback)((t) => e.subscribe(() => t()), [e]), n = (0, U.useCallback)(() => e.document, [e]);
	return (0, U.useSyncExternalStore)(t, n, n);
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-planner.ts
function Ta(e) {
	return (0, U.useSyncExternalStore)((t) => e.subscribe(t), () => e.state);
}
//#endregion
//#region web/mapper/route-color-presets.ts
var Ea = [
	{
		id: "terrain",
		label: "Terrain",
		colors: [
			"#2d6a4f",
			"#74c69d",
			"#e9c46a",
			"#bc6c25",
			"#f4f1ea"
		],
		mode: "blend"
	},
	{
		id: "rainbow",
		label: "Rainbow",
		colors: [
			"#e53935",
			"#fb8c00",
			"#fdd835",
			"#43a047",
			"#1e88e5",
			"#8e24aa"
		],
		mode: "blend"
	},
	{
		id: "sunset",
		label: "Sunset",
		colors: [
			"#2a1b5c",
			"#c2185b",
			"#ff7043",
			"#ffca28"
		],
		mode: "blend"
	},
	{
		id: "ocean",
		label: "Ocean",
		colors: [
			"#0b3c5d",
			"#1d7fb8",
			"#5fc9d8",
			"#c9f2ef"
		],
		mode: "blend"
	},
	{
		id: "forest",
		label: "Forest",
		colors: [
			"#1b4332",
			"#40916c",
			"#95d5b2"
		],
		mode: "blend"
	},
	{
		id: "fire",
		label: "Fire",
		colors: [
			"#6a040f",
			"#d00000",
			"#f48c06",
			"#ffba08"
		],
		mode: "blend"
	},
	{
		id: "aurora",
		label: "Aurora",
		colors: [
			"#0d1b2a",
			"#2ec4b6",
			"#7b2cbf",
			"#c77dff"
		],
		mode: "blend"
	},
	{
		id: "neon",
		label: "Neon",
		colors: [
			"#ff00a8",
			"#00e5ff",
			"#b2ff00"
		],
		mode: "bands"
	},
	{
		id: "racing",
		label: "Racing",
		colors: [
			"#ffffff",
			"#d62828",
			"#ffffff"
		],
		mode: "ribbon"
	}
];
function Da(e) {
	let { colors: t } = e;
	return e.mode === "blend" ? `linear-gradient(90deg, ${t.join(", ")})` : `linear-gradient(180deg, ${t.map((e, n) => `${e} ${n / t.length * 100}% ${(n + 1) / t.length * 100}%`).join(", ")})`;
}
//#endregion
//#region web/mapper/upstream/editor/RouteStyleEditor.tsx
var Oa = "#285b4d", ka = ["#285b4d", "#e4572e"], Aa = [
	{
		id: "solid",
		label: "Solid"
	},
	{
		id: "colors",
		label: "Colours"
	},
	{
		id: "elevation",
		label: "Elevation"
	}
], ja = [
	{
		id: "blend",
		label: "Blend",
		hint: "Colours flow into each other from start to finish."
	},
	{
		id: "bands",
		label: "Bands",
		hint: "Equal solid blocks of colour along the route."
	},
	{
		id: "ribbon",
		label: "Ribbon",
		hint: "Stripes side by side across the line. The first colour is on the left."
	}
], Ma = [{
	id: "blend",
	label: "Blend",
	hint: "Colours fade smoothly from the lowest point to the highest."
}, {
	id: "bands",
	label: "Bands",
	hint: "Contour-style steps: each colour covers an equal slice of height."
}];
function Na({ editor: e, route: t }) {
	let r = t.style.colorBy === "elevation" || t.style.colorBy === "grade", i = y(t.style), a = r ? "elevation" : i ? "colors" : "solid", o = i ?? (a === "elevation" ? Je : void 0), s = a === "elevation" ? Ma : ja, c = t.style.gradientMode ?? "blend", l = s.some((e) => e.id === c) ? c : "blend", u = a === "elevation" ? n(t) : void 0, d = (t, n) => e.execute({
		type: "route.style.update",
		style: t
	}, n ? { historyGroup: n } : void 0), f = (e, t) => d({
		gradientColors: e,
		gradientColor: void 0
	}, t), p = (e) => d({
		colorBy: e === "elevation" ? "elevation" : void 0,
		gradientColors: e === "solid" ? void 0 : i ?? (e === "elevation" ? Je : ka),
		gradientMode: e === "elevation" && c === "ribbon" ? "blend" : t.style.gradientMode,
		gradientColor: void 0
	});
	return /* @__PURE__ */ (0, W.jsx)("div", {
		className: "route-style-panel",
		children: /* @__PURE__ */ (0, W.jsxs)("section", {
			className: "control-body route-appearance",
			"aria-label": "Route appearance",
			children: [
				/* @__PURE__ */ (0, W.jsx)("div", {
					className: "route-appearance__modes",
					role: "radiogroup",
					"aria-label": "Route colour",
					children: Aa.map((e) => /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": a === e.id,
						onClick: () => a !== e.id && p(e.id),
						children: e.label
					}, e.id))
				}),
				a === "solid" && /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Route color", /* @__PURE__ */ (0, W.jsx)(Tt, {
					"aria-label": "Route color",
					value: t.style.color ?? Oa,
					onChange: (e, t) => d({ color: e }, t)
				})] }),
				a !== "solid" && o && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsx)("div", {
						className: "route-presets",
						role: "group",
						"aria-label": "Colour presets",
						children: Ea.map((e) => /* @__PURE__ */ (0, W.jsxs)("button", {
							type: "button",
							className: "route-preset",
							title: e.label,
							"aria-pressed": o.length === e.colors.length && o.every((t, n) => t.toLowerCase() === e.colors[n]),
							onClick: () => d({
								gradientColors: e.colors,
								gradientColor: void 0,
								...a === "colors" ? { gradientMode: e.mode } : {}
							}),
							children: [/* @__PURE__ */ (0, W.jsx)("span", {
								className: "route-preset__swatch",
								style: { background: Da(e) },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, W.jsx)("span", { children: e.label })]
						}, e.id))
					}),
					a === "elevation" && /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "route-elevation-scale",
						children: [
							/* @__PURE__ */ (0, W.jsx)("span", { children: u ? `Lowest ${Math.round(u.min)} m` : "Lowest" }),
							/* @__PURE__ */ (0, W.jsx)("span", {
								className: "route-elevation-scale__bar",
								style: { background: `linear-gradient(90deg, ${o.join(", ")})` },
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, W.jsx)("span", { children: u ? `Highest ${Math.round(u.max)} m` : "Highest" })
						]
					}),
					/* @__PURE__ */ (0, W.jsx)("ol", {
						className: "route-color-list",
						"aria-label": a === "elevation" ? "Colours from lowest to highest" : "Route colours",
						children: o.map((e, t) => /* @__PURE__ */ (0, W.jsxs)("li", { children: [
							/* @__PURE__ */ (0, W.jsx)(Tt, {
								"aria-label": `Colour ${t + 1}`,
								value: e,
								onChange: (e, n) => f(o.map((n, r) => r === t ? e : n), n)
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								className: "route-color-list__icon",
								"aria-label": `Move colour ${t + 1} up`,
								title: "Move up",
								disabled: t === 0,
								onClick: () => f(o.map((e, n) => n === t - 1 ? o[t] : n === t ? o[t - 1] : e)),
								children: "↑"
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								className: "route-color-list__icon",
								"aria-label": `Remove colour ${t + 1}`,
								title: "Remove",
								disabled: o.length <= 2,
								onClick: () => f(o.filter((e, n) => n !== t)),
								children: "×"
							})
						] }, t))
					}),
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						disabled: o.length >= 8,
						onClick: () => f([...o, o.at(-1) ?? Oa]),
						children: o.length >= 8 ? "Up to 8 colours" : "Add colour"
					}),
					/* @__PURE__ */ (0, W.jsx)("div", {
						className: "route-appearance__modes",
						role: "radiogroup",
						"aria-label": "How colours are drawn",
						style: { gridTemplateColumns: `repeat(${s.length}, 1fr)` },
						children: s.map((e) => /* @__PURE__ */ (0, W.jsx)("button", {
							type: "button",
							role: "radio",
							"aria-checked": l === e.id,
							onClick: () => l !== e.id && d({ gradientMode: e.id }),
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ (0, W.jsxs)("p", {
						className: "control-hint",
						children: [s.find((e) => e.id === l).hint, a === "elevation" && !u && " Heights are still loading; the route stays solid until they arrive."]
					})
				] })
			]
		})
	});
}
//#endregion
//#region web/mapper/upstream/editor/MarkersEditor.tsx
function Pa({ editor: e, route: t, kinds: n }) {
	return t.markers.length === 0 ? null : /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group",
		open: !0,
		children: [/* @__PURE__ */ (0, W.jsxs)("summary", { children: ["Markers ", /* @__PURE__ */ (0, W.jsx)("small", { children: t.markers.length })] }), /* @__PURE__ */ (0, W.jsx)("section", {
			className: "control-body",
			"aria-label": "Markers",
			children: /* @__PURE__ */ (0, W.jsx)("ul", { children: t.markers.map((t, r) => /* @__PURE__ */ (0, W.jsxs)("li", {
				className: "marker-settings-row",
				children: [
					/* @__PURE__ */ (0, W.jsx)("input", {
						"aria-label": `Marker ${r + 1} label`,
						defaultValue: t.label ?? "",
						placeholder: `Marker ${r + 1}`,
						onBlur: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							label: n.target.value.trim() || null
						})
					}, `${t.id}:${t.label}`),
					/* @__PURE__ */ (0, W.jsxs)("select", {
						"aria-label": `Marker ${r + 1} kind`,
						value: t.kind ?? "",
						onChange: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							kind: n.target.value || null
						}),
						children: [/* @__PURE__ */ (0, W.jsx)("option", {
							value: "",
							children: "Choose marker kind"
						}), n.values().map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					}),
					/* @__PURE__ */ (0, W.jsx)(Et, {
						label: `Remove marker ${r + 1}`,
						onClick: () => e.execute({
							type: "marker.remove",
							markerId: t.id
						})
					})
				]
			}, t.id)) })
		})]
	});
}
//#endregion
//#region web/mapper/upstream/editor/LocationSearch.tsx
function Fa({ provider: e, onResult: t, onCurrentLocation: n }) {
	let [r, i] = (0, U.useState)(""), [a, o] = (0, U.useState)([]), [s, c] = (0, U.useState)(!1), [l, u] = (0, U.useState)(), d = (0, U.useRef)(void 0), f = (0, U.useRef)(void 0), p = (0, U.useRef)(0), [m, h] = (0, U.useState)(!1), [g, _] = (0, U.useState)(-1), [v, y] = (0, U.useState)(!1);
	async function b() {
		if (!e) return;
		clearTimeout(d.current), f.current?.abort();
		let t = ++p.current, n = new AbortController();
		if (f.current = n, r.trim().length < 3) c(!1);
		else {
			c(!0), u(void 0);
			try {
				let i = await e.search({
					query: r.trim(),
					limit: 5
				}, { signal: n.signal });
				t === p.current && !n.signal.aborted && (o(i), _(-1));
			} catch (e) {
				t === p.current && !n.signal.aborted && u(Zt(e, "Location search failed."));
			} finally {
				t === p.current && c(!1);
			}
		}
	}
	(0, U.useEffect)(() => (f.current?.abort(), ++p.current, o([]), _(-1), c(!1), u(void 0), !m && !v && r.trim().length >= 3 && (d.current = setTimeout(() => void b(), 300)), () => {
		clearTimeout(d.current), f.current?.abort(), ++p.current;
	}), [
		r,
		e,
		m,
		v
	]);
	function x(e) {
		clearTimeout(d.current), f.current?.abort(), ++p.current, y(!0), o([]), c(!1), t(e);
	}
	function S(e) {
		e.preventDefault(), g >= 0 && a[g] ? x(a[g]) : m || b();
	}
	function C() {
		navigator.geolocation ? navigator.geolocation.getCurrentPosition(({ coords: e }) => {
			u(void 0), n({
				latitude: e.latitude,
				longitude: e.longitude
			});
		}, () => u("Could not get your location. Check browser permissions."), {
			enableHighAccuracy: !0,
			timeout: 1e4
		}) : u("Location is not available in this browser.");
	}
	return /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "control-card location-search",
		"aria-labelledby": "location-heading",
		children: [
			/* @__PURE__ */ (0, W.jsx)("h3", {
				id: "location-heading",
				children: e ? "Find a place" : "Add a place"
			}),
			e && /* @__PURE__ */ (0, W.jsxs)("form", {
				className: "inline-form",
				onSubmit: (e) => void S(e),
				children: [/* @__PURE__ */ (0, W.jsx)("input", {
					"aria-label": "Address or place",
					placeholder: "Address or place",
					value: r,
					role: "combobox",
					"aria-autocomplete": "list",
					"aria-controls": "place-results",
					"aria-expanded": a.length > 0,
					"aria-activedescendant": g >= 0 ? `place-result-${g}` : void 0,
					onCompositionStart: () => h(!0),
					onCompositionEnd: () => h(!1),
					onChange: (e) => {
						y(!1), i(e.target.value);
					},
					onKeyDown: (e) => {
						e.key === "Escape" && (y(!0), o([])), (e.key === "ArrowDown" || e.key === "ArrowUp") && a.length && (e.preventDefault(), _((t) => t < 0 ? e.key === "ArrowDown" ? 0 : a.length - 1 : (t + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length));
					}
				}), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "submit",
					disabled: s || r.trim().length < 3,
					children: s ? "Searching…" : "Search"
				})]
			}),
			/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				onClick: C,
				children: "Use current location"
			}),
			l && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: l
			}),
			a.length > 0 && /* @__PURE__ */ (0, W.jsx)("ol", {
				id: "place-results",
				role: "listbox",
				"aria-label": "Places",
				"aria-busy": s,
				children: a.map((e, t) => /* @__PURE__ */ (0, W.jsx)("li", {
					role: "presentation",
					children: /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						role: "option",
						id: `place-result-${t}`,
						"aria-selected": g === t,
						onClick: () => x(e),
						children: e.label
					})
				}, `${e.id}:${e.coordinate.longitude}:${e.coordinate.latitude}:${t}`))
			}),
			e && /* @__PURE__ */ (0, W.jsx)("small", { children: "Search © Mapbox" })
		]
	});
}
//#endregion
//#region web/mapper/upstream/editor/RouteLegend.tsx
function Ia({ additionalEntries: e = [], route: t }) {
	if (t.segments.length === 0) return null;
	let n = fe(t);
	return /* @__PURE__ */ (0, W.jsx)("aside", {
		className: "route-legend",
		"aria-label": "Route legend",
		children: /* @__PURE__ */ (0, W.jsxs)("ul", { children: [
			/* @__PURE__ */ (0, W.jsxs)("li", {
				className: "route-legend-route",
				children: [/* @__PURE__ */ (0, W.jsx)("span", {
					className: "route-legend-line",
					style: { background: je(t) }
				}), /* @__PURE__ */ (0, W.jsx)("strong", { children: B(t) })]
			}),
			n.map((e) => /* @__PURE__ */ (0, W.jsxs)("li", { children: [/* @__PURE__ */ (0, W.jsx)("span", {
				className: "route-legend-marker",
				style: { background: e.color },
				children: e.icon ?? ""
			}), e.label] }, e.id)),
			e.map((e) => /* @__PURE__ */ (0, W.jsxs)("li", {
				title: e.description,
				children: [/* @__PURE__ */ (0, W.jsx)("span", {
					className: `route-legend-surface is-${e.decoration ?? "solid"}`,
					style: { backgroundColor: e.color }
				}), e.label]
			}, e.id))
		] })
	});
}
//#endregion
//#region web/mapper/upstream/editor/RouteVariantsEditor.tsx
function La({ editor: e, route: t, compare: n, onCompareChange: r }) {
	let i = t.variants ?? [], a = i.find(({ id: e }) => e === t.activeVariantId);
	function o() {
		e.execute({
			type: "variant.add",
			name: i.length === 0 ? t.name : he(a?.name || t.name, i),
			color: i.length === 0 ? t.style.color : Qt[i.length % Qt.length]
		});
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group route-variant-options",
		children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Variant options" }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body",
			children: [
				i.length > 1 && /* @__PURE__ */ (0, W.jsxs)("label", {
					className: "compare-toggle",
					children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: n,
						onChange: (e) => r(e.target.checked)
					}), "Compare variants on map"]
				}),
				a && /* @__PURE__ */ (0, W.jsxs)("fieldset", { children: [
					/* @__PURE__ */ (0, W.jsx)("legend", { children: "Active variant" }),
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						disabled: t.geometryLocked || t.segments.length === 0,
						onClick: o,
						children: "Duplicate variant"
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Variant name", /* @__PURE__ */ (0, W.jsx)("input", {
						defaultValue: oe(a.name),
						onBlur: (t) => {
							let n = t.target.value.trim();
							n && n !== a.name && e.execute({
								type: "variant.update",
								variantId: a.id,
								name: n
							});
						}
					}, `${a.id}:${a.name}`)] }),
					/* @__PURE__ */ (0, W.jsx)(Et, {
						label: "Remove variant",
						onClick: () => e.execute({
							type: "variant.remove",
							variantId: a.id
						})
					})
				] }),
				i.length === 0 && /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					disabled: t.waypoints.length === 0,
					onClick: o,
					children: "Create route variant"
				})
			]
		})]
	});
}
//#endregion
//#region web/mapper/upstream/editor/MapActionIcon.tsx
function Ra({ name: e }) {
	let t = e.startsWith("marker") ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" }), /* @__PURE__ */ (0, W.jsx)("circle", {
		cx: "12",
		cy: "10",
		r: "2"
	})] }) : e.startsWith("branch") ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M6 3v5a4 4 0 0 0 4 4h8" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "m15 9 3 3-3 3" }),
		/* @__PURE__ */ (0, W.jsx)("path", { d: "M6 21v-5a4 4 0 0 1 4-4" })
	] }) : e.startsWith("section") ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "M4 16 9 6l6 12 5-10" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "M3 20h18" })] }) : e === "route.return" ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "M9 6 4 11l5 5" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "M4 11h11a5 5 0 0 1 0 10" })] }) : e.includes("refresh") ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("path", { d: "M20 7h-5V2" }), /* @__PURE__ */ (0, W.jsx)("path", { d: "M20 7a8 8 0 1 0 1 7" })] }) : /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("circle", {
		cx: "12",
		cy: "12",
		r: "5"
	}), /* @__PURE__ */ (0, W.jsx)("path", { d: "M12 4V2M12 22v-2M4 12H2M22 12h-2" })] });
	return /* @__PURE__ */ (0, W.jsx)("svg", {
		className: "route-action-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: t
	});
}
//#endregion
//#region web/mapper/upstream/editor/MarkerKindIcon.tsx
function za({ kind: e }) {
	return /* @__PURE__ */ (0, W.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ (0, W.jsx)("path", { d: {
			regroup: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-1a2 2 0 1 0 0-4M2 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3m3-7a4 4 0 0 1 4 4v3",
			cafe: "M4 4h12v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V4Zm12 1h2a3 3 0 0 1 0 6h-2M3 21h16",
			water: "M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13ZM8 15a4 4 0 0 0 4 4",
			food: "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M20 21V3c-4 2-5 6-5 10h5",
			viewpoint: "m2 20 7-14 5 9 3-5 5 10H2Zm5-10 2 2 2-2M17 3v3m-2-1h4",
			photo: "M3 7h4l2-3h6l2 3h4v14H3V7Zm13 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z",
			repair: "m14 7 3 3 4-4a7 7 0 0 1-9 9l-7 7-3-3 7-7a7 7 0 0 1 9-9l-4 4Z",
			"first-aid": "M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z",
			toilets: "M9 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm10 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM4 10h6v6H8v6H6v-6H4v-6Zm11 0h4l2 8h-3v4h-2v-4h-3l2-8Z",
			hazard: "m12 3 10 18H2L12 3Zm0 6v5m0 3v1",
			parking: "M5 22V2h8a6 6 0 0 1 0 12H5m4-8h4a2 2 0 0 1 0 4H9V6Z",
			lodging: "M3 21V5m18 16V10H3m0 7h18M7 6h4v4H7V6Z"
		}[e] ?? "M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12Z" })
	});
}
//#endregion
//#region web/mapper/upstream/editor/MarkerKindPicker.tsx
function Ba({ editor: e, route: t, markerId: n, kinds: r }) {
	let i = t.markers.find(({ id: e }) => e === n);
	if (!i) return null;
	let a = i.kind ? r.get(i.kind) : void 0, o = r.values().reduce((e, t) => {
		let n = e.get(t.category) ?? [];
		return n.push(t), e.set(t.category, n), e;
	}, /* @__PURE__ */ new Map()), s = i.variantIds ?? (t.activeVariantId ? [t.activeVariantId] : []), c = i.data;
	function l(t, r) {
		let i = { ...c };
		r === void 0 || r === "" ? delete i[t] : i[t] = r, e.execute({
			type: "marker.update",
			markerId: n,
			data: Object.keys(i).length > 0 ? i : null
		});
	}
	return /* @__PURE__ */ (0, W.jsxs)("div", {
		className: "marker-kind-picker",
		children: [
			/* @__PURE__ */ (0, W.jsxs)("label", { children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: ["Custom name ", /* @__PURE__ */ (0, W.jsx)("small", { children: "(optional)" })] }), /* @__PURE__ */ (0, W.jsx)("input", {
				defaultValue: i.label ?? "",
				placeholder: a?.label ?? "Name this stop",
				onBlur: (t) => e.execute({
					type: "marker.update",
					markerId: n,
					label: t.target.value.trim() || null
				})
			}, `${i.id}:${i.label}`)] }),
			/* @__PURE__ */ (0, W.jsx)("p", {
				className: "control-hint",
				children: "Choose a stop type"
			}),
			[...o].map(([t, r]) => /* @__PURE__ */ (0, W.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, W.jsx)("legend", { children: t }), /* @__PURE__ */ (0, W.jsx)("div", {
				className: "marker-kind-options",
				children: r.map((t) => /* @__PURE__ */ (0, W.jsxs)("button", {
					type: "button",
					"aria-pressed": i.kind === t.id,
					title: t.description,
					onClick: () => e.execute({
						type: "marker.update",
						markerId: n,
						kind: t.id
					}),
					children: [/* @__PURE__ */ (0, W.jsx)("span", {
						style: { background: t.presentation?.color ?? "#475569" },
						children: /* @__PURE__ */ (0, W.jsx)(za, { kind: t.id })
					}), t.label]
				}, t.id))
			})] }, t)),
			a?.description && /* @__PURE__ */ (0, W.jsx)("p", {
				className: "control-hint",
				children: a.description
			}),
			a?.fields?.map((e) => /* @__PURE__ */ (0, W.jsx)("label", { children: e.type === "boolean" ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("input", {
				type: "checkbox",
				checked: i.data?.[e.key] === !0,
				onChange: (t) => l(e.key, t.target.checked)
			}), e.label] }) : e.type === "select" ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [e.label, /* @__PURE__ */ (0, W.jsxs)("select", {
				value: String(i.data?.[e.key] ?? ""),
				onChange: (t) => l(e.key, t.target.value),
				children: [/* @__PURE__ */ (0, W.jsx)("option", {
					value: "",
					children: "Not specified"
				}), e.options?.map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
					value: e.value,
					children: e.label
				}, e.value))]
			})] }) : /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [e.label, /* @__PURE__ */ (0, W.jsx)("input", {
				type: e.type,
				defaultValue: String(i.data?.[e.key] ?? ""),
				placeholder: e.placeholder,
				onBlur: (t) => l(e.key, e.type === "number" ? Number.isFinite(t.target.valueAsNumber) ? t.target.valueAsNumber : void 0 : t.target.value)
			})] }) }, e.key)),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, W.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, W.jsx)("legend", { children: "Show on routes" }), t.variants?.map((r) => {
				let i = r.id === t.activeVariantId;
				return /* @__PURE__ */ (0, W.jsxs)("label", { children: [
					/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: s.includes(r.id),
						disabled: i,
						onChange: (t) => e.execute({
							type: "marker.variants.set",
							markerId: n,
							variantIds: t.target.checked ? [.../* @__PURE__ */ new Set([...s, r.id])] : s.filter((e) => e !== r.id)
						})
					}),
					r.name,
					i ? " (current)" : ""
				] }, r.id);
			})] })
		]
	});
}
//#endregion
//#region web/mapper/upstream/editor/useRouteSurfaces.ts
function Va({ route: e, enrichmentProvider: t, surfaceAnalysisAvailable: n, plannerStatus: r, hasUnroutedWaypoints: i }) {
	let a = e.segments.some(({ source: e }) => e?.providerId === "manual"), [s, c] = (0, U.useState)(), l = o(e), u = e.activeVariantId || "primary", d = (0, U.useMemo)(() => {
		if (n) return C(e) ?? V(e) ?? (s?.shape === l && s.variant === u ? s.facts : void 0);
	}, [
		e.segments,
		e.extensions,
		e.activeVariantId,
		s,
		n
	]), f = (0, U.useRef)(void 0), p = (0, U.useRef)(void 0), m = (0, U.useRef)(0);
	(0, U.useEffect)(() => {
		f.current?.abort();
		let t = C(e), s = `${e.activeVariantId || "primary"}:${o(e)}`;
		if (!n || a || !e.segments.length || t || r === "routing" || r === "error" || i || p.current === s) return;
		let c = x(e)?.complete, l = setTimeout(() => {
			c || (m.current = Date.now()), h().then((e) => {
				e && (p.current = s);
			});
		}, c ? 0 : Math.max(2e3, 15e3 - (Date.now() - m.current)));
		return () => {
			clearTimeout(l), f.current?.abort();
		};
	}, [
		t,
		n,
		a,
		i,
		r,
		l,
		u
	]);
	async function h() {
		if (!n) return !1;
		f.current?.abort();
		let r = new AbortController();
		f.current = r;
		try {
			let n = await t.enrich(e, { signal: r.signal });
			if (r.signal.aborted) return !1;
			c({
				shape: o(e),
				variant: e.activeVariantId || "primary",
				facts: n.facts.filter((e) => e.kind === "span" && e.category === "surface")
			});
		} catch {} finally {
			f.current === r && (f.current = void 0);
		}
		return !r.signal.aborted;
	}
	return d;
}
function Ha(e, t) {
	let n = e.segments.find(({ id: e }) => e === t.segmentId);
	return n ? et(n.geometry, t.offset) : void 0;
}
var Ua = (e, t) => m(e, t.start) !== void 0 && m(e, t.end) !== void 0;
function Wa(e, t, n, r) {
	let i;
	for (let a of e.segments) {
		let o = nt(a.geometry, t), s = et(a.geometry, o);
		if (!s || Xe(s, t) > 30) continue;
		let c = {
			segmentId: a.id,
			offset: o
		}, l = Math.abs((m(e, c) ?? 0) * r - n);
		(!i || l < i.score) && (i = {
			anchor: c,
			score: l
		});
	}
	return i?.anchor;
}
function Ga(e, t) {
	let n = R(t);
	if (!n.length || n.every((e) => Ua(t, e))) return {
		sections: n,
		removed: [],
		changed: !1
	};
	let r = rt(e), i = rt(t), a = [], o = [];
	for (let s of n) {
		if (Ua(t, s)) {
			a.push(s);
			continue;
		}
		let n = Ha(e, s.start), c = Ha(e, s.end), l = m(e, s.start), u = m(e, s.end), d = n && l !== void 0 ? Wa(t, n, l * r, i) : void 0, f = c && u !== void 0 ? Wa(t, c, u * r, i) : void 0, p = d && m(t, d), h = f && m(t, f);
		d && f && p !== void 0 && h !== void 0 && h > p ? a.push({
			...s,
			start: d,
			end: f
		}) : o.push(s);
	}
	return {
		sections: a,
		removed: o,
		changed: !0
	};
}
function Ka(e, t) {
	let n = new Set(R(e).map(({ id: e }) => e));
	return t.filter((t) => !n.has(t.id) && Ua(e, t));
}
//#endregion
//#region web/mapper/route-payload.ts
function qa(e, t) {
	let n = (e, t) => {
		if (!e.segments.length || e.waypoints.length < 2) throw Error(`“${t}” needs a route with at least two waypoints before saving.`);
		if (e.waypoints.length > 600) throw Error(`“${t}” has ${e.waypoints.length} waypoints. The save limit is 600 per variant.`);
		Ie(e);
	};
	if (n(e, e.variants?.find((t) => t.id === e.activeVariantId)?.name || e.name), e.variants?.length) {
		let t = new it(e);
		for (let r of e.variants) t.execute({
			type: "variant.select",
			variantId: r.id
		}, { history: "ignore" }), n(t.document, r.name);
	}
	return {
		document: A(e),
		rideType: t(e)
	};
}
//#endregion
//#region web/mapper/route-providers.ts
function Ja({ editor: t, mapboxToken: n, geocodingPermanent: r = !1, snapUrl: i, library: a, surfaceAnalysisAvailable: s, currentRideType: l }) {
	return {
		geocoder: n && r ? {
			id: "mapbox",
			async search(e, t) {
				let r = new URLSearchParams({
					q: e.query,
					limit: String(Math.min(e.limit || 5, 5)),
					permanent: "true",
					access_token: n
				}), i = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${r}`, {
					signal: t?.signal,
					cache: "no-store"
				});
				if (!i.ok) throw Error("Place search is unavailable. Try again.");
				let a = await i.json();
				return (Array.isArray(a.features) ? a.features : []).slice(0, 5).flatMap((e) => {
					let t = e.geometry?.coordinates, n = e.properties?.full_address || e.properties?.name;
					return !Array.isArray(t) || !Number.isFinite(t[0]) || !Number.isFinite(t[1]) || Math.abs(t[0]) > 180 || Math.abs(t[1]) > 90 || typeof n != "string" ? [] : [{
						id: String(e.id || n),
						label: n,
						coordinate: P(t[0], t[1])
					}];
				});
			}
		} : void 0,
		createRoutingProvider: (e) => ({
			get id() {
				return `retki-${l(e)}`;
			},
			capabilities: {
				maximumWaypoints: 50,
				elevation: !0,
				alternatives: !1
			},
			async route(t, n) {
				if (t.waypoints.length > 50) throw Error("A route can contain up to 50 stops.");
				let { response: r, result: a } = await Rt((async () => {
					let r = await fetch(i, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({
							points: t.waypoints.map((e) => c(e)),
							rideType: l(e)
						})
					});
					return {
						response: r,
						result: await r.json()
					};
				})());
				if (!r.ok) throw Error(a.error || "A cycling route could not be found.");
				Se(a.surface);
				let o = a.points.map((e) => ({
					coordinate: P(e.lng, e.lat),
					elevation: e.elevation
				})), s = {
					type: "LineString",
					coordinates: o.map((e) => e.coordinate)
				}, u = o.every((e) => Number.isFinite(e.elevation)) ? o.map((e) => e.elevation) : void 0, d = {
					geometry: s,
					distanceMeters: a.distanceMeters,
					...u ? { elevations: u } : {}
				}, f = j({
					Geometry: a.points.map((e) => [
						e.lng,
						e.lat,
						e.elevation
					]),
					Waypoints: t.waypoints.map((e) => c(e))
				}, "routed").segments.map((e) => ({
					geometry: e.geometry,
					distanceMeters: e.distanceMeters,
					elevations: e.elevations
				}));
				return { routes: [{
					...d,
					legs: f
				}] };
			}
		}),
		createEnrichmentProvider: () => ({
			id: "retki",
			async enrich(n, r) {
				if (!s) throw Error("Surface detection is not enabled yet.");
				let i = x(n), c;
				if (i?.complete) c = await T(n, i.report);
				else {
					let e = await fetch(`${a}/surface`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: r?.signal,
						body: JSON.stringify({ points: Ue(n) })
					});
					if (c = await e.json(), !e.ok) throw Error(c.error || "Surface analysis is unavailable.");
				}
				return Se(c), !r?.signal?.aborted && o(t.document) === o(n) && t.document.activeVariantId === n.activeVariantId && t.execute({
					type: "route.extension.set",
					pluginId: "retki.surfaces",
					value: {
						...t.document.extensions?.["retki.surfaces"] || {},
						[n.activeVariantId || "primary"]: {
							geometry: o(n),
							report: c
						}
					}
				}, { history: "ignore" }), { facts: e(n, c) || [] };
			}
		})
	};
}
//#endregion
//#region web/mapper/route-session.ts
var Ya = (e) => JSON.stringify(e ? {
	ID: e.ID,
	Revision: e.Revision
} : null), Xa = class {
	draftStore;
	editor;
	library;
	encode;
	writer = crypto.randomUUID();
	draftPrefix;
	savedElevations = /* @__PURE__ */ new Map();
	identity;
	baseline;
	savedDocument;
	savedJSON;
	creationKey = crypto.randomUUID();
	creationConflict = !1;
	staleRestored = !1;
	pendingDraft;
	pendingKind;
	hasWrittenNewDraft = !1;
	discarding = !1;
	inFlight;
	publication;
	constructor({ editor: e, api: t, initial: n, encode: r }) {
		this.editor = e, this.library = t, this.draftPrefix = "retki.mapper-draft.", this.publication = {
			published: !!n?.PublicURL,
			publicURL: n?.PublicURL || ""
		}, this.identity = n, this.baseline = Ya(n), this.savedDocument = e.document, this.savedJSON = JSON.stringify(e.document), this.encode = r;
		for (let t of this.segmentLists(e.document)) for (let e of t) e.elevations?.length === e.geometry.coordinates.length && e.elevations.every(Number.isFinite) && this.savedElevations.set(JSON.stringify(e.geometry.coordinates), e.elevations);
		let i = this.readStoredDraft();
		i && (n && i.baseline !== this.baseline ? (this.pendingDraft = i, this.pendingKind = "stale") : !n && i.baseline === this.baseline && (i.document.waypoints.length || i.document.segments.length) && (this.pendingDraft = i, this.pendingKind = "new")), this.draftStore = {
			load: async () => this.identity && !this.pendingDraft ? this.restoreDraft() : void 0,
			save: async (e) => this.persistDraft(e),
			remove: async () => this.clearOwnedDraft(this.editor.document)
		};
	}
	get routeID() {
		return this.identity?.ID;
	}
	get recovery() {
		return this.pendingDraft?.document;
	}
	get recoveryIsStale() {
		return this.pendingKind === "stale";
	}
	get dirty() {
		return this.editor.document !== this.savedDocument && JSON.stringify(this.editor.document) !== this.savedJSON;
	}
	discardForNewRoute() {
		if (this.inFlight) throw Error("Wait for the route to finish saving before starting another.");
		this.clearOwnedDraft(this.editor.document), this.discarding = !0;
	}
	resolveRecovery(e) {
		let t = this.pendingDraft;
		if (t) {
			if (e) {
				if (this.pendingKind === "stale") {
					let e = JSON.parse(t.baseline);
					if (e?.ID !== this.identity?.ID) throw Error("This draft does not match the route.");
					this.baseline = t.baseline, this.identity = e, this.staleRestored = !0;
				}
				this.editor.replaceDocument(this.restoreElevations(t.document)), t.creationKey && (this.creationKey = t.creationKey), this.hasWrittenNewDraft = !this.identity;
			} else {
				try {
					localStorage.removeItem(this.draftKey());
				} catch {}
				this.hasWrittenNewDraft = !1;
			}
			this.pendingDraft = void 0, this.pendingKind = void 0;
		}
	}
	save(e = !1) {
		return this.inFlight ? this.inFlight : this.staleRestored && !e ? Promise.reject(Object.assign(/* @__PURE__ */ Error("Save this older draft as a new route to keep both versions."), { status: 409 })) : (e && this.creationConflict && (this.creationKey = crypto.randomUUID(), this.creationConflict = !1), this.inFlight = this.saveSnapshot(e).finally(() => {
			this.inFlight = void 0;
		}), this.inFlight);
	}
	async saveSnapshot(e) {
		let t = this.editor.document, n = {
			revision: this.identity?.Revision || 0,
			creationKey: this.creationKey,
			...this.encode(t)
		}, r = JSON.stringify(n);
		if (new TextEncoder().encode(r).length > 1048576) throw Error("This route exceeds the 1 MiB save limit.");
		let i = !!this.identity && !e, a = await fetch(i ? `${this.library}/${this.identity.ID}` : this.library, {
			method: i ? "PUT" : "POST",
			headers: { "Content-Type": "application/json" },
			body: r
		}), o;
		try {
			o = await a.json();
		} catch {
			throw Error("The route could not be saved. Your edits are still here.");
		}
		if (!a.ok) throw a.status === 409 && !i && (this.creationConflict = !0), Object.assign(Error(o.error || "The route could not be saved."), { status: a.status });
		if (!o.route?.ID || !Number.isInteger(o.route.Revision) || !o.editURL?.startsWith("/routes/")) throw Error("The save response was incomplete. Retry to confirm your route was saved.");
		try {
			this.clearOwnedDraft(t);
		} catch {}
		this.identity = o.route, this.publication = {
			published: !!o.route.PublicURL,
			publicURL: o.route.PublicURL || ""
		}, this.baseline = Ya(o.route), this.savedDocument = t, this.savedJSON = JSON.stringify(t), this.creationKey = crypto.randomUUID(), this.creationConflict = !1, this.staleRestored = !1;
		try {
			localStorage.setItem("retki:route-library-updated", String(Date.now()));
		} catch {}
		return window.history.replaceState(null, "", o.editURL), await this.draftStore.save(this.editor.document).catch(() => {}), {
			route: o.route,
			editURL: o.editURL,
			savedDocument: t,
			changedDuringSave: this.editor.document !== t
		};
	}
	async publish(e) {
		if (!this.identity) throw Error("Save the route before publishing it.");
		let t = await fetch(`${this.library}/${this.identity.ID}/publish`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ published: e })
		}), n;
		try {
			n = await t.json();
		} catch {
			throw Error("The public page could not be updated. Try again.");
		}
		if (!t.ok || typeof n.published != "boolean") throw Object.assign(Error(n.error || "The public page could not be updated. Try again."), { status: t.status });
		return this.publication = {
			published: n.published,
			publicURL: n.publicURL || ""
		}, this.publication;
	}
	draftKey() {
		return this.draftPrefix + (this.identity?.ID || "new");
	}
	readStoredDraft() {
		try {
			let e = JSON.parse(localStorage.getItem(this.draftKey()) || "null"), t = e?.document;
			if (typeof e?.baseline != "string" || t?.schemaVersion !== 1 || typeof t.name != "string" || ![
				"waypoints",
				"segments",
				"sections",
				"annotationTypes",
				"markers"
			].every((e) => Array.isArray(t[e]))) return;
			let n = JSON.parse(e.baseline);
			return n !== null && (typeof n?.ID != "string" || !Number.isInteger(n?.Revision)) ? void 0 : (e.baseline = Ya(n), e);
		} catch {
			return;
		}
	}
	clearOwnedDraft(e) {
		let t = this.readStoredDraft();
		(t?.writer === this.writer || e && JSON.stringify(t?.document) === JSON.stringify(e)) && localStorage.removeItem(this.draftKey());
	}
	restoreDraft() {
		let e = this.readStoredDraft();
		return e?.baseline === this.baseline ? this.restoreElevations(e.document) : void 0;
	}
	persistDraft(e) {
		this.pendingDraft || this.discarding || (!this.identity && !e.waypoints.length && !e.segments.length ? this.hasWrittenNewDraft &&= (this.clearOwnedDraft(), !1) : this.identity && JSON.stringify(e) === this.savedJSON ? this.clearOwnedDraft(e) : (localStorage.setItem(this.draftKey(), JSON.stringify({
			baseline: this.baseline,
			creationKey: this.creationKey,
			writer: this.writer,
			document: e
		})), this.identity || (this.hasWrittenNewDraft = !0)));
	}
	segmentLists(e) {
		return [
			e.segments,
			e.variantNetwork?.segments || [],
			...(e.variants || []).map((e) => e.path?.segments || [])
		];
	}
	restoreElevations(e) {
		for (let t of this.segmentLists(e)) for (let e of t) {
			if (e.elevations?.length === e.geometry.coordinates.length && e.elevations.every(Number.isFinite)) continue;
			let t = this.savedElevations.get(JSON.stringify(e.geometry.coordinates));
			t && (e.elevations = [...t]);
		}
		return e;
	}
}, Y = we(document), X = document.getElementById("route-builder"), Za = X.dataset.surfaceAnalysisEnabled === "true", Qa = X.dataset.signedIn === "true", $a = X.dataset.routesUrl || "/routes", eo = X.dataset.routesApi || "/api/routes", to = () => `${X.dataset.loginUrl || "/login"}?next=${encodeURIComponent(location.pathname)}`, no = JSON.parse(document.getElementById("route-initial")?.textContent || "null"), ro = no?.RideType || "road", Z = new it(i(no));
function io(e = Z.document) {
	let t = e.extensions?.["retki.routing"], n = e.activeVariantId;
	for (let r = 0; n && r < 12; r++) {
		if ([
			"road",
			"gravel",
			"mountain_bike"
		].includes(t?.[n])) return t[n];
		n = e.variants?.find((e) => e.id === n)?.sourceVariantId;
	}
	return [
		"road",
		"gravel",
		"mountain_bike"
	].includes(t?.primary) ? t.primary : ro;
}
Z.document.extensions?.["retki.routing"] || Z.execute({
	type: "route.extension.set",
	pluginId: "retki.routing",
	value: { primary: ro }
}, { history: "ignore" }), Z.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [], r = n.some((e) => e.type === "variant.add" && !!e.path), i = n.some((e) => e.type === "variant.add" || e.type === "variant.branch.add"), a = /* @__PURE__ */ new Set(["primary", ...(e.variants || []).map((e) => e.id)]), o = (t) => Object.fromEntries(Object.entries(e.extensions?.[t] || {}).filter(([e]) => a.has(e)));
	i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuit",
		value: {
			...o("retki.circuit"),
			[e.activeVariantId || "primary"]: r ? 1 : le(e)
		}
	}, { history: "ignore" }), i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...o("retki.circuitSections"),
			[e.activeVariantId || "primary"]: r ? [] : R(e)
		}
	}, { history: "ignore" }), (!e.extensions?.["retki.routing"] || i) && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...e.extensions?.["retki.routing"] || { primary: ro },
			[e.activeVariantId || "primary"]: io(e)
		}
	}, { history: "ignore" });
});
var ao = /* @__PURE__ */ new Set(), oo = (e) => (ao.add(e), () => {
	ao.delete(e);
}), so = Z.document, co = !1, lo = [];
Z.subscribe((e) => {
	if (co) return;
	let t = so;
	if (so = e, t.segments === e.segments && !lo.length) return;
	let n = (t.activeVariantId ?? "") === (e.activeVariantId ?? "") ? Ga(t, e) : {
		sections: R(e),
		removed: [],
		changed: !1
	}, r = Ka(e, lo);
	if (!n.changed && !r.length) return;
	lo = [...lo.filter((e) => !r.includes(e)), ...n.removed].slice(-20);
	let i = [...n.sections, ...r].sort((t, n) => (m(e, t.start) ?? 0) - (m(e, n.start) ?? 0));
	co = !0;
	try {
		Z.execute({
			type: "route.extension.set",
			pluginId: "retki.circuitSections",
			value: {
				...e.extensions?.["retki.circuitSections"] || {},
				[e.activeVariantId || "primary"]: i
			}
		}, { history: "ignore" });
	} finally {
		co = !1, so = Z.document;
	}
	n.removed.length && ao.forEach((e) => e({ removed: n.removed.map((e, t) => e.name || `Circuit ${t + 1}`) }));
});
var uo = new Xa({
	editor: Z,
	api: eo,
	initial: no,
	encode: (e) => qa(e, io)
}), fo = uo.draftStore, po = () => uo.recoveryIsStale, mo = () => uo.recovery, ho = (e) => uo.resolveRecovery(e), go = (e = !1) => uo.save(e), _o = (e) => uo.publish(e);
window.addEventListener("pagehide", () => {
	fo.save(Z.document).catch(() => {});
});
var vo = !1;
function yo() {
	(!uo.dirty || window.confirm("Start a new route? Unsaved changes to this route will be discarded.")) && (uo.discardForNewRoute(), vo = !0, location.assign("/"));
}
async function bo() {
	vo = !0, await fo.save(Z.document).catch(() => {}), location.assign(to());
}
window.addEventListener("beforeunload", (e) => {
	uo.dirty && !vo && (e.preventDefault(), e.returnValue = "");
});
var { geocoder: xo, createRoutingProvider: So, createEnrichmentProvider: Co } = Ja({
	editor: Z,
	mapboxToken: X.dataset.mapboxToken || "",
	geocodingPermanent: X.dataset.geocodingPermanent === "true",
	snapUrl: X.dataset.snapUrl,
	library: eo,
	surfaceAnalysisAvailable: Za,
	currentRideType: io
});
function wo(e) {
	ro = e;
	let t = Z.document;
	Z.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...t.extensions?.["retki.routing"] || {},
			[t.activeVariantId || "primary"]: e
		}
	});
}
//#endregion
//#region web/mapper/upstream/editor/RouteBuilder.tsx
var To = new tn(), Eo = new en();
function Do({ contextActions: e = Eo, createRenderer: t, panelHeader: n, routingPreferences: r, ridePlan: i, stopFinder: a, assistantPanel: o, memeMode: s, panelActions: c, mapTools: l, onEditSection: u, onSelectCircuit: d, onPickCircuit: f }) {
	let p = wa(Z), [m] = (0, U.useState)(() => So()), [h] = (0, U.useState)(() => Co()), g = (0, U.useMemo)(() => {
		let e = new ct(Z, m, {
			alternatives: 1,
			debounceMs: 100
		});
		return Z.document.segments.length && e.acceptCurrentGeometry(), e;
	}, [m]);
	xa(Z);
	let [_, v] = (0, U.useState)("build"), [y, b] = (0, U.useState)(p.name), [x, S] = (0, U.useState)(!0), C = (0, U.useRef)(null), w = (0, U.useRef)(null), [T] = (0, U.useState)(() => t({
		assets: To,
		markerKinds: ze
	})), [E, D] = (0, U.useState)(), [O, k] = (0, U.useState)(!0), [A, ee] = (0, U.useState)("routed"), [j, te] = (0, U.useState)(!1), ne = (0, U.useRef)(void 0), [M, re] = (0, U.useState)(), [ie, P] = (0, U.useState)(), ae = $t({
		editor: Z,
		route: p,
		routingProvider: m,
		onStart: () => k(!0),
		onMenuClose: () => P(void 0)
	}), { branchDraft: F, setBranchDraft: I, finishBranch: se, finishBranchAtSegment: ce, cancelBranch: le } = ae, L = Ta(g), [ue, de] = (0, U.useState)(), R = Ca(Z, fo), fe = (0, U.useMemo)(() => Te(p), [p]), pe = fe.distance / 1e3, z = (0, U.useMemo)(() => Ze(p), [p]), B = new Set(p.segments.flatMap(({ startWaypointId: e, endWaypointId: t }) => [e, t])), me = p.waypoints.filter((e, t) => t > 0 && !B.has(e.id)), he = Va({
		route: p,
		enrichmentProvider: h,
		surfaceAnalysisAvailable: Za,
		plannerStatus: L.status,
		hasUnroutedWaypoints: me.length > 0
	}), ge = ie?.target, _e = (0, U.useMemo)(() => Jt(p, {
		compareVariants: j,
		branchDraft: F,
		surfaceFacts: he
	}), [
		F,
		j,
		p.activeVariantId,
		p.variantNetwork,
		p.variants,
		p.waypoints,
		p.style,
		he
	]);
	(0, U.useEffect)(() => b(p.name), [p.name]), (0, U.useEffect)(() => () => g.destroy(), [g]), (0, U.useEffect)(() => {
		if (L.status === "success") {
			ne.current = void 0;
			return;
		}
		if (L.status !== "error") return;
		let e = ne.current;
		e && (ne.current = void 0, Z.document === e.document && (re({
			coordinate: e.coordinate,
			message: L.error.message
		}), Z.undo()));
	}, [L]);
	function ve() {
		let e = y.trim();
		e ? (e !== p.name && Z.execute({
			type: "route.rename",
			name: e
		}), b(e)) : b(p.name);
	}
	function ye(e) {
		e.preventDefault(), ve();
	}
	function be(e) {
		if (g.state.status === "routing") return;
		re(void 0);
		let t = p.waypoints.length, n = p.waypoints.at(-1), r = Z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${t + 1}`
		}), i = r.waypoints.at(-1);
		n && i && (ne.current = {
			document: r,
			coordinate: e
		});
	}
	function V(e) {
		re(void 0);
		let t = Z.document.waypoints.at(-1), n = Z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${p.waypoints.length + 1}`
		}), r = n.waypoints.at(-1);
		if (!t || !r) return;
		let i = {
			id: crypto.randomUUID(),
			startWaypointId: t.id,
			endWaypointId: r.id,
			geometry: {
				type: "LineString",
				coordinates: [t.coordinate, r.coordinate]
			},
			source: { providerId: "manual" },
			distanceMeters: Xe(t.coordinate, r.coordinate)
		};
		Z.execute({
			type: "segments.replace",
			segments: [...n.segments, i]
		}, { history: "ignore" }), g.acceptCurrentGeometry();
	}
	function xe() {
		p.closed ? Z.execute({ type: "route.openLoop" }) : Z.execute({ type: "route.closeLoop" });
	}
	function Se(e, t) {
		Z.execute({
			type: "waypoint.move",
			waypointId: e,
			coordinate: t
		});
	}
	function Ce(e) {
		A === "manual" ? V(e) : be(e);
	}
	function we(e, t, n = "waypoint") {
		if (g.state.status === "routing") return;
		let r = p.segments.find(({ id: t }) => t === e);
		if (!r) return;
		let i = {
			segmentId: e,
			offset: nt(r.geometry, t)
		};
		if (n === "marker") {
			let e = Z.execute({
				type: "marker.add",
				anchor: i
			}).markers.at(-1)?.id;
			e && ie && P({
				...ie,
				target: {
					kind: "marker",
					markerId: e
				}
			});
		} else Z.execute({
			type: "waypoint.insert",
			segmentId: e,
			coordinate: et(r.geometry, i.offset) ?? t,
			name: `Waypoint ${p.waypoints.length + 1}`
		});
	}
	function De(e) {
		Z.execute({
			type: "waypoint.remove",
			waypointId: e
		});
	}
	return /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "editor-workspace",
		"aria-label": "Route editor",
		children: [
			R === "error" && /* @__PURE__ */ (0, W.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: "Local draft recovery is unavailable."
			}),
			F && /* @__PURE__ */ (0, W.jsxs)("p", {
				className: `notice${F.error ? " is-error" : ""}`,
				role: "status",
				children: [
					F.error ?? `${F.via.length} shaping point${F.via.length === 1 ? "" : "s"} added.`,
					" ",
					F.status === "drawing" && F.via.length > 0 && /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						onClick: () => I({
							...F,
							via: F.via.slice(0, -1),
							error: void 0
						}),
						children: "Undo point"
					}),
					" ",
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						onClick: le,
						children: "Cancel branch"
					})
				]
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "editor-layout",
				children: [
					/* @__PURE__ */ (0, W.jsx)(Wt, {
						route: p,
						editor: Z,
						distanceKm: pe,
						climbingM: z ? fe.gain ?? z.gainMeters : void 0,
						pointsVisible: O,
						onTogglePoints: () => k((e) => !e),
						onToggleLoop: xe,
						mapSettings: l,
						onFit: () => C.current?.fitToRoute(),
						onClear: () => {
							let e = Z.execute({ type: "route.clear" });
							fo.save(e).catch(() => void 0), le();
						}
					}),
					/* @__PURE__ */ (0, W.jsxs)("div", {
						ref: w,
						className: "route-map-shell",
						children: [
							/* @__PURE__ */ (0, W.jsx)(ba, {
								ref: C,
								className: "route-map",
								document: p,
								renderer: T,
								routeAlternatives: _e,
								waypointsVisible: O,
								onMapClick: (e) => {
									f ? (P(void 0), f(e)) : (P(void 0), F?.status === "drawing" ? I({
										...F,
										via: [...F.via, e],
										error: void 0
									}) : F?.status !== "routing" && (p.geometryLocked || (A === "manual" ? V(e) : be(e))));
								},
								onRendererError: (e) => D(e.message),
								onTargetActivate: (e, t, n, r) => {
									if (f) P(void 0), r === "primary" && f(t);
									else if (F?.status === "drawing" && r === "primary") {
										if (e.kind === "waypoint") {
											se(e.waypointId);
											return;
										}
										if (e.kind === "segment") {
											ce(e.segmentId, t);
											return;
										}
										I({
											...F,
											via: [...F.via, t],
											error: void 0
										}), P(void 0);
									} else if (e.kind === "alternative") {
										let [t, n] = e.alternativeId.split(":", 2);
										if (t === "variant" && n) Z.execute({
											type: "variant.select",
											variantId: n
										});
										else if (t === "branch" && n && p.activeVariantId) Z.execute({
											type: "variant.branch.assign",
											variantId: p.activeVariantId,
											branchId: n
										});
										else if (t === "draft") return;
										P(void 0);
									} else P({
										target: e,
										coordinate: t,
										screenPoint: n
									});
								},
								onSegmentMove: (e, t) => {
									F || we(e, t);
								},
								onWaypointMove: (e, t) => {
									!F && !p.geometryLocked && Se(e, t);
								},
								onMarkerMove: (e, t) => {
									let n = N(p, t);
									n && Z.execute({
										type: "marker.update",
										markerId: e,
										anchor: n
									});
								},
								onSectionBoundaryMove: (e, t, n) => {
									if (!Y.sections) return;
									let r = N(p, n);
									r && Z.execute({
										type: "section.update",
										sectionId: e,
										[t]: r
									});
								}
							}),
							ie && /* @__PURE__ */ (0, W.jsx)(ya, {
								registry: e,
								context: {
									document: p,
									target: ie.target,
									coordinate: ie.coordinate
								},
								defaultActions: Kt({
									sectionsEnabled: Y.sections,
									route: p,
									routeAction: ie,
									editor: Z,
									planner: g,
									branch: ae,
									onEditSection: u,
									setRouteAction: P,
									extendRouteAt: Ce,
									addWaypointAt: be,
									applyRouteAction: we,
									removeWaypoint: De
								}),
								title: qt(p, ie),
								renderIcon: (e) => /* @__PURE__ */ (0, W.jsx)(Ra, { name: e }),
								className: "route-action-popup",
								onClose: () => P(void 0),
								anchorPoint: ie.screenPoint,
								boundary: w.current,
								children: ge?.kind === "marker" && /* @__PURE__ */ (0, W.jsx)(W.Fragment, { children: /* @__PURE__ */ (0, W.jsx)(Ba, {
									editor: Z,
									route: p,
									markerId: ge.markerId,
									kinds: ze
								}) })
							}),
							/* @__PURE__ */ (0, W.jsx)(Ia, {
								route: Y.sections ? p : {
									...p,
									sections: []
								},
								additionalEntries: Ee(he ?? [])
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("aside", {
						className: "editor-panel",
						"aria-label": "Route controls",
						"data-collapsed": x,
						children: [
							/* @__PURE__ */ (0, W.jsxs)("button", {
								type: "button",
								className: "retki-mobile-drawer-toggle",
								"aria-expanded": !x,
								onClick: () => S(!x),
								children: [x ? "Edit route" : "Hide route controls", /* @__PURE__ */ (0, W.jsx)("span", {
									"aria-hidden": "true",
									children: x ? "＋" : "−"
								})]
							}),
							n,
							r,
							/* @__PURE__ */ (0, W.jsx)("div", {
								className: "studio-tabs",
								role: "tablist",
								"aria-label": "Route tools",
								children: [
									"build",
									"stops",
									"style"
								].map((e, t, n) => /* @__PURE__ */ (0, W.jsx)("button", {
									id: `studio-tab-${e}`,
									role: "tab",
									type: "button",
									"aria-selected": _ === e,
									"aria-controls": `studio-panel-${e}`,
									tabIndex: _ === e ? 0 : -1,
									onClick: () => v(e),
									onKeyDown: (e) => {
										let r = e.key === "ArrowRight" ? (t + 1) % n.length : e.key === "ArrowLeft" ? (t + n.length - 1) % n.length : e.key === "Home" ? 0 : e.key === "End" ? n.length - 1 : -1;
										r < 0 || (e.preventDefault(), v(n[r]), e.currentTarget.parentElement?.querySelectorAll("[role=\"tab\"]")[r]?.focus());
									},
									children: e === "build" ? "Build" : e === "stops" ? "Stops" : "Style"
								}, e))
							}),
							(p.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, W.jsxs)("label", {
								className: "route-variant-picker",
								children: [/* @__PURE__ */ (0, W.jsx)("span", { children: "Editing variant" }), /* @__PURE__ */ (0, W.jsx)("select", {
									"aria-label": "Active route variant",
									value: p.activeVariantId,
									onChange: (e) => Z.execute({
										type: "variant.select",
										variantId: e.target.value
									}),
									children: p.variants?.map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
										value: e.id,
										children: oe(e.name)
									}, e.id))
								})]
							}),
							/* @__PURE__ */ (0, W.jsxs)("div", {
								className: "editor-panel__scroll",
								children: [
									R === "recovered" && /* @__PURE__ */ (0, W.jsx)("p", {
										className: "draft-recovery-notice",
										role: "status",
										children: "Recovered your local draft. Save to keep these changes."
									}),
									R === "error" && /* @__PURE__ */ (0, W.jsx)("p", {
										className: "notice is-error",
										role: "alert",
										children: "Local recovery is unavailable. Save your route or download GPX before closing this tab."
									}),
									o,
									/* @__PURE__ */ (0, W.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-build",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-build",
										hidden: _ !== "build",
										children: [
											/* @__PURE__ */ (0, W.jsxs)("div", {
												className: "studio-overview",
												"aria-label": "Route overview",
												children: [
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsxs)("strong", { children: [pe.toFixed(1), /* @__PURE__ */ (0, W.jsx)("small", { children: " km" })] }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Distance" })] }),
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsxs)("strong", { children: [z ? Math.round(fe.gain ?? z.gainMeters) : "—", /* @__PURE__ */ (0, W.jsx)("small", { children: " m" })] }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Climbing" })] }),
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: p.waypoints.length }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Waypoints" })] })
												]
											}),
											/* @__PURE__ */ (0, W.jsx)("form", {
												className: "route-identity",
												"aria-label": "Route name",
												onSubmit: ye,
												children: /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Route name", /* @__PURE__ */ (0, W.jsx)("input", {
													value: y,
													maxLength: 100,
													required: !0,
													onChange: (e) => b(e.target.value),
													onBlur: ve,
													onKeyDown: (e) => {
														e.key === "Escape" && (e.preventDefault(), b(p.name));
													}
												})] })
											}),
											/* @__PURE__ */ (0, W.jsx)(La, {
												editor: Z,
												route: p,
												compare: j,
												onCompareChange: te
											}),
											/* @__PURE__ */ (0, W.jsx)(Fa, {
												provider: xo,
												onResult: (e) => {
													C.current?.focus(e.coordinate), p.waypoints.length === 0 && be(e.coordinate);
												},
												onCurrentLocation: (e) => C.current?.focus(e)
											}),
											E && /* @__PURE__ */ (0, W.jsxs)("p", {
												className: "notice is-error",
												role: "alert",
												children: ["Map rendering failed: ", E]
											}),
											/* @__PURE__ */ (0, W.jsxs)("details", {
												className: "control-group",
												children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Drawing options" }), /* @__PURE__ */ (0, W.jsx)("div", {
													className: "control-body",
													children: /* @__PURE__ */ (0, W.jsxs)("fieldset", {
														className: "route-drawing-mode",
														children: [
															/* @__PURE__ */ (0, W.jsx)("legend", { children: "Drawing mode" }),
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																"aria-pressed": A === "routed",
																onClick: () => ee("routed"),
																children: "Follow cycling paths"
															}),
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																"aria-pressed": A === "manual",
																onClick: () => ee("manual"),
																children: "Draw straight lines"
															}),
															/* @__PURE__ */ (0, W.jsx)("small", { children: A === "manual" ? "Use short clicks to trace a legal trail missing from routing data." : "New points follow roads and trails allowed by the routing provider." })
														]
													})
												})]
											}),
											i,
											Y.crits && p.waypoints.length >= 2 && /* @__PURE__ */ (0, W.jsxs)("details", {
												className: "control-group",
												children: [/* @__PURE__ */ (0, W.jsxs)("summary", { children: ["Laps for crits & loops ", /* @__PURE__ */ (0, W.jsx)("span", {
													className: "control-optional",
													children: "Optional"
												})] }), /* @__PURE__ */ (0, W.jsx)("div", {
													className: "control-body",
													children: /* @__PURE__ */ (0, W.jsx)(Yt, {
														route: p,
														editor: Z,
														onSelect: d
													})
												})]
											}),
											/* @__PURE__ */ (0, W.jsx)(va, {
												editor: Z,
												route: p
											}),
											L.status === "routing" && /* @__PURE__ */ (0, W.jsx)("p", {
												className: "notice",
												role: "status",
												children: "Calculating route…"
											}),
											L.status === "error" && L.error !== ue && !M && /* @__PURE__ */ (0, W.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [/* @__PURE__ */ (0, W.jsxs)("p", { children: ["Routing failed: ", L.error.message] }), /* @__PURE__ */ (0, W.jsxs)("div", {
													className: "notice-actions",
													children: [
														/* @__PURE__ */ (0, W.jsx)("button", {
															type: "button",
															onClick: () => g.recalculate(),
															children: "Try again"
														}),
														/* @__PURE__ */ (0, W.jsx)("button", {
															type: "button",
															onClick: () => de(L.error),
															children: "Dismiss"
														}),
														me.length > 0 && /* @__PURE__ */ (0, W.jsxs)("button", {
															type: "button",
															onClick: () => Z.executeAll(me.map(({ id: e }) => ({
																type: "waypoint.remove",
																waypointId: e
															}))),
															children: [
																"Remove ",
																me.length,
																" unrouted ",
																me.length === 1 ? "point" : "points"
															]
														})
													]
												})]
											}),
											M && /* @__PURE__ */ (0, W.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [
													/* @__PURE__ */ (0, W.jsx)("p", { children: "The last point was removed because it could not be connected." }),
													/* @__PURE__ */ (0, W.jsx)("small", { children: M.message }),
													/* @__PURE__ */ (0, W.jsxs)("div", {
														className: "notice-actions",
														children: [
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																onClick: () => be(M.coordinate),
																children: "Try routing again"
															}),
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																onClick: () => {
																	ee("manual"), V(M.coordinate);
																},
																children: "Connect manually"
															}),
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																onClick: () => re(void 0),
																children: "Dismiss"
															})
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ (0, W.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-stops",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-stops",
										hidden: _ !== "stops",
										children: [a?.(g, O), /* @__PURE__ */ (0, W.jsx)(Pa, {
											editor: Z,
											route: p,
											kinds: ze
										})]
									}),
									/* @__PURE__ */ (0, W.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-style",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-style",
										hidden: _ !== "style",
										children: [/* @__PURE__ */ (0, W.jsx)(Na, {
											editor: Z,
											route: p
										}), s]
									})
								]
							}),
							c && /* @__PURE__ */ (0, W.jsx)("footer", {
								className: "editor-panel__actions",
								"aria-label": "Save route",
								children: c
							})
						]
					})
				]
			})
		]
	});
}
//#endregion
//#region web/mapper/ride-plan.ts
var Oo = {
	road: 26,
	gravel: 20,
	mountain_bike: 13
}, ko = {
	road: 4,
	gravel: 5,
	mountain_bike: 7
};
function Ao(e) {
	return e === "gravel" || e === "mountain_bike" ? e : "road";
}
function jo(e, t, n, r) {
	if (!(e > 0) || !(n > 0)) return 0;
	let i = e / 1e3 / n * 60, a = Math.max(0, t) / 100 * ko[r];
	return Math.round(i + a);
}
function Mo(e) {
	let t = Math.max(0, Math.round(e)), n = Math.floor(t / 60), r = t % 60;
	return n ? r ? `${n} h ${r} min` : `${n} h` : `${r} min`;
}
var Q = Math.PI / 180, No = (e) => e.getTime() / 864e5 + 2440587.5, Po = (e) => /* @__PURE__ */ new Date((e - 2440587.5) * 864e5);
function Fo(e, t, n) {
	let r = new Date(e.getTime() + n / 360 * 864e5), i = Math.round(No(new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 12))) - 2451545) - n / 360, a = (357.5291 + .98560028 * i) % 360, o = (a + (1.9148 * Math.sin(a * Q) + .02 * Math.sin(2 * a * Q) + 3e-4 * Math.sin(3 * a * Q)) + 180 + 102.9372) % 360, s = 2451545 + i + .0053 * Math.sin(a * Q) - .0069 * Math.sin(2 * o * Q), c = Math.asin(Math.sin(o * Q) * Math.sin(23.4397 * Q)), l = (Math.sin(-.833 * Q) - Math.sin(t * Q) * Math.sin(c)) / (Math.cos(t * Q) * Math.cos(c));
	if (l < -1) return "polar-day";
	if (l > 1) return "polar-night";
	let u = Math.acos(l) / Q;
	return {
		sunrise: Po(s - u / 360),
		sunset: Po(s + u / 360)
	};
}
function Io(e, t, n, r) {
	let i = Fo(e, n, r);
	if (i === "polar-day" || i === "polar-night") return { kind: i };
	let a = (e) => Math.round(e / 6e4);
	return e < i.sunrise ? {
		kind: "before-sunrise",
		minutesBefore: a(i.sunrise.getTime() - e.getTime()),
		sunrise: i.sunrise
	} : t > i.sunset ? {
		kind: "after-sunset",
		minutesAfter: a(t.getTime() - i.sunset.getTime()),
		sunset: i.sunset
	} : {
		kind: "ok",
		minutesToSpare: a(i.sunset.getTime() - t.getTime()),
		sunset: i.sunset
	};
}
var Lo = 6371008.8;
function Ro(e, t) {
	let n = (t.lat - e.lat) * Q, r = (t.lng - e.lng) * Q, i = Math.sin(n / 2) ** 2 + Math.cos(e.lat * Q) * Math.cos(t.lat * Q) * Math.sin(r / 2) ** 2;
	return 2 * Lo * Math.asin(Math.sqrt(i));
}
function zo(e, t) {
	let n = Math.sin((t.lng - e.lng) * Q) * Math.cos(t.lat * Q), r = Math.cos(e.lat * Q) * Math.sin(t.lat * Q) - Math.sin(e.lat * Q) * Math.cos(t.lat * Q) * Math.cos((t.lng - e.lng) * Q);
	return (Math.atan2(n, r) / Q + 360) % 360;
}
function Bo(e, t) {
	return e.windSpeedKph * Math.cos((e.windFromDegrees - t) * Q);
}
var Vo = [
	"N",
	"NE",
	"E",
	"SE",
	"S",
	"SW",
	"W",
	"NW"
], Ho = (e) => Vo[Math.round((e % 360 + 360) % 360 / 45) % 8];
function Uo(e, t) {
	let n = [0];
	for (let t = 1; t < e.length; t++) n.push(n[t - 1] + Ro(e[t - 1], e[t]));
	let r = n.at(-1) ?? 0, i = [], a = 0;
	for (let o = 0; o < t; o++) {
		let s = r * (o + .5) / t;
		for (; a < n.length - 2 && n[a + 1] < s;) a++;
		let c = e[a], l = e[a + 1] ?? c, u = n[a + 1] - n[a], d = u > 0 ? (s - n[a]) / u : 0;
		i.push({
			point: {
				lng: c.lng + (l.lng - c.lng) * d,
				lat: c.lat + (l.lat - c.lat) * d
			},
			meters: s
		});
	}
	return i;
}
function Wo(e, t, n = 4) {
	let r = t.length, i = [0];
	for (let t = 1; t < e.length; t++) i.push(i[t - 1] + Ro(e[t - 1], e[t]));
	let a = i.at(-1) ?? 0;
	if (!r || a <= 0) return [];
	let o = Array(r).fill(0), s = Array(r).fill(0);
	for (let n = 1; n < e.length; n++) {
		let c = i[n] - i[n - 1];
		if (c <= 0) continue;
		let l = (i[n] + i[n - 1]) / 2, u = Math.min(r - 1, Math.floor(l / a * r));
		o[u] += Bo(t[u], zo(e[n - 1], e[n])) * c, s[u] += c;
	}
	return t.map((e, t) => {
		let i = s[t] > 0 ? o[t] / s[t] : 0;
		return {
			startMeters: a * t / r,
			endMeters: a * (t + 1) / r,
			headwindKph: i,
			kind: i > n ? "head" : i < -n ? "tail" : "cross"
		};
	});
}
function Go(e) {
	let t = e.map((e) => e.windSpeedKph), n = Math.round(Math.min(...t)), r = Math.round(Math.max(...t)), i = n === r ? `${n} km/h` : `${n}–${r} km/h`, a = t.reduce((e, t) => e + t, 0);
	if (Math.max(...t) < 1) return {
		fromDegrees: null,
		label: "Calm wind",
		speedLabel: i
	};
	let o = e.reduce((e, t) => e + Math.sin(t.windFromDegrees * Q) * t.windSpeedKph, 0), s = e.reduce((e, t) => e + Math.cos(t.windFromDegrees * Q) * t.windSpeedKph, 0);
	if (Math.hypot(o, s) / a < .5) return {
		fromDegrees: null,
		label: "Variable wind",
		speedLabel: i
	};
	let c = (Math.atan2(o, s) / Q + 360) % 360;
	return {
		fromDegrees: c,
		label: `Wind from ${Ho(c)}`,
		speedLabel: i
	};
}
//#endregion
//#region web/mapper/wind-compass.ts
function Ko(e, t) {
	let n = Go(t), r = document.createElement("div");
	r.className = "mapboxgl-ctrl retki-wind-compass", r.setAttribute("role", "img"), r.setAttribute("aria-label", `${n.label}, ${n.speedLabel}`), r.title = "Forecast across the route. The needle points towards the wind’s source.", r.addEventListener("click", (e) => e.stopPropagation());
	let i = document.createElement("div");
	i.className = "retki-wind-compass__dial", i.setAttribute("aria-hidden", "true");
	let a = document.createElement("span");
	a.className = "retki-wind-compass__north", a.textContent = "N";
	let o = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	o.setAttribute("viewBox", "0 0 48 48"), o.classList.add("retki-wind-compass__needle"), o.innerHTML = "<path class=\"retki-wind-compass__tail\" d=\"m24 39-5-15h10Z\"/><path d=\"m24 12 6 15-6-3-6 3Z\"/><circle cx=\"24\" cy=\"24\" r=\"2\"/>", o.style.display = n.fromDegrees === null ? "none" : "", i.append(a, o);
	let s = document.createElement("div");
	s.className = "retki-wind-compass__text";
	let c = document.createElement("span");
	c.textContent = n.label;
	let l = document.createElement("strong");
	l.textContent = n.speedLabel, s.append(c, l), r.append(i, s);
	let u = () => {
		let t = e.getBearing();
		a.style.transform = `translate(-50%, -50%) rotate(${-t}deg) translateY(-17px) rotate(${t}deg)`, o.style.transform = `rotate(${(n.fromDegrees ?? 0) - t}deg)`;
	}, d = {
		onAdd() {
			return u(), e.on("rotate", u), r;
		},
		onRemove() {
			e.off("rotate", u), r.remove();
		}
	};
	return e.addControl(d, "top-right"), () => e.removeControl(d);
}
//#endregion
//#region web/mapper/RidePlan.tsx
var qo = 8, Jo = {
	head: "Headwind",
	cross: "Crosswind or light",
	tail: "Tailwind"
}, Yo = (e) => `retki.plan.speed.${e}`, Xo = (e) => String(e).padStart(2, "0"), Zo = (e) => `${e.getFullYear()}-${Xo(e.getMonth() + 1)}-${Xo(e.getDate())}T${Xo(e.getHours())}:${Xo(e.getMinutes())}`, Qo = (e) => e.toLocaleTimeString([], {
	hour: "numeric",
	minute: "2-digit"
});
function $o() {
	let e = /* @__PURE__ */ new Date();
	return e.setHours(e.getHours() + 1, 0, 0, 0), e;
}
function es(e, t) {
	try {
		let n = Number(localStorage.getItem(Yo(e)));
		return n >= 5 && n <= 60 ? n : t;
	} catch {
		return t;
	}
}
function ts({ route: e, rideType: t, api: n, getMap: r }) {
	let i = Ao(t), [a, s] = (0, U.useState)(() => es(i, Oo[i])), [c, l] = (0, U.useState)(() => String(es(i, Oo[i]))), [u, d] = (0, U.useState)(!0), [f, p] = (0, U.useState)(() => Zo($o()));
	(0, U.useEffect)(() => {
		let e = es(i, Oo[i]);
		s(e), l(String(e));
	}, [i]);
	let [m, h] = (0, U.useState)(), [g, _] = (0, U.useState)(!1), [v, y] = (0, U.useState)(""), b = (0, U.useMemo)(() => Te(e), [e]), x = jo(b.distance, b.gain ?? 0, a, i), S = e.waypoints[0]?.coordinate, C = new Date(f), w = x > 0 && !Number.isNaN(C.getTime()), T = w ? new Date(C.getTime() + x * 6e4) : void 0, E = w && T && S ? Io(C, T, S.latitude, S.longitude) : void 0, D = `${e.segments.length ? o(e) : ""}|${f}|${a}`, O = m?.key === D ? m : void 0, k = (0, U.useRef)(void 0);
	(0, U.useEffect)(() => (_(!1), y(""), () => k.current?.abort()), [D]), (0, U.useEffect)(() => {
		let e = r?.();
		if (e && O && u) return Ko(e, O.points);
	}, [
		O,
		u,
		r
	]);
	async function A() {
		if (!w) return;
		k.current?.abort();
		let t = new AbortController();
		k.current = t, _(!0), y("");
		try {
			let r = Ue(e), i = Uo(r, qo).map(({ point: e }, t) => ({
				latitude: e.lat,
				longitude: e.lng,
				time: new Date(C.getTime() + x * 6e4 * (t + .5) / qo).toISOString()
			})), a = await fetch(`${n}/weather`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ samples: i }),
				signal: AbortSignal.any([t.signal, AbortSignal.timeout(3e4)])
			}), o = await a.json();
			if (!a.ok) throw Error(o.error || "The forecast couldn’t be loaded. Try again.");
			if (t.signal.aborted) return;
			if (!Array.isArray(o.points) || o.points.length !== i.length || o.points.some((e) => !e || ![
				e.temperatureC,
				e.precipitationProbability,
				e.windSpeedKph,
				e.windGustKph,
				e.windFromDegrees
			].every(Number.isFinite))) throw Error("The forecast response was incomplete. Try again.");
			h({
				key: D,
				points: o.points,
				sections: Wo(r, o.points)
			});
		} catch (e) {
			t.signal.aborted || y(e instanceof Error ? e.message : String(e));
		} finally {
			t.signal.aborted || _(!1);
		}
	}
	function ee(e) {
		l(e);
		let t = Number(e);
		if (e.trim() && t >= 5 && t <= 60) {
			s(t);
			try {
				localStorage.setItem(Yo(i), String(t));
			} catch {}
		}
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, W.jsxs)("summary", { children: ["Ride time", x > 0 && /* @__PURE__ */ (0, W.jsxs)("span", {
			className: "control-summary-value",
			children: ["≈ ", Mo(x)]
		})] }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body ride-plan",
			children: [
				/* @__PURE__ */ (0, W.jsxs)("div", {
					className: "ride-plan__pace",
					children: [x > 0 ? /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__estimate",
						children: [
							/* @__PURE__ */ (0, W.jsxs)("strong", { children: ["≈ ", Mo(x)] }),
							" moving",
							b.laps > 1 ? `, all ${b.laps} laps` : ""
						]
					}) : /* @__PURE__ */ (0, W.jsx)("p", {
						className: "control-hint",
						children: "Add two or more stops to estimate ride time."
					}), /* @__PURE__ */ (0, W.jsxs)("label", {
						className: "ride-plan__speed",
						title: "Average speed on the flat",
						children: ["Flat speed", /* @__PURE__ */ (0, W.jsxs)("span", {
							className: "ride-plan__unit",
							children: [/* @__PURE__ */ (0, W.jsx)("input", {
								type: "number",
								min: 5,
								max: 60,
								step: .5,
								value: c,
								"aria-label": "Average speed on the flat in km/h",
								onChange: (e) => ee(e.target.value),
								onBlur: () => l(String(a))
							}), " km/h"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Start", /* @__PURE__ */ (0, W.jsx)("input", {
					type: "datetime-local",
					value: f,
					onChange: (e) => p(e.target.value)
				})] }),
				T && E && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__finish",
						children: [
							"Finish around ",
							/* @__PURE__ */ (0, W.jsx)("strong", { children: Qo(T) }),
							"sunset" in E && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [" · sunset ", Qo(E.sunset)] })
						]
					}),
					E.kind === "after-sunset" && /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Finishes ",
							Mo(E.minutesAfter),
							" after sunset. Bring lights or start earlier."
						]
					}),
					E.kind === "before-sunrise" && /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Starts ",
							Mo(E.minutesBefore),
							" before sunrise (",
							Qo(E.sunrise),
							"). Bring lights."
						]
					}),
					E.kind === "polar-night" && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: "The sun doesn’t rise here on this date."
					})
				] }),
				w && /* @__PURE__ */ (0, W.jsxs)("div", {
					className: "ride-weather",
					children: [
						m && !O && /* @__PURE__ */ (0, W.jsx)("p", {
							className: "control-hint",
							children: "The route, start or speed changed since the last forecast."
						}),
						/* @__PURE__ */ (0, W.jsx)("button", {
							type: "button",
							disabled: g,
							"aria-busy": g,
							onClick: () => void A(),
							children: g ? "Checking…" : O ? "Check again" : "Check wind & weather"
						}),
						v && /* @__PURE__ */ (0, W.jsx)("p", {
							role: "alert",
							children: v
						}),
						O && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)(ns, { weather: O }), r && /* @__PURE__ */ (0, W.jsxs)("label", {
							className: "wind-map-toggle",
							children: [/* @__PURE__ */ (0, W.jsx)("input", {
								type: "checkbox",
								checked: u,
								onChange: (e) => d(e.target.checked)
							}), "Show wind compass"]
						})] })
					]
				})
			]
		})]
	});
}
function ns({ weather: e }) {
	let { points: t, sections: n } = e, r = Go(t), i = t.map((e) => e.temperatureC), a = Math.max(...t.map((e) => e.windGustKph)), o = Math.max(...t.map((e) => e.precipitationProbability)), s = n.at(-1)?.endMeters ?? 0, c = (e) => s > 0 ? Math.round(n.filter((t) => t.kind === e).reduce((e, t) => e + t.endMeters - t.startMeters, 0) / s * 100) : 0, l = (e, t) => {
		let n = Math.round(Math.min(...e)), r = Math.round(Math.max(...e));
		return n === r ? `${n}${t}` : `${n}–${r}${t}`;
	}, u = c("head"), d = c("tail");
	return /* @__PURE__ */ (0, W.jsxs)("div", {
		className: "ride-weather__result",
		children: [
			/* @__PURE__ */ (0, W.jsx)("ol", {
				className: "ride-weather__strip",
				"aria-label": "Wind along the route",
				children: n.map((e, t) => /* @__PURE__ */ (0, W.jsx)("li", {
					className: `ride-weather__section ride-weather__section--${e.kind}`,
					title: `${(e.startMeters / 1e3).toFixed(1)}–${(e.endMeters / 1e3).toFixed(1)} km: ${Jo[e.kind].toLowerCase()} ${Math.abs(Math.round(e.headwindKph))} km/h`,
					children: /* @__PURE__ */ (0, W.jsx)("span", {
						className: "visually-hidden",
						children: `${(e.startMeters / 1e3).toFixed(1)} to ${(e.endMeters / 1e3).toFixed(1)} km: ${Jo[e.kind]}`
					})
				}, t))
			}),
			/* @__PURE__ */ (0, W.jsxs)("p", {
				className: "ride-weather__legend",
				children: [/* @__PURE__ */ (0, W.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--head",
					children: [
						"Headwind ",
						u,
						"%"
					]
				}), /* @__PURE__ */ (0, W.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--tail",
					children: [
						"Tailwind ",
						d,
						"%"
					]
				})]
			}),
			/* @__PURE__ */ (0, W.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					r.label,
					" ",
					/* @__PURE__ */ (0, W.jsx)("strong", { children: r.speedLabel }),
					a > 0 && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [", gusts to ", Math.round(a)] })
				]
			}),
			/* @__PURE__ */ (0, W.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					/* @__PURE__ */ (0, W.jsx)("strong", { children: l(i, " °C") }),
					" · rain chance up to ",
					o,
					"%"
				]
			}),
			/* @__PURE__ */ (0, W.jsx)("p", {
				className: "control-hint",
				children: "Forecast by Open-Meteo for when you’d reach each part of the route."
			})
		]
	});
}
//#endregion
//#region web/mapper/RoutingPreferences.tsx
var rs = [
	{
		value: "road",
		label: "Road",
		description: "Prefer paved roads"
	},
	{
		value: "gravel",
		label: "Gravel",
		description: "Mixed roads and trails"
	},
	{
		value: "mountain_bike",
		label: "MTB",
		description: "Prefer mountain bike trails"
	}
];
function is({ value: e, onChange: t }) {
	return /* @__PURE__ */ (0, W.jsxs)("fieldset", {
		className: "routing-preferences",
		"aria-describedby": "routing-profile-hint",
		title: "Applies to new and recalculated legs",
		children: [
			/* @__PURE__ */ (0, W.jsx)("legend", { children: "Route for" }),
			/* @__PURE__ */ (0, W.jsx)("div", {
				className: "routing-preferences__choices",
				children: rs.map((n) => /* @__PURE__ */ (0, W.jsxs)("label", {
					title: n.description,
					children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "radio",
						name: "routing-profile",
						value: n.value,
						checked: e === n.value,
						onChange: () => t(n.value)
					}), /* @__PURE__ */ (0, W.jsx)("span", { children: n.label })]
				}, n.value))
			}),
			/* @__PURE__ */ (0, W.jsx)("p", {
				id: "routing-profile-hint",
				className: "visually-hidden",
				children: "Applies to new and recalculated legs."
			})
		]
	});
}
//#endregion
//#region web/mapper/ShareRoute.tsx
function as({ publication: e, publish: t, onChange: n }) {
	let [r, i] = (0, U.useState)(!1), [a, o] = (0, U.useState)(""), [s, c] = (0, U.useState)(""), l = e.publicURL ? new URL(e.publicURL, location.origin).href : "";
	(0, U.useEffect)(() => {
		if (s !== "Link copied.") return;
		let e = window.setTimeout(() => c(""), 2500);
		return () => window.clearTimeout(e);
	}, [s]);
	async function u(e) {
		o("");
		try {
			await navigator.clipboard.writeText(e), c("Link copied.");
		} catch {
			o(e), c("Copy this link to share it.");
		}
	}
	async function d() {
		if (!r) {
			i(!0), c(""), o("");
			try {
				let r = e.published ? e : await t(!0);
				n(r);
				let i = new URL(r.publicURL, location.origin).href;
				if (navigator.share && matchMedia("(pointer: coarse)").matches) try {
					await navigator.share({
						title: document.title,
						url: i
					});
				} catch (e) {
					if (!(e instanceof DOMException && e.name === "AbortError")) throw e;
				}
				else await u(i);
			} catch (e) {
				c(e instanceof Error ? e.message : "The link couldn’t be created. Try again.");
			} finally {
				i(!1);
			}
		}
	}
	async function f() {
		if (!r) {
			i(!0), c("");
			try {
				n(await t(!1)), o(""), c("Sharing stopped.");
			} catch (e) {
				c(e instanceof Error ? e.message : "Sharing couldn’t be stopped. Try again.");
			} finally {
				i(!1);
			}
		}
	}
	return /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "retki-share retki-share--inline",
		"aria-label": "Share route",
		children: [
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-share__inline-actions",
				children: [/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					className: "retki-share__direct",
					disabled: r,
					"aria-busy": r,
					onClick: () => void d(),
					children: r ? "Sharing…" : "Share"
				}), e.published && l && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("a", {
					className: "retki-share__icon",
					href: l,
					target: "_blank",
					rel: "noopener",
					"aria-label": "Open public page",
					title: "Open public page",
					children: /* @__PURE__ */ (0, W.jsx)("svg", {
						viewBox: "0 0 24 24",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, W.jsx)("path", { d: "M14 4h6v6m0-6L10 14M10 4H4v16h16v-6" })
					})
				}), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					className: "retki-share__icon",
					disabled: r,
					onClick: () => void f(),
					"aria-label": "Stop sharing",
					title: "Stop sharing",
					children: /* @__PURE__ */ (0, W.jsx)("svg", {
						viewBox: "0 0 24 24",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, W.jsx)("path", { d: "m3 3 18 18M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2" })
					})
				})] })]
			}),
			s && /* @__PURE__ */ (0, W.jsx)("p", {
				className: "retki-share__status",
				role: "status",
				children: s
			}),
			a && /* @__PURE__ */ (0, W.jsx)("input", {
				className: "retki-share__manual-link",
				readOnly: !0,
				value: a,
				"aria-label": "Public link",
				onFocus: (e) => e.currentTarget.select()
			})
		]
	});
}
//#endregion
//#region web/mapper/StopsFinder.tsx
var os = (e) => `${(e / 1e3).toFixed(1)} km`, ss = 3e4, cs = ["cafe", "food"], ls = (e, t) => e === "water" ? `${t} water` : e === "cafe" ? `${t} ${t === 1 ? "café" : "cafés"}` : `${t} food`;
function us({ route: e, editor: t, planner: n, api: r, getMap: i, markersVisible: a = !0 }) {
	let [s, c] = (0, U.useState)(), [l, u] = (0, U.useState)(""), [d, f] = (0, U.useState)(["cafe"]), [p, m] = (0, U.useState)(!1), h = (0, U.useRef)(void 0), [g, _] = (0, U.useState)(!1), [v, y] = (0, U.useState)(), [b, x] = (0, U.useState)(), S = Ta(n).status === "routing";
	(0, U.useEffect)(() => () => h.current?.abort(), []);
	let C = (0, U.useRef)(void 0), w = e.segments.length ? o(e) : "", T = !!s && s.key !== w, E = (0, U.useMemo)(() => [...s?.amenities ?? []].sort((e, t) => e.distanceAlongMeters - t.distanceAlongMeters), [s]);
	(0, U.useEffect)(() => (u(""), _(!1), () => C.current?.abort()), [w, d]), (0, U.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Marker;
		if (!a || !e || !t || !E.length) return;
		let n = E.map((n) => {
			let r = document.createElement("button");
			return r.type = "button", r.setAttribute("aria-label", `Show ${n.name || Pe[n.kind]}`), r.addEventListener("click", (e) => {
				e.stopPropagation(), x(n);
			}), r.className = `retki-stop-icon retki-stop-icon--${n.kind} retki-stop-pin`, r.innerHTML = ce(n.kind), r.title = `${n.name || Pe[n.kind]} · ${os(n.distanceAlongMeters)}`, new t({ element: r }).setLngLat([n.longitude, n.latitude]).addTo(e);
		});
		return () => {
			n.forEach((e) => e.remove());
		};
	}, [
		E,
		a,
		i
	]);
	let D = (0, U.useCallback)(async (t, n) => {
		let i = await fetch(`${r}/amenities?only=${t}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ points: Ue(e) }),
			signal: AbortSignal.any([n, AbortSignal.timeout(ss)])
		}), a = await i.json();
		if (!i.ok) throw Error(a.error || "Stops couldn’t be found. Try again.");
		if (a.placesUnavailable) throw Error(`${t === "cafe" ? "Cafés" : "Food places"} couldn’t be checked right now.`);
		if (!Array.isArray(a.amenities)) throw Error("The stop search returned an incomplete response. Try again.");
		return a.amenities;
	}, [r, e]), O = (0, U.useCallback)(() => {
		C.current?.abort();
		let e = new AbortController();
		C.current = e, u(""), _(!0), Promise.allSettled(d.map((t) => D(t, e.signal))).then((t) => {
			if (e.signal.aborted) return;
			let n = [], r = [], i = !1;
			for (let e of t) e.status === "fulfilled" ? (i = !0, n.push(...e.value)) : r.push(e.reason instanceof Error ? e.reason.message : String(e.reason));
			u(r.join(" ")), i && c({
				key: w,
				amenities: n
			}), _(!1);
		});
	}, [
		D,
		w,
		d
	]);
	async function k(e) {
		if (h.current || S) return;
		let r = P(e.longitude, e.latitude), i = t.document, a = N(i, r);
		if (!a) return;
		let o = e.name || Pe[e.kind];
		y(void 0), u("");
		let s = new AbortController();
		h.current = s, m(!0);
		let c = rt(i);
		try {
			let t = await n.insertWaypoint({
				type: "waypoint.insert",
				segmentId: a.segmentId,
				coordinate: r,
				name: o,
				data: ke(e)
			}, s.signal);
			if (s.signal.aborted) return;
			let i = rt(t) - c;
			y({ text: `Added “${o}” to the route (${i >= 0 ? "+" : "−"}${os(Math.abs(i))}).` });
		} catch (e) {
			s.signal.aborted || u(`“${o}” could not be added: ${e instanceof Error ? e.message : String(e)} Your route hasn’t been changed.`);
		} finally {
			h.current === s && (h.current = void 0, m(!1));
		}
	}
	return (0, U.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Popup;
		if (!a) {
			x(void 0);
			return;
		}
		if (!b || !e || !t || !E.includes(b)) return;
		let n = H(b, p || S, () => {
			x(void 0), k(b);
		}), r = new t({
			anchor: "bottom",
			offset: 18,
			maxWidth: "300px",
			className: "retki-place-popup"
		}).setLngLat([b.longitude, b.latitude]).setDOMContent(n).addTo(e), o = Le(e, r, n), s = () => x((e) => e === b ? void 0 : e);
		return r.on("close", s), () => {
			o(), r.off("close", s), r.remove();
		};
	}, [
		b,
		E,
		e,
		p,
		S,
		a,
		i
	]), /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "control-group stops-finder-panel",
		children: [
			/* @__PURE__ */ (0, W.jsx)("header", {
				className: "stops-finder-heading",
				children: /* @__PURE__ */ (0, W.jsx)("h2", { children: "Find stops" })
			}),
			/* @__PURE__ */ (0, W.jsx)("p", {
				className: "control-hint",
				children: "Cafés and food within 3 km of the route. Distances off route are measured in a straight line."
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "control-body stops-finder",
				children: [
					T && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "control-hint",
						children: "The route changed. These distances are from your last search; search again to update them."
					}),
					/* @__PURE__ */ (0, W.jsxs)("fieldset", {
						className: "stops-finder__choices",
						disabled: g || p,
						children: [/* @__PURE__ */ (0, W.jsx)("legend", { children: "Search for" }), cs.map((e) => /* @__PURE__ */ (0, W.jsxs)("label", { children: [/* @__PURE__ */ (0, W.jsx)("input", {
							type: "checkbox",
							checked: d.includes(e),
							onChange: (t) => {
								f((n) => t.target.checked ? [...n, e] : n.filter((t) => t !== e)), c(void 0);
							}
						}), e === "cafe" ? "Cafés & bakeries" : "Restaurants & food"] }, e))]
					}),
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						disabled: !d.length || g || p || !e.segments.length,
						"aria-busy": g,
						onClick: O,
						children: g ? "Searching…" : s ? "Search again" : "Explore along this route"
					}),
					l && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__note",
						role: "alert",
						children: l
					}),
					p && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Checking the cycling connection…"
					}),
					v && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__added",
						role: "status",
						children: /* @__PURE__ */ (0, W.jsx)("span", { children: v.text })
					}),
					g && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Finding cafés and food…"
					}),
					s && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
						/* @__PURE__ */ (0, W.jsx)("p", {
							className: "stops-finder__summary",
							children: cs.map((e) => /* @__PURE__ */ (0, W.jsxs)("span", {
								className: "stops-finder__count",
								children: [/* @__PURE__ */ (0, W.jsx)(ye, { kind: e }), ls(e, E.filter((t) => t.kind === e).length)]
							}, e))
						}),
						E.length > 0 && /* @__PURE__ */ (0, W.jsx)("ol", {
							className: "stops-finder__list",
							children: E.map((e, t) => /* @__PURE__ */ (0, W.jsxs)("li", { children: [/* @__PURE__ */ (0, W.jsxs)("button", {
								type: "button",
								className: "stops-finder__place",
								title: "Show on map",
								onClick: () => {
									x(e), i()?.flyTo({
										center: [e.longitude, e.latitude],
										zoom: Math.max(i()?.getZoom?.() ?? 15, 15)
									});
								},
								children: [
									/* @__PURE__ */ (0, W.jsx)("span", {
										className: "stops-finder__km",
										children: os(e.distanceAlongMeters)
									}),
									/* @__PURE__ */ (0, W.jsx)(ye, { kind: e.kind }),
									/* @__PURE__ */ (0, W.jsxs)("span", {
										className: "stops-finder__name",
										children: [e.name || Pe[e.kind], e.offRouteMeters > 30 && /* @__PURE__ */ (0, W.jsxs)("small", { children: [e.offRouteMeters, " m off route"] })]
									})
								]
							}), /* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								className: "stops-finder__add",
								disabled: p || S,
								"aria-label": `Add ${e.name || Pe[e.kind]} to the route`,
								title: "Add to route as a stop",
								onClick: () => {
									k(e);
								},
								children: "Add"
							})] }, `${e.kind}:${e.latitude},${e.longitude}:${t}`))
						}),
						!g && E.length === 0 && /* @__PURE__ */ (0, W.jsx)("p", {
							className: "control-hint",
							children: "No stops found near this route."
						})
					] })
				]
			})
		]
	});
}
//#endregion
//#region web/mapper/main.tsx
var $ = null, ds = null, fs = null, ps = !1, ms = (e) => ds?.show(e), hs = (e) => {
	ps = e;
}, gs = (e) => {
	let t = a(Z.document);
	JSON.stringify(t) !== JSON.stringify(e) && Z.execute({
		type: "route.extension.set",
		pluginId: ee,
		value: e
	}, { history: "ignore" });
}, _s = () => $, vs, ys = null, bs = null, xs = null, Ss = "loading", Cs, ws = /* @__PURE__ */ new Set();
function Ts(e) {
	Ss = e;
	for (let e of ws) e();
}
function Es() {
	let e = window.document.querySelector(".editor-panel")?.getBoundingClientRect();
	if (!_()) return {
		top: 90,
		right: 90,
		bottom: 45,
		left: e ? e.right + 40 : 440
	};
	let t = window.document.querySelector(".route-map-shell")?.getBoundingClientRect().height || window.innerHeight - 120, n = window.document.querySelector(".retki-climb-inspector, .retki-range-editor, .retki-section-manager")?.getBoundingClientRect();
	if (window.innerWidth > window.innerHeight && window.innerHeight <= 500) return n?.height ? {
		top: 60,
		right: n.width + 20,
		bottom: 28,
		left: 24
	} : {
		top: 64,
		right: 58,
		bottom: 28,
		left: e?.height ? e.right + 16 : 24
	};
	let r = e && e.height > 0 ? e.height : n?.height || 0;
	return {
		top: Math.min(96, t * .25),
		right: 35,
		bottom: Math.min(r + 24, t * .4),
		left: 35
	};
}
var Ds = new re();
Ds.register({
	id: "retki-map",
	mount({ map: e, getDocument: t }) {
		$ = e, vs = F(e, "retki-profile-zoom"), ys && vs.show(ys, "#0f766e");
		let n = Y.crits ? v(e, Es) : void 0, r = l(e, (e) => new O({ element: e }));
		ds = r, bs = Ve(e, "climbs"), xs = Ve(e, "descents");
		let i = !1, a, o;
		X.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-uMD_VWrE.js").then(({ mountRouteFlyover: n }) => {
			i || (o = n(e, () => Ue(t())));
		});
		let s = null, c, u = !1, d = (e) => {
			e.originalEvent && (u = !0);
		};
		e.on("movestart", d);
		let f = (t) => {
			let n = t.segments.flatMap((e) => e.geometry.coordinates);
			if (n.length < 2) return;
			let r = new I();
			for (let e of n) r.extend([e.longitude, e.latitude]);
			e.fitBounds(r, {
				padding: Es(),
				maxZoom: 15,
				duration: 0
			});
		}, p = (t, n = !1) => {
			if (i || !n && t.segments === s) return;
			if (s = t.segments, a?.abort(), a = void 0, !t.segments.length || Ze(t)) {
				Ts("idle");
				return;
			}
			let r = t.segments, o = new AbortController();
			a = o, Ts("loading"), Ge(e, t, o.signal).then((e) => {
				i || o.signal.aborted || Z.document.segments !== r || (e ? (Z.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), Ts("idle")) : Ts("unavailable"));
			}).catch(() => {
				!i && !o.signal.aborted && Ts("unavailable");
			});
		};
		f(t()), p(Z.document);
		let m = Z.subscribe((e, t) => {
			t.type === "document.replace" && !u && f(e);
		}), h = () => {
			f(Z.document), p(Z.document, !0);
		};
		Cs = h;
		let g = L(e, () => Z.document, () => fs);
		return e.scrollZoom.enable(), {
			setDocument(e) {
				clearTimeout(c), c = setTimeout(() => p(Z.document), 180), n?.update(e), o?.update();
			},
			destroy() {
				vs?.destroy(), vs = void 0, clearTimeout(c), n?.destroy(), o?.destroy(), bs?.destroy(), bs = null, xs?.destroy(), xs = null, g(), i = !0, a?.abort(), m(), e.off("movestart", d), Cs === h && (Cs = void 0), r.destroy(), ds === r && (ds = null), $ === e && ($ = null);
			}
		};
	}
});
function Os() {
	let [e, t] = (0, U.useState)(Z.document), n = (0, U.useMemo)(() => a(e), [e.extensions?.[ee]]), [r, i] = (0, U.useState)(mo), [s, c] = (0, U.useState)(""), [l, u] = (0, U.useState)(!1), [f, p] = (0, U.useState)(uo.publication), [g, _] = (0, U.useState)(Ss);
	(0, U.useEffect)(() => {
		let e = () => _(Ss);
		return ws.add(e), e(), () => {
			ws.delete(e);
		};
	}, []);
	let [v, y] = (0, U.useState)(""), [b, x] = (0, U.useState)(!1), [S, C] = (0, U.useState)(io()), [w, T] = (0, U.useState)(null), [E, D] = (0, U.useState)("");
	(0, U.useEffect)(() => oo(({ removed: e }) => {
		A(!1), D(e.length === 1 ? `“${e[0]}” was removed because its loop is no longer on the route.` : `${e.length} circuits were removed because their loops are no longer on the route.`);
	}), []), (0, U.useEffect)(() => {
		if (!E) return;
		let e = window.setTimeout(() => D(""), 1e4);
		return () => window.clearTimeout(e);
	}, [E]);
	let [O, A] = (0, U.useState)(!1), j = (0, U.useRef)(Z.document);
	(0, U.useEffect)(() => {
		if (!w || w.kind === "saving" || w.kind === "error" || !O) return;
		let e = window.setTimeout(() => A(!1), 8e3);
		return () => window.clearTimeout(e);
	}, [w, O]), (0, U.useEffect)(() => {
		w?.kind === "success" && e !== j.current && (T(null), A(!1), y("Unsaved changes"));
	}, [e, w]);
	let [te, ne] = (0, U.useState)("outdoors"), [M, re] = (0, U.useState)(!1), [N, P] = (0, U.useState)(null), [F, oe] = (0, U.useState)("section"), [se, ce] = (0, U.useState)(), [le, L] = (0, U.useState)(!1), [ue, fe] = (0, U.useState)(""), [pe, z] = (0, U.useState)(!1), [B, me] = (0, U.useState)(null), he = B === "climbs", ge = B === "descents", _e = B === "steepDrops", ve = B === "sections", [ye, be] = (0, U.useState)(!1), [V, xe] = (0, U.useState)(!1), [Se, Ce] = (0, U.useState)(), we = Fe(e), Te = R(e), Ee = (0, U.useMemo)(() => Ue(e), [e.segments, e.activeVariantId]), De = (0, U.useMemo)(() => Y.sections ? k(e) : [], [
		e.sections,
		e.segments,
		e.activeVariantId
	]), H = (0, U.useMemo)(() => d(Ee), [Ee]);
	(0, U.useEffect)(() => {
		bs?.update(H, ye), xs?.update(H, V);
	}, [
		H,
		ye,
		V
	]);
	let Oe = o(e), ke = (0, U.useRef)(null), Ae = (0, U.useRef)(null);
	(0, U.useEffect)(() => Z.subscribe(() => t(Z.document)), []), (0, U.useEffect)(() => C(io(e)), [e.activeVariantId, e.extensions]), (0, U.useEffect)(() => {
		P(null), z(!1), L(!1), me(null), Ce(void 0);
	}, [Oe, e.activeVariantId]), (0, U.useEffect)(() => {
		if (!ke.current) return;
		let t = ie(ke.current, Ee, !!Ze(e), (e) => {
			ps || ds?.show(e);
		}, {
			laps: we,
			onZoomRange: (e, t) => {
				if (ys = H && e ? Ke(H, e[0] * H.total, e[1] * H.total) : null, ys ? vs?.show(ys, "#0f766e") : vs?.clear(), t && $ && H) {
					let e = ys ?? Ke(H, 0, H.total);
					ae($, e, {
						padding: Es(),
						duration: 250
					});
				}
			},
			circuitRepeats: Te.length > 0,
			circuits: Y.crits ? Re(e) : [],
			...pe ? { onSelectRange: (e, t) => P([e, t]) } : {},
			onToggleSelection: Y.sections ? Le : void 0,
			onToggleClimbs: () => Ne(he ? null : "climbs"),
			climbsOpen: he,
			onToggleMapClimbs: () => be(!ye),
			mapClimbsVisible: ye,
			onToggleSteepDrops: () => Ne(_e ? null : "steepDrops"),
			steepDropsOpen: _e,
			onToggleDescents: () => Ne(ge ? null : "descents"),
			descentsOpen: ge,
			onToggleMapDescents: () => xe(!V),
			mapDescentsVisible: V,
			onManageSections: Y.sections ? Pe : void 0,
			sectionsOpen: ve
		});
		return Ae.current = t ?? null, fs = Ae.current, () => {
			t?.destroy(), fs === t && (fs = null), Ae.current === t && (Ae.current = null);
		};
	}, [
		Ee,
		pe,
		he,
		ge,
		_e,
		ve,
		ye,
		V,
		we,
		Te,
		e.style.color
	]), (0, U.useEffect)(() => {
		let t = e.sections.find((e) => e.id === Se), n = t && m(e, t.start), r = t && m(e, t.end);
		ve && n !== void 0 && r !== void 0 ? Ae.current?.setSelection(n, r) : pe || Ae.current?.clearSelection();
	}, [
		ve,
		Se,
		e.sections,
		Ee
	]), (0, U.useEffect)(() => {
		let e = $;
		if (!e) return;
		let t = () => {
			(M || e.getSource("retki-terrain-dem")) && (e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})), e.easeTo({ pitch: M ? 55 : 0 });
		};
		return e.on("style.load", t), e.getLayer("the-mapper-route") && t(), () => {
			e.off("style.load", t);
		};
	}, [M, te]);
	let je = "climbs";
	ge && (je = "descents"), _e && (je = "steepDrops");
	let Me = ({ assets: e, markerKinds: t }) => de({
		sectionsVisible: Y.sections,
		fitPadding: Es,
		accessToken: X.dataset.mapboxToken,
		markerAssets: e,
		markerKinds: t,
		contributions: Ds
	});
	function Ne(e) {
		if ((he || ge || _e) && e !== B && (Ae.current?.zoomTo(0, 1), $ && Ee.length > 1)) {
			let e = new I();
			for (let t of Ee) e.extend([t.lng, t.lat]);
			$.stop(), $.fitBounds(e, {
				padding: Es(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}
		z(!1), L(!1), P(null), me(e);
	}
	function Pe() {
		Y.sections && Ne(ve ? null : "sections");
	}
	function Ie(e) {
		Y.sections && (Ce(e), Ne("sections"));
	}
	function Le() {
		if (!Y.sections) return;
		if (oe("section"), L(!1), ce(void 0), me(null), pe) {
			z(!1), P(null);
			return;
		}
		let t = Mt(e), n = Ae.current?.getViewport();
		t > 1 && (z(!0), P(n && (n[0] > 0 || n[1] < 1) ? n : [0, Math.min(1, 5e3 / t)]));
	}
	function ze(t) {
		if (!Y.crits) return;
		let n = Te.find((e) => e.id === t), r = n && m(e, n.start), i = n && m(e, n.end);
		me(null), oe("circuit"), ce(t), z(!0), L(!t), fe("");
		let a = Mt(e), o = Ae.current?.getViewport();
		a > 1 && P(r !== void 0 && i !== void 0 ? [r, i] : o && (o[0] > 0 || o[1] < 1) ? o : [0, Math.min(1, 5e3 / a)]);
	}
	async function Be() {
		if (!b) {
			x(!0), y(""), A(!0), T({
				kind: "saving",
				title: "Saving route…",
				detail: "Saving your route and all variants."
			});
			try {
				let e = await go(l);
				u(!1), j.current = e.savedDocument, p(uo.publication), T(e.changedDuringSave ? {
					kind: "warning",
					title: "Saved — newer edits need saving",
					detail: "Your earlier changes were saved. Save again to keep the edits made while saving."
				} : {
					kind: "success",
					title: "Route saved",
					detail: "All variants and changes have been saved."
				});
			} catch (e) {
				(e.status === 409 || e.status === 428) && u(!0), T({
					kind: "error",
					title: "Route wasn’t saved",
					detail: e.message || "Please try again. Your edits are still here."
				});
			} finally {
				x(!1);
			}
		}
	}
	let Ve = w && /* @__PURE__ */ (0, W.jsx)("span", {
		className: `retki-save-icon retki-save-icon--${w.kind}`,
		"aria-hidden": "true",
		children: w.kind === "saving" ? /* @__PURE__ */ (0, W.jsx)("span", { className: "retki-save-spinner" }) : /* @__PURE__ */ (0, W.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: w.kind === "success" ? /* @__PURE__ */ (0, W.jsx)("path", { d: "m5 12 4 4L19 6" }) : /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
				/* @__PURE__ */ (0, W.jsx)("path", { d: "M12 8v5" }),
				/* @__PURE__ */ (0, W.jsx)("path", { d: "M12 17h.01" }),
				/* @__PURE__ */ (0, W.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "10"
				})
			] })
		})
	}), He = /* @__PURE__ */ (0, W.jsxs)("header", {
		className: "retki-editor-heading",
		children: [/* @__PURE__ */ (0, W.jsx)("h1", { children: "Route builder" }), /* @__PURE__ */ (0, W.jsxs)("nav", {
			"aria-label": "Route navigation",
			children: [/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				disabled: b,
				onClick: () => {
					try {
						yo();
					} catch (e) {
						y(e.message);
					}
				},
				children: "New route"
			}), /* @__PURE__ */ (0, W.jsx)("a", {
				href: $a,
				children: "Your routes"
			})]
		})]
	}), We = /* @__PURE__ */ (0, W.jsx)(is, {
		value: S,
		onChange: (e) => {
			C(e), wo(e), y("Routing preference changed. New and recalculated legs will use it.");
		}
	}), Ge = uo.routeID ? /* @__PURE__ */ (0, W.jsx)(as, {
		publication: f,
		publish: _o,
		onChange: p
	}) : /* @__PURE__ */ (0, W.jsx)("button", {
		type: "button",
		className: "retki-share__direct",
		disabled: !0,
		title: "Save the route before sharing",
		children: "Share"
	}), qe = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("button", {
			type: "button",
			className: "retki-save",
			disabled: b || !e.segments.length,
			"aria-busy": b,
			onClick: () => void Be(),
			children: b ? "Saving…" : l ? "Save as a new route" : w?.kind === "success" ? "✓ Saved" : "Save route"
		}),
		w && (w.kind === "error" || w.kind === "warning") && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: `retki-save-result retki-save-result--${w.kind}`,
			children: [Ve, /* @__PURE__ */ (0, W.jsx)("span", { children: w.title })]
		}),
		!w && v && /* @__PURE__ */ (0, W.jsx)("p", {
			className: "retki-save-status",
			role: "status",
			children: v
		}),
		Ge,
		!Qa && /* @__PURE__ */ (0, W.jsxs)("p", {
			className: "retki-guest-note",
			children: [
				"Guest routes belong to this browser. Clearing cookies loses editing access. ",
				/* @__PURE__ */ (0, W.jsx)("a", {
					href: to(),
					onClick: (e) => {
						e.preventDefault(), bo();
					},
					children: "Sign in to keep them"
				}),
				"."
			]
		})
	] }), Je = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Map", /* @__PURE__ */ (0, W.jsxs)("span", {
		className: "map-theme-select",
		children: [/* @__PURE__ */ (0, W.jsx)("select", {
			"aria-label": "Map theme",
			value: te,
			onChange: (e) => {
				ne(e.target.value), $?.setStyle(h[e.target.value]);
			},
			children: [
				"outdoors",
				"streets",
				"satelliteStreets",
				"light",
				"dark"
			].map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
				value: e,
				children: e === "satelliteStreets" ? "Satellite" : e[0].toUpperCase() + e.slice(1)
			}, e))
		}), /* @__PURE__ */ (0, W.jsx)("svg", {
			viewBox: "0 0 20 20",
			width: "14",
			height: "14",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, W.jsx)("path", {
				d: "m5 7.5 5 5 5-5",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})
		})]
	})] }), /* @__PURE__ */ (0, W.jsx)("button", {
		type: "button",
		"aria-pressed": M,
		onClick: () => re(!M),
		children: "3D terrain"
	})] });
	return /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		E && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-save-notice retki-save-result--warning",
			role: "status",
			"aria-atomic": "true",
			children: [
				/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: "Circuit removed" }), /* @__PURE__ */ (0, W.jsx)("p", { children: E })] }),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					className: "retki-notice-action",
					onClick: () => {
						Z.undo(), D("");
					},
					children: "Undo"
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss",
					onClick: () => D(""),
					children: /* @__PURE__ */ (0, W.jsx)("svg", {
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, W.jsx)("path", { d: "m6 6 12 12M18 6 6 18" })
					})
				})
			]
		}),
		w && O && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: `retki-save-notice retki-save-result--${w.kind}`,
			role: w.kind === "error" ? "alert" : "status",
			"aria-atomic": "true",
			children: [
				Ve,
				/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: w.title }), /* @__PURE__ */ (0, W.jsx)("p", { children: w.detail })] }),
				w.kind !== "saving" && /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss save notification",
					onClick: () => A(!1),
					children: /* @__PURE__ */ (0, W.jsx)("svg", {
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, W.jsx)("path", { d: "m6 6 12 12M18 6 6 18" })
					})
				})
			]
		}),
		r && /* @__PURE__ */ (0, W.jsx)(At, {
			stale: po(),
			name: r.name,
			error: s,
			onChoose: (e) => {
				try {
					let t = po();
					ho(e), t && e && u(!0), i(void 0), c(""), e && y(t ? "Older local edits restored. Save as a new route to keep both versions." : "Draft restored. Save to create this route.");
				} catch {
					c("This draft could not be restored. Start fresh to open an empty route.");
				}
			}
		}),
		/* @__PURE__ */ (0, W.jsx)("a", {
			className: "retki-editor-close",
			href: $a,
			"aria-label": "Close route builder",
			children: "×"
		}),
		/* @__PURE__ */ (0, W.jsx)(Do, {
			memeMode: /* @__PURE__ */ (0, W.jsx)(bt, {
				fitPadding: Es,
				comparisonSplits: De,
				musicEnabled: Y.memeMusic,
				presentation: n,
				onPresentationChange: gs,
				getMap: _s,
				points: Ee,
				onPoint: ms,
				onPlaying: hs
			}, e.id),
			onPickCircuit: le ? (t) => {
				let n = xt(e, t);
				n ? (P(n), L(!1), fe("")) : fe("No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.");
			} : void 0,
			onEditSection: Ie,
			onSelectCircuit: ze,
			createRenderer: Me,
			panelHeader: He,
			routingPreferences: We,
			ridePlan: /* @__PURE__ */ (0, W.jsx)(ts, {
				route: e,
				getMap: _s,
				rideType: S,
				api: X.dataset.routesApi || "/api/routes"
			}),
			stopFinder: (t, n) => /* @__PURE__ */ (0, W.jsx)(us, {
				markersVisible: n,
				planner: t,
				route: e,
				editor: Z,
				api: X.dataset.routesApi || "/api/routes",
				getMap: _s
			}),
			panelActions: qe,
			mapTools: Je
		}),
		Y.sections && ve && /* @__PURE__ */ (0, W.jsx)(kt, {
			document: e,
			editor: Z,
			selectedId: Se,
			onSelect: Ce,
			onAdd: Le,
			onClose: () => me(null)
		}),
		(he || ge || _e) && H && /* @__PURE__ */ (0, W.jsx)(Pt, {
			kind: je,
			analysis: H,
			showRanges: ge ? V : ye,
			onToggleMapRanges: () => ge ? xe(!V) : be(!ye),
			getMap: () => $,
			onClose: () => Ne(null),
			onInspect: (e, t) => {
				Ae.current?.zoomTo(e / H.total, t / H.total), $ && ae($, Ke(H, e, t), {
					padding: Es(),
					duration: 0
				});
			}
		}, B),
		N && (F === "circuit" ? Y.crits : Y.sections) && /* @__PURE__ */ (0, W.jsx)(Nt, {
			purpose: F,
			circuitId: se,
			pickingCircuit: le,
			circuitPickError: ue,
			onPickCircuit: () => {
				L(!0), fe("");
			},
			analysis: H,
			document: e,
			editor: Z,
			range: N,
			getMap: () => $,
			onRangeChange: (e, t) => {
				e === null || t === null ? Ae.current?.clearSelection() : Ae.current?.setSelection(e, t);
			},
			onClose: () => {
				P(null), z(!1), L(!1);
			},
			onAdded: () => {
				P(null), z(!1), L(!1), y(`${F === "circuit" ? "Circuit updated" : "Section added"}. Undo is available; save when ready.`);
			}
		}, `${F}:${se || "new"}`),
		e.segments.length > 0 && !Ze(e) && /* @__PURE__ */ (0, W.jsxs)("section", {
			className: "retki-elevation-message",
			"aria-label": "Route elevation status",
			children: [/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "elevation-profile__header",
				children: [/* @__PURE__ */ (0, W.jsx)("span", {
					className: "elevation-profile__title",
					children: "Elevation"
				}), /* @__PURE__ */ (0, W.jsx)("div", {
					className: "elevation-profile__actions",
					children: Y.sections && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						"aria-label": "Select section",
						"aria-pressed": pe,
						onClick: Le,
						children: "Add section"
					}), /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						"aria-label": "Manage sections",
						"aria-pressed": ve,
						onClick: Pe,
						children: "Manage sections"
					})] })
				})]
			}), /* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-elevation-status",
				children: [/* @__PURE__ */ (0, W.jsx)("p", {
					role: "status",
					children: g === "loading" ? "Loading terrain elevation…" : "No elevation data is available for this route yet."
				}), g !== "loading" && /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					onClick: () => Cs?.(),
					children: "Retry elevation"
				})]
			})]
		}),
		/* @__PURE__ */ (0, W.jsx)("div", {
			ref: ke,
			id: "route-elevation-profile",
			className: "elevation-profile retki-elevation",
			hidden: !0,
			role: "region",
			"aria-label": "Route elevation profile"
		})
	] });
}
if (X.dataset.mapboxToken?.trim()) (0, St.createRoot)(X).render(/* @__PURE__ */ (0, W.jsx)(Os, {}));
else {
	let e = window.document.createElement("p");
	e.textContent = "The map is unavailable. Please try again later.", X.replaceChildren(e);
	let t = window.document.createElement("a");
	t.href = X.dataset.routesUrl, t.textContent = "Return to routes", X.append(t);
}
//#endregion

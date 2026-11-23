import { $ as e, $t as t, A as n, At as r, B as i, Bt as a, C as o, Ct as s, D as c, Dt as l, E as u, Et as d, F as f, Ft as p, G as m, Gt as h, Ht as g, I as _, It as v, J as ee, Jt as y, K as b, Kt as x, L as S, Lt as te, M as ne, Mt as C, N as w, Nt as T, O as E, P as D, Pt as O, Q as k, Qt as A, R as re, Rt as ie, S as ae, St as oe, T as j, Tt as se, U as ce, Ut as M, Vt as le, W as ue, Wt as N, X as P, Xt as de, Y as F, Yt as I, Z as fe, Zt as pe, _ as me, _t as he, a as L, b as ge, bt as _e, c as R, ct as ve, dt as ye, en as be, et as xe, ft as z, g as Se, gt as B, h as Ce, ht as we, it as Te, j as Ee, jt as De, k as Oe, kt as ke, lt as Ae, m as je, mt as V, n as Me, nt as Ne, o as Pe, ot as Fe, pt as H, q as Ie, qt as Le, r as U, rt as Re, s as ze, st as Be, t as Ve, tt as He, ut as Ue, v as We, vt as Ge, w as Ke, wt as qe, x as Je, xt as Ye, y as Xe, yt as Ze, z as Qe, zt as $e } from "./stop-popup-y12iLlOR.js";
import { a as et, c as tt, i as nt, l as rt, n as it, o as at, r as ot, s as st, t as ct } from "./mapper-shared-Bg45vT3c.js";
// web/mapper/upstream/packages/engine/src/routing/result-cache.ts
var lt = class {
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
function ut(e, t) {
	return `${e}:${dt(t)}`;
}
function dt(e) {
	return Array.isArray(e) ? `[${e.map(dt).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${dt(t)}`).join(",")}}` : JSON.stringify(e);
}
// web/mapper/upstream/packages/engine/src/routing/route-planner.ts
var ft = class {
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
		this.editor = e, this.provider = t, this.options = n, this.#l = n.createId ?? (() => crypto.randomUUID()), this.#u = n.debounceMs ?? 250, this.#d = n.resultCache ?? new lt(), this.#r = gt(e.document), this.rememberDocumentPairs(e.document), this.#c = e.subscribe((e, t) => {
			e.geometryLocked ? this.cancelRouting() : (t.type === "history.undo" || t.type === "history.redo") && gt(e) !== this.#r || t.type === "document.replace" ? (this.#r = gt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting(), vt(e).some(([t, n]) => !St(e, t, n)) && this.schedule()) : (t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : []).some((e) => e.type === "variant.add" && !!e.path || e.type === "variant.select" || e.type === "variant.remove" || e.type === "variant.branch.add") ? (this.#r = gt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting()) : ht(e, t, this.#r) && (this.#r = gt(e), this.schedule());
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
			return this.replacePairs(n, /* @__PURE__ */ new Map([[yt(o, a), t[0]], [yt(a, s), t[1]]])), this.acceptCurrentGeometry(), this.editor.document;
		} catch (e) {
			throw c.abort(), e;
		}
	}
	acceptCurrentGeometry() {
		this.#r = gt(this.editor.document), this.rememberDocumentPairs(this.editor.document), this.#i = [], this.#a = void 0, this.cancelRouting(), this.editor.document.segments.length > 0 && this.setSuccess(0);
	}
	selectAlternative(e) {
		let t = this.#i[e];
		if (!t) throw RangeError(`Route alternative ${e} was not found.`);
		if (this.#a) {
			let [e, n] = this.#a, r = this.editor.document, i = r.waypoints.find(({ id: t }) => t === e), a = r.waypoints.find(({ id: e }) => e === n), o = t.legs[0];
			if (!i || !a || !o) throw Error("The route changed before selecting an alternative.");
			this.replacePairs(r, /* @__PURE__ */ new Map([[yt(i, a), o]])), this.#o.set(yt(i, a), bt(i, a));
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
			pendingLegs: [xt(r, i)]
		});
		try {
			let n = await this.routeRequest({
				waypoints: [r.coordinate, i.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, a.signal), o = n.routes[0]?.legs[0];
			if (!o) throw Error(`${this.provider.id} returned no route leg.`);
			if (a.signal.aborted || gt(this.editor.document) !== gt(t)) return;
			this.editor.execute({
				type: "segments.replace",
				segments: t.segments.map((t) => t.id === e ? this.createSegment(r, i, o, t) : t)
			}, { history: "ignore" }), this.#o.set(yt(r, i), bt(r, i)), this.#a = [r.id, i.id], this.#i = n.routes, this.setSuccess(0);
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
		let t = vt(e).filter(([t, n]) => this.#o.get(yt(t, n)) !== bt(t, n) || !St(e, t, n));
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
			pendingLegs: t.map(([e, t]) => xt(e, t))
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
		let n = vt(e), r = (await this.routeRequest({
			waypoints: _t(e),
			...this.options.profileId ? { profileId: this.options.profileId } : {},
			...this.options.alternatives ? { alternatives: this.options.alternatives } : {},
			...this.options.routingOptions ? { options: this.options.routingOptions } : {}
		}, t)).routes.filter(({ legs: e }) => e.length === n.length), i = r[0];
		if (!i) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
		t.aborted || gt(this.editor.document) !== gt(e) || (this.#i = r, this.#a = void 0, this.applyCandidate(e, i), this.rememberRoutedPairs(e), this.setSuccess(0));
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
		if (n.aborted || gt(this.editor.document) !== gt(e)) return;
		this.replacePairs(e, new Map(i.map(({ start: e, end: t, leg: n }) => [yt(e, t), n])));
		for (let { start: e, end: t } of i) this.#o.set(yt(e, t), bt(e, t));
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
		let n = vt(e), r = [];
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
		let n = vt(e).flatMap(([n, r]) => {
			let i = t.get(yt(n, r));
			if (i) return [this.createSegment(n, r, i, St(e, n, r))];
			let a = St(e, n, r);
			return a ? [a] : [];
		});
		this.editor.execute({
			type: "segments.replace",
			segments: n
		}, { history: "ignore" });
	}
	rememberDocumentPairs(e) {
		this.#o.clear();
		for (let [t, n] of vt(e)) St(e, t, n) && this.#o.set(yt(t, n), bt(t, n));
	}
	rememberRoutedPairs(e) {
		this.#o.clear();
		for (let [t, n] of vt(e)) this.#o.set(yt(t, n), bt(t, n));
	}
	forgetRemovedPairs(e) {
		let t = new Set(vt(e).map(([e, t]) => yt(e, t)));
		for (let e of this.#o.keys()) t.has(e) || this.#o.delete(e);
	}
	async routeRequest(e, t) {
		let n = ut(this.provider.id, e), r = this.#d.get(n);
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
			alternatives: this.#i.map(pt)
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
function pt(e, t) {
	return {
		index: t,
		geometry: e.geometry,
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { climbingMeters: mt(e.elevations) }
	};
}
function mt(e) {
	let t = 0;
	for (let n = 1; n < e.length; n += 1) t += Math.max(0, (e[n] ?? 0) - (e[n - 1] ?? 0));
	return t;
}
function ht(e, t, n) {
	return t.type === "command" && t.command.type === "segments.replace" ? !1 : gt(e) !== n;
}
function gt(e) {
	let t = e.waypoints.map(({ id: e, coordinate: t }) => `${e}:${t.longitude},${t.latitude}`).join(";");
	return `${e.activeVariantId ?? "primary"}:${e.closed ? "closed" : "open"}:${t}`;
}
function _t(e) {
	let t = e.waypoints.map(({ coordinate: e }) => e), n = t[0];
	return e.closed && n ? [...t, n] : t;
}
function vt(e) {
	let t = [];
	for (let n = 0; n < e.waypoints.length - 1; n += 1) {
		let r = e.waypoints[n], i = e.waypoints[n + 1];
		r && i && t.push([r, i]);
	}
	let n = e.waypoints[0], r = e.waypoints.at(-1);
	return e.closed && n && r && t.push([r, n]), t;
}
function yt(e, t) {
	return `${e.id}->${t.id}`;
}
function bt(e, t) {
	return [e, t].map(({ coordinate: e }) => `${e.longitude},${e.latitude}`).join(";");
}
function xt(e, t) {
	return {
		startWaypointId: e.id,
		endWaypointId: t.id,
		geometry: {
			type: "LineString",
			coordinates: [e.coordinate, t.coordinate]
		}
	};
}
function St(e, t, n) {
	return e.segments.find(({ startWaypointId: e, endWaypointId: r }) => e === t.id && r === n.id);
}
// web/mapper/CustomCursorPicker.tsx
var W = qe(), G = d();
function Ct({ selected: e }) {
	let t = (0, W.useSyncExternalStore)(N, le, () => null), [n, r] = (0, W.useState)(!1), [i, o] = (0, W.useState)(""), s = (0, W.useRef)(0);
	(0, W.useEffect)(() => () => {
		s.current++;
	}, []);
	async function c(e) {
		let t = ++s.current, n = v();
		r(!0), o("");
		try {
			let r = await a(e);
			if (t !== s.current) {
				g(r);
				return;
			}
			let i = v() === n;
			M(r), i && te("custom");
		} catch (e) {
			t === s.current && o(e.message);
		} finally {
			t === s.current && r(!1);
		}
	}
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "route-custom-cursor",
		children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "Use your own image" }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "route-custom-cursor__controls",
			children: [
				/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: "A face, bike, pet—whatever. PNG, JPG, WebP or GIF, up to 2 MB and 2048 × 2048 pixels. Saved with the route. When the route is shared, public viewers can see this image."
				}),
				/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Choose image", /* @__PURE__ */ (0, G.jsx)("input", {
					type: "file",
					accept: "image/png,image/jpeg,image/webp,image/gif",
					disabled: n,
					onChange: (e) => {
						let t = e.target.files?.[0];
						e.target.value = "", t && c(t);
					}
				})] }),
				n && /* @__PURE__ */ (0, G.jsx)("p", {
					role: "status",
					children: "Preparing image…"
				}),
				i && /* @__PURE__ */ (0, G.jsx)("p", {
					className: "notice is-error",
					role: "alert",
					children: i
				}),
				t && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsxs)("div", {
						className: "route-custom-cursor__preview",
						children: [
							/* @__PURE__ */ (0, G.jsx)("img", {
								src: t.stillURL,
								alt: "Your custom route marker",
								className: t.circle ? "is-circle" : ""
							}),
							/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								"aria-pressed": e === "custom",
								onClick: () => te("custom"),
								children: "Use custom image"
							}),
							/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								disabled: n,
								onClick: () => {
									M(null), te("dot"), o("");
								},
								children: "Remove"
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Size ",
							/* @__PURE__ */ (0, G.jsxs)("output", { children: [t.size, " px"] }),
							/* @__PURE__ */ (0, G.jsx)("input", {
								"aria-label": "Custom marker size",
								type: "range",
								min: "16",
								max: "64",
								step: "1",
								value: t.size,
								onChange: (e) => $e({ size: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Vertical position ",
							/* @__PURE__ */ (0, G.jsxs)("output", { children: [t.offset, " px"] }),
							/* @__PURE__ */ (0, G.jsx)("input", {
								"aria-label": "Custom marker vertical position",
								type: "range",
								min: "-32",
								max: "32",
								step: "1",
								value: t.offset,
								onChange: (e) => $e({ offset: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Shape", /* @__PURE__ */ (0, G.jsxs)("select", {
						value: t.circle ? "circle" : "original",
						onChange: (e) => $e({ circle: e.target.value === "circle" }),
						children: [/* @__PURE__ */ (0, G.jsx)("option", {
							value: "original",
							children: "Original"
						}), /* @__PURE__ */ (0, G.jsx)("option", {
							value: "circle",
							children: "Circle crop"
						})]
					})] }),
					/* @__PURE__ */ (0, G.jsxs)("label", {
						className: "route-custom-cursor__checkbox",
						children: [/* @__PURE__ */ (0, G.jsx)("input", {
							type: "checkbox",
							checked: t.flip,
							onChange: (e) => $e({ flip: e.target.checked })
						}), "Flip with travel direction"]
					})
				] })
			]
		})]
	});
}
// web/mapper/RoutePlayback.tsx
function wt({ points: e, onPoint: t, onPlaying: n, getMap: r, onControls: i, presentation: a, onPresentationChange: o, musicEnabled: s = !1, comparisonSplits: c, fitPadding: u }) {
	let [d] = (0, W.useState)(() => a ?? l), [f, m] = (0, W.useState)(!1), [h, g] = (0, W.useState)(d.enabled), [_, ee] = (0, W.useState)(d.repeat), [y, b] = (0, W.useState)(d.music), [x, S] = (0, W.useState)(d.beatOffset), ne = (0, W.useSyncExternalStore)(N, le, () => null), [w, T] = (0, W.useState)(!1), [E, D] = (0, W.useState)(!1), [k, A] = (0, W.useState)(d.speed), [re, ae] = (0, W.useState)(String(d.bpm)), [j, ce] = (0, W.useState)(d.intensity), ue = Math.max(40, Math.min(240, Number(re) || 128)), [P, de] = (0, W.useState)(!1), F = (0, W.useRef)(null), I = (0, W.useRef)(null), fe = (0, W.useRef)([]), pe = (0, W.useRef)(d.beatOffset), me = (0, W.useRef)({
		speed: k,
		bpm: ue,
		intensity: j,
		repeat: _
	});
	me.current = {
		speed: k,
		bpm: ue,
		intensity: j,
		repeat: _
	};
	let L = (0, W.useRef)(!1), ge = (0, W.useRef)(!1), R = (0, W.useRef)(null), ve = (0, W.useRef)(null), ye = (0, W.useRef)(!1), be = (0, W.useCallback)((e) => {
		ye.current = e, n(e || L.current);
	}, [n]), xe = (0, W.useCallback)((e) => {
		ve.current = e;
	}, []), z = (0, W.useCallback)(() => {
		F.current?.pause(), R.current?.pause(), ve.current?.pause();
	}, []);
	(0, W.useEffect)(() => (i?.({ pause: z }), () => i?.(null)), [z, i]), (0, W.useEffect)(() => {
		let i = null, a = () => {
			let e = r();
			return !i && e && (i = he(e, z), I.current = i), i;
		}, o = Ye(e, (e) => {
			t(e), s && e && L.current && F.current && a()?.show(e, F.current.time() - pe.current, me.current.bpm, me.current.intensity);
		}, (e) => {
			L.current = e, T(e), n(e || ye.current), e || (ge.current || F.current?.pause(), i?.reset());
		});
		o.setSpeed(me.current.speed), o.setRepeat(me.current.repeat), R.current = o, D(o.available);
		let c = () => {
			document.hidden && z();
		};
		return document.addEventListener("visibilitychange", c), () => {
			o.destroy(), i?.destroy(), I.current = null, R.current = null, document.removeEventListener("visibilitychange", c);
		};
	}, [
		e,
		t,
		n,
		r,
		z,
		s
	]), (0, W.useEffect)(() => {
		R.current?.setSpeed(k);
	}, [k]), (0, W.useEffect)(() => {
		R.current?.setRepeat(_);
	}, [_]), (0, W.useEffect)(() => {
		j === 0 && I.current?.reset();
	}, [j]);
	let Se = (0, W.useCallback)((e) => {
		R.current?.pause(), F.current = e, de(!!e);
	}, []), B = (0, W.useCallback)((e) => {
		ge.current = !0;
		try {
			e ? R.current?.play() : R.current?.pause();
		} finally {
			ge.current = !1;
		}
	}, []);
	function Ce() {
		let e = performance.now(), t = fe.current.at(-1);
		pe.current = Math.min(120, F.current?.time() ?? 0), S(pe.current), (t === void 0 || e - t >= 2e3) && (fe.current = []), fe.current = [...fe.current.slice(-7), e];
		let n = _e(fe.current);
		n && ae(String(n));
	}
	function we(e) {
		let t = Ze(pe.current, e, ue);
		pe.current = t, S(t);
	}
	let Te = (0, W.useSyncExternalStore)(ie, v, () => "dot");
	return (0, W.useEffect)(() => {
		M(De(d.custom)), te(d.cursor), m(!0);
	}, [d]), (0, W.useEffect)(() => {
		f && o?.({
			version: 1,
			enabled: h,
			repeat: _,
			cursor: Te,
			speed: k,
			bpm: ue,
			intensity: j,
			beatOffset: x,
			music: y,
			custom: C(ne)
		});
	}, [
		f,
		h,
		_,
		Te,
		k,
		ue,
		j,
		x,
		y,
		ne,
		o
	]), /* @__PURE__ */ (0, G.jsxs)("details", {
		open: !0,
		className: "control-group route-cursor-picker",
		onToggle: (e) => {
			e.currentTarget.open || z();
		},
		children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Playback ", /* @__PURE__ */ (0, G.jsx)("small", { children: "Experiment" })] }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("label", {
					className: "route-custom-cursor__checkbox",
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "checkbox",
						checked: h,
						onChange: (e) => g(e.target.checked)
					}), "Show playback on my shared route"]
				}),
				/* @__PURE__ */ (0, G.jsx)(se, {
					playing: w,
					disabled: !E,
					repeat: _,
					onRepeatChange: ee,
					onPlayPause: () => {
						w ? R.current?.pause() : F.current ? F.current.play() : R.current?.play();
					},
					onRestart: () => {
						R.current?.restart(), F.current?.restart();
					}
				}),
				/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: E ? `One lap in ${Math.round(60 / k)} seconds. ${_ === "loop" ? "Loops until paused." : "Stops at the finish."}` : "Draw or import a route to play it."
				}),
				/* @__PURE__ */ (0, G.jsxs)("label", {
					className: "route-music__slider",
					children: [
						"Playback speed ",
						/* @__PURE__ */ (0, G.jsxs)("output", { children: [k, "×"] }),
						/* @__PURE__ */ (0, G.jsx)("input", {
							"aria-label": "Playback speed",
							type: "range",
							min: ".5",
							max: "16",
							step: ".5",
							value: k,
							onChange: (e) => A(Number(e.target.value))
						})
					]
				}),
				/* @__PURE__ */ (0, G.jsx)(oe, {
					onPlaying: be,
					fitPadding: u,
					points: e,
					getMap: r,
					splits: c,
					onControls: xe,
					onStart: () => {
						z(), t(null);
					}
				}),
				s && /* @__PURE__ */ (0, G.jsx)(Ge, {
					initialClip: d.music,
					onClipChange: b,
					onReady: Se,
					onPlaying: B
				}),
				s && P && /* @__PURE__ */ (0, G.jsxs)("div", {
					className: "route-music__settings",
					children: [
						/* @__PURE__ */ (0, G.jsxs)("div", {
							className: "route-music__row",
							children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Tempo (BPM)", /* @__PURE__ */ (0, G.jsx)("input", {
								type: "number",
								min: "40",
								max: "240",
								step: ".1",
								value: re,
								onChange: (e) => ae(e.target.value),
								onBlur: () => ae(String(ue))
							})] }), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: Ce,
								children: "Tap beat"
							})]
						}),
						/* @__PURE__ */ (0, G.jsxs)("label", {
							className: "route-music__slider",
							children: [
								"Camera pulse ",
								/* @__PURE__ */ (0, G.jsx)("output", { children: j === 0 ? "Off" : `${Math.round(j / .6 * 100)}%` }),
								/* @__PURE__ */ (0, G.jsx)("input", {
									"aria-label": "Camera pulse intensity",
									type: "range",
									min: "0",
									max: ".6",
									step: ".05",
									value: j,
									onChange: (e) => ce(Number(e.target.value))
								})
							]
						}),
						/* @__PURE__ */ (0, G.jsxs)("div", {
							className: "route-music__row",
							role: "group",
							"aria-label": "Adjust beat timing",
							children: [/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: () => we(-.025),
								children: "25 ms earlier"
							}), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: () => we(.025),
								children: "25 ms later"
							})]
						}),
						/* @__PURE__ */ (0, G.jsx)("p", {
							className: "control-hint",
							children: "Set the tempo, then tap on the beat to align it. Use the timing buttons to fine-tune. This follows your tempo, not automatic audio detection. Reduced motion disables camera movement; dragging pauses the preview."
						})
					]
				}),
				/* @__PURE__ */ (0, G.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, G.jsx)("legend", {
					className: "visually-hidden",
					children: "Moving route marker"
				}), /* @__PURE__ */ (0, G.jsx)("div", {
					className: "route-cursor-picker__choices",
					children: p.map((e) => /* @__PURE__ */ (0, G.jsxs)("label", { children: [
						/* @__PURE__ */ (0, G.jsx)("input", {
							type: "radio",
							name: "route-cursor",
							value: e.id,
							checked: Te === e.id,
							onChange: () => te(e.id)
						}),
						/* @__PURE__ */ (0, G.jsx)("span", {
							className: "route-cursor-picker__art",
							"aria-hidden": "true",
							dangerouslySetInnerHTML: { __html: O(e.id, !1) }
						}),
						/* @__PURE__ */ (0, G.jsx)("span", { children: e.label })
					] }, e.id))
				})] }),
				/* @__PURE__ */ (0, G.jsx)(Ct, { selected: Te }),
				/* @__PURE__ */ (0, G.jsxs)("small", {
					className: "control-hint",
					children: [
						"Animal artwork from ",
						/* @__PURE__ */ (0, G.jsx)("a", {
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
// web/mapper/circuit-selection.ts
function Tt(e, t) {
	let n = Le(e), r, i = Infinity;
	for (let e = 1; e < n.length; e++) {
		let a = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, o = it(a, ot(a, t));
		if (!o) continue;
		let s = et(t, o);
		s < i && (i = s, r = o);
	}
	if (!r || i > 30) return;
	let a = [], o = 0, s;
	for (let e = 1; e < n.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, i = et(t.coordinates[0], t.coordinates[1]), c = ot(t, r), l = it(t, c), u = et(r, l);
		u <= 10 ? (!s || u < s.distance) && (s = {
			metres: o + i * c,
			distance: u,
			coordinate: l
		}) : s &&= (a.push(s), void 0), s && et(r, t.coordinates[1]) > 10 && (a.push(s), s = void 0), o += i;
	}
	s && a.push(s);
	for (let e = 1; e < a.length; e++) {
		let t = a[e - 1], n = a[e];
		if (n.metres - t.metres >= 50 && et(t.coordinate, n.coordinate) <= 20) return [t.metres / o, n.metres / o];
	}
}
// web/mapper/upstream/editor/ColorPicker.tsx
var Et = Ie(), Dt = s(), Ot = [
	"#416c86",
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
function kt({ value: e, compact: t = !1, onChange: n, "aria-label": r = "Color" }) {
	let [i, a] = (0, W.useState)(!1), [o, s] = (0, W.useState)(e), [c, l] = (0, W.useState)({
		top: 0,
		left: 0
	}), u = (0, W.useRef)(null), d = (0, W.useRef)(null), f = (0, W.useRef)(null), p = (0, W.useRef)(""), m = (0, W.useId)(), h = /^#[0-9a-f]{6}$/i.test(o);
	(0, W.useEffect)(() => {
		s(e);
	}, [e]), (0, W.useEffect)(() => {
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
	return /* @__PURE__ */ (0, G.jsxs)("span", {
		className: `color-control${t ? " is-compact" : ""}`,
		children: [/* @__PURE__ */ (0, G.jsxs)("button", {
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
			children: [/* @__PURE__ */ (0, G.jsx)("span", {
				className: "color-chip",
				style: { background: e }
			}), /* @__PURE__ */ (0, G.jsx)("span", {
				className: "color-value",
				children: e.toUpperCase()
			})]
		}), i && (0, Dt.createPortal)(/* @__PURE__ */ (0, G.jsxs)("div", {
			ref: d,
			id: m,
			role: "dialog",
			"aria-label": `${r} picker`,
			className: "retki-color-popover",
			style: c,
			children: [
				/* @__PURE__ */ (0, G.jsxs)("div", {
					className: "color-popover-heading",
					children: [/* @__PURE__ */ (0, G.jsx)("span", { children: r }), /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": "Close color picker",
						onClick: () => {
							a(!1), u.current?.focus();
						},
						children: "×"
					})]
				}),
				/* @__PURE__ */ (0, G.jsx)("div", {
					className: "color-palette",
					"aria-label": "Preset colors",
					children: Ot.map((t) => /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": `Use ${t}`,
						"aria-pressed": e.toLowerCase() === t,
						style: { background: t },
						onClick: () => {
							n(t, p.current), a(!1), u.current?.focus({ preventScroll: !0 });
						}
					}, t))
				}),
				/* @__PURE__ */ (0, G.jsxs)("div", {
					className: "color-custom-row",
					children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Hex color", /* @__PURE__ */ (0, G.jsx)("input", {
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
					})] }), /* @__PURE__ */ (0, G.jsxs)("label", {
						className: "color-native",
						title: "Choose a custom color",
						children: [/* @__PURE__ */ (0, G.jsx)("span", { children: "Custom" }), /* @__PURE__ */ (0, G.jsx)("input", {
							type: "color",
							"aria-label": "Custom color",
							value: e,
							onChange: (e) => n(e.target.value, p.current)
						})]
					})]
				}),
				!h && /* @__PURE__ */ (0, G.jsx)("small", {
					role: "status",
					children: "Enter a six-digit hex color, such as #416c86."
				})
			]
		}), document.body)]
	});
}
// web/mapper/upstream/editor/DeleteButton.tsx
function At({ label: e, ...t }) {
	return /* @__PURE__ */ (0, G.jsx)("button", {
		...t,
		type: "button",
		className: "delete-icon-button",
		"aria-label": e,
		title: t.title ?? e,
		children: /* @__PURE__ */ (0, G.jsx)("svg", {
			width: "18",
			height: "18",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, G.jsx)("path", { d: "M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" })
		})
	});
}
// web/mapper/upstream/editor/AnnotationTypesEditor.tsx
function jt({ editor: e, route: t }) {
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
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "Section types" }), /* @__PURE__ */ (0, G.jsxs)("section", {
			className: "control-body",
			"aria-label": "Section types",
			children: [
				/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: "Edit section names and colors here. Choose a type when adding a section in the elevation profile."
				}),
				t.annotationTypes.map((t) => {
					let n = r.has(t.id);
					return /* @__PURE__ */ (0, G.jsxs)("div", {
						className: "annotation-type-row",
						children: [
							/* @__PURE__ */ (0, G.jsx)("input", {
								"aria-label": `${t.label} section type name`,
								defaultValue: t.label,
								onBlur: (n) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									label: n.target.value
								})
							}, `${t.id}:${t.label}`),
							/* @__PURE__ */ (0, G.jsx)(kt, {
								compact: !0,
								"aria-label": `${t.label} color`,
								value: t.color,
								onChange: (n, r) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									color: n
								}, { historyGroup: r })
							}),
							/* @__PURE__ */ (0, G.jsx)(At, {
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
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					onClick: i,
					children: "Add section type"
				})
			]
		})]
	});
}
// web/mapper/upstream/editor/SectionSettings.tsx
function Mt({ editor: e, route: t, section: n, scope: r, onScopeChange: i, onClose: a }) {
	let o = t.variants?.filter((e) => e.id === t.activeVariantId ? t.sections.some((e) => e.id === n.id) : e.sections?.some((e) => e.id === n.id)).map((e) => e.id) ?? [], s = t.annotationTypes.find((e) => e.id === n.annotationTypeId);
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "control-card",
		"aria-labelledby": "section-editor-heading",
		children: [
			/* @__PURE__ */ (0, G.jsx)("h3", {
				id: "section-editor-heading",
				children: "Selected section"
			}),
			o.length > 1 && /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Apply edits to", /* @__PURE__ */ (0, G.jsxs)("select", {
				value: r,
				onChange: (e) => i(e.target.value),
				children: [/* @__PURE__ */ (0, G.jsx)("option", {
					value: "active",
					children: "This route only"
				}), /* @__PURE__ */ (0, G.jsx)("option", {
					value: "linked",
					children: "All routes using this section"
				})]
			})] }),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, G.jsxs)("fieldset", {
				className: "section-route-scope",
				children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: "Applies to routes" }), t.variants?.map((r) => {
					let i = o.includes(r.id);
					return /* @__PURE__ */ (0, G.jsxs)("label", { children: [
						/* @__PURE__ */ (0, G.jsx)("input", {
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
						/* @__PURE__ */ (0, G.jsx)("span", {
							className: "variant-swatch",
							style: { background: r.color ?? "#64748b" }
						}),
						r.name
					] }, r.id);
				})]
			}),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section name", /* @__PURE__ */ (0, G.jsx)("input", {
				defaultValue: n.name ?? "",
				onBlur: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					name: t.target.value.trim() || null
				})
			}, `${n.id}:${n.name}`)] }),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, G.jsxs)("select", {
				value: n.annotationTypeId ?? "",
				onChange: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					annotationTypeId: t.target.value || null
				}),
				children: [/* @__PURE__ */ (0, G.jsx)("option", {
					value: "",
					children: "No type"
				}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
					value: e.id,
					children: e.label
				}, e.id))]
			})] }),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section color", /* @__PURE__ */ (0, G.jsx)(kt, {
				"aria-label": "Section color",
				value: n.style?.color ?? s?.color ?? t.style.color ?? "#2563eb",
				onChange: (t, i) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					style: { color: t }
				}, { historyGroup: i })
			})] }),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section width", /* @__PURE__ */ (0, G.jsx)("input", {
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
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section opacity", /* @__PURE__ */ (0, G.jsx)("input", {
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
			/* @__PURE__ */ (0, G.jsx)(At, {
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
// web/mapper/SectionManager.tsx
function Nt({ document: e, editor: t, selectedId: n, onSelect: r, onAdd: i, onClose: a }) {
	let o = (0, W.useRef)(null), [s, c] = (0, W.useState)("active"), l = e.sections.find((e) => e.id === n), u = st(e);
	(0, W.useEffect)(() => (o.current?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Manage sections\"]")?.focus();
		});
	}), []), (0, W.useEffect)(() => c("active"), [n]), (0, W.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && !window.document.querySelector(".retki-color-popover") && (e.preventDefault(), a());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [a]);
	let d = (e) => e === void 0 ? "?" : String(Number((e * u / 1e3).toFixed(2)));
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "retki-climb-inspector retki-section-manager",
		"aria-label": "Route sections",
		children: [
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: ["Sections ", /* @__PURE__ */ (0, G.jsx)("small", { children: e.sections.length })] }), /* @__PURE__ */ (0, G.jsx)("button", {
					ref: o,
					type: "button",
					"aria-label": "Close sections",
					onClick: a,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, G.jsx)("p", { children: "Select a section to edit its details. Add sections by selecting a distance range in the elevation profile." }),
			/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				className: "retki-section-add",
				disabled: u < 1,
				onClick: i,
				children: "Add section from profile"
			}),
			e.sections.length === 0 ? /* @__PURE__ */ (0, G.jsx)("p", { children: "No sections yet." }) : /* @__PURE__ */ (0, G.jsx)("ol", {
				"aria-label": "Saved sections",
				children: e.sections.map((t, i) => /* @__PURE__ */ (0, G.jsx)("li", { children: /* @__PURE__ */ (0, G.jsxs)("button", {
					type: "button",
					"aria-pressed": t.id === n,
					onClick: () => r(t.id),
					children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: [t.name || `Section ${i + 1}`, /* @__PURE__ */ (0, G.jsx)("small", { children: e.annotationTypes.find((e) => e.id === t.annotationTypeId)?.label || "No type" })] }), /* @__PURE__ */ (0, G.jsxs)("span", { children: [
						d(I(e, t.start)),
						"–",
						d(I(e, t.end)),
						" km"
					] })]
				}) }, t.id))
			}),
			l && /* @__PURE__ */ (0, G.jsx)(Mt, {
				editor: t,
				route: e,
				section: l,
				scope: s,
				onScopeChange: c,
				onClose: () => r(void 0)
			}, l.id),
			/* @__PURE__ */ (0, G.jsx)(jt, {
				editor: t,
				route: e
			})
		]
	});
}
// web/mapper/DraftRecoveryPrompt.tsx
function Pt({ name: e, error: t, onChoose: n, stale: r = !1 }) {
	let i = (0, W.useRef)(null);
	return (0, W.useEffect)(() => {
		let e = i.current;
		return e?.showModal(), () => e?.close();
	}, []), /* @__PURE__ */ (0, G.jsxs)("dialog", {
		ref: i,
		className: "retki-draft-recovery",
		"aria-labelledby": "draft-recovery-title",
		"aria-describedby": "draft-recovery-description",
		onCancel: (e) => e.preventDefault(),
		children: [
			/* @__PURE__ */ (0, G.jsx)("h2", {
				id: "draft-recovery-title",
				children: r ? "Saved route has changed" : "Unfinished route found"
			}),
			/* @__PURE__ */ (0, G.jsx)("p", {
				id: "draft-recovery-description",
				children: r ? "There are local edits based on an older saved version. Restore them to export or save as a new route; the latest saved route will stay untouched." : /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					"You have an unfinished route on this device",
					e && e !== "Untitled route" ? `: ${e}` : "",
					". Restore it, or discard the draft and start with an empty map."
				] })
			}),
			t && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: t
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				autoFocus: !0,
				onClick: () => n(!0),
				children: "Restore draft"
			}), /* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				onClick: () => n(!1),
				children: r ? "Use latest saved route" : "Start fresh"
			})] })
		]
	});
}
// web/mapper/NewRouteDialog.tsx
function Ft({ onCancel: e, onConfirm: t }) {
	let n = (0, W.useRef)(null);
	return (0, W.useLayoutEffect)(() => {
		let e = n.current;
		return e?.showModal(), () => e?.close();
	}, []), /* @__PURE__ */ (0, G.jsxs)("dialog", {
		ref: n,
		className: "retki-new-route-dialog",
		"aria-labelledby": "new-route-title",
		"aria-describedby": "new-route-description",
		onCancel: (t) => {
			t.preventDefault(), e();
		},
		children: [
			/* @__PURE__ */ (0, G.jsx)("h2", {
				id: "new-route-title",
				children: "Start a new route?"
			}),
			/* @__PURE__ */ (0, G.jsx)("p", {
				id: "new-route-description",
				children: "Your unsaved changes will be discarded."
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-new-route-dialog__actions",
				children: [/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					autoFocus: !0,
					onClick: e,
					children: "Keep editing"
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					className: "retki-new-route-dialog__confirm",
					onClick: t,
					children: "Discard and start new"
				})]
			})
		]
	});
}
// web/mapper/ProfileSectionEditor.tsx
var It = (e) => String(Number((e / 1e3).toFixed(3)));
function Lt(e) {
	return e.segments.reduce((e, t) => e + at(t.geometry), 0);
}
function Rt({ analysis: e, document: t, editor: n, range: r, getMap: i, onRangeChange: a, onClose: o, onAdded: s, purpose: c = "section", circuitId: l, pickingCircuit: u = !1, circuitPickError: d = "", onPickCircuit: f }) {
	(0, W.useEffect)(() => (c !== "circuit" && window.document.querySelector(".retki-range-editor input")?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Select section\"]")?.focus();
		});
	}), []);
	let p = Lt(t), [m, h] = (0, W.useState)(It(r[0] * p)), [g, _] = (0, W.useState)(It(r[1] * p)), [v, ee] = (0, W.useState)(t.annotationTypes[0]?.id ?? ""), y = V(t).find((e) => e.id === l), [b, x] = (0, W.useState)(y?.name || ""), [S, te] = (0, W.useState)(String(y?.laps || 2)), [ne, C] = (0, W.useState)("");
	(0, W.useEffect)(() => {
		h(It(r[0] * p)), _(It(r[1] * p)), C("");
	}, [r, p]);
	let w = Number(m) * 1e3, T = Number(g) * 1e3, E = m.trim() !== "" && g.trim() !== "" && Number.isFinite(w) && Number.isFinite(T) && w >= 0 && T > w && T <= p + .5 && T - w >= 1, D = E ? e?.range(w, Math.min(T, p)) : null, O = E ? de(t, w / p) : void 0, k = E ? de(t, Math.min(T, p) / p) : void 0;
	(0, W.useEffect)(() => {
		a(E && !u ? w / p : null, E && !u ? Math.min(T, p) / p : null);
	}, [
		m,
		g,
		p,
		E,
		u
	]), (0, W.useEffect)(() => {
		let e = i();
		if (!e) return;
		let n = [];
		if (O && k && !u) {
			let e = t.segments.findIndex((e) => e.id === O.segmentId), r = t.segments.findIndex((e) => e.id === k.segmentId);
			for (let i = e; i <= r; i++) {
				let a = nt(t.segments[i].geometry, i === e ? O.offset : 0, i === r ? k.offset : 1);
				for (let e of a.coordinates) n.push([e.longitude, e.latitude]);
			}
		}
		let r = He(e, "retki-profile-selection");
		return r.show(n, "#0f766e"), () => r.destroy();
	}, [
		t.segments,
		m,
		g,
		u
	]), (0, W.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && (e.preventDefault(), o());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [o]);
	let A = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["From (km)", /* @__PURE__ */ (0, G.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: m,
		onChange: (e) => {
			h(e.target.value), C("");
		},
		onBlur: () => {
			m.trim() !== "" && Number.isFinite(w) && h(It(w));
		}
	})] }), /* @__PURE__ */ (0, G.jsxs)("label", { children: ["To (km)", /* @__PURE__ */ (0, G.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: g,
		onChange: (e) => {
			_(e.target.value), C("");
		},
		onBlur: () => {
			g.trim() !== "" && Number.isFinite(T) && _(It(T));
		}
	})] })] });
	return /* @__PURE__ */ (0, G.jsxs)("form", {
		className: "retki-range-editor",
		"aria-label": c === "circuit" ? "Circuit range editor" : "Elevation section editor",
		onSubmit: (e) => {
			if (e.preventDefault(), !E || !O || !k) C(`Choose at least 1 metre, within 0–${It(p)} km.`);
			else if (c === "circuit") {
				let e = {
					id: l || crypto.randomUUID(),
					name: b.trim() || y?.name || `Circuit ${V(t).length + 1}`,
					start: O,
					end: k,
					laps: Number(S)
				}, r = l ? V(t).map((t) => t.id === l ? e : t) : [...V(t), e];
				try {
					z({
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
					C(e.message);
					return;
				}
				B(n, t, r), s();
			} else v && !t.annotationTypes.some((e) => e.id === v) ? C("Choose an available section type.") : (n.execute({
				type: "section.addRange",
				start: O,
				end: k,
				annotationTypeId: v || void 0,
				name: b.trim() || t.annotationTypes.find((e) => e.id === v)?.label || "Route section"
			}), s());
		},
		children: [
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, G.jsx)("span", { children: c === "circuit" ? "Repeat a circuit" : "Add a route section" }), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Cancel section selection",
					onClick: o,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, G.jsx)("p", { children: c === "circuit" ? u ? "Click the point where your route enters and leaves the loop. We’ll select the lap for you." : "The highlighted loop is one lap. Choose the total number of laps; the ride to and from the loop happens once." : "Drag across the elevation profile or enter a distance range." }),
			c === "circuit" && /* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				"aria-pressed": u,
				onClick: f,
				children: u ? "Waiting for a map click…" : "Choose a different loop on map"
			}),
			d && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: d
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-range-fields",
				children: [
					c !== "circuit" && A,
					c === "circuit" ? /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Circuit total laps", /* @__PURE__ */ (0, G.jsx)("input", {
						"aria-label": "Circuit total laps",
						type: "number",
						min: "2",
						max: "50",
						value: S,
						onChange: (e) => te(e.target.value)
					})] }) : /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, G.jsxs)("select", {
						value: v,
						onChange: (e) => ee(e.target.value),
						children: [/* @__PURE__ */ (0, G.jsx)("option", {
							value: "",
							children: "No type"
						}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Name (optional)", /* @__PURE__ */ (0, G.jsx)("input", {
						value: b,
						maxLength: c === "circuit" ? 80 : 120,
						onChange: (e) => x(e.target.value)
					})] })
				]
			}),
			c === "circuit" && !u && /* @__PURE__ */ (0, G.jsxs)("details", {
				className: "retki-circuit-adjust",
				children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "Adjust lap distances" }), /* @__PURE__ */ (0, G.jsx)("div", {
					className: "retki-range-fields",
					children: A
				})]
			}),
			E && !u && /* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-range-stats",
				"aria-label": "Selected range statistics",
				children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: [
					String(Number(((T - w) / 1e3).toFixed(3))),
					" km ",
					/* @__PURE__ */ (0, G.jsx)("small", { children: c === "circuit" ? "One lap" : "Distance" })
				] }), D ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						"↑ ",
						Math.round(D.ascentM),
						" m ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Ascent" })
					] }),
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						"↓ ",
						Math.round(D.descentM),
						" m ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Descent" })
					] }),
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						D.grade >= 0 ? "+" : "",
						D.grade.toFixed(1),
						"% ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Average grade" })
					] })
				] }) : /* @__PURE__ */ (0, G.jsx)("span", {
					className: "retki-range-no-height",
					children: "Elevation unavailable for this range."
				})]
			}),
			ne && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: ne
			}),
			/* @__PURE__ */ (0, G.jsx)("button", {
				className: "retki-range-add",
				type: "submit",
				disabled: c === "circuit" && u,
				children: c === "circuit" ? l ? "Update circuit" : "Add circuit" : "Add section"
			})
		]
	});
}
// web/mapper/GradientPreview.tsx
function zt({ analysis: e, start: t, end: n }) {
	let r = Array.from({ length: 49 }, (r, i) => e.at(t + (n - t) * i / 48)), i = Math.min(...r.map((e) => e.elevation)), a = Math.max(10, Math.max(...r.map((e) => e.elevation)) - i), o = (e) => 52 - (e - i) / a * 44, s = r.map((e, t) => `${t ? "L" : "M"}${t / 48 * 280},${o(e.elevation)}`).join(" ");
	return /* @__PURE__ */ (0, G.jsxs)("svg", {
		className: "retki-climb-profile",
		viewBox: "0 0 280 60",
		preserveAspectRatio: "none",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, G.jsx)("path", {
			d: `${s} L280,60 L0,60 Z`,
			fill: "currentColor",
			opacity: ".06"
		}), r.slice(1).map((t, n) => {
			let i = r[n], a = e.gradeAt((i.distance + t.distance) / 2) ?? 0;
			return /* @__PURE__ */ (0, G.jsx)("path", {
				d: `M${n / 48 * 280},${o(i.elevation)} L${(n + 1) / 48 * 280},${o(t.elevation)}`,
				stroke: F[P(a)].color,
				strokeWidth: "2.5",
				fill: "none",
				vectorEffect: "non-scaling-stroke"
			}, n);
		})]
	});
}
// web/mapper/ElevationInspector.tsx
function Bt({ analysis: t, kind: n, getMap: r, onInspect: i, onClose: a, showRanges: o, onToggleMapRanges: s }) {
	let c = t[n], l = "Descents", d = "Descent", f = "#2563eb";
	n === "climbs" && (l = "Climbs", d = "Climb", f = "#ea580c"), n === "steepDrops" && (l = "Steep drops", d = "Steep drop", f = "#b45309");
	let p = l.toLowerCase(), m = (0, W.useRef)(null), [h, g] = (0, W.useState)(!1);
	(0, W.useEffect)(() => {
		if (m.current) return e(m.current, ".retki-range-heading", () => r()?.getContainer().getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight - 120));
	}, []);
	let [_, v] = (0, W.useState)(null);
	return (0, W.useEffect)(() => (document.querySelector(`[aria-label="Close ${p}"]`)?.focus(), () => {
		requestAnimationFrame(() => {
			document.activeElement === document.body && document.querySelector(`[aria-label^="Inspect ${p} ("]`)?.focus();
		});
	}), [n]), (0, W.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), a());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [a]), (0, W.useEffect)(() => {
		let e = r(), i = _ === null ? void 0 : c[_];
		if (!e || !i) return;
		let a = He(e, `retki-${n}-selection`);
		return a.show(u(t, i.startM, i.endM), f), () => a.destroy();
	}, [
		t,
		_,
		n
	]), /* @__PURE__ */ (0, G.jsxs)("section", {
		ref: m,
		"data-minimized": h,
		className: "retki-climb-inspector",
		"aria-label": `Route ${p}`,
		children: [/* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-range-heading",
			tabIndex: 0,
			"aria-label": `Move ${p} panel with arrow keys`,
			children: [
				/* @__PURE__ */ (0, G.jsxs)("span", { children: [
					l,
					" ",
					/* @__PURE__ */ (0, G.jsx)("small", { children: c.length })
				] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": h ? `Expand ${p}` : `Minimize ${p}`,
					"aria-expanded": !h,
					onClick: () => g(!h),
					children: h ? "＋" : "−"
				}),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": `Close ${p}`,
					onClick: a,
					children: "×"
				})
			]
		}), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-climb-body",
			hidden: h,
			children: [
				n !== "steepDrops" && /* @__PURE__ */ (0, G.jsxs)("label", {
					className: "retki-climb-toggle",
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "checkbox",
						checked: o,
						onChange: s
					}), `Show ${n} on map`]
				}),
				n === "steepDrops" && /* @__PURE__ */ (0, G.jsx)("p", { children: "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile." }),
				c.length === 0 ? /* @__PURE__ */ (0, G.jsx)("p", { children: `No ${p} meet these minimums.` }) : /* @__PURE__ */ (0, G.jsx)("ol", { children: c.slice(0, 20).map((e, r) => /* @__PURE__ */ (0, G.jsx)("li", { children: /* @__PURE__ */ (0, G.jsxs)("button", {
					type: "button",
					className: "retki-climb-option",
					"aria-pressed": _ === r,
					onClick: () => {
						v(r), i(e.startM, e.endM);
					},
					children: [/* @__PURE__ */ (0, G.jsxs)("span", {
						className: "retki-climb-summary",
						children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: [
							d,
							" ",
							r + 1,
							/* @__PURE__ */ (0, G.jsxs)("small", { children: [
								Number((e.startM / 1e3).toFixed(1)),
								"–",
								Number((e.endM / 1e3).toFixed(1)),
								" km"
							] })
						] }), /* @__PURE__ */ (0, G.jsxs)("span", { children: [
							Number((e.distanceM / 1e3).toFixed(2)),
							" km · ",
							Math.round(n === "climbs" ? e.gainM : e.lossM),
							" m ",
							n === "climbs" ? "rise" : "drop",
							/* @__PURE__ */ (0, G.jsxs)("small", { children: [
								Number(e.grade.toFixed(1)),
								"% average · ~",
								Number(e.maxGrade.toFixed(1)),
								"% ",
								n === "climbs" ? "max" : "steepest"
							] })
						] })]
					}), /* @__PURE__ */ (0, G.jsx)(zt, {
						analysis: t,
						start: e.startM,
						end: e.endM
					})]
				}) }, r)) }),
				c.length > 20 && /* @__PURE__ */ (0, G.jsx)("p", { children: `Showing the first 20 ${p}.` })
			]
		})]
	});
}
// web/mapper/routing-activity.ts
var Vt = 0, Ht = /* @__PURE__ */ new Set(), Ut = () => Ht.forEach((e) => e());
async function Wt(e) {
	Vt++, Ut();
	try {
		return await e;
	} finally {
		Vt--, Ut();
	}
}
var Gt = (e) => (Ht.add(e), () => {
	Ht.delete(e);
});
function Kt(e = 150) {
	let t = (0, W.useSyncExternalStore)(Gt, () => Vt > 0, () => !1), [n, r] = (0, W.useState)(!1);
	return (0, W.useEffect)(() => {
		if (!t) {
			r(!1);
			return;
		}
		let n = window.setTimeout(() => r(!0), e);
		return () => window.clearTimeout(n);
	}, [t, e]), n;
}
// web/mapper/upstream/editor/MapTools.tsx
var qt = {
	undo: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "M4 9h10a6 6 0 0 1 0 12h-3" })] }),
	redo: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "m15 14 5-5-5-5" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "M20 9H10a6 6 0 0 0 0 12h3" })] }),
	reverse: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M7 4 3 8l4 4" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M3 8h14" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "m17 20 4-4-4-4" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M21 16H7" })
	] }),
	loop: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M17 2l4 4-4 4" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M3 11V9a3 3 0 0 1 3-3h15" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "m7 22-4-4 4-4" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M21 13v2a3 3 0 0 1-3 3H3" })
	] }),
	fit: /* @__PURE__ */ (0, G.jsx)(G.Fragment, { children: /* @__PURE__ */ (0, G.jsx)("path", { d: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" }) }),
	points: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("circle", {
			cx: "6",
			cy: "17",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, G.jsx)("circle", {
			cx: "18",
			cy: "7",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M8 15.5 16 8.5" })
	] }),
	clear: /* @__PURE__ */ (0, G.jsx)(G.Fragment, { children: /* @__PURE__ */ (0, G.jsx)("path", { d: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" }) }),
	layers: /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "m12 3 9 5-9 5-9-5 9-5Z" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "m3 13 9 5 9-5" })] })
};
function Jt({ name: e }) {
	return /* @__PURE__ */ (0, G.jsx)("svg", {
		className: "retki-tool-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: qt[e]
	});
}
function Yt({ icon: e, label: t, onClick: n, disabled: r, pressed: i, danger: a }) {
	return /* @__PURE__ */ (0, G.jsx)("button", {
		type: "button",
		className: a ? "retki-tool retki-tool--danger" : "retki-tool",
		"aria-label": t,
		title: t,
		disabled: r,
		"aria-pressed": i,
		onClick: n,
		children: /* @__PURE__ */ (0, G.jsx)(Jt, { name: e })
	});
}
function Xt({ route: e, editor: t, distanceKm: n, climbingM: r, pointsVisible: i, onTogglePoints: a, onToggleLoop: o, onClear: s, onFit: c, mapSettings: l }) {
	let u = (0, W.useRef)(null), [d, f] = (0, W.useState)(!1), [p, m] = (0, W.useState)(!1), h = !!e.geometryLocked, g = e.segments.length > 0, _ = Kt();
	return (0, W.useEffect)(() => {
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
	}, [d]), (0, W.useEffect)(() => {
		if (!p) return;
		let e = window.setTimeout(() => m(!1), 4e3);
		return () => window.clearTimeout(e);
	}, [p]), /* @__PURE__ */ (0, G.jsxs)("div", {
		ref: u,
		className: "retki-map-tools",
		"aria-label": "Map tools",
		"data-expanded": d,
		children: [
			_ ? /* @__PURE__ */ (0, G.jsxs)("p", {
				className: "retki-map-tools__stats retki-map-tools__stats--routing",
				role: "status",
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: "retki-routing-spinner",
					"aria-hidden": "true"
				}), "Routing…"]
			}) : g && /* @__PURE__ */ (0, G.jsxs)("p", {
				className: "retki-map-tools__stats",
				"aria-label": "Route summary",
				children: [/* @__PURE__ */ (0, G.jsxs)("strong", { children: [n.toFixed(1), " km"] }), r != null && /* @__PURE__ */ (0, G.jsxs)("span", { children: [
					"↑ ",
					Math.round(r),
					" m"
				] })]
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-map-tools__group",
				role: "toolbar",
				"aria-label": "Route tools",
				children: [
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "undo",
						label: "Undo (⌘Z)",
						disabled: !t.canUndo,
						onClick: () => t.undo()
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "redo",
						label: "Redo (⇧⌘Z)",
						disabled: !t.canRedo,
						onClick: () => t.redo()
					}),
					/* @__PURE__ */ (0, G.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "reverse",
						label: "Reverse direction",
						disabled: h || e.waypoints.length < 2,
						onClick: () => t.execute({ type: "route.reverse" })
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "loop",
						label: e.closed ? "Open loop" : "Close loop",
						pressed: e.closed,
						disabled: h || !e.closed && e.waypoints.length < 2,
						onClick: o
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "fit",
						label: "Fit route to screen",
						disabled: e.waypoints.length === 0,
						onClick: c
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "points",
						label: i ? "Hide map markers" : "Show map markers",
						pressed: !i,
						onClick: a
					}),
					/* @__PURE__ */ (0, G.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, G.jsx)(Yt, {
						icon: "clear",
						danger: p,
						label: p ? "Click again to clear the route" : "Clear route",
						disabled: !Zt(e),
						onClick: () => {
							p ? (m(!1), s()) : m(!0);
						}
					})
				]
			}),
			/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				className: "retki-tool retki-tool--menu",
				"data-tool-trigger": "map",
				"aria-label": "Map settings",
				title: "Map settings",
				"aria-expanded": d,
				"aria-controls": "map-settings-panel",
				onClick: () => f((e) => !e),
				children: /* @__PURE__ */ (0, G.jsx)(Jt, { name: "layers" })
			}),
			/* @__PURE__ */ (0, G.jsx)("section", {
				id: "map-settings-panel",
				className: "retki-map-tools__body",
				"aria-label": "Map settings",
				hidden: !d,
				children: l
			}),
			p && /* @__PURE__ */ (0, G.jsx)("p", {
				className: "retki-map-tools__confirm",
				role: "status",
				children: "Click the bin again to clear the route."
			})
		]
	});
}
function Zt(e) {
	return e.waypoints.length > 0 || e.segments.length > 0 || e.sections.length > 0 || e.markers.length > 0;
}
// web/mapper/upstream/editor/route-context-actions.ts
function Qt(e) {
	let { route: t, routeAction: n, editor: r, planner: i, branch: a, onEditSection: o, setRouteAction: s, extendRouteAt: c, addWaypointAt: l, applyRouteAction: u, removeWaypoint: d } = e, { branchDraft: f, setBranchDraft: p, startBranch: m, finishBranch: h, startBranchFromSegment: g, finishBranchAtSegment: _ } = a;
	if (!n) return [];
	let v = n.target, ee = v.kind === "section" ? y(t, n.coordinate) : void 0, b = t.segments.find((e) => e.id === (v.kind === "segment" ? v.segmentId : ee?.segmentId)), x = b ? it(b.geometry, ot(b.geometry, n.coordinate)) ?? n.coordinate : n.coordinate, S = !t.closed && t.waypoints.length > 1 ? [{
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
			let e = y(t, a.coordinate);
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
function $t(e, t) {
	let n = t?.target;
	if (n?.kind === "waypoint") {
		let t = e.waypoints.findIndex(({ id: e }) => e === n.waypointId);
		return t === 0 ? "Route start" : t === e.waypoints.length - 1 ? "Route finish" : `Waypoint ${t + 1}`;
	}
	if (n?.kind === "marker") return e.markers.find(({ id: e }) => e === n.markerId)?.label ?? "Marker";
	if (n?.kind === "section") return e.sections.find(({ id: e }) => e === n.sectionId)?.name ?? "Route section";
}
// web/mapper/upstream/editor/route-overlays.ts
function en(e, { compareVariants: t, branchDraft: n, surfaceFacts: r }) {
	let i = t ? (e.variants ?? []).flatMap((t) => t.id === e.activeVariantId ? [] : rt(t, e.variantNetwork).map((e, n) => ({
		id: `variant:${t.id}:${n}`,
		geometry: e,
		style: t.style ?? { color: t.color },
		label: n === 0 ? Ke(t.name) : ""
	}))) : [], a = e.variants?.find(({ id: t }) => t === e.activeVariantId), o = new Set(a?.branchAssignments?.map(({ branchId: e }) => e)), s = t && a ? (e.variantNetwork?.branches ?? []).flatMap((t) => {
		let n = a.waypointIds?.indexOf(t.startWaypointId) ?? -1, r = a.waypointIds?.indexOf(t.endWaypointId) ?? -1;
		if (o.has(t.id) || n === -1 || r <= n) return [];
		let i = e.variants?.find(({ id: e }) => e === t.id);
		return rt(t, e.variantNetwork).map((e, n) => ({
			id: `branch:${t.id}:${n}`,
			geometry: e,
			style: i?.style ?? { color: i?.color ?? "#f59e0b" },
			label: n === 0 ? `Use ${Ke(t.name)}` : ""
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
	}] : [], u = ae(e, r ?? []);
	return [
		...i,
		...s,
		...l,
		...u
	];
}
// web/mapper/CircuitLaps.tsx
function tn({ route: e, editor: t, onSelect: n }) {
	let r = Ae(e), i = V(e), [a, o] = (0, W.useState)(String(r)), [s, c] = (0, W.useState)(""), [l, u] = (0, W.useState)(!1);
	if ((0, W.useEffect)(() => {
		o(String(r)), c("");
	}, [r, e.activeVariantId]), e.waypoints.length < 2) return null;
	let d = e.segments.reduce((e, t) => e + t.geometry.coordinates.length, 0), f = Math.min(50, Math.floor(ve / Math.max(1, d)));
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
	let m = we(e), h = Ue(e);
	return !l && r <= 1 && !i.length ? /* @__PURE__ */ (0, G.jsxs)("div", {
		className: "circuit-laps circuit-laps--intro",
		children: [/* @__PURE__ */ (0, G.jsx)("p", {
			className: "control-hint",
			children: "For crits and loop races. Repeat a lap and distance, climbing, elevation and GPX count every lap."
		}), /* @__PURE__ */ (0, G.jsx)("button", {
			type: "button",
			onClick: () => u(!0),
			children: "Set up laps"
		})]
	}) : /* @__PURE__ */ (0, G.jsxs)("fieldset", {
		className: "circuit-laps",
		children: [
			/* @__PURE__ */ (0, G.jsx)("legend", {
				className: "visually-hidden",
				children: "Laps"
			}),
			i.length > 0 && /* @__PURE__ */ (0, G.jsx)("ol", {
				className: "circuit-repeat-list",
				children: i.map((r, i) => /* @__PURE__ */ (0, G.jsx)(nn, {
					section: r,
					index: i,
					route: e,
					editor: t,
					onEdit: () => n(r.id)
				}, r.id))
			}),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Laps of the whole loop", /* @__PURE__ */ (0, G.jsx)("input", {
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
			/* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: i.length ? `Circuit repeats included · ${Number((m.distance / 1e3).toFixed(1))} km total.` : e.closed ? `${r} ${r === 1 ? "lap" : "laps"} of the whole route · ${Number((m.distance / 1e3).toFixed(1))} km total.` : "Close the loop (Route tools › Close loop) to ride it more than once."
			}),
			(s || h) && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: s || h
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "circuit-laps__part",
				children: [/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: "Ride in, repeat one loop, then ride out: draw one full lap, then pick where it starts and ends."
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					disabled: r > 1 || i.length >= 8 || !e.segments.length,
					onClick: () => n(),
					children: "Repeat part of the route"
				})]
			})
		]
	});
}
function nn({ section: e, index: t, route: n, editor: r, onEdit: i }) {
	let [a, o] = (0, W.useState)(String(e.laps)), [s, c] = (0, W.useState)("");
	(0, W.useEffect)(() => {
		o(String(e.laps)), c("");
	}, [e.laps]);
	let l = Be(n).find((t) => t.id === e.id), u = I(n, e.start), d = I(n, e.end), f = e.name || `Circuit ${t + 1}`;
	function p() {
		let t = Number(a);
		!Number.isInteger(t) || t < 2 || t > 50 ? c("Use 2–50 total laps.") : (c(""), t !== e.laps && B(r, n, V(n).map((n) => n.id === e.id ? {
			...n,
			laps: t
		} : n)));
	}
	return /* @__PURE__ */ (0, G.jsxs)("li", { children: [
		/* @__PURE__ */ (0, G.jsxs)("div", {
			className: "circuit-repeat-heading",
			children: [/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				onClick: i,
				children: f
			}), /* @__PURE__ */ (0, G.jsx)(At, {
				label: `Remove ${f}`,
				onClick: () => B(r, n, V(n).filter((t) => t.id !== e.id))
			})]
		}),
		/* @__PURE__ */ (0, G.jsxs)("label", { children: [
			f,
			" total laps",
			/* @__PURE__ */ (0, G.jsx)("input", {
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
		/* @__PURE__ */ (0, G.jsx)("small", { children: u === void 0 || d === void 0 ? "Select the circuit again after changing its route points." : l ? `${Fe(l.distanceMeters)} per lap × ${e.laps} laps = ${Fe(l.distanceMeters * e.laps)}. Select the name to adjust.` : `${Number((u * st(n) / 1e3).toFixed(2))}–${Number((d * st(n) / 1e3).toFixed(2))} km` }),
		s && /* @__PURE__ */ (0, G.jsx)("p", {
			role: "alert",
			children: s
		})
	] });
}
// web/mapper/upstream/error-message.ts
function rn(e, t) {
	return e instanceof Error ? e.message : t ?? String(e);
}
// web/mapper/upstream/editor/useRouteBranch.ts
var an = [
	"#2563eb",
	"#f97316",
	"#8b5cf6",
	"#059669",
	"#e11d48"
];
function on({ editor: e, route: t, routingProvider: n, onStart: r, onMenuClose: i }) {
	let [a, s] = (0, W.useState)(), c = (0, W.useRef)(void 0);
	(0, W.useEffect)(() => () => c.current?.abort(), []), (0, W.useEffect)(() => {
		a && t.activeVariantId !== a.sourceVariantId && (c.current?.abort(), s(void 0));
	}, [a, t.activeVariantId]);
	function l(t) {
		let n = e.document;
		n.activeVariantId || (n = e.execute({
			type: "variant.add",
			name: e.document.name.trim() || "Main route",
			color: an[0]
		}));
		let a = n.activeVariantId;
		a && (r(), s({
			sourceVariantId: a,
			startWaypointId: t,
			via: [],
			status: "drawing"
		}), i());
	}
	function u(t, n) {
		let r = new Set(e.document.waypoints.map(({ id: e }) => e)), i = e.execute({
			type: "waypoint.insert",
			segmentId: t,
			coordinate: n,
			name: `Waypoint ${e.document.waypoints.length + 1}`
		}).waypoints.find(({ id: e }) => !r.has(e));
		i && l(i.id);
	}
	function d(t, n) {
		let r = a;
		if (!r || r.status === "routing") return;
		let o = e.document, c = o.waypoints.findIndex(({ id: e }) => e === r.startWaypointId), l = o.segments.findIndex(({ id: e }) => e === t);
		if (c === -1 || l < c) {
			s({
				...r,
				error: "Choose a rejoin point later in the route."
			}), i();
			return;
		}
		let u = new Set(o.waypoints.map(({ id: e }) => e)), d = e.execute({
			type: "waypoint.insert",
			segmentId: t,
			coordinate: n,
			name: `Waypoint ${o.waypoints.length + 1}`
		}).waypoints.find(({ id: e }) => !u.has(e));
		d && f(d.id);
	}
	async function f(t) {
		let r = a, l = e.document;
		if (!r || r.status === "routing" || l.activeVariantId !== r.sourceVariantId) return;
		let u = l.waypoints.findIndex(({ id: e }) => e === r.startWaypointId), d = l.waypoints.findIndex(({ id: e }) => e === t);
		if (u === -1 || d <= u) {
			s({
				...r,
				error: "Choose a waypoint later in the route."
			}), i();
			return;
		}
		let f = l.waypoints[u], p = l.waypoints[d];
		if (!f || !p) return;
		c.current?.abort();
		let m = new AbortController();
		c.current = m, s({
			...r,
			status: "routing",
			error: void 0
		}), i();
		try {
			let i = await n.route({ waypoints: [
				f.coordinate,
				...r.via,
				p.coordinate
			] }, { signal: m.signal });
			if (m.signal.aborted) return;
			let a = i.routes[0];
			if (!a) throw Error(`${n.id} returned no branch route.`);
			let c = l.variants ?? [];
			e.execute({
				type: "variant.branch.add",
				sourceVariantId: r.sourceVariantId,
				name: o("Alternate path", c),
				color: an[c.length % an.length],
				startWaypointId: r.startWaypointId,
				endWaypointId: t,
				via: r.via,
				legs: a.legs,
				providerId: n.id
			}), s(void 0);
		} catch (e) {
			if (m.signal.aborted) return;
			s({
				...r,
				status: "drawing",
				error: rn(e)
			});
		} finally {
			c.current === m && (c.current = void 0);
		}
	}
	function p() {
		c.current?.abort(), s(void 0);
	}
	return {
		branchDraft: a,
		setBranchDraft: s,
		startBranch: l,
		startBranchFromSegment: u,
		finishBranchAtSegment: d,
		finishBranch: f,
		cancelBranch: p
	};
}
// web/mapper/upstream/packages/renderer/src/context-actions.ts
var sn = class {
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
}, cn = class {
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
}, ln = /* @__PURE__ */ RegExp("^[:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
function un(e, t) {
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
var dn = function(e) {
	return ln.exec(e) != null;
};
function fn(e) {
	return e !== void 0;
}
var pn = [
	"hasOwnProperty",
	"toString",
	"valueOf",
	"__defineGetter__",
	"__defineSetter__",
	"__lookupGetter__",
	"__lookupSetter__"
], mn = [
	"__proto__",
	"constructor",
	"prototype"
], hn = {
	allowBooleanAttributes: !1,
	unpairedTags: []
};
function gn(e, t) {
	t = Object.assign({}, hn, t);
	let n = [], r = !1, i = !1;
	e[0] === "﻿" && (e = e.substr(1));
	for (let a = 0; a < e.length; a++) if (e[a] === "<" && e[a + 1] === "?") {
		if (a += 2, a = vn(e, a), a.err) return a;
	} else if (e[a] === "<") {
		let o = a;
		if (a++, e[a] === "!") {
			a = yn(e, a);
			continue;
		}
		{
			let s = !1;
			e[a] === "/" && (s = !0, a++);
			let c = "";
			for (; a < e.length && e[a] !== ">" && e[a] !== " " && e[a] !== "	" && e[a] !== "\n" && e[a] !== "\r"; a++) c += e[a];
			if (c = c.trim(), c[c.length - 1] === "/" && (c = c.substring(0, c.length - 1), a--), !On(c)) {
				let t;
				return t = c.trim().length === 0 ? "Invalid space after '<'." : "Tag '" + c + "' is an invalid name.", K("InvalidTag", t, q(e, a));
			}
			let l = Sn(e, a);
			if (l === !1) return K("InvalidAttr", "Attributes for '" + c + "' have open quote.", q(e, a));
			let u = l.value;
			if (a = l.index, u[u.length - 1] === "/") {
				let n = a - u.length;
				u = u.substring(0, u.length - 1);
				let i = wn(u, t);
				if (i === !0) r = !0;
				else return K(i.err.code, i.err.msg, q(e, n + i.err.line));
			} else if (s) {
				if (!l.tagClosed) return K("InvalidTag", "Closing tag '" + c + "' doesn't have proper closing.", q(e, a));
				if (u.trim().length > 0) return K("InvalidTag", "Closing tag '" + c + "' can't have attributes or invalid starting.", q(e, o));
				if (n.length === 0) return K("InvalidTag", "Closing tag '" + c + "' has not been opened.", q(e, o));
				{
					let t = n.pop();
					if (c !== t.tagName) {
						let n = q(e, t.tagStartPos);
						return K("InvalidTag", "Expected closing tag '" + t.tagName + "' (opened in line " + n.line + ", col " + n.col + ") instead of closing tag '" + c + "'.", q(e, o));
					}
					n.length == 0 && (i = !0);
				}
			} else {
				let s = wn(u, t);
				if (s !== !0) return K(s.err.code, s.err.msg, q(e, a - u.length + s.err.line));
				if (i === !0) return K("InvalidXml", "Multiple possible root nodes found.", q(e, a));
				t.unpairedTags.indexOf(c) !== -1 || n.push({
					tagName: c,
					tagStartPos: o
				}), r = !0;
			}
			for (a++; a < e.length; a++) if (e[a] === "<") {
				if (e[a + 1] === "!") {
					a++, a = yn(e, a);
					continue;
				}
				if (e[a + 1] === "?") {
					if (a = vn(e, ++a), a.err) return a;
				} else break;
			} else if (e[a] === "&") {
				let t = En(e, a);
				if (t == -1) return K("InvalidChar", "char '&' is not expected.", q(e, a));
				a = t;
			} else if (i === !0 && !_n(e[a])) return K("InvalidXml", "Extra text at the end", q(e, a));
			e[a] === "<" && a--;
		}
	} else {
		if (_n(e[a])) continue;
		return K("InvalidChar", "char '" + e[a] + "' is not expected.", q(e, a));
	}
	return r ? n.length == 1 ? K("InvalidTag", "Unclosed tag '" + n[0].tagName + "'.", q(e, n[0].tagStartPos)) : n.length > 0 ? K("InvalidXml", "Invalid '" + JSON.stringify(n.map((e) => e.tagName), null, 4).replace(/\r?\n/g, "") + "' found.", {
		line: 1,
		col: 1
	}) : !0 : K("InvalidXml", "Start tag expected.", 1);
}
function _n(e) {
	return e === " " || e === "	" || e === "\n" || e === "\r";
}
function vn(e, t) {
	let n = t;
	for (; t < e.length; t++) if (e[t] == "?" || e[t] == " ") {
		let r = e.substr(n, t - n);
		if (t > 5 && r === "xml") return K("InvalidXml", "XML declaration allowed only at the start of the document.", q(e, t));
		if (e[t] == "?" && e[t + 1] == ">") {
			t++;
			break;
		}
		continue;
	}
	return t;
}
function yn(e, t) {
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
var bn = "\"", xn = "'";
function Sn(e, t) {
	let n = "", r = "", i = !1;
	for (; t < e.length; t++) {
		if (e[t] === bn || e[t] === xn) r === "" ? r = e[t] : r !== e[t] || (r = "");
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
function Cn(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n;) {
		let i = r;
		for (; r < n && _n(e[r]);) r++;
		if (r >= n) break;
		if (e[r] === "=") {
			r++;
			continue;
		}
		let a = e.slice(i, r), o = r;
		for (; r < n && !_n(e[r]) && e[r] !== "=";) r++;
		let s = e.slice(o, r), c, l = r;
		for (; l < n && _n(e[l]);) l++;
		l < n && e[l] === "=" && (c = e.slice(r, l + 1), r = l + 1);
		let u, d, f = r;
		for (; f < n && _n(e[f]);) f++;
		if (f < n && (e[f] === "\"" || e[f] === "'")) {
			let t = f + 1, n = e.indexOf(e[f], t);
			n !== -1 && (u = e[f], d = e.slice(t, n), r = n + 1);
		}
		let p = { startIndex: i };
		p[1] = a, p[2] = s, p[3] = c, p[4] = u !== void 0 || void 0, p[5] = u, p[6] = d, t.push(p);
	}
	return t;
}
function wn(e, t) {
	let n = Cn(e), r = {};
	for (let e = 0; e < n.length; e++) {
		if (n[e][1].length === 0) return K("InvalidAttr", "Attribute '" + n[e][2] + "' has no space in starting.", kn(n[e]));
		if (n[e][3] !== void 0 && n[e][4] === void 0) return K("InvalidAttr", "Attribute '" + n[e][2] + "' is without value.", kn(n[e]));
		if (n[e][3] === void 0 && !t.allowBooleanAttributes) return K("InvalidAttr", "boolean attribute '" + n[e][2] + "' is not allowed.", kn(n[e]));
		let i = n[e][2];
		if (!Dn(i)) return K("InvalidAttr", "Attribute '" + i + "' is an invalid name.", kn(n[e]));
		if (!Object.prototype.hasOwnProperty.call(r, i)) r[i] = 1;
		else return K("InvalidAttr", "Attribute '" + i + "' is repeated.", kn(n[e]));
	}
	return !0;
}
function Tn(e, t) {
	let n = /\d/;
	for (e[t] === "x" && (t++, n = /[\da-fA-F]/); t < e.length; t++) {
		if (e[t] === ";") return t;
		if (!e[t].match(n)) break;
	}
	return -1;
}
function En(e, t) {
	if (t++, e[t] === ";") return -1;
	if (e[t] === "#") return t++, Tn(e, t);
	let n = 0;
	for (; t < e.length; t++, n++) if (!(e[t].match(/\w/) && n < 20)) {
		if (e[t] === ";") break;
		return -1;
	}
	return t;
}
function K(e, t, n) {
	return { err: {
		code: e,
		msg: t,
		line: n.line || n,
		col: n.col
	} };
}
function Dn(e) {
	return dn(e);
}
function On(e) {
	return dn(e);
}
function q(e, t) {
	let n = e.substring(0, t).split(/\r?\n/);
	return {
		line: n.length,
		col: n[n.length - 1].length + 1
	};
}
function kn(e) {
	return e.startIndex + e[1].length;
}
// node_modules/@nodable/entities/src/entities.js
var An = {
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
}, jn = {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}, Mn = {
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
}, Nn = Object.freeze({
	ALLOW: "allow",
	BLOCK: "block",
	THROW: "throw"
}), Pn = /* @__PURE__ */ new Set("!?\\\\/[]$%{}^&*()<>|+");
function Fn(e) {
	if (e[0] === "#") throw Error(`[EntityReplacer] Invalid character '#' in entity name: "${e}"`);
	for (let t of e) if (Pn.has(t)) throw Error(`[EntityReplacer] Invalid character '${t}' in entity name: "${e}"`);
	return e;
}
function In(...e) {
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
var Ln = "external", Rn = "base", zn = "all";
function Bn(e) {
	return !e || e === Ln ? /* @__PURE__ */ new Set([Ln]) : e === zn ? /* @__PURE__ */ new Set([zn]) : e === Rn ? /* @__PURE__ */ new Set([Rn]) : Array.isArray(e) ? new Set(e) : /* @__PURE__ */ new Set([Ln]);
}
var Vn = Object.freeze({
	allow: 0,
	leave: 1,
	remove: 2,
	throw: 3
}), Hn = /* @__PURE__ */ new Set([
	9,
	10,
	13
]);
function Un(e) {
	if (!e) return {
		xmlVersion: 1,
		onLevel: Vn.allow,
		nullLevel: Vn.remove
	};
	let t = e.xmlVersion === 1.1 ? 1.1 : 1, n = Vn[e.onNCR] ?? Vn.allow, r = Vn[e.nullNCR] ?? Vn.remove;
	return {
		xmlVersion: t,
		onLevel: n,
		nullLevel: Math.max(r, Vn.remove)
	};
}
var Wn = class {
	constructor(e = {}) {
		this._limit = e.limit || {}, this._maxTotalExpansions = this._limit.maxTotalExpansions || 0, this._maxExpandedLength = this._limit.maxExpandedLength || 0, this._postCheck = typeof e.postCheck == "function" ? e.postCheck : (e) => e, this._limitTiers = Bn(this._limit.applyLimitsTo ?? Ln), this._numericAllowed = e.numericAllowed ?? !0, this._baseMap = In(jn, e.namedEntities || null), this._externalMap = Object.create(null), this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this._removeSet = new Set(e.remove && Array.isArray(e.remove) ? e.remove : []), this._leaveSet = new Set(e.leave && Array.isArray(e.leave) ? e.leave : []);
		let t = Un(e.ncr);
		this._ncrXmlVersion = t.xmlVersion, this._ncrOnLevel = t.onLevel, this._ncrNullLevel = t.nullLevel, this._onExternalEntity = typeof e.onExternalEntity == "function" ? e.onExternalEntity : null, this._onInputEntity = typeof e.onInputEntity == "function" ? e.onInputEntity : null;
	}
	_applyRegistrationHook(e, t, n, r) {
		if (!e) return !0;
		let i = e(t, n);
		if (i === Nn.BLOCK) return !1;
		if (i === Nn.THROW) throw Error(`[EntityDecoder] Registration of ${r} entity "&${t};" was rejected by hook`);
		return !0;
	}
	setExternalEntities(e) {
		if (e) for (let t of Object.keys(e)) Fn(t);
		if (!this._onExternalEntity) {
			this._externalMap = In(e);
			return;
		}
		let t = In(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onExternalEntity, e, r, "external") && (n[e] = r);
		this._externalMap = n;
	}
	addExternalEntity(e, t) {
		Fn(e), typeof t == "string" && t.indexOf("&") === -1 && this._applyRegistrationHook(this._onExternalEntity, e, t, "external") && (this._externalMap[e] = t);
	}
	addInputEntities(e) {
		if (this._totalExpansions = 0, this._expandedLength = 0, !this._onInputEntity) {
			this._inputMap = In(e);
			return;
		}
		let t = In(e), n = Object.create(null);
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
			if (this._removeSet.has(l)) u = "", d === void 0 && (d = Ln);
			else if (this._leaveSet.has(l)) {
				a++;
				continue;
			} else if (l.charCodeAt(0) === 35) {
				let e = this._resolveNCR(l);
				if (e === void 0) {
					a++;
					continue;
				}
				u = e, d = Rn;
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
		return this._limitTiers.has(zn) ? !0 : this._limitTiers.has(e);
	}
	_resolveName(e) {
		if (e in this._inputMap) return {
			value: this._inputMap[e],
			tier: Ln
		};
		if (e in this._externalMap) return {
			value: this._externalMap[e],
			tier: Ln
		};
		if (e in this._baseMap) return {
			value: this._baseMap[e],
			tier: Rn
		};
	}
	_classifyNCR(e) {
		return e === 0 ? this._ncrNullLevel : e >= 55296 && e <= 57343 || this._ncrXmlVersion === 1 && e >= 1 && e <= 31 && !Hn.has(e) ? Vn.remove : -1;
	}
	_applyNCRAction(e, t, n) {
		switch (e) {
			case Vn.allow: return String.fromCodePoint(n);
			case Vn.remove: return "";
			case Vn.leave: return;
			case Vn.throw: throw Error(`[EntityDecoder] Prohibited numeric character reference &${t}; (U+${n.toString(16).toUpperCase().padStart(4, "0")})`);
			default: return String.fromCodePoint(n);
		}
	}
	_resolveNCR(e) {
		let t = e.charCodeAt(1), n;
		if (n = t === 120 || t === 88 ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), Number.isNaN(n) || n < 0 || n > 1114111) return;
		let r = this._classifyNCR(n);
		if (!this._numericAllowed && r < Vn.remove) return;
		let i = r === -1 ? this._ncrOnLevel : Math.max(this._ncrOnLevel, r);
		return this._applyNCRAction(i, e, n);
	}
}, Gn = (e) => pn.includes(e) ? "__" + e : e, Kn = {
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
	onDangerousProperty: Gn
};
function qn(e, t) {
	if (typeof e != "string") return;
	let n = e.toLowerCase();
	if (pn.some((e) => n === e.toLowerCase()) || mn.some((e) => n === e.toLowerCase())) throw Error(`[SECURITY] Invalid ${t}: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
}
function Jn(e, t) {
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
	} : Jn(!0);
}
var Yn = function(e) {
	let t = Object.assign({}, Kn, e), n = [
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
	for (let { value: e, name: t } of n) e && qn(e, t);
	return t.onDangerousProperty === null && (t.onDangerousProperty = Gn), t.processEntities = Jn(t.processEntities, t.htmlEntities), t.unpairedTagsSet = new Set(t.unpairedTags), t.stopNodes && Array.isArray(t.stopNodes) && (t.stopNodes = t.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), t;
}, Xn = typeof Symbol == "function" ? Symbol("XML Node Metadata") : "@@xmlMetadata", Zn = class {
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
		e !== void 0 && (this.child[this.child.length - 1][Xn] = { startIndex: e });
	}
	addEndIndex(e) {
		let t = this.child[this.child.length - 1];
		t !== void 0 && t[Xn] !== void 0 && t[Xn].endIndex === void 0 && (t[Xn].endIndex = e);
	}
	static getMetaDataSymbol() {
		return Xn;
	}
}, Qn = ":A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�", $n = Qn + "\\-\\.\\d·̀-ͯ‿-⁀", er = ":A-Za-z_À-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿", tr = er + "\\-\\.\\d·̀-ͯ҇‿-⁀", nr = (e, t, n = "") => {
	let r = `[${e.replace(":", "")}][${t.replace(":", "")}]*`;
	return {
		name: RegExp(`^[${e}][${t}]*$`, n),
		ncName: RegExp(`^${r}$`, n),
		qName: RegExp(`^${r}(?::${r})?$`, n),
		nmToken: RegExp(`^[${t}]+$`, n),
		nmTokens: RegExp(`^[${t}]+(?:\\s+[${t}]+)*$`, n)
	};
}, rr = nr(Qn, $n), ir = nr(er, tr, "u"), ar = nr(":A-Za-z_", ":A-Za-z_\\-\\.\\d"), or = (e = "1.0", t = !1) => t ? ar : e === "1.1" ? ir : rr, sr = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1 } = {}) => or(t, n).qName.test(e), cr = [
	"name",
	"ncName",
	"qName",
	"nmToken",
	"nmTokens"
], lr = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1, maxCacheSize: r = 2048 } = {}) => {
	if (!cr.includes(e)) throw TypeError(`Unknown production "${e}". Must be one of: ${cr.join(", ")}`);
	let i = or(t, n)[e], a = /* @__PURE__ */ new Map(), o = (e) => {
		let t = a.get(e);
		if (t !== void 0) return t;
		let n = i.test(e);
		return a.size < r && a.set(e, n), n;
	};
	return o.reset = () => {
		a = /* @__PURE__ */ new Map();
	}, o;
}, ur = class {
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
				if (a && dr(e, "!ENTITY", t)) {
					t += 7;
					let i, a;
					if ([i, a, t] = this.readEntityExp(e, t + 1, this.suppressValidationErr), a.indexOf("&") === -1) {
						if (this.options.enabled !== !1 && this.options.maxEntityCount != null && r >= this.options.maxEntityCount) throw Error(`Entity count (${r + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`);
						n[i] = a, r++;
					}
				} else if (a && dr(e, "!ELEMENT", t)) {
					t += 8;
					let { index: n } = this.readElementExp(e, t + 1);
					t = n;
				} else if (a && dr(e, "!ATTLIST", t)) t += 8;
				else if (a && dr(e, "!NOTATION", t)) {
					t += 9;
					let { index: n } = this.readNotationExp(e, t + 1, this.suppressValidationErr);
					t = n;
				} else if (dr(e, "!--", t)) o = !0;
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
		t = J(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]) && e[t] !== "\"" && e[t] !== "'";) t++;
		let r = e.substring(n, t);
		if (fr(r, { xmlVersion: this.xmlVersion }), t = J(e, t), !this.suppressValidationErr) {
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
		t = J(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		!this.suppressValidationErr && fr(r, { xmlVersion: this.xmlVersion }), t = J(e, t);
		let i = e.substring(t, t + 6).toUpperCase();
		if (!this.suppressValidationErr && i !== "SYSTEM" && i !== "PUBLIC") throw Error(`Expected SYSTEM or PUBLIC, found "${i}"`);
		t += i.length, t = J(e, t);
		let a = null, o = null;
		if (i === "PUBLIC") [t, a] = this.readIdentifierVal(e, t, "publicIdentifier"), t = J(e, t), (e[t] === "\"" || e[t] === "'") && ([t, o] = this.readIdentifierVal(e, t, "systemIdentifier"));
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
		t = J(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		if (!this.suppressValidationErr && !sr(r, { xmlVersion: this.xmlVersion })) throw Error(`Invalid element name: "${r}"`);
		t = J(e, t);
		let i = "";
		if (e[t] === "E" && dr(e, "MPTY", t)) t += 4;
		else if (e[t] === "A" && dr(e, "NY", t)) t += 2;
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
		t = J(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		for (fr(r, { xmlVersion: this.xmlVersion }), t = J(e, t), n = t; t < e.length && !/\s/.test(e[t]);) t++;
		let i = e.substring(n, t);
		if (!fr(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid attribute name: "${i}"`);
		t = J(e, t);
		let a = "";
		if (e.substring(t, t + 8).toUpperCase() === "NOTATION") {
			if (a = "NOTATION", t += 8, t = J(e, t), e[t] !== "(") throw Error(`Expected '(', found "${e[t]}"`);
			t++;
			let n = [];
			for (; t < e.length && e[t] !== ")";) {
				let r = t;
				for (; t < e.length && e[t] !== "|" && e[t] !== ")";) t++;
				let i = e.substring(r, t);
				if (i = i.trim(), !fr(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid notation name: "${i}"`);
				n.push(i), e[t] === "|" && (t++, t = J(e, t));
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
		t = J(e, t);
		let o = "";
		return e.substring(t, t + 8).toUpperCase() === "#REQUIRED" ? (o = "#REQUIRED", t += 8) : e.substring(t, t + 7).toUpperCase() === "#IMPLIED" ? (o = "#IMPLIED", t += 7) : [t, o] = this.readIdentifierVal(e, t, "ATTLIST"), {
			elementName: r,
			attributeName: i,
			attributeType: a,
			defaultValue: o,
			index: t
		};
	}
}, J = (e, t) => {
	for (; t < e.length && /\s/.test(e[t]);) t++;
	return t;
};
function dr(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r] !== e[n + r + 1]) return !1;
	return !0;
}
function fr(e, t) {
	if (sr(e, { xmlVersion: t })) return e;
	throw Error(`Invalid entity name ${e}`);
}
// node_modules/anynum/digitTable.js
var pr = [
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
], mr = /* @__PURE__ */ new Map(), hr = 65535, gr = 1632, _r = (/* @__PURE__ */ new Uint8Array(63904)).fill(255);
for (let e of pr) for (let t = 0; t < 10; t++) {
	let n = e + t;
	n <= hr ? _r[n - gr] = t : mr.set(n, t);
}
// node_modules/anynum/anynum.js
var vr = 48, yr = 57, br = 45, xr = /* @__PURE__ */ new Set([
	8722,
	65293,
	65123
]);
function Sr(e) {
	if (typeof e != "string") return e;
	let t = e.length;
	if (t === 0) return e;
	let n = -1;
	for (let r = 0; r < t; r++) {
		let i = e.charCodeAt(r);
		if (!(i >= vr && i <= yr || i === br)) {
			if (i < 1632) {
				if (xr.has(i)) {
					n = r;
					break;
				}
			} else if (i >= 55296 && i <= 56319) {
				if (r + 1 < t) {
					let t = e.charCodeAt(r + 1);
					if (t >= 56320 && t <= 57343) {
						let e = 65536 + (i - 55296 << 10) + (t - 56320);
						if (mr.has(e)) {
							n = r;
							break;
						}
					}
				}
			} else if (_r[i - 1632] !== 255 || xr.has(i)) {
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
		if (n >= vr && n <= yr || n === br) {
			r.push(e[i]);
			continue;
		}
		if (n < 1632) {
			r.push(xr.has(n) ? "-" : e[i]);
			continue;
		}
		if (n >= 55296 && n <= 56319) {
			if (i + 1 < t) {
				let t = e.charCodeAt(i + 1);
				if (t >= 56320 && t <= 57343) {
					let e = 65536 + (n - 55296 << 10) + (t - 56320), a = mr.get(e);
					if (a !== void 0) {
						r.push(String.fromCharCode(a + 48)), i++;
						continue;
					}
				}
			}
			r.push(e[i]);
			continue;
		}
		if (xr.has(n)) {
			r.push("-");
			continue;
		}
		let a = _r[n - gr];
		r.push(a === 255 ? e[i] : String.fromCharCode(a + 48));
	}
	return r.join("");
}
// node_modules/strnum/strnum.js
var Cr = /^[-+]?0x[a-fA-F0-9]+$/, wr = /^0b[01]+$/, Tr = /^0o[0-7]+$/, Er = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/, Dr = {
	hex: !0,
	binary: !1,
	octal: !1,
	leadingZeros: !0,
	decimalPoint: ".",
	eNotation: !0,
	infinity: "original",
	unicode: !1
};
function Or(e, t = {}) {
	if (t = Object.assign({}, Dr, t), !e || typeof e != "string") return e;
	let n = e.trim();
	if (n.length === 0 || t.skipLike !== void 0 && t.skipLike.test(n)) return e;
	if (n === "0" || t.unicode && (n = Sr(n), n === "0")) return 0;
	if (t.hex && Cr.test(n)) return Mr(n, 16);
	if (t.binary && wr.test(n)) return Mr(n, 2);
	if (t.octal && Tr.test(n)) return Mr(n, 8);
	if (!isFinite(n)) {
		let r = Number(n);
		return Number.isNaN(r) ? e : Nr(e, r, t);
	}
	if (n.includes("e") || n.includes("E")) return Ar(e, n, t);
	{
		let r = Er.exec(n);
		if (r) {
			let i = r[1] || "", a = r[2], o = jr(r[3]), s = i ? n[a.length + 1] === "." : n[a.length] === ".";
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
var kr = /^([-+])?(0*)(\d*(\.\d*)?[eE][-\+]?\d+)$/;
function Ar(e, t, n) {
	if (!n.eNotation) return e;
	let r = t.match(kr);
	if (r) {
		let i = r[1] || "", a = r[3].indexOf("e") === -1 ? "E" : "e", o = r[2], s = i ? t[o.length + 1] === a : t[o.length] === a;
		return o.length > 1 && s ? e : o.length === 1 && (r[3].startsWith(`.${a}`) || r[3][0] === a) ? Number(t) : o.length > 0 ? n.leadingZeros && !s ? Number(t) : e : Number(t);
	}
	return e;
}
function jr(e) {
	if (e && e.indexOf(".") !== -1) {
		let t = e.length;
		for (; t > 0 && e.charCodeAt(t - 1) === 48;) t--;
		return e = e.slice(0, t), e === "." ? e = "0" : e[0] === "." ? e = "0" + e : e[e.length - 1] === "." && (e = e.substring(0, e.length - 1)), e;
	}
	return e;
}
function Mr(e, t) {
	let n = e.trim();
	if ((t === 2 || t === 8) && (e = n.substring(2)), parseInt) return parseInt(e, t);
	if (Number.parseInt) return Number.parseInt(e, t);
	if (window && window.parseInt) return window.parseInt(e, t);
	throw Error("parseInt, Number.parseInt, window.parseInt are not supported");
}
function Nr(e, t, n) {
	let r = t === Infinity;
	switch (n.infinity.toLowerCase()) {
		case "null": return null;
		case "infinity": return t;
		case "string": return r ? "Infinity" : "-Infinity";
		default: return e;
	}
}
// node_modules/fast-xml-parser/src/ignoreAttributes.js
function Pr(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
// node_modules/path-expression-matcher/src/Expression.js
var Fr = class {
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
}, Ir = class {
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
}, Lr = class {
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
}, Rr = class {
	constructor(e = {}) {
		this.separator = e.separator || ".", this.path = [], this.siblingStacks = [], this._pathStringCache = null, this._view = new Lr(this), this._keptAttrs = [];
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
}, zr = [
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
], Br = [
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
], Vr = [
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
], Hr = [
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
], Ur = [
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
], Wr = [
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
], Gr = "[\"'\\s]*:", Kr = [
	{
		id: "nosql-where-operator",
		description: "$where — executes arbitrary JavaScript server-side in MongoDB",
		pattern: RegExp(`\\$where${Gr}`, "i")
	},
	{
		id: "nosql-ne-operator",
		description: "$ne — \"not equal\" operator used to bypass equality checks",
		pattern: RegExp(`\\$ne${Gr}`, "i")
	},
	{
		id: "nosql-gt-operator",
		description: "$gt — \"greater than\" used to bypass password/value checks",
		pattern: RegExp(`\\$gte?${Gr}`, "i")
	},
	{
		id: "nosql-lt-operator",
		description: "$lt / $lte — \"less than\" bypass variants",
		pattern: RegExp(`\\$lte?${Gr}`, "i")
	},
	{
		id: "nosql-regex-operator",
		description: "$regex — can be used to extract data character by character (blind injection)",
		pattern: RegExp(`\\$regex${Gr}`, "i")
	},
	{
		id: "nosql-or-operator",
		description: "$or — logical OR; used to create always-true conditions",
		pattern: RegExp(`\\$or${Gr}\\s*\\[`, "i")
	},
	{
		id: "nosql-and-operator",
		description: "$and — logical AND operator injection",
		pattern: RegExp(`\\$and${Gr}\\s*\\[`, "i")
	},
	{
		id: "nosql-nor-operator",
		description: "$nor — logical NOR operator injection",
		pattern: RegExp(`\\$nor${Gr}\\s*\\[`, "i")
	},
	{
		id: "nosql-exists-operator",
		description: "$exists — can enumerate fields to determine schema",
		pattern: RegExp(`\\$exists${Gr}`, "i")
	},
	{
		id: "nosql-in-operator",
		description: "$in — matches any value in a list; can enumerate values",
		pattern: RegExp(`\\$in${Gr}\\s*\\[`, "i")
	},
	{
		id: "nosql-expr-operator",
		description: "$expr — allows aggregation expressions in queries (MongoDB 3.6+)",
		pattern: RegExp(`\\$expr${Gr}`, "i")
	},
	{
		id: "nosql-function-operator",
		description: "$function — executes arbitrary JavaScript in MongoDB 4.4+",
		pattern: RegExp(`\\$function${Gr}`, "i")
	},
	{
		id: "nosql-accumulator-operator",
		description: "$accumulator — custom aggregation with arbitrary JS execution",
		pattern: RegExp(`\\$accumulator${Gr}`, "i")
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
], qr = [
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
], Jr = [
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
], Yr = [...Hr, ...Jr], Xr = Object.freeze({
	colon: ":",
	Tab: "	",
	NewLine: "\n"
}), Zr = /&(?:#[xX]0*([0-9a-fA-F]{1,6});?|#0*([0-9]{1,7});?|([a-zA-Z][a-zA-Z0-9]{1,15});)/g;
function Qr(e) {
	return e.indexOf("&") === -1 ? e : e.replace(Zr, (e, t, n, r) => {
		if (r !== void 0) return Object.prototype.hasOwnProperty.call(Xr, r) ? Xr[r] : e;
		let i = t === void 0 ? parseInt(n, 10) : parseInt(t, 16);
		return !Number.isFinite(i) || i > 1114111 ? e : String.fromCodePoint(i);
	});
}
zr.label = "HTML", Br.label = "XML", Vr.label = "SVG", zr.decodeEntities = !0, Br.decodeEntities = !0, Vr.decodeEntities = !0, Hr.label = "SQL", Yr.label = "SQL-STRICT", Ur.label = "SHELL", Wr.label = "REDOS", Kr.label = "NOSQL", qr.label = "LOG", Object.freeze({
	HTML: zr,
	XML: Br,
	SVG: Vr,
	SQL: Hr,
	"SQL-STRICT": Yr,
	SHELL: Ur,
	REDOS: Wr,
	NOSQL: Kr,
	LOG: qr
});
function $r(e) {
	if (typeof e != "string") throw TypeError(`is-unsafe: first argument must be a string, got ${typeof e}`);
}
function ei(e) {
	if (!(e instanceof RegExp)) {
		if (Array.isArray(e)) {
			if (e.length === 0) throw TypeError("is-unsafe: context must not be an empty array");
			if (Array.isArray(e[0])) {
				for (let t of e) if (!Array.isArray(t) || t.length === 0) throw TypeError("is-unsafe: each context in the array must be a non-empty pattern array (PatternList)");
			}
		} else throw TypeError(`is-unsafe: second argument must be a PatternList (e.g. HTML), an array of PatternLists (e.g. [HTML, XML]), or a RegExp. Got: ${typeof e}`);
	}
}
function ti(e) {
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
function ni(e, t) {
	if (!t.decodeEntities) return null;
	let n = Qr(e);
	return n === e ? null : n;
}
function ri(e, t) {
	let n = t.label ?? "CUSTOM", r = ni(e, t);
	for (let i of t) if (i.pattern.test(e) || r !== null && i.pattern.test(r)) return {
		context: n,
		id: i.id,
		description: i.description,
		pattern: i.pattern
	};
	return null;
}
function ii(e, t) {
	$r(e), ei(t);
	let { lists: n, regex: r } = ti(t);
	if (r) return r.test(e);
	for (let t of n) if (ri(e, t) !== null) return !0;
	return !1;
}
// node_modules/fast-xml-parser/src/xmlparser/OrderedObjParser.js
function ai(e, t) {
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
function oi(e) {
	if (!e || typeof e != "string") return;
	let t = e.indexOf(":");
	if (t !== -1 && t > 0) {
		let n = e.substring(0, t);
		if (n !== "xmlns") return n;
	}
}
var si = class {
	constructor(e, t) {
		this.options = e, this.currentNode = null, this.tagsNodeStack = [], this.parseXml = pi, this.parseTextData = ci, this.resolveNameSpace = li, this.buildAttributesMap = fi, this.isItStopNode = vi, this.replaceEntitiesValue = gi, this.readStopNodeData = Ci, this.saveTextToParentTag = _i, this.addChild = hi, this.ignoreAttributesFn = Pr(this.options.ignoreAttributes), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
		let n = { ...jn };
		this.options.entityDecoder ? this.entityDecoder = this.options.entityDecoder : (typeof this.options.htmlEntities == "object" ? n = this.options.htmlEntities : this.options.htmlEntities === !0 && (n = {
			...Mn,
			...An
		}), this.entityDecoder = new Wn({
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
			onInputEntity: (e, t) => ii(t, [zr, Br]) ? Nn.BLOCK : Nn.ALLOW
		})), this.matcher = new Rr(), this.readonlyMatcher = this.matcher.readOnly(), this.isCurrentNodeStopNode = !1, this.stopNodeExpressionsSet = new Ir();
		let r = this.options.stopNodes;
		if (r && r.length > 0) {
			for (let e = 0; e < r.length; e++) {
				let t = r[e];
				typeof t == "string" ? this.stopNodeExpressionsSet.add(new Fr(t)) : t instanceof Fr && this.stopNodeExpressionsSet.add(t);
			}
			this.stopNodeExpressionsSet.seal();
		}
	}
};
function ci(e, t, n, r, i, a, o) {
	let s = this.options;
	if (e !== void 0 && (s.trimValues && !r && (e = e.trim()), e.length > 0)) {
		o || (e = this.replaceEntitiesValue(e, t, n));
		let r = s.jPath ? n.toString() : n, c = s.tagValueProcessor(t, e, r, i, a);
		return c == null ? e : typeof c != typeof e || c !== e ? c : s.trimValues || e.trim() === e ? wi(e, s.parseTagValue, s.numberParseOptions) : e;
	}
}
function li(e) {
	if (this.options.removeNSPrefix) {
		let t = e.split(":"), n = e.charAt(0) === "/" ? "/" : "";
		if (t[0] === "xmlns") return "";
		t.length === 2 && (e = n + t[1]);
	}
	return e;
}
var ui = /([^\s=]+)\s*(=\s*(?:"([^"]*)"|'([^']*)'))?/gm;
function di(e) {
	return e[3] === void 0 ? e[4] : e[3];
}
function fi(e, t, n, r = !1) {
	let i = this.options;
	if (r === !0 || i.ignoreAttributes !== !0 && typeof e == "string") {
		let r = un(e, ui), a = r.length, o = {}, s = Array(a), c = !1, l = {};
		for (let e = 0; e < a; e++) {
			let t = this.resolveNameSpace(r[e][1]), a = di(r[e]);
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
				if (i.transformAttributeName && (n = i.transformAttributeName(n)), n = Ei(n, i), di(r[e]) !== void 0) {
					let r = s[e], a = i.attributeValueProcessor(t, r, u);
					a == null ? o[n] = r : typeof a != typeof r || a !== r ? o[n] = a : o[n] = wi(r, i.parseAttributeValue, i.numberParseOptions), d = !0;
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
var pi = function(e) {
	let t = this.options, n = t.captureMetaData ? [] : void 0;
	e = e.replace(/\r\n?/g, t.captureMetaData ? (e, t) => (e.length === 2 && n.push(t - n.length), "\n") : "\n");
	let r = new Zn("!xml"), i = r, a = "";
	this.matcher.reset(), this.entityDecoder.reset(), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
	let o = new ur(t.processEntities), s = e.length;
	for (let c = 0; c < s; c++) if (e[c] === "<") {
		let l = e.charCodeAt(c + 1);
		if (l === 47) {
			let o = bi(e, ">", c, "Closing Tag is not closed."), s = e.substring(c + 2, o).trim();
			if (t.removeNSPrefix) {
				let e = s.indexOf(":");
				e !== -1 && (s = s.substr(e + 1));
			}
			s = Ti(t.transformTagName, s, "", t).tagName, i && (a = this.saveTextToParentTag(a, i, this.readonlyMatcher));
			let l = this.matcher.getCurrentTag();
			if (s && t.unpairedTagsSet.has(s)) throw Error(`Unpaired tag can not be used as closing tag: </${s}>`);
			l && t.unpairedTagsSet.has(l) && (this.matcher.pop(), this.tagsNodeStack.pop()), this.matcher.pop(), this.isCurrentNodeStopNode = !1, i = this.tagsNodeStack.pop() || r, t.captureMetaData && i && i.addEndIndex(mi(o + 1, n)), a = "", c = o;
		} else if (l === 63) {
			let r = Si(e, c, !1, "?>");
			if (!r) throw Error("Pi Tag is not closed.");
			a = this.saveTextToParentTag(a, i, this.readonlyMatcher);
			let s = this.buildAttributesMap(r.tagExp, this.matcher, r.tagName, !0);
			if (s) {
				let e = s[this.options.attributeNamePrefix + "version"];
				this.entityDecoder.setXmlVersion(Number(e) || 1), o.setXmlVersion(Number(e) || 1);
			}
			if (!(t.ignoreDeclaration && r.tagName === "?xml" || t.ignorePiTags)) {
				let e = new Zn(r.tagName);
				e.add(t.textNodeName, ""), r.tagName !== r.tagExp && r.attrExpPresent && t.ignoreAttributes !== !0 && (e[":@"] = s);
				let a = t.captureMetaData ? mi(c, n) : c;
				this.addChild(i, e, this.readonlyMatcher, a), t.captureMetaData && i.addEndIndex(mi(r.closeIndex + 2, n));
			}
			c = r.closeIndex + 1;
		} else if (l === 33 && e.charCodeAt(c + 2) === 45 && e.charCodeAt(c + 3) === 45) {
			let n = bi(e, "-->", c + 4, "Comment is not closed.");
			if (t.commentPropName) {
				let r = e.substring(c + 4, n - 2);
				a = this.saveTextToParentTag(a, i, this.readonlyMatcher), i.add(t.commentPropName, [{ [t.textNodeName]: r }]);
			}
			c = n;
		} else if (l === 33 && e.charCodeAt(c + 2) === 68) {
			if (this.doctypefound) throw Error("Multiple DOCTYPE declarations found.");
			this.doctypefound = !0;
			let t = o.readDocType(e, c);
			this.entityDecoder.addInputEntities(t.entities), c = t.i;
		} else if (l === 33 && e.charCodeAt(c + 2) === 91) {
			let n = bi(e, "]]>", c, "CDATA is not closed.") - 2, r = e.substring(c + 9, n);
			a = this.saveTextToParentTag(a, i, this.readonlyMatcher);
			let o = this.parseTextData(r, i.tagname, this.readonlyMatcher, !0, !1, !0, !0);
			o ??= "", t.cdataPropName ? i.add(t.cdataPropName, [{ [t.textNodeName]: r }]) : i.add(t.textNodeName, o), c = n + 2;
		} else {
			let o = Si(e, c, t.removeNSPrefix);
			if (!o) {
				let t = e.substring(Math.max(0, c - 50), Math.min(s, c + 50));
				throw Error(`readTagExp returned undefined at position ${c}. Context: "${t}"`);
			}
			let l = o.tagName, u = o.rawTagName, d = o.tagExp, f = o.attrExpPresent, p = o.closeIndex;
			if ({tagName: l, tagExp: d} = Ti(t.transformTagName, l, d, t), t.strictReservedNames && (l === t.commentPropName || l === t.cdataPropName || l === t.textNodeName || l === t.attributesGroupName)) throw Error(`Invalid tag name: ${l}`);
			i && a && i.tagname !== "!xml" && (a = this.saveTextToParentTag(a, i, this.readonlyMatcher, !1));
			let m = i;
			m && t.unpairedTagsSet.has(m.tagname) && (i = this.tagsNodeStack.pop(), this.matcher.pop());
			let h = !1;
			d.length > 0 && d.lastIndexOf("/") === d.length - 1 && (h = !0, l[l.length - 1] === "/" ? (l = l.substr(0, l.length - 1), d = l) : d = d.substr(0, d.length - 1), f = l !== d);
			let g = null, _;
			_ = oi(u), l !== r.tagname && this.matcher.push(l, {}, _), l !== d && f && (g = this.buildAttributesMap(d, this.matcher, l), g && ai(g, t)), l !== r.tagname && (this.isCurrentNodeStopNode = this.isItStopNode());
			let v = t.captureMetaData ? mi(c, n) : c;
			if (this.isCurrentNodeStopNode) {
				let r = "";
				if (h) c = o.closeIndex;
				else if (t.unpairedTagsSet.has(l)) c = o.closeIndex;
				else {
					let t = this.readStopNodeData(e, u, p + 1);
					if (!t) throw Error(`Unexpected end of ${u}`);
					c = t.i, r = t.tagContent;
				}
				let a = new Zn(l);
				g && (a[":@"] = g), a.add(t.textNodeName, r), this.matcher.pop(), this.isCurrentNodeStopNode = !1, this.addChild(i, a, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(mi(c + 1, n));
			} else {
				if (h) {
					({tagName: l, tagExp: d} = Ti(t.transformTagName, l, d, t));
					let e = new Zn(l);
					g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(mi(p + 1, n)), this.matcher.pop(), this.isCurrentNodeStopNode = !1;
				} else if (t.unpairedTagsSet.has(l)) {
					let e = new Zn(l);
					g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(mi(o.closeIndex + 1, n)), this.matcher.pop(), this.isCurrentNodeStopNode = !1, c = o.closeIndex;
					continue;
				} else {
					let e = new Zn(l);
					if (this.tagsNodeStack.length > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
					this.tagsNodeStack.push(i), g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), i = e;
				}
				a = "", c = p;
			}
		}
	} else a += e[c];
	return r.child;
};
function mi(e, t) {
	let n = 0, r = t.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		t[i] < e ? n = i + 1 : r = i;
	}
	return e + n;
}
function hi(e, t, n, r) {
	this.options.captureMetaData || (r = void 0);
	let i = this.options.jPath ? n.toString() : n, a = this.options.updateTag(t.tagname, i, t[":@"]);
	a === !1 || (typeof a == "string" && (t.tagname = a), e.addChild(t, r));
}
function gi(e, t, n) {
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
function _i(e, t, n, r) {
	return e &&= (r === void 0 && (r = t.child.length === 0), e = this.parseTextData(e, t.tagname, n, !1, t[":@"] ? Object.keys(t[":@"]).length !== 0 : !1, r), e !== void 0 && e !== "" && t.add(this.options.textNodeName, e), ""), e;
}
function vi() {
	return this.stopNodeExpressionsSet.size !== 0 && this.matcher.matchesAny(this.stopNodeExpressionsSet);
}
function yi(e, t, n = ">") {
	let r = e.length, i = n.charCodeAt(0), a = n.length > 1 ? n.charCodeAt(1) : -1, o = "", s = t;
	for (let n = t; n < r; n++) {
		let t = e.charCodeAt(n);
		if (t === 34 || t === 39) {
			if (n = e.indexOf(e[n], n + 1), n === -1) return;
		} else if (t === i) {
			if (a !== -1) {
				if (e.charCodeAt(n + 1) === a) return o += e.substring(s, n), {
					data: o,
					index: n
				};
			} else return o += e.substring(s, n), {
				data: o,
				index: n
			};
		} else t === 9 && (o += e.substring(s, n) + " ", s = n + 1);
	}
}
function bi(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i + t.length - 1;
}
function xi(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i;
}
function Si(e, t, n, r = ">") {
	let i = yi(e, t + 1, r);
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
function Ci(e, t, n) {
	let r = n, i = 1, a = !1, o = -1, s = e.length;
	for (; n < s; n++) if (e[n] === "<") {
		let s = e.charCodeAt(n + 1);
		if (s === 47) {
			let a = xi(e, ">", n, `${t} is not closed`);
			if (e.substring(n + 2, a).trim() === t && (i--, i === 0)) return {
				tagContent: e.substring(r, n),
				i: a
			};
			n = a;
		} else if (s === 63) n = bi(e, "?>", n + 1, "StopNode is not closed.");
		else if (s === 33 && e.charCodeAt(n + 2) === 45 && e.charCodeAt(n + 3) === 45) n = bi(e, "-->", n + 3, "StopNode is not closed.");
		else if (s === 33 && e.charCodeAt(n + 2) === 91) n = bi(e, "]]>", n, "StopNode is not closed.") - 2;
		else {
			let r = a ? void 0 : Si(e, n, !1);
			if (r) r.tagName === t && r.tagExp[r.tagExp.length - 1] !== "/" && i++, n = r.closeIndex;
			else {
				if (a = !0, o < n && (o = e.indexOf(">", n), o === -1)) return;
				let r = e.indexOf("<", n + 1);
				if (r === -1 || r > o) {
					let r = e.substring(n + 1, o), a = r.search(/\s/);
					(a === -1 ? r : r.substring(0, a)) === t && r[r.length - 1] !== "/" && i++, n = o;
				}
			}
		}
	}
}
function wi(e, t, n) {
	if (t && typeof e == "string") {
		let t = e.trim();
		return t === "true" || t !== "false" && Or(e, n);
	}
	return fn(e) ? e : "";
}
function Ti(e, t, n, r) {
	if (e) {
		let r = e(t);
		n === t && (n = r), t = r;
	}
	return t = Ei(t, r), {
		tagName: t,
		tagExp: n
	};
}
function Ei(e, t) {
	if (mn.includes(e)) throw Error(`[SECURITY] Invalid name: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
	return pn.includes(e) ? t.onDangerousProperty(e) : e;
}
// node_modules/fast-xml-parser/src/xmlparser/node2json.js
var Di = Zn.getMetaDataSymbol();
function Oi(e, t) {
	if (!e || typeof e != "object") return {};
	if (!t) return e;
	let n = {};
	for (let r in e) if (r.startsWith(t)) {
		let i = r.substring(t.length);
		n[i] = e[r];
	} else n[r] = e[r];
	return n;
}
function ki(e, t, n, r) {
	return Ai(e, t, n, r);
}
function Ai(e, t, n, r) {
	let i, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = ji(s);
		if (c !== void 0 && c !== t.textNodeName) {
			let e = Oi(s[":@"] || {}, t.attributeNamePrefix);
			n.push(c, e);
		}
		if (c === t.textNodeName) i === void 0 ? i = s[c] : i += "" + s[c];
		else if (c === void 0) continue;
		else if (s[c]) {
			let e = Ai(s[c], t, n, r), i = Ni(e, t);
			if (Object.keys(e).length === 0 && t.alwaysCreateTextNode && (e[t.textNodeName] = ""), s[":@"] ? Mi(e, s[":@"], r, t) : Object.keys(e).length === 1 && e[t.textNodeName] !== void 0 && !t.alwaysCreateTextNode ? e = e[t.textNodeName] : Object.keys(e).length === 0 && (t.alwaysCreateTextNode ? e[t.textNodeName] = "" : e = ""), s[Di] !== void 0 && typeof e == "object" && e && (e[Di] = s[Di]), a[c] !== void 0 && Object.prototype.hasOwnProperty.call(a, c)) Array.isArray(a[c]) || (a[c] = [a[c]]), a[c].push(e);
			else {
				let n = t.jPath ? r.toString() : r;
				a[c] = t.isArray(c, n, i) ? [e] : e;
			}
			c !== void 0 && c !== t.textNodeName && n.pop();
		}
	}
	return typeof i == "string" ? i.length > 0 && (a[t.textNodeName] = i) : i !== void 0 && (a[t.textNodeName] = i), a;
}
function ji(e) {
	let t = Object.keys(e);
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n !== ":@") return n;
	}
}
function Mi(e, t, n, r) {
	if (t) {
		let i = Object.keys(t), a = i.length;
		for (let o = 0; o < a; o++) {
			let a = i[o], s = a.startsWith(r.attributeNamePrefix) ? a.substring(r.attributeNamePrefix.length) : a, c = r.jPath ? n.toString() + "." + s : n;
			e[a] = r.isArray(a, c, !0, !0) ? [t[a]] : t[a];
		}
	}
}
function Ni(e, t) {
	let { textNodeName: n } = t, r = Object.keys(e).length;
	return !!(r === 0 || r === 1 && (e[n] || typeof e[n] == "boolean" || e[n] === 0));
}
// node_modules/fast-xml-parser/src/xmlparser/XMLParser.js
var Pi = class {
	constructor(e) {
		this.externalEntities = {}, this.options = Yn(e);
	}
	parse(e, t) {
		if (typeof e != "string" && e.toString) e = e instanceof Uint8Array && !(typeof Buffer < "u" && Buffer.isBuffer(e)) ? new TextDecoder("utf-8", { ignoreBOM: !0 }).decode(e) : e.toString();
		else if (typeof e != "string") throw Error("XML data is accepted in String or Bytes[] form.");
		if (t) {
			t === !0 && (t = {});
			let n = gn(e, t);
			if (n !== !0) throw Error(`${n.err.msg}:${n.err.line}:${n.err.col}`);
		}
		let n = new si(this.options, this.externalEntities), r = n.parseXml(e);
		return this.options.preserveOrder || r === void 0 ? r : ki(r, this.options, n.matcher, n.readonlyMatcher);
	}
	addEntity(e, t) {
		if (t.indexOf("&") !== -1) throw Error("Entity value can't have '&'");
		if (e.indexOf("&") !== -1 || e.indexOf(";") !== -1) throw Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
		if (t === "&") throw Error("An entity with value '&' is not permitted");
		this.externalEntities[e] = t;
	}
	static getMetaDataSymbol() {
		return Zn.getMetaDataSymbol();
	}
};
// node_modules/fast-xml-builder/src/util.js
function Y(e) {
	return typeof e == "number" && Object.is(e, -0) ? "-0" : String(e);
}
function Fi(e) {
	return Y(e).replace(/--/g, "- -").replace(/--/g, "- -").replace(/-$/, "- ");
}
function Ii(e) {
	return Y(e).replace(/\]\]>/g, "]]]]><![CDATA[>");
}
function Li(e) {
	return Y(e).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function Ri(e, t, n, r, i) {
	if (!n.sanitizeName) return e;
	let a = !t && e[0] === "?", o = a ? e.slice(1) : e;
	if (i(o)) return e;
	let s = n.sanitizeName(o, {
		isAttribute: t,
		matcher: r.readOnly()
	});
	if (typeof s != "string" || !i(s)) throw Error(`sanitizeName returned an invalid XML name for "${o}"`);
	return a ? "?" + s : s;
}
// node_modules/fast-xml-builder/src/orderedJs2Xml.js
var zi = "\n";
function Bi(e, t) {
	if (!Array.isArray(e) || e.length === 0) return "1.0";
	let n = e[0];
	if (Ki(n) === "?xml") {
		let e = n[":@"];
		if (e) {
			let n = t.attributeNamePrefix + "version";
			if (e[n]) return e[n];
		}
	}
	return "1.0";
}
function Vi(e, t) {
	let n = "";
	t.format && (n = zi);
	let r = [];
	if (t.stopNodes && Array.isArray(t.stopNodes)) for (let e = 0; e < t.stopNodes.length; e++) {
		let n = t.stopNodes[e];
		typeof n == "string" ? r.push(new Fr(n)) : n instanceof Fr && r.push(n);
	}
	let i = lr("qName", { xmlVersion: Bi(e, t) }), a = new Rr();
	return Hi(e, t, n, a, r, i);
}
function Hi(e, t, n, r, i, a) {
	let o = "", s = !1;
	if (t.maxNestedTags && r.getDepth() > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) {
		if (e != null) {
			let n = Y(e);
			return n = Yi(n, t), n;
		}
		return "";
	}
	for (let c = 0; c < e.length; c++) {
		let l = e[c], u = Ki(l);
		if (u === void 0) continue;
		let d = u === t.textNodeName || u === t.cdataPropName || u === t.commentPropName ? u : Ri(u, !1, t, r, a), f = Ui(l[":@"], t);
		r.push(d, f);
		let p = Ji(r, i);
		if (d === t.textNodeName) {
			let e = l[u];
			p || (e = t.tagValueProcessor(d, e), e = Yi(e, t)), e = Y(e), s && (o += n), o += e, s = !1, r.pop();
			continue;
		}
		if (d === t.cdataPropName) {
			s && (o += n);
			let e = l[u][0][t.textNodeName], i = Ii(e);
			o += `<![CDATA[${i}]]>`, s = !1, r.pop();
			continue;
		}
		if (d === t.commentPropName) {
			let e = l[u][0][t.textNodeName], i = Fi(e);
			o += n + `<!--${i}-->`, s = !0, r.pop();
			continue;
		}
		if (d[0] === "?") {
			let e = qi(l[":@"], t, p, r, a);
			o += (d === "?xml" ? "" : n) + `<${d}${e}?>`, s = !0, r.pop();
			continue;
		}
		let m = n;
		m !== "" && (m += t.indentBy);
		let h = n + `<${d}${qi(l[":@"], t, p, r, a)}`, g;
		g = p ? Wi(l[u], t, r.getDepth()) : Hi(l[u], t, m, r, i, a), t.unpairedTags.indexOf(d) === -1 ? (!g || g.length === 0) && t.suppressEmptyNode ? o += h + "/>" : g && g.endsWith(">") ? o += h + `>${g}${n}</${d}>` : (o += h + ">", g && n !== "" && (g.includes("/>") || g.includes("</")) ? o += n + t.indentBy + g + n : o += g, o += `</${d}>`) : t.suppressUnpairedNode ? o += h + ">" : o += h + "/>", s = !0, r.pop();
	}
	return o;
}
function Ui(e, t) {
	if (!e || t.ignoreAttributes) return null;
	let n = {}, r = !1;
	for (let i in e) {
		if (!Object.prototype.hasOwnProperty.call(e, i)) continue;
		let a = i.startsWith(t.attributeNamePrefix) ? i.substr(t.attributeNamePrefix.length) : i;
		n[a] = Li(e[i]), r = !0;
	}
	return r ? n : null;
}
function Wi(e, t, n = 0) {
	if (t.maxNestedTags && n > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) return e == null ? "" : Y(e);
	let r = "";
	for (let i = 0; i < e.length; i++) {
		let a = e[i], o = Ki(a);
		if (o === t.textNodeName) r += Y(a[o]);
		else if (o === t.cdataPropName) r += a[o][0][t.textNodeName];
		else if (o === t.commentPropName) r += a[o][0][t.textNodeName];
		else if (o && o[0] === "?") continue;
		else if (o) {
			let e = Gi(a[":@"], t), i = Wi(a[o], t, n + 1);
			!i || i.length === 0 ? r += `<${o}${e}/>` : r += `<${o}${e}>${i}</${o}>`;
		}
	}
	return r;
}
function Gi(e, t) {
	let n = "";
	if (e && !t.ignoreAttributes) for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = e[r];
		i === !0 && t.suppressBooleanAttributes ? n += ` ${r.substr(t.attributeNamePrefix.length)}` : n += ` ${r.substr(t.attributeNamePrefix.length)}="${Li(i)}"`;
	}
	return n;
}
function Ki(e) {
	let t = Object.keys(e);
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (Object.prototype.hasOwnProperty.call(e, r) && r !== ":@") return r;
	}
}
function qi(e, t, n, r, i) {
	let a = "";
	if (e && !t.ignoreAttributes) for (let o in e) {
		if (!Object.prototype.hasOwnProperty.call(e, o)) continue;
		let s = o.substr(t.attributeNamePrefix.length), c = n ? s : Ri(s, !0, t, r, i), l;
		n ? l = e[o] : (l = t.attributeValueProcessor(o, e[o]), l = Yi(l, t)), l === !0 && t.suppressBooleanAttributes ? a += ` ${c}` : a += ` ${c}="${Li(l)}"`;
	}
	return a;
}
function Ji(e, t) {
	if (!t || t.length === 0) return !1;
	for (let n = 0; n < t.length; n++) if (e.matches(t[n])) return !0;
	return !1;
}
function Yi(e, t) {
	if (e && e.length > 0 && t.processEntities) for (let n = 0; n < t.entities.length; n++) {
		let r = t.entities[n];
		e = e.replace(r.regex, r.val);
	}
	return e;
}
// node_modules/fast-xml-builder/src/ignoreAttributes.js
function Xi(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
// node_modules/fast-xml-builder/src/fxb.js
var Zi = {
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
function Qi(e) {
	if (this.options = Object.assign({}, Zi, e), this.options.stopNodes && Array.isArray(this.options.stopNodes) && (this.options.stopNodes = this.options.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), this.stopNodeExpressions = [], this.options.stopNodes && Array.isArray(this.options.stopNodes)) for (let e = 0; e < this.options.stopNodes.length; e++) {
		let t = this.options.stopNodes[e];
		typeof t == "string" ? this.stopNodeExpressions.push(new Fr(t)) : t instanceof Fr && this.stopNodeExpressions.push(t);
	}
	this.options.ignoreAttributes === !0 || this.options.attributesGroupName ? this.isAttribute = function() {
		return !1;
	} : (this.ignoreAttributesFn = Xi(this.options.ignoreAttributes), this.attrPrefixLen = this.options.attributeNamePrefix.length, this.isAttribute = na), this.processTextOrObjNode = ea, this.options.format ? (this.indentate = ta, this.tagEndChar = ">\n", this.newLine = "\n") : (this.indentate = function() {
		return "";
	}, this.tagEndChar = ">", this.newLine = "");
}
function $i(e, t) {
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
Qi.prototype.build = function(e) {
	if (this.options.preserveOrder) return Vi(e, this.options);
	{
		Array.isArray(e) && this.options.arrayNodeName && this.options.arrayNodeName.length > 1 && (e = { [this.options.arrayNodeName]: e });
		let t = new Rr(), n = lr("qName", { xmlVersion: $i(e, this.options) });
		return this.j2x(e, 0, t, n).val;
	}
}, Qi.prototype.j2x = function(e, t, n, r) {
	let i = "", a = "";
	if (this.options.maxNestedTags && n.getDepth() >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	let o = this.options.jPath ? n.toString() : n, s = this.checkStopNode(n);
	for (let c in e) {
		if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
		let l = c === this.options.textNodeName || c === this.options.cdataPropName || c === this.options.commentPropName || this.options.attributesGroupName && c === this.options.attributesGroupName || this.isAttribute(c) ? c : Ri(c, !1, this.options, n, r);
		if (e[c] === void 0) this.isAttribute(c) && (a += "");
		else if (e[c] === null) this.isAttribute(c) || l === this.options.cdataPropName || l === this.options.commentPropName ? a += "" : l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
		else if (e[c] instanceof Date) a += this.buildTextValNode(e[c], l, "", t, n);
		else if (typeof e[c] != "object") {
			let u = this.isAttribute(c);
			if (u && !this.ignoreAttributesFn(u, o)) {
				let t = Ri(u, !0, this.options, n, r);
				i += this.buildAttrPairStr(t, Y(e[c]), s);
			} else if (!u) {
				if (c === this.options.textNodeName) {
					let t = this.options.tagValueProcessor(c, Y(e[c]));
					a += this.replaceEntitiesValue(t);
				} else {
					n.push(l);
					let r = this.checkStopNode(n);
					if (n.pop(), r) {
						let n = Y(e[c]);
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
						e = this.replaceEntitiesValue(e), e = Y(e), o += e;
					} else {
						n.push(l);
						let e = this.checkStopNode(n);
						if (n.pop(), e) {
							let e = Y(i);
							o += e === "" ? this.indentate(t) + "<" + l + this.closeTag(l) + this.tagEndChar : this.indentate(t) + "<" + l + ">" + e + "</" + l + this.tagEndChar;
						} else o += this.buildTextValNode(i, l, "", t, n);
					}
				}
			}
			this.options.oneListGroup && (o = this.buildObjectNode(o, l, s, t)), a += o;
		} else if (this.options.attributesGroupName && c === this.options.attributesGroupName) {
			let t = Object.keys(e[c]), a = t.length;
			for (let o = 0; o < a; o++) {
				let a = Ri(t[o], !0, this.options, n, r);
				i += this.buildAttrPairStr(a, Y(e[c][t[o]]), s);
			}
		} else a += this.processTextOrObjNode(e[c], l, t, n, r);
	}
	return {
		attrStr: i,
		val: a
	};
}, Qi.prototype.buildAttrPairStr = function(e, t, n) {
	return n || (t = this.options.attributeValueProcessor(e, Y(t)), t = this.replaceEntitiesValue(t)), this.options.suppressBooleanAttributes && t === "true" ? " " + e : " " + e + "=\"" + Li(t) + "\"";
};
function ea(e, t, n, r, i) {
	let a = this.extractAttributes(e);
	if (r.push(t, a), this.checkStopNode(r)) {
		let i = this.buildRawContent(e, r.getDepth()), a = this.buildAttributesForStopNode(e);
		return r.pop(), this.buildObjectNode(i, t, a, n);
	}
	let o = this.j2x(e, n + 1, r, i);
	return r.pop(), t[0] === "?" ? this.buildTextValNode("", t, o.attrStr, n, r) : e[this.options.textNodeName] !== void 0 && Object.keys(e).length === 1 ? this.buildTextValNode(e[this.options.textNodeName], t, o.attrStr, n, r) : this.buildObjectNode(o.val, t, o.attrStr, n);
}
Qi.prototype.extractAttributes = function(e) {
	if (!e || typeof e != "object") return null;
	let t = {}, n = !1;
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let r = e[this.options.attributesGroupName];
		for (let e in r) {
			if (!Object.prototype.hasOwnProperty.call(r, e)) continue;
			let i = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e;
			t[i] = Li(r[e]), n = !0;
		}
	} else for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = this.isAttribute(r);
		i && (t[i] = Li(e[r]), n = !0);
	}
	return n ? t : null;
}, Qi.prototype.buildRawContent = function(e, t = 0) {
	if (this.options.maxNestedTags && t >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (typeof e == "string") return e;
	if (typeof e != "object" || !e) return String(e);
	if (e[this.options.textNodeName] !== void 0) return e[this.options.textNodeName];
	let n = "";
	for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r) || this.isAttribute(r) || this.options.attributesGroupName && r === this.options.attributesGroupName) continue;
		let i = e[r];
		if (r === this.options.textNodeName) n += i;
		else if (Array.isArray(i)) {
			for (let e of i) if (typeof e == "string" || typeof e == "number") n += `<${r}>${e}</${r}>`;
			else if (typeof e == "object" && e) {
				let i = this.buildRawContent(e, t + 1), a = this.buildAttributesForStopNode(e);
				n += i === "" ? `<${r}${a}/>` : `<${r}${a}>${i}</${r}>`;
			}
		} else if (typeof i == "object" && i) {
			let e = this.buildRawContent(i, t + 1), a = this.buildAttributesForStopNode(i);
			n += e === "" ? `<${r}${a}/>` : `<${r}${a}>${e}</${r}>`;
		} else n += `<${r}>${i}</${r}>`;
	}
	return n;
}, Qi.prototype.buildAttributesForStopNode = function(e) {
	if (!e || typeof e != "object") return "";
	let t = "";
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let n = e[this.options.attributesGroupName];
		for (let e in n) {
			if (!Object.prototype.hasOwnProperty.call(n, e)) continue;
			let r = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e, i = n[e];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Li(i) + "\"";
		}
	} else for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n)) continue;
		let r = this.isAttribute(n);
		if (r) {
			let i = e[n];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Li(i) + "\"";
		}
	}
	return t;
}, Qi.prototype.buildObjectNode = function(e, t, n, r) {
	if (e === "") return t[0] === "?" ? this.indentate(r) + "<" + t + n + "?" + this.tagEndChar : this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar;
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = "</" + t + this.tagEndChar, a = "";
		return t[0] === "?" && (a = "?", i = ""), (n || n === "") && e.indexOf("<") === -1 ? this.indentate(r) + "<" + t + n + a + ">" + e + i : this.options.commentPropName !== !1 && t === this.options.commentPropName && a.length === 0 ? this.indentate(r) + `<!--${Fi(e)}-->` + this.newLine : this.indentate(r) + "<" + t + n + a + this.tagEndChar + e + this.indentate(r) + i;
	}
}, Qi.prototype.closeTag = function(e) {
	let t = "";
	return this.options.unpairedTags.indexOf(e) === -1 ? t = this.options.suppressEmptyNode ? "/" : `></${e}` : this.options.suppressUnpairedNode || (t = "/"), t;
}, Qi.prototype.checkStopNode = function(e) {
	if (!this.stopNodeExpressions || this.stopNodeExpressions.length === 0) return !1;
	for (let t = 0; t < this.stopNodeExpressions.length; t++) if (e.matches(this.stopNodeExpressions[t])) return !0;
	return !1;
}, Qi.prototype.buildTextValNode = function(e, t, n, r, i) {
	if (this.options.cdataPropName !== !1 && t === this.options.cdataPropName) {
		let t = Ii(e);
		return this.indentate(r) + `<![CDATA[${t}]]>` + this.newLine;
	}
	if (this.options.commentPropName !== !1 && t === this.options.commentPropName) {
		let t = Fi(e);
		return this.indentate(r) + `<!--${t}-->` + this.newLine;
	}
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = this.options.tagValueProcessor(t, e);
		return i = this.replaceEntitiesValue(i), i = Y(i), i === "" ? this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar : this.indentate(r) + "<" + t + n + ">" + i + "</" + t + this.tagEndChar;
	}
}, Qi.prototype.replaceEntitiesValue = function(e) {
	if (e && e.length > 0 && this.options.processEntities) for (let t = 0; t < this.options.entities.length; t++) {
		let n = this.options.entities[t];
		e = e.replace(n.regex, n.val);
	}
	return e;
};
function ta(e) {
	return this.options.indentBy.repeat(e);
}
function na(e) {
	return e.startsWith(this.options.attributeNamePrefix) && e !== this.options.textNodeName ? e.substr(this.attrPrefixLen) : !1;
}
// node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js
var ra = Qi;
// web/mapper/upstream/packages/gpx/src/portable-route-data.ts
function ia(e) {
	return {
		version: 1,
		closed: e.closed,
		style: e.style,
		annotationTypes: e.annotationTypes,
		sections: e.sections.flatMap((t) => {
			let n = I(e, t.start), r = I(e, t.end);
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
			let n = I(e, t.anchor);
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
function aa(e) {
	if (typeof e == "string") try {
		let t = JSON.parse(e);
		return oa(t) ? t : void 0;
	} catch {
		return;
	}
}
function oa(e) {
	return ga(e) ? e.version === 1 && typeof e.closed == "boolean" && ua(e.style) && Array.isArray(e.annotationTypes) && e.annotationTypes.every(sa) && Array.isArray(e.sections) && e.sections.every(ca) && Array.isArray(e.markers) && e.markers.every(la) : !1;
}
function sa(e) {
	return ga(e) && typeof e.id == "string" && typeof e.label == "string" && typeof e.color == "string" && pa(e.icon);
}
function ca(e) {
	return ga(e) && typeof e.id == "string" && fa(e.startOffset) && fa(e.endOffset) && pa(e.annotationTypeId) && pa(e.name) && (e.style === void 0 || ua(e.style)) && (e.data === void 0 || ga(e.data));
}
function la(e) {
	return ga(e) && typeof e.id == "string" && fa(e.offset) && pa(e.kind) && pa(e.annotationTypeId) && pa(e.label) && (e.data === void 0 || ga(e.data));
}
function ua(e) {
	return ga(e) ? pa(e.color) && pa(e.casingColor) && pa(e.gradientColor) && (e.colorBy === void 0 || e.colorBy === "elevation" || e.colorBy === "grade") && (e.gradientColors === void 0 || Array.isArray(e.gradientColors) && e.gradientColors.length <= 8 && e.gradientColors.every((e) => typeof e == "string")) && (e.gradientMode === void 0 || [
		"blend",
		"bands",
		"ribbon"
	].includes(e.gradientMode)) && (e.direction === void 0 || da(e.direction)) && ma(e.opacity) && ma(e.width) && (e.dash === void 0 || Array.isArray(e.dash) && e.dash.every(ha)) : !1;
}
function da(e) {
	return ga(e) && (e.enabled === void 0 || typeof e.enabled == "boolean") && pa(e.color) && pa(e.haloColor) && ma(e.haloWidth) && pa(e.icon);
}
function fa(e) {
	return ha(e) && e >= 0 && e <= 1;
}
function pa(e) {
	return e === void 0 || typeof e == "string";
}
function ma(e) {
	return e === void 0 || ha(e);
}
function ha(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function ga(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
// web/mapper/upstream/packages/gpx/src/export-gpx-route.ts
var _a = new ra({
	attributeNamePrefix: "@_",
	format: !0,
	ignoreAttributes: !1,
	suppressEmptyNode: !0
});
function va(e, t = {}) {
	let n = x(Le(e), t.repeats, t.laps), r = n.points();
	if (r.length < 2) throw Error("A route requires at least two points to export.");
	let i = ia(e), a = n.spans.length > 1, o = /* @__PURE__ */ new Map(), s = (e, t) => n.distanceMeters > 0 ? (t.outputStartM + (e - t.startOffset) * n.baseDistance) / n.distanceMeters : 0, c = {
		...i,
		sections: n.spans.flatMap((e, t) => i.sections.flatMap((n) => {
			let r = Math.max(n.startOffset, e.startOffset), i = Math.min(n.endOffset, e.endOffset);
			return i > r ? [{
				...n,
				id: a ? `${n.id}-pass-${t + 1}` : n.id,
				startOffset: s(r, e),
				endOffset: s(i, e)
			}] : [];
		})),
		markers: i.markers.flatMap((e) => {
			let t = /* @__PURE__ */ new Set(), r = n.pointAtOffset(e.offset).coordinate;
			return n.spans.flatMap((n, i) => {
				if (e.offset < n.startOffset || e.offset > n.endOffset) return [];
				let c = s(e.offset, n), l = c.toFixed(10);
				if (t.has(l)) return [];
				t.add(l);
				let u = a ? `pass-${i + 1}:${e.id}` : e.id;
				return o.set(u, r), [{
					...e,
					id: u,
					offset: c
				}];
			});
		})
	};
	return _a.build({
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
				extensions: { "tm:route": { "#text": JSON.stringify(c) } }
			},
			wpt: c.markers.flatMap((e) => {
				let t = o.get(e.id);
				return t ? [{
					"@_lat": t.latitude,
					"@_lon": t.longitude,
					...e.label ? { name: e.label } : {}
				}] : [];
			}),
			trk: {
				name: e.name,
				trkseg: { trkpt: r.map(({ coordinate: e, elevation: t }) => ({
					"@_lat": e.latitude,
					"@_lon": e.longitude,
					...t === void 0 ? {} : { ele: t }
				})) }
			}
		}
	});
}
// web/mapper/upstream/packages/gpx/src/parse-gpx.ts
var ya = class extends Error {
	constructor(e) {
		super(e), this.name = "GpxParseError";
	}
}, ba = new Pi({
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
function xa(e) {
	let t;
	try {
		t = ba.parse(e);
	} catch (e) {
		throw new ya(e instanceof Error ? e.message : "GPX could not be parsed.");
	}
	let n = Ca(Ca(t).gpx), r = wa(n.trk)[0], i = wa(n.rte)[0], a = (r ? wa(r.trkseg).flatMap((e) => wa(e.trkpt)) : i ? wa(i.rtept) : []).flatMap(Sa);
	if (a.length < 2) throw new ya("A GPX route requires at least two valid points.");
	let o = Ea(r?.name ?? i?.name), s = aa(Ca(Ca(n.metadata).extensions).route);
	return {
		...o ? { name: o } : {},
		points: a,
		...s ? { routeData: s } : {}
	};
}
function Sa(e) {
	let t = Ta(e.lat), n = Ta(e.lon);
	if (t === void 0 || n === void 0) return [];
	let r = Ta(e.ele);
	return [{
		coordinate: pe(n, t),
		...r === void 0 ? {} : { elevation: r }
	}];
}
function Ca(e) {
	return typeof e == "object" && e ? e : {};
}
function wa(e) {
	return Array.isArray(e) ? e.map(Ca) : [];
}
function Ta(e) {
	let t = typeof e == "number" ? e : typeof e == "string" && e.trim() ? Number(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
}
function Ea(e) {
	return typeof e == "string" && e.trim() ? e.trim() : void 0;
}
// web/mapper/upstream/packages/gpx/src/import-gpx-route.ts
function Da(e, t) {
	let n = xa(e), r = t.createId ?? (() => crypto.randomUUID()), i = A({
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
	}, u = n.points.every(({ elevation: e }) => e !== void 0) ? n.points.map(({ elevation: e }) => e) : void 0, d = r(), f = {
		...i,
		closed: n.routeData?.closed ?? Oa(a.coordinate, o.coordinate),
		geometryLocked: !0,
		waypoints: [s, c],
		segments: [{
			id: d,
			startWaypointId: s.id,
			endWaypointId: c.id,
			geometry: l,
			source: { providerId: "gpx" },
			distanceMeters: at(l),
			...u ? { elevations: u } : {}
		}],
		...n.routeData ? {
			style: n.routeData.style,
			annotationTypes: n.routeData.annotationTypes
		} : {}
	};
	return n.routeData ? {
		...f,
		sections: n.routeData.sections.flatMap((e) => {
			let t = de(f, e.startOffset), n = de(f, e.endOffset);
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
			let t = de(f, e.offset);
			return t ? [{
				id: e.id,
				anchor: t,
				...e.kind ? { kind: e.kind } : {},
				...e.annotationTypeId ? { annotationTypeId: e.annotationTypeId } : {},
				...e.label ? { label: e.label } : {},
				...e.data ? { data: e.data } : {}
			}] : [];
		})
	} : f;
}
function Oa(e, t) {
	return e.longitude === t.longitude && e.latitude === t.latitude;
}
// web/mapper/upstream/editor/GpxTools.tsx
function ka({ editor: e, route: t }) {
	let [n, r] = (0, W.useState)();
	async function i(n) {
		let i = n.target.files?.[0];
		if (i) try {
			if (i.size > 5242880) throw Error("Choose a GPX file smaller than 5 MiB.");
			e.replaceDocument(Da(await i.text(), { id: t.id })), r(void 0);
		} catch (e) {
			r(rn(e, "GPX import failed."));
		} finally {
			n.target.value = "";
		}
	}
	function a() {
		let e = URL.createObjectURL(new Blob([va(t, H(t))], { type: "application/gpx+xml" })), n = document.createElement("a");
		n.href = e, n.download = `${t.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route"}.gpx`, n.click(), URL.revokeObjectURL(e);
	}
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "GPX import & export" }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Import GPX", /* @__PURE__ */ (0, G.jsx)("input", {
					type: "file",
					accept: ".gpx,application/gpx+xml",
					onChange: (e) => void i(e)
				})] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					disabled: !t.segments.length || !!Ue(t),
					onClick: a,
					children: "Export GPX"
				}),
				n && /* @__PURE__ */ (0, G.jsx)("p", {
					role: "alert",
					children: n
				}),
				t.geometryLocked && /* @__PURE__ */ (0, G.jsxs)("p", { children: [
					"Imported geometry is locked.",
					" ",
					/* @__PURE__ */ (0, G.jsx)("button", {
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
// web/mapper/upstream/packages/react/src/RouteContextMenu.tsx
function Aa({ registry: e, context: t, defaultActions: n = [], title: r, className: i, style: a, anchorPoint: o, boundary: s, renderIcon: c, onClose: l, children: u }) {
	let d = (0, W.useRef)(null), [f, p] = (0, W.useState)({
		left: 8,
		top: 8
	});
	(0, W.useLayoutEffect)(() => {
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
	let [m, h] = (0, W.useState)(), [g, _] = (0, W.useState)(), v = e.resolve(t, n);
	(0, W.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && l();
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [l]);
	function ee(e) {
		h(e.id), _(void 0), Promise.resolve(e.run()).then(() => {
			h(void 0), e.closeOnRun !== !1 && l();
		}).catch((e) => {
			h(void 0), _(e instanceof Error ? e.message : String(e));
		});
	}
	let y = /* @__PURE__ */ (0, G.jsxs)("div", {
		ref: d,
		className: i,
		style: o ? {
			...a,
			...f
		} : a,
		role: "dialog",
		"aria-label": "Route actions",
		children: [
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "route-context-menu-header",
				children: [r && /* @__PURE__ */ (0, G.jsx)("strong", { children: r }), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Close route actions",
					onClick: l,
					children: "×"
				})]
			}),
			u,
			v.map((e, t) => /* @__PURE__ */ (0, G.jsxs)("button", {
				type: "button",
				className: e.tone === "danger" ? "is-danger" : void 0,
				"data-action-group": e.group,
				"data-group-start": t > 0 && v[t - 1]?.group !== e.group ? "true" : void 0,
				disabled: e.disabled || m !== void 0,
				onClick: () => ee(e),
				children: [e.icon && c?.(e.icon), /* @__PURE__ */ (0, G.jsx)("span", { children: m === e.id ? "Working…" : e.label })]
			}, e.id)),
			g && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: g
			})
		]
	});
	return s ? (0, Dt.createPortal)(y, document.body) : y;
}
// web/mapper/upstream/packages/react/src/RouteMap.tsx
function ja({ document: e, renderer: t, ref: n, className: r, focusCoordinate: i, routeAlternatives: a = [], waypointsVisible: o = !0, onMapClick: s, onRendererError: c, onSegmentMove: l, onTargetActivate: u, onWaypointMove: d, onMarkerMove: f, onSectionBoundaryMove: p }) {
	let m = (0, W.useRef)(null), h = (0, W.useRef)(null), g = (0, W.useRef)({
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
	}, (0, W.useImperativeHandle)(n, () => ({
		fitToRoute: () => h.current?.fitToRoute(),
		focus: (e) => h.current?.focus(e)
	}), []), (0, W.useEffect)(() => {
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
	}, [t]), (0, W.useEffect)(() => {
		h.current?.setRouteAlternatives?.(a);
	}, [a]), (0, W.useEffect)(() => {
		h.current?.setWaypointVisibility?.(o);
	}, [o]), (0, W.useEffect)(() => {
		h.current?.setDocument(e);
	}, [e]), (0, W.useEffect)(() => {
		i && h.current?.focus(i);
	}, [i]), /* @__PURE__ */ (0, G.jsx)("div", {
		"aria-label": "Route map",
		className: r,
		ref: m,
		role: "region"
	});
}
// web/mapper/upstream/packages/react/src/use-editor-history-shortcuts.ts
function Ma(e) {
	(0, W.useEffect)(() => {
		function t(t) {
			t.defaultPrevented || t.altKey || !(t.metaKey || t.ctrlKey) || t.key.toLowerCase() !== "z" || Na(t.target) || (t.preventDefault(), t.shiftKey ? e.redo() : e.undo());
		}
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [e]);
}
function Na(e) {
	return e instanceof HTMLElement && !!e.closest("input, select, textarea, [contenteditable='true']");
}
// web/mapper/upstream/packages/react/src/use-route-draft.ts
function Pa(e, t, n = 500) {
	let [r, i] = (0, W.useState)("loading");
	return (0, W.useEffect)(() => {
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
// web/mapper/upstream/packages/react/src/use-route-editor.ts
function Fa(e) {
	let t = (0, W.useCallback)((t) => e.subscribe(() => t()), [e]), n = (0, W.useCallback)(() => e.document, [e]);
	return (0, W.useSyncExternalStore)(t, n, n);
}
// web/mapper/upstream/packages/react/src/use-route-planner.ts
function Ia(e) {
	return (0, W.useSyncExternalStore)((t) => e.subscribe(t), () => e.state);
}
// web/mapper/upstream/editor/LineSample.tsx
function La({ colors: e, mode: t = "blend", width: n = 5 }) {
	let r = (0, W.useId)(), i = "M6 26C25 26 21 10 42 10S56 26 76 26 88 10 110 10", a = e.flatMap((n, r) => {
		if (t === "bands") return [/* @__PURE__ */ (0, G.jsx)("stop", {
			offset: `${r / e.length * 100}%`,
			stopColor: n
		}, `${r}-a`), /* @__PURE__ */ (0, G.jsx)("stop", {
			offset: `${(r + 1) / e.length * 100}%`,
			stopColor: n
		}, `${r}-b`)];
		let i = e.length === 1 ? 0 : r / (e.length - 1) * 100;
		return [/* @__PURE__ */ (0, G.jsx)("stop", {
			offset: `${i}%`,
			stopColor: n
		}, r)];
	});
	return /* @__PURE__ */ (0, G.jsxs)("svg", {
		viewBox: "0 0 116 36",
		"aria-hidden": "true",
		focusable: "false",
		children: [/* @__PURE__ */ (0, G.jsx)("defs", { children: /* @__PURE__ */ (0, G.jsx)("linearGradient", {
			id: r,
			children: a
		}) }), t === "ribbon" ? e.map((t, n) => /* @__PURE__ */ (0, G.jsx)("path", {
			d: i,
			transform: `translate(0,${(n - (e.length - 1) / 2) * 1.8})`,
			fill: "none",
			stroke: t,
			strokeWidth: "1.8",
			strokeLinecap: "round"
		}, n)) : /* @__PURE__ */ (0, G.jsx)("path", {
			d: i,
			fill: "none",
			stroke: `url(#${r})`,
			strokeWidth: n,
			strokeLinecap: "round"
		})]
	});
}
// web/mapper/route-color-presets.ts
var Ra = [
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
	}
], za = [t, "#e4572e"], Ba = [{
	id: "solid",
	label: "Solid"
}, {
	id: "colors",
	label: "Colours"
}], Va = [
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
];
function Ha({ editor: e, route: t }) {
	let n = t.style.colorBy === "elevation" || t.style.colorBy === "grade", r = ue(t.style), i;
	n || (i = r ? "colors" : "solid");
	let a = r ?? (n ? m : void 0), o = t.style.gradientMode ?? "blend", s = {
		solid: [t.style.color ?? "#416c86"],
		colors: za
	}, c = (t, n) => e.execute({
		type: "route.style.update",
		style: t
	}, n ? { historyGroup: n } : void 0), l = (e, t) => c({
		gradientColors: e,
		gradientColor: void 0
	}, t), u = (e) => c({
		colorBy: void 0,
		gradientColors: e === "solid" ? void 0 : a ?? za,
		gradientColor: void 0
	});
	return /* @__PURE__ */ (0, G.jsx)("div", {
		className: "route-style-panel",
		children: /* @__PURE__ */ (0, G.jsxs)("section", {
			className: "control-body route-appearance",
			"aria-label": "Route appearance",
			children: [
				/* @__PURE__ */ (0, G.jsx)("div", {
					className: "route-line-preview",
					children: /* @__PURE__ */ (0, G.jsx)(La, {
						colors: a ?? [t.style.color ?? "#416c86"],
						mode: i === "solid" ? "blend" : o,
						width: t.style.width ?? 5
					})
				}),
				/* @__PURE__ */ (0, G.jsx)("div", {
					className: "route-appearance__modes",
					role: "radiogroup",
					"aria-label": "Route colour",
					style: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
					children: Ba.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
						type: "button",
						role: "radio",
						"aria-checked": i === e.id,
						onClick: () => i !== e.id && u(e.id),
						children: [/* @__PURE__ */ (0, G.jsx)(La, { colors: s[e.id] }), /* @__PURE__ */ (0, G.jsx)("span", { children: e.label })]
					}, e.id))
				}),
				n && /* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: "This route uses the retired elevation style. Choose Solid or Colours to change it."
				}),
				/* @__PURE__ */ (0, G.jsxs)("fieldset", {
					className: "route-pen-width",
					children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: "Stroke weight" }), /* @__PURE__ */ (0, G.jsx)("div", {
						role: "group",
						"aria-label": "Line width",
						children: [
							{
								label: "Fine",
								width: 3
							},
							{
								label: "Regular",
								width: 5
							},
							{
								label: "Bold",
								width: 8
							}
						].map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
							type: "button",
							"aria-pressed": (t.style.width ?? 5) === e.width,
							onClick: () => c({ width: e.width }),
							children: [/* @__PURE__ */ (0, G.jsx)("span", { style: {
								height: e.width,
								background: t.style.color ?? "#416c86"
							} }), /* @__PURE__ */ (0, G.jsx)("small", { children: e.label })]
						}, e.width))
					})]
				}),
				i === "solid" && /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Colour", /* @__PURE__ */ (0, G.jsx)(kt, {
					"aria-label": "Route color",
					value: t.style.color ?? "#416c86",
					onChange: (e, t) => c({ color: e }, t)
				})] }),
				i === "colors" && a && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsx)("div", {
						className: "route-presets",
						role: "group",
						"aria-label": "Colour presets",
						children: Ra.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
							type: "button",
							className: "route-preset",
							title: e.label,
							"aria-pressed": a.length === e.colors.length && a.every((t, n) => t.toLowerCase() === e.colors[n]),
							onClick: () => c({
								gradientColors: e.colors,
								gradientColor: void 0,
								gradientMode: e.mode
							}),
							children: [/* @__PURE__ */ (0, G.jsx)(La, {
								colors: e.colors,
								mode: e.mode
							}), /* @__PURE__ */ (0, G.jsx)("span", { children: e.label })]
						}, e.id))
					}),
					/* @__PURE__ */ (0, G.jsxs)("details", {
						className: "route-palette-editor",
						children: [
							/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Edit colours ", /* @__PURE__ */ (0, G.jsx)("small", { children: a.length })] }),
							/* @__PURE__ */ (0, G.jsx)("ol", {
								className: "route-color-list",
								"aria-label": "Route colours",
								children: a.map((e, t) => /* @__PURE__ */ (0, G.jsxs)("li", { children: [
									/* @__PURE__ */ (0, G.jsx)(kt, {
										"aria-label": `Colour ${t + 1}`,
										value: e,
										onChange: (e, n) => l(a.map((n, r) => r === t ? e : n), n)
									}),
									/* @__PURE__ */ (0, G.jsx)("button", {
										type: "button",
										className: "route-color-list__icon",
										"aria-label": `Move colour ${t + 1} up`,
										title: "Move up",
										disabled: t === 0,
										onClick: () => l(a.map((e, n) => n === t - 1 ? a[t] : n === t ? a[t - 1] : e)),
										children: "↑"
									}),
									/* @__PURE__ */ (0, G.jsx)("button", {
										type: "button",
										className: "route-color-list__icon",
										"aria-label": `Remove colour ${t + 1}`,
										title: "Remove",
										disabled: a.length <= 2,
										onClick: () => l(a.filter((e, n) => n !== t)),
										children: "×"
									})
								] }, t))
							}),
							/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								disabled: a.length >= 8,
								onClick: () => l([...a, a.at(-1) ?? "#416c86"]),
								children: a.length >= 8 ? "Up to 8 colours" : "Add colour"
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsx)("div", {
						className: "route-appearance__modes",
						role: "radiogroup",
						"aria-label": "How colours are drawn",
						style: { gridTemplateColumns: `repeat(${Va.length}, 1fr)` },
						children: Va.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
							type: "button",
							role: "radio",
							"aria-checked": o === e.id,
							title: e.hint,
							onClick: () => o !== e.id && c({ gradientMode: e.id }),
							children: [/* @__PURE__ */ (0, G.jsx)(La, {
								colors: a,
								mode: e.id
							}), /* @__PURE__ */ (0, G.jsx)("span", { children: e.label })]
						}, e.id))
					})
				] })
			]
		})
	});
}
// web/mapper/upstream/editor/MarkersEditor.tsx
function Ua({ editor: e, route: t, kinds: n }) {
	return t.markers.length === 0 ? null : /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group",
		open: !0,
		children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Markers ", /* @__PURE__ */ (0, G.jsx)("small", { children: t.markers.length })] }), /* @__PURE__ */ (0, G.jsx)("section", {
			className: "control-body",
			"aria-label": "Markers",
			children: /* @__PURE__ */ (0, G.jsx)("ul", { children: t.markers.map((t, r) => /* @__PURE__ */ (0, G.jsxs)("li", {
				className: "marker-settings-row",
				children: [
					/* @__PURE__ */ (0, G.jsx)("input", {
						"aria-label": `Marker ${r + 1} label`,
						defaultValue: t.label ?? "",
						placeholder: `Marker ${r + 1}`,
						onBlur: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							label: n.target.value.trim() || null
						})
					}, `${t.id}:${t.label}`),
					/* @__PURE__ */ (0, G.jsxs)("select", {
						"aria-label": `Marker ${r + 1} kind`,
						value: t.kind ?? "",
						onChange: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							kind: n.target.value || null
						}),
						children: [/* @__PURE__ */ (0, G.jsx)("option", {
							value: "",
							children: "Choose marker kind"
						}), n.values().map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					}),
					/* @__PURE__ */ (0, G.jsx)(At, {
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
// web/mapper/upstream/editor/LocationSearch.tsx
function Wa({ provider: e, onResult: t, onCurrentLocation: n }) {
	let [r, i] = (0, W.useState)(""), [a, o] = (0, W.useState)([]), [s, c] = (0, W.useState)(!1), [l, u] = (0, W.useState)(), d = (0, W.useRef)(void 0), f = (0, W.useRef)(void 0), p = (0, W.useRef)(0), [m, h] = (0, W.useState)(!1), [g, _] = (0, W.useState)(-1), [v, ee] = (0, W.useState)(!1);
	async function y() {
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
				t === p.current && !n.signal.aborted && u(rn(e, "Location search failed."));
			} finally {
				t === p.current && c(!1);
			}
		}
	}
	(0, W.useEffect)(() => (f.current?.abort(), ++p.current, o([]), _(-1), c(!1), u(void 0), !m && !v && r.trim().length >= 3 && (d.current = setTimeout(() => void y(), 300)), () => {
		clearTimeout(d.current), f.current?.abort(), ++p.current;
	}), [
		r,
		e,
		m,
		v
	]);
	function b(e) {
		clearTimeout(d.current), f.current?.abort(), ++p.current, ee(!0), o([]), c(!1), t(e);
	}
	function x(e) {
		e.preventDefault(), g >= 0 && a[g] ? b(a[g]) : m || y();
	}
	function S() {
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
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "control-card location-search",
		"aria-label": e ? "Find a place" : "Map location",
		children: [
			e && /* @__PURE__ */ (0, G.jsx)("h3", { children: "Find a place" }),
			e && /* @__PURE__ */ (0, G.jsxs)("form", {
				className: "inline-form",
				onSubmit: (e) => void x(e),
				children: [/* @__PURE__ */ (0, G.jsx)("input", {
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
						ee(!1), i(e.target.value);
					},
					onKeyDown: (e) => {
						e.key === "Escape" && (ee(!0), o([])), (e.key === "ArrowDown" || e.key === "ArrowUp") && a.length && (e.preventDefault(), _((t) => t < 0 ? e.key === "ArrowDown" ? 0 : a.length - 1 : (t + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length));
					}
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "submit",
					disabled: s || r.trim().length < 3,
					children: s ? "Searching…" : "Search"
				})]
			}),
			/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				onClick: S,
				children: "Use current location"
			}),
			l && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: l
			}),
			a.length > 0 && /* @__PURE__ */ (0, G.jsx)("ol", {
				id: "place-results",
				role: "listbox",
				"aria-label": "Places",
				"aria-busy": s,
				children: a.map((e, t) => /* @__PURE__ */ (0, G.jsx)("li", {
					role: "presentation",
					children: /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						role: "option",
						id: `place-result-${t}`,
						"aria-selected": g === t,
						onClick: () => b(e),
						children: e.label
					})
				}, `${e.id}:${e.coordinate.longitude}:${e.coordinate.latitude}:${t}`))
			}),
			e && /* @__PURE__ */ (0, G.jsx)("small", { children: "Search © Mapbox" })
		]
	});
}
// web/mapper/upstream/editor/RouteLegend.tsx
function Ga({ additionalEntries: e = [], route: t }) {
	if (t.segments.length === 0) return null;
	let n = We(t);
	return /* @__PURE__ */ (0, G.jsx)("aside", {
		className: "route-legend",
		"aria-label": "Route legend",
		children: /* @__PURE__ */ (0, G.jsxs)("ul", { children: [
			/* @__PURE__ */ (0, G.jsxs)("li", {
				className: "route-legend-route",
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: "route-legend-line",
					style: { background: ge(t) }
				}), /* @__PURE__ */ (0, G.jsx)("strong", { children: Xe(t) })]
			}),
			n.map((e) => /* @__PURE__ */ (0, G.jsxs)("li", { children: [/* @__PURE__ */ (0, G.jsx)("span", {
				className: "route-legend-marker",
				style: { background: e.color },
				children: e.icon ?? ""
			}), e.label] }, e.id)),
			e.map((e) => /* @__PURE__ */ (0, G.jsxs)("li", {
				title: e.description,
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: `route-legend-surface is-${e.decoration ?? "solid"}`,
					style: { backgroundColor: e.color }
				}), e.label]
			}, e.id))
		] })
	});
}
// web/mapper/upstream/editor/RouteVariantsEditor.tsx
function Ka({ editor: e, route: t, compare: n, onCompareChange: r }) {
	let i = t.variants ?? [], a = i.find(({ id: e }) => e === t.activeVariantId);
	function s() {
		e.execute({
			type: "variant.add",
			name: i.length === 0 ? t.name.trim() || "Main route" : o(a?.name || t.name, i),
			color: i.length === 0 ? t.style.color : an[i.length % an.length]
		});
	}
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group route-variant-options",
		children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "Variant options" }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body",
			children: [
				i.length > 1 && /* @__PURE__ */ (0, G.jsxs)("label", {
					className: "compare-toggle",
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "checkbox",
						checked: n,
						onChange: (e) => r(e.target.checked)
					}), "Compare variants on map"]
				}),
				a && /* @__PURE__ */ (0, G.jsxs)("fieldset", { children: [
					/* @__PURE__ */ (0, G.jsx)("legend", { children: "Active variant" }),
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						disabled: t.geometryLocked || t.segments.length === 0,
						onClick: s,
						children: "Duplicate variant"
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Variant name", /* @__PURE__ */ (0, G.jsx)("input", {
						defaultValue: Ke(a.name),
						onBlur: (t) => {
							let n = t.target.value.trim();
							n && n !== a.name && e.execute({
								type: "variant.update",
								variantId: a.id,
								name: n
							});
						}
					}, `${a.id}:${a.name}`)] }),
					/* @__PURE__ */ (0, G.jsx)(At, {
						label: "Remove variant",
						onClick: () => e.execute({
							type: "variant.remove",
							variantId: a.id
						})
					})
				] }),
				i.length === 0 && /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					disabled: t.waypoints.length === 0,
					onClick: s,
					children: "Create route variant"
				})
			]
		})]
	});
}
// web/mapper/upstream/editor/MapActionIcon.tsx
function qa({ name: e }) {
	let t = e.startsWith("marker") ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" }), /* @__PURE__ */ (0, G.jsx)("circle", {
		cx: "12",
		cy: "10",
		r: "2"
	})] }) : e.startsWith("branch") ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M6 3v5a4 4 0 0 0 4 4h8" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "m15 9 3 3-3 3" }),
		/* @__PURE__ */ (0, G.jsx)("path", { d: "M6 21v-5a4 4 0 0 1 4-4" })
	] }) : e.startsWith("section") ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "M4 16 9 6l6 12 5-10" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "M3 20h18" })] }) : e === "route.return" ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "M9 6 4 11l5 5" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "M4 11h11a5 5 0 0 1 0 10" })] }) : e.includes("refresh") ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("path", { d: "M20 7h-5V2" }), /* @__PURE__ */ (0, G.jsx)("path", { d: "M20 7a8 8 0 1 0 1 7" })] }) : /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("circle", {
		cx: "12",
		cy: "12",
		r: "5"
	}), /* @__PURE__ */ (0, G.jsx)("path", { d: "M12 4V2M12 22v-2M4 12H2M22 12h-2" })] });
	return /* @__PURE__ */ (0, G.jsx)("svg", {
		className: "route-action-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: t
	});
}
// web/mapper/upstream/editor/MarkerKindIcon.tsx
function Ja({ kind: e }) {
	return /* @__PURE__ */ (0, G.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ (0, G.jsx)("path", { d: {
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
// web/mapper/upstream/editor/MarkerKindPicker.tsx
function Ya({ editor: e, route: t, markerId: n, kinds: r }) {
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
	return /* @__PURE__ */ (0, G.jsxs)("div", {
		className: "marker-kind-picker",
		children: [
			/* @__PURE__ */ (0, G.jsxs)("label", { children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: ["Custom name ", /* @__PURE__ */ (0, G.jsx)("small", { children: "(optional)" })] }), /* @__PURE__ */ (0, G.jsx)("input", {
				defaultValue: i.label ?? "",
				placeholder: a?.label ?? "Name this stop",
				onBlur: (t) => e.execute({
					type: "marker.update",
					markerId: n,
					label: t.target.value.trim() || null
				})
			}, `${i.id}:${i.label}`)] }),
			/* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: "Choose a stop type"
			}),
			[...o].map(([t, r]) => /* @__PURE__ */ (0, G.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: t }), /* @__PURE__ */ (0, G.jsx)("div", {
				className: "marker-kind-options",
				children: r.map((t) => /* @__PURE__ */ (0, G.jsxs)("button", {
					type: "button",
					"aria-pressed": i.kind === t.id,
					title: t.description,
					onClick: () => e.execute({
						type: "marker.update",
						markerId: n,
						kind: t.id
					}),
					children: [/* @__PURE__ */ (0, G.jsx)("span", {
						style: { background: t.presentation?.color ?? "#475569" },
						children: /* @__PURE__ */ (0, G.jsx)(Ja, { kind: t.id })
					}), t.label]
				}, t.id))
			})] }, t)),
			a?.description && /* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: a.description
			}),
			a?.fields?.map((e) => /* @__PURE__ */ (0, G.jsx)("label", { children: e.type === "boolean" ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("input", {
				type: "checkbox",
				checked: i.data?.[e.key] === !0,
				onChange: (t) => l(e.key, t.target.checked)
			}), e.label] }) : e.type === "select" ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [e.label, /* @__PURE__ */ (0, G.jsxs)("select", {
				value: String(i.data?.[e.key] ?? ""),
				onChange: (t) => l(e.key, t.target.value),
				children: [/* @__PURE__ */ (0, G.jsx)("option", {
					value: "",
					children: "Not specified"
				}), e.options?.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
					value: e.value,
					children: e.label
				}, e.value))]
			})] }) : /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [e.label, /* @__PURE__ */ (0, G.jsx)("input", {
				type: e.type,
				defaultValue: String(i.data?.[e.key] ?? ""),
				placeholder: e.placeholder,
				onBlur: (t) => l(e.key, e.type === "number" ? Number.isFinite(t.target.valueAsNumber) ? t.target.valueAsNumber : void 0 : t.target.value)
			})] }) }, e.key)),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, G.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: "Show on routes" }), t.variants?.map((r) => {
				let i = r.id === t.activeVariantId;
				return /* @__PURE__ */ (0, G.jsxs)("label", { children: [
					/* @__PURE__ */ (0, G.jsx)("input", {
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
// web/mapper/upstream/editor/useRouteSurfaces.ts
function Xa({ route: e, enrichmentProvider: t, surfaceAnalysisAvailable: n, plannerStatus: r, hasUnroutedWaypoints: a }) {
	let o = e.segments.some(({ source: e }) => e?.providerId === "manual"), [s, c] = (0, W.useState)(), l = D(e), u = e.activeVariantId || "primary", d = (0, W.useMemo)(() => {
		if (n) return i(e) ?? re(e) ?? (s?.shape === l && s.variant === u ? s.facts : void 0);
	}, [
		e.segments,
		e.extensions,
		e.activeVariantId,
		s,
		n
	]), f = (0, W.useRef)(void 0), p = (0, W.useRef)(void 0), m = (0, W.useRef)(0);
	(0, W.useEffect)(() => {
		f.current?.abort();
		let t = i(e), s = `${e.activeVariantId || "primary"}:${D(e)}`;
		if (!n || o || !e.segments.length || t || r === "routing" || r === "error" || a || p.current === s) return;
		let c = Qe(e)?.complete, l = setTimeout(() => {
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
		o,
		a,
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
				shape: D(e),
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
// web/mapper/route-name.ts
function Za(e) {
	return e.trim() ? new TextEncoder().encode(e.trim()).length > 100 ? "That name is too long. Please shorten it." : "" : "Give your route a name before saving.";
}
function Qa(e, t) {
	let n = e.segments.find(({ id: e }) => e === t.segmentId);
	return n ? it(n.geometry, t.offset) : void 0;
}
var $a = (e, t) => I(e, t.start) !== void 0 && I(e, t.end) !== void 0;
function eo(e, t, n, r) {
	let i;
	for (let a of e.segments) {
		let o = ot(a.geometry, t), s = it(a.geometry, o);
		if (!s || et(s, t) > 30) continue;
		let c = {
			segmentId: a.id,
			offset: o
		}, l = Math.abs((I(e, c) ?? 0) * r - n);
		(!i || l < i.score) && (i = {
			anchor: c,
			score: l
		});
	}
	return i?.anchor;
}
function to(e, t) {
	let n = V(t);
	if (!n.length || n.every((e) => $a(t, e))) return {
		sections: n,
		removed: [],
		changed: !1
	};
	let r = st(e), i = st(t), a = [], o = [];
	for (let s of n) {
		if ($a(t, s)) {
			a.push(s);
			continue;
		}
		let n = Qa(e, s.start), c = Qa(e, s.end), l = I(e, s.start), u = I(e, s.end), d = n && l !== void 0 ? eo(t, n, l * r, i) : void 0, f = c && u !== void 0 ? eo(t, c, u * r, i) : void 0, p = d && I(t, d), m = f && I(t, f);
		d && f && p !== void 0 && m !== void 0 && m > p ? a.push({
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
function no(e, t) {
	let n = new Set(V(e).map(({ id: e }) => e));
	return t.filter((t) => !n.has(t.id) && $a(e, t));
}
// web/mapper/route-payload.ts
function ro(e, t) {
	let n = Za(e.name);
	if (n) throw Error(n);
	let r = (e, t) => {
		if (!e.segments.length || e.waypoints.length < 2) throw Error(`“${t}” needs a route with at least two waypoints before saving.`);
		if (e.waypoints.length > 600) throw Error(`“${t}” has ${e.waypoints.length} waypoints. The save limit is 600 per variant.`);
		H(e);
	};
	if (r(e, e.variants?.find((t) => t.id === e.activeVariantId)?.name || e.name), e.variants?.length) {
		let t = new ct(e);
		for (let n of e.variants) t.execute({
			type: "variant.select",
			variantId: n.id
		}, { history: "ignore" }), r(t.document, n.name);
	}
	return {
		document: Oe(e),
		rideType: t(e)
	};
}
// web/mapper/route-providers.ts
function io({ editor: e, mapboxToken: t, geocodingPermanent: n = !1, snapUrl: r, library: i, surfaceAnalysisAvailable: a, currentRideType: o }) {
	return {
		geocoder: t && n ? {
			id: "mapbox",
			async search(e, n) {
				let r = new URLSearchParams({
					q: e.query,
					limit: String(Math.min(e.limit || 5, 5)),
					permanent: "true",
					access_token: t
				}), i = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${r}`, {
					signal: n?.signal,
					cache: "no-store"
				});
				if (!i.ok) throw Error("Place search is unavailable. Try again.");
				let a = await i.json();
				return (Array.isArray(a.features) ? a.features : []).slice(0, 5).flatMap((e) => {
					let t = e.geometry?.coordinates, n = e.properties?.full_address || e.properties?.name;
					return !Array.isArray(t) || !Number.isFinite(t[0]) || !Number.isFinite(t[1]) || Math.abs(t[0]) > 180 || Math.abs(t[1]) > 90 || typeof n != "string" ? [] : [{
						id: String(e.id || n),
						label: n,
						coordinate: pe(t[0], t[1])
					}];
				});
			}
		} : void 0,
		createRoutingProvider: (e) => ({
			get id() {
				return `retki-${o(e)}`;
			},
			capabilities: {
				maximumWaypoints: 50,
				elevation: !0,
				alternatives: !1
			},
			async route(t, n) {
				if (t.waypoints.length > 50) throw Error("A route can contain up to 50 stops.");
				let { response: i, result: a } = await Wt((async () => {
					let i = await fetch(r, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({
							points: t.waypoints.map((e) => w(e)),
							rideType: o(e)
						})
					});
					return {
						response: i,
						result: await i.json()
					};
				})());
				if (!i.ok) throw Error(a.error || "A cycling route could not be found.");
				_(a.surface);
				let s = a.points.map((e) => ({
					coordinate: pe(e.lng, e.lat),
					elevation: e.elevation
				})), c = {
					type: "LineString",
					coordinates: s.map((e) => e.coordinate)
				}, l = s.every((e) => Number.isFinite(e.elevation)) ? s.map((e) => e.elevation) : void 0, u = {
					geometry: c,
					distanceMeters: a.distanceMeters,
					...l ? { elevations: l } : {}
				}, d = ne({
					Geometry: a.points.map((e) => [
						e.lng,
						e.lat,
						e.elevation
					]),
					Waypoints: t.waypoints.map((e) => w(e))
				}, "routed").segments.map((e) => ({
					geometry: e.geometry,
					distanceMeters: e.distanceMeters,
					elevations: e.elevations
				}));
				return { routes: [{
					...u,
					legs: d
				}] };
			}
		}),
		createEnrichmentProvider: () => ({
			id: "retki",
			async enrich(t, n) {
				if (!a) throw Error("Surface detection is not enabled yet.");
				let r = Qe(t), o;
				if (r?.complete) o = await f(t, r.report);
				else {
					let e = await fetch(`${i}/surface`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({ points: Ee(t) })
					});
					if (o = await e.json(), !e.ok) throw Error(o.error || "Surface analysis is unavailable.");
				}
				return _(o), !n?.signal?.aborted && D(e.document) === D(t) && e.document.activeVariantId === t.activeVariantId && e.execute({
					type: "route.extension.set",
					pluginId: "retki.surfaces",
					value: {
						...e.document.extensions?.["retki.surfaces"] || {},
						[t.activeVariantId || "primary"]: {
							geometry: D(t),
							report: o
						}
					}
				}, { history: "ignore" }), { facts: S(t, o) || [] };
			}
		})
	};
}
// web/mapper/route-session.ts
var ao = (e) => JSON.stringify(e ? {
	ID: e.ID,
	Revision: e.Revision
} : null), oo = class {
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
		}, this.identity = n, this.baseline = ao(n), this.savedDocument = e.document, this.savedJSON = JSON.stringify(e.document), this.encode = r;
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
		}, this.baseline = ao(o.route), this.savedDocument = t, this.savedJSON = JSON.stringify(t), this.creationKey = crypto.randomUUID(), this.creationConflict = !1, this.staleRestored = !1;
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
			return n !== null && (typeof n?.ID != "string" || !Number.isInteger(n?.Revision)) ? void 0 : (e.baseline = ao(n), e);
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
}, X = Se(document), Z = document.getElementById("route-builder"), so = Z.dataset.surfaceAnalysisEnabled === "true", co = Z.dataset.signedIn === "true", lo = Z.dataset.routesUrl || "/routes", uo = Z.dataset.routesApi || "/api/routes", fo = () => `${Z.dataset.loginUrl || "/login"}?next=${encodeURIComponent(location.pathname)}`, po = JSON.parse(document.getElementById("route-initial")?.textContent || "null"), mo = po?.RideType || "road", Q = new ct(n(po));
function ho(e = Q.document) {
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
	].includes(t?.primary) ? t.primary : mo;
}
Q.document.extensions?.["retki.routing"] || Q.execute({
	type: "route.extension.set",
	pluginId: "retki.routing",
	value: { primary: mo }
}, { history: "ignore" }), Q.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [], r = n.some((e) => e.type === "variant.add" && !!e.path), i = n.some((e) => e.type === "variant.add" || e.type === "variant.branch.add"), a = /* @__PURE__ */ new Set(["primary", ...(e.variants || []).map((e) => e.id)]), o = (t) => Object.fromEntries(Object.entries(e.extensions?.[t] || {}).filter(([e]) => a.has(e)));
	i && Q.execute({
		type: "route.extension.set",
		pluginId: "retki.circuit",
		value: {
			...o("retki.circuit"),
			[e.activeVariantId || "primary"]: r ? 1 : ye(e)
		}
	}, { history: "ignore" }), i && Q.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...o("retki.circuitSections"),
			[e.activeVariantId || "primary"]: r ? [] : V(e)
		}
	}, { history: "ignore" }), (!e.extensions?.["retki.routing"] || i) && Q.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...e.extensions?.["retki.routing"] || { primary: mo },
			[e.activeVariantId || "primary"]: ho(e)
		}
	}, { history: "ignore" });
});
var go = /* @__PURE__ */ new Set(), _o = (e) => (go.add(e), () => {
	go.delete(e);
}), vo = Q.document, yo = !1, bo = [];
Q.subscribe((e) => {
	if (yo) return;
	let t = vo;
	if (vo = e, t.segments === e.segments && !bo.length) return;
	let n = (t.activeVariantId ?? "") === (e.activeVariantId ?? "") ? to(t, e) : {
		sections: V(e),
		removed: [],
		changed: !1
	}, r = no(e, bo);
	if (!n.changed && !r.length) return;
	bo = [...bo.filter((e) => !r.includes(e)), ...n.removed].slice(-20);
	let i = [...n.sections, ...r].sort((t, n) => (I(e, t.start) ?? 0) - (I(e, n.start) ?? 0));
	yo = !0;
	try {
		Q.execute({
			type: "route.extension.set",
			pluginId: "retki.circuitSections",
			value: {
				...e.extensions?.["retki.circuitSections"] || {},
				[e.activeVariantId || "primary"]: i
			}
		}, { history: "ignore" });
	} finally {
		yo = !1, vo = Q.document;
	}
	n.removed.length && go.forEach((e) => e({ removed: n.removed.map((e, t) => e.name || `Circuit ${t + 1}`) }));
});
var xo = new oo({
	editor: Q,
	api: uo,
	initial: po,
	encode: (e) => ro(e, ho)
}), So = xo.draftStore, Co = () => xo.recoveryIsStale, wo = () => xo.recovery, To = (e) => xo.resolveRecovery(e), Eo = (e = !1) => xo.save(e), Do = (e) => xo.publish(e), Oo = /* @__PURE__ */ new Set();
function ko(e) {
	return Oo.add(e), () => {
		Oo.delete(e);
	};
}
var Ao = () => Oo.forEach((e) => e());
window.addEventListener("pagehide", () => {
	Ao(), So.save(Q.document).catch(() => {});
});
var jo = !1;
function Mo() {
	xo.discardForNewRoute(), jo = !0, location.assign("/");
}
async function No() {
	Ao(), jo = !0, await So.save(Q.document).catch(() => {}), location.assign(fo());
}
window.addEventListener("beforeunload", (e) => {
	Ao(), xo.dirty && !jo && (e.preventDefault(), e.returnValue = "");
});
var { geocoder: Po, createRoutingProvider: Fo, createEnrichmentProvider: Io } = io({
	editor: Q,
	mapboxToken: Z.dataset.mapboxToken || "",
	geocodingPermanent: Z.dataset.geocodingPermanent === "true",
	snapUrl: Z.dataset.snapUrl,
	library: uo,
	surfaceAnalysisAvailable: so,
	currentRideType: ho
});
function Lo(e) {
	mo = e;
	let t = Q.document;
	Q.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...t.extensions?.["retki.routing"] || {},
			[t.activeVariantId || "primary"]: e
		}
	});
}
// web/mapper/upstream/editor/RouteBuilder.tsx
var Ro = {
	build: "Route",
	stops: "Cafés",
	style: "Line",
	play: "Play"
}, zo = new cn(), Bo = new sn();
function Vo({ contextActions: e = Bo, createRenderer: t, panelHeader: n, routingPreferences: r, ridePlan: i, stopFinder: a, assistantPanel: o, playback: s, panelActions: c, mapTools: l, onEditSection: u, onSelectCircuit: d, onPickCircuit: f, nameValidationAttempt: p = 0 }) {
	let m = Fa(Q), [h] = (0, W.useState)(() => Fo()), [g] = (0, W.useState)(() => Io()), _ = (0, W.useMemo)(() => {
		let e = new ft(Q, h, {
			alternatives: 1,
			debounceMs: 100
		});
		return Q.document.segments.length && e.acceptCurrentGeometry(), e;
	}, [h]);
	Ma(Q);
	let [v, ee] = (0, W.useState)("build"), b = s ? [
		"build",
		"stops",
		"style",
		"play"
	] : [
		"build",
		"stops",
		"style"
	], [x, S] = (0, W.useState)(m.name), [te, ne] = (0, W.useState)(!1), C = (0, W.useRef)(null), w = te ? Za(x) : "", [T, E] = (0, W.useState)(!0);
	(0, W.useEffect)(() => {
		if (!p) return;
		ne(!0), E(!1);
		let e = requestAnimationFrame(() => C.current?.focus());
		return () => cancelAnimationFrame(e);
	}, [p]);
	let D = (0, W.useRef)(null), O = (0, W.useRef)(null), [k] = (0, W.useState)(() => t({
		assets: zo,
		markerKinds: me
	})), [A, re] = (0, W.useState)(), [ie, ae] = (0, W.useState)(!0), [oe, j] = (0, W.useState)("routed"), [se, ce] = (0, W.useState)(!1), M = (0, W.useRef)(void 0), [le, ue] = (0, W.useState)(), [N, P] = (0, W.useState)(), de = on({
		editor: Q,
		route: m,
		routingProvider: h,
		onStart: () => ae(!0),
		onMenuClose: () => P(void 0)
	}), { branchDraft: F, setBranchDraft: I, finishBranch: fe, finishBranchAtSegment: pe, cancelBranch: he } = de, L = Ia(_), [ge, _e] = (0, W.useState)(), R = Pa(Q, So), ve = (0, W.useMemo)(() => we(m), [m]), ye = ve.distance / 1e3, be = (0, W.useMemo)(() => tt(m), [m]), xe = new Set(m.segments.flatMap(({ startWaypointId: e, endWaypointId: t }) => [e, t])), z = m.waypoints.filter((e, t) => t > 0 && !xe.has(e.id)), Se = Xa({
		route: m,
		enrichmentProvider: g,
		surfaceAnalysisAvailable: so,
		plannerStatus: L.status,
		hasUnroutedWaypoints: z.length > 0
	}), B = N?.target, Ce = (0, W.useMemo)(() => en(m, {
		compareVariants: se,
		branchDraft: F,
		surfaceFacts: Se
	}), [
		F,
		se,
		m.activeVariantId,
		m.variantNetwork,
		m.variants,
		m.waypoints,
		m.style,
		Se
	]);
	(0, W.useEffect)(() => S(m.name), [m.name]), (0, W.useEffect)(() => ko(() => {
		let e = C.current?.value;
		if (e === void 0 || e === Q.document.name) return;
		let t = e.trim();
		t !== Q.document.name && Q.execute({
			type: "route.rename",
			name: t
		});
	}), [Q]), (0, W.useEffect)(() => () => _.destroy(), [_]), (0, W.useEffect)(() => {
		if (L.status === "success") {
			M.current = void 0;
			return;
		}
		if (L.status !== "error") return;
		let e = M.current;
		e && (M.current = void 0, Q.document === e.document && (ue({
			coordinate: e.coordinate,
			message: L.error.message
		}), Q.undo()));
	}, [L]);
	function Te() {
		let e = x.trim();
		ne(!0), e !== m.name && Q.execute({
			type: "route.rename",
			name: e
		}), S(e);
	}
	function Ee(e) {
		e.preventDefault(), Te();
	}
	function De(e) {
		if (_.state.status === "routing") return;
		ue(void 0);
		let t = m.waypoints.length, n = m.waypoints.at(-1), r = Q.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${t + 1}`
		}), i = r.waypoints.at(-1);
		n && i && (M.current = {
			document: r,
			coordinate: e
		});
	}
	function Oe(e) {
		ue(void 0);
		let t = Q.document.waypoints.at(-1), n = Q.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${m.waypoints.length + 1}`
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
			distanceMeters: et(t.coordinate, r.coordinate)
		};
		Q.execute({
			type: "segments.replace",
			segments: [...n.segments, i]
		}, { history: "ignore" }), _.acceptCurrentGeometry();
	}
	function ke() {
		m.closed ? Q.execute({ type: "route.openLoop" }) : Q.execute({ type: "route.closeLoop" });
	}
	function Ae(e, t) {
		Q.execute({
			type: "waypoint.move",
			waypointId: e,
			coordinate: t
		});
	}
	function je(e) {
		oe === "manual" ? Oe(e) : De(e);
	}
	function V(e, t, n = "waypoint") {
		if (_.state.status === "routing") return;
		let r = m.segments.find(({ id: t }) => t === e);
		if (!r) return;
		let i = {
			segmentId: e,
			offset: ot(r.geometry, t)
		};
		if (n === "marker") {
			let e = Q.execute({
				type: "marker.add",
				anchor: i
			}).markers.at(-1)?.id;
			e && N && P({
				...N,
				target: {
					kind: "marker",
					markerId: e
				}
			});
		} else Q.execute({
			type: "waypoint.insert",
			segmentId: e,
			coordinate: it(r.geometry, i.offset) ?? t,
			name: `Waypoint ${m.waypoints.length + 1}`
		});
	}
	function Me(e) {
		Q.execute({
			type: "waypoint.remove",
			waypointId: e
		});
	}
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "editor-workspace",
		"aria-label": "Route editor",
		children: [
			R === "error" && /* @__PURE__ */ (0, G.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: "Local draft recovery is unavailable."
			}),
			F && /* @__PURE__ */ (0, G.jsxs)("p", {
				className: `notice${F.error ? " is-error" : ""}`,
				role: "status",
				children: [
					F.error ?? `${F.via.length} shaping point${F.via.length === 1 ? "" : "s"} added.`,
					" ",
					F.status === "drawing" && F.via.length > 0 && /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						onClick: () => I({
							...F,
							via: F.via.slice(0, -1),
							error: void 0
						}),
						children: "Undo point"
					}),
					" ",
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						onClick: he,
						children: "Cancel branch"
					})
				]
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "editor-layout",
				children: [
					/* @__PURE__ */ (0, G.jsx)(Xt, {
						route: m,
						editor: Q,
						distanceKm: ye,
						climbingM: be ? ve.gain ?? be.gainMeters : void 0,
						pointsVisible: ie,
						onTogglePoints: () => ae((e) => !e),
						onToggleLoop: ke,
						mapSettings: l,
						onFit: () => D.current?.fitToRoute(),
						onClear: () => {
							let e = Q.execute({ type: "route.clear" });
							So.save(e).catch(() => void 0), he();
						}
					}),
					/* @__PURE__ */ (0, G.jsxs)("div", {
						ref: O,
						className: "route-map-shell",
						children: [
							/* @__PURE__ */ (0, G.jsx)(ja, {
								ref: D,
								className: "route-map",
								document: m,
								renderer: k,
								routeAlternatives: Ce,
								waypointsVisible: ie,
								onMapClick: (e) => {
									f ? (P(void 0), f(e)) : (P(void 0), F?.status === "drawing" ? I({
										...F,
										via: [...F.via, e],
										error: void 0
									}) : F?.status !== "routing" && (m.geometryLocked || (oe === "manual" ? Oe(e) : De(e))));
								},
								onRendererError: (e) => re(e.message),
								onTargetActivate: (e, t, n, r) => {
									if (f) P(void 0), r === "primary" && f(t);
									else if (F?.status === "drawing" && r === "primary") {
										if (e.kind === "waypoint") {
											fe(e.waypointId);
											return;
										}
										if (e.kind === "segment") {
											pe(e.segmentId, t);
											return;
										}
										I({
											...F,
											via: [...F.via, t],
											error: void 0
										}), P(void 0);
									} else if (e.kind === "alternative") {
										let [t, n] = e.alternativeId.split(":", 2);
										if (t === "variant" && n) Q.execute({
											type: "variant.select",
											variantId: n
										});
										else if (t === "branch" && n && m.activeVariantId) Q.execute({
											type: "variant.branch.assign",
											variantId: m.activeVariantId,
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
									F || V(e, t);
								},
								onWaypointMove: (e, t) => {
									!F && !m.geometryLocked && Ae(e, t);
								},
								onMarkerMove: (e, t) => {
									let n = y(m, t);
									n && Q.execute({
										type: "marker.update",
										markerId: e,
										anchor: n
									});
								},
								onSectionBoundaryMove: (e, t, n) => {
									if (!X.sections) return;
									let r = y(m, n);
									r && Q.execute({
										type: "section.update",
										sectionId: e,
										[t]: r
									});
								}
							}),
							N && /* @__PURE__ */ (0, G.jsx)(Aa, {
								registry: e,
								context: {
									document: m,
									target: N.target,
									coordinate: N.coordinate
								},
								defaultActions: Qt({
									sectionsEnabled: X.sections,
									route: m,
									routeAction: N,
									editor: Q,
									planner: _,
									branch: de,
									onEditSection: u,
									setRouteAction: P,
									extendRouteAt: je,
									addWaypointAt: De,
									applyRouteAction: V,
									removeWaypoint: Me
								}),
								title: $t(m, N),
								renderIcon: (e) => /* @__PURE__ */ (0, G.jsx)(qa, { name: e }),
								className: "route-action-popup",
								onClose: () => P(void 0),
								anchorPoint: N.screenPoint,
								boundary: O.current,
								children: B?.kind === "marker" && /* @__PURE__ */ (0, G.jsx)(G.Fragment, { children: /* @__PURE__ */ (0, G.jsx)(Ya, {
									editor: Q,
									route: m,
									markerId: B.markerId,
									kinds: me
								}) })
							}),
							/* @__PURE__ */ (0, G.jsx)(Ga, {
								route: X.sections ? m : {
									...m,
									sections: []
								},
								additionalEntries: Je(Se ?? [])
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("aside", {
						className: "editor-panel",
						"aria-label": "Route controls",
						"data-collapsed": T,
						children: [
							/* @__PURE__ */ (0, G.jsxs)("button", {
								type: "button",
								className: "retki-mobile-drawer-toggle",
								"aria-label": T ? "Edit route" : "Hide route controls",
								"aria-expanded": !T,
								onClick: () => E(!T),
								children: [T ? "Edit" : "Hide route controls", /* @__PURE__ */ (0, G.jsx)("span", {
									"aria-hidden": "true",
									children: T ? "＋" : "−"
								})]
							}),
							n,
							/* @__PURE__ */ (0, G.jsxs)("form", {
								className: "route-identity",
								"aria-label": "Route name",
								onSubmit: Ee,
								children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: [/* @__PURE__ */ (0, G.jsx)("span", {
									className: "visually-hidden",
									children: "Route name"
								}), /* @__PURE__ */ (0, G.jsx)("input", {
									ref: C,
									"aria-label": "Route name",
									placeholder: "Name your route",
									value: x,
									maxLength: 100,
									required: !0,
									onInvalid: () => ne(!0),
									"aria-invalid": !!w,
									"aria-describedby": w ? "route-name-error" : void 0,
									onChange: (e) => S(e.target.value),
									onBlur: Te,
									onKeyDown: (e) => {
										e.key === "Escape" && (e.preventDefault(), S(m.name));
									}
								})] }), w && /* @__PURE__ */ (0, G.jsx)("p", {
									id: "route-name-error",
									className: "route-name-error",
									role: "alert",
									children: w
								})]
							}),
							/* @__PURE__ */ (0, G.jsxs)("div", {
								className: "studio-overview",
								"aria-label": "Route overview",
								children: [/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsxs)("strong", { children: [ye.toFixed(1), /* @__PURE__ */ (0, G.jsx)("small", { children: " km" })] }), /* @__PURE__ */ (0, G.jsx)("span", { children: "Distance" })] }), /* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsxs)("strong", { children: [be ? Math.round(ve.gain ?? be.gainMeters) : "—", /* @__PURE__ */ (0, G.jsx)("small", { children: " m" })] }), /* @__PURE__ */ (0, G.jsx)("span", { children: "Climbing" })] })]
							}),
							r,
							/* @__PURE__ */ (0, G.jsx)("div", {
								className: "studio-tabs",
								role: "tablist",
								"aria-label": "Route tools",
								children: b.map((e, t, n) => /* @__PURE__ */ (0, G.jsx)("button", {
									id: `studio-tab-${e}`,
									role: "tab",
									type: "button",
									"aria-selected": v === e,
									"aria-controls": `studio-panel-${e}`,
									tabIndex: v === e ? 0 : -1,
									onClick: () => ee(e),
									onKeyDown: (e) => {
										let r = e.key === "ArrowRight" ? (t + 1) % n.length : e.key === "ArrowLeft" ? (t + n.length - 1) % n.length : e.key === "Home" ? 0 : e.key === "End" ? n.length - 1 : -1;
										r < 0 || (e.preventDefault(), ee(n[r]), e.currentTarget.parentElement?.querySelectorAll("[role=\"tab\"]")[r]?.focus());
									},
									children: Ro[e]
								}, e))
							}),
							(m.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, G.jsxs)("label", {
								className: "route-variant-picker",
								children: [/* @__PURE__ */ (0, G.jsx)("span", { children: "Editing variant" }), /* @__PURE__ */ (0, G.jsx)("select", {
									"aria-label": "Active route variant",
									value: m.activeVariantId,
									onChange: (e) => Q.execute({
										type: "variant.select",
										variantId: e.target.value
									}),
									children: m.variants?.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
										value: e.id,
										children: Ke(e.name)
									}, e.id))
								})]
							}),
							/* @__PURE__ */ (0, G.jsxs)("div", {
								className: "editor-panel__scroll",
								children: [
									R === "recovered" && /* @__PURE__ */ (0, G.jsx)("p", {
										className: "draft-recovery-notice",
										role: "status",
										children: "Recovered your local draft. Save to keep these changes."
									}),
									R === "error" && /* @__PURE__ */ (0, G.jsx)("p", {
										className: "notice is-error",
										role: "alert",
										children: "Local recovery is unavailable. Save your route or download GPX before closing this tab."
									}),
									o,
									/* @__PURE__ */ (0, G.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-build",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-build",
										hidden: v !== "build",
										children: [
											/* @__PURE__ */ (0, G.jsx)(Wa, {
												provider: Po,
												onResult: (e) => {
													D.current?.focus(e.coordinate), m.waypoints.length === 0 && De(e.coordinate);
												},
												onCurrentLocation: (e) => D.current?.focus(e)
											}),
											A && /* @__PURE__ */ (0, G.jsxs)("p", {
												className: "notice is-error",
												role: "alert",
												children: ["Map rendering failed: ", A]
											}),
											/* @__PURE__ */ (0, G.jsxs)("details", {
												className: "control-group",
												children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Drawing options ", /* @__PURE__ */ (0, G.jsxs)("small", { children: [m.waypoints.length, " points"] })] }), /* @__PURE__ */ (0, G.jsx)("div", {
													className: "control-body",
													children: /* @__PURE__ */ (0, G.jsxs)("fieldset", {
														className: "route-drawing-mode",
														children: [
															/* @__PURE__ */ (0, G.jsx)("legend", { children: "Drawing mode" }),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																"aria-pressed": oe === "routed",
																onClick: () => j("routed"),
																children: "Follow cycling paths"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																"aria-pressed": oe === "manual",
																onClick: () => j("manual"),
																children: "Draw straight lines"
															}),
															/* @__PURE__ */ (0, G.jsx)("small", { children: oe === "manual" ? "Use short clicks to trace a legal trail missing from routing data." : "New points follow roads and trails allowed by the routing provider." })
														]
													})
												})]
											}),
											i,
											X.crits && m.waypoints.length >= 2 && /* @__PURE__ */ (0, G.jsxs)("details", {
												className: "control-group",
												children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Laps for crits & loops ", /* @__PURE__ */ (0, G.jsx)("span", {
													className: "control-optional",
													children: "Optional"
												})] }), /* @__PURE__ */ (0, G.jsx)("div", {
													className: "control-body",
													children: /* @__PURE__ */ (0, G.jsx)(tn, {
														route: m,
														editor: Q,
														onSelect: d
													})
												})]
											}),
											/* @__PURE__ */ (0, G.jsx)(Ka, {
												editor: Q,
												route: m,
												compare: se,
												onCompareChange: ce
											}),
											/* @__PURE__ */ (0, G.jsx)(ka, {
												editor: Q,
												route: m
											}),
											L.status === "routing" && /* @__PURE__ */ (0, G.jsx)("p", {
												className: "notice",
												role: "status",
												children: "Calculating route…"
											}),
											L.status === "error" && L.error !== ge && !le && /* @__PURE__ */ (0, G.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [/* @__PURE__ */ (0, G.jsxs)("p", { children: ["Routing failed: ", L.error.message] }), /* @__PURE__ */ (0, G.jsxs)("div", {
													className: "notice-actions",
													children: [
														/* @__PURE__ */ (0, G.jsx)("button", {
															type: "button",
															onClick: () => _.recalculate(),
															children: "Try again"
														}),
														/* @__PURE__ */ (0, G.jsx)("button", {
															type: "button",
															onClick: () => _e(L.error),
															children: "Dismiss"
														}),
														z.length > 0 && /* @__PURE__ */ (0, G.jsxs)("button", {
															type: "button",
															onClick: () => Q.executeAll(z.map(({ id: e }) => ({
																type: "waypoint.remove",
																waypointId: e
															}))),
															children: [
																"Remove ",
																z.length,
																" unrouted ",
																z.length === 1 ? "point" : "points"
															]
														})
													]
												})]
											}),
											le && /* @__PURE__ */ (0, G.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [
													/* @__PURE__ */ (0, G.jsx)("p", { children: "The last point was removed because it could not be connected." }),
													/* @__PURE__ */ (0, G.jsx)("small", { children: le.message }),
													/* @__PURE__ */ (0, G.jsxs)("div", {
														className: "notice-actions",
														children: [
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => De(le.coordinate),
																children: "Try routing again"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => {
																	j("manual"), Oe(le.coordinate);
																},
																children: "Connect manually"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => ue(void 0),
																children: "Dismiss"
															})
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ (0, G.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-stops",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-stops",
										hidden: v !== "stops",
										children: [a?.(_, ie), /* @__PURE__ */ (0, G.jsx)(Ua, {
											editor: Q,
											route: m,
											kinds: me
										})]
									}),
									/* @__PURE__ */ (0, G.jsx)("div", {
										className: "studio-page",
										id: "studio-panel-style",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-style",
										hidden: v !== "style",
										children: /* @__PURE__ */ (0, G.jsx)(Ha, {
											editor: Q,
											route: m
										})
									}),
									s && /* @__PURE__ */ (0, G.jsx)("div", {
										className: "studio-page",
										id: "studio-panel-play",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-play",
										hidden: v !== "play",
										children: s
									})
								]
							}),
							c && /* @__PURE__ */ (0, G.jsx)("footer", {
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
// web/mapper/RoutingPreferences.tsx
var Ho = [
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
function Uo({ value: e, onChange: t }) {
	return /* @__PURE__ */ (0, G.jsxs)("fieldset", {
		className: "routing-preferences",
		"aria-describedby": "routing-profile-hint",
		title: "Applies to new and recalculated legs",
		children: [
			/* @__PURE__ */ (0, G.jsx)("legend", { children: "Route for" }),
			/* @__PURE__ */ (0, G.jsx)("div", {
				className: "routing-preferences__choices",
				children: Ho.map((n) => /* @__PURE__ */ (0, G.jsxs)("label", {
					title: n.description,
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "radio",
						name: "routing-profile",
						value: n.value,
						checked: e === n.value,
						onChange: () => t(n.value)
					}), /* @__PURE__ */ (0, G.jsx)("span", { children: n.label })]
				}, n.value))
			}),
			/* @__PURE__ */ (0, G.jsx)("p", {
				id: "routing-profile-hint",
				className: "visually-hidden",
				children: "Applies to new and recalculated legs."
			})
		]
	});
}
// web/mapper/ShareRoute.tsx
function Wo({ publication: e, publish: t, onChange: n }) {
	let [r, i] = (0, W.useState)(!1), [a, o] = (0, W.useState)(""), [s, c] = (0, W.useState)(""), l = e.publicURL ? new URL(e.publicURL, location.origin).href : "";
	(0, W.useEffect)(() => {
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
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "retki-share retki-share--inline",
		"aria-label": "Share route",
		children: [
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-share__inline-actions",
				children: [/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					className: "retki-share__direct",
					disabled: r,
					"aria-busy": r,
					onClick: () => void d(),
					children: r ? "Sharing…" : "Share"
				}), e.published && l && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("a", {
					className: "retki-share__icon",
					href: l,
					target: "_blank",
					rel: "noopener",
					"aria-label": "Open public page",
					title: "Open public page",
					children: /* @__PURE__ */ (0, G.jsx)("svg", {
						viewBox: "0 0 24 24",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, G.jsx)("path", { d: "M14 4h6v6m0-6L10 14M10 4H4v16h16v-6" })
					})
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					className: "retki-share__icon",
					disabled: r,
					onClick: () => void f(),
					"aria-label": "Stop sharing",
					title: "Stop sharing",
					children: /* @__PURE__ */ (0, G.jsx)("svg", {
						viewBox: "0 0 24 24",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, G.jsx)("path", { d: "m3 3 18 18M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2" })
					})
				})] })]
			}),
			s && /* @__PURE__ */ (0, G.jsx)("p", {
				className: "retki-share__status",
				role: "status",
				children: s
			}),
			a && /* @__PURE__ */ (0, G.jsx)("input", {
				className: "retki-share__manual-link",
				readOnly: !0,
				value: a,
				"aria-label": "Public link",
				onFocus: (e) => e.currentTarget.select()
			})
		]
	});
}
// web/mapper/stop-clusters.ts
var Go = "retki-search-places", Ko = "retki-search-places-loader";
function qo(e, t, n, r, i) {
	let a = !1, o = /* @__PURE__ */ new Map(), s = {
		type: "FeatureCollection",
		features: t.map((e, t) => ({
			type: "Feature",
			geometry: {
				type: "Point",
				coordinates: [e.longitude, e.latitude]
			},
			properties: { index: t }
		}))
	};
	function c() {
		if (a || !e.getSource(Go) || !e.isSourceLoaded(Go)) return;
		let s = /* @__PURE__ */ new Set(), c = e.getBounds();
		for (let l of e.querySourceFeatures(Go)) {
			if (l.geometry.type !== "Point") continue;
			let u = l.geometry.coordinates;
			if (c && !c.contains(u)) continue;
			let d = l.properties.cluster === !0, f = d ? `cluster:${l.properties.cluster_id}` : `place:${l.properties.index}`;
			if (s.has(f)) continue;
			s.add(f);
			let p = o.get(f);
			if (p) {
				p.setLngLat(u);
				continue;
			}
			let m = document.createElement("button");
			if (m.type = "button", d) {
				let t = Number(l.properties.point_count);
				m.className = "retki-stop-cluster", m.textContent = String(t), m.setAttribute("aria-label", `Zoom in to see ${t} places`), m.title = `${t} nearby places. Click to zoom in.`, m.addEventListener("click", (t) => {
					t.stopPropagation();
					let n = e.getSource(Go);
					n && n.getClusterExpansionZoom(Number(l.properties.cluster_id), (t, r) => {
						a || e.getSource(Go) !== n || (t ? i(`These places couldn't be expanded. Zoom in to see them. ${t.message}`) : e.easeTo({
							center: u,
							zoom: r,
							duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350
						}));
					});
				});
			} else {
				let e = t[Number(l.properties.index)];
				m.className = `retki-stop-icon retki-stop-icon--${e.kind} retki-stop-pin`, m.innerHTML = ze(e.kind), m.setAttribute("aria-label", `Show ${e.name || L[e.kind]}`), m.title = `${e.name || L[e.kind]} · ${(e.distanceAlongMeters / 1e3).toFixed(1)} km`, m.addEventListener("click", (t) => {
					t.stopPropagation(), r(e);
				});
			}
			o.set(f, n(m).setLngLat(u).addTo(e));
		}
		for (let [e, t] of o) s.has(e) || (t.remove(), o.delete(e));
	}
	function l() {
		a || (o.forEach((e) => e.remove()), o.clear(), e.getSource(Go) || e.addSource(Go, {
			type: "geojson",
			data: s,
			cluster: !0,
			clusterRadius: 48,
			clusterMaxZoom: 17
		}), e.getLayer(Ko) || e.addLayer({
			id: Ko,
			type: "circle",
			source: Go,
			paint: {
				"circle-radius": 1,
				"circle-opacity": 0
			}
		}), c());
	}
	let u = (e) => {
		e.sourceId === Go && c();
	}, d = () => {
		!e.getSource(Go) && e.isStyleLoaded() && l();
	};
	return e.on("idle", d), e.on("style.load", l), e.on("sourcedata", u), e.on("moveend", c), e.isStyleLoaded() && l(), () => {
		a = !0, e.off("idle", d), e.off("style.load", l), e.off("sourcedata", u), e.off("moveend", c), o.forEach((e) => e.remove()), o.clear(), e.getLayer(Ko) && e.removeLayer(Ko), e.getSource(Go) && e.removeSource(Go);
	};
}
// web/mapper/StopsFinder.tsx
var Jo = (e) => `${(e / 1e3).toFixed(1)} km`, Yo = 3e4, Xo = (e) => e.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(), Zo = ["cafe", "food"], Qo = (e, t) => e === "cafe" ? `${t} ${t === 1 ? "café" : "cafés"}` : `${t} food`;
function $o({ route: e, editor: t, planner: n, api: r, getMap: i, markersVisible: a = !0 }) {
	let [o, s] = (0, W.useState)(), [c, l] = (0, W.useState)(""), [u, d] = (0, W.useState)(""), [f, p] = (0, W.useState)(["cafe"]), [m, h] = (0, W.useState)(!1), g = (0, W.useRef)(void 0), [_, v] = (0, W.useState)(!1), [ee, b] = (0, W.useState)(), [x, S] = (0, W.useState)(), te = Ia(n).status === "routing";
	(0, W.useEffect)(() => () => g.current?.abort(), []);
	let ne = (0, W.useRef)(void 0), C = e.segments.length ? D(e) : "", w = !!o && o.key !== C, T = (0, W.useMemo)(() => [...o?.amenities ?? []].sort((e, t) => e.distanceAlongMeters - t.distanceAlongMeters), [o]), E = (0, W.useMemo)(() => {
		let e = Xo(u);
		return e ? T.filter((t) => Xo(`${t.name ?? ""} ${t.address ?? ""}`).includes(e)) : T;
	}, [T, u]);
	(0, W.useEffect)(() => (l(""), v(!1), () => ne.current?.abort()), [C, f]), (0, W.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Marker;
		if (a && e && t && E.length) return qo(e, E, (e) => new t({ element: e }), S, l);
	}, [
		E,
		a,
		i
	]);
	let O = (0, W.useCallback)(async (t, n) => {
		let i = await fetch(`${r}/amenities?only=${t}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ points: Ee(e) }),
			signal: AbortSignal.any([n, AbortSignal.timeout(Yo)])
		}), a;
		try {
			a = await i.json();
		} catch (e) {
			throw e instanceof SyntaxError ? i.status === 504 ? Error("Café and food search timed out. Try again in a minute.") : i.ok ? Error("The stop search returned an invalid response. Try again.") : Error(`Café and food search is temporarily unavailable (HTTP ${i.status}). Try again in a minute.`) : e;
		}
		if (!i.ok) throw Error(a.error || "Stops couldn’t be found. Try again.");
		if (a.placesUnavailable) throw Error(`${t === "cafe" ? "Cafés" : "Food places"} couldn’t be checked right now.`);
		if (!Array.isArray(a.amenities)) throw Error("The stop search returned an incomplete response. Try again.");
		return a.amenities;
	}, [r, e]), k = (0, W.useCallback)(() => {
		ne.current?.abort();
		let e = new AbortController();
		ne.current = e, l(""), v(!0), Promise.allSettled(f.map((t) => O(t, e.signal))).then((t) => {
			if (e.signal.aborted) return;
			let n = [], r = /* @__PURE__ */ new Set(), i = !1;
			for (let e of t) e.status === "fulfilled" ? (i = !0, n.push(...e.value)) : r.add(e.reason instanceof Error ? e.reason.message : String(e.reason));
			l(Array.from(r).join(" ")), i && s({
				key: C,
				amenities: n
			}), v(!1);
		});
	}, [
		O,
		C,
		f
	]);
	async function A(e) {
		if (g.current || te) return;
		let r = pe(e.longitude, e.latitude), i = t.document, a = y(i, r);
		if (!a) return;
		let o = e.name || L[e.kind];
		b(void 0), l("");
		let s = new AbortController();
		g.current = s, h(!0);
		let c = st(i);
		try {
			let t = await n.insertWaypoint({
				type: "waypoint.insert",
				segmentId: a.segmentId,
				coordinate: r,
				name: o,
				data: U(e)
			}, s.signal);
			if (s.signal.aborted) return;
			let i = st(t) - c;
			b({ text: `Added “${o}” to the route (${i >= 0 ? "+" : "−"}${Jo(Math.abs(i))}).` });
		} catch (e) {
			s.signal.aborted || l(`“${o}” could not be added: ${e instanceof Error ? e.message : String(e)} Your route hasn’t been changed.`);
		} finally {
			g.current === s && (g.current = void 0, h(!1));
		}
	}
	return (0, W.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Popup;
		if (!a) {
			S(void 0);
			return;
		}
		if (!x || !e || !t || !E.includes(x)) return;
		let n = Me(x, m || te, () => {
			S(void 0), A(x);
		}), r = new t({
			anchor: "bottom",
			offset: 18,
			maxWidth: "300px",
			className: "retki-place-popup"
		}).setLngLat([x.longitude, x.latitude]).setDOMContent(n).addTo(e), o = Ve(e, r, n), s = () => S((e) => e === x ? void 0 : e);
		return r.on("close", s), () => {
			o(), r.off("close", s), r.remove();
		};
	}, [
		x,
		E,
		e,
		m,
		te,
		a,
		i
	]), /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "control-group stops-finder-panel",
		children: [
			/* @__PURE__ */ (0, G.jsx)("header", {
				className: "stops-finder-heading",
				children: /* @__PURE__ */ (0, G.jsx)("h2", { children: "Cafés & food" })
			}),
			/* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: "Search within 3 km of your route. Roads may make the ride to a stop longer than the distance shown."
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "control-body stops-finder",
				children: [
					w && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "control-hint",
						children: "The route changed. These distances are from your last search; search again to update them."
					}),
					/* @__PURE__ */ (0, G.jsxs)("fieldset", {
						className: "stops-finder__choices",
						disabled: _ || m,
						children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: "Search for" }), Zo.map((e) => /* @__PURE__ */ (0, G.jsxs)("label", { children: [/* @__PURE__ */ (0, G.jsx)("input", {
							type: "checkbox",
							checked: f.includes(e),
							onChange: (t) => {
								p((n) => t.target.checked ? [...n, e] : n.filter((t) => t !== e)), s(void 0);
							}
						}), e === "cafe" ? "Cafés & bakeries" : "Restaurants & food"] }, e))]
					}),
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						disabled: !f.length || _ || m || !e.segments.length,
						"aria-busy": _,
						onClick: k,
						children: _ ? "Searching…" : o ? "Search again" : "Find cafés & food"
					}),
					c && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__note",
						role: "alert",
						children: c
					}),
					m && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Checking the cycling connection…"
					}),
					ee && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__added",
						role: "status",
						children: /* @__PURE__ */ (0, G.jsx)("span", { children: ee.text })
					}),
					_ && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Finding cafés and food…"
					}),
					o && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
						/* @__PURE__ */ (0, G.jsx)("p", {
							className: "stops-finder__summary",
							children: Zo.map((e) => /* @__PURE__ */ (0, G.jsxs)("span", {
								className: "stops-finder__count",
								children: [/* @__PURE__ */ (0, G.jsx)(Pe, { kind: e }), Qo(e, E.filter((t) => t.kind === e).length)]
							}, e))
						}),
						(T.length > 10 || u.length > 0) && /* @__PURE__ */ (0, G.jsxs)("label", {
							className: "stops-finder__filter",
							children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: ["Filter places ", /* @__PURE__ */ (0, G.jsxs)("small", {
								"aria-hidden": "true",
								children: [
									E.length,
									" / ",
									T.length
								]
							})] }), /* @__PURE__ */ (0, G.jsx)("input", {
								type: "search",
								value: u,
								placeholder: "Name or address",
								onChange: (e) => {
									d(e.target.value), S(void 0);
								}
							})]
						}),
						E.length > 0 && /* @__PURE__ */ (0, G.jsx)("ol", {
							className: "stops-finder__list",
							children: E.map((e, t) => /* @__PURE__ */ (0, G.jsxs)("li", { children: [/* @__PURE__ */ (0, G.jsxs)("button", {
								type: "button",
								className: "stops-finder__place",
								title: "Show on map",
								onClick: () => {
									S(e), i()?.flyTo({
										center: [e.longitude, e.latitude],
										zoom: Math.max(i()?.getZoom?.() ?? 18, 18)
									});
								},
								children: [
									/* @__PURE__ */ (0, G.jsx)("span", {
										className: "stops-finder__km",
										children: Jo(e.distanceAlongMeters)
									}),
									/* @__PURE__ */ (0, G.jsx)(Pe, { kind: e.kind }),
									/* @__PURE__ */ (0, G.jsxs)("span", {
										className: "stops-finder__name",
										children: [e.name || L[e.kind], e.offRouteMeters > 30 && /* @__PURE__ */ (0, G.jsxs)("small", { children: [e.offRouteMeters, " m off route"] })]
									})
								]
							}), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								className: "stops-finder__add",
								disabled: m || te,
								"aria-label": `Add ${e.name || L[e.kind]} to the route`,
								title: "Add to route as a stop",
								onClick: () => {
									A(e);
								},
								children: "Add"
							})] }, `${e.kind}:${e.latitude},${e.longitude}:${t}`))
						}),
						!_ && T.length > 0 && E.length === 0 && /* @__PURE__ */ (0, G.jsx)("p", {
							className: "control-hint",
							role: "status",
							children: "No places match this filter."
						}),
						!_ && T.length === 0 && /* @__PURE__ */ (0, G.jsx)("p", {
							className: "control-hint",
							children: "No stops found near this route."
						})
					] })
				]
			})
		]
	});
}
// web/mapper/main.tsx
var $ = null, es = null, ts = null, ns = !1, rs = null, is = (e) => es?.show(e), as = (e) => {
	ns = e, rs?.setPlaying(e);
}, os = (e) => {
	let t = r(Q.document);
	JSON.stringify(t) !== JSON.stringify(e) && Q.execute({
		type: "route.extension.set",
		pluginId: ke,
		value: e
	}, { history: "ignore" });
}, ss = () => $, cs, ls = null, us = null, ds = null, fs = "loading", ps, ms = /* @__PURE__ */ new Set();
function hs(e) {
	fs = e;
	for (let e of ms) e();
}
function gs() {
	let e = window.document.querySelector(".editor-panel")?.getBoundingClientRect();
	if (!xe()) return {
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
var _s = new b();
_s.register({
	id: "retki-map",
	mount({ map: e, getDocument: t }) {
		$ = e;
		let n = be(e, t);
		rs = n, n.setPlaying(ns), cs = He(e, "retki-profile-zoom"), ls && cs.show(ls, "#0f766e");
		let r = X.crits ? k(e, gs) : void 0, i = T(e, (e) => new Te({ element: e }));
		es = i, us = j(e, "climbs"), ds = j(e, "descents");
		let a = !1, o, s;
		Z.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: n }) => {
			a || (s = n(e, () => Ee(t())));
		});
		let l = null, u, d = !1, f = (e) => {
			e.originalEvent && (d = !0);
		};
		e.on("movestart", f);
		let p = (t) => {
			let n = t.segments.flatMap((e) => e.geometry.coordinates);
			if (n.length < 2) return;
			let r = new Re();
			for (let e of n) r.extend([e.longitude, e.latitude]);
			e.fitBounds(r, {
				padding: gs(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}, m = (t, n = !1) => {
			if (a || !n && t.segments === l) return;
			if (l = t.segments, o?.abort(), o = void 0, !t.segments.length || tt(t)) {
				hs("idle");
				return;
			}
			let r = t.segments, i = new AbortController();
			o = i, hs("loading"), E(e, t, i.signal).then((e) => {
				a || i.signal.aborted || Q.document.segments !== r || (e ? (Q.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), hs("idle")) : hs("unavailable"));
			}).catch(() => {
				!a && !i.signal.aborted && hs("unavailable");
			});
		};
		p(t()), m(Q.document);
		let h = Q.subscribe((e, t) => {
			t.type === "document.replace" && !d && p(e);
		}), g = () => {
			p(Q.document), m(Q.document, !0);
		};
		ps = g;
		let _ = c(e, () => Q.document, () => ts);
		return e.scrollZoom.enable(), {
			setDocument(e) {
				clearTimeout(u), u = setTimeout(() => m(Q.document), 180), r?.update(e), s?.update();
			},
			destroy() {
				n.destroy(), rs === n && (rs = null), cs?.destroy(), cs = void 0, clearTimeout(u), r?.destroy(), s?.destroy(), us?.destroy(), us = null, ds?.destroy(), ds = null, _(), a = !0, o?.abort(), h(), e.off("movestart", f), ps === g && (ps = void 0), i.destroy(), es === i && (es = null), $ === e && ($ = null);
			}
		};
	}
});
function vs() {
	let [e, t] = (0, W.useState)(Q.document), n = (0, W.useMemo)(() => r(e), [e.extensions?.[ke]]), [i, a] = (0, W.useState)(wo), [o, s] = (0, W.useState)(""), [c, l] = (0, W.useState)(!1), [d, f] = (0, W.useState)(!1), [p, m] = (0, W.useState)(0), [g, _] = (0, W.useState)(xo.publication), [v, y] = (0, W.useState)(fs);
	(0, W.useEffect)(() => {
		let e = () => y(fs);
		return ms.add(e), e(), () => {
			ms.delete(e);
		};
	}, []);
	let [b, x] = (0, W.useState)(""), [S, te] = (0, W.useState)(!1), [ne, C] = (0, W.useState)(ho()), [w, T] = (0, W.useState)(null), [E, O] = (0, W.useState)("");
	(0, W.useEffect)(() => _o(({ removed: e }) => {
		A(!1), O(e.length === 1 ? `“${e[0]}” was removed because its loop is no longer on the route.` : `${e.length} circuits were removed because their loops are no longer on the route.`);
	}), []), (0, W.useEffect)(() => {
		if (!E) return;
		let e = window.setTimeout(() => O(""), 1e4);
		return () => window.clearTimeout(e);
	}, [E]);
	let [k, A] = (0, W.useState)(!1), re = (0, W.useRef)(Q.document);
	(0, W.useEffect)(() => {
		if (!w || w.kind === "saving" || w.kind === "error" || !k) return;
		let e = window.setTimeout(() => A(!1), 8e3);
		return () => window.clearTimeout(e);
	}, [w, k]), (0, W.useEffect)(() => {
		w?.kind === "success" && e !== re.current && (T(null), A(!1), x("Unsaved changes"));
	}, [e, w]);
	let [ie, ae] = (0, W.useState)("outdoors"), [oe, j] = (0, W.useState)(!1), [se, M] = (0, W.useState)(null), [le, ue] = (0, W.useState)("section"), [N, P] = (0, W.useState)(), [de, F] = (0, W.useState)(!1), [pe, me] = (0, W.useState)(""), [he, L] = (0, W.useState)(!1), [ge, _e] = (0, W.useState)(null), ve = ge === "climbs", ye = ge === "descents", be = ge === "steepDrops", xe = ge === "sections", [z, Se] = (0, W.useState)(!1), [B, we] = (0, W.useState)(!1), [Te, De] = (0, W.useState)(), Oe = Ae(e), Me = V(e), Pe = (0, W.useMemo)(() => Ee(e), [e.segments, e.activeVariantId]), Fe = (0, W.useMemo)(() => X.sections ? h(e) : [], [
		e.sections,
		e.segments,
		e.activeVariantId
	]), H = (0, W.useMemo)(() => fe(Pe), [Pe]);
	(0, W.useEffect)(() => {
		us?.update(H, z), ds?.update(H, B);
	}, [
		H,
		z,
		B
	]);
	let Ie = D(e), Le = (0, W.useRef)(null), U = (0, W.useRef)(null);
	(0, W.useEffect)(() => Q.subscribe(() => t(Q.document)), []), (0, W.useEffect)(() => C(ho(e)), [e.activeVariantId, e.extensions]), (0, W.useEffect)(() => {
		M(null), L(!1), F(!1), _e(null), De(void 0);
	}, [Ie, e.activeVariantId]), (0, W.useEffect)(() => {
		if (!Le.current) return;
		let t = ee(Le.current, Pe, !!tt(e), (e) => {
			ns || es?.show(e);
		}, {
			laps: Oe,
			onZoomRange: (e, t) => {
				if (ls = H && e ? u(H, e[0] * H.total, e[1] * H.total) : null, ls ? cs?.show(ls, "#0f766e") : cs?.clear(), t && $ && H) {
					let e = ls ?? u(H, 0, H.total);
					Ne($, e, {
						padding: gs(),
						duration: 250
					});
				}
			},
			circuitRepeats: Me.length > 0,
			circuits: X.crits ? Be(e) : [],
			...he ? { onSelectRange: (e, t) => M([e, t]) } : {},
			onToggleSelection: X.sections ? Ge : void 0,
			onToggleClimbs: () => He(ve ? null : "climbs"),
			climbsOpen: ve,
			onToggleMapClimbs: () => Se(!z),
			mapClimbsVisible: z,
			onToggleSteepDrops: () => He(be ? null : "steepDrops"),
			steepDropsOpen: be,
			onToggleDescents: () => He(ye ? null : "descents"),
			descentsOpen: ye,
			onToggleMapDescents: () => we(!B),
			mapDescentsVisible: B,
			onManageSections: X.sections ? Ue : void 0,
			sectionsOpen: xe
		});
		return U.current = t ?? null, ts = U.current, () => {
			t?.destroy(), ts === t && (ts = null), U.current === t && (U.current = null);
		};
	}, [
		Pe,
		he,
		ve,
		ye,
		be,
		xe,
		z,
		B,
		Oe,
		Me,
		e.style.color
	]), (0, W.useEffect)(() => {
		let t = e.sections.find((e) => e.id === Te), n = t && I(e, t.start), r = t && I(e, t.end);
		xe && n !== void 0 && r !== void 0 ? U.current?.setSelection(n, r) : he || U.current?.clearSelection();
	}, [
		xe,
		Te,
		e.sections,
		Pe
	]), (0, W.useEffect)(() => {
		let e = $;
		if (!e) return;
		let t = () => {
			oe ? (e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})) : e.setTerrain(null), e.easeTo({ pitch: oe ? 55 : 0 });
		};
		return e.on("style.load", t), e.getLayer("the-mapper-route") && t(), () => {
			e.off("style.load", t);
		};
	}, [oe, ie]);
	let ze = "climbs";
	ye && (ze = "descents"), be && (ze = "steepDrops");
	let Ve = ({ assets: e, markerKinds: t }) => Ce({
		sectionsVisible: X.sections,
		fitPadding: gs,
		accessToken: Z.dataset.mapboxToken,
		markerAssets: e,
		markerKinds: t,
		contributions: _s
	});
	function He(e) {
		if ((ve || ye || be) && e !== ge && (U.current?.zoomTo(0, 1), $ && Pe.length > 1)) {
			let e = new Re();
			for (let t of Pe) e.extend([t.lng, t.lat]);
			$.stop(), $.fitBounds(e, {
				padding: gs(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}
		L(!1), F(!1), M(null), _e(e);
	}
	function Ue() {
		X.sections && He(xe ? null : "sections");
	}
	function We(e) {
		X.sections && (De(e), He("sections"));
	}
	function Ge() {
		if (!X.sections) return;
		if (ue("section"), F(!1), P(void 0), _e(null), he) {
			L(!1), M(null);
			return;
		}
		let t = Lt(e), n = U.current?.getViewport();
		t > 1 && (L(!0), M(n && (n[0] > 0 || n[1] < 1) ? n : [0, Math.min(1, 5e3 / t)]));
	}
	function Ke(t) {
		if (!X.crits) return;
		let n = Me.find((e) => e.id === t), r = n && I(e, n.start), i = n && I(e, n.end);
		_e(null), ue("circuit"), P(t), L(!0), F(!t), me("");
		let a = Lt(e), o = U.current?.getViewport();
		a > 1 && M(r !== void 0 && i !== void 0 ? [r, i] : o && (o[0] > 0 || o[1] < 1) ? o : [0, Math.min(1, 5e3 / a)]);
	}
	async function qe() {
		if (!S) {
			if (Za(Q.document.name)) m((e) => e + 1);
			else {
				te(!0), x(""), A(!0), T({
					kind: "saving",
					title: "Saving route…",
					detail: "Saving your route and all variants."
				});
				try {
					let e = await Eo(c);
					l(!1), re.current = e.savedDocument, _(xo.publication), T(e.changedDuringSave ? {
						kind: "warning",
						title: "Saved — newer edits need saving",
						detail: "Your earlier changes were saved. Save again to keep the edits made while saving."
					} : {
						kind: "success",
						title: "Route saved",
						detail: "All variants and changes have been saved."
					});
				} catch (e) {
					(e.status === 409 || e.status === 428) && l(!0), T({
						kind: "error",
						title: "Route wasn’t saved",
						detail: e.message || "Please try again. Your edits are still here."
					});
				} finally {
					te(!1);
				}
			}
		}
	}
	function Je() {
		try {
			Mo();
		} catch (e) {
			x(e.message);
		}
		f(!1);
	}
	function Ye() {
		xo.dirty ? f(!0) : Je();
	}
	let Xe = w && /* @__PURE__ */ (0, G.jsx)("span", {
		className: `retki-save-icon retki-save-icon--${w.kind}`,
		"aria-hidden": "true",
		children: w.kind === "saving" ? /* @__PURE__ */ (0, G.jsx)("span", { className: "retki-save-spinner" }) : /* @__PURE__ */ (0, G.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: w.kind === "success" ? /* @__PURE__ */ (0, G.jsx)("path", { d: "m5 12 4 4L19 6" }) : /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
				/* @__PURE__ */ (0, G.jsx)("path", { d: "M12 8v5" }),
				/* @__PURE__ */ (0, G.jsx)("path", { d: "M12 17h.01" }),
				/* @__PURE__ */ (0, G.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "10"
				})
			] })
		})
	}), Ze = /* @__PURE__ */ (0, G.jsxs)("header", {
		className: "retki-editor-heading",
		children: [/* @__PURE__ */ (0, G.jsx)("h1", { children: "Retki" }), /* @__PURE__ */ (0, G.jsxs)("nav", {
			"aria-label": "Route navigation",
			children: [/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				disabled: S,
				onClick: Ye,
				children: "New route"
			}), /* @__PURE__ */ (0, G.jsx)("a", {
				href: lo,
				children: "Your routes"
			})]
		})]
	}), Qe = /* @__PURE__ */ (0, G.jsx)(Uo, {
		value: ne,
		onChange: (e) => {
			C(e), Lo(e), x("Routing preference changed. New and recalculated legs will use it.");
		}
	}), $e = xo.routeID ? /* @__PURE__ */ (0, G.jsx)(Wo, {
		publication: g,
		publish: Do,
		onChange: _
	}) : /* @__PURE__ */ (0, G.jsx)("button", {
		type: "button",
		className: "retki-share__direct",
		disabled: !0,
		title: "Save the route before sharing",
		children: "Share"
	}), et = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("button", {
			type: "button",
			className: "retki-save",
			disabled: S || !e.segments.length,
			"aria-busy": S,
			onClick: () => void qe(),
			children: S ? "Saving…" : c ? "Save as a new route" : w?.kind === "success" ? "✓ Saved" : "Save route"
		}),
		w && (w.kind === "error" || w.kind === "warning") && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: `retki-save-result retki-save-result--${w.kind}`,
			children: [Xe, /* @__PURE__ */ (0, G.jsx)("span", { children: w.title })]
		}),
		!w && b && /* @__PURE__ */ (0, G.jsx)("p", {
			className: "retki-save-status",
			role: "status",
			children: b
		}),
		$e,
		!co && /* @__PURE__ */ (0, G.jsxs)("p", {
			className: "retki-guest-note",
			children: [
				"Guest routes belong to this browser. Clearing cookies loses editing access. ",
				/* @__PURE__ */ (0, G.jsx)("a", {
					href: fo(),
					onClick: (e) => {
						e.preventDefault(), No();
					},
					children: "Sign in to keep them"
				}),
				"."
			]
		})
	] }), nt = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Map", /* @__PURE__ */ (0, G.jsxs)("span", {
		className: "map-theme-select",
		children: [/* @__PURE__ */ (0, G.jsx)("select", {
			"aria-label": "Map theme",
			value: ie,
			onChange: (e) => {
				ae(e.target.value), $?.setStyle(ce[e.target.value]);
			},
			children: [
				"outdoors",
				"streets",
				"satelliteStreets",
				"light",
				"dark"
			].map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
				value: e,
				children: e === "satelliteStreets" ? "Satellite" : e[0].toUpperCase() + e.slice(1)
			}, e))
		}), /* @__PURE__ */ (0, G.jsx)("svg", {
			viewBox: "0 0 20 20",
			width: "14",
			height: "14",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, G.jsx)("path", {
				d: "m5 7.5 5 5 5-5",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})
		})]
	})] }), /* @__PURE__ */ (0, G.jsx)("button", {
		type: "button",
		"aria-pressed": oe,
		onClick: () => j(!oe),
		children: "3D terrain"
	})] });
	return /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		d && /* @__PURE__ */ (0, G.jsx)(Ft, {
			onCancel: () => f(!1),
			onConfirm: Je
		}),
		E && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-save-notice retki-save-result--warning",
			role: "status",
			"aria-atomic": "true",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsx)("strong", { children: "Circuit removed" }), /* @__PURE__ */ (0, G.jsx)("p", { children: E })] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					className: "retki-notice-action",
					onClick: () => {
						Q.undo(), O("");
					},
					children: "Undo"
				}),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss",
					onClick: () => O(""),
					children: /* @__PURE__ */ (0, G.jsx)("svg", {
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, G.jsx)("path", { d: "m6 6 12 12M18 6 6 18" })
					})
				})
			]
		}),
		w && k && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: `retki-save-notice retki-save-result--${w.kind}`,
			role: w.kind === "error" ? "alert" : "status",
			"aria-atomic": "true",
			children: [
				Xe,
				/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsx)("strong", { children: w.title }), /* @__PURE__ */ (0, G.jsx)("p", { children: w.detail })] }),
				w.kind !== "saving" && /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss save notification",
					onClick: () => A(!1),
					children: /* @__PURE__ */ (0, G.jsx)("svg", {
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, G.jsx)("path", { d: "m6 6 12 12M18 6 6 18" })
					})
				})
			]
		}),
		i && /* @__PURE__ */ (0, G.jsx)(Pt, {
			stale: Co(),
			name: i.name,
			error: o,
			onChoose: (e) => {
				try {
					let t = Co();
					To(e), t && e && l(!0), a(void 0), s(""), e && x(t ? "Older local edits restored. Save as a new route to keep both versions." : "Draft restored. Save to create this route.");
				} catch {
					s("This draft could not be restored. Start fresh to open an empty route.");
				}
			}
		}),
		/* @__PURE__ */ (0, G.jsx)("a", {
			className: "retki-editor-close",
			href: lo,
			"aria-label": "Close route builder",
			children: "×"
		}),
		/* @__PURE__ */ (0, G.jsx)(Vo, {
			nameValidationAttempt: p,
			playback: X.memeMode ? /* @__PURE__ */ (0, G.jsx)(wt, {
				fitPadding: gs,
				comparisonSplits: Fe,
				musicEnabled: X.memeMusic,
				presentation: n,
				onPresentationChange: os,
				getMap: ss,
				points: Pe,
				onPoint: is,
				onPlaying: as
			}, e.id) : void 0,
			onPickCircuit: de ? (t) => {
				let n = Tt(e, t);
				n ? (M(n), F(!1), me("")) : me("No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.");
			} : void 0,
			onEditSection: We,
			onSelectCircuit: Ke,
			createRenderer: Ve,
			panelHeader: Ze,
			routingPreferences: Qe,
			ridePlan: /* @__PURE__ */ (0, G.jsx)(R, {
				onChange: (t) => {
					let n = Q.document;
					n.activeVariantId === e.activeVariantId && Q.execute({
						type: "route.extension.set",
						pluginId: je,
						value: {
							...n.extensions?.[je],
							[n.activeVariantId || "primary"]: t
						}
					}, { history: "ignore" });
				},
				route: e,
				getMap: ss,
				rideType: ne,
				api: Z.dataset.routesApi || "/api/routes"
			}, e.activeVariantId || "primary"),
			stopFinder: (t, n) => /* @__PURE__ */ (0, G.jsx)($o, {
				markersVisible: n,
				planner: t,
				route: e,
				editor: Q,
				api: Z.dataset.routesApi || "/api/routes",
				getMap: ss
			}),
			panelActions: et,
			mapTools: nt
		}),
		X.sections && xe && /* @__PURE__ */ (0, G.jsx)(Nt, {
			document: e,
			editor: Q,
			selectedId: Te,
			onSelect: De,
			onAdd: Ge,
			onClose: () => _e(null)
		}),
		(ve || ye || be) && H && /* @__PURE__ */ (0, G.jsx)(Bt, {
			kind: ze,
			analysis: H,
			showRanges: ye ? B : z,
			onToggleMapRanges: () => ye ? we(!B) : Se(!z),
			getMap: () => $,
			onClose: () => He(null),
			onInspect: (e, t) => {
				U.current?.zoomTo(e / H.total, t / H.total, { gradient: !0 }), $ && Ne($, u(H, e, t), {
					padding: gs(),
					duration: 0
				});
			}
		}, ge),
		se && (le === "circuit" ? X.crits : X.sections) && /* @__PURE__ */ (0, G.jsx)(Rt, {
			purpose: le,
			circuitId: N,
			pickingCircuit: de,
			circuitPickError: pe,
			onPickCircuit: () => {
				F(!0), me("");
			},
			analysis: H,
			document: e,
			editor: Q,
			range: se,
			getMap: () => $,
			onRangeChange: (e, t) => {
				e === null || t === null ? U.current?.clearSelection() : U.current?.setSelection(e, t);
			},
			onClose: () => {
				M(null), L(!1), F(!1);
			},
			onAdded: () => {
				M(null), L(!1), F(!1), x(`${le === "circuit" ? "Circuit updated" : "Section added"}. Undo is available; save when ready.`);
			}
		}, `${le}:${N || "new"}`),
		e.segments.length > 0 && !tt(e) && /* @__PURE__ */ (0, G.jsxs)("section", {
			className: "retki-elevation-message",
			"aria-label": "Route elevation status",
			children: [/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "elevation-profile__header",
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: "elevation-profile__title",
					children: "Elevation"
				}), /* @__PURE__ */ (0, G.jsx)("div", {
					className: "elevation-profile__actions",
					children: X.sections && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": "Select section",
						"aria-pressed": he,
						onClick: Ge,
						children: "Add section"
					}), /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": "Manage sections",
						"aria-pressed": xe,
						onClick: Ue,
						children: "Manage sections"
					})] })
				})]
			}), /* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-elevation-status",
				children: [/* @__PURE__ */ (0, G.jsx)("p", {
					role: "status",
					children: v === "loading" ? "Loading terrain elevation…" : "No elevation data is available for this route yet."
				}), v !== "loading" && /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					onClick: () => ps?.(),
					children: "Retry elevation"
				})]
			})]
		}),
		/* @__PURE__ */ (0, G.jsx)("div", {
			ref: Le,
			id: "route-elevation-profile",
			className: "elevation-profile retki-elevation",
			hidden: !0,
			role: "region",
			"aria-label": "Route elevation profile"
		})
	] });
}
if (Z.dataset.mapboxToken?.trim()) (0, Et.createRoot)(Z).render(/* @__PURE__ */ (0, G.jsx)(vs, {}));
else {
	let e = window.document.createElement("p");
	e.textContent = "The map is unavailable. Please try again later.", Z.replaceChildren(e);
	let t = window.document.createElement("a");
	t.href = Z.dataset.routesUrl, t.textContent = "Return to routes", Z.append(t);
}

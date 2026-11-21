import { $ as e, A as t, B as n, C as r, Ct as i, D as a, E as o, G as s, H as c, I as l, J as u, K as d, L as f, M as p, N as m, O as h, Q as g, R as _, S as v, St as y, T as b, U as x, V as S, W as C, X as w, Y as T, Z as E, _ as D, _t as O, a as k, at as A, b as j, bt as ee, c as M, ct as te, d as ne, dt as re, et as ie, f as N, ft as ae, g as oe, gt as se, h as P, ht as ce, it as le, j as F, k as I, l as ue, lt as L, m as de, n as fe, nt as pe, o as R, ot as me, p as z, pt as he, q as ge, r as _e, rt as B, s as ve, st as ye, t as be, tt as xe, u as Se, ut as Ce, v as we, vt as Te, w as Ee, wt as De, x as Oe, xt as V, y as ke, yt as Ae, z as H } from "./stop-popup-4l_6t1i4.js";
import { C as je, T as Me, a as Ne, b as Pe, c as Fe, d as Ie, f as Le, g as Re, h as ze, i as Be, l as Ve, m as He, n as Ue, o as We, p as Ge, r as Ke, s as qe, t as Je, u as Ye, w as U } from "./client-dWX-DlQ7.js";
import { a as Xe, c as Ze, i as Qe, l as $e, n as et, o as tt, r as nt, s as rt, t as it } from "./mapper-shared-Bg45vT3c.js";
import { r as at, t as ot } from "./mapbox-global-BGz4vdkh.js";
// web/mapper/upstream/packages/engine/src/routing/result-cache.ts
var st = class {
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
function ct(e, t) {
	return `${e}:${lt(t)}`;
}
function lt(e) {
	return Array.isArray(e) ? `[${e.map(lt).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${lt(t)}`).join(",")}}` : JSON.stringify(e);
}
// web/mapper/upstream/packages/engine/src/routing/route-planner.ts
var ut = class {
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
		this.editor = e, this.provider = t, this.options = n, this.#l = n.createId ?? (() => crypto.randomUUID()), this.#u = n.debounceMs ?? 250, this.#d = n.resultCache ?? new st(), this.#r = mt(e.document), this.rememberDocumentPairs(e.document), this.#c = e.subscribe((e, t) => {
			e.geometryLocked ? this.cancelRouting() : (t.type === "history.undo" || t.type === "history.redo") && mt(e) !== this.#r || t.type === "document.replace" ? (this.#r = mt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting(), gt(e).some(([t, n]) => !bt(e, t, n)) && this.schedule()) : (t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : []).some((e) => e.type === "variant.add" && !!e.path || e.type === "variant.select" || e.type === "variant.remove" || e.type === "variant.branch.add") ? (this.#r = mt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting()) : pt(e, t, this.#r) && (this.#r = mt(e), this.schedule());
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
			return this.replacePairs(n, /* @__PURE__ */ new Map([[_t(o, a), t[0]], [_t(a, s), t[1]]])), this.acceptCurrentGeometry(), this.editor.document;
		} catch (e) {
			throw c.abort(), e;
		}
	}
	acceptCurrentGeometry() {
		this.#r = mt(this.editor.document), this.rememberDocumentPairs(this.editor.document), this.#i = [], this.#a = void 0, this.cancelRouting(), this.editor.document.segments.length > 0 && this.setSuccess(0);
	}
	selectAlternative(e) {
		let t = this.#i[e];
		if (!t) throw RangeError(`Route alternative ${e} was not found.`);
		if (this.#a) {
			let [e, n] = this.#a, r = this.editor.document, i = r.waypoints.find(({ id: t }) => t === e), a = r.waypoints.find(({ id: e }) => e === n), o = t.legs[0];
			if (!i || !a || !o) throw Error("The route changed before selecting an alternative.");
			this.replacePairs(r, /* @__PURE__ */ new Map([[_t(i, a), o]])), this.#o.set(_t(i, a), vt(i, a));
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
			pendingLegs: [yt(r, i)]
		});
		try {
			let n = await this.routeRequest({
				waypoints: [r.coordinate, i.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, a.signal), o = n.routes[0]?.legs[0];
			if (!o) throw Error(`${this.provider.id} returned no route leg.`);
			if (a.signal.aborted || mt(this.editor.document) !== mt(t)) return;
			this.editor.execute({
				type: "segments.replace",
				segments: t.segments.map((t) => t.id === e ? this.createSegment(r, i, o, t) : t)
			}, { history: "ignore" }), this.#o.set(_t(r, i), vt(r, i)), this.#a = [r.id, i.id], this.#i = n.routes, this.setSuccess(0);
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
		let t = gt(e).filter(([t, n]) => this.#o.get(_t(t, n)) !== vt(t, n) || !bt(e, t, n));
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
			pendingLegs: t.map(([e, t]) => yt(e, t))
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
		let n = gt(e), r = (await this.routeRequest({
			waypoints: ht(e),
			...this.options.profileId ? { profileId: this.options.profileId } : {},
			...this.options.alternatives ? { alternatives: this.options.alternatives } : {},
			...this.options.routingOptions ? { options: this.options.routingOptions } : {}
		}, t)).routes.filter(({ legs: e }) => e.length === n.length), i = r[0];
		if (!i) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
		t.aborted || mt(this.editor.document) !== mt(e) || (this.#i = r, this.#a = void 0, this.applyCandidate(e, i), this.rememberRoutedPairs(e), this.setSuccess(0));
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
		if (n.aborted || mt(this.editor.document) !== mt(e)) return;
		this.replacePairs(e, new Map(i.map(({ start: e, end: t, leg: n }) => [_t(e, t), n])));
		for (let { start: e, end: t } of i) this.#o.set(_t(e, t), vt(e, t));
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
		let n = gt(e), r = [];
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
		let n = gt(e).flatMap(([n, r]) => {
			let i = t.get(_t(n, r));
			if (i) return [this.createSegment(n, r, i, bt(e, n, r))];
			let a = bt(e, n, r);
			return a ? [a] : [];
		});
		this.editor.execute({
			type: "segments.replace",
			segments: n
		}, { history: "ignore" });
	}
	rememberDocumentPairs(e) {
		this.#o.clear();
		for (let [t, n] of gt(e)) bt(e, t, n) && this.#o.set(_t(t, n), vt(t, n));
	}
	rememberRoutedPairs(e) {
		this.#o.clear();
		for (let [t, n] of gt(e)) this.#o.set(_t(t, n), vt(t, n));
	}
	forgetRemovedPairs(e) {
		let t = new Set(gt(e).map(([e, t]) => _t(e, t)));
		for (let e of this.#o.keys()) t.has(e) || this.#o.delete(e);
	}
	async routeRequest(e, t) {
		let n = ct(this.provider.id, e), r = this.#d.get(n);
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
			alternatives: this.#i.map(dt)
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
function dt(e, t) {
	return {
		index: t,
		geometry: e.geometry,
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { climbingMeters: ft(e.elevations) }
	};
}
function ft(e) {
	let t = 0;
	for (let n = 1; n < e.length; n += 1) t += Math.max(0, (e[n] ?? 0) - (e[n - 1] ?? 0));
	return t;
}
function pt(e, t, n) {
	return t.type === "command" && t.command.type === "segments.replace" ? !1 : mt(e) !== n;
}
function mt(e) {
	let t = e.waypoints.map(({ id: e, coordinate: t }) => `${e}:${t.longitude},${t.latitude}`).join(";");
	return `${e.activeVariantId ?? "primary"}:${e.closed ? "closed" : "open"}:${t}`;
}
function ht(e) {
	let t = e.waypoints.map(({ coordinate: e }) => e), n = t[0];
	return e.closed && n ? [...t, n] : t;
}
function gt(e) {
	let t = [];
	for (let n = 0; n < e.waypoints.length - 1; n += 1) {
		let r = e.waypoints[n], i = e.waypoints[n + 1];
		r && i && t.push([r, i]);
	}
	let n = e.waypoints[0], r = e.waypoints.at(-1);
	return e.closed && n && r && t.push([r, n]), t;
}
function _t(e, t) {
	return `${e.id}->${t.id}`;
}
function vt(e, t) {
	return [e, t].map(({ coordinate: e }) => `${e.longitude},${e.latitude}`).join(";");
}
function yt(e, t) {
	return {
		startWaypointId: e.id,
		endWaypointId: t.id,
		geometry: {
			type: "LineString",
			coordinates: [e.coordinate, t.coordinate]
		}
	};
}
function bt(e, t, n) {
	return e.segments.find(({ startWaypointId: e, endWaypointId: r }) => e === t.id && r === n.id);
}
// web/mapper/CustomCursorPicker.tsx
var W = Ke(), G = Be();
function xt({ selected: e }) {
	let t = (0, W.useSyncExternalStore)(Re, Ge, () => null), [n, r] = (0, W.useState)(!1), [i, a] = (0, W.useState)(""), o = (0, W.useRef)(0);
	(0, W.useEffect)(() => () => {
		o.current++;
	}, []);
	async function s(e) {
		let t = ++o.current, n = Fe();
		r(!0), a("");
		try {
			let r = await Le(e);
			if (t !== o.current) {
				He(r);
				return;
			}
			let i = Fe() === n;
			ze(r), i && Ve("custom");
		} catch (e) {
			t === o.current && a(e.message);
		} finally {
			t === o.current && r(!1);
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
						e.target.value = "", t && s(t);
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
								onClick: () => Ve("custom"),
								children: "Use custom image"
							}),
							/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								disabled: n,
								onClick: () => {
									ze(null), Ve("dot"), a("");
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
								onChange: (e) => Ie({ size: Number(e.target.value) })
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
								onChange: (e) => Ie({ offset: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Shape", /* @__PURE__ */ (0, G.jsxs)("select", {
						value: t.circle ? "circle" : "original",
						onChange: (e) => Ie({ circle: e.target.value === "circle" }),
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
							onChange: (e) => Ie({ flip: e.target.checked })
						}), "Flip with travel direction"]
					})
				] })
			]
		})]
	});
}
// web/mapper/RoutePlayback.tsx
function St({ points: e, onPoint: t, onPlaying: n, getMap: r, onControls: i, presentation: a, onPresentationChange: o, musicEnabled: s = !1, comparisonSplits: c, fitPadding: l }) {
	let [u] = (0, W.useState)(() => a ?? he), [d, f] = (0, W.useState)(!1), [p, m] = (0, W.useState)(u.enabled), [h, g] = (0, W.useState)(u.repeat), [_, v] = (0, W.useState)(u.music), [y, b] = (0, W.useState)(u.beatOffset), x = (0, W.useSyncExternalStore)(Re, Ge, () => null), [S, C] = (0, W.useState)(!1), [w, T] = (0, W.useState)(!1), [E, D] = (0, W.useState)(u.speed), [k, A] = (0, W.useState)(String(u.bpm)), [j, ee] = (0, W.useState)(u.intensity), M = Math.max(40, Math.min(240, Number(k) || 128)), [ne, ie] = (0, W.useState)(!1), N = (0, W.useRef)(null), oe = (0, W.useRef)(null), se = (0, W.useRef)([]), P = (0, W.useRef)(u.beatOffset), ce = (0, W.useRef)({
		speed: E,
		bpm: M,
		intensity: j,
		repeat: h
	});
	ce.current = {
		speed: E,
		bpm: M,
		intensity: j,
		repeat: h
	};
	let le = (0, W.useRef)(!1), F = (0, W.useRef)(!1), I = (0, W.useRef)(null), ue = (0, W.useRef)(null), de = (0, W.useRef)(!1), fe = (0, W.useCallback)((e) => {
		de.current = e, n(e || le.current);
	}, [n]), pe = (0, W.useCallback)((e) => {
		ue.current = e;
	}, []), R = (0, W.useCallback)(() => {
		N.current?.pause(), I.current?.pause(), ue.current?.pause();
	}, []);
	(0, W.useEffect)(() => (i?.({ pause: R }), () => i?.(null)), [R, i]), (0, W.useEffect)(() => {
		let i = null, a = () => {
			let e = r();
			return !i && e && (i = me(e, R), oe.current = i), i;
		}, o = Ce(e, (e) => {
			t(e), s && e && le.current && N.current && a()?.show(e, N.current.time() - P.current, ce.current.bpm, ce.current.intensity);
		}, (e) => {
			le.current = e, C(e), n(e || de.current), e || (F.current || N.current?.pause(), i?.reset());
		});
		o.setSpeed(ce.current.speed), o.setRepeat(ce.current.repeat), I.current = o, T(o.available);
		let c = () => {
			document.hidden && R();
		};
		return document.addEventListener("visibilitychange", c), () => {
			o.destroy(), i?.destroy(), oe.current = null, I.current = null, document.removeEventListener("visibilitychange", c);
		};
	}, [
		e,
		t,
		n,
		r,
		R,
		s
	]), (0, W.useEffect)(() => {
		I.current?.setSpeed(E);
	}, [E]), (0, W.useEffect)(() => {
		I.current?.setRepeat(h);
	}, [h]), (0, W.useEffect)(() => {
		j === 0 && oe.current?.reset();
	}, [j]);
	let z = (0, W.useCallback)((e) => {
		I.current?.pause(), N.current = e, ie(!!e);
	}, []), ge = (0, W.useCallback)((e) => {
		F.current = !0;
		try {
			e ? I.current?.play() : I.current?.pause();
		} finally {
			F.current = !1;
		}
	}, []);
	function _e() {
		let e = performance.now(), t = se.current.at(-1);
		P.current = Math.min(120, N.current?.time() ?? 0), b(P.current), (t === void 0 || e - t >= 2e3) && (se.current = []), se.current = [...se.current.slice(-7), e];
		let n = L(se.current);
		n && A(String(n));
	}
	function B(e) {
		let t = te(P.current, e, M);
		P.current = t, b(t);
	}
	let ve = (0, W.useSyncExternalStore)(Ye, Fe, () => "dot");
	return (0, W.useEffect)(() => {
		ze(O(u.custom)), Ve(u.cursor), f(!0);
	}, [u]), (0, W.useEffect)(() => {
		d && o?.({
			version: 1,
			enabled: p,
			repeat: h,
			cursor: ve,
			speed: E,
			bpm: M,
			intensity: j,
			beatOffset: y,
			music: _,
			custom: Te(x)
		});
	}, [
		d,
		p,
		h,
		ve,
		E,
		M,
		j,
		y,
		_,
		x,
		o
	]), /* @__PURE__ */ (0, G.jsxs)("details", {
		open: !0,
		className: "control-group route-cursor-picker",
		onToggle: (e) => {
			e.currentTarget.open || R();
		},
		children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Playback ", /* @__PURE__ */ (0, G.jsx)("small", { children: "Experiment" })] }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("label", {
					className: "route-custom-cursor__checkbox",
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "checkbox",
						checked: p,
						onChange: (e) => m(e.target.checked)
					}), "Show playback on my shared route"]
				}),
				/* @__PURE__ */ (0, G.jsx)(ae, {
					playing: S,
					disabled: !w,
					repeat: h,
					onRepeatChange: g,
					onPlayPause: () => {
						S ? I.current?.pause() : N.current ? N.current.play() : I.current?.play();
					},
					onRestart: () => {
						I.current?.restart(), N.current?.restart();
					}
				}),
				/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: w ? `One lap in ${Math.round(60 / E)} seconds. ${h === "loop" ? "Loops until paused." : "Stops at the finish."}` : "Draw or import a route to play it."
				}),
				/* @__PURE__ */ (0, G.jsxs)("label", {
					className: "route-music__slider",
					children: [
						"Playback speed ",
						/* @__PURE__ */ (0, G.jsxs)("output", { children: [E, "×"] }),
						/* @__PURE__ */ (0, G.jsx)("input", {
							"aria-label": "Playback speed",
							type: "range",
							min: ".5",
							max: "16",
							step: ".5",
							value: E,
							onChange: (e) => D(Number(e.target.value))
						})
					]
				}),
				/* @__PURE__ */ (0, G.jsx)(re, {
					onPlaying: fe,
					fitPadding: l,
					points: e,
					getMap: r,
					splits: c,
					onControls: pe,
					onStart: () => {
						R(), t(null);
					}
				}),
				s && /* @__PURE__ */ (0, G.jsx)(ye, {
					initialClip: u.music,
					onClipChange: v,
					onReady: z,
					onPlaying: ge
				}),
				s && ne && /* @__PURE__ */ (0, G.jsxs)("div", {
					className: "route-music__settings",
					children: [
						/* @__PURE__ */ (0, G.jsxs)("div", {
							className: "route-music__row",
							children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Tempo (BPM)", /* @__PURE__ */ (0, G.jsx)("input", {
								type: "number",
								min: "40",
								max: "240",
								step: ".1",
								value: k,
								onChange: (e) => A(e.target.value),
								onBlur: () => A(String(M))
							})] }), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: _e,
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
									onChange: (e) => ee(Number(e.target.value))
								})
							]
						}),
						/* @__PURE__ */ (0, G.jsxs)("div", {
							className: "route-music__row",
							role: "group",
							"aria-label": "Adjust beat timing",
							children: [/* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: () => B(-.025),
								children: "25 ms earlier"
							}), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								onClick: () => B(.025),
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
					children: qe.map((e) => /* @__PURE__ */ (0, G.jsxs)("label", { children: [
						/* @__PURE__ */ (0, G.jsx)("input", {
							type: "radio",
							name: "route-cursor",
							value: e.id,
							checked: ve === e.id,
							onChange: () => Ve(e.id)
						}),
						/* @__PURE__ */ (0, G.jsx)("span", {
							className: "route-cursor-picker__art",
							"aria-hidden": "true",
							dangerouslySetInnerHTML: { __html: We(e.id, !1) }
						}),
						/* @__PURE__ */ (0, G.jsx)("span", { children: e.label })
					] }, e.id))
				})] }),
				/* @__PURE__ */ (0, G.jsx)(xt, { selected: ve }),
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
function Ct(e, t) {
	let n = ee(e), r, i = Infinity;
	for (let e = 1; e < n.length; e++) {
		let a = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, o = et(a, nt(a, t));
		if (!o) continue;
		let s = Xe(t, o);
		s < i && (i = s, r = o);
	}
	if (!r || i > 30) return;
	let a = [], o = 0, s;
	for (let e = 1; e < n.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, i = Xe(t.coordinates[0], t.coordinates[1]), c = nt(t, r), l = et(t, c), u = Xe(r, l);
		u <= 10 ? (!s || u < s.distance) && (s = {
			metres: o + i * c,
			distance: u,
			coordinate: l
		}) : s &&= (a.push(s), void 0), s && Xe(r, t.coordinates[1]) > 10 && (a.push(s), s = void 0), o += i;
	}
	s && a.push(s);
	for (let e = 1; e < a.length; e++) {
		let t = a[e - 1], n = a[e];
		if (n.metres - t.metres >= 50 && Xe(t.coordinate, n.coordinate) <= 20) return [t.metres / o, n.metres / o];
	}
}
// web/mapper/upstream/editor/ColorPicker.tsx
var wt = Je(), Tt = Ue(), Et = [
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
function Dt({ value: e, compact: t = !1, onChange: n, "aria-label": r = "Color" }) {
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
		}), i && (0, Tt.createPortal)(/* @__PURE__ */ (0, G.jsxs)("div", {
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
					children: Et.map((t) => /* @__PURE__ */ (0, G.jsx)("button", {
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
function Ot({ label: e, ...t }) {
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
function kt({ editor: e, route: t }) {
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
							/* @__PURE__ */ (0, G.jsx)(Dt, {
								compact: !0,
								"aria-label": `${t.label} color`,
								value: t.color,
								onChange: (n, r) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									color: n
								}, { historyGroup: r })
							}),
							/* @__PURE__ */ (0, G.jsx)(Ot, {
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
function At({ editor: e, route: t, section: n, scope: r, onScopeChange: i, onClose: a }) {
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
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section color", /* @__PURE__ */ (0, G.jsx)(Dt, {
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
			/* @__PURE__ */ (0, G.jsx)(Ot, {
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
function jt({ document: e, editor: t, selectedId: n, onSelect: r, onAdd: i, onClose: a }) {
	let o = (0, W.useRef)(null), [s, c] = (0, W.useState)("active"), l = e.sections.find((e) => e.id === n), u = rt(e);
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
						d(U(e, t.start)),
						"–",
						d(U(e, t.end)),
						" km"
					] })]
				}) }, t.id))
			}),
			l && /* @__PURE__ */ (0, G.jsx)(At, {
				editor: t,
				route: e,
				section: l,
				scope: s,
				onScopeChange: c,
				onClose: () => r(void 0)
			}, l.id),
			/* @__PURE__ */ (0, G.jsx)(kt, {
				editor: t,
				route: e
			})
		]
	});
}
// web/mapper/DraftRecoveryPrompt.tsx
function Mt({ name: e, error: t, onChoose: n, stale: r = !1 }) {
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
// web/mapper/ProfileSectionEditor.tsx
var Nt = (e) => String(Number((e / 1e3).toFixed(3)));
function Pt(e) {
	return e.segments.reduce((e, t) => e + tt(t.geometry), 0);
}
function Ft({ analysis: e, document: t, editor: n, range: r, getMap: i, onRangeChange: a, onClose: o, onAdded: s, purpose: c = "section", circuitId: l, pickingCircuit: u = !1, circuitPickError: d = "", onPickCircuit: f }) {
	(0, W.useEffect)(() => (c !== "circuit" && window.document.querySelector(".retki-range-editor input")?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Select section\"]")?.focus();
		});
	}), []);
	let p = Pt(t), [m, h] = (0, W.useState)(Nt(r[0] * p)), [g, _] = (0, W.useState)(Nt(r[1] * p)), [v, y] = (0, W.useState)(t.annotationTypes[0]?.id ?? ""), b = B(t).find((e) => e.id === l), [x, S] = (0, W.useState)(b?.name || ""), [C, w] = (0, W.useState)(String(b?.laps || 2)), [T, E] = (0, W.useState)("");
	(0, W.useEffect)(() => {
		h(Nt(r[0] * p)), _(Nt(r[1] * p)), E("");
	}, [r, p]);
	let D = Number(m) * 1e3, O = Number(g) * 1e3, k = m.trim() !== "" && g.trim() !== "" && Number.isFinite(D) && Number.isFinite(O) && D >= 0 && O > D && O <= p + .5 && O - D >= 1, j = k ? e?.range(D, Math.min(O, p)) : null, ee = k ? Me(t, D / p) : void 0, M = k ? Me(t, Math.min(O, p) / p) : void 0;
	(0, W.useEffect)(() => {
		a(k && !u ? D / p : null, k && !u ? Math.min(O, p) / p : null);
	}, [
		m,
		g,
		p,
		k,
		u
	]), (0, W.useEffect)(() => {
		let e = i();
		if (!e) return;
		let n = [];
		if (ee && M && !u) {
			let e = t.segments.findIndex((e) => e.id === ee.segmentId), r = t.segments.findIndex((e) => e.id === M.segmentId);
			for (let i = e; i <= r; i++) {
				let a = Qe(t.segments[i].geometry, i === e ? ee.offset : 0, i === r ? M.offset : 1);
				for (let e of a.coordinates) n.push([e.longitude, e.latitude]);
			}
		}
		let r = ge(e, "retki-profile-selection");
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
	let te = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["From (km)", /* @__PURE__ */ (0, G.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: m,
		onChange: (e) => {
			h(e.target.value), E("");
		},
		onBlur: () => {
			m.trim() !== "" && Number.isFinite(D) && h(Nt(D));
		}
	})] }), /* @__PURE__ */ (0, G.jsxs)("label", { children: ["To (km)", /* @__PURE__ */ (0, G.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: g,
		onChange: (e) => {
			_(e.target.value), E("");
		},
		onBlur: () => {
			g.trim() !== "" && Number.isFinite(O) && _(Nt(O));
		}
	})] })] });
	return /* @__PURE__ */ (0, G.jsxs)("form", {
		className: "retki-range-editor",
		"aria-label": c === "circuit" ? "Circuit range editor" : "Elevation section editor",
		onSubmit: (e) => {
			if (e.preventDefault(), !k || !ee || !M) E(`Choose at least 1 metre, within 0–${Nt(p)} km.`);
			else if (c === "circuit") {
				let e = {
					id: l || crypto.randomUUID(),
					name: x.trim() || b?.name || `Circuit ${B(t).length + 1}`,
					start: ee,
					end: M,
					laps: Number(C)
				}, r = l ? B(t).map((t) => t.id === l ? e : t) : [...B(t), e];
				try {
					xe({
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
				A(n, t, r), s();
			} else v && !t.annotationTypes.some((e) => e.id === v) ? E("Choose an available section type.") : (n.execute({
				type: "section.addRange",
				start: ee,
				end: M,
				annotationTypeId: v || void 0,
				name: x.trim() || t.annotationTypes.find((e) => e.id === v)?.label || "Route section"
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
					c !== "circuit" && te,
					c === "circuit" ? /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Circuit total laps", /* @__PURE__ */ (0, G.jsx)("input", {
						"aria-label": "Circuit total laps",
						type: "number",
						min: "2",
						max: "50",
						value: C,
						onChange: (e) => w(e.target.value)
					})] }) : /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, G.jsxs)("select", {
						value: v,
						onChange: (e) => y(e.target.value),
						children: [/* @__PURE__ */ (0, G.jsx)("option", {
							value: "",
							children: "No type"
						}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Name (optional)", /* @__PURE__ */ (0, G.jsx)("input", {
						value: x,
						maxLength: c === "circuit" ? 80 : 120,
						onChange: (e) => S(e.target.value)
					})] })
				]
			}),
			c === "circuit" && !u && /* @__PURE__ */ (0, G.jsxs)("details", {
				className: "retki-circuit-adjust",
				children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "Adjust lap distances" }), /* @__PURE__ */ (0, G.jsx)("div", {
					className: "retki-range-fields",
					children: te
				})]
			}),
			k && !u && /* @__PURE__ */ (0, G.jsxs)("div", {
				className: "retki-range-stats",
				"aria-label": "Selected range statistics",
				children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: [
					String(Number(((O - D) / 1e3).toFixed(3))),
					" km ",
					/* @__PURE__ */ (0, G.jsx)("small", { children: c === "circuit" ? "One lap" : "Distance" })
				] }), j ? /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						"↑ ",
						Math.round(j.ascentM),
						" m ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Ascent" })
					] }),
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						"↓ ",
						Math.round(j.descentM),
						" m ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Descent" })
					] }),
					/* @__PURE__ */ (0, G.jsxs)("span", { children: [
						j.grade >= 0 ? "+" : "",
						j.grade.toFixed(1),
						"% ",
						/* @__PURE__ */ (0, G.jsx)("small", { children: "Average grade" })
					] })
				] }) : /* @__PURE__ */ (0, G.jsx)("span", {
					className: "retki-range-no-height",
					children: "Elevation unavailable for this range."
				})]
			}),
			T && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: T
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
function It({ analysis: e, start: t, end: n }) {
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
				stroke: S[c(a)].color,
				strokeWidth: "2.5",
				fill: "none",
				vectorEffect: "non-scaling-stroke"
			}, n);
		})]
	});
}
// web/mapper/ElevationInspector.tsx
function Lt({ analysis: e, kind: t, getMap: n, onInspect: r, onClose: i, showRanges: a, onToggleMapRanges: o }) {
	let c = e[t], l = "Descents", u = "Descent", d = "#2563eb";
	t === "climbs" && (l = "Climbs", u = "Climb", d = "#ea580c"), t === "steepDrops" && (l = "Steep drops", u = "Steep drop", d = "#b45309");
	let f = l.toLowerCase(), p = (0, W.useRef)(null), [m, h] = (0, W.useState)(!1);
	(0, W.useEffect)(() => {
		if (p.current) return s(p.current, ".retki-range-heading", () => n()?.getContainer().getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight - 120));
	}, []);
	let [g, _] = (0, W.useState)(null);
	return (0, W.useEffect)(() => (document.querySelector(`[aria-label="Close ${f}"]`)?.focus(), () => {
		requestAnimationFrame(() => {
			document.activeElement === document.body && document.querySelector(`[aria-label^="Inspect ${f} ("]`)?.focus();
		});
	}), [t]), (0, W.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), i());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [i]), (0, W.useEffect)(() => {
		let r = n(), i = g === null ? void 0 : c[g];
		if (!r || !i) return;
		let a = ge(r, `retki-${t}-selection`);
		return a.show(ke(e, i.startM, i.endM), d), () => a.destroy();
	}, [
		e,
		g,
		t
	]), /* @__PURE__ */ (0, G.jsxs)("section", {
		ref: p,
		"data-minimized": m,
		className: "retki-climb-inspector",
		"aria-label": `Route ${f}`,
		children: [/* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-range-heading",
			tabIndex: 0,
			"aria-label": `Move ${f} panel with arrow keys`,
			children: [
				/* @__PURE__ */ (0, G.jsxs)("span", { children: [
					l,
					" ",
					/* @__PURE__ */ (0, G.jsx)("small", { children: c.length })
				] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": m ? `Expand ${f}` : `Minimize ${f}`,
					"aria-expanded": !m,
					onClick: () => h(!m),
					children: m ? "＋" : "−"
				}),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": `Close ${f}`,
					onClick: i,
					children: "×"
				})
			]
		}), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-climb-body",
			hidden: m,
			children: [
				t !== "steepDrops" && /* @__PURE__ */ (0, G.jsxs)("label", {
					className: "retki-climb-toggle",
					children: [/* @__PURE__ */ (0, G.jsx)("input", {
						type: "checkbox",
						checked: a,
						onChange: o
					}), `Show ${t} on map`]
				}),
				t === "steepDrops" && /* @__PURE__ */ (0, G.jsx)("p", { children: "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile." }),
				c.length === 0 ? /* @__PURE__ */ (0, G.jsx)("p", { children: `No ${f} meet these minimums.` }) : /* @__PURE__ */ (0, G.jsx)("ol", { children: c.slice(0, 20).map((n, i) => /* @__PURE__ */ (0, G.jsx)("li", { children: /* @__PURE__ */ (0, G.jsxs)("button", {
					type: "button",
					className: "retki-climb-option",
					"aria-pressed": g === i,
					onClick: () => {
						_(i), r(n.startM, n.endM);
					},
					children: [/* @__PURE__ */ (0, G.jsxs)("span", {
						className: "retki-climb-summary",
						children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: [
							u,
							" ",
							i + 1,
							/* @__PURE__ */ (0, G.jsxs)("small", { children: [
								Number((n.startM / 1e3).toFixed(1)),
								"–",
								Number((n.endM / 1e3).toFixed(1)),
								" km"
							] })
						] }), /* @__PURE__ */ (0, G.jsxs)("span", { children: [
							Number((n.distanceM / 1e3).toFixed(2)),
							" km · ",
							Math.round(t === "climbs" ? n.gainM : n.lossM),
							" m ",
							t === "climbs" ? "rise" : "drop",
							/* @__PURE__ */ (0, G.jsxs)("small", { children: [
								Number(n.grade.toFixed(1)),
								"% average · ~",
								Number(n.maxGrade.toFixed(1)),
								"% ",
								t === "climbs" ? "max" : "steepest"
							] })
						] })]
					}), /* @__PURE__ */ (0, G.jsx)(It, {
						analysis: e,
						start: n.startM,
						end: n.endM
					})]
				}) }, i)) }),
				c.length > 20 && /* @__PURE__ */ (0, G.jsx)("p", { children: `Showing the first 20 ${f}.` })
			]
		})]
	});
}
// web/mapper/routing-activity.ts
var Rt = 0, zt = /* @__PURE__ */ new Set(), Bt = () => zt.forEach((e) => e());
async function Vt(e) {
	Rt++, Bt();
	try {
		return await e;
	} finally {
		Rt--, Bt();
	}
}
var Ht = (e) => (zt.add(e), () => {
	zt.delete(e);
});
function Ut(e = 150) {
	let t = (0, W.useSyncExternalStore)(Ht, () => Rt > 0, () => !1), [n, r] = (0, W.useState)(!1);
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
var Wt = {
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
function Gt({ name: e }) {
	return /* @__PURE__ */ (0, G.jsx)("svg", {
		className: "retki-tool-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: Wt[e]
	});
}
function Kt({ icon: e, label: t, onClick: n, disabled: r, pressed: i, danger: a }) {
	return /* @__PURE__ */ (0, G.jsx)("button", {
		type: "button",
		className: a ? "retki-tool retki-tool--danger" : "retki-tool",
		"aria-label": t,
		title: t,
		disabled: r,
		"aria-pressed": i,
		onClick: n,
		children: /* @__PURE__ */ (0, G.jsx)(Gt, { name: e })
	});
}
function qt({ route: e, editor: t, distanceKm: n, climbingM: r, pointsVisible: i, onTogglePoints: a, onToggleLoop: o, onClear: s, onFit: c, mapSettings: l }) {
	let u = (0, W.useRef)(null), [d, f] = (0, W.useState)(!1), [p, m] = (0, W.useState)(!1), h = !!e.geometryLocked, g = e.segments.length > 0, _ = Ut();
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
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "undo",
						label: "Undo (⌘Z)",
						disabled: !t.canUndo,
						onClick: () => t.undo()
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "redo",
						label: "Redo (⇧⌘Z)",
						disabled: !t.canRedo,
						onClick: () => t.redo()
					}),
					/* @__PURE__ */ (0, G.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "reverse",
						label: "Reverse direction",
						disabled: h || e.waypoints.length < 2,
						onClick: () => t.execute({ type: "route.reverse" })
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "loop",
						label: e.closed ? "Open loop" : "Close loop",
						pressed: e.closed,
						disabled: h || !e.closed && e.waypoints.length < 2,
						onClick: o
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "fit",
						label: "Fit route to screen",
						disabled: e.waypoints.length === 0,
						onClick: c
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "points",
						label: i ? "Hide map markers" : "Show map markers",
						pressed: !i,
						onClick: a
					}),
					/* @__PURE__ */ (0, G.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, G.jsx)(Kt, {
						icon: "clear",
						danger: p,
						label: p ? "Click again to clear the route" : "Clear route",
						disabled: !Jt(e),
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
				children: /* @__PURE__ */ (0, G.jsx)(Gt, { name: "layers" })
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
function Jt(e) {
	return e.waypoints.length > 0 || e.segments.length > 0 || e.sections.length > 0 || e.markers.length > 0;
}
// web/mapper/upstream/editor/route-context-actions.ts
function Yt(e) {
	let { route: t, routeAction: n, editor: r, planner: i, branch: a, onEditSection: o, setRouteAction: s, extendRouteAt: c, addWaypointAt: l, applyRouteAction: u, removeWaypoint: d } = e, { branchDraft: f, setBranchDraft: p, startBranch: m, finishBranch: h, startBranchFromSegment: g, finishBranchAtSegment: _ } = a;
	if (!n) return [];
	let v = n.target, y = v.kind === "section" ? je(t, n.coordinate) : void 0, b = t.segments.find((e) => e.id === (v.kind === "segment" ? v.segmentId : y?.segmentId)), x = b ? et(b.geometry, nt(b.geometry, n.coordinate)) ?? n.coordinate : n.coordinate, S = !t.closed && t.waypoints.length > 1 ? [{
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
			let e = je(t, a.coordinate);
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
function Xt(e, t) {
	let n = t?.target;
	if (n?.kind === "waypoint") {
		let t = e.waypoints.findIndex(({ id: e }) => e === n.waypointId);
		return t === 0 ? "Route start" : t === e.waypoints.length - 1 ? "Route finish" : `Waypoint ${t + 1}`;
	}
	if (n?.kind === "marker") return e.markers.find(({ id: e }) => e === n.markerId)?.label ?? "Marker";
	if (n?.kind === "section") return e.sections.find(({ id: e }) => e === n.sectionId)?.name ?? "Route section";
}
// web/mapper/upstream/editor/route-overlays.ts
function Zt(e, { compareVariants: t, branchDraft: n, surfaceFacts: r }) {
	let i = t ? (e.variants ?? []).flatMap((t) => t.id === e.activeVariantId ? [] : $e(t, e.variantNetwork).map((e, n) => ({
		id: `variant:${t.id}:${n}`,
		geometry: e,
		style: t.style ?? { color: t.color },
		label: n === 0 ? D(t.name) : ""
	}))) : [], a = e.variants?.find(({ id: t }) => t === e.activeVariantId), o = new Set(a?.branchAssignments?.map(({ branchId: e }) => e)), s = t && a ? (e.variantNetwork?.branches ?? []).flatMap((t) => {
		let n = a.waypointIds?.indexOf(t.startWaypointId) ?? -1, r = a.waypointIds?.indexOf(t.endWaypointId) ?? -1;
		if (o.has(t.id) || n === -1 || r <= n) return [];
		let i = e.variants?.find(({ id: e }) => e === t.id);
		return $e(t, e.variantNetwork).map((e, n) => ({
			id: `branch:${t.id}:${n}`,
			geometry: e,
			style: i?.style ?? { color: i?.color ?? "#f59e0b" },
			label: n === 0 ? `Use ${D(t.name)}` : ""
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
	}] : [], u = P(e, r ?? []);
	return [
		...i,
		...s,
		...l,
		...u
	];
}
// web/mapper/CircuitLaps.tsx
function Qt({ route: t, editor: n, onSelect: r }) {
	let i = g(t), a = B(t), [o, s] = (0, W.useState)(String(i)), [c, l] = (0, W.useState)(""), [u, d] = (0, W.useState)(!1);
	if ((0, W.useEffect)(() => {
		s(String(i)), l("");
	}, [i, t.activeVariantId]), t.waypoints.length < 2) return null;
	let f = t.segments.reduce((e, t) => e + t.geometry.coordinates.length, 0), p = Math.min(50, Math.floor(E / Math.max(1, f)));
	function m() {
		if (!t.closed || a.length) return;
		let e = Number(o);
		!Number.isInteger(e) || e < 1 || e > p ? l(`Use 1–${p} total laps.`) : (l(""), e !== i && n.execute({
			type: "route.extension.set",
			pluginId: "retki.circuit",
			value: {
				...t.extensions?.["retki.circuit"] || {},
				[t.activeVariantId || "primary"]: e
			}
		}));
	}
	let h = le(t), _ = e(t);
	return !u && i <= 1 && !a.length ? /* @__PURE__ */ (0, G.jsxs)("div", {
		className: "circuit-laps circuit-laps--intro",
		children: [/* @__PURE__ */ (0, G.jsx)("p", {
			className: "control-hint",
			children: "For crits and loop races. Repeat a lap and distance, climbing, elevation and GPX count every lap."
		}), /* @__PURE__ */ (0, G.jsx)("button", {
			type: "button",
			onClick: () => d(!0),
			children: "Set up laps"
		})]
	}) : /* @__PURE__ */ (0, G.jsxs)("fieldset", {
		className: "circuit-laps",
		children: [
			/* @__PURE__ */ (0, G.jsx)("legend", {
				className: "visually-hidden",
				children: "Laps"
			}),
			a.length > 0 && /* @__PURE__ */ (0, G.jsx)("ol", {
				className: "circuit-repeat-list",
				children: a.map((e, i) => /* @__PURE__ */ (0, G.jsx)($t, {
					section: e,
					index: i,
					route: t,
					editor: n,
					onEdit: () => r(e.id)
				}, e.id))
			}),
			/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Laps of the whole loop", /* @__PURE__ */ (0, G.jsx)("input", {
				"aria-label": "Total laps",
				type: "number",
				min: "1",
				max: p,
				value: o,
				disabled: !t.closed || !!a.length,
				onChange: (e) => s(e.target.value),
				onBlur: m,
				onKeyDown: (e) => {
					e.key === "Enter" && (e.preventDefault(), m()), e.key === "Escape" && (s(String(i)), l(""));
				}
			})] }),
			/* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: a.length ? `Circuit repeats included · ${Number((h.distance / 1e3).toFixed(1))} km total.` : t.closed ? `${i} ${i === 1 ? "lap" : "laps"} of the whole route · ${Number((h.distance / 1e3).toFixed(1))} km total.` : "Close the loop (Route tools › Close loop) to ride it more than once."
			}),
			(c || _) && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: c || _
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "circuit-laps__part",
				children: [/* @__PURE__ */ (0, G.jsx)("p", {
					className: "control-hint",
					children: "Ride in, repeat one loop, then ride out: draw one full lap, then pick where it starts and ends."
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					disabled: i > 1 || a.length >= 8 || !t.segments.length,
					onClick: () => r(),
					children: "Repeat part of the route"
				})]
			})
		]
	});
}
function $t({ section: e, index: t, route: n, editor: r, onEdit: i }) {
	let [a, o] = (0, W.useState)(String(e.laps)), [s, c] = (0, W.useState)("");
	(0, W.useEffect)(() => {
		o(String(e.laps)), c("");
	}, [e.laps]);
	let l = w(n).find((t) => t.id === e.id), u = U(n, e.start), d = U(n, e.end), f = e.name || `Circuit ${t + 1}`;
	function p() {
		let t = Number(a);
		!Number.isInteger(t) || t < 2 || t > 50 ? c("Use 2–50 total laps.") : (c(""), t !== e.laps && A(r, n, B(n).map((n) => n.id === e.id ? {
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
			}), /* @__PURE__ */ (0, G.jsx)(Ot, {
				label: `Remove ${f}`,
				onClick: () => A(r, n, B(n).filter((t) => t.id !== e.id))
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
		/* @__PURE__ */ (0, G.jsx)("small", { children: u === void 0 || d === void 0 ? "Select the circuit again after changing its route points." : l ? `${T(l.distanceMeters)} per lap × ${e.laps} laps = ${T(l.distanceMeters * e.laps)}. Select the name to adjust.` : `${Number((u * rt(n) / 1e3).toFixed(2))}–${Number((d * rt(n) / 1e3).toFixed(2))} km` }),
		s && /* @__PURE__ */ (0, G.jsx)("p", {
			role: "alert",
			children: s
		})
	] });
}
// web/mapper/upstream/error-message.ts
function en(e, t) {
	return e instanceof Error ? e.message : t ?? String(e);
}
// web/mapper/upstream/editor/useRouteBranch.ts
var tn = [
	"#2563eb",
	"#f97316",
	"#8b5cf6",
	"#059669",
	"#e11d48"
];
function nn({ editor: e, route: t, routingProvider: n, onStart: r, onMenuClose: i }) {
	let [a, o] = (0, W.useState)(), s = (0, W.useRef)(void 0);
	(0, W.useEffect)(() => () => s.current?.abort(), []), (0, W.useEffect)(() => {
		a && t.activeVariantId !== a.sourceVariantId && (s.current?.abort(), o(void 0));
	}, [a, t.activeVariantId]);
	function c(t) {
		let n = e.document;
		n.activeVariantId || (n = e.execute({
			type: "variant.add",
			name: e.document.name.trim() || "Main route",
			color: tn[0]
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
				name: oe("Alternate path", s),
				color: tn[s.length % tn.length],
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
				error: en(e)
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
// web/mapper/upstream/packages/renderer/src/context-actions.ts
var rn = class {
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
}, an = class {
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
}, on = /* @__PURE__ */ RegExp("^[:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
function sn(e, t) {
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
var cn = function(e) {
	return on.exec(e) != null;
};
function ln(e) {
	return e !== void 0;
}
var un = [
	"hasOwnProperty",
	"toString",
	"valueOf",
	"__defineGetter__",
	"__defineSetter__",
	"__lookupGetter__",
	"__lookupSetter__"
], dn = [
	"__proto__",
	"constructor",
	"prototype"
], fn = {
	allowBooleanAttributes: !1,
	unpairedTags: []
};
function pn(e, t) {
	t = Object.assign({}, fn, t);
	let n = [], r = !1, i = !1;
	e[0] === "﻿" && (e = e.substr(1));
	for (let a = 0; a < e.length; a++) if (e[a] === "<" && e[a + 1] === "?") {
		if (a += 2, a = hn(e, a), a.err) return a;
	} else if (e[a] === "<") {
		let o = a;
		if (a++, e[a] === "!") {
			a = gn(e, a);
			continue;
		}
		{
			let s = !1;
			e[a] === "/" && (s = !0, a++);
			let c = "";
			for (; a < e.length && e[a] !== ">" && e[a] !== " " && e[a] !== "	" && e[a] !== "\n" && e[a] !== "\r"; a++) c += e[a];
			if (c = c.trim(), c[c.length - 1] === "/" && (c = c.substring(0, c.length - 1), a--), !Tn(c)) {
				let t;
				return t = c.trim().length === 0 ? "Invalid space after '<'." : "Tag '" + c + "' is an invalid name.", K("InvalidTag", t, q(e, a));
			}
			let l = yn(e, a);
			if (l === !1) return K("InvalidAttr", "Attributes for '" + c + "' have open quote.", q(e, a));
			let u = l.value;
			if (a = l.index, u[u.length - 1] === "/") {
				let n = a - u.length;
				u = u.substring(0, u.length - 1);
				let i = xn(u, t);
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
				let s = xn(u, t);
				if (s !== !0) return K(s.err.code, s.err.msg, q(e, a - u.length + s.err.line));
				if (i === !0) return K("InvalidXml", "Multiple possible root nodes found.", q(e, a));
				t.unpairedTags.indexOf(c) !== -1 || n.push({
					tagName: c,
					tagStartPos: o
				}), r = !0;
			}
			for (a++; a < e.length; a++) if (e[a] === "<") {
				if (e[a + 1] === "!") {
					a++, a = gn(e, a);
					continue;
				}
				if (e[a + 1] === "?") {
					if (a = hn(e, ++a), a.err) return a;
				} else break;
			} else if (e[a] === "&") {
				let t = Cn(e, a);
				if (t == -1) return K("InvalidChar", "char '&' is not expected.", q(e, a));
				a = t;
			} else if (i === !0 && !mn(e[a])) return K("InvalidXml", "Extra text at the end", q(e, a));
			e[a] === "<" && a--;
		}
	} else {
		if (mn(e[a])) continue;
		return K("InvalidChar", "char '" + e[a] + "' is not expected.", q(e, a));
	}
	return r ? n.length == 1 ? K("InvalidTag", "Unclosed tag '" + n[0].tagName + "'.", q(e, n[0].tagStartPos)) : n.length > 0 ? K("InvalidXml", "Invalid '" + JSON.stringify(n.map((e) => e.tagName), null, 4).replace(/\r?\n/g, "") + "' found.", {
		line: 1,
		col: 1
	}) : !0 : K("InvalidXml", "Start tag expected.", 1);
}
function mn(e) {
	return e === " " || e === "	" || e === "\n" || e === "\r";
}
function hn(e, t) {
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
function gn(e, t) {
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
var _n = "\"", vn = "'";
function yn(e, t) {
	let n = "", r = "", i = !1;
	for (; t < e.length; t++) {
		if (e[t] === _n || e[t] === vn) r === "" ? r = e[t] : r !== e[t] || (r = "");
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
function bn(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n;) {
		let i = r;
		for (; r < n && mn(e[r]);) r++;
		if (r >= n) break;
		if (e[r] === "=") {
			r++;
			continue;
		}
		let a = e.slice(i, r), o = r;
		for (; r < n && !mn(e[r]) && e[r] !== "=";) r++;
		let s = e.slice(o, r), c, l = r;
		for (; l < n && mn(e[l]);) l++;
		l < n && e[l] === "=" && (c = e.slice(r, l + 1), r = l + 1);
		let u, d, f = r;
		for (; f < n && mn(e[f]);) f++;
		if (f < n && (e[f] === "\"" || e[f] === "'")) {
			let t = f + 1, n = e.indexOf(e[f], t);
			n !== -1 && (u = e[f], d = e.slice(t, n), r = n + 1);
		}
		let p = { startIndex: i };
		p[1] = a, p[2] = s, p[3] = c, p[4] = u !== void 0 || void 0, p[5] = u, p[6] = d, t.push(p);
	}
	return t;
}
function xn(e, t) {
	let n = bn(e), r = {};
	for (let e = 0; e < n.length; e++) {
		if (n[e][1].length === 0) return K("InvalidAttr", "Attribute '" + n[e][2] + "' has no space in starting.", En(n[e]));
		if (n[e][3] !== void 0 && n[e][4] === void 0) return K("InvalidAttr", "Attribute '" + n[e][2] + "' is without value.", En(n[e]));
		if (n[e][3] === void 0 && !t.allowBooleanAttributes) return K("InvalidAttr", "boolean attribute '" + n[e][2] + "' is not allowed.", En(n[e]));
		let i = n[e][2];
		if (!wn(i)) return K("InvalidAttr", "Attribute '" + i + "' is an invalid name.", En(n[e]));
		if (!Object.prototype.hasOwnProperty.call(r, i)) r[i] = 1;
		else return K("InvalidAttr", "Attribute '" + i + "' is repeated.", En(n[e]));
	}
	return !0;
}
function Sn(e, t) {
	let n = /\d/;
	for (e[t] === "x" && (t++, n = /[\da-fA-F]/); t < e.length; t++) {
		if (e[t] === ";") return t;
		if (!e[t].match(n)) break;
	}
	return -1;
}
function Cn(e, t) {
	if (t++, e[t] === ";") return -1;
	if (e[t] === "#") return t++, Sn(e, t);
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
function wn(e) {
	return cn(e);
}
function Tn(e) {
	return cn(e);
}
function q(e, t) {
	let n = e.substring(0, t).split(/\r?\n/);
	return {
		line: n.length,
		col: n[n.length - 1].length + 1
	};
}
function En(e) {
	return e.startIndex + e[1].length;
}
// node_modules/@nodable/entities/src/entities.js
var Dn = {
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
}, On = {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}, kn = {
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
}, An = Object.freeze({
	ALLOW: "allow",
	BLOCK: "block",
	THROW: "throw"
}), jn = /* @__PURE__ */ new Set("!?\\\\/[]$%{}^&*()<>|+");
function Mn(e) {
	if (e[0] === "#") throw Error(`[EntityReplacer] Invalid character '#' in entity name: "${e}"`);
	for (let t of e) if (jn.has(t)) throw Error(`[EntityReplacer] Invalid character '${t}' in entity name: "${e}"`);
	return e;
}
function Nn(...e) {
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
var Pn = "external", Fn = "base", In = "all";
function Ln(e) {
	return !e || e === Pn ? /* @__PURE__ */ new Set([Pn]) : e === In ? /* @__PURE__ */ new Set([In]) : e === Fn ? /* @__PURE__ */ new Set([Fn]) : Array.isArray(e) ? new Set(e) : /* @__PURE__ */ new Set([Pn]);
}
var Rn = Object.freeze({
	allow: 0,
	leave: 1,
	remove: 2,
	throw: 3
}), zn = /* @__PURE__ */ new Set([
	9,
	10,
	13
]);
function Bn(e) {
	if (!e) return {
		xmlVersion: 1,
		onLevel: Rn.allow,
		nullLevel: Rn.remove
	};
	let t = e.xmlVersion === 1.1 ? 1.1 : 1, n = Rn[e.onNCR] ?? Rn.allow, r = Rn[e.nullNCR] ?? Rn.remove;
	return {
		xmlVersion: t,
		onLevel: n,
		nullLevel: Math.max(r, Rn.remove)
	};
}
var Vn = class {
	constructor(e = {}) {
		this._limit = e.limit || {}, this._maxTotalExpansions = this._limit.maxTotalExpansions || 0, this._maxExpandedLength = this._limit.maxExpandedLength || 0, this._postCheck = typeof e.postCheck == "function" ? e.postCheck : (e) => e, this._limitTiers = Ln(this._limit.applyLimitsTo ?? Pn), this._numericAllowed = e.numericAllowed ?? !0, this._baseMap = Nn(On, e.namedEntities || null), this._externalMap = Object.create(null), this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this._removeSet = new Set(e.remove && Array.isArray(e.remove) ? e.remove : []), this._leaveSet = new Set(e.leave && Array.isArray(e.leave) ? e.leave : []);
		let t = Bn(e.ncr);
		this._ncrXmlVersion = t.xmlVersion, this._ncrOnLevel = t.onLevel, this._ncrNullLevel = t.nullLevel, this._onExternalEntity = typeof e.onExternalEntity == "function" ? e.onExternalEntity : null, this._onInputEntity = typeof e.onInputEntity == "function" ? e.onInputEntity : null;
	}
	_applyRegistrationHook(e, t, n, r) {
		if (!e) return !0;
		let i = e(t, n);
		if (i === An.BLOCK) return !1;
		if (i === An.THROW) throw Error(`[EntityDecoder] Registration of ${r} entity "&${t};" was rejected by hook`);
		return !0;
	}
	setExternalEntities(e) {
		if (e) for (let t of Object.keys(e)) Mn(t);
		if (!this._onExternalEntity) {
			this._externalMap = Nn(e);
			return;
		}
		let t = Nn(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onExternalEntity, e, r, "external") && (n[e] = r);
		this._externalMap = n;
	}
	addExternalEntity(e, t) {
		Mn(e), typeof t == "string" && t.indexOf("&") === -1 && this._applyRegistrationHook(this._onExternalEntity, e, t, "external") && (this._externalMap[e] = t);
	}
	addInputEntities(e) {
		if (this._totalExpansions = 0, this._expandedLength = 0, !this._onInputEntity) {
			this._inputMap = Nn(e);
			return;
		}
		let t = Nn(e), n = Object.create(null);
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
			if (this._removeSet.has(l)) u = "", d === void 0 && (d = Pn);
			else if (this._leaveSet.has(l)) {
				a++;
				continue;
			} else if (l.charCodeAt(0) === 35) {
				let e = this._resolveNCR(l);
				if (e === void 0) {
					a++;
					continue;
				}
				u = e, d = Fn;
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
		return this._limitTiers.has(In) ? !0 : this._limitTiers.has(e);
	}
	_resolveName(e) {
		if (e in this._inputMap) return {
			value: this._inputMap[e],
			tier: Pn
		};
		if (e in this._externalMap) return {
			value: this._externalMap[e],
			tier: Pn
		};
		if (e in this._baseMap) return {
			value: this._baseMap[e],
			tier: Fn
		};
	}
	_classifyNCR(e) {
		return e === 0 ? this._ncrNullLevel : e >= 55296 && e <= 57343 || this._ncrXmlVersion === 1 && e >= 1 && e <= 31 && !zn.has(e) ? Rn.remove : -1;
	}
	_applyNCRAction(e, t, n) {
		switch (e) {
			case Rn.allow: return String.fromCodePoint(n);
			case Rn.remove: return "";
			case Rn.leave: return;
			case Rn.throw: throw Error(`[EntityDecoder] Prohibited numeric character reference &${t}; (U+${n.toString(16).toUpperCase().padStart(4, "0")})`);
			default: return String.fromCodePoint(n);
		}
	}
	_resolveNCR(e) {
		let t = e.charCodeAt(1), n;
		if (n = t === 120 || t === 88 ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), Number.isNaN(n) || n < 0 || n > 1114111) return;
		let r = this._classifyNCR(n);
		if (!this._numericAllowed && r < Rn.remove) return;
		let i = r === -1 ? this._ncrOnLevel : Math.max(this._ncrOnLevel, r);
		return this._applyNCRAction(i, e, n);
	}
}, Hn = (e) => un.includes(e) ? "__" + e : e, Un = {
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
	onDangerousProperty: Hn
};
function Wn(e, t) {
	if (typeof e != "string") return;
	let n = e.toLowerCase();
	if (un.some((e) => n === e.toLowerCase()) || dn.some((e) => n === e.toLowerCase())) throw Error(`[SECURITY] Invalid ${t}: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
}
function Gn(e, t) {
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
	} : Gn(!0);
}
var Kn = function(e) {
	let t = Object.assign({}, Un, e), n = [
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
	for (let { value: e, name: t } of n) e && Wn(e, t);
	return t.onDangerousProperty === null && (t.onDangerousProperty = Hn), t.processEntities = Gn(t.processEntities, t.htmlEntities), t.unpairedTagsSet = new Set(t.unpairedTags), t.stopNodes && Array.isArray(t.stopNodes) && (t.stopNodes = t.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), t;
}, qn = typeof Symbol == "function" ? Symbol("XML Node Metadata") : "@@xmlMetadata", Jn = class {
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
		e !== void 0 && (this.child[this.child.length - 1][qn] = { startIndex: e });
	}
	addEndIndex(e) {
		let t = this.child[this.child.length - 1];
		t !== void 0 && t[qn] !== void 0 && t[qn].endIndex === void 0 && (t[qn].endIndex = e);
	}
	static getMetaDataSymbol() {
		return qn;
	}
}, Yn = ":A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�", Xn = Yn + "\\-\\.\\d·̀-ͯ‿-⁀", Zn = ":A-Za-z_À-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿", Qn = Zn + "\\-\\.\\d·̀-ͯ҇‿-⁀", $n = (e, t, n = "") => {
	let r = `[${e.replace(":", "")}][${t.replace(":", "")}]*`;
	return {
		name: RegExp(`^[${e}][${t}]*$`, n),
		ncName: RegExp(`^${r}$`, n),
		qName: RegExp(`^${r}(?::${r})?$`, n),
		nmToken: RegExp(`^[${t}]+$`, n),
		nmTokens: RegExp(`^[${t}]+(?:\\s+[${t}]+)*$`, n)
	};
}, er = $n(Yn, Xn), tr = $n(Zn, Qn, "u"), nr = $n(":A-Za-z_", ":A-Za-z_\\-\\.\\d"), rr = (e = "1.0", t = !1) => t ? nr : e === "1.1" ? tr : er, ir = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1 } = {}) => rr(t, n).qName.test(e), ar = [
	"name",
	"ncName",
	"qName",
	"nmToken",
	"nmTokens"
], or = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1, maxCacheSize: r = 2048 } = {}) => {
	if (!ar.includes(e)) throw TypeError(`Unknown production "${e}". Must be one of: ${ar.join(", ")}`);
	let i = rr(t, n)[e], a = /* @__PURE__ */ new Map(), o = (e) => {
		let t = a.get(e);
		if (t !== void 0) return t;
		let n = i.test(e);
		return a.size < r && a.set(e, n), n;
	};
	return o.reset = () => {
		a = /* @__PURE__ */ new Map();
	}, o;
}, sr = class {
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
				if (a && lr(e, "!ENTITY", t)) {
					t += 7;
					let i, a;
					if ([i, a, t] = this.readEntityExp(e, t + 1, this.suppressValidationErr), a.indexOf("&") === -1) {
						if (this.options.enabled !== !1 && this.options.maxEntityCount != null && r >= this.options.maxEntityCount) throw Error(`Entity count (${r + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`);
						n[i] = a, r++;
					}
				} else if (a && lr(e, "!ELEMENT", t)) {
					t += 8;
					let { index: n } = this.readElementExp(e, t + 1);
					t = n;
				} else if (a && lr(e, "!ATTLIST", t)) t += 8;
				else if (a && lr(e, "!NOTATION", t)) {
					t += 9;
					let { index: n } = this.readNotationExp(e, t + 1, this.suppressValidationErr);
					t = n;
				} else if (lr(e, "!--", t)) o = !0;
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
		t = cr(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]) && e[t] !== "\"" && e[t] !== "'";) t++;
		let r = e.substring(n, t);
		if (ur(r, { xmlVersion: this.xmlVersion }), t = cr(e, t), !this.suppressValidationErr) {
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
		t = cr(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		!this.suppressValidationErr && ur(r, { xmlVersion: this.xmlVersion }), t = cr(e, t);
		let i = e.substring(t, t + 6).toUpperCase();
		if (!this.suppressValidationErr && i !== "SYSTEM" && i !== "PUBLIC") throw Error(`Expected SYSTEM or PUBLIC, found "${i}"`);
		t += i.length, t = cr(e, t);
		let a = null, o = null;
		if (i === "PUBLIC") [t, a] = this.readIdentifierVal(e, t, "publicIdentifier"), t = cr(e, t), (e[t] === "\"" || e[t] === "'") && ([t, o] = this.readIdentifierVal(e, t, "systemIdentifier"));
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
		t = cr(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		if (!this.suppressValidationErr && !ir(r, { xmlVersion: this.xmlVersion })) throw Error(`Invalid element name: "${r}"`);
		t = cr(e, t);
		let i = "";
		if (e[t] === "E" && lr(e, "MPTY", t)) t += 4;
		else if (e[t] === "A" && lr(e, "NY", t)) t += 2;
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
		t = cr(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		for (ur(r, { xmlVersion: this.xmlVersion }), t = cr(e, t), n = t; t < e.length && !/\s/.test(e[t]);) t++;
		let i = e.substring(n, t);
		if (!ur(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid attribute name: "${i}"`);
		t = cr(e, t);
		let a = "";
		if (e.substring(t, t + 8).toUpperCase() === "NOTATION") {
			if (a = "NOTATION", t += 8, t = cr(e, t), e[t] !== "(") throw Error(`Expected '(', found "${e[t]}"`);
			t++;
			let n = [];
			for (; t < e.length && e[t] !== ")";) {
				let r = t;
				for (; t < e.length && e[t] !== "|" && e[t] !== ")";) t++;
				let i = e.substring(r, t);
				if (i = i.trim(), !ur(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid notation name: "${i}"`);
				n.push(i), e[t] === "|" && (t++, t = cr(e, t));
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
		t = cr(e, t);
		let o = "";
		return e.substring(t, t + 8).toUpperCase() === "#REQUIRED" ? (o = "#REQUIRED", t += 8) : e.substring(t, t + 7).toUpperCase() === "#IMPLIED" ? (o = "#IMPLIED", t += 7) : [t, o] = this.readIdentifierVal(e, t, "ATTLIST"), {
			elementName: r,
			attributeName: i,
			attributeType: a,
			defaultValue: o,
			index: t
		};
	}
}, cr = (e, t) => {
	for (; t < e.length && /\s/.test(e[t]);) t++;
	return t;
};
function lr(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r] !== e[n + r + 1]) return !1;
	return !0;
}
function ur(e, t) {
	if (ir(e, { xmlVersion: t })) return e;
	throw Error(`Invalid entity name ${e}`);
}
// node_modules/anynum/digitTable.js
var dr = [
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
], fr = /* @__PURE__ */ new Map(), pr = 65535, mr = 1632, hr = (/* @__PURE__ */ new Uint8Array(63904)).fill(255);
for (let e of dr) for (let t = 0; t < 10; t++) {
	let n = e + t;
	n <= pr ? hr[n - mr] = t : fr.set(n, t);
}
// node_modules/anynum/anynum.js
var gr = 48, _r = 57, vr = 45, yr = /* @__PURE__ */ new Set([
	8722,
	65293,
	65123
]);
function br(e) {
	if (typeof e != "string") return e;
	let t = e.length;
	if (t === 0) return e;
	let n = -1;
	for (let r = 0; r < t; r++) {
		let i = e.charCodeAt(r);
		if (!(i >= gr && i <= _r || i === vr)) {
			if (i < 1632) {
				if (yr.has(i)) {
					n = r;
					break;
				}
			} else if (i >= 55296 && i <= 56319) {
				if (r + 1 < t) {
					let t = e.charCodeAt(r + 1);
					if (t >= 56320 && t <= 57343) {
						let e = 65536 + (i - 55296 << 10) + (t - 56320);
						if (fr.has(e)) {
							n = r;
							break;
						}
					}
				}
			} else if (hr[i - 1632] !== 255 || yr.has(i)) {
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
		if (n >= gr && n <= _r || n === vr) {
			r.push(e[i]);
			continue;
		}
		if (n < 1632) {
			r.push(yr.has(n) ? "-" : e[i]);
			continue;
		}
		if (n >= 55296 && n <= 56319) {
			if (i + 1 < t) {
				let t = e.charCodeAt(i + 1);
				if (t >= 56320 && t <= 57343) {
					let e = 65536 + (n - 55296 << 10) + (t - 56320), a = fr.get(e);
					if (a !== void 0) {
						r.push(String.fromCharCode(a + 48)), i++;
						continue;
					}
				}
			}
			r.push(e[i]);
			continue;
		}
		if (yr.has(n)) {
			r.push("-");
			continue;
		}
		let a = hr[n - mr];
		r.push(a === 255 ? e[i] : String.fromCharCode(a + 48));
	}
	return r.join("");
}
// node_modules/strnum/strnum.js
var xr = /^[-+]?0x[a-fA-F0-9]+$/, Sr = /^0b[01]+$/, Cr = /^0o[0-7]+$/, wr = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/, Tr = {
	hex: !0,
	binary: !1,
	octal: !1,
	leadingZeros: !0,
	decimalPoint: ".",
	eNotation: !0,
	infinity: "original",
	unicode: !1
};
function Er(e, t = {}) {
	if (t = Object.assign({}, Tr, t), !e || typeof e != "string") return e;
	let n = e.trim();
	if (n.length === 0 || t.skipLike !== void 0 && t.skipLike.test(n)) return e;
	if (n === "0" || t.unicode && (n = br(n), n === "0")) return 0;
	if (t.hex && xr.test(n)) return Ar(n, 16);
	if (t.binary && Sr.test(n)) return Ar(n, 2);
	if (t.octal && Cr.test(n)) return Ar(n, 8);
	if (!isFinite(n)) {
		let r = Number(n);
		return Number.isNaN(r) ? e : jr(e, r, t);
	}
	if (n.includes("e") || n.includes("E")) return Or(e, n, t);
	{
		let r = wr.exec(n);
		if (r) {
			let i = r[1] || "", a = r[2], o = kr(r[3]), s = i ? n[a.length + 1] === "." : n[a.length] === ".";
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
var Dr = /^([-+])?(0*)(\d*(\.\d*)?[eE][-\+]?\d+)$/;
function Or(e, t, n) {
	if (!n.eNotation) return e;
	let r = t.match(Dr);
	if (r) {
		let i = r[1] || "", a = r[3].indexOf("e") === -1 ? "E" : "e", o = r[2], s = i ? t[o.length + 1] === a : t[o.length] === a;
		return o.length > 1 && s ? e : o.length === 1 && (r[3].startsWith(`.${a}`) || r[3][0] === a) ? Number(t) : o.length > 0 ? n.leadingZeros && !s ? Number(t) : e : Number(t);
	}
	return e;
}
function kr(e) {
	if (e && e.indexOf(".") !== -1) {
		let t = e.length;
		for (; t > 0 && e.charCodeAt(t - 1) === 48;) t--;
		return e = e.slice(0, t), e === "." ? e = "0" : e[0] === "." ? e = "0" + e : e[e.length - 1] === "." && (e = e.substring(0, e.length - 1)), e;
	}
	return e;
}
function Ar(e, t) {
	let n = e.trim();
	if ((t === 2 || t === 8) && (e = n.substring(2)), parseInt) return parseInt(e, t);
	if (Number.parseInt) return Number.parseInt(e, t);
	if (window && window.parseInt) return window.parseInt(e, t);
	throw Error("parseInt, Number.parseInt, window.parseInt are not supported");
}
function jr(e, t, n) {
	let r = t === Infinity;
	switch (n.infinity.toLowerCase()) {
		case "null": return null;
		case "infinity": return t;
		case "string": return r ? "Infinity" : "-Infinity";
		default: return e;
	}
}
// node_modules/fast-xml-parser/src/ignoreAttributes.js
function Mr(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
// node_modules/path-expression-matcher/src/Expression.js
var Nr = class {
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
}, Pr = class {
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
}, Fr = class {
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
}, Ir = class {
	constructor(e = {}) {
		this.separator = e.separator || ".", this.path = [], this.siblingStacks = [], this._pathStringCache = null, this._view = new Fr(this), this._keptAttrs = [];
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
}, Lr = [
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
], Rr = [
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
], zr = [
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
], Br = [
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
], Vr = [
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
], Hr = [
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
], Ur = "[\"'\\s]*:", Wr = [
	{
		id: "nosql-where-operator",
		description: "$where — executes arbitrary JavaScript server-side in MongoDB",
		pattern: RegExp(`\\$where${Ur}`, "i")
	},
	{
		id: "nosql-ne-operator",
		description: "$ne — \"not equal\" operator used to bypass equality checks",
		pattern: RegExp(`\\$ne${Ur}`, "i")
	},
	{
		id: "nosql-gt-operator",
		description: "$gt — \"greater than\" used to bypass password/value checks",
		pattern: RegExp(`\\$gte?${Ur}`, "i")
	},
	{
		id: "nosql-lt-operator",
		description: "$lt / $lte — \"less than\" bypass variants",
		pattern: RegExp(`\\$lte?${Ur}`, "i")
	},
	{
		id: "nosql-regex-operator",
		description: "$regex — can be used to extract data character by character (blind injection)",
		pattern: RegExp(`\\$regex${Ur}`, "i")
	},
	{
		id: "nosql-or-operator",
		description: "$or — logical OR; used to create always-true conditions",
		pattern: RegExp(`\\$or${Ur}\\s*\\[`, "i")
	},
	{
		id: "nosql-and-operator",
		description: "$and — logical AND operator injection",
		pattern: RegExp(`\\$and${Ur}\\s*\\[`, "i")
	},
	{
		id: "nosql-nor-operator",
		description: "$nor — logical NOR operator injection",
		pattern: RegExp(`\\$nor${Ur}\\s*\\[`, "i")
	},
	{
		id: "nosql-exists-operator",
		description: "$exists — can enumerate fields to determine schema",
		pattern: RegExp(`\\$exists${Ur}`, "i")
	},
	{
		id: "nosql-in-operator",
		description: "$in — matches any value in a list; can enumerate values",
		pattern: RegExp(`\\$in${Ur}\\s*\\[`, "i")
	},
	{
		id: "nosql-expr-operator",
		description: "$expr — allows aggregation expressions in queries (MongoDB 3.6+)",
		pattern: RegExp(`\\$expr${Ur}`, "i")
	},
	{
		id: "nosql-function-operator",
		description: "$function — executes arbitrary JavaScript in MongoDB 4.4+",
		pattern: RegExp(`\\$function${Ur}`, "i")
	},
	{
		id: "nosql-accumulator-operator",
		description: "$accumulator — custom aggregation with arbitrary JS execution",
		pattern: RegExp(`\\$accumulator${Ur}`, "i")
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
], Gr = [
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
], Kr = [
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
], qr = [...Br, ...Kr], Jr = Object.freeze({
	colon: ":",
	Tab: "	",
	NewLine: "\n"
}), Yr = /&(?:#[xX]0*([0-9a-fA-F]{1,6});?|#0*([0-9]{1,7});?|([a-zA-Z][a-zA-Z0-9]{1,15});)/g;
function Xr(e) {
	return e.indexOf("&") === -1 ? e : e.replace(Yr, (e, t, n, r) => {
		if (r !== void 0) return Object.prototype.hasOwnProperty.call(Jr, r) ? Jr[r] : e;
		let i = t === void 0 ? parseInt(n, 10) : parseInt(t, 16);
		return !Number.isFinite(i) || i > 1114111 ? e : String.fromCodePoint(i);
	});
}
Lr.label = "HTML", Rr.label = "XML", zr.label = "SVG", Lr.decodeEntities = !0, Rr.decodeEntities = !0, zr.decodeEntities = !0, Br.label = "SQL", qr.label = "SQL-STRICT", Vr.label = "SHELL", Hr.label = "REDOS", Wr.label = "NOSQL", Gr.label = "LOG", Object.freeze({
	HTML: Lr,
	XML: Rr,
	SVG: zr,
	SQL: Br,
	"SQL-STRICT": qr,
	SHELL: Vr,
	REDOS: Hr,
	NOSQL: Wr,
	LOG: Gr
});
function Zr(e) {
	if (typeof e != "string") throw TypeError(`is-unsafe: first argument must be a string, got ${typeof e}`);
}
function Qr(e) {
	if (!(e instanceof RegExp)) {
		if (Array.isArray(e)) {
			if (e.length === 0) throw TypeError("is-unsafe: context must not be an empty array");
			if (Array.isArray(e[0])) {
				for (let t of e) if (!Array.isArray(t) || t.length === 0) throw TypeError("is-unsafe: each context in the array must be a non-empty pattern array (PatternList)");
			}
		} else throw TypeError(`is-unsafe: second argument must be a PatternList (e.g. HTML), an array of PatternLists (e.g. [HTML, XML]), or a RegExp. Got: ${typeof e}`);
	}
}
function $r(e) {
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
function ei(e, t) {
	if (!t.decodeEntities) return null;
	let n = Xr(e);
	return n === e ? null : n;
}
function ti(e, t) {
	let n = t.label ?? "CUSTOM", r = ei(e, t);
	for (let i of t) if (i.pattern.test(e) || r !== null && i.pattern.test(r)) return {
		context: n,
		id: i.id,
		description: i.description,
		pattern: i.pattern
	};
	return null;
}
function ni(e, t) {
	Zr(e), Qr(t);
	let { lists: n, regex: r } = $r(t);
	if (r) return r.test(e);
	for (let t of n) if (ti(e, t) !== null) return !0;
	return !1;
}
// node_modules/fast-xml-parser/src/xmlparser/OrderedObjParser.js
function ri(e, t) {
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
function ii(e) {
	if (!e || typeof e != "string") return;
	let t = e.indexOf(":");
	if (t !== -1 && t > 0) {
		let n = e.substring(0, t);
		if (n !== "xmlns") return n;
	}
}
var ai = class {
	constructor(e, t) {
		this.options = e, this.currentNode = null, this.tagsNodeStack = [], this.parseXml = di, this.parseTextData = oi, this.resolveNameSpace = si, this.buildAttributesMap = ui, this.isItStopNode = gi, this.replaceEntitiesValue = mi, this.readStopNodeData = xi, this.saveTextToParentTag = hi, this.addChild = pi, this.ignoreAttributesFn = Mr(this.options.ignoreAttributes), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
		let n = { ...On };
		this.options.entityDecoder ? this.entityDecoder = this.options.entityDecoder : (typeof this.options.htmlEntities == "object" ? n = this.options.htmlEntities : this.options.htmlEntities === !0 && (n = {
			...kn,
			...Dn
		}), this.entityDecoder = new Vn({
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
			onInputEntity: (e, t) => ni(t, [Lr, Rr]) ? An.BLOCK : An.ALLOW
		})), this.matcher = new Ir(), this.readonlyMatcher = this.matcher.readOnly(), this.isCurrentNodeStopNode = !1, this.stopNodeExpressionsSet = new Pr();
		let r = this.options.stopNodes;
		if (r && r.length > 0) {
			for (let e = 0; e < r.length; e++) {
				let t = r[e];
				typeof t == "string" ? this.stopNodeExpressionsSet.add(new Nr(t)) : t instanceof Nr && this.stopNodeExpressionsSet.add(t);
			}
			this.stopNodeExpressionsSet.seal();
		}
	}
};
function oi(e, t, n, r, i, a, o) {
	let s = this.options;
	if (e !== void 0 && (s.trimValues && !r && (e = e.trim()), e.length > 0)) {
		o || (e = this.replaceEntitiesValue(e, t, n));
		let r = s.jPath ? n.toString() : n, c = s.tagValueProcessor(t, e, r, i, a);
		return c == null ? e : typeof c != typeof e || c !== e ? c : s.trimValues || e.trim() === e ? Si(e, s.parseTagValue, s.numberParseOptions) : e;
	}
}
function si(e) {
	if (this.options.removeNSPrefix) {
		let t = e.split(":"), n = e.charAt(0) === "/" ? "/" : "";
		if (t[0] === "xmlns") return "";
		t.length === 2 && (e = n + t[1]);
	}
	return e;
}
var ci = /([^\s=]+)\s*(=\s*(?:"([^"]*)"|'([^']*)'))?/gm;
function li(e) {
	return e[3] === void 0 ? e[4] : e[3];
}
function ui(e, t, n, r = !1) {
	let i = this.options;
	if (r === !0 || i.ignoreAttributes !== !0 && typeof e == "string") {
		let r = sn(e, ci), a = r.length, o = {}, s = Array(a), c = !1, l = {};
		for (let e = 0; e < a; e++) {
			let t = this.resolveNameSpace(r[e][1]), a = li(r[e]);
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
				if (i.transformAttributeName && (n = i.transformAttributeName(n)), n = wi(n, i), li(r[e]) !== void 0) {
					let r = s[e], a = i.attributeValueProcessor(t, r, u);
					a == null ? o[n] = r : typeof a != typeof r || a !== r ? o[n] = a : o[n] = Si(r, i.parseAttributeValue, i.numberParseOptions), d = !0;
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
var di = function(e) {
	let t = this.options, n = t.captureMetaData ? [] : void 0;
	e = e.replace(/\r\n?/g, t.captureMetaData ? (e, t) => (e.length === 2 && n.push(t - n.length), "\n") : "\n");
	let r = new Jn("!xml"), i = r, a = "";
	this.matcher.reset(), this.entityDecoder.reset(), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
	let o = new sr(t.processEntities), s = e.length;
	for (let c = 0; c < s; c++) if (e[c] === "<") {
		let l = e.charCodeAt(c + 1);
		if (l === 47) {
			let o = vi(e, ">", c, "Closing Tag is not closed."), s = e.substring(c + 2, o).trim();
			if (t.removeNSPrefix) {
				let e = s.indexOf(":");
				e !== -1 && (s = s.substr(e + 1));
			}
			s = Ci(t.transformTagName, s, "", t).tagName, i && (a = this.saveTextToParentTag(a, i, this.readonlyMatcher));
			let l = this.matcher.getCurrentTag();
			if (s && t.unpairedTagsSet.has(s)) throw Error(`Unpaired tag can not be used as closing tag: </${s}>`);
			l && t.unpairedTagsSet.has(l) && (this.matcher.pop(), this.tagsNodeStack.pop()), this.matcher.pop(), this.isCurrentNodeStopNode = !1, i = this.tagsNodeStack.pop() || r, t.captureMetaData && i && i.addEndIndex(fi(o + 1, n)), a = "", c = o;
		} else if (l === 63) {
			let r = bi(e, c, !1, "?>");
			if (!r) throw Error("Pi Tag is not closed.");
			a = this.saveTextToParentTag(a, i, this.readonlyMatcher);
			let s = this.buildAttributesMap(r.tagExp, this.matcher, r.tagName, !0);
			if (s) {
				let e = s[this.options.attributeNamePrefix + "version"];
				this.entityDecoder.setXmlVersion(Number(e) || 1), o.setXmlVersion(Number(e) || 1);
			}
			if (!(t.ignoreDeclaration && r.tagName === "?xml" || t.ignorePiTags)) {
				let e = new Jn(r.tagName);
				e.add(t.textNodeName, ""), r.tagName !== r.tagExp && r.attrExpPresent && t.ignoreAttributes !== !0 && (e[":@"] = s);
				let a = t.captureMetaData ? fi(c, n) : c;
				this.addChild(i, e, this.readonlyMatcher, a), t.captureMetaData && i.addEndIndex(fi(r.closeIndex + 2, n));
			}
			c = r.closeIndex + 1;
		} else if (l === 33 && e.charCodeAt(c + 2) === 45 && e.charCodeAt(c + 3) === 45) {
			let n = vi(e, "-->", c + 4, "Comment is not closed.");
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
			let n = vi(e, "]]>", c, "CDATA is not closed.") - 2, r = e.substring(c + 9, n);
			a = this.saveTextToParentTag(a, i, this.readonlyMatcher);
			let o = this.parseTextData(r, i.tagname, this.readonlyMatcher, !0, !1, !0, !0);
			o ??= "", t.cdataPropName ? i.add(t.cdataPropName, [{ [t.textNodeName]: r }]) : i.add(t.textNodeName, o), c = n + 2;
		} else {
			let o = bi(e, c, t.removeNSPrefix);
			if (!o) {
				let t = e.substring(Math.max(0, c - 50), Math.min(s, c + 50));
				throw Error(`readTagExp returned undefined at position ${c}. Context: "${t}"`);
			}
			let l = o.tagName, u = o.rawTagName, d = o.tagExp, f = o.attrExpPresent, p = o.closeIndex;
			if ({tagName: l, tagExp: d} = Ci(t.transformTagName, l, d, t), t.strictReservedNames && (l === t.commentPropName || l === t.cdataPropName || l === t.textNodeName || l === t.attributesGroupName)) throw Error(`Invalid tag name: ${l}`);
			i && a && i.tagname !== "!xml" && (a = this.saveTextToParentTag(a, i, this.readonlyMatcher, !1));
			let m = i;
			m && t.unpairedTagsSet.has(m.tagname) && (i = this.tagsNodeStack.pop(), this.matcher.pop());
			let h = !1;
			d.length > 0 && d.lastIndexOf("/") === d.length - 1 && (h = !0, l[l.length - 1] === "/" ? (l = l.substr(0, l.length - 1), d = l) : d = d.substr(0, d.length - 1), f = l !== d);
			let g = null, _;
			_ = ii(u), l !== r.tagname && this.matcher.push(l, {}, _), l !== d && f && (g = this.buildAttributesMap(d, this.matcher, l), g && ri(g, t)), l !== r.tagname && (this.isCurrentNodeStopNode = this.isItStopNode());
			let v = t.captureMetaData ? fi(c, n) : c;
			if (this.isCurrentNodeStopNode) {
				let r = "";
				if (h) c = o.closeIndex;
				else if (t.unpairedTagsSet.has(l)) c = o.closeIndex;
				else {
					let t = this.readStopNodeData(e, u, p + 1);
					if (!t) throw Error(`Unexpected end of ${u}`);
					c = t.i, r = t.tagContent;
				}
				let a = new Jn(l);
				g && (a[":@"] = g), a.add(t.textNodeName, r), this.matcher.pop(), this.isCurrentNodeStopNode = !1, this.addChild(i, a, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(fi(c + 1, n));
			} else {
				if (h) {
					({tagName: l, tagExp: d} = Ci(t.transformTagName, l, d, t));
					let e = new Jn(l);
					g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(fi(p + 1, n)), this.matcher.pop(), this.isCurrentNodeStopNode = !1;
				} else if (t.unpairedTagsSet.has(l)) {
					let e = new Jn(l);
					g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), t.captureMetaData && i.addEndIndex(fi(o.closeIndex + 1, n)), this.matcher.pop(), this.isCurrentNodeStopNode = !1, c = o.closeIndex;
					continue;
				} else {
					let e = new Jn(l);
					if (this.tagsNodeStack.length > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
					this.tagsNodeStack.push(i), g && (e[":@"] = g), this.addChild(i, e, this.readonlyMatcher, v), i = e;
				}
				a = "", c = p;
			}
		}
	} else a += e[c];
	return r.child;
};
function fi(e, t) {
	let n = 0, r = t.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		t[i] < e ? n = i + 1 : r = i;
	}
	return e + n;
}
function pi(e, t, n, r) {
	this.options.captureMetaData || (r = void 0);
	let i = this.options.jPath ? n.toString() : n, a = this.options.updateTag(t.tagname, i, t[":@"]);
	a === !1 || (typeof a == "string" && (t.tagname = a), e.addChild(t, r));
}
function mi(e, t, n) {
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
function hi(e, t, n, r) {
	return e &&= (r === void 0 && (r = t.child.length === 0), e = this.parseTextData(e, t.tagname, n, !1, t[":@"] ? Object.keys(t[":@"]).length !== 0 : !1, r), e !== void 0 && e !== "" && t.add(this.options.textNodeName, e), ""), e;
}
function gi() {
	return this.stopNodeExpressionsSet.size !== 0 && this.matcher.matchesAny(this.stopNodeExpressionsSet);
}
function _i(e, t, n = ">") {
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
function vi(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i + t.length - 1;
}
function yi(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i;
}
function bi(e, t, n, r = ">") {
	let i = _i(e, t + 1, r);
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
function xi(e, t, n) {
	let r = n, i = 1, a = !1, o = -1, s = e.length;
	for (; n < s; n++) if (e[n] === "<") {
		let s = e.charCodeAt(n + 1);
		if (s === 47) {
			let a = yi(e, ">", n, `${t} is not closed`);
			if (e.substring(n + 2, a).trim() === t && (i--, i === 0)) return {
				tagContent: e.substring(r, n),
				i: a
			};
			n = a;
		} else if (s === 63) n = vi(e, "?>", n + 1, "StopNode is not closed.");
		else if (s === 33 && e.charCodeAt(n + 2) === 45 && e.charCodeAt(n + 3) === 45) n = vi(e, "-->", n + 3, "StopNode is not closed.");
		else if (s === 33 && e.charCodeAt(n + 2) === 91) n = vi(e, "]]>", n, "StopNode is not closed.") - 2;
		else {
			let r = a ? void 0 : bi(e, n, !1);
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
function Si(e, t, n) {
	if (t && typeof e == "string") {
		let t = e.trim();
		return t === "true" || t !== "false" && Er(e, n);
	}
	return ln(e) ? e : "";
}
function Ci(e, t, n, r) {
	if (e) {
		let r = e(t);
		n === t && (n = r), t = r;
	}
	return t = wi(t, r), {
		tagName: t,
		tagExp: n
	};
}
function wi(e, t) {
	if (dn.includes(e)) throw Error(`[SECURITY] Invalid name: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
	return un.includes(e) ? t.onDangerousProperty(e) : e;
}
// node_modules/fast-xml-parser/src/xmlparser/node2json.js
var Ti = Jn.getMetaDataSymbol();
function Ei(e, t) {
	if (!e || typeof e != "object") return {};
	if (!t) return e;
	let n = {};
	for (let r in e) if (r.startsWith(t)) {
		let i = r.substring(t.length);
		n[i] = e[r];
	} else n[r] = e[r];
	return n;
}
function Di(e, t, n, r) {
	return Oi(e, t, n, r);
}
function Oi(e, t, n, r) {
	let i, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = ki(s);
		if (c !== void 0 && c !== t.textNodeName) {
			let e = Ei(s[":@"] || {}, t.attributeNamePrefix);
			n.push(c, e);
		}
		if (c === t.textNodeName) i === void 0 ? i = s[c] : i += "" + s[c];
		else if (c === void 0) continue;
		else if (s[c]) {
			let e = Oi(s[c], t, n, r), i = ji(e, t);
			if (Object.keys(e).length === 0 && t.alwaysCreateTextNode && (e[t.textNodeName] = ""), s[":@"] ? Ai(e, s[":@"], r, t) : Object.keys(e).length === 1 && e[t.textNodeName] !== void 0 && !t.alwaysCreateTextNode ? e = e[t.textNodeName] : Object.keys(e).length === 0 && (t.alwaysCreateTextNode ? e[t.textNodeName] = "" : e = ""), s[Ti] !== void 0 && typeof e == "object" && e && (e[Ti] = s[Ti]), a[c] !== void 0 && Object.prototype.hasOwnProperty.call(a, c)) Array.isArray(a[c]) || (a[c] = [a[c]]), a[c].push(e);
			else {
				let n = t.jPath ? r.toString() : r;
				a[c] = t.isArray(c, n, i) ? [e] : e;
			}
			c !== void 0 && c !== t.textNodeName && n.pop();
		}
	}
	return typeof i == "string" ? i.length > 0 && (a[t.textNodeName] = i) : i !== void 0 && (a[t.textNodeName] = i), a;
}
function ki(e) {
	let t = Object.keys(e);
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n !== ":@") return n;
	}
}
function Ai(e, t, n, r) {
	if (t) {
		let i = Object.keys(t), a = i.length;
		for (let o = 0; o < a; o++) {
			let a = i[o], s = a.startsWith(r.attributeNamePrefix) ? a.substring(r.attributeNamePrefix.length) : a, c = r.jPath ? n.toString() + "." + s : n;
			e[a] = r.isArray(a, c, !0, !0) ? [t[a]] : t[a];
		}
	}
}
function ji(e, t) {
	let { textNodeName: n } = t, r = Object.keys(e).length;
	return !!(r === 0 || r === 1 && (e[n] || typeof e[n] == "boolean" || e[n] === 0));
}
// node_modules/fast-xml-parser/src/xmlparser/XMLParser.js
var Mi = class {
	constructor(e) {
		this.externalEntities = {}, this.options = Kn(e);
	}
	parse(e, t) {
		if (typeof e != "string" && e.toString) e = e instanceof Uint8Array && !(typeof Buffer < "u" && Buffer.isBuffer(e)) ? new TextDecoder("utf-8", { ignoreBOM: !0 }).decode(e) : e.toString();
		else if (typeof e != "string") throw Error("XML data is accepted in String or Bytes[] form.");
		if (t) {
			t === !0 && (t = {});
			let n = pn(e, t);
			if (n !== !0) throw Error(`${n.err.msg}:${n.err.line}:${n.err.col}`);
		}
		let n = new ai(this.options, this.externalEntities), r = n.parseXml(e);
		return this.options.preserveOrder || r === void 0 ? r : Di(r, this.options, n.matcher, n.readonlyMatcher);
	}
	addEntity(e, t) {
		if (t.indexOf("&") !== -1) throw Error("Entity value can't have '&'");
		if (e.indexOf("&") !== -1 || e.indexOf(";") !== -1) throw Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
		if (t === "&") throw Error("An entity with value '&' is not permitted");
		this.externalEntities[e] = t;
	}
	static getMetaDataSymbol() {
		return Jn.getMetaDataSymbol();
	}
};
// node_modules/fast-xml-builder/src/util.js
function J(e) {
	return typeof e == "number" && Object.is(e, -0) ? "-0" : String(e);
}
function Ni(e) {
	return J(e).replace(/--/g, "- -").replace(/--/g, "- -").replace(/-$/, "- ");
}
function Pi(e) {
	return J(e).replace(/\]\]>/g, "]]]]><![CDATA[>");
}
function Fi(e) {
	return J(e).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function Ii(e, t, n, r, i) {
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
var Li = "\n";
function Ri(e, t) {
	if (!Array.isArray(e) || e.length === 0) return "1.0";
	let n = e[0];
	if (Wi(n) === "?xml") {
		let e = n[":@"];
		if (e) {
			let n = t.attributeNamePrefix + "version";
			if (e[n]) return e[n];
		}
	}
	return "1.0";
}
function zi(e, t) {
	let n = "";
	t.format && (n = Li);
	let r = [];
	if (t.stopNodes && Array.isArray(t.stopNodes)) for (let e = 0; e < t.stopNodes.length; e++) {
		let n = t.stopNodes[e];
		typeof n == "string" ? r.push(new Nr(n)) : n instanceof Nr && r.push(n);
	}
	let i = or("qName", { xmlVersion: Ri(e, t) }), a = new Ir();
	return Bi(e, t, n, a, r, i);
}
function Bi(e, t, n, r, i, a) {
	let o = "", s = !1;
	if (t.maxNestedTags && r.getDepth() > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) {
		if (e != null) {
			let n = J(e);
			return n = qi(n, t), n;
		}
		return "";
	}
	for (let c = 0; c < e.length; c++) {
		let l = e[c], u = Wi(l);
		if (u === void 0) continue;
		let d = u === t.textNodeName || u === t.cdataPropName || u === t.commentPropName ? u : Ii(u, !1, t, r, a), f = Vi(l[":@"], t);
		r.push(d, f);
		let p = Ki(r, i);
		if (d === t.textNodeName) {
			let e = l[u];
			p || (e = t.tagValueProcessor(d, e), e = qi(e, t)), e = J(e), s && (o += n), o += e, s = !1, r.pop();
			continue;
		}
		if (d === t.cdataPropName) {
			s && (o += n);
			let e = l[u][0][t.textNodeName], i = Pi(e);
			o += `<![CDATA[${i}]]>`, s = !1, r.pop();
			continue;
		}
		if (d === t.commentPropName) {
			let e = l[u][0][t.textNodeName], i = Ni(e);
			o += n + `<!--${i}-->`, s = !0, r.pop();
			continue;
		}
		if (d[0] === "?") {
			let e = Gi(l[":@"], t, p, r, a);
			o += (d === "?xml" ? "" : n) + `<${d}${e}?>`, s = !0, r.pop();
			continue;
		}
		let m = n;
		m !== "" && (m += t.indentBy);
		let h = n + `<${d}${Gi(l[":@"], t, p, r, a)}`, g;
		g = p ? Hi(l[u], t, r.getDepth()) : Bi(l[u], t, m, r, i, a), t.unpairedTags.indexOf(d) === -1 ? (!g || g.length === 0) && t.suppressEmptyNode ? o += h + "/>" : g && g.endsWith(">") ? o += h + `>${g}${n}</${d}>` : (o += h + ">", g && n !== "" && (g.includes("/>") || g.includes("</")) ? o += n + t.indentBy + g + n : o += g, o += `</${d}>`) : t.suppressUnpairedNode ? o += h + ">" : o += h + "/>", s = !0, r.pop();
	}
	return o;
}
function Vi(e, t) {
	if (!e || t.ignoreAttributes) return null;
	let n = {}, r = !1;
	for (let i in e) {
		if (!Object.prototype.hasOwnProperty.call(e, i)) continue;
		let a = i.startsWith(t.attributeNamePrefix) ? i.substr(t.attributeNamePrefix.length) : i;
		n[a] = Fi(e[i]), r = !0;
	}
	return r ? n : null;
}
function Hi(e, t, n = 0) {
	if (t.maxNestedTags && n > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) return e == null ? "" : J(e);
	let r = "";
	for (let i = 0; i < e.length; i++) {
		let a = e[i], o = Wi(a);
		if (o === t.textNodeName) r += J(a[o]);
		else if (o === t.cdataPropName) r += a[o][0][t.textNodeName];
		else if (o === t.commentPropName) r += a[o][0][t.textNodeName];
		else if (o && o[0] === "?") continue;
		else if (o) {
			let e = Ui(a[":@"], t), i = Hi(a[o], t, n + 1);
			!i || i.length === 0 ? r += `<${o}${e}/>` : r += `<${o}${e}>${i}</${o}>`;
		}
	}
	return r;
}
function Ui(e, t) {
	let n = "";
	if (e && !t.ignoreAttributes) for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = e[r];
		i === !0 && t.suppressBooleanAttributes ? n += ` ${r.substr(t.attributeNamePrefix.length)}` : n += ` ${r.substr(t.attributeNamePrefix.length)}="${Fi(i)}"`;
	}
	return n;
}
function Wi(e) {
	let t = Object.keys(e);
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (Object.prototype.hasOwnProperty.call(e, r) && r !== ":@") return r;
	}
}
function Gi(e, t, n, r, i) {
	let a = "";
	if (e && !t.ignoreAttributes) for (let o in e) {
		if (!Object.prototype.hasOwnProperty.call(e, o)) continue;
		let s = o.substr(t.attributeNamePrefix.length), c = n ? s : Ii(s, !0, t, r, i), l;
		n ? l = e[o] : (l = t.attributeValueProcessor(o, e[o]), l = qi(l, t)), l === !0 && t.suppressBooleanAttributes ? a += ` ${c}` : a += ` ${c}="${Fi(l)}"`;
	}
	return a;
}
function Ki(e, t) {
	if (!t || t.length === 0) return !1;
	for (let n = 0; n < t.length; n++) if (e.matches(t[n])) return !0;
	return !1;
}
function qi(e, t) {
	if (e && e.length > 0 && t.processEntities) for (let n = 0; n < t.entities.length; n++) {
		let r = t.entities[n];
		e = e.replace(r.regex, r.val);
	}
	return e;
}
// node_modules/fast-xml-builder/src/ignoreAttributes.js
function Ji(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
// node_modules/fast-xml-builder/src/fxb.js
var Yi = {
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
function Xi(e) {
	if (this.options = Object.assign({}, Yi, e), this.options.stopNodes && Array.isArray(this.options.stopNodes) && (this.options.stopNodes = this.options.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), this.stopNodeExpressions = [], this.options.stopNodes && Array.isArray(this.options.stopNodes)) for (let e = 0; e < this.options.stopNodes.length; e++) {
		let t = this.options.stopNodes[e];
		typeof t == "string" ? this.stopNodeExpressions.push(new Nr(t)) : t instanceof Nr && this.stopNodeExpressions.push(t);
	}
	this.options.ignoreAttributes === !0 || this.options.attributesGroupName ? this.isAttribute = function() {
		return !1;
	} : (this.ignoreAttributesFn = Ji(this.options.ignoreAttributes), this.attrPrefixLen = this.options.attributeNamePrefix.length, this.isAttribute = ea), this.processTextOrObjNode = Qi, this.options.format ? (this.indentate = $i, this.tagEndChar = ">\n", this.newLine = "\n") : (this.indentate = function() {
		return "";
	}, this.tagEndChar = ">", this.newLine = "");
}
function Zi(e, t) {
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
Xi.prototype.build = function(e) {
	if (this.options.preserveOrder) return zi(e, this.options);
	{
		Array.isArray(e) && this.options.arrayNodeName && this.options.arrayNodeName.length > 1 && (e = { [this.options.arrayNodeName]: e });
		let t = new Ir(), n = or("qName", { xmlVersion: Zi(e, this.options) });
		return this.j2x(e, 0, t, n).val;
	}
}, Xi.prototype.j2x = function(e, t, n, r) {
	let i = "", a = "";
	if (this.options.maxNestedTags && n.getDepth() >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	let o = this.options.jPath ? n.toString() : n, s = this.checkStopNode(n);
	for (let c in e) {
		if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
		let l = c === this.options.textNodeName || c === this.options.cdataPropName || c === this.options.commentPropName || this.options.attributesGroupName && c === this.options.attributesGroupName || this.isAttribute(c) ? c : Ii(c, !1, this.options, n, r);
		if (e[c] === void 0) this.isAttribute(c) && (a += "");
		else if (e[c] === null) this.isAttribute(c) || l === this.options.cdataPropName || l === this.options.commentPropName ? a += "" : l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
		else if (e[c] instanceof Date) a += this.buildTextValNode(e[c], l, "", t, n);
		else if (typeof e[c] != "object") {
			let u = this.isAttribute(c);
			if (u && !this.ignoreAttributesFn(u, o)) {
				let t = Ii(u, !0, this.options, n, r);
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
				let a = Ii(t[o], !0, this.options, n, r);
				i += this.buildAttrPairStr(a, J(e[c][t[o]]), s);
			}
		} else a += this.processTextOrObjNode(e[c], l, t, n, r);
	}
	return {
		attrStr: i,
		val: a
	};
}, Xi.prototype.buildAttrPairStr = function(e, t, n) {
	return n || (t = this.options.attributeValueProcessor(e, J(t)), t = this.replaceEntitiesValue(t)), this.options.suppressBooleanAttributes && t === "true" ? " " + e : " " + e + "=\"" + Fi(t) + "\"";
};
function Qi(e, t, n, r, i) {
	let a = this.extractAttributes(e);
	if (r.push(t, a), this.checkStopNode(r)) {
		let i = this.buildRawContent(e, r.getDepth()), a = this.buildAttributesForStopNode(e);
		return r.pop(), this.buildObjectNode(i, t, a, n);
	}
	let o = this.j2x(e, n + 1, r, i);
	return r.pop(), t[0] === "?" ? this.buildTextValNode("", t, o.attrStr, n, r) : e[this.options.textNodeName] !== void 0 && Object.keys(e).length === 1 ? this.buildTextValNode(e[this.options.textNodeName], t, o.attrStr, n, r) : this.buildObjectNode(o.val, t, o.attrStr, n);
}
Xi.prototype.extractAttributes = function(e) {
	if (!e || typeof e != "object") return null;
	let t = {}, n = !1;
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let r = e[this.options.attributesGroupName];
		for (let e in r) {
			if (!Object.prototype.hasOwnProperty.call(r, e)) continue;
			let i = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e;
			t[i] = Fi(r[e]), n = !0;
		}
	} else for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = this.isAttribute(r);
		i && (t[i] = Fi(e[r]), n = !0);
	}
	return n ? t : null;
}, Xi.prototype.buildRawContent = function(e, t = 0) {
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
}, Xi.prototype.buildAttributesForStopNode = function(e) {
	if (!e || typeof e != "object") return "";
	let t = "";
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let n = e[this.options.attributesGroupName];
		for (let e in n) {
			if (!Object.prototype.hasOwnProperty.call(n, e)) continue;
			let r = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e, i = n[e];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Fi(i) + "\"";
		}
	} else for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n)) continue;
		let r = this.isAttribute(n);
		if (r) {
			let i = e[n];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + Fi(i) + "\"";
		}
	}
	return t;
}, Xi.prototype.buildObjectNode = function(e, t, n, r) {
	if (e === "") return t[0] === "?" ? this.indentate(r) + "<" + t + n + "?" + this.tagEndChar : this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar;
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = "</" + t + this.tagEndChar, a = "";
		return t[0] === "?" && (a = "?", i = ""), (n || n === "") && e.indexOf("<") === -1 ? this.indentate(r) + "<" + t + n + a + ">" + e + i : this.options.commentPropName !== !1 && t === this.options.commentPropName && a.length === 0 ? this.indentate(r) + `<!--${Ni(e)}-->` + this.newLine : this.indentate(r) + "<" + t + n + a + this.tagEndChar + e + this.indentate(r) + i;
	}
}, Xi.prototype.closeTag = function(e) {
	let t = "";
	return this.options.unpairedTags.indexOf(e) === -1 ? t = this.options.suppressEmptyNode ? "/" : `></${e}` : this.options.suppressUnpairedNode || (t = "/"), t;
}, Xi.prototype.checkStopNode = function(e) {
	if (!this.stopNodeExpressions || this.stopNodeExpressions.length === 0) return !1;
	for (let t = 0; t < this.stopNodeExpressions.length; t++) if (e.matches(this.stopNodeExpressions[t])) return !0;
	return !1;
}, Xi.prototype.buildTextValNode = function(e, t, n, r, i) {
	if (this.options.cdataPropName !== !1 && t === this.options.cdataPropName) {
		let t = Pi(e);
		return this.indentate(r) + `<![CDATA[${t}]]>` + this.newLine;
	}
	if (this.options.commentPropName !== !1 && t === this.options.commentPropName) {
		let t = Ni(e);
		return this.indentate(r) + `<!--${t}-->` + this.newLine;
	}
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = this.options.tagValueProcessor(t, e);
		return i = this.replaceEntitiesValue(i), i = J(i), i === "" ? this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar : this.indentate(r) + "<" + t + n + ">" + i + "</" + t + this.tagEndChar;
	}
}, Xi.prototype.replaceEntitiesValue = function(e) {
	if (e && e.length > 0 && this.options.processEntities) for (let t = 0; t < this.options.entities.length; t++) {
		let n = this.options.entities[t];
		e = e.replace(n.regex, n.val);
	}
	return e;
};
function $i(e) {
	return this.options.indentBy.repeat(e);
}
function ea(e) {
	return e.startsWith(this.options.attributeNamePrefix) && e !== this.options.textNodeName ? e.substr(this.attrPrefixLen) : !1;
}
// node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js
var ta = Xi;
// web/mapper/upstream/packages/gpx/src/portable-route-data.ts
function na(e) {
	return {
		version: 1,
		closed: e.closed,
		style: e.style,
		annotationTypes: e.annotationTypes,
		sections: e.sections.flatMap((t) => {
			let n = U(e, t.start), r = U(e, t.end);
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
			let n = U(e, t.anchor);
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
function ra(e) {
	if (typeof e == "string") try {
		let t = JSON.parse(e);
		return ia(t) ? t : void 0;
	} catch {
		return;
	}
}
function ia(e) {
	return ma(e) ? e.version === 1 && typeof e.closed == "boolean" && ca(e.style) && Array.isArray(e.annotationTypes) && e.annotationTypes.every(aa) && Array.isArray(e.sections) && e.sections.every(oa) && Array.isArray(e.markers) && e.markers.every(sa) : !1;
}
function aa(e) {
	return ma(e) && typeof e.id == "string" && typeof e.label == "string" && typeof e.color == "string" && da(e.icon);
}
function oa(e) {
	return ma(e) && typeof e.id == "string" && ua(e.startOffset) && ua(e.endOffset) && da(e.annotationTypeId) && da(e.name) && (e.style === void 0 || ca(e.style)) && (e.data === void 0 || ma(e.data));
}
function sa(e) {
	return ma(e) && typeof e.id == "string" && ua(e.offset) && da(e.kind) && da(e.annotationTypeId) && da(e.label) && (e.data === void 0 || ma(e.data));
}
function ca(e) {
	return ma(e) ? da(e.color) && da(e.casingColor) && da(e.gradientColor) && (e.colorBy === void 0 || e.colorBy === "elevation" || e.colorBy === "grade") && (e.gradientColors === void 0 || Array.isArray(e.gradientColors) && e.gradientColors.length <= 8 && e.gradientColors.every((e) => typeof e == "string")) && (e.gradientMode === void 0 || [
		"blend",
		"bands",
		"ribbon"
	].includes(e.gradientMode)) && (e.direction === void 0 || la(e.direction)) && fa(e.opacity) && fa(e.width) && (e.dash === void 0 || Array.isArray(e.dash) && e.dash.every(pa)) : !1;
}
function la(e) {
	return ma(e) && (e.enabled === void 0 || typeof e.enabled == "boolean") && da(e.color) && da(e.haloColor) && fa(e.haloWidth) && da(e.icon);
}
function ua(e) {
	return pa(e) && e >= 0 && e <= 1;
}
function da(e) {
	return e === void 0 || typeof e == "string";
}
function fa(e) {
	return e === void 0 || pa(e);
}
function pa(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function ma(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
// web/mapper/upstream/packages/gpx/src/export-gpx-route.ts
var ha = new ta({
	attributeNamePrefix: "@_",
	format: !0,
	ignoreAttributes: !1,
	suppressEmptyNode: !0
});
function ga(e, t = {}) {
	let n = Ae(ee(e), t.repeats, t.laps), r = n.points();
	if (r.length < 2) throw Error("A route requires at least two points to export.");
	let i = na(e), a = n.spans.length > 1, o = /* @__PURE__ */ new Map(), s = (e, t) => n.distanceMeters > 0 ? (t.outputStartM + (e - t.startOffset) * n.baseDistance) / n.distanceMeters : 0, c = {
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
	return ha.build({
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
var _a = class extends Error {
	constructor(e) {
		super(e), this.name = "GpxParseError";
	}
}, va = new Mi({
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
function ya(e) {
	let t;
	try {
		t = va.parse(e);
	} catch (e) {
		throw new _a(e instanceof Error ? e.message : "GPX could not be parsed.");
	}
	let n = xa(xa(t).gpx), r = Sa(n.trk)[0], i = Sa(n.rte)[0], a = (r ? Sa(r.trkseg).flatMap((e) => Sa(e.trkpt)) : i ? Sa(i.rtept) : []).flatMap(ba);
	if (a.length < 2) throw new _a("A GPX route requires at least two valid points.");
	let o = wa(r?.name ?? i?.name), s = ra(xa(xa(n.metadata).extensions).route);
	return {
		...o ? { name: o } : {},
		points: a,
		...s ? { routeData: s } : {}
	};
}
function ba(e) {
	let t = Ca(e.lat), n = Ca(e.lon);
	if (t === void 0 || n === void 0) return [];
	let r = Ca(e.ele);
	return [{
		coordinate: V(n, t),
		...r === void 0 ? {} : { elevation: r }
	}];
}
function xa(e) {
	return typeof e == "object" && e ? e : {};
}
function Sa(e) {
	return Array.isArray(e) ? e.map(xa) : [];
}
function Ca(e) {
	let t = typeof e == "number" ? e : typeof e == "string" && e.trim() ? Number(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
}
function wa(e) {
	return typeof e == "string" && e.trim() ? e.trim() : void 0;
}
// web/mapper/upstream/packages/gpx/src/import-gpx-route.ts
function Ta(e, t) {
	let n = ya(e), r = t.createId ?? (() => crypto.randomUUID()), i = y({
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
		closed: n.routeData?.closed ?? Ea(a.coordinate, o.coordinate),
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
		...f,
		sections: n.routeData.sections.flatMap((e) => {
			let t = Me(f, e.startOffset), n = Me(f, e.endOffset);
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
			let t = Me(f, e.offset);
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
function Ea(e, t) {
	return e.longitude === t.longitude && e.latitude === t.latitude;
}
// web/mapper/upstream/editor/GpxTools.tsx
function Da({ editor: t, route: n }) {
	let [r, i] = (0, W.useState)();
	async function a(e) {
		let r = e.target.files?.[0];
		if (r) try {
			if (r.size > 5242880) throw Error("Choose a GPX file smaller than 5 MiB.");
			t.replaceDocument(Ta(await r.text(), { id: n.id })), i(void 0);
		} catch (e) {
			i(en(e, "GPX import failed."));
		} finally {
			e.target.value = "";
		}
	}
	function o() {
		let e = URL.createObjectURL(new Blob([ga(n, pe(n))], { type: "application/gpx+xml" })), t = document.createElement("a");
		t.href = e, t.download = `${n.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route"}.gpx`, t.click(), URL.revokeObjectURL(e);
	}
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, G.jsx)("summary", { children: "GPX import & export" }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Import GPX", /* @__PURE__ */ (0, G.jsx)("input", {
					type: "file",
					accept: ".gpx,application/gpx+xml",
					onChange: (e) => void a(e)
				})] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					disabled: !n.segments.length || !!e(n),
					onClick: o,
					children: "Export GPX"
				}),
				r && /* @__PURE__ */ (0, G.jsx)("p", {
					role: "alert",
					children: r
				}),
				n.geometryLocked && /* @__PURE__ */ (0, G.jsxs)("p", { children: [
					"Imported geometry is locked.",
					" ",
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						onClick: () => t.execute({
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
function Oa({ registry: e, context: t, defaultActions: n = [], title: r, className: i, style: a, anchorPoint: o, boundary: s, renderIcon: c, onClose: l, children: u }) {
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
	function y(e) {
		h(e.id), _(void 0), Promise.resolve(e.run()).then(() => {
			h(void 0), e.closeOnRun !== !1 && l();
		}).catch((e) => {
			h(void 0), _(e instanceof Error ? e.message : String(e));
		});
	}
	let b = /* @__PURE__ */ (0, G.jsxs)("div", {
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
				onClick: () => y(e),
				children: [e.icon && c?.(e.icon), /* @__PURE__ */ (0, G.jsx)("span", { children: m === e.id ? "Working…" : e.label })]
			}, e.id)),
			g && /* @__PURE__ */ (0, G.jsx)("p", {
				role: "alert",
				children: g
			})
		]
	});
	return s ? (0, Tt.createPortal)(b, document.body) : b;
}
// web/mapper/upstream/packages/react/src/RouteMap.tsx
function ka({ document: e, renderer: t, ref: n, className: r, focusCoordinate: i, routeAlternatives: a = [], waypointsVisible: o = !0, onMapClick: s, onRendererError: c, onSegmentMove: l, onTargetActivate: u, onWaypointMove: d, onMarkerMove: f, onSectionBoundaryMove: p }) {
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
function Aa(e) {
	(0, W.useEffect)(() => {
		function t(t) {
			t.defaultPrevented || t.altKey || !(t.metaKey || t.ctrlKey) || t.key.toLowerCase() !== "z" || ja(t.target) || (t.preventDefault(), t.shiftKey ? e.redo() : e.undo());
		}
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [e]);
}
function ja(e) {
	return e instanceof HTMLElement && !!e.closest("input, select, textarea, [contenteditable='true']");
}
// web/mapper/upstream/packages/react/src/use-route-draft.ts
function Ma(e, t, n = 500) {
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
function Na(e) {
	let t = (0, W.useCallback)((t) => e.subscribe(() => t()), [e]), n = (0, W.useCallback)(() => e.document, [e]);
	return (0, W.useSyncExternalStore)(t, n, n);
}
// web/mapper/upstream/packages/react/src/use-route-planner.ts
function Pa(e) {
	return (0, W.useSyncExternalStore)((t) => e.subscribe(t), () => e.state);
}
// web/mapper/upstream/editor/LineSample.tsx
function Fa({ colors: e, mode: t = "blend", width: n = 5 }) {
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
var Ia = [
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
], La = [i, "#e4572e"], Ra = [{
	id: "solid",
	label: "Solid"
}, {
	id: "colors",
	label: "Colours"
}], za = [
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
function Ba({ editor: e, route: t }) {
	let n = t.style.colorBy === "elevation" || t.style.colorBy === "grade", r = f(t.style), i;
	n || (i = r ? "colors" : "solid");
	let a = r ?? (n ? _ : void 0), o = t.style.gradientMode ?? "blend", s = {
		solid: [t.style.color ?? "#416c86"],
		colors: La
	}, c = (t, n) => e.execute({
		type: "route.style.update",
		style: t
	}, n ? { historyGroup: n } : void 0), l = (e, t) => c({
		gradientColors: e,
		gradientColor: void 0
	}, t), u = (e) => c({
		colorBy: void 0,
		gradientColors: e === "solid" ? void 0 : a ?? La,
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
					children: /* @__PURE__ */ (0, G.jsx)(Fa, {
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
					children: Ra.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
						type: "button",
						role: "radio",
						"aria-checked": i === e.id,
						onClick: () => i !== e.id && u(e.id),
						children: [/* @__PURE__ */ (0, G.jsx)(Fa, { colors: s[e.id] }), /* @__PURE__ */ (0, G.jsx)("span", { children: e.label })]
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
				i === "solid" && /* @__PURE__ */ (0, G.jsxs)("label", { children: ["Colour", /* @__PURE__ */ (0, G.jsx)(Dt, {
					"aria-label": "Route color",
					value: t.style.color ?? "#416c86",
					onChange: (e, t) => c({ color: e }, t)
				})] }),
				i === "colors" && a && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsx)("div", {
						className: "route-presets",
						role: "group",
						"aria-label": "Colour presets",
						children: Ia.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
							type: "button",
							className: "route-preset",
							title: e.label,
							"aria-pressed": a.length === e.colors.length && a.every((t, n) => t.toLowerCase() === e.colors[n]),
							onClick: () => c({
								gradientColors: e.colors,
								gradientColor: void 0,
								gradientMode: e.mode
							}),
							children: [/* @__PURE__ */ (0, G.jsx)(Fa, {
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
									/* @__PURE__ */ (0, G.jsx)(Dt, {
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
						style: { gridTemplateColumns: `repeat(${za.length}, 1fr)` },
						children: za.map((e) => /* @__PURE__ */ (0, G.jsxs)("button", {
							type: "button",
							role: "radio",
							"aria-checked": o === e.id,
							title: e.hint,
							onClick: () => o !== e.id && c({ gradientMode: e.id }),
							children: [/* @__PURE__ */ (0, G.jsx)(Fa, {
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
function Va({ editor: e, route: t, kinds: n }) {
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
					/* @__PURE__ */ (0, G.jsx)(Ot, {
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
function Ha({ provider: e, onResult: t, onCurrentLocation: n }) {
	let [r, i] = (0, W.useState)(""), [a, o] = (0, W.useState)([]), [s, c] = (0, W.useState)(!1), [l, u] = (0, W.useState)(), d = (0, W.useRef)(void 0), f = (0, W.useRef)(void 0), p = (0, W.useRef)(0), [m, h] = (0, W.useState)(!1), [g, _] = (0, W.useState)(-1), [v, y] = (0, W.useState)(!1);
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
				t === p.current && !n.signal.aborted && u(en(e, "Location search failed."));
			} finally {
				t === p.current && c(!1);
			}
		}
	}
	(0, W.useEffect)(() => (f.current?.abort(), ++p.current, o([]), _(-1), c(!1), u(void 0), !m && !v && r.trim().length >= 3 && (d.current = setTimeout(() => void b(), 300)), () => {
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
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "control-card location-search",
		"aria-label": e ? "Find a place" : "Map location",
		children: [
			e && /* @__PURE__ */ (0, G.jsx)("h3", { children: "Find a place" }),
			e && /* @__PURE__ */ (0, G.jsxs)("form", {
				className: "inline-form",
				onSubmit: (e) => void S(e),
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
						y(!1), i(e.target.value);
					},
					onKeyDown: (e) => {
						e.key === "Escape" && (y(!0), o([])), (e.key === "ArrowDown" || e.key === "ArrowUp") && a.length && (e.preventDefault(), _((t) => t < 0 ? e.key === "ArrowDown" ? 0 : a.length - 1 : (t + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length));
					}
				}), /* @__PURE__ */ (0, G.jsx)("button", {
					type: "submit",
					disabled: s || r.trim().length < 3,
					children: s ? "Searching…" : "Search"
				})]
			}),
			/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				onClick: C,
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
						onClick: () => x(e),
						children: e.label
					})
				}, `${e.id}:${e.coordinate.longitude}:${e.coordinate.latitude}:${t}`))
			}),
			e && /* @__PURE__ */ (0, G.jsx)("small", { children: "Search © Mapbox" })
		]
	});
}
// web/mapper/upstream/editor/RouteLegend.tsx
function Ua({ additionalEntries: e = [], route: t }) {
	if (t.segments.length === 0) return null;
	let n = ne(t);
	return /* @__PURE__ */ (0, G.jsx)("aside", {
		className: "route-legend",
		"aria-label": "Route legend",
		children: /* @__PURE__ */ (0, G.jsxs)("ul", { children: [
			/* @__PURE__ */ (0, G.jsxs)("li", {
				className: "route-legend-route",
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: "route-legend-line",
					style: { background: z(t) }
				}), /* @__PURE__ */ (0, G.jsx)("strong", { children: N(t) })]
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
function Wa({ editor: e, route: t, compare: n, onCompareChange: r }) {
	let i = t.variants ?? [], a = i.find(({ id: e }) => e === t.activeVariantId);
	function o() {
		e.execute({
			type: "variant.add",
			name: i.length === 0 ? t.name.trim() || "Main route" : oe(a?.name || t.name, i),
			color: i.length === 0 ? t.style.color : tn[i.length % tn.length]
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
						onClick: o,
						children: "Duplicate variant"
					}),
					/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Variant name", /* @__PURE__ */ (0, G.jsx)("input", {
						defaultValue: D(a.name),
						onBlur: (t) => {
							let n = t.target.value.trim();
							n && n !== a.name && e.execute({
								type: "variant.update",
								variantId: a.id,
								name: n
							});
						}
					}, `${a.id}:${a.name}`)] }),
					/* @__PURE__ */ (0, G.jsx)(Ot, {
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
					onClick: o,
					children: "Create route variant"
				})
			]
		})]
	});
}
// web/mapper/upstream/editor/MapActionIcon.tsx
function Ga({ name: e }) {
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
function Ka({ kind: e }) {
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
function qa({ editor: e, route: t, markerId: n, kinds: r }) {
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
						children: /* @__PURE__ */ (0, G.jsx)(Ka, { kind: t.id })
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
function Ja({ route: e, enrichmentProvider: t, surfaceAnalysisAvailable: n, plannerStatus: r, hasUnroutedWaypoints: i }) {
	let o = e.segments.some(({ source: e }) => e?.providerId === "manual"), [s, c] = (0, W.useState)(), l = a(e), u = e.activeVariantId || "primary", d = (0, W.useMemo)(() => {
		if (n) return m(e) ?? F(e) ?? (s?.shape === l && s.variant === u ? s.facts : void 0);
	}, [
		e.segments,
		e.extensions,
		e.activeVariantId,
		s,
		n
	]), f = (0, W.useRef)(void 0), h = (0, W.useRef)(void 0), g = (0, W.useRef)(0);
	(0, W.useEffect)(() => {
		f.current?.abort();
		let t = m(e), s = `${e.activeVariantId || "primary"}:${a(e)}`;
		if (!n || o || !e.segments.length || t || r === "routing" || r === "error" || i || h.current === s) return;
		let c = p(e)?.complete, l = setTimeout(() => {
			c || (g.current = Date.now()), _().then((e) => {
				e && (h.current = s);
			});
		}, c ? 0 : Math.max(2e3, 15e3 - (Date.now() - g.current)));
		return () => {
			clearTimeout(l), f.current?.abort();
		};
	}, [
		t,
		n,
		o,
		i,
		r,
		l,
		u
	]);
	async function _() {
		if (!n) return !1;
		f.current?.abort();
		let r = new AbortController();
		f.current = r;
		try {
			let n = await t.enrich(e, { signal: r.signal });
			if (r.signal.aborted) return !1;
			c({
				shape: a(e),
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
function Ya(e) {
	return e.trim() ? new TextEncoder().encode(e.trim()).length > 100 ? "That name is too long. Please shorten it." : "" : "Give your route a name before saving.";
}
function Xa(e, t) {
	let n = e.segments.find(({ id: e }) => e === t.segmentId);
	return n ? et(n.geometry, t.offset) : void 0;
}
var Za = (e, t) => U(e, t.start) !== void 0 && U(e, t.end) !== void 0;
function Qa(e, t, n, r) {
	let i;
	for (let a of e.segments) {
		let o = nt(a.geometry, t), s = et(a.geometry, o);
		if (!s || Xe(s, t) > 30) continue;
		let c = {
			segmentId: a.id,
			offset: o
		}, l = Math.abs((U(e, c) ?? 0) * r - n);
		(!i || l < i.score) && (i = {
			anchor: c,
			score: l
		});
	}
	return i?.anchor;
}
function $a(e, t) {
	let n = B(t);
	if (!n.length || n.every((e) => Za(t, e))) return {
		sections: n,
		removed: [],
		changed: !1
	};
	let r = rt(e), i = rt(t), a = [], o = [];
	for (let s of n) {
		if (Za(t, s)) {
			a.push(s);
			continue;
		}
		let n = Xa(e, s.start), c = Xa(e, s.end), l = U(e, s.start), u = U(e, s.end), d = n && l !== void 0 ? Qa(t, n, l * r, i) : void 0, f = c && u !== void 0 ? Qa(t, c, u * r, i) : void 0, p = d && U(t, d), m = f && U(t, f);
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
function eo(e, t) {
	let n = new Set(B(e).map(({ id: e }) => e));
	return t.filter((t) => !n.has(t.id) && Za(e, t));
}
// web/mapper/route-payload.ts
function to(e, t) {
	let n = Ya(e.name);
	if (n) throw Error(n);
	let r = (e, t) => {
		if (!e.segments.length || e.waypoints.length < 2) throw Error(`“${t}” needs a route with at least two waypoints before saving.`);
		if (e.waypoints.length > 600) throw Error(`“${t}” has ${e.waypoints.length} waypoints. The save limit is 600 per variant.`);
		pe(e);
	};
	if (r(e, e.variants?.find((t) => t.id === e.activeVariantId)?.name || e.name), e.variants?.length) {
		let t = new it(e);
		for (let n of e.variants) t.execute({
			type: "variant.select",
			variantId: n.id
		}, { history: "ignore" }), r(t.document, n.name);
	}
	return {
		document: v(e),
		rideType: t(e)
	};
}
// web/mapper/route-providers.ts
function no({ editor: e, mapboxToken: n, geocodingPermanent: r = !1, snapUrl: i, library: s, surfaceAnalysisAvailable: c, currentRideType: l }) {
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
						coordinate: V(t[0], t[1])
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
				let { response: r, result: a } = await Vt((async () => {
					let r = await fetch(i, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({
							points: t.waypoints.map((e) => o(e)),
							rideType: l(e)
						})
					});
					return {
						response: r,
						result: await r.json()
					};
				})());
				if (!r.ok) throw Error(a.error || "A cycling route could not be found.");
				I(a.surface);
				let s = a.points.map((e) => ({
					coordinate: V(e.lng, e.lat),
					elevation: e.elevation
				})), c = {
					type: "LineString",
					coordinates: s.map((e) => e.coordinate)
				}, u = s.every((e) => Number.isFinite(e.elevation)) ? s.map((e) => e.elevation) : void 0, d = {
					geometry: c,
					distanceMeters: a.distanceMeters,
					...u ? { elevations: u } : {}
				}, f = b({
					Geometry: a.points.map((e) => [
						e.lng,
						e.lat,
						e.elevation
					]),
					Waypoints: t.waypoints.map((e) => o(e))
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
				if (!c) throw Error("Surface detection is not enabled yet.");
				let i = p(n), o;
				if (i?.complete) o = await h(n, i.report);
				else {
					let e = await fetch(`${s}/surface`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: r?.signal,
						body: JSON.stringify({ points: Ee(n) })
					});
					if (o = await e.json(), !e.ok) throw Error(o.error || "Surface analysis is unavailable.");
				}
				return I(o), !r?.signal?.aborted && a(e.document) === a(n) && e.document.activeVariantId === n.activeVariantId && e.execute({
					type: "route.extension.set",
					pluginId: "retki.surfaces",
					value: {
						...e.document.extensions?.["retki.surfaces"] || {},
						[n.activeVariantId || "primary"]: {
							geometry: a(n),
							report: o
						}
					}
				}, { history: "ignore" }), { facts: t(n, o) || [] };
			}
		})
	};
}
// web/mapper/route-session.ts
var ro = (e) => JSON.stringify(e ? {
	ID: e.ID,
	Revision: e.Revision
} : null), io = class {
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
		}, this.identity = n, this.baseline = ro(n), this.savedDocument = e.document, this.savedJSON = JSON.stringify(e.document), this.encode = r;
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
		}, this.baseline = ro(o.route), this.savedDocument = t, this.savedJSON = JSON.stringify(t), this.creationKey = crypto.randomUUID(), this.creationConflict = !1, this.staleRestored = !1;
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
			return n !== null && (typeof n?.ID != "string" || !Number.isInteger(n?.Revision)) ? void 0 : (e.baseline = ro(n), e);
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
}, Y = ue(document), X = document.getElementById("route-builder"), ao = X.dataset.surfaceAnalysisEnabled === "true", oo = X.dataset.signedIn === "true", so = X.dataset.routesUrl || "/routes", co = X.dataset.routesApi || "/api/routes", lo = () => `${X.dataset.loginUrl || "/login"}?next=${encodeURIComponent(location.pathname)}`, uo = JSON.parse(document.getElementById("route-initial")?.textContent || "null"), fo = uo?.RideType || "road", Z = new it(r(uo));
function po(e = Z.document) {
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
	].includes(t?.primary) ? t.primary : fo;
}
Z.document.extensions?.["retki.routing"] || Z.execute({
	type: "route.extension.set",
	pluginId: "retki.routing",
	value: { primary: fo }
}, { history: "ignore" }), Z.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [], r = n.some((e) => e.type === "variant.add" && !!e.path), i = n.some((e) => e.type === "variant.add" || e.type === "variant.branch.add"), a = /* @__PURE__ */ new Set(["primary", ...(e.variants || []).map((e) => e.id)]), o = (t) => Object.fromEntries(Object.entries(e.extensions?.[t] || {}).filter(([e]) => a.has(e)));
	i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuit",
		value: {
			...o("retki.circuit"),
			[e.activeVariantId || "primary"]: r ? 1 : ie(e)
		}
	}, { history: "ignore" }), i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...o("retki.circuitSections"),
			[e.activeVariantId || "primary"]: r ? [] : B(e)
		}
	}, { history: "ignore" }), (!e.extensions?.["retki.routing"] || i) && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...e.extensions?.["retki.routing"] || { primary: fo },
			[e.activeVariantId || "primary"]: po(e)
		}
	}, { history: "ignore" });
});
var mo = /* @__PURE__ */ new Set(), ho = (e) => (mo.add(e), () => {
	mo.delete(e);
}), go = Z.document, _o = !1, vo = [];
Z.subscribe((e) => {
	if (_o) return;
	let t = go;
	if (go = e, t.segments === e.segments && !vo.length) return;
	let n = (t.activeVariantId ?? "") === (e.activeVariantId ?? "") ? $a(t, e) : {
		sections: B(e),
		removed: [],
		changed: !1
	}, r = eo(e, vo);
	if (!n.changed && !r.length) return;
	vo = [...vo.filter((e) => !r.includes(e)), ...n.removed].slice(-20);
	let i = [...n.sections, ...r].sort((t, n) => (U(e, t.start) ?? 0) - (U(e, n.start) ?? 0));
	_o = !0;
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
		_o = !1, go = Z.document;
	}
	n.removed.length && mo.forEach((e) => e({ removed: n.removed.map((e, t) => e.name || `Circuit ${t + 1}`) }));
});
var yo = new io({
	editor: Z,
	api: co,
	initial: uo,
	encode: (e) => to(e, po)
}), bo = yo.draftStore, xo = () => yo.recoveryIsStale, So = () => yo.recovery, Co = (e) => yo.resolveRecovery(e), wo = (e = !1) => yo.save(e), To = (e) => yo.publish(e);
window.addEventListener("pagehide", () => {
	bo.save(Z.document).catch(() => {});
});
var Eo = !1;
function Do() {
	(!yo.dirty || window.confirm("Start a new route? Unsaved changes to this route will be discarded.")) && (yo.discardForNewRoute(), Eo = !0, location.assign("/"));
}
async function Oo() {
	Eo = !0, await bo.save(Z.document).catch(() => {}), location.assign(lo());
}
window.addEventListener("beforeunload", (e) => {
	yo.dirty && !Eo && (e.preventDefault(), e.returnValue = "");
});
var { geocoder: ko, createRoutingProvider: Ao, createEnrichmentProvider: jo } = no({
	editor: Z,
	mapboxToken: X.dataset.mapboxToken || "",
	geocodingPermanent: X.dataset.geocodingPermanent === "true",
	snapUrl: X.dataset.snapUrl,
	library: co,
	surfaceAnalysisAvailable: ao,
	currentRideType: po
});
function Mo(e) {
	fo = e;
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
// web/mapper/upstream/editor/RouteBuilder.tsx
var No = {
	build: "Route",
	stops: "Cafés",
	style: "Line",
	play: "Play"
}, Po = new an(), Fo = new rn();
function Io({ contextActions: e = Fo, createRenderer: t, panelHeader: n, routingPreferences: r, ridePlan: i, stopFinder: a, assistantPanel: o, playback: s, panelActions: c, mapTools: l, onEditSection: u, onSelectCircuit: d, onPickCircuit: f, nameValidationAttempt: p = 0 }) {
	let m = Na(Z), [h] = (0, W.useState)(() => Ao()), [g] = (0, W.useState)(() => jo()), _ = (0, W.useMemo)(() => {
		let e = new ut(Z, h, {
			alternatives: 1,
			debounceMs: 100
		});
		return Z.document.segments.length && e.acceptCurrentGeometry(), e;
	}, [h]);
	Aa(Z);
	let [v, y] = (0, W.useState)("build"), b = s ? [
		"build",
		"stops",
		"style",
		"play"
	] : [
		"build",
		"stops",
		"style"
	], [x, S] = (0, W.useState)(m.name), [C, w] = (0, W.useState)(!1), T = (0, W.useRef)(null), E = C ? Ya(x) : "", [O, k] = (0, W.useState)(!0);
	(0, W.useEffect)(() => {
		if (!p) return;
		w(!0), k(!1);
		let e = requestAnimationFrame(() => T.current?.focus());
		return () => cancelAnimationFrame(e);
	}, [p]);
	let A = (0, W.useRef)(null), j = (0, W.useRef)(null), [ee] = (0, W.useState)(() => t({
		assets: Po,
		markerKinds: Se
	})), [M, te] = (0, W.useState)(), [ne, re] = (0, W.useState)(!0), [ie, N] = (0, W.useState)("routed"), [ae, oe] = (0, W.useState)(!1), se = (0, W.useRef)(void 0), [P, ce] = (0, W.useState)(), [F, I] = (0, W.useState)(), ue = nn({
		editor: Z,
		route: m,
		routingProvider: h,
		onStart: () => re(!0),
		onMenuClose: () => I(void 0)
	}), { branchDraft: L, setBranchDraft: fe, finishBranch: pe, finishBranchAtSegment: R, cancelBranch: me } = ue, z = Pa(_), [he, ge] = (0, W.useState)(), _e = Ma(Z, bo), B = (0, W.useMemo)(() => le(m), [m]), ve = B.distance / 1e3, ye = (0, W.useMemo)(() => Ze(m), [m]), be = new Set(m.segments.flatMap(({ startWaypointId: e, endWaypointId: t }) => [e, t])), xe = m.waypoints.filter((e, t) => t > 0 && !be.has(e.id)), Ce = Ja({
		route: m,
		enrichmentProvider: g,
		surfaceAnalysisAvailable: ao,
		plannerStatus: z.status,
		hasUnroutedWaypoints: xe.length > 0
	}), we = F?.target, Te = (0, W.useMemo)(() => Zt(m, {
		compareVariants: ae,
		branchDraft: L,
		surfaceFacts: Ce
	}), [
		L,
		ae,
		m.activeVariantId,
		m.variantNetwork,
		m.variants,
		m.waypoints,
		m.style,
		Ce
	]);
	(0, W.useEffect)(() => S(m.name), [m.name]), (0, W.useEffect)(() => () => _.destroy(), [_]), (0, W.useEffect)(() => {
		if (z.status === "success") {
			se.current = void 0;
			return;
		}
		if (z.status !== "error") return;
		let e = se.current;
		e && (se.current = void 0, Z.document === e.document && (ce({
			coordinate: e.coordinate,
			message: z.error.message
		}), Z.undo()));
	}, [z]);
	function Ee() {
		let e = x.trim();
		w(!0), e !== m.name && Z.execute({
			type: "route.rename",
			name: e
		}), S(e);
	}
	function De(e) {
		e.preventDefault(), Ee();
	}
	function Oe(e) {
		if (_.state.status === "routing") return;
		ce(void 0);
		let t = m.waypoints.length, n = m.waypoints.at(-1), r = Z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${t + 1}`
		}), i = r.waypoints.at(-1);
		n && i && (se.current = {
			document: r,
			coordinate: e
		});
	}
	function V(e) {
		ce(void 0);
		let t = Z.document.waypoints.at(-1), n = Z.execute({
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
			distanceMeters: Xe(t.coordinate, r.coordinate)
		};
		Z.execute({
			type: "segments.replace",
			segments: [...n.segments, i]
		}, { history: "ignore" }), _.acceptCurrentGeometry();
	}
	function ke() {
		m.closed ? Z.execute({ type: "route.openLoop" }) : Z.execute({ type: "route.closeLoop" });
	}
	function Ae(e, t) {
		Z.execute({
			type: "waypoint.move",
			waypointId: e,
			coordinate: t
		});
	}
	function H(e) {
		ie === "manual" ? V(e) : Oe(e);
	}
	function Me(e, t, n = "waypoint") {
		if (_.state.status === "routing") return;
		let r = m.segments.find(({ id: t }) => t === e);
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
			e && F && I({
				...F,
				target: {
					kind: "marker",
					markerId: e
				}
			});
		} else Z.execute({
			type: "waypoint.insert",
			segmentId: e,
			coordinate: et(r.geometry, i.offset) ?? t,
			name: `Waypoint ${m.waypoints.length + 1}`
		});
	}
	function Ne(e) {
		Z.execute({
			type: "waypoint.remove",
			waypointId: e
		});
	}
	return /* @__PURE__ */ (0, G.jsxs)("section", {
		className: "editor-workspace",
		"aria-label": "Route editor",
		children: [
			_e === "error" && /* @__PURE__ */ (0, G.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: "Local draft recovery is unavailable."
			}),
			L && /* @__PURE__ */ (0, G.jsxs)("p", {
				className: `notice${L.error ? " is-error" : ""}`,
				role: "status",
				children: [
					L.error ?? `${L.via.length} shaping point${L.via.length === 1 ? "" : "s"} added.`,
					" ",
					L.status === "drawing" && L.via.length > 0 && /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						onClick: () => fe({
							...L,
							via: L.via.slice(0, -1),
							error: void 0
						}),
						children: "Undo point"
					}),
					" ",
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						onClick: me,
						children: "Cancel branch"
					})
				]
			}),
			/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "editor-layout",
				children: [
					/* @__PURE__ */ (0, G.jsx)(qt, {
						route: m,
						editor: Z,
						distanceKm: ve,
						climbingM: ye ? B.gain ?? ye.gainMeters : void 0,
						pointsVisible: ne,
						onTogglePoints: () => re((e) => !e),
						onToggleLoop: ke,
						mapSettings: l,
						onFit: () => A.current?.fitToRoute(),
						onClear: () => {
							let e = Z.execute({ type: "route.clear" });
							bo.save(e).catch(() => void 0), me();
						}
					}),
					/* @__PURE__ */ (0, G.jsxs)("div", {
						ref: j,
						className: "route-map-shell",
						children: [
							/* @__PURE__ */ (0, G.jsx)(ka, {
								ref: A,
								className: "route-map",
								document: m,
								renderer: ee,
								routeAlternatives: Te,
								waypointsVisible: ne,
								onMapClick: (e) => {
									f ? (I(void 0), f(e)) : (I(void 0), L?.status === "drawing" ? fe({
										...L,
										via: [...L.via, e],
										error: void 0
									}) : L?.status !== "routing" && (m.geometryLocked || (ie === "manual" ? V(e) : Oe(e))));
								},
								onRendererError: (e) => te(e.message),
								onTargetActivate: (e, t, n, r) => {
									if (f) I(void 0), r === "primary" && f(t);
									else if (L?.status === "drawing" && r === "primary") {
										if (e.kind === "waypoint") {
											pe(e.waypointId);
											return;
										}
										if (e.kind === "segment") {
											R(e.segmentId, t);
											return;
										}
										fe({
											...L,
											via: [...L.via, t],
											error: void 0
										}), I(void 0);
									} else if (e.kind === "alternative") {
										let [t, n] = e.alternativeId.split(":", 2);
										if (t === "variant" && n) Z.execute({
											type: "variant.select",
											variantId: n
										});
										else if (t === "branch" && n && m.activeVariantId) Z.execute({
											type: "variant.branch.assign",
											variantId: m.activeVariantId,
											branchId: n
										});
										else if (t === "draft") return;
										I(void 0);
									} else I({
										target: e,
										coordinate: t,
										screenPoint: n
									});
								},
								onSegmentMove: (e, t) => {
									L || Me(e, t);
								},
								onWaypointMove: (e, t) => {
									!L && !m.geometryLocked && Ae(e, t);
								},
								onMarkerMove: (e, t) => {
									let n = je(m, t);
									n && Z.execute({
										type: "marker.update",
										markerId: e,
										anchor: n
									});
								},
								onSectionBoundaryMove: (e, t, n) => {
									if (!Y.sections) return;
									let r = je(m, n);
									r && Z.execute({
										type: "section.update",
										sectionId: e,
										[t]: r
									});
								}
							}),
							F && /* @__PURE__ */ (0, G.jsx)(Oa, {
								registry: e,
								context: {
									document: m,
									target: F.target,
									coordinate: F.coordinate
								},
								defaultActions: Yt({
									sectionsEnabled: Y.sections,
									route: m,
									routeAction: F,
									editor: Z,
									planner: _,
									branch: ue,
									onEditSection: u,
									setRouteAction: I,
									extendRouteAt: H,
									addWaypointAt: Oe,
									applyRouteAction: Me,
									removeWaypoint: Ne
								}),
								title: Xt(m, F),
								renderIcon: (e) => /* @__PURE__ */ (0, G.jsx)(Ga, { name: e }),
								className: "route-action-popup",
								onClose: () => I(void 0),
								anchorPoint: F.screenPoint,
								boundary: j.current,
								children: we?.kind === "marker" && /* @__PURE__ */ (0, G.jsx)(G.Fragment, { children: /* @__PURE__ */ (0, G.jsx)(qa, {
									editor: Z,
									route: m,
									markerId: we.markerId,
									kinds: Se
								}) })
							}),
							/* @__PURE__ */ (0, G.jsx)(Ua, {
								route: Y.sections ? m : {
									...m,
									sections: []
								},
								additionalEntries: de(Ce ?? [])
							})
						]
					}),
					/* @__PURE__ */ (0, G.jsxs)("aside", {
						className: "editor-panel",
						"aria-label": "Route controls",
						"data-collapsed": O,
						children: [
							/* @__PURE__ */ (0, G.jsxs)("button", {
								type: "button",
								className: "retki-mobile-drawer-toggle",
								"aria-label": O ? "Edit route" : "Hide route controls",
								"aria-expanded": !O,
								onClick: () => k(!O),
								children: [O ? "Edit" : "Hide route controls", /* @__PURE__ */ (0, G.jsx)("span", {
									"aria-hidden": "true",
									children: O ? "＋" : "−"
								})]
							}),
							n,
							/* @__PURE__ */ (0, G.jsxs)("form", {
								className: "route-identity",
								"aria-label": "Route name",
								onSubmit: De,
								children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: [/* @__PURE__ */ (0, G.jsx)("span", {
									className: "visually-hidden",
									children: "Route name"
								}), /* @__PURE__ */ (0, G.jsx)("input", {
									ref: T,
									"aria-label": "Route name",
									placeholder: "Name your route",
									value: x,
									maxLength: 100,
									required: !0,
									onInvalid: () => w(!0),
									"aria-invalid": !!E,
									"aria-describedby": E ? "route-name-error" : void 0,
									onChange: (e) => S(e.target.value),
									onBlur: Ee,
									onKeyDown: (e) => {
										e.key === "Escape" && (e.preventDefault(), S(m.name));
									}
								})] }), E && /* @__PURE__ */ (0, G.jsx)("p", {
									id: "route-name-error",
									className: "route-name-error",
									role: "alert",
									children: E
								})]
							}),
							/* @__PURE__ */ (0, G.jsxs)("div", {
								className: "studio-overview",
								"aria-label": "Route overview",
								children: [/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsxs)("strong", { children: [ve.toFixed(1), /* @__PURE__ */ (0, G.jsx)("small", { children: " km" })] }), /* @__PURE__ */ (0, G.jsx)("span", { children: "Distance" })] }), /* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsxs)("strong", { children: [ye ? Math.round(B.gain ?? ye.gainMeters) : "—", /* @__PURE__ */ (0, G.jsx)("small", { children: " m" })] }), /* @__PURE__ */ (0, G.jsx)("span", { children: "Climbing" })] })]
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
									onClick: () => y(e),
									onKeyDown: (e) => {
										let r = e.key === "ArrowRight" ? (t + 1) % n.length : e.key === "ArrowLeft" ? (t + n.length - 1) % n.length : e.key === "Home" ? 0 : e.key === "End" ? n.length - 1 : -1;
										r < 0 || (e.preventDefault(), y(n[r]), e.currentTarget.parentElement?.querySelectorAll("[role=\"tab\"]")[r]?.focus());
									},
									children: No[e]
								}, e))
							}),
							(m.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, G.jsxs)("label", {
								className: "route-variant-picker",
								children: [/* @__PURE__ */ (0, G.jsx)("span", { children: "Editing variant" }), /* @__PURE__ */ (0, G.jsx)("select", {
									"aria-label": "Active route variant",
									value: m.activeVariantId,
									onChange: (e) => Z.execute({
										type: "variant.select",
										variantId: e.target.value
									}),
									children: m.variants?.map((e) => /* @__PURE__ */ (0, G.jsx)("option", {
										value: e.id,
										children: D(e.name)
									}, e.id))
								})]
							}),
							/* @__PURE__ */ (0, G.jsxs)("div", {
								className: "editor-panel__scroll",
								children: [
									_e === "recovered" && /* @__PURE__ */ (0, G.jsx)("p", {
										className: "draft-recovery-notice",
										role: "status",
										children: "Recovered your local draft. Save to keep these changes."
									}),
									_e === "error" && /* @__PURE__ */ (0, G.jsx)("p", {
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
											/* @__PURE__ */ (0, G.jsx)(Ha, {
												provider: ko,
												onResult: (e) => {
													A.current?.focus(e.coordinate), m.waypoints.length === 0 && Oe(e.coordinate);
												},
												onCurrentLocation: (e) => A.current?.focus(e)
											}),
											M && /* @__PURE__ */ (0, G.jsxs)("p", {
												className: "notice is-error",
												role: "alert",
												children: ["Map rendering failed: ", M]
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
																"aria-pressed": ie === "routed",
																onClick: () => N("routed"),
																children: "Follow cycling paths"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																"aria-pressed": ie === "manual",
																onClick: () => N("manual"),
																children: "Draw straight lines"
															}),
															/* @__PURE__ */ (0, G.jsx)("small", { children: ie === "manual" ? "Use short clicks to trace a legal trail missing from routing data." : "New points follow roads and trails allowed by the routing provider." })
														]
													})
												})]
											}),
											i,
											Y.crits && m.waypoints.length >= 2 && /* @__PURE__ */ (0, G.jsxs)("details", {
												className: "control-group",
												children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Laps for crits & loops ", /* @__PURE__ */ (0, G.jsx)("span", {
													className: "control-optional",
													children: "Optional"
												})] }), /* @__PURE__ */ (0, G.jsx)("div", {
													className: "control-body",
													children: /* @__PURE__ */ (0, G.jsx)(Qt, {
														route: m,
														editor: Z,
														onSelect: d
													})
												})]
											}),
											/* @__PURE__ */ (0, G.jsx)(Wa, {
												editor: Z,
												route: m,
												compare: ae,
												onCompareChange: oe
											}),
											/* @__PURE__ */ (0, G.jsx)(Da, {
												editor: Z,
												route: m
											}),
											z.status === "routing" && /* @__PURE__ */ (0, G.jsx)("p", {
												className: "notice",
												role: "status",
												children: "Calculating route…"
											}),
											z.status === "error" && z.error !== he && !P && /* @__PURE__ */ (0, G.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [/* @__PURE__ */ (0, G.jsxs)("p", { children: ["Routing failed: ", z.error.message] }), /* @__PURE__ */ (0, G.jsxs)("div", {
													className: "notice-actions",
													children: [
														/* @__PURE__ */ (0, G.jsx)("button", {
															type: "button",
															onClick: () => _.recalculate(),
															children: "Try again"
														}),
														/* @__PURE__ */ (0, G.jsx)("button", {
															type: "button",
															onClick: () => ge(z.error),
															children: "Dismiss"
														}),
														xe.length > 0 && /* @__PURE__ */ (0, G.jsxs)("button", {
															type: "button",
															onClick: () => Z.executeAll(xe.map(({ id: e }) => ({
																type: "waypoint.remove",
																waypointId: e
															}))),
															children: [
																"Remove ",
																xe.length,
																" unrouted ",
																xe.length === 1 ? "point" : "points"
															]
														})
													]
												})]
											}),
											P && /* @__PURE__ */ (0, G.jsxs)("div", {
												className: "notice is-error",
												role: "alert",
												children: [
													/* @__PURE__ */ (0, G.jsx)("p", { children: "The last point was removed because it could not be connected." }),
													/* @__PURE__ */ (0, G.jsx)("small", { children: P.message }),
													/* @__PURE__ */ (0, G.jsxs)("div", {
														className: "notice-actions",
														children: [
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => Oe(P.coordinate),
																children: "Try routing again"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => {
																	N("manual"), V(P.coordinate);
																},
																children: "Connect manually"
															}),
															/* @__PURE__ */ (0, G.jsx)("button", {
																type: "button",
																onClick: () => ce(void 0),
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
										children: [a?.(_, ne), /* @__PURE__ */ (0, G.jsx)(Va, {
											editor: Z,
											route: m,
											kinds: Se
										})]
									}),
									/* @__PURE__ */ (0, G.jsx)("div", {
										className: "studio-page",
										id: "studio-panel-style",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-style",
										hidden: v !== "style",
										children: /* @__PURE__ */ (0, G.jsx)(Ba, {
											editor: Z,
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
// web/mapper/ride-plan.ts
var Lo = {
	road: 26,
	gravel: 20,
	mountain_bike: 13
}, Ro = {
	road: 4,
	gravel: 5,
	mountain_bike: 7
};
function zo(e) {
	return e === "gravel" || e === "mountain_bike" ? e : "road";
}
function Bo(e, t, n, r) {
	if (!(e > 0) || !(n > 0)) return 0;
	let i = e / 1e3 / n * 60, a = Math.max(0, t) / 100 * Ro[r];
	return Math.round(i + a);
}
function Vo(e) {
	let t = Math.max(0, Math.round(e)), n = Math.floor(t / 60), r = t % 60;
	return n ? r ? `${n} h ${r} min` : `${n} h` : `${r} min`;
}
var Q = Math.PI / 180, Ho = (e) => e.getTime() / 864e5 + 2440587.5, Uo = (e) => /* @__PURE__ */ new Date((e - 2440587.5) * 864e5);
function Wo(e, t, n) {
	let r = new Date(e.getTime() + n / 360 * 864e5), i = Math.round(Ho(new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 12))) - 2451545) - n / 360, a = (357.5291 + .98560028 * i) % 360, o = (a + (1.9148 * Math.sin(a * Q) + .02 * Math.sin(2 * a * Q) + 3e-4 * Math.sin(3 * a * Q)) + 180 + 102.9372) % 360, s = 2451545 + i + .0053 * Math.sin(a * Q) - .0069 * Math.sin(2 * o * Q), c = Math.asin(Math.sin(o * Q) * Math.sin(23.4397 * Q)), l = (Math.sin(-.833 * Q) - Math.sin(t * Q) * Math.sin(c)) / (Math.cos(t * Q) * Math.cos(c));
	if (l < -1) return "polar-day";
	if (l > 1) return "polar-night";
	let u = Math.acos(l) / Q;
	return {
		sunrise: Uo(s - u / 360),
		sunset: Uo(s + u / 360)
	};
}
function Go(e, t, n, r) {
	let i = Wo(e, n, r);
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
var Ko = 6371008.8;
function qo(e, t) {
	let n = (t.lat - e.lat) * Q, r = (t.lng - e.lng) * Q, i = Math.sin(n / 2) ** 2 + Math.cos(e.lat * Q) * Math.cos(t.lat * Q) * Math.sin(r / 2) ** 2;
	return 2 * Ko * Math.asin(Math.sqrt(i));
}
function Jo(e, t) {
	let n = Math.sin((t.lng - e.lng) * Q) * Math.cos(t.lat * Q), r = Math.cos(e.lat * Q) * Math.sin(t.lat * Q) - Math.sin(e.lat * Q) * Math.cos(t.lat * Q) * Math.cos((t.lng - e.lng) * Q);
	return (Math.atan2(n, r) / Q + 360) % 360;
}
function Yo(e, t) {
	return e.windSpeedKph * Math.cos((e.windFromDegrees - t) * Q);
}
var Xo = [
	"N",
	"NE",
	"E",
	"SE",
	"S",
	"SW",
	"W",
	"NW"
], Zo = (e) => Xo[Math.round((e % 360 + 360) % 360 / 45) % 8];
function Qo(e, t) {
	let n = [0];
	for (let t = 1; t < e.length; t++) n.push(n[t - 1] + qo(e[t - 1], e[t]));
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
function $o(e, t, n = 4) {
	let r = t.length, i = [0];
	for (let t = 1; t < e.length; t++) i.push(i[t - 1] + qo(e[t - 1], e[t]));
	let a = i.at(-1) ?? 0;
	if (!r || a <= 0) return [];
	let o = Array(r).fill(0), s = Array(r).fill(0);
	for (let n = 1; n < e.length; n++) {
		let c = i[n] - i[n - 1];
		if (c <= 0) continue;
		let l = (i[n] + i[n - 1]) / 2, u = Math.min(r - 1, Math.floor(l / a * r));
		o[u] += Yo(t[u], Jo(e[n - 1], e[n])) * c, s[u] += c;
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
function es(e) {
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
		label: `Wind from ${Zo(c)}`,
		speedLabel: i
	};
}
// web/mapper/wind-compass.ts
function ts(e, t) {
	let n = es(t), r = document.createElement("div");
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
// web/mapper/RidePlan.tsx
var ns = 8, rs = {
	head: "Headwind",
	cross: "Crosswind or light",
	tail: "Tailwind"
}, is = (e) => `retki.plan.speed.${e}`, as = (e) => String(e).padStart(2, "0"), os = (e) => `${e.getFullYear()}-${as(e.getMonth() + 1)}-${as(e.getDate())}T${as(e.getHours())}:${as(e.getMinutes())}`, ss = (e) => e.toLocaleTimeString([], {
	hour: "numeric",
	minute: "2-digit"
});
function cs() {
	let e = /* @__PURE__ */ new Date();
	return e.setHours(e.getHours() + 1, 0, 0, 0), e;
}
function ls(e, t) {
	try {
		let n = Number(localStorage.getItem(is(e)));
		return n >= 5 && n <= 60 ? n : t;
	} catch {
		return t;
	}
}
function us({ route: e, rideType: t, api: n, getMap: r }) {
	let i = zo(t), [o, s] = (0, W.useState)(() => ls(i, Lo[i])), [c, l] = (0, W.useState)(() => String(ls(i, Lo[i]))), [u, d] = (0, W.useState)(!0), [f, p] = (0, W.useState)(() => os(cs()));
	(0, W.useEffect)(() => {
		let e = ls(i, Lo[i]);
		s(e), l(String(e));
	}, [i]);
	let [m, h] = (0, W.useState)(), [g, _] = (0, W.useState)(!1), [v, y] = (0, W.useState)(""), b = (0, W.useMemo)(() => le(e), [e]), x = Bo(b.distance, b.gain ?? 0, o, i), S = e.waypoints[0]?.coordinate, C = new Date(f), w = x > 0 && !Number.isNaN(C.getTime()), T = w ? new Date(C.getTime() + x * 6e4) : void 0, E = w && T && S ? Go(C, T, S.latitude, S.longitude) : void 0, D = `${e.segments.length ? a(e) : ""}|${f}|${o}`, O = m?.key === D ? m : void 0, k = (0, W.useRef)(void 0);
	(0, W.useEffect)(() => (_(!1), y(""), () => k.current?.abort()), [D]), (0, W.useEffect)(() => {
		let e = r?.();
		if (e && O && u) return ts(e, O.points);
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
			let r = Ee(e), i = Qo(r, ns).map(({ point: e }, t) => ({
				latitude: e.lat,
				longitude: e.lng,
				time: new Date(C.getTime() + x * 6e4 * (t + .5) / ns).toISOString()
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
				sections: $o(r, o.points)
			});
		} catch (e) {
			t.signal.aborted || y(e instanceof Error ? e.message : String(e));
		} finally {
			t.signal.aborted || _(!1);
		}
	}
	function j(e) {
		l(e);
		let t = Number(e);
		if (e.trim() && t >= 5 && t <= 60) {
			s(t);
			try {
				localStorage.setItem(is(i), String(t));
			} catch {}
		}
	}
	return /* @__PURE__ */ (0, G.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, G.jsxs)("summary", { children: ["Wind & weather", x > 0 && /* @__PURE__ */ (0, G.jsxs)("span", {
			className: "control-summary-value",
			children: ["≈ ", Vo(x)]
		})] }), /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "control-body ride-plan",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("div", {
					className: "ride-plan__pace",
					children: [x > 0 ? /* @__PURE__ */ (0, G.jsxs)("p", {
						className: "ride-plan__estimate",
						children: [
							/* @__PURE__ */ (0, G.jsxs)("strong", { children: ["≈ ", Vo(x)] }),
							" moving",
							b.laps > 1 ? `, all ${b.laps} laps` : ""
						]
					}) : /* @__PURE__ */ (0, G.jsx)("p", {
						className: "control-hint",
						children: "Add two or more stops to estimate ride time."
					}), /* @__PURE__ */ (0, G.jsxs)("label", {
						className: "ride-plan__speed",
						title: "Average speed on the flat",
						children: ["Flat speed", /* @__PURE__ */ (0, G.jsxs)("span", {
							className: "ride-plan__unit",
							children: [/* @__PURE__ */ (0, G.jsx)("input", {
								type: "number",
								min: 5,
								max: 60,
								step: .5,
								value: c,
								"aria-label": "Average speed on the flat in km/h",
								onChange: (e) => j(e.target.value),
								onBlur: () => l(String(o))
							}), " km/h"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Start", /* @__PURE__ */ (0, G.jsx)("input", {
					type: "datetime-local",
					value: f,
					onChange: (e) => p(e.target.value)
				})] }),
				T && E && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
					/* @__PURE__ */ (0, G.jsxs)("p", {
						className: "ride-plan__finish",
						children: [
							"Finish around ",
							/* @__PURE__ */ (0, G.jsx)("strong", { children: ss(T) }),
							"sunset" in E && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [" · sunset ", ss(E.sunset)] })
						]
					}),
					E.kind === "after-sunset" && /* @__PURE__ */ (0, G.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Finishes ",
							Vo(E.minutesAfter),
							" after sunset. Bring lights or start earlier."
						]
					}),
					E.kind === "before-sunrise" && /* @__PURE__ */ (0, G.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Starts ",
							Vo(E.minutesBefore),
							" before sunrise (",
							ss(E.sunrise),
							"). Bring lights."
						]
					}),
					E.kind === "polar-night" && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: "The sun doesn’t rise here on this date."
					})
				] }),
				w && /* @__PURE__ */ (0, G.jsxs)("div", {
					className: "ride-weather",
					children: [
						m && !O && /* @__PURE__ */ (0, G.jsx)("p", {
							className: "control-hint",
							children: "The route, start or speed changed since the last forecast."
						}),
						/* @__PURE__ */ (0, G.jsx)("button", {
							type: "button",
							disabled: g,
							"aria-busy": g,
							onClick: () => void A(),
							children: g ? "Checking…" : O ? "Check again" : "Check wind & weather"
						}),
						v && /* @__PURE__ */ (0, G.jsx)("p", {
							role: "alert",
							children: v
						}),
						O && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)(ds, { weather: O }), r && /* @__PURE__ */ (0, G.jsxs)("label", {
							className: "wind-map-toggle",
							children: [/* @__PURE__ */ (0, G.jsx)("input", {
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
function ds({ weather: e }) {
	let { points: t, sections: n } = e, r = es(t), i = t.map((e) => e.temperatureC), a = Math.max(...t.map((e) => e.windGustKph)), o = Math.max(...t.map((e) => e.precipitationProbability)), s = n.at(-1)?.endMeters ?? 0, c = (e) => s > 0 ? Math.round(n.filter((t) => t.kind === e).reduce((e, t) => e + t.endMeters - t.startMeters, 0) / s * 100) : 0, l = (e, t) => {
		let n = Math.round(Math.min(...e)), r = Math.round(Math.max(...e));
		return n === r ? `${n}${t}` : `${n}–${r}${t}`;
	}, u = c("head"), d = c("tail");
	return /* @__PURE__ */ (0, G.jsxs)("div", {
		className: "ride-weather__result",
		children: [
			/* @__PURE__ */ (0, G.jsx)("ol", {
				className: "ride-weather__strip",
				"aria-label": "Wind along the route",
				children: n.map((e, t) => /* @__PURE__ */ (0, G.jsx)("li", {
					className: `ride-weather__section ride-weather__section--${e.kind}`,
					title: `${(e.startMeters / 1e3).toFixed(1)}–${(e.endMeters / 1e3).toFixed(1)} km: ${rs[e.kind].toLowerCase()} ${Math.abs(Math.round(e.headwindKph))} km/h`,
					children: /* @__PURE__ */ (0, G.jsx)("span", {
						className: "visually-hidden",
						children: `${(e.startMeters / 1e3).toFixed(1)} to ${(e.endMeters / 1e3).toFixed(1)} km: ${rs[e.kind]}`
					})
				}, t))
			}),
			/* @__PURE__ */ (0, G.jsxs)("p", {
				className: "ride-weather__legend",
				children: [/* @__PURE__ */ (0, G.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--head",
					children: [
						"Headwind ",
						u,
						"%"
					]
				}), /* @__PURE__ */ (0, G.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--tail",
					children: [
						"Tailwind ",
						d,
						"%"
					]
				})]
			}),
			/* @__PURE__ */ (0, G.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					r.label,
					" ",
					/* @__PURE__ */ (0, G.jsx)("strong", { children: r.speedLabel }),
					a > 0 && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [", gusts to ", Math.round(a)] })
				]
			}),
			/* @__PURE__ */ (0, G.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					/* @__PURE__ */ (0, G.jsx)("strong", { children: l(i, " °C") }),
					" · rain chance up to ",
					o,
					"%"
				]
			}),
			/* @__PURE__ */ (0, G.jsx)("p", {
				className: "control-hint",
				children: "Forecast by Open-Meteo for when you’d reach each part of the route."
			})
		]
	});
}
// web/mapper/RoutingPreferences.tsx
var fs = [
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
function ps({ value: e, onChange: t }) {
	return /* @__PURE__ */ (0, G.jsxs)("fieldset", {
		className: "routing-preferences",
		"aria-describedby": "routing-profile-hint",
		title: "Applies to new and recalculated legs",
		children: [
			/* @__PURE__ */ (0, G.jsx)("legend", { children: "Route for" }),
			/* @__PURE__ */ (0, G.jsx)("div", {
				className: "routing-preferences__choices",
				children: fs.map((n) => /* @__PURE__ */ (0, G.jsxs)("label", {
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
function ms({ publication: e, publish: t, onChange: n }) {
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
var hs = "retki-search-places", gs = "retki-search-places-loader";
function _s(e, t, n, r, i) {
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
		if (a || !e.getSource(hs) || !e.isSourceLoaded(hs)) return;
		let s = /* @__PURE__ */ new Set(), c = e.getBounds();
		for (let l of e.querySourceFeatures(hs)) {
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
					let n = e.getSource(hs);
					n && n.getClusterExpansionZoom(Number(l.properties.cluster_id), (t, r) => {
						a || e.getSource(hs) !== n || (t ? i(`These places couldn't be expanded. Zoom in to see them. ${t.message}`) : e.easeTo({
							center: u,
							zoom: r,
							duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350
						}));
					});
				});
			} else {
				let e = t[Number(l.properties.index)];
				m.className = `retki-stop-icon retki-stop-icon--${e.kind} retki-stop-pin`, m.innerHTML = ve(e.kind), m.setAttribute("aria-label", `Show ${e.name || k[e.kind]}`), m.title = `${e.name || k[e.kind]} · ${(e.distanceAlongMeters / 1e3).toFixed(1)} km`, m.addEventListener("click", (t) => {
					t.stopPropagation(), r(e);
				});
			}
			o.set(f, n(m).setLngLat(u).addTo(e));
		}
		for (let [e, t] of o) s.has(e) || (t.remove(), o.delete(e));
	}
	function l() {
		a || (o.forEach((e) => e.remove()), o.clear(), e.getSource(hs) || e.addSource(hs, {
			type: "geojson",
			data: s,
			cluster: !0,
			clusterRadius: 48,
			clusterMaxZoom: 17
		}), e.getLayer(gs) || e.addLayer({
			id: gs,
			type: "circle",
			source: hs,
			paint: {
				"circle-radius": 1,
				"circle-opacity": 0
			}
		}), c());
	}
	let u = (e) => {
		e.sourceId === hs && c();
	}, d = () => {
		!e.getSource(hs) && e.isStyleLoaded() && l();
	};
	return e.on("idle", d), e.on("style.load", l), e.on("sourcedata", u), e.on("moveend", c), e.isStyleLoaded() && l(), () => {
		a = !0, e.off("idle", d), e.off("style.load", l), e.off("sourcedata", u), e.off("moveend", c), o.forEach((e) => e.remove()), o.clear(), e.getLayer(gs) && e.removeLayer(gs), e.getSource(hs) && e.removeSource(hs);
	};
}
// web/mapper/StopsFinder.tsx
var vs = (e) => `${(e / 1e3).toFixed(1)} km`, ys = 3e4, bs = (e) => e.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(), xs = ["cafe", "food"], Ss = (e, t) => e === "cafe" ? `${t} ${t === 1 ? "café" : "cafés"}` : `${t} food`;
function Cs({ route: e, editor: t, planner: n, api: r, getMap: i, markersVisible: o = !0 }) {
	let [s, c] = (0, W.useState)(), [l, u] = (0, W.useState)(""), [d, f] = (0, W.useState)(""), [p, m] = (0, W.useState)(["cafe"]), [h, g] = (0, W.useState)(!1), _ = (0, W.useRef)(void 0), [v, y] = (0, W.useState)(!1), [b, x] = (0, W.useState)(), [S, C] = (0, W.useState)(), w = Pa(n).status === "routing";
	(0, W.useEffect)(() => () => _.current?.abort(), []);
	let T = (0, W.useRef)(void 0), E = e.segments.length ? a(e) : "", D = !!s && s.key !== E, O = (0, W.useMemo)(() => [...s?.amenities ?? []].sort((e, t) => e.distanceAlongMeters - t.distanceAlongMeters), [s]), A = (0, W.useMemo)(() => {
		let e = bs(d);
		return e ? O.filter((t) => bs(`${t.name ?? ""} ${t.address ?? ""}`).includes(e)) : O;
	}, [O, d]);
	(0, W.useEffect)(() => (u(""), y(!1), () => T.current?.abort()), [E, p]), (0, W.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Marker;
		if (o && e && t && A.length) return _s(e, A, (e) => new t({ element: e }), C, u);
	}, [
		A,
		o,
		i
	]);
	let j = (0, W.useCallback)(async (t, n) => {
		let i = await fetch(`${r}/amenities?only=${t}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ points: Ee(e) }),
			signal: AbortSignal.any([n, AbortSignal.timeout(ys)])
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
	}, [r, e]), ee = (0, W.useCallback)(() => {
		T.current?.abort();
		let e = new AbortController();
		T.current = e, u(""), y(!0), Promise.allSettled(p.map((t) => j(t, e.signal))).then((t) => {
			if (e.signal.aborted) return;
			let n = [], r = /* @__PURE__ */ new Set(), i = !1;
			for (let e of t) e.status === "fulfilled" ? (i = !0, n.push(...e.value)) : r.add(e.reason instanceof Error ? e.reason.message : String(e.reason));
			u(Array.from(r).join(" ")), i && c({
				key: E,
				amenities: n
			}), y(!1);
		});
	}, [
		j,
		E,
		p
	]);
	async function M(e) {
		if (_.current || w) return;
		let r = V(e.longitude, e.latitude), i = t.document, a = je(i, r);
		if (!a) return;
		let o = e.name || k[e.kind];
		x(void 0), u("");
		let s = new AbortController();
		_.current = s, g(!0);
		let c = rt(i);
		try {
			let t = await n.insertWaypoint({
				type: "waypoint.insert",
				segmentId: a.segmentId,
				coordinate: r,
				name: o,
				data: _e(e)
			}, s.signal);
			if (s.signal.aborted) return;
			let i = rt(t) - c;
			x({ text: `Added “${o}” to the route (${i >= 0 ? "+" : "−"}${vs(Math.abs(i))}).` });
		} catch (e) {
			s.signal.aborted || u(`“${o}” could not be added: ${e instanceof Error ? e.message : String(e)} Your route hasn’t been changed.`);
		} finally {
			_.current === s && (_.current = void 0, g(!1));
		}
	}
	return (0, W.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Popup;
		if (!o) {
			C(void 0);
			return;
		}
		if (!S || !e || !t || !A.includes(S)) return;
		let n = fe(S, h || w, () => {
			C(void 0), M(S);
		}), r = new t({
			anchor: "bottom",
			offset: 18,
			maxWidth: "300px",
			className: "retki-place-popup"
		}).setLngLat([S.longitude, S.latitude]).setDOMContent(n).addTo(e), a = be(e, r, n), s = () => C((e) => e === S ? void 0 : e);
		return r.on("close", s), () => {
			a(), r.off("close", s), r.remove();
		};
	}, [
		S,
		A,
		e,
		h,
		w,
		o,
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
					D && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "control-hint",
						children: "The route changed. These distances are from your last search; search again to update them."
					}),
					/* @__PURE__ */ (0, G.jsxs)("fieldset", {
						className: "stops-finder__choices",
						disabled: v || h,
						children: [/* @__PURE__ */ (0, G.jsx)("legend", { children: "Search for" }), xs.map((e) => /* @__PURE__ */ (0, G.jsxs)("label", { children: [/* @__PURE__ */ (0, G.jsx)("input", {
							type: "checkbox",
							checked: p.includes(e),
							onChange: (t) => {
								m((n) => t.target.checked ? [...n, e] : n.filter((t) => t !== e)), c(void 0);
							}
						}), e === "cafe" ? "Cafés & bakeries" : "Restaurants & food"] }, e))]
					}),
					/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						disabled: !p.length || v || h || !e.segments.length,
						"aria-busy": v,
						onClick: ee,
						children: v ? "Searching…" : s ? "Search again" : "Find cafés & food"
					}),
					l && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__note",
						role: "alert",
						children: l
					}),
					h && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Checking the cycling connection…"
					}),
					b && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__added",
						role: "status",
						children: /* @__PURE__ */ (0, G.jsx)("span", { children: b.text })
					}),
					v && /* @__PURE__ */ (0, G.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Finding cafés and food…"
					}),
					s && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
						/* @__PURE__ */ (0, G.jsx)("p", {
							className: "stops-finder__summary",
							children: xs.map((e) => /* @__PURE__ */ (0, G.jsxs)("span", {
								className: "stops-finder__count",
								children: [/* @__PURE__ */ (0, G.jsx)(R, { kind: e }), Ss(e, A.filter((t) => t.kind === e).length)]
							}, e))
						}),
						(O.length > 10 || d.length > 0) && /* @__PURE__ */ (0, G.jsxs)("label", {
							className: "stops-finder__filter",
							children: [/* @__PURE__ */ (0, G.jsxs)("span", { children: ["Filter places ", /* @__PURE__ */ (0, G.jsxs)("small", {
								"aria-hidden": "true",
								children: [
									A.length,
									" / ",
									O.length
								]
							})] }), /* @__PURE__ */ (0, G.jsx)("input", {
								type: "search",
								value: d,
								placeholder: "Name or address",
								onChange: (e) => {
									f(e.target.value), C(void 0);
								}
							})]
						}),
						A.length > 0 && /* @__PURE__ */ (0, G.jsx)("ol", {
							className: "stops-finder__list",
							children: A.map((e, t) => /* @__PURE__ */ (0, G.jsxs)("li", { children: [/* @__PURE__ */ (0, G.jsxs)("button", {
								type: "button",
								className: "stops-finder__place",
								title: "Show on map",
								onClick: () => {
									C(e), i()?.flyTo({
										center: [e.longitude, e.latitude],
										zoom: Math.max(i()?.getZoom?.() ?? 18, 18)
									});
								},
								children: [
									/* @__PURE__ */ (0, G.jsx)("span", {
										className: "stops-finder__km",
										children: vs(e.distanceAlongMeters)
									}),
									/* @__PURE__ */ (0, G.jsx)(R, { kind: e.kind }),
									/* @__PURE__ */ (0, G.jsxs)("span", {
										className: "stops-finder__name",
										children: [e.name || k[e.kind], e.offRouteMeters > 30 && /* @__PURE__ */ (0, G.jsxs)("small", { children: [e.offRouteMeters, " m off route"] })]
									})
								]
							}), /* @__PURE__ */ (0, G.jsx)("button", {
								type: "button",
								className: "stops-finder__add",
								disabled: h || w,
								"aria-label": `Add ${e.name || k[e.kind]} to the route`,
								title: "Add to route as a stop",
								onClick: () => {
									M(e);
								},
								children: "Add"
							})] }, `${e.kind}:${e.latitude},${e.longitude}:${t}`))
						}),
						!v && O.length > 0 && A.length === 0 && /* @__PURE__ */ (0, G.jsx)("p", {
							className: "control-hint",
							role: "status",
							children: "No places match this filter."
						}),
						!v && O.length === 0 && /* @__PURE__ */ (0, G.jsx)("p", {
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
var $ = null, ws = null, Ts = null, Es = !1, Ds = null, Os = (e) => ws?.show(e), ks = (e) => {
	Es = e, Ds?.setPlaying(e);
}, As = (e) => {
	let t = se(Z.document);
	JSON.stringify(t) !== JSON.stringify(e) && Z.execute({
		type: "route.extension.set",
		pluginId: ce,
		value: e
	}, { history: "ignore" });
}, js = () => $, Ms, Ns = null, Ps = null, Fs = null, Is = "loading", Ls, Rs = /* @__PURE__ */ new Set();
function zs(e) {
	Is = e;
	for (let e of Rs) e();
}
function Bs() {
	let e = window.document.querySelector(".editor-panel")?.getBoundingClientRect();
	if (!d()) return {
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
var Vs = new H();
Vs.register({
	id: "retki-map",
	mount({ map: e, getDocument: t }) {
		$ = e;
		let n = De(e, t);
		Ds = n, n.setPlaying(Es), Ms = ge(e, "retki-profile-zoom"), Ns && Ms.show(Ns, "#0f766e");
		let r = Y.crits ? C(e, Bs) : void 0, i = Ne(e, (e) => new at({ element: e }));
		ws = i, Ps = we(e, "climbs"), Fs = we(e, "descents");
		let a = !1, o, s;
		X.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-D8gObksZ.js").then(({ mountRouteFlyover: n }) => {
			a || (s = n(e, () => Ee(t())));
		});
		let c = null, l, u = !1, d = (e) => {
			e.originalEvent && (u = !0);
		};
		e.on("movestart", d);
		let f = (t) => {
			let n = t.segments.flatMap((e) => e.geometry.coordinates);
			if (n.length < 2) return;
			let r = new ot();
			for (let e of n) r.extend([e.longitude, e.latitude]);
			e.fitBounds(r, {
				padding: Bs(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}, p = (t, n = !1) => {
			if (a || !n && t.segments === c) return;
			if (c = t.segments, o?.abort(), o = void 0, !t.segments.length || Ze(t)) {
				zs("idle");
				return;
			}
			let r = t.segments, i = new AbortController();
			o = i, zs("loading"), Oe(e, t, i.signal).then((e) => {
				a || i.signal.aborted || Z.document.segments !== r || (e ? (Z.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), zs("idle")) : zs("unavailable"));
			}).catch(() => {
				!a && !i.signal.aborted && zs("unavailable");
			});
		};
		f(t()), p(Z.document);
		let m = Z.subscribe((e, t) => {
			t.type === "document.replace" && !u && f(e);
		}), h = () => {
			f(Z.document), p(Z.document, !0);
		};
		Ls = h;
		let g = j(e, () => Z.document, () => Ts);
		return e.scrollZoom.enable(), {
			setDocument(e) {
				clearTimeout(l), l = setTimeout(() => p(Z.document), 180), r?.update(e), s?.update();
			},
			destroy() {
				n.destroy(), Ds === n && (Ds = null), Ms?.destroy(), Ms = void 0, clearTimeout(l), r?.destroy(), s?.destroy(), Ps?.destroy(), Ps = null, Fs?.destroy(), Fs = null, g(), a = !0, o?.abort(), m(), e.off("movestart", d), Ls === h && (Ls = void 0), i.destroy(), ws === i && (ws = null), $ === e && ($ = null);
			}
		};
	}
});
function Hs() {
	let [e, t] = (0, W.useState)(Z.document), r = (0, W.useMemo)(() => se(e), [e.extensions?.[ce]]), [i, o] = (0, W.useState)(So), [s, c] = (0, W.useState)(""), [d, f] = (0, W.useState)(!1), [p, m] = (0, W.useState)(0), [h, _] = (0, W.useState)(yo.publication), [v, y] = (0, W.useState)(Is);
	(0, W.useEffect)(() => {
		let e = () => y(Is);
		return Rs.add(e), e(), () => {
			Rs.delete(e);
		};
	}, []);
	let [b, S] = (0, W.useState)(""), [C, T] = (0, W.useState)(!1), [E, D] = (0, W.useState)(po()), [O, k] = (0, W.useState)(null), [A, j] = (0, W.useState)("");
	(0, W.useEffect)(() => ho(({ removed: e }) => {
		te(!1), j(e.length === 1 ? `“${e[0]}” was removed because its loop is no longer on the route.` : `${e.length} circuits were removed because their loops are no longer on the route.`);
	}), []), (0, W.useEffect)(() => {
		if (!A) return;
		let e = window.setTimeout(() => j(""), 1e4);
		return () => window.clearTimeout(e);
	}, [A]);
	let [ee, te] = (0, W.useState)(!1), ne = (0, W.useRef)(Z.document);
	(0, W.useEffect)(() => {
		if (!O || O.kind === "saving" || O.kind === "error" || !ee) return;
		let e = window.setTimeout(() => te(!1), 8e3);
		return () => window.clearTimeout(e);
	}, [O, ee]), (0, W.useEffect)(() => {
		O?.kind === "success" && e !== ne.current && (k(null), te(!1), S("Unsaved changes"));
	}, [e, O]);
	let [re, ie] = (0, W.useState)("outdoors"), [N, ae] = (0, W.useState)(!1), [oe, P] = (0, W.useState)(null), [le, F] = (0, W.useState)("section"), [I, ue] = (0, W.useState)(), [L, de] = (0, W.useState)(!1), [fe, pe] = (0, W.useState)(""), [R, me] = (0, W.useState)(!1), [z, he] = (0, W.useState)(null), ge = z === "climbs", _e = z === "descents", ve = z === "steepDrops", ye = z === "sections", [be, xe] = (0, W.useState)(!1), [Se, Ce] = (0, W.useState)(!1), [we, Te] = (0, W.useState)(), De = g(e), Oe = B(e), V = (0, W.useMemo)(() => Ee(e), [e.segments, e.activeVariantId]), Ae = (0, W.useMemo)(() => Y.sections ? Pe(e) : [], [
		e.sections,
		e.segments,
		e.activeVariantId
	]), H = (0, W.useMemo)(() => x(V), [V]);
	(0, W.useEffect)(() => {
		Ps?.update(H, be), Fs?.update(H, Se);
	}, [
		H,
		be,
		Se
	]);
	let je = a(e), Me = (0, W.useRef)(null), Ne = (0, W.useRef)(null);
	(0, W.useEffect)(() => Z.subscribe(() => t(Z.document)), []), (0, W.useEffect)(() => D(po(e)), [e.activeVariantId, e.extensions]), (0, W.useEffect)(() => {
		P(null), me(!1), de(!1), he(null), Te(void 0);
	}, [je, e.activeVariantId]), (0, W.useEffect)(() => {
		if (!Me.current) return;
		let t = n(Me.current, V, !!Ze(e), (e) => {
			Es || ws?.show(e);
		}, {
			laps: De,
			onZoomRange: (e, t) => {
				if (Ns = H && e ? ke(H, e[0] * H.total, e[1] * H.total) : null, Ns ? Ms?.show(Ns, "#0f766e") : Ms?.clear(), t && $ && H) {
					let e = Ns ?? ke(H, 0, H.total);
					u($, e, {
						padding: Bs(),
						duration: 250
					});
				}
			},
			circuitRepeats: Oe.length > 0,
			circuits: Y.crits ? w(e) : [],
			...R ? { onSelectRange: (e, t) => P([e, t]) } : {},
			onToggleSelection: Y.sections ? Be : void 0,
			onToggleClimbs: () => Le(ge ? null : "climbs"),
			climbsOpen: ge,
			onToggleMapClimbs: () => xe(!be),
			mapClimbsVisible: be,
			onToggleSteepDrops: () => Le(ve ? null : "steepDrops"),
			steepDropsOpen: ve,
			onToggleDescents: () => Le(_e ? null : "descents"),
			descentsOpen: _e,
			onToggleMapDescents: () => Ce(!Se),
			mapDescentsVisible: Se,
			onManageSections: Y.sections ? Re : void 0,
			sectionsOpen: ye
		});
		return Ne.current = t ?? null, Ts = Ne.current, () => {
			t?.destroy(), Ts === t && (Ts = null), Ne.current === t && (Ne.current = null);
		};
	}, [
		V,
		R,
		ge,
		_e,
		ve,
		ye,
		be,
		Se,
		De,
		Oe,
		e.style.color
	]), (0, W.useEffect)(() => {
		let t = e.sections.find((e) => e.id === we), n = t && U(e, t.start), r = t && U(e, t.end);
		ye && n !== void 0 && r !== void 0 ? Ne.current?.setSelection(n, r) : R || Ne.current?.clearSelection();
	}, [
		ye,
		we,
		e.sections,
		V
	]), (0, W.useEffect)(() => {
		let e = $;
		if (!e) return;
		let t = () => {
			(N || e.getSource("retki-terrain-dem")) && (e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})), e.easeTo({ pitch: N ? 55 : 0 });
		};
		return e.on("style.load", t), e.getLayer("the-mapper-route") && t(), () => {
			e.off("style.load", t);
		};
	}, [N, re]);
	let Fe = "climbs";
	_e && (Fe = "descents"), ve && (Fe = "steepDrops");
	let Ie = ({ assets: e, markerKinds: t }) => M({
		sectionsVisible: Y.sections,
		fitPadding: Bs,
		accessToken: X.dataset.mapboxToken,
		markerAssets: e,
		markerKinds: t,
		contributions: Vs
	});
	function Le(e) {
		if ((ge || _e || ve) && e !== z && (Ne.current?.zoomTo(0, 1), $ && V.length > 1)) {
			let e = new ot();
			for (let t of V) e.extend([t.lng, t.lat]);
			$.stop(), $.fitBounds(e, {
				padding: Bs(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}
		me(!1), de(!1), P(null), he(e);
	}
	function Re() {
		Y.sections && Le(ye ? null : "sections");
	}
	function ze(e) {
		Y.sections && (Te(e), Le("sections"));
	}
	function Be() {
		if (!Y.sections) return;
		if (F("section"), de(!1), ue(void 0), he(null), R) {
			me(!1), P(null);
			return;
		}
		let t = Pt(e), n = Ne.current?.getViewport();
		t > 1 && (me(!0), P(n && (n[0] > 0 || n[1] < 1) ? n : [0, Math.min(1, 5e3 / t)]));
	}
	function Ve(t) {
		if (!Y.crits) return;
		let n = Oe.find((e) => e.id === t), r = n && U(e, n.start), i = n && U(e, n.end);
		he(null), F("circuit"), ue(t), me(!0), de(!t), pe("");
		let a = Pt(e), o = Ne.current?.getViewport();
		a > 1 && P(r !== void 0 && i !== void 0 ? [r, i] : o && (o[0] > 0 || o[1] < 1) ? o : [0, Math.min(1, 5e3 / a)]);
	}
	async function He() {
		if (!C) {
			if (Ya(Z.document.name)) m((e) => e + 1);
			else {
				T(!0), S(""), te(!0), k({
					kind: "saving",
					title: "Saving route…",
					detail: "Saving your route and all variants."
				});
				try {
					let e = await wo(d);
					f(!1), ne.current = e.savedDocument, _(yo.publication), k(e.changedDuringSave ? {
						kind: "warning",
						title: "Saved — newer edits need saving",
						detail: "Your earlier changes were saved. Save again to keep the edits made while saving."
					} : {
						kind: "success",
						title: "Route saved",
						detail: "All variants and changes have been saved."
					});
				} catch (e) {
					(e.status === 409 || e.status === 428) && f(!0), k({
						kind: "error",
						title: "Route wasn’t saved",
						detail: e.message || "Please try again. Your edits are still here."
					});
				} finally {
					T(!1);
				}
			}
		}
	}
	let Ue = O && /* @__PURE__ */ (0, G.jsx)("span", {
		className: `retki-save-icon retki-save-icon--${O.kind}`,
		"aria-hidden": "true",
		children: O.kind === "saving" ? /* @__PURE__ */ (0, G.jsx)("span", { className: "retki-save-spinner" }) : /* @__PURE__ */ (0, G.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: O.kind === "success" ? /* @__PURE__ */ (0, G.jsx)("path", { d: "m5 12 4 4L19 6" }) : /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
				/* @__PURE__ */ (0, G.jsx)("path", { d: "M12 8v5" }),
				/* @__PURE__ */ (0, G.jsx)("path", { d: "M12 17h.01" }),
				/* @__PURE__ */ (0, G.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "10"
				})
			] })
		})
	}), We = /* @__PURE__ */ (0, G.jsxs)("header", {
		className: "retki-editor-heading",
		children: [/* @__PURE__ */ (0, G.jsx)("h1", { children: "Retki" }), /* @__PURE__ */ (0, G.jsxs)("nav", {
			"aria-label": "Route navigation",
			children: [/* @__PURE__ */ (0, G.jsx)("button", {
				type: "button",
				disabled: C,
				onClick: () => {
					try {
						Do();
					} catch (e) {
						S(e.message);
					}
				},
				children: "New route"
			}), /* @__PURE__ */ (0, G.jsx)("a", {
				href: so,
				children: "Your routes"
			})]
		})]
	}), Ge = /* @__PURE__ */ (0, G.jsx)(ps, {
		value: E,
		onChange: (e) => {
			D(e), Mo(e), S("Routing preference changed. New and recalculated legs will use it.");
		}
	}), Ke = yo.routeID ? /* @__PURE__ */ (0, G.jsx)(ms, {
		publication: h,
		publish: To,
		onChange: _
	}) : /* @__PURE__ */ (0, G.jsx)("button", {
		type: "button",
		className: "retki-share__direct",
		disabled: !0,
		title: "Save the route before sharing",
		children: "Share"
	}), qe = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		/* @__PURE__ */ (0, G.jsx)("button", {
			type: "button",
			className: "retki-save",
			disabled: C || !e.segments.length,
			"aria-busy": C,
			onClick: () => void He(),
			children: C ? "Saving…" : d ? "Save as a new route" : O?.kind === "success" ? "✓ Saved" : "Save route"
		}),
		O && (O.kind === "error" || O.kind === "warning") && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: `retki-save-result retki-save-result--${O.kind}`,
			children: [Ue, /* @__PURE__ */ (0, G.jsx)("span", { children: O.title })]
		}),
		!O && b && /* @__PURE__ */ (0, G.jsx)("p", {
			className: "retki-save-status",
			role: "status",
			children: b
		}),
		Ke,
		!oo && /* @__PURE__ */ (0, G.jsxs)("p", {
			className: "retki-guest-note",
			children: [
				"Guest routes belong to this browser. Clearing cookies loses editing access. ",
				/* @__PURE__ */ (0, G.jsx)("a", {
					href: lo(),
					onClick: (e) => {
						e.preventDefault(), Oo();
					},
					children: "Sign in to keep them"
				}),
				"."
			]
		})
	] }), Je = /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsxs)("label", { children: ["Map", /* @__PURE__ */ (0, G.jsxs)("span", {
		className: "map-theme-select",
		children: [/* @__PURE__ */ (0, G.jsx)("select", {
			"aria-label": "Map theme",
			value: re,
			onChange: (e) => {
				ie(e.target.value), $?.setStyle(l[e.target.value]);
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
		"aria-pressed": N,
		onClick: () => ae(!N),
		children: "3D terrain"
	})] });
	return /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [
		A && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: "retki-save-notice retki-save-result--warning",
			role: "status",
			"aria-atomic": "true",
			children: [
				/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsx)("strong", { children: "Circuit removed" }), /* @__PURE__ */ (0, G.jsx)("p", { children: A })] }),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					className: "retki-notice-action",
					onClick: () => {
						Z.undo(), j("");
					},
					children: "Undo"
				}),
				/* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss",
					onClick: () => j(""),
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
		O && ee && /* @__PURE__ */ (0, G.jsxs)("div", {
			className: `retki-save-notice retki-save-result--${O.kind}`,
			role: O.kind === "error" ? "alert" : "status",
			"aria-atomic": "true",
			children: [
				Ue,
				/* @__PURE__ */ (0, G.jsxs)("div", { children: [/* @__PURE__ */ (0, G.jsx)("strong", { children: O.title }), /* @__PURE__ */ (0, G.jsx)("p", { children: O.detail })] }),
				O.kind !== "saving" && /* @__PURE__ */ (0, G.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss save notification",
					onClick: () => te(!1),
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
		i && /* @__PURE__ */ (0, G.jsx)(Mt, {
			stale: xo(),
			name: i.name,
			error: s,
			onChoose: (e) => {
				try {
					let t = xo();
					Co(e), t && e && f(!0), o(void 0), c(""), e && S(t ? "Older local edits restored. Save as a new route to keep both versions." : "Draft restored. Save to create this route.");
				} catch {
					c("This draft could not be restored. Start fresh to open an empty route.");
				}
			}
		}),
		/* @__PURE__ */ (0, G.jsx)("a", {
			className: "retki-editor-close",
			href: so,
			"aria-label": "Close route builder",
			children: "×"
		}),
		/* @__PURE__ */ (0, G.jsx)(Io, {
			nameValidationAttempt: p,
			playback: Y.memeMode ? /* @__PURE__ */ (0, G.jsx)(St, {
				fitPadding: Bs,
				comparisonSplits: Ae,
				musicEnabled: Y.memeMusic,
				presentation: r,
				onPresentationChange: As,
				getMap: js,
				points: V,
				onPoint: Os,
				onPlaying: ks
			}, e.id) : void 0,
			onPickCircuit: L ? (t) => {
				let n = Ct(e, t);
				n ? (P(n), de(!1), pe("")) : pe("No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.");
			} : void 0,
			onEditSection: ze,
			onSelectCircuit: Ve,
			createRenderer: Ie,
			panelHeader: We,
			routingPreferences: Ge,
			ridePlan: /* @__PURE__ */ (0, G.jsx)(us, {
				route: e,
				getMap: js,
				rideType: E,
				api: X.dataset.routesApi || "/api/routes"
			}),
			stopFinder: (t, n) => /* @__PURE__ */ (0, G.jsx)(Cs, {
				markersVisible: n,
				planner: t,
				route: e,
				editor: Z,
				api: X.dataset.routesApi || "/api/routes",
				getMap: js
			}),
			panelActions: qe,
			mapTools: Je
		}),
		Y.sections && ye && /* @__PURE__ */ (0, G.jsx)(jt, {
			document: e,
			editor: Z,
			selectedId: we,
			onSelect: Te,
			onAdd: Be,
			onClose: () => he(null)
		}),
		(ge || _e || ve) && H && /* @__PURE__ */ (0, G.jsx)(Lt, {
			kind: Fe,
			analysis: H,
			showRanges: _e ? Se : be,
			onToggleMapRanges: () => _e ? Ce(!Se) : xe(!be),
			getMap: () => $,
			onClose: () => Le(null),
			onInspect: (e, t) => {
				Ne.current?.zoomTo(e / H.total, t / H.total, { gradient: !0 }), $ && u($, ke(H, e, t), {
					padding: Bs(),
					duration: 0
				});
			}
		}, z),
		oe && (le === "circuit" ? Y.crits : Y.sections) && /* @__PURE__ */ (0, G.jsx)(Ft, {
			purpose: le,
			circuitId: I,
			pickingCircuit: L,
			circuitPickError: fe,
			onPickCircuit: () => {
				de(!0), pe("");
			},
			analysis: H,
			document: e,
			editor: Z,
			range: oe,
			getMap: () => $,
			onRangeChange: (e, t) => {
				e === null || t === null ? Ne.current?.clearSelection() : Ne.current?.setSelection(e, t);
			},
			onClose: () => {
				P(null), me(!1), de(!1);
			},
			onAdded: () => {
				P(null), me(!1), de(!1), S(`${le === "circuit" ? "Circuit updated" : "Section added"}. Undo is available; save when ready.`);
			}
		}, `${le}:${I || "new"}`),
		e.segments.length > 0 && !Ze(e) && /* @__PURE__ */ (0, G.jsxs)("section", {
			className: "retki-elevation-message",
			"aria-label": "Route elevation status",
			children: [/* @__PURE__ */ (0, G.jsxs)("div", {
				className: "elevation-profile__header",
				children: [/* @__PURE__ */ (0, G.jsx)("span", {
					className: "elevation-profile__title",
					children: "Elevation"
				}), /* @__PURE__ */ (0, G.jsx)("div", {
					className: "elevation-profile__actions",
					children: Y.sections && /* @__PURE__ */ (0, G.jsxs)(G.Fragment, { children: [/* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": "Select section",
						"aria-pressed": R,
						onClick: Be,
						children: "Add section"
					}), /* @__PURE__ */ (0, G.jsx)("button", {
						type: "button",
						"aria-label": "Manage sections",
						"aria-pressed": ye,
						onClick: Re,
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
					onClick: () => Ls?.(),
					children: "Retry elevation"
				})]
			})]
		}),
		/* @__PURE__ */ (0, G.jsx)("div", {
			ref: Me,
			id: "route-elevation-profile",
			className: "elevation-profile retki-elevation",
			hidden: !0,
			role: "region",
			"aria-label": "Route elevation profile"
		})
	] });
}
if (X.dataset.mapboxToken?.trim()) (0, wt.createRoot)(X).render(/* @__PURE__ */ (0, G.jsx)(Hs, {}));
else {
	let e = window.document.createElement("p");
	e.textContent = "The map is unavailable. Please try again later.", X.replaceChildren(e);
	let t = window.document.createElement("a");
	t.href = X.dataset.routesUrl, t.textContent = "Return to routes", X.append(t);
}

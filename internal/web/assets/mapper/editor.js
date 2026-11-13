import { $ as e, A as t, C as n, F as r, G as i, H as a, I as o, J as s, K as c, L as l, M as u, N as d, O as f, P as p, Q as m, R as h, S as g, T as _, U as v, V as y, W as b, X as x, Y as S, Z as C, _ as w, a as T, b as ee, c as te, d as ne, et as re, f as ie, g as E, h as ae, i as D, it as O, j as k, k as oe, l as se, m as ce, n as A, nt as j, o as le, p as ue, q as de, r as fe, rt as pe, s as me, t as he, tt as ge, u as _e, v as ve, w as ye, x as be, y as xe, z as Se } from "./route-renderer-BwqIJo67.js";
import { a as Ce, c as we, i as Te, l as Ee, n as De, o as Oe, r as M, s as ke, t as Ae } from "./src-BdFc_xi_.js";
//#region \0rolldown/runtime.js
var je = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), Me = class {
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
function Ne(e, t) {
	return `${e}:${Pe(t)}`;
}
function Pe(e) {
	return Array.isArray(e) ? `[${e.map(Pe).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${Pe(t)}`).join(",")}}` : JSON.stringify(e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/routing/route-planner.ts
var Fe = class {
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
		this.editor = e, this.provider = t, this.options = n, this.#l = n.createId ?? (() => crypto.randomUUID()), this.#u = n.debounceMs ?? 250, this.#d = n.resultCache ?? new Me(), this.#r = Re(e.document), this.rememberDocumentPairs(e.document), this.#c = e.subscribe((e, t) => {
			e.geometryLocked ? this.cancelRouting() : (t.type === "history.undo" || t.type === "history.redo") && Re(e) !== this.#r || t.type === "document.replace" ? (this.#r = Re(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting(), Be(e).some(([t, n]) => !We(e, t, n)) && this.schedule()) : (t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : []).some((e) => e.type === "variant.add" && !!e.path || e.type === "variant.select" || e.type === "variant.remove" || e.type === "variant.branch.add") ? (this.#r = Re(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting()) : N(e, t, this.#r) && (this.#r = Re(e), this.schedule());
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
	acceptCurrentGeometry() {
		this.#r = Re(this.editor.document), this.rememberDocumentPairs(this.editor.document), this.#i = [], this.#a = void 0, this.cancelRouting(), this.editor.document.segments.length > 0 && this.setSuccess(0);
	}
	selectAlternative(e) {
		let t = this.#i[e];
		if (!t) throw RangeError(`Route alternative ${e} was not found.`);
		if (this.#a) {
			let [e, n] = this.#a, r = this.editor.document, i = r.waypoints.find(({ id: t }) => t === e), a = r.waypoints.find(({ id: e }) => e === n), o = t.legs[0];
			if (!i || !a || !o) throw Error("The route changed before selecting an alternative.");
			this.replacePairs(r, /* @__PURE__ */ new Map([[Ve(i, a), o]])), this.#o.set(Ve(i, a), He(i, a));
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
			pendingLegs: [Ue(r, i)]
		});
		try {
			let n = await this.routeRequest({
				waypoints: [r.coordinate, i.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, a.signal), o = n.routes[0]?.legs[0];
			if (!o) throw Error(`${this.provider.id} returned no route leg.`);
			if (a.signal.aborted || Re(this.editor.document) !== Re(t)) return;
			this.editor.execute({
				type: "segments.replace",
				segments: t.segments.map((t) => t.id === e ? this.createSegment(r, i, o, t) : t)
			}, { history: "ignore" }), this.#o.set(Ve(r, i), He(r, i)), this.#a = [r.id, i.id], this.#i = n.routes, this.setSuccess(0);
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
		let t = Be(e).filter(([t, n]) => this.#o.get(Ve(t, n)) !== He(t, n) || !We(e, t, n));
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
			pendingLegs: t.map(([e, t]) => Ue(e, t))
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
		let n = Be(e), r = (await this.routeRequest({
			waypoints: ze(e),
			...this.options.profileId ? { profileId: this.options.profileId } : {},
			...this.options.alternatives ? { alternatives: this.options.alternatives } : {},
			...this.options.routingOptions ? { options: this.options.routingOptions } : {}
		}, t)).routes.filter(({ legs: e }) => e.length === n.length), i = r[0];
		if (!i) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
		t.aborted || Re(this.editor.document) !== Re(e) || (this.#i = r, this.#a = void 0, this.applyCandidate(e, i), this.rememberRoutedPairs(e), this.setSuccess(0));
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
		if (n.aborted || Re(this.editor.document) !== Re(e)) return;
		this.replacePairs(e, new Map(i.map(({ start: e, end: t, leg: n }) => [Ve(e, t), n])));
		for (let { start: e, end: t } of i) this.#o.set(Ve(e, t), He(e, t));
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
		let n = Be(e), r = [];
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
		let n = Be(e).flatMap(([n, r]) => {
			let i = t.get(Ve(n, r));
			if (i) return [this.createSegment(n, r, i, We(e, n, r))];
			let a = We(e, n, r);
			return a ? [a] : [];
		});
		this.editor.execute({
			type: "segments.replace",
			segments: n
		}, { history: "ignore" });
	}
	rememberDocumentPairs(e) {
		this.#o.clear();
		for (let [t, n] of Be(e)) We(e, t, n) && this.#o.set(Ve(t, n), He(t, n));
	}
	rememberRoutedPairs(e) {
		this.#o.clear();
		for (let [t, n] of Be(e)) this.#o.set(Ve(t, n), He(t, n));
	}
	forgetRemovedPairs(e) {
		let t = new Set(Be(e).map(([e, t]) => Ve(e, t)));
		for (let e of this.#o.keys()) t.has(e) || this.#o.delete(e);
	}
	async routeRequest(e, t) {
		let n = Ne(this.provider.id, e), r = this.#d.get(n);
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
			alternatives: this.#i.map(Ie)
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
function Ie(e, t) {
	return {
		index: t,
		geometry: e.geometry,
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { climbingMeters: Le(e.elevations) }
	};
}
function Le(e) {
	let t = 0;
	for (let n = 1; n < e.length; n += 1) t += Math.max(0, (e[n] ?? 0) - (e[n - 1] ?? 0));
	return t;
}
function N(e, t, n) {
	return t.type === "command" && t.command.type === "segments.replace" ? !1 : Re(e) !== n;
}
function Re(e) {
	let t = e.waypoints.map(({ id: e, coordinate: t }) => `${e}:${t.longitude},${t.latitude}`).join(";");
	return `${e.activeVariantId ?? "primary"}:${e.closed ? "closed" : "open"}:${t}`;
}
function ze(e) {
	let t = e.waypoints.map(({ coordinate: e }) => e), n = t[0];
	return e.closed && n ? [...t, n] : t;
}
function Be(e) {
	let t = [];
	for (let n = 0; n < e.waypoints.length - 1; n += 1) {
		let r = e.waypoints[n], i = e.waypoints[n + 1];
		r && i && t.push([r, i]);
	}
	let n = e.waypoints[0], r = e.waypoints.at(-1);
	return e.closed && n && r && t.push([r, n]), t;
}
function Ve(e, t) {
	return `${e.id}->${t.id}`;
}
function He(e, t) {
	return [e, t].map(({ coordinate: e }) => `${e.longitude},${e.latitude}`).join(";");
}
function Ue(e, t) {
	return {
		startWaypointId: e.id,
		endWaypointId: t.id,
		geometry: {
			type: "LineString",
			coordinates: [e.coordinate, t.coordinate]
		}
	};
}
function We(e, t, n) {
	return e.segments.find(({ startWaypointId: e, endWaypointId: r }) => e === t.id && r === n.id);
}
//#endregion
//#region web/mapper/circuit-selection.ts
function Ge(t, n) {
	let r = e(t), i, a = Infinity;
	for (let e = 1; e < r.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [r[e - 1].coordinate, r[e].coordinate]
		}, o = De(t, M(t, n));
		if (!o) continue;
		let s = Ce(n, o);
		s < a && (a = s, i = o);
	}
	if (!i || a > 30) return;
	let o = [], s = 0, c;
	for (let e = 1; e < r.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [r[e - 1].coordinate, r[e].coordinate]
		}, n = Ce(t.coordinates[0], t.coordinates[1]), a = M(t, i), l = De(t, a), u = Ce(i, l);
		u <= 10 ? (!c || u < c.distance) && (c = {
			metres: s + n * a,
			distance: u,
			coordinate: l
		}) : c &&= (o.push(c), void 0), c && Ce(i, t.coordinates[1]) > 10 && (o.push(c), c = void 0), s += n;
	}
	c && o.push(c);
	for (let e = 1; e < o.length; e++) {
		let t = o[e - 1], n = o[e];
		if (n.metres - t.metres >= 50 && Ce(t.coordinate, n.coordinate) <= 20) return [t.metres / s, n.metres / s];
	}
}
//#endregion
//#region node_modules/scheduler/cjs/scheduler.production.js
var Ke = /* @__PURE__ */ je(((e) => {
	function t(e, t) {
		var n = e.length;
		e.push(t);
		a: for (; 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break a;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			a: for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break a;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function x(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, S || (S = !0, ne());
			else {
				var t = n(l);
				t !== null && E(x, t.startTime - e);
			}
		}
	}
	var S = !1, C = -1, w = 5, T = -1;
	function ee() {
		return g ? !0 : !(e.unstable_now() - T < w);
	}
	function te() {
		if (g = !1, S) {
			var t = e.unstable_now();
			T = t;
			var i = !0;
			try {
				a: {
					m = !1, h && (h = !1, v(C), C = -1), p = !0;
					var a = f;
					try {
						b: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && ee());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break b;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && E(x, u.startTime - t), i = !1;
							}
						}
						break a;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? ne() : S = !1;
			}
		}
	}
	var ne;
	if (typeof y == "function") ne = function() {
		y(te);
	};
	else if (typeof MessageChannel < "u") {
		var re = new MessageChannel(), ie = re.port2;
		re.port1.onmessage = te, ne = function() {
			ie.postMessage(null);
		};
	} else ne = function() {
		_(te, 0);
	};
	function E(t, n) {
		C = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : w = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 1073741823;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, E(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, ne()))), r;
	}, e.unstable_shouldYield = ee, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), qe = /* @__PURE__ */ je(((e, t) => {
	t.exports = Ke();
})), Je = /* @__PURE__ */ je(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.iterator;
	function m(e) {
		return typeof e != "object" || !e ? null : (e = p && e[p] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var h = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, g = Object.assign, _ = {};
	function v(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	v.prototype.isReactComponent = {}, v.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, v.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function y() {}
	y.prototype = v.prototype;
	function b(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	var x = b.prototype = new y();
	x.constructor = b, g(x, v.prototype), x.isPureReactComponent = !0;
	var S = Array.isArray;
	function C() {}
	var w = {
		H: null,
		A: null,
		T: null,
		S: null
	}, T = Object.prototype.hasOwnProperty;
	function ee(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function te(e, t) {
		return ee(e.type, t, e.props);
	}
	function ne(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function re(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var ie = /\/+/g;
	function E(e, t) {
		return typeof e == "object" && e && e.key != null ? re("" + e.key) : t.toString(36);
	}
	function ae(e) {
		switch (e.status) {
			case "fulfilled": return e.value;
			case "rejected": throw e.reason;
			default: switch (typeof e.status == "string" ? e.then(C, C) : (e.status = "pending", e.then(function(t) {
				e.status === "pending" && (e.status = "fulfilled", e.value = t);
			}, function(t) {
				e.status === "pending" && (e.status = "rejected", e.reason = t);
			})), e.status) {
				case "fulfilled": return e.value;
				case "rejected": throw e.reason;
			}
		}
		throw e;
	}
	function D(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, D(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + E(e, 0) : a, S(o) ? (i = "", c != null && (i = c.replace(ie, "$&/") + "/"), D(o, r, i, "", function(e) {
			return e;
		})) : o != null && (ne(o) && (o = te(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(ie, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (S(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + E(a, u), c += D(a, r, i, s, o);
		else if (u = m(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + E(a, u++), c += D(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return D(ae(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function O(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return D(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function k(e) {
		if (e._status === -1) {
			var t = e._result;
			t = t(), t.then(function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = t);
			}, function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = t);
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var oe = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, se = {
		map: O,
		forEach: function(e, t, n) {
			O(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return O(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return O(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!ne(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = se, e.Component = v, e.Fragment = r, e.Profiler = a, e.PureComponent = b, e.StrictMode = i, e.Suspense = l, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = w, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return w.H.useMemoCache(e);
		}
	}, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = g({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !T.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return ee(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) T.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps, o) i[r] === void 0 && (i[r] = o[r]);
		return ee(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = ne, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: k
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = function(e) {
		var t = w.T, n = {};
		w.T = n;
		try {
			var r = e(), i = w.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(C, oe);
		} catch (e) {
			oe(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), w.T = t;
		}
	}, e.unstable_useCacheRefresh = function() {
		return w.H.useCacheRefresh();
	}, e.use = function(e) {
		return w.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return w.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return w.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return w.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return w.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return w.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return w.H.useEffectEvent(e);
	}, e.useId = function() {
		return w.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return w.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return w.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return w.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return w.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return w.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return w.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return w.H.useRef(e);
	}, e.useState = function(e) {
		return w.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return w.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return w.H.useTransition();
	}, e.version = "19.2.8";
})), Ye = /* @__PURE__ */ je(((e, t) => {
	t.exports = Je();
})), Xe = /* @__PURE__ */ je(((e) => {
	var t = Ye();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var i = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, a = Symbol.for("react.portal");
	function o(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: a,
			key: r == null ? null : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	var s = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function c(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return o(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = s.T, n = i.p;
		try {
			if (s.T = null, i.p = 2, e) return e();
		} finally {
			s.T = t, i.p = n, i.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, i.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && i.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin), a = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? i.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o
			}) : n === "script" && i.d.X(e, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = c(t.as, t.crossOrigin);
					i.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0
					});
				}
			} else t ?? i.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin);
			i.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = c(t.as, t.crossOrigin);
				i.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0
				});
			} else i.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		i.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return s.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return s.H.useHostTransitionStatus();
	}, e.version = "19.2.8";
})), Ze = /* @__PURE__ */ je(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = Xe();
})), Qe = /* @__PURE__ */ je(((e) => {
	var t = qe(), n = Ye(), r = Ze();
	function i(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function a(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function o(e) {
		var t = e, n = e;
		if (e.alternate) for (; t.return;) t = t.return;
		else {
			e = t;
			do
				t = e, t.flags & 4098 && (n = t.return), e = t.return;
			while (e);
		}
		return t.tag === 3 ? n : null;
	}
	function s(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function c(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (o(e) !== e) throw Error(i(188));
	}
	function u(e) {
		var t = e.alternate;
		if (!t) {
			if (t = o(e), t === null) throw Error(i(188));
			return t === e ? e : null;
		}
		for (var n = e, r = t;;) {
			var a = n.return;
			if (a === null) break;
			var s = a.alternate;
			if (s === null) {
				if (r = a.return, r !== null) {
					n = r;
					continue;
				}
				break;
			}
			if (a.child === s.child) {
				for (s = a.child; s;) {
					if (s === n) return l(a), e;
					if (s === r) return l(a), t;
					s = s.sibling;
				}
				throw Error(i(188));
			}
			if (n.return !== r.return) n = a, r = s;
			else {
				for (var c = !1, u = a.child; u;) {
					if (u === n) {
						c = !0, n = a, r = s;
						break;
					}
					if (u === r) {
						c = !0, r = a, n = s;
						break;
					}
					u = u.sibling;
				}
				if (!c) {
					for (u = s.child; u;) {
						if (u === n) {
							c = !0, n = s, r = a;
							break;
						}
						if (u === r) {
							c = !0, r = s, n = a;
							break;
						}
						u = u.sibling;
					}
					if (!c) throw Error(i(189));
				}
			}
			if (n.alternate !== r) throw Error(i(190));
		}
		if (n.tag !== 3) throw Error(i(188));
		return n.stateNode.current === n ? e : t;
	}
	function d(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if (t = d(e), t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	var f = Object.assign, p = Symbol.for("react.element"), m = Symbol.for("react.transitional.element"), h = Symbol.for("react.portal"), g = Symbol.for("react.fragment"), _ = Symbol.for("react.strict_mode"), v = Symbol.for("react.profiler"), y = Symbol.for("react.consumer"), b = Symbol.for("react.context"), x = Symbol.for("react.forward_ref"), S = Symbol.for("react.suspense"), C = Symbol.for("react.suspense_list"), w = Symbol.for("react.memo"), T = Symbol.for("react.lazy"), ee = Symbol.for("react.activity"), te = Symbol.for("react.memo_cache_sentinel"), ne = Symbol.iterator;
	function re(e) {
		return typeof e != "object" || !e ? null : (e = ne && e[ne] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var ie = Symbol.for("react.client.reference");
	function E(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === ie ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case g: return "Fragment";
			case v: return "Profiler";
			case _: return "StrictMode";
			case S: return "Suspense";
			case C: return "SuspenseList";
			case ee: return "Activity";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case h: return "Portal";
			case b: return e.displayName || "Context";
			case y: return (e._context.displayName || "Context") + ".Consumer";
			case x:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case w: return t = e.displayName || null, t === null ? E(e.type) || "Memo" : t;
			case T:
				t = e._payload, e = e._init;
				try {
					return E(e(t));
				} catch {}
		}
		return null;
	}
	var ae = Array.isArray, D = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, O = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, k = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, oe = [], se = -1;
	function ce(e) {
		return { current: e };
	}
	function A(e) {
		0 > se || (e.current = oe[se], oe[se] = null, se--);
	}
	function j(e, t) {
		se++, oe[se] = e.current, e.current = t;
	}
	var le = ce(null), ue = ce(null), de = ce(null), fe = ce(null);
	function pe(e, t) {
		switch (j(de, t), j(ue, e), j(le, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? Vd(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = Vd(t), e = Hd(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		A(le), j(le, e);
	}
	function me() {
		A(le), A(ue), A(de);
	}
	function he(e) {
		e.memoizedState !== null && j(fe, e);
		var t = le.current, n = Hd(t, e.type);
		t !== n && (j(ue, e), j(le, n));
	}
	function ge(e) {
		ue.current === e && (A(le), A(ue)), fe.current === e && (A(fe), Qf._currentValue = k);
	}
	var _e, ve;
	function ye(e) {
		if (_e === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			_e = t && t[1] || "", ve = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + _e + e + ve;
	}
	var be = !1;
	function xe(e, t) {
		if (!e || be) return "";
		be = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							e.call(n.prototype);
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			be = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? ye(n) : "";
	}
	function Se(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return ye(e.type);
			case 16: return ye("Lazy");
			case 13: return e.child !== t && t !== null ? ye("Suspense Fallback") : ye("Suspense");
			case 19: return ye("SuspenseList");
			case 0:
			case 15: return xe(e.type, !1);
			case 11: return xe(e.type.render, !1);
			case 1: return xe(e.type, !0);
			case 31: return ye("Activity");
			default: return "";
		}
	}
	function Ce(e) {
		try {
			var t = "", n = null;
			do
				t += Se(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var we = Object.prototype.hasOwnProperty, Te = t.unstable_scheduleCallback, Ee = t.unstable_cancelCallback, De = t.unstable_shouldYield, Oe = t.unstable_requestPaint, M = t.unstable_now, ke = t.unstable_getCurrentPriorityLevel, Ae = t.unstable_ImmediatePriority, je = t.unstable_UserBlockingPriority, Me = t.unstable_NormalPriority, Ne = t.unstable_LowPriority, Pe = t.unstable_IdlePriority, Fe = t.log, Ie = t.unstable_setDisableYieldValue, Le = null, N = null;
	function Re(e) {
		if (typeof Fe == "function" && Ie(e), N && typeof N.setStrictMode == "function") try {
			N.setStrictMode(Le, e);
		} catch {}
	}
	var ze = Math.clz32 ? Math.clz32 : He, Be = Math.log, Ve = Math.LN2;
	function He(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (Be(e) / Ve | 0) | 0;
	}
	var Ue = 256, We = 262144, Ge = 4194304;
	function Ke(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & 261888;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 134217728: return 134217728;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 1073741824: return 0;
			default: return e;
		}
	}
	function Je(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 134217727;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = Ke(n))) : i = Ke(o) : i = Ke(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = Ke(n))) : i = Ke(o)) : i = Ke(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function Xe(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function Qe(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 134217728:
			case 268435456:
			case 536870912:
			case 1073741824: return -1;
			default: return -1;
		}
	}
	function $e() {
		var e = Ge;
		return Ge <<= 1, !(Ge & 62914560) && (Ge = 4194304), e;
	}
	function et(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function tt(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function nt(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - ze(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && P(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function P(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - ze(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 1073741824 | n & 261930;
	}
	function rt(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - ze(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function F(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : it(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function it(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 134217728;
				break;
			default: e = 0;
		}
		return e;
	}
	function at(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 134217727 ? 32 : 268435456 : 8 : 2;
	}
	function ot() {
		var e = O.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : mp(e.type)) : e;
	}
	function st(e, t) {
		var n = O.p;
		try {
			return O.p = e, t();
		} finally {
			O.p = n;
		}
	}
	var ct = Math.random().toString(36).slice(2), lt = "__reactFiber$" + ct, ut = "__reactProps$" + ct, dt = "__reactContainer$" + ct, ft = "__reactEvents$" + ct, pt = "__reactListeners$" + ct, mt = "__reactHandles$" + ct, ht = "__reactResources$" + ct, gt = "__reactMarker$" + ct;
	function _t(e) {
		delete e[lt], delete e[ut], delete e[ft], delete e[pt], delete e[mt];
	}
	function vt(e) {
		var t = e[lt];
		if (t) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[dt] || n[lt]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = df(e); e !== null;) {
					if (n = e[lt]) return n;
					e = df(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function yt(e) {
		if (e = e[lt] || e[dt]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function bt(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function xt(e) {
		var t = e[ht];
		return t ||= e[ht] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function St(e) {
		e[gt] = !0;
	}
	var Ct = /* @__PURE__ */ new Set(), wt = {};
	function Tt(e, t) {
		Et(e, t), Et(e + "Capture", t);
	}
	function Et(e, t) {
		for (wt[e] = t, e = 0; e < t.length; e++) Ct.add(t[e]);
	}
	var Dt = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Ot = {}, kt = {};
	function At(e) {
		return we.call(kt, e) ? !0 : we.call(Ot, e) ? !1 : Dt.test(e) ? kt[e] = !0 : (Ot[e] = !0, !1);
	}
	function jt(e, t, n) {
		if (At(t)) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, "" + n);
			}
		}
	}
	function Mt(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, "" + n);
		}
	}
	function Nt(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, "" + r);
		}
	}
	function Pt(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return e;
			case "object": return e;
			default: return "";
		}
	}
	function Ft(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function It(e, t, n) {
		var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
		if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
			var i = r.get, a = r.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					n = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
				getValue: function() {
					return n;
				},
				setValue: function(e) {
					n = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function Lt(e) {
		if (!e._valueTracker) {
			var t = Ft(e) ? "checked" : "value";
			e._valueTracker = It(e, t, "" + e[t]);
		}
	}
	function Rt(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = Ft(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	function zt(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	var Bt = /[\n"\\]/g;
	function Vt(e) {
		return e.replace(Bt, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function Ht(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + Pt(t)) : e.value !== "" + Pt(t) && (e.value = "" + Pt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : Wt(e, o, Pt(n)) : Wt(e, o, Pt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + Pt(s) : e.removeAttribute("name");
	}
	function Ut(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				Lt(e);
				return;
			}
			n = n == null ? "" : "" + Pt(n), t = t == null ? n : "" + Pt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), Lt(e);
	}
	function Wt(e, t, n) {
		t === "number" && zt(e.ownerDocument) === e || e.defaultValue === "" + n || (e.defaultValue = "" + n);
	}
	function Gt(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + Pt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function Kt(e, t, n) {
		t != null && (t = "" + Pt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + Pt(n);
	}
	function qt(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (ae(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = Pt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), Lt(e);
	}
	function Jt(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var Yt = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function Xt(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || Yt.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function Zt(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "");
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && Xt(e, a, r);
		} else for (var o in t) t.hasOwnProperty(o) && Xt(e, o, t[o]);
	}
	function Qt(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var $t = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), en = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function tn(e) {
		return en.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function nn() {}
	var rn = null;
	function an(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var on = null, sn = null;
	function cn(e) {
		var t = yt(e);
		if (t && (e = t.stateNode)) {
			var n = e[ut] || null;
			a: switch (e = t.stateNode, t.type) {
				case "input":
					if (Ht(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + Vt("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[ut] || null;
								if (!a) throw Error(i(90));
								Ht(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && Rt(r);
					}
					break a;
				case "textarea":
					Kt(e, n.value, n.defaultValue);
					break a;
				case "select": t = n.value, t != null && Gt(e, !!n.multiple, t, !1);
			}
		}
	}
	var ln = !1;
	function un(e, t, n) {
		if (ln) return e(t, n);
		ln = !0;
		try {
			return e(t);
		} finally {
			if (ln = !1, (on !== null || sn !== null) && (bu(), on && (t = on, e = sn, sn = on = null, cn(t), e))) for (t = 0; t < e.length; t++) cn(e[t]);
		}
	}
	function dn(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[ut] || null;
		if (r === null) return null;
		n = r[t];
		a: switch (t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break a;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(i(231, t, typeof n));
		return n;
	}
	var fn = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, pn = !1;
	if (fn) try {
		var mn = {};
		Object.defineProperty(mn, "passive", { get: function() {
			pn = !0;
		} }), window.addEventListener("test", mn, mn), window.removeEventListener("test", mn, mn);
	} catch {
		pn = !1;
	}
	var hn = null, gn = null, _n = null;
	function vn() {
		if (_n) return _n;
		var e, t = gn, n = t.length, r, i = "value" in hn ? hn.value : hn.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return _n = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function yn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function bn() {
		return !0;
	}
	function xn() {
		return !1;
	}
	function Sn(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? bn : xn, this.isPropagationStopped = xn, this;
		}
		return f(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = bn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = bn);
			},
			persist: function() {},
			isPersistent: bn
		}), t;
	}
	var Cn = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, wn = Sn(Cn), Tn = f({}, Cn, {
		view: 0,
		detail: 0
	}), En = Sn(Tn), Dn, On, kn, An = f({}, Tn, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: Vn,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== kn && (kn && e.type === "mousemove" ? (Dn = e.screenX - kn.screenX, On = e.screenY - kn.screenY) : On = Dn = 0, kn = e), Dn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : On;
		}
	}), jn = Sn(An), Mn = Sn(f({}, An, { dataTransfer: 0 })), Nn = Sn(f({}, Tn, { relatedTarget: 0 })), Pn = Sn(f({}, Cn, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Fn = Sn(f({}, Cn, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), In = Sn(f({}, Cn, { data: 0 })), Ln = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, Rn = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, zn = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function Bn(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = zn[e]) ? !!t[e] : !1;
	}
	function Vn() {
		return Bn;
	}
	var Hn = Sn(f({}, Tn, {
		key: function(e) {
			if (e.key) {
				var t = Ln[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = yn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Rn[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: Vn,
		charCode: function(e) {
			return e.type === "keypress" ? yn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? yn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), Un = Sn(f({}, An, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), Wn = Sn(f({}, Tn, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: Vn
	})), Gn = Sn(f({}, Cn, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Kn = Sn(f({}, An, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), qn = Sn(f({}, Cn, {
		newState: 0,
		oldState: 0
	})), Jn = [
		9,
		13,
		27,
		32
	], Yn = fn && "CompositionEvent" in window, Xn = null;
	fn && "documentMode" in document && (Xn = document.documentMode);
	var Zn = fn && "TextEvent" in window && !Xn, Qn = fn && (!Yn || Xn && 8 < Xn && 11 >= Xn), $n = " ", er = !1;
	function tr(e, t) {
		switch (e) {
			case "keyup": return Jn.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function nr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var rr = !1;
	function ir(e, t) {
		switch (e) {
			case "compositionend": return nr(t);
			case "keypress": return t.which === 32 ? (er = !0, $n) : null;
			case "textInput": return e = t.data, e === $n && er ? null : e;
			default: return null;
		}
	}
	function ar(e, t) {
		if (rr) return e === "compositionend" || !Yn && tr(e, t) ? (e = vn(), _n = gn = hn = null, rr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return Qn && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var or = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function sr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!or[e.type] : t === "textarea";
	}
	function cr(e, t, n, r) {
		on ? sn ? sn.push(r) : sn = [r] : on = r, t = Ed(t, "onChange"), 0 < t.length && (n = new wn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var lr = null, ur = null;
	function dr(e) {
		yd(e, 0);
	}
	function fr(e) {
		if (Rt(bt(e))) return e;
	}
	function pr(e, t) {
		if (e === "change") return t;
	}
	var mr = !1;
	if (fn) {
		var hr;
		if (fn) {
			var gr = "oninput" in document;
			if (!gr) {
				var _r = document.createElement("div");
				_r.setAttribute("oninput", "return;"), gr = typeof _r.oninput == "function";
			}
			hr = gr;
		} else hr = !1;
		mr = hr && (!document.documentMode || 9 < document.documentMode);
	}
	function vr() {
		lr && (lr.detachEvent("onpropertychange", yr), ur = lr = null);
	}
	function yr(e) {
		if (e.propertyName === "value" && fr(ur)) {
			var t = [];
			cr(t, ur, e, an(e)), un(dr, t);
		}
	}
	function br(e, t, n) {
		e === "focusin" ? (vr(), lr = t, ur = n, lr.attachEvent("onpropertychange", yr)) : e === "focusout" && vr();
	}
	function xr(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return fr(ur);
	}
	function Sr(e, t) {
		if (e === "click") return fr(t);
	}
	function Cr(e, t) {
		if (e === "input" || e === "change") return fr(t);
	}
	function wr(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var Tr = typeof Object.is == "function" ? Object.is : wr;
	function Er(e, t) {
		if (Tr(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!we.call(t, i) || !Tr(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Dr(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Or(e, t) {
		var n = Dr(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			a: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break a;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Dr(n);
		}
	}
	function kr(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? kr(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function Ar(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = zt(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = zt(e.document);
		}
		return t;
	}
	function jr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Mr = fn && "documentMode" in document && 11 >= document.documentMode, Nr = null, Pr = null, Fr = null, Ir = !1;
	function Lr(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Ir || Nr == null || Nr !== zt(r) || (r = Nr, "selectionStart" in r && jr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Fr && Er(Fr, r) || (Fr = r, r = Ed(Pr, "onSelect"), 0 < r.length && (t = new wn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Nr)));
	}
	function Rr(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var zr = {
		animationend: Rr("Animation", "AnimationEnd"),
		animationiteration: Rr("Animation", "AnimationIteration"),
		animationstart: Rr("Animation", "AnimationStart"),
		transitionrun: Rr("Transition", "TransitionRun"),
		transitionstart: Rr("Transition", "TransitionStart"),
		transitioncancel: Rr("Transition", "TransitionCancel"),
		transitionend: Rr("Transition", "TransitionEnd")
	}, Br = {}, Vr = {};
	fn && (Vr = document.createElement("div").style, "AnimationEvent" in window || (delete zr.animationend.animation, delete zr.animationiteration.animation, delete zr.animationstart.animation), "TransitionEvent" in window || delete zr.transitionend.transition);
	function Hr(e) {
		if (Br[e]) return Br[e];
		if (!zr[e]) return e;
		var t = zr[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in Vr) return Br[e] = t[n];
		return e;
	}
	var Ur = Hr("animationend"), Wr = Hr("animationiteration"), Gr = Hr("animationstart"), Kr = Hr("transitionrun"), qr = Hr("transitionstart"), Jr = Hr("transitioncancel"), Yr = Hr("transitionend"), Xr = /* @__PURE__ */ new Map(), Zr = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	Zr.push("scrollEnd");
	function Qr(e, t) {
		Xr.set(e, t), Tt(t, [e]);
	}
	var $r = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, ei = [], ti = 0, ni = 0;
	function ri() {
		for (var e = ti, t = ni = ti = 0; t < e;) {
			var n = ei[t];
			ei[t++] = null;
			var r = ei[t];
			ei[t++] = null;
			var i = ei[t];
			ei[t++] = null;
			var a = ei[t];
			if (ei[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && si(n, i, a);
		}
	}
	function ii(e, t, n, r) {
		ei[ti++] = e, ei[ti++] = t, ei[ti++] = n, ei[ti++] = r, ni |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function ai(e, t, n, r) {
		return ii(e, t, n, r), ci(e);
	}
	function oi(e, t) {
		return ii(e, null, null, t), ci(e);
	}
	function si(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - ze(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function ci(e) {
		if (50 < du) throw du = 0, fu = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var li = {};
	function ui(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function di(e, t, n, r) {
		return new ui(e, t, n, r);
	}
	function fi(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function pi(e, t) {
		var n = e.alternate;
		return n === null ? (n = di(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 65011712, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function mi(e, t) {
		e.flags &= 65011714;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function hi(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof e == "function") fi(e) && (s = 1);
		else if (typeof e == "string") s = Uf(e, n, le.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else a: switch (e) {
			case ee: return e = di(31, n, t, a), e.elementType = ee, e.lanes = o, e;
			case g: return gi(n.children, a, o, t);
			case _:
				s = 8, a |= 24;
				break;
			case v: return e = di(12, n, t, a | 2), e.elementType = v, e.lanes = o, e;
			case S: return e = di(13, n, t, a), e.elementType = S, e.lanes = o, e;
			case C: return e = di(19, n, t, a), e.elementType = C, e.lanes = o, e;
			default:
				if (typeof e == "object" && e) switch (e.$$typeof) {
					case b:
						s = 10;
						break a;
					case y:
						s = 9;
						break a;
					case x:
						s = 11;
						break a;
					case w:
						s = 14;
						break a;
					case T:
						s = 16, r = null;
						break a;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = di(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function gi(e, t, n, r) {
		return e = di(7, e, r, t), e.lanes = n, e;
	}
	function _i(e, t, n) {
		return e = di(6, e, null, t), e.lanes = n, e;
	}
	function vi(e) {
		var t = di(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function yi(e, t, n) {
		return t = di(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var bi = /* @__PURE__ */ new WeakMap();
	function xi(e, t) {
		if (typeof e == "object" && e) {
			var n = bi.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: Ce(t)
			}, bi.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: Ce(t)
		};
	}
	var Si = [], Ci = 0, wi = null, Ti = 0, Ei = [], Di = 0, Oi = null, ki = 1, Ai = "";
	function ji(e, t) {
		Si[Ci++] = Ti, Si[Ci++] = wi, wi = e, Ti = t;
	}
	function Mi(e, t, n) {
		Ei[Di++] = ki, Ei[Di++] = Ai, Ei[Di++] = Oi, Oi = e;
		var r = ki;
		e = Ai;
		var i = 32 - ze(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - ze(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, ki = 1 << 32 - ze(t) + i | n << i | r, Ai = a + e;
		} else ki = 1 << a | n << i | r, Ai = e;
	}
	function Ni(e) {
		e.return !== null && (ji(e, 1), Mi(e, 1, 0));
	}
	function Pi(e) {
		for (; e === wi;) wi = Si[--Ci], Si[Ci] = null, Ti = Si[--Ci], Si[Ci] = null;
		for (; e === Oi;) Oi = Ei[--Di], Ei[Di] = null, Ai = Ei[--Di], Ei[Di] = null, ki = Ei[--Di], Ei[Di] = null;
	}
	function Fi(e, t) {
		Ei[Di++] = ki, Ei[Di++] = Ai, Ei[Di++] = Oi, ki = t.id, Ai = t.overflow, Oi = e;
	}
	var Ii = null, I = null, L = !1, Li = null, R = !1, Ri = Error(i(519));
	function zi(e) {
		throw Gi(xi(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), Ri;
	}
	function Bi(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[lt] = e, t[ut] = r, n) {
			case "dialog":
				Q("cancel", t), Q("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				Q("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < _d.length; n++) Q(_d[n], t);
				break;
			case "source":
				Q("error", t);
				break;
			case "img":
			case "image":
			case "link":
				Q("error", t), Q("load", t);
				break;
			case "details":
				Q("toggle", t);
				break;
			case "input":
				Q("invalid", t), Ut(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), qt(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || Md(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = nn), t = !0) : t = !1, t || zi(e, !0);
	}
	function Vi(e) {
		for (Ii = e.return; Ii;) switch (Ii.tag) {
			case 5:
			case 31:
			case 13:
				R = !1;
				return;
			case 27:
			case 3:
				R = !0;
				return;
			default: Ii = Ii.return;
		}
	}
	function Hi(e) {
		if (e !== Ii) return !1;
		if (!L) return Vi(e), L = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || Ud(e.type, e.memoizedProps)), n = !n), n && I && zi(e), Vi(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			I = uf(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			I = uf(e);
		} else t === 27 ? (t = I, Zd(e.type) ? (e = lf, lf = null, I = e) : I = t) : I = Ii ? cf(e.stateNode.nextSibling) : null;
		return !0;
	}
	function Ui() {
		I = Ii = null, L = !1;
	}
	function Wi() {
		var e = Li;
		return e !== null && (Zl === null ? Zl = e : Zl.push.apply(Zl, e), Li = null), e;
	}
	function Gi(e) {
		Li === null ? Li = [e] : Li.push(e);
	}
	var Ki = ce(null), qi = null, Ji = null;
	function Yi(e, t, n) {
		j(Ki, t._currentValue), t._currentValue = n;
	}
	function Xi(e) {
		e._currentValue = Ki.current, A(Ki);
	}
	function Zi(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function Qi(e, t, n, r) {
		var a = e.child;
		for (a !== null && (a.return = e); a !== null;) {
			var o = a.dependencies;
			if (o !== null) {
				var s = a.child;
				o = o.firstContext;
				a: for (; o !== null;) {
					var c = o;
					o = a;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), Zi(o.return, n, e), r || (s = null);
						break a;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), Zi(s, n, e), s = null;
			} else s = a.child;
			if (s !== null) s.return = a;
			else for (s = a; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if (a = s.sibling, a !== null) {
					a.return = s.return, s = a;
					break;
				}
				s = s.return;
			}
			a = s;
		}
	}
	function $i(e, t, n, r) {
		e = null;
		for (var a = t, o = !1; a !== null;) {
			if (!o) {
				if (a.flags & 524288) o = !0;
				else if (a.flags & 262144) break;
			}
			if (a.tag === 10) {
				var s = a.alternate;
				if (s === null) throw Error(i(387));
				if (s = s.memoizedProps, s !== null) {
					var c = a.type;
					Tr(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === fe.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [Qf] : e.push(Qf));
			}
			a = a.return;
		}
		e !== null && Qi(t, e, n, r), t.flags |= 262144;
	}
	function ea(e) {
		for (e = e.firstContext; e !== null;) {
			if (!Tr(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function ta(e) {
		qi = e, Ji = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function na(e) {
		return ia(qi, e);
	}
	function ra(e, t) {
		return qi === null && ta(e), ia(e, t);
	}
	function ia(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, Ji === null) {
			if (e === null) throw Error(i(308));
			Ji = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else Ji = Ji.next = t;
		return n;
	}
	var aa = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, oa = t.unstable_scheduleCallback, sa = t.unstable_NormalPriority, ca = {
		$$typeof: b,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function la() {
		return {
			controller: new aa(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function ua(e) {
		e.refCount--, e.refCount === 0 && oa(sa, function() {
			e.controller.abort();
		});
	}
	var da = null, fa = 0, pa = 0, ma = null;
	function ha(e, t) {
		if (da === null) {
			var n = da = [];
			fa = 0, pa = dd(), ma = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return fa++, t.then(ga, ga), t;
	}
	function ga() {
		if (--fa === 0 && da !== null) {
			ma !== null && (ma.status = "fulfilled");
			var e = da;
			da = null, pa = 0, ma = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function _a(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var va = D.S;
	D.S = function(e, t) {
		eu = M(), typeof t == "object" && t && typeof t.then == "function" && ha(e, t), va !== null && va(e, t);
	};
	var ya = ce(null);
	function ba() {
		var e = ya.current;
		return e === null ? q.pooledCache : e;
	}
	function xa(e, t) {
		t === null ? j(ya, ya.current) : j(ya, t.pool);
	}
	function Sa() {
		var e = ba();
		return e === null ? null : {
			parent: ca._currentValue,
			pool: e
		};
	}
	var Ca = Error(i(460)), wa = Error(i(474)), Ta = Error(i(542)), Ea = { then: function() {} };
	function Da(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function Oa(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(nn, nn), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, Ma(e), e;
			default:
				if (typeof t.status == "string") t.then(nn, nn);
				else {
					if (e = q, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, Ma(e), e;
				}
				throw Aa = t, Ca;
		}
	}
	function ka(e) {
		try {
			var t = e._init;
			return t(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (Aa = e, Ca) : e;
		}
	}
	var Aa = null;
	function ja() {
		if (Aa === null) throw Error(i(459));
		var e = Aa;
		return Aa = null, e;
	}
	function Ma(e) {
		if (e === Ca || e === Ta) throw Error(i(483));
	}
	var Na = null, z = 0;
	function Pa(e) {
		var t = z;
		return z += 1, Na === null && (Na = []), Oa(Na, e, t);
	}
	function Fa(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function Ia(e, t) {
		throw t.$$typeof === p ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function La(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function a(e, t) {
			return e = pi(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 67108866, n) : (r = r.index, r < n ? (t.flags |= 67108866, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 67108866), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = _i(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === g ? d(e, t, n.props.children, r, n.key) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === T && ka(i) === t.type) ? (t = a(t, n.props), Fa(t, n), t.return = e, t) : (t = hi(n.type, n.key, n.props, null, e.mode, r), Fa(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = yi(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = gi(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = _i("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case m: return n = hi(t.type, t.key, t.props, null, e.mode, n), Fa(n, t), n.return = e, n;
					case h: return t = yi(t, e.mode, n), t.return = e, t;
					case T: return t = ka(t), f(e, t, n);
				}
				if (ae(t) || re(t)) return t = gi(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, Pa(t), n);
				if (t.$$typeof === b) return f(e, ra(e, t), n);
				Ia(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case m: return n.key === i ? l(e, t, n, r) : null;
					case h: return n.key === i ? u(e, t, n, r) : null;
					case T: return n = ka(n), p(e, t, n, r);
				}
				if (ae(n) || re(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, Pa(n), r);
				if (n.$$typeof === b) return p(e, t, ra(e, n), r);
				Ia(e, n);
			}
			return null;
		}
		function _(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case m: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case h: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case T: return r = ka(r), _(e, t, n, r, i);
				}
				if (ae(r) || re(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return _(e, t, n, Pa(r), i);
				if (r.$$typeof === b) return _(e, t, n, ra(t, r), i);
				Ia(t, r);
			}
			return null;
		}
		function v(i, a, s, c) {
			for (var l = null, u = null, d = a, m = a = 0, h = null; d !== null && m < s.length; m++) {
				d.index > m ? (h = d, d = null) : h = d.sibling;
				var g = p(i, d, s[m], c);
				if (g === null) {
					d === null && (d = h);
					break;
				}
				e && d && g.alternate === null && t(i, d), a = o(g, a, m), u === null ? l = g : u.sibling = g, u = g, d = h;
			}
			if (m === s.length) return n(i, d), L && ji(i, m), l;
			if (d === null) {
				for (; m < s.length; m++) d = f(i, s[m], c), d !== null && (a = o(d, a, m), u === null ? l = d : u.sibling = d, u = d);
				return L && ji(i, m), l;
			}
			for (d = r(d); m < s.length; m++) h = _(d, i, m, s[m], c), h !== null && (e && h.alternate !== null && d.delete(h.key === null ? m : h.key), a = o(h, a, m), u === null ? l = h : u.sibling = h, u = h);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), L && ji(i, m), l;
		}
		function y(a, s, c, l) {
			if (c == null) throw Error(i(151));
			for (var u = null, d = null, m = s, h = s = 0, g = null, v = c.next(); m !== null && !v.done; h++, v = c.next()) {
				m.index > h ? (g = m, m = null) : g = m.sibling;
				var y = p(a, m, v.value, l);
				if (y === null) {
					m === null && (m = g);
					break;
				}
				e && m && y.alternate === null && t(a, m), s = o(y, s, h), d === null ? u = y : d.sibling = y, d = y, m = g;
			}
			if (v.done) return n(a, m), L && ji(a, h), u;
			if (m === null) {
				for (; !v.done; h++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, h), d === null ? u = v : d.sibling = v, d = v);
				return L && ji(a, h), u;
			}
			for (m = r(m); !v.done; h++, v = c.next()) v = _(m, a, h, v.value, l), v !== null && (e && v.alternate !== null && m.delete(v.key === null ? h : v.key), s = o(v, s, h), d === null ? u = v : d.sibling = v, d = v);
			return e && m.forEach(function(e) {
				return t(a, e);
			}), L && ji(a, h), u;
		}
		function x(e, r, o, c) {
			if (typeof o == "object" && o && o.type === g && o.key === null && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case m:
						a: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === g) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), c.return = e, e = c;
											break a;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === T && ka(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), Fa(c, o), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === g ? (c = gi(o.props.children, e.mode, c, o.key), c.return = e, e = c) : (c = hi(o.type, o.key, o.props, null, e.mode, c), Fa(c, o), c.return = e, e = c);
						}
						return s(e);
					case h:
						a: {
							for (l = o.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === o.containerInfo && r.stateNode.implementation === o.implementation) {
										n(e, r.sibling), c = a(r, o.children || []), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							c = yi(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case T: return o = ka(o), x(e, r, o, c);
				}
				if (ae(o)) return v(e, r, o, c);
				if (re(o)) {
					if (l = re(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), y(e, r, o, c);
				}
				if (typeof o.then == "function") return x(e, r, Pa(o), c);
				if (o.$$typeof === b) return x(e, r, ra(e, o), c);
				Ia(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = _i(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				z = 0;
				var i = x(e, t, n, r);
				return Na = null, i;
			} catch (t) {
				if (t === Ca || t === Ta) throw t;
				var a = di(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var Ra = La(!0), za = La(!1), Ba = !1;
	function Va(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function Ha(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function Ua(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function Wa(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, K & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = ci(e), si(e, null, n), t;
		}
		return ii(e, r, t, n), ci(e);
	}
	function Ga(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, rt(e, n);
		}
	}
	function Ka(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var qa = !1;
	function Ja() {
		if (qa) {
			var e = ma;
			if (e !== null) throw e;
		}
	}
	function Ya(e, t, n, r) {
		qa = !1;
		var i = e.updateQueue;
		Ba = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var p = s.lane & -536870913, m = p !== s.lane;
				if (m ? (Y & p) === p : (r & p) === p) {
					p !== 0 && p === pa && (qa = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					a: {
						var h = e, g = s;
						p = t;
						var _ = n;
						switch (g.tag) {
							case 1:
								if (h = g.payload, typeof h == "function") {
									d = h.call(_, d, p);
									break a;
								}
								d = h;
								break a;
							case 3: h.flags = h.flags & -65537 | 128;
							case 0:
								if (h = g.payload, p = typeof h == "function" ? h.call(_, d, p) : h, p == null) break a;
								d = f({}, d, p);
								break a;
							case 2: Ba = !0;
						}
					}
					p = s.callback, p !== null && (e.flags |= 64, m && (e.flags |= 8192), m = i.callbacks, m === null ? i.callbacks = [p] : m.push(p));
				} else m = {
					lane: p,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = m, c = d) : u = u.next = m, o |= p;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					m = s, s = m.next, m.next = null, i.lastBaseUpdate = m, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), Gl |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function Xa(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function Za(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) Xa(n[e], t);
	}
	var Qa = ce(null), $a = ce(0);
	function eo(e, t) {
		e = Ul, j($a, e), j(Qa, t), Ul = e | t.baseLanes;
	}
	function to() {
		j($a, Ul), j(Qa, Qa.current);
	}
	function no() {
		Ul = $a.current, A(Qa), A($a);
	}
	var B = ce(null), ro = null;
	function io(e) {
		var t = e.alternate;
		j(lo, lo.current & 1), j(B, e), ro === null && (t === null || Qa.current !== null || t.memoizedState !== null) && (ro = e);
	}
	function ao(e) {
		j(lo, lo.current), j(B, e), ro === null && (ro = e);
	}
	function oo(e) {
		e.tag === 22 ? (j(lo, lo.current), j(B, e), ro === null && (ro = e)) : so(e);
	}
	function so() {
		j(lo, lo.current), j(B, B.current);
	}
	function co(e) {
		A(B), ro === e && (ro = null), A(lo);
	}
	var lo = ce(0);
	function uo(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || af(n) || of(n))) return t;
			} else if (t.tag === 19 && (t.memoizedProps.revealOrder === "forwards" || t.memoizedProps.revealOrder === "backwards" || t.memoizedProps.revealOrder === "unstable_legacy-backwards" || t.memoizedProps.revealOrder === "together")) {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var fo = 0, V = null, H = null, po = null, mo = !1, ho = !1, go = !1, _o = 0, vo = 0, yo = null, bo = 0;
	function U() {
		throw Error(i(321));
	}
	function xo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!Tr(e[n], t[n])) return !1;
		return !0;
	}
	function So(e, t, n, r, i, a) {
		return fo = a, V = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, D.H = e === null || e.memoizedState === null ? zs : Bs, go = !1, a = n(r, i), go = !1, ho && (a = wo(t, n, r, i)), Co(e), a;
	}
	function Co(e) {
		D.H = Rs;
		var t = H !== null && H.next !== null;
		if (fo = 0, po = H = V = null, mo = !1, vo = 0, yo = null, t) throw Error(i(300));
		e === null || rc || (e = e.dependencies, e !== null && ea(e) && (rc = !0));
	}
	function wo(e, t, n, r) {
		V = e;
		var a = 0;
		do {
			if (ho && (yo = null), vo = 0, ho = !1, 25 <= a) throw Error(i(301));
			if (a += 1, po = H = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			D.H = Vs, o = t(n, r);
		} while (ho);
		return o;
	}
	function To() {
		var e = D.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? Mo(t) : t, e = e.useState()[0], (H === null ? null : H.memoizedState) !== e && (V.flags |= 1024), t;
	}
	function Eo() {
		var e = _o !== 0;
		return _o = 0, e;
	}
	function Do(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function Oo(e) {
		if (mo) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			mo = !1;
		}
		fo = 0, po = H = V = null, ho = !1, vo = _o = 0, yo = null;
	}
	function ko() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return po === null ? V.memoizedState = po = e : po = po.next = e, po;
	}
	function Ao() {
		if (H === null) {
			var e = V.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = H.next;
		var t = po === null ? V.memoizedState : po.next;
		if (t !== null) po = t, H = e;
		else {
			if (e === null) throw V.alternate === null ? Error(i(467)) : Error(i(310));
			H = e, e = {
				memoizedState: H.memoizedState,
				baseState: H.baseState,
				baseQueue: H.baseQueue,
				queue: H.queue,
				next: null
			}, po === null ? V.memoizedState = po = e : po = po.next = e;
		}
		return po;
	}
	function jo() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function Mo(e) {
		var t = vo;
		return vo += 1, yo === null && (yo = []), e = Oa(yo, e, t), t = V, (po === null ? t.memoizedState : po.next) === null && (t = t.alternate, D.H = t === null || t.memoizedState === null ? zs : Bs), e;
	}
	function No(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return Mo(e);
			if (e.$$typeof === b) return na(e);
		}
		throw Error(i(438, String(e)));
	}
	function Po(e) {
		var t = null, n = V.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = V.alternate;
			r !== null && (r = r.updateQueue, r !== null && (r = r.memoCache, r != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			})));
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = jo(), V.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = te;
		return t.index++, n;
	}
	function Fo(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function Io(e) {
		return Lo(Ao(), H, e);
	}
	function Lo(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(i(311));
		r.lastRenderedReducer = n;
		var a = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			t.baseQueue = a = o, r.pending = null;
		}
		if (o = e.baseState, a === null) e.memoizedState = o;
		else {
			t = a.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (fo & f) === f : (Y & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === pa && (d = !0);
					else if ((fo & p) === p) {
						u = u.next, p === pa && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, V.lanes |= p, Gl |= p;
					f = u.action, go && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, V.lanes |= f, Gl |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !Tr(o, e.memoizedState) && (rc = !0, d && (n = ma, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function Ro(e) {
		var t = Ao(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			Tr(o, t.memoizedState) || (rc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function zo(e, t, n) {
		var r = V, a = Ao(), o = L;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !Tr((H || a).memoizedState, n);
		if (s && (a.memoizedState = n, rc = !0), a = a.queue, us(Ho.bind(null, r, a, e), [e]), a.getSnapshot !== t || s || po !== null && po.memoizedState.tag & 1) {
			if (r.flags |= 2048, as(9, { destroy: void 0 }, Vo.bind(null, r, a, n, t), null), q === null) throw Error(i(349));
			o || fo & 127 || Bo(r, t, n);
		}
		return n;
	}
	function Bo(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = V.updateQueue, t === null ? (t = jo(), V.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function Vo(e, t, n, r) {
		t.value = n, t.getSnapshot = r, Uo(t) && Wo(e);
	}
	function Ho(e, t, n) {
		return n(function() {
			Uo(t) && Wo(e);
		});
	}
	function Uo(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !Tr(e, n);
		} catch {
			return !0;
		}
	}
	function Wo(e) {
		var t = oi(e, 2);
		t !== null && hu(t, e, 2);
	}
	function Go(e) {
		var t = ko();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), go) {
				Re(!0);
				try {
					n();
				} finally {
					Re(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Fo,
			lastRenderedState: e
		}, t;
	}
	function Ko(e, t, n, r) {
		return e.baseState = n, Lo(e, H, typeof r == "function" ? r : Fo);
	}
	function qo(e, t, n, r, a) {
		if (Fs(e)) throw Error(i(485));
		if (e = t.action, e !== null) {
			var o = {
				payload: a,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			D.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, Jo(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function Jo(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = D.T, o = {};
			D.T = o;
			try {
				var s = n(i, r), c = D.S;
				c !== null && c(o, s), Yo(e, t, s);
			} catch (n) {
				Zo(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), D.T = a;
			}
		} else try {
			a = n(i, r), Yo(e, t, a);
		} catch (n) {
			Zo(e, t, n);
		}
	}
	function Yo(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			Xo(e, t, n);
		}, function(n) {
			return Zo(e, t, n);
		}) : Xo(e, t, n);
	}
	function Xo(e, t, n) {
		t.status = "fulfilled", t.value = n, Qo(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, Jo(e, n)));
	}
	function Zo(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, Qo(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function Qo(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function $o(e, t) {
		return t;
	}
	function es(e, t) {
		if (L) {
			var n = q.formState;
			if (n !== null) {
				a: {
					var r = V;
					if (L) {
						if (I) {
							b: {
								for (var i = I, a = R; i.nodeType !== 8;) if (!a || (i = cf(i.nextSibling), i === null)) {
									i = null;
									break b;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								I = cf(i.nextSibling), r = i.data === "F!";
								break a;
							}
						}
						zi(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = ko(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: $o,
			lastRenderedState: t
		}, n.queue = r, n = Ms.bind(null, V, r), r.dispatch = n, r = Go(!1), a = Ps.bind(null, V, !1, r.queue), r = ko(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = qo.bind(null, V, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function ts(e) {
		return ns(Ao(), H, e);
	}
	function ns(e, t, n) {
		if (t = Lo(e, t, $o)[0], e = Io(Fo)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = Mo(t);
		} catch (e) {
			throw e === Ca ? Ta : e;
		}
		else r = t;
		t = Ao();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (V.flags |= 2048, as(9, { destroy: void 0 }, rs.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function rs(e, t) {
		e.action = t;
	}
	function is(e) {
		var t = Ao(), n = H;
		if (n !== null) return ns(t, n, e);
		Ao(), t = t.memoizedState, n = Ao();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function as(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = V.updateQueue, t === null && (t = jo(), V.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function os() {
		return Ao().memoizedState;
	}
	function ss(e, t, n, r) {
		var i = ko();
		V.flags |= e, i.memoizedState = as(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function cs(e, t, n, r) {
		var i = Ao();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		H !== null && r !== null && xo(r, H.memoizedState.deps) ? i.memoizedState = as(t, a, n, r) : (V.flags |= e, i.memoizedState = as(1 | t, a, n, r));
	}
	function ls(e, t) {
		ss(8390656, 8, e, t);
	}
	function us(e, t) {
		cs(2048, 8, e, t);
	}
	function ds(e) {
		V.flags |= 4;
		var t = V.updateQueue;
		if (t === null) t = jo(), V.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function fs(e) {
		var t = Ao().memoizedState;
		return ds({
			ref: t,
			nextImpl: e
		}), function() {
			if (K & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function ps(e, t) {
		return cs(4, 2, e, t);
	}
	function ms(e, t) {
		return cs(4, 4, e, t);
	}
	function hs(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function gs(e, t, n) {
		n = n == null ? null : n.concat([e]), cs(4, 4, hs.bind(null, t, e), n);
	}
	function _s() {}
	function vs(e, t) {
		var n = Ao();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && xo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function ys(e, t) {
		var n = Ao();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && xo(t, r[1])) return r[0];
		if (r = e(), go) {
			Re(!0);
			try {
				e();
			} finally {
				Re(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function bs(e, t, n) {
		return n === void 0 || fo & 1073741824 && !(Y & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = mu(), V.lanes |= e, Gl |= e, n);
	}
	function xs(e, t, n, r) {
		return Tr(n, t) ? n : Qa.current === null ? !(fo & 42) || fo & 1073741824 && !(Y & 261930) ? (rc = !0, e.memoizedState = n) : (e = mu(), V.lanes |= e, Gl |= e, t) : (e = bs(e, n, r), Tr(e, t) || (rc = !0), e);
	}
	function Ss(e, t, n, r, i) {
		var a = O.p;
		O.p = a !== 0 && 8 > a ? a : 8;
		var o = D.T, s = {};
		D.T = s, Ps(e, !1, t, n);
		try {
			var c = i(), l = D.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? Ns(e, t, _a(c, r), pu(e)) : Ns(e, t, r, pu(e));
		} catch (n) {
			Ns(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, pu());
		} finally {
			O.p = a, o !== null && s.types !== null && (o.types = s.types), D.T = o;
		}
	}
	function Cs() {}
	function ws(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		var a = Ts(e).queue;
		Ss(e, a, t, k, n === null ? Cs : function() {
			return Es(e), n(r);
		});
	}
	function Ts(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: k,
			baseState: k,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Fo,
				lastRenderedState: k
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Fo,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function Es(e) {
		var t = Ts(e);
		t.next === null && (t = e.alternate.memoizedState), Ns(e, t.next.queue, {}, pu());
	}
	function Ds() {
		return na(Qf);
	}
	function Os() {
		return Ao().memoizedState;
	}
	function ks() {
		return Ao().memoizedState;
	}
	function As(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = pu();
					e = Ua(n);
					var r = Wa(t, e, n);
					r !== null && (hu(r, t, n), Ga(r, t, n)), t = { cache: la() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function js(e, t, n) {
		var r = pu();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Fs(e) ? Is(t, n) : (n = ai(e, t, n, r), n !== null && (hu(n, e, r), Ls(n, t, r)));
	}
	function Ms(e, t, n) {
		Ns(e, t, n, pu());
	}
	function Ns(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (Fs(e)) Is(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, Tr(s, o)) return ii(e, t, i, 0), q === null && ri(), !1;
			} catch {}
			if (n = ai(e, t, i, r), n !== null) return hu(n, e, r), Ls(n, t, r), !0;
		}
		return !1;
	}
	function Ps(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: dd(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Fs(e)) {
			if (t) throw Error(i(479));
		} else t = ai(e, n, r, 2), t !== null && hu(t, e, 2);
	}
	function Fs(e) {
		var t = e.alternate;
		return e === V || t !== null && t === V;
	}
	function Is(e, t) {
		ho = mo = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function Ls(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, rt(e, n);
		}
	}
	var Rs = {
		readContext: na,
		use: No,
		useCallback: U,
		useContext: U,
		useEffect: U,
		useImperativeHandle: U,
		useLayoutEffect: U,
		useInsertionEffect: U,
		useMemo: U,
		useReducer: U,
		useRef: U,
		useState: U,
		useDebugValue: U,
		useDeferredValue: U,
		useTransition: U,
		useSyncExternalStore: U,
		useId: U,
		useHostTransitionStatus: U,
		useFormState: U,
		useActionState: U,
		useOptimistic: U,
		useMemoCache: U,
		useCacheRefresh: U
	};
	Rs.useEffectEvent = U;
	var zs = {
		readContext: na,
		use: No,
		useCallback: function(e, t) {
			return ko().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: na,
		useEffect: ls,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), ss(4194308, 4, hs.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return ss(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			ss(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = ko();
			t = t === void 0 ? null : t;
			var r = e();
			if (go) {
				Re(!0);
				try {
					e();
				} finally {
					Re(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = ko();
			if (n !== void 0) {
				var i = n(t);
				if (go) {
					Re(!0);
					try {
						n(t);
					} finally {
						Re(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = js.bind(null, V, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = ko();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = Go(e);
			var t = e.queue, n = Ms.bind(null, V, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			return bs(ko(), e, t);
		},
		useTransition: function() {
			var e = Go(!1);
			return e = Ss.bind(null, V, e.queue, !0, !1), ko().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = V, a = ko();
			if (L) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), q === null) throw Error(i(349));
				Y & 127 || Bo(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, ls(Ho.bind(null, r, o, e), [e]), r.flags |= 2048, as(9, { destroy: void 0 }, Vo.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = ko(), t = q.identifierPrefix;
			if (L) {
				var n = Ai, r = ki;
				n = (r & ~(1 << 32 - ze(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = _o++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = bo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: Ds,
		useFormState: es,
		useActionState: es,
		useOptimistic: function(e) {
			var t = ko();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = Ps.bind(null, V, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: Po,
		useCacheRefresh: function() {
			return ko().memoizedState = As.bind(null, V);
		},
		useEffectEvent: function(e) {
			var t = ko(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (K & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, Bs = {
		readContext: na,
		use: No,
		useCallback: vs,
		useContext: na,
		useEffect: us,
		useImperativeHandle: gs,
		useInsertionEffect: ps,
		useLayoutEffect: ms,
		useMemo: ys,
		useReducer: Io,
		useRef: os,
		useState: function() {
			return Io(Fo);
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			return xs(Ao(), H.memoizedState, e, t);
		},
		useTransition: function() {
			var e = Io(Fo)[0], t = Ao().memoizedState;
			return [typeof e == "boolean" ? e : Mo(e), t];
		},
		useSyncExternalStore: zo,
		useId: Os,
		useHostTransitionStatus: Ds,
		useFormState: ts,
		useActionState: ts,
		useOptimistic: function(e, t) {
			return Ko(Ao(), H, e, t);
		},
		useMemoCache: Po,
		useCacheRefresh: ks
	};
	Bs.useEffectEvent = fs;
	var Vs = {
		readContext: na,
		use: No,
		useCallback: vs,
		useContext: na,
		useEffect: us,
		useImperativeHandle: gs,
		useInsertionEffect: ps,
		useLayoutEffect: ms,
		useMemo: ys,
		useReducer: Ro,
		useRef: os,
		useState: function() {
			return Ro(Fo);
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			var n = Ao();
			return H === null ? bs(n, e, t) : xs(n, H.memoizedState, e, t);
		},
		useTransition: function() {
			var e = Ro(Fo)[0], t = Ao().memoizedState;
			return [typeof e == "boolean" ? e : Mo(e), t];
		},
		useSyncExternalStore: zo,
		useId: Os,
		useHostTransitionStatus: Ds,
		useFormState: is,
		useActionState: is,
		useOptimistic: function(e, t) {
			var n = Ao();
			return H === null ? (n.baseState = e, [e, n.queue.dispatch]) : Ko(n, H, e, t);
		},
		useMemoCache: Po,
		useCacheRefresh: ks
	};
	Vs.useEffectEvent = fs;
	function Hs(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : f({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var Us = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = pu(), i = Ua(r);
			i.payload = t, n != null && (i.callback = n), t = Wa(e, i, r), t !== null && (hu(t, e, r), Ga(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = pu(), i = Ua(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = Wa(e, i, r), t !== null && (hu(t, e, r), Ga(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = pu(), r = Ua(n);
			r.tag = 2, t != null && (r.callback = t), t = Wa(e, r, n), t !== null && (hu(t, e, n), Ga(t, e, n));
		}
	};
	function Ws(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Er(n, r) || !Er(i, a) : !0;
	}
	function Gs(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && Us.enqueueReplaceState(t, t.state, null);
	}
	function Ks(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = f({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function qs(e) {
		$r(e);
	}
	function Js(e) {
		console.error(e);
	}
	function Ys(e) {
		$r(e);
	}
	function Xs(e, t) {
		try {
			var n = e.onUncaughtError;
			n(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Zs(e, t, n) {
		try {
			var r = e.onCaughtError;
			r(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Qs(e, t, n) {
		return n = Ua(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			Xs(e, t);
		}, n;
	}
	function $s(e) {
		return e = Ua(e), e.tag = 3, e;
	}
	function ec(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				Zs(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			Zs(t, n, r), typeof i != "function" && (ru === null ? ru = /* @__PURE__ */ new Set([this]) : ru.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function tc(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && $i(t, n, a, !0), n = B.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13: return ro === null ? Du() : n.alternate === null && Wl === 0 && (Wl = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === Ea ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), Gu(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === Ea ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), Gu(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return Gu(e, r, a), Du(), !1;
		}
		if (L) return t = B.current, t === null ? (r !== Ri && (t = Error(i(423), { cause: r }), Gi(xi(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = xi(r, n), a = Qs(e.stateNode, r, a), Ka(e, a), Wl !== 4 && (Wl = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== Ri && (e = Error(i(422), { cause: r }), Gi(xi(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = xi(o, n), Xl === null ? Xl = [o] : Xl.push(o), Wl !== 4 && (Wl = 2), t === null) return !0;
		r = xi(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = Qs(n.stateNode, r, e), Ka(n, e), !1;
				case 1: if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (ru === null || !ru.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = $s(a), ec(a, e, n, r), Ka(n, a), !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var nc = Error(i(461)), rc = !1;
	function ic(e, t, n, r) {
		t.child = e === null ? za(t, null, n, r) : Ra(t, e.child, n, r);
	}
	function ac(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return ta(t), r = So(e, t, n, o, a, i), s = Eo(), e !== null && !rc ? (Do(e, t, i), kc(e, t, i)) : (L && s && Ni(t), t.flags |= 1, ic(e, t, r, i), t.child);
	}
	function oc(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !fi(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, sc(e, t, a, r, i)) : (e = hi(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !Ac(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Er : n, n(o, r) && e.ref === t.ref) return kc(e, t, i);
		}
		return t.flags |= 1, e = pi(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function sc(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Er(a, r) && e.ref === t.ref) {
				if (rc = !1, t.pendingProps = r = a, Ac(e, i)) e.flags & 131072 && (rc = !0);
				else return t.lanes = e.lanes, kc(e, t, i);
			}
		}
		return hc(e, t, n, r, i);
	}
	function cc(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return uc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && xa(t, a === null ? null : a.cachePool), a === null ? to() : eo(t, a), oo(t);
			else return r = t.lanes = 536870912, uc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && xa(t, null), to(), so(t)) : (xa(t, a.cachePool), eo(t, a), so(t), t.memoizedState = null);
		return ic(e, t, i, n), t.child;
	}
	function lc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function uc(e, t, n, r, i) {
		var a = ba();
		return a = a === null ? null : {
			parent: ca._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && xa(t, null), to(), oo(t), e !== null && $i(e, t, r, !0), t.childLanes = i, null;
	}
	function dc(e, t) {
		return t = wc({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function fc(e, t, n) {
		return Ra(t, e.child, null, n), e = dc(t, t.pendingProps), e.flags |= 2, co(t), t.memoizedState = null, e;
	}
	function pc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (L) {
				if (r.mode === "hidden") return e = dc(t, r), t.lanes = 536870912, lc(null, e);
				if (ao(t), (e = I) ? (e = rf(e, R), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Oi === null ? null : {
						id: ki,
						overflow: Ai
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = vi(e), n.return = t, t.child = n, Ii = t, I = null)) : e = null, e === null) throw zi(t);
				return t.lanes = 536870912, null;
			}
			return dc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (ao(t), a) {
				if (t.flags & 256) t.flags &= -257, t = fc(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (rc || $i(e, t, n, !1), a = (n & e.childLanes) !== 0, rc || a) {
				if (r = q, r !== null && (s = F(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, oi(e, s), hu(r, e, s), nc;
				Du(), t = fc(e, t, n);
			} else e = o.treeContext, I = cf(s.nextSibling), Ii = t, L = !0, Li = null, R = !1, e !== null && Fi(t, e), t = dc(t, r), t.flags |= 4096;
			return t;
		}
		return e = pi(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function mc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function hc(e, t, n, r, i) {
		return ta(t), n = So(e, t, n, r, void 0, i), r = Eo(), e !== null && !rc ? (Do(e, t, i), kc(e, t, i)) : (L && r && Ni(t), t.flags |= 1, ic(e, t, n, i), t.child);
	}
	function gc(e, t, n, r, i, a) {
		return ta(t), t.updateQueue = null, n = wo(t, r, n, i), Co(e), r = Eo(), e !== null && !rc ? (Do(e, t, a), kc(e, t, a)) : (L && r && Ni(t), t.flags |= 1, ic(e, t, n, a), t.child);
	}
	function _c(e, t, n, r, i) {
		if (ta(t), t.stateNode === null) {
			var a = li, o = n.contextType;
			typeof o == "object" && o && (a = na(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = Us, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, Va(t), o = n.contextType, a.context = typeof o == "object" && o ? na(o) : li, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (Hs(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && Us.enqueueReplaceState(a, a.state, null), Ya(t, r, a, i), Ja(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = Ks(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = li, typeof u == "object" && u && (o = na(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && Gs(t, a, r, o), Ba = !1;
			var f = t.memoizedState;
			a.state = f, Ya(t, r, a, i), Ja(), l = t.memoizedState, s || f !== l || Ba ? (typeof d == "function" && (Hs(t, n, d, r), l = t.memoizedState), (c = Ba || Ws(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, Ha(e, t), o = t.memoizedProps, u = Ks(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = li, typeof l == "object" && l && (c = na(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && Gs(t, a, r, c), Ba = !1, f = t.memoizedState, a.state = f, Ya(t, r, a, i), Ja();
			var p = t.memoizedState;
			o !== d || f !== p || Ba || e !== null && e.dependencies !== null && ea(e.dependencies) ? (typeof s == "function" && (Hs(t, n, s, r), p = t.memoizedState), (u = Ba || Ws(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && ea(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, mc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = Ra(t, e.child, null, i), t.child = Ra(t, null, n, i)) : ic(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = kc(e, t, i), e;
	}
	function vc(e, t, n, r) {
		return Ui(), t.flags |= 256, ic(e, t, n, r), t.child;
	}
	var yc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function bc(e) {
		return {
			baseLanes: e,
			cachePool: Sa()
		};
	}
	function xc(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= Jl), e;
	}
	function Sc(e, t, n) {
		var r = t.pendingProps, a = !1, o = !!(t.flags & 128), s;
		if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : !!(lo.current & 2)), s && (a = !0, t.flags &= -129), s = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (L) {
				if (a ? io(t) : so(t), (e = I) ? (e = rf(e, R), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Oi === null ? null : {
						id: ki,
						overflow: Ai
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = vi(e), n.return = t, t.child = n, Ii = t, I = null)) : e = null, e === null) throw zi(t);
				return of(e) ? t.lanes = 32 : t.lanes = 536870912, null;
			}
			var c = r.children;
			return r = r.fallback, a ? (so(t), a = t.mode, c = wc({
				mode: "hidden",
				children: c
			}, a), r = gi(r, a, n, null), c.return = t, r.return = t, c.sibling = r, t.child = c, r = t.child, r.memoizedState = bc(n), r.childLanes = xc(e, s, n), t.memoizedState = yc, lc(null, r)) : (io(t), Cc(t, c));
		}
		var l = e.memoizedState;
		if (l !== null && (c = l.dehydrated, c !== null)) {
			if (o) t.flags & 256 ? (io(t), t.flags &= -257, t = Tc(e, t, n)) : t.memoizedState === null ? (so(t), c = r.fallback, a = t.mode, r = wc({
				mode: "visible",
				children: r.children
			}, a), c = gi(c, a, n, null), c.flags |= 2, r.return = t, c.return = t, r.sibling = c, t.child = r, Ra(t, e.child, null, n), r = t.child, r.memoizedState = bc(n), r.childLanes = xc(e, s, n), t.memoizedState = yc, t = lc(null, r)) : (so(t), t.child = e.child, t.flags |= 128, t = null);
			else if (io(t), of(c)) {
				if (s = c.nextSibling && c.nextSibling.dataset, s) var u = s.dgst;
				s = u, r = Error(i(419)), r.stack = "", r.digest = s, Gi({
					value: r,
					source: null,
					stack: null
				}), t = Tc(e, t, n);
			} else if (rc || $i(e, t, n, !1), s = (n & e.childLanes) !== 0, rc || s) {
				if (s = q, s !== null && (r = F(s, n), r !== 0 && r !== l.retryLane)) throw l.retryLane = r, oi(e, r), hu(s, e, r), nc;
				af(c) || Du(), t = Tc(e, t, n);
			} else af(c) ? (t.flags |= 192, t.child = e.child, t = null) : (e = l.treeContext, I = cf(c.nextSibling), Ii = t, L = !0, Li = null, R = !1, e !== null && Fi(t, e), t = Cc(t, r.children), t.flags |= 4096);
			return t;
		}
		return a ? (so(t), c = r.fallback, a = t.mode, l = e.child, u = l.sibling, r = pi(l, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = l.subtreeFlags & 65011712, u === null ? (c = gi(c, a, n, null), c.flags |= 2) : c = pi(u, c), c.return = t, r.return = t, r.sibling = c, t.child = r, lc(null, r), r = t.child, c = e.child.memoizedState, c === null ? c = bc(n) : (a = c.cachePool, a === null ? a = Sa() : (l = ca._currentValue, a = a.parent === l ? a : {
			parent: l,
			pool: l
		}), c = {
			baseLanes: c.baseLanes | n,
			cachePool: a
		}), r.memoizedState = c, r.childLanes = xc(e, s, n), t.memoizedState = yc, lc(e.child, r)) : (io(t), n = e.child, e = n.sibling, n = pi(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (s = t.deletions, s === null ? (t.deletions = [e], t.flags |= 16) : s.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function Cc(e, t) {
		return t = wc({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function wc(e, t) {
		return e = di(22, e, null, t), e.lanes = 0, e;
	}
	function Tc(e, t, n) {
		return Ra(t, e.child, null, n), e = Cc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function Ec(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), Zi(e.return, t, n);
	}
	function Dc(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function Oc(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = lo.current, s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, j(lo, o), ic(e, t, r, n), r = L ? Ti : 0, !s && e !== null && e.flags & 128) a: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && Ec(e, n, t);
			else if (e.tag === 19) Ec(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break a;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break a;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "forwards":
				for (n = t.child, i = null; n !== null;) e = n.alternate, e !== null && uo(e) === null && (i = n), n = n.sibling;
				n = i, n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), Dc(t, !1, i, n, a, r);
				break;
			case "backwards":
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && uo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				Dc(t, !0, n, null, a, r);
				break;
			case "together":
				Dc(t, !1, null, null, void 0, r);
				break;
			default: t.memoizedState = null;
		}
		return t.child;
	}
	function kc(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), Gl |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if ($i(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = pi(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = pi(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function Ac(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && ea(e)));
	}
	function jc(e, t, n) {
		switch (t.tag) {
			case 3:
				pe(t, t.stateNode.containerInfo), Yi(t, ca, e.memoizedState.cache), Ui();
				break;
			case 27:
			case 5:
				he(t);
				break;
			case 4:
				pe(t, t.stateNode.containerInfo);
				break;
			case 10:
				Yi(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, ao(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) return r.dehydrated === null ? (n & t.child.childLanes) === 0 ? (io(t), e = kc(e, t, n), e === null ? null : e.sibling) : Sc(e, t, n) : (io(t), t.flags |= 128, null);
				io(t);
				break;
			case 19:
				var i = !!(e.flags & 128);
				if (r = (n & t.childLanes) !== 0, r ||= ($i(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return Oc(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), j(lo, lo.current), r) break;
				return null;
			case 22: return t.lanes = 0, cc(e, t, n, t.pendingProps);
			case 24: Yi(t, ca, e.memoizedState.cache);
		}
		return kc(e, t, n);
	}
	function Mc(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) rc = !0;
			else {
				if (!Ac(e, n) && !(t.flags & 128)) return rc = !1, jc(e, t, n);
				rc = !!(e.flags & 131072);
			}
		} else rc = !1, L && t.flags & 1048576 && Mi(t, Ti, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				a: {
					var r = t.pendingProps;
					if (e = ka(t.elementType), t.type = e, typeof e == "function") fi(e) ? (r = Ks(e, r), t.tag = 1, t = _c(null, t, e, r, n)) : (t.tag = 0, t = hc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === x) {
								t.tag = 11, t = ac(null, t, e, r, n);
								break a;
							}
							if (a === w) {
								t.tag = 14, t = oc(null, t, e, r, n);
								break a;
							}
						}
						throw t = E(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return hc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = Ks(r, t.pendingProps), _c(e, t, r, a, n);
			case 3:
				a: {
					if (pe(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, Ha(e, t), Ya(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, Yi(t, ca, r), r !== o.cache && Qi(t, [ca], n, !0), Ja(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = vc(e, t, r, n);
							break a;
						}
						if (r !== a) {
							a = xi(Error(i(424)), t), Gi(a), t = vc(e, t, r, n);
							break a;
						}
						switch (e = t.stateNode.containerInfo, e.nodeType) {
							case 9:
								e = e.body;
								break;
							default: e = e.nodeName === "HTML" ? e.ownerDocument.body : e;
						}
						for (I = cf(e.firstChild), Ii = t, L = !0, Li = null, R = !0, n = za(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 4096, n = n.sibling;
					} else {
						if (Ui(), r === a) {
							t = kc(e, t, n);
							break a;
						}
						ic(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return mc(e, t), e === null ? (n = kf(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : L || (n = t.type, e = t.pendingProps, r = Bd(de.current).createElement(n), r[lt] = t, r[ut] = e, Pd(r, n, e), St(r), t.stateNode = r) : t.memoizedState = kf(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return he(t), e === null && L && (r = t.stateNode = ff(t.type, t.pendingProps, de.current), Ii = t, R = !0, a = I, Zd(t.type) ? (lf = a, I = cf(r.firstChild)) : I = a), ic(e, t, t.pendingProps.children, n), mc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && L && ((a = r = I) && (r = tf(r, t.type, t.pendingProps, R), r === null ? a = !1 : (t.stateNode = r, Ii = t, I = cf(r.firstChild), R = !1, a = !0)), a || zi(t)), he(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, Ud(a, o) ? r = null : s !== null && Ud(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = So(e, t, To, null, null, n), Qf._currentValue = a), mc(e, t), ic(e, t, r, n), t.child;
			case 6: return e === null && L && ((e = n = I) && (n = nf(n, t.pendingProps, R), n === null ? e = !1 : (t.stateNode = n, Ii = t, I = null, e = !0)), e || zi(t)), null;
			case 13: return Sc(e, t, n);
			case 4: return pe(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = Ra(t, null, r, n) : ic(e, t, r, n), t.child;
			case 11: return ac(e, t, t.type, t.pendingProps, n);
			case 7: return ic(e, t, t.pendingProps, n), t.child;
			case 8: return ic(e, t, t.pendingProps.children, n), t.child;
			case 12: return ic(e, t, t.pendingProps.children, n), t.child;
			case 10: return r = t.pendingProps, Yi(t, t.type, r.value), ic(e, t, r.children, n), t.child;
			case 9: return a = t.type._context, r = t.pendingProps.children, ta(t), a = na(a), r = r(a), t.flags |= 1, ic(e, t, r, n), t.child;
			case 14: return oc(e, t, t.type, t.pendingProps, n);
			case 15: return sc(e, t, t.type, t.pendingProps, n);
			case 19: return Oc(e, t, n);
			case 31: return pc(e, t, n);
			case 22: return cc(e, t, n, t.pendingProps);
			case 24: return ta(t), r = na(ca), e === null ? (a = ba(), a === null && (a = q, o = la(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, Va(t), Yi(t, ca, a)) : ((e.lanes & n) !== 0 && (Ha(e, t), Ya(t, null, null, n), Ja()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, Yi(t, ca, r), r !== a.cache && Qi(t, [ca], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), Yi(t, ca, r))), ic(e, t, t.pendingProps.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function Nc(e) {
		e.flags |= 4;
	}
	function Pc(e, t, n, r, i) {
		if ((t = !!(e.mode & 32)) && (t = !1), t) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (wu()) e.flags |= 8192;
				else throw Aa = Ea, wa;
			}
		} else e.flags &= -16777217;
	}
	function Fc(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Wf(t)) {
			if (wu()) e.flags |= 8192;
			else throw Aa = Ea, wa;
		}
	}
	function Ic(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : $e(), e.lanes |= t, Yl |= t);
	}
	function Lc(e, t) {
		if (!L) switch (e.tailMode) {
			case "hidden":
				t = e.tail;
				for (var n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
				break;
			case "collapsed":
				n = e.tail;
				for (var r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
		}
	}
	function W(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 65011712, r |= i.flags & 65011712, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function Rc(e, t, n) {
		var r = t.pendingProps;
		switch (Pi(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return W(t), null;
			case 1: return W(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), Xi(ca), me(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (Hi(t) ? Nc(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Wi())), W(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (Nc(t), o === null ? (W(t), Pc(t, a, null, r, n)) : (W(t), Fc(t, o))) : o ? o === e.memoizedState ? (W(t), t.flags &= -16777217) : (Nc(t), W(t), Fc(t, o)) : (e = e.memoizedProps, e !== r && Nc(t), W(t), Pc(t, a, e, r, n)), null;
			case 27:
				if (ge(t), n = de.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), null;
					}
					e = le.current, Hi(t) ? Bi(t, e) : (e = ff(a, r, n), t.stateNode = e, Nc(t));
				}
				return W(t), null;
			case 5:
				if (ge(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), null;
					}
					if (o = le.current, Hi(t)) Bi(t, o);
					else {
						var s = Bd(de.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", a);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
								break;
							default: switch (a) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", a);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(a, { is: r.is }) : s.createElement(a);
							}
						}
						o[lt] = t, o[ut] = r;
						a: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break a;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break a;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						t.stateNode = o;
						a: switch (Pd(o, a, r), a) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break a;
							case "img":
								r = !0;
								break a;
							default: r = !1;
						}
						r && Nc(t);
					}
				}
				return W(t), Pc(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = de.current, Hi(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = Ii, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[lt] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || Md(e.nodeValue, n)), e || zi(t, !0);
					} else e = Bd(e).createTextNode(r), e[lt] = t, t.stateNode = e;
				}
				return W(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = Hi(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[lt] = t;
						} else Ui(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), e = !1;
					} else n = Wi(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (co(t), t) : (co(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return W(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = Hi(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[lt] = t;
						} else Ui(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), a = !1;
					} else a = Wi(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (co(t), t) : (co(t), null);
				}
				return co(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), Ic(t, t.updateQueue), W(t), null);
			case 4: return me(), e === null && Sd(t.stateNode.containerInfo), W(t), null;
			case 10: return Xi(t.type), W(t), null;
			case 19:
				if (A(lo), r = t.memoizedState, r === null) return W(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) Lc(r, !1);
					else {
						if (Wl !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = uo(e), o !== null) {
								for (t.flags |= 128, Lc(r, !1), e = o.updateQueue, t.updateQueue = e, Ic(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) mi(n, e), n = n.sibling;
								return j(lo, lo.current & 1 | 2), L && ji(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && M() > tu && (t.flags |= 128, a = !0, Lc(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = uo(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, Ic(t, e), Lc(r, !0), r.tail === null && r.tailMode === "hidden" && !o.alternate && !L) return W(t), null;
						} else 2 * M() - r.renderingStartTime > tu && n !== 536870912 && (t.flags |= 128, a = !0, Lc(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : (e = r.last, e === null ? t.child = o : e.sibling = o, r.last = o);
				}
				return r.tail === null ? (W(t), null) : (e = r.tail, r.rendering = e, r.tail = e.sibling, r.renderingStartTime = M(), e.sibling = null, n = lo.current, j(lo, a ? n & 1 | 2 : n & 1), L && ji(t, r.treeForkCount), e);
			case 22:
			case 23: return co(t), no(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (W(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : W(t), n = t.updateQueue, n !== null && Ic(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && A(ya), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), Xi(ca), W(t), null;
			case 25: return null;
			case 30: return null;
		}
		throw Error(i(156, t.tag));
	}
	function zc(e, t) {
		switch (Pi(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return Xi(ca), me(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return ge(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (co(t), t.alternate === null) throw Error(i(340));
					Ui();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (co(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					Ui();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return A(lo), null;
			case 4: return me(), null;
			case 10: return Xi(t.type), null;
			case 22:
			case 23: return co(t), no(), e !== null && A(ya), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return Xi(ca), null;
			case 25: return null;
			default: return null;
		}
	}
	function Bc(e, t) {
		switch (Pi(t), t.tag) {
			case 3:
				Xi(ca), me();
				break;
			case 26:
			case 27:
			case 5:
				ge(t);
				break;
			case 4:
				me();
				break;
			case 31:
				t.memoizedState !== null && co(t);
				break;
			case 13:
				co(t);
				break;
			case 19:
				A(lo);
				break;
			case 10:
				Xi(t.type);
				break;
			case 22:
			case 23:
				co(t), no(), e !== null && A(ya);
				break;
			case 24: Xi(ca);
		}
	}
	function Vc(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Hc(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								Z(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Uc(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				Za(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function Wc(e, t, n) {
		n.props = Ks(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Gc(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Kc(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				Z(e, t, n);
			} finally {
				e.refCleanup = null, e = e.alternate, e != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				Z(e, t, n);
			}
			else n.current = null;
		}
	}
	function qc(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			a: switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break a;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Jc(e, t, n) {
		try {
			var r = e.stateNode;
			Fd(r, e.type, n, t), r[ut] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Yc(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && Zd(e.type) || e.tag === 4;
	}
	function Xc(e) {
		a: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || Yc(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && Zd(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue a;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Zc(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(e, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(e), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = nn));
		else if (r !== 4 && (r === 27 && Zd(e.type) && (n = e.stateNode, t = null), e = e.child, e !== null)) for (Zc(e, t, n), e = e.sibling; e !== null;) Zc(e, t, n), e = e.sibling;
	}
	function Qc(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
		else if (r !== 4 && (r === 27 && Zd(e.type) && (n = e.stateNode), e = e.child, e !== null)) for (Qc(e, t, n), e = e.sibling; e !== null;) Qc(e, t, n), e = e.sibling;
	}
	function $c(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			Pd(t, r, n), t[lt] = e, t[ut] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var el = !1, tl = !1, nl = !1, rl = typeof WeakSet == "function" ? WeakSet : Set, il = null;
	function al(e, t) {
		if (e = e.containerInfo, Rd = sp, e = Ar(e), jr(e)) {
			if ("selectionStart" in e) var n = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else a: {
				n = (n = e.ownerDocument) && n.defaultView || window;
				var r = n.getSelection && n.getSelection();
				if (r && r.rangeCount !== 0) {
					n = r.anchorNode;
					var a = r.anchorOffset, o = r.focusNode;
					r = r.focusOffset;
					try {
						n.nodeType, o.nodeType;
					} catch {
						n = null;
						break a;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					b: for (;;) {
						for (var m; f !== n || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || r !== 0 && f.nodeType !== 3 || (l = s + r), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break b;
							if (p === n && ++u === a && (c = s), p === o && ++d === r && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					n = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else n = null;
			}
			n ||= {
				start: 0,
				end: 0
			};
		} else n = null;
		for (zd = {
			focusedElem: e,
			selectionRange: n
		}, sp = !1, il = t; il !== null;) if (t = il, e = t.child, t.subtreeFlags & 1028 && e !== null) e.return = t, il = e;
		else for (; il !== null;) {
			switch (t = il, o = t.alternate, e = t.flags, t.tag) {
				case 0:
					if (e & 4 && (e = t.updateQueue, e = e === null ? null : e.events, e !== null)) for (n = 0; n < e.length; n++) a = e[n], a.ref.impl = a.nextImpl;
					break;
				case 11:
				case 15: break;
				case 1:
					if (e & 1024 && o !== null) {
						e = void 0, n = t, a = o.memoizedProps, o = o.memoizedState, r = n.stateNode;
						try {
							var h = Ks(n.type, a);
							e = r.getSnapshotBeforeUpdate(h, o), r.__reactInternalSnapshotBeforeUpdate = e;
						} catch (e) {
							Z(n, n.return, e);
						}
					}
					break;
				case 3:
					if (e & 1024) {
						if (e = t.stateNode.containerInfo, n = e.nodeType, n === 9) ef(e);
						else if (n === 1) switch (e.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								ef(e);
								break;
							default: e.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				default: if (e & 1024) throw Error(i(163));
			}
			if (e = t.sibling, e !== null) {
				e.return = t.return, il = e;
				break;
			}
			il = t.return;
		}
	}
	function ol(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				bl(e, n), r & 4 && Vc(5, n);
				break;
			case 1:
				if (bl(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = Ks(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && Uc(n), r & 512 && Gc(n, n.return);
				break;
			case 3:
				if (bl(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
							t = n.child.stateNode;
							break;
						case 1: t = n.child.stateNode;
					}
					try {
						Za(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && $c(n);
			case 26:
			case 5:
				bl(e, n), t === null && r & 4 && qc(n), r & 512 && Gc(n, n.return);
				break;
			case 12:
				bl(e, n);
				break;
			case 31:
				bl(e, n), r & 4 && dl(e, n);
				break;
			case 13:
				bl(e, n), r & 4 && fl(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = Ju.bind(null, n), sf(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || el, !r) {
					t = t !== null && t.memoizedState !== null || tl, i = el;
					var a = tl;
					el = r, (tl = t) && !a ? Sl(e, n, !!(n.subtreeFlags & 8772)) : bl(e, n), el = i, tl = a;
				}
				break;
			case 30: break;
			default: bl(e, n);
		}
	}
	function sl(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, sl(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && _t(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var G = null, cl = !1;
	function ll(e, t, n) {
		for (n = n.child; n !== null;) ul(e, t, n), n = n.sibling;
	}
	function ul(e, t, n) {
		if (N && typeof N.onCommitFiberUnmount == "function") try {
			N.onCommitFiberUnmount(Le, n);
		} catch {}
		switch (n.tag) {
			case 26:
				tl || Kc(n, t), ll(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				tl || Kc(n, t);
				var r = G, i = cl;
				Zd(n.type) && (G = n.stateNode, cl = !1), ll(e, t, n), pf(n.stateNode), G = r, cl = i;
				break;
			case 5: tl || Kc(n, t);
			case 6:
				if (r = G, i = cl, G = null, ll(e, t, n), G = r, cl = i, G !== null) {
					if (cl) try {
						(G.nodeType === 9 ? G.body : G.nodeName === "HTML" ? G.ownerDocument.body : G).removeChild(n.stateNode);
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						G.removeChild(n.stateNode);
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				G !== null && (cl ? (e = G, Qd(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Np(e)) : Qd(G, n.stateNode));
				break;
			case 4:
				r = G, i = cl, G = n.stateNode.containerInfo, cl = !0, ll(e, t, n), G = r, cl = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				Hc(2, n, t), tl || Hc(4, n, t), ll(e, t, n);
				break;
			case 1:
				tl || (Kc(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && Wc(n, t, r)), ll(e, t, n);
				break;
			case 21:
				ll(e, t, n);
				break;
			case 22:
				tl = (r = tl) || n.memoizedState !== null, ll(e, t, n), tl = r;
				break;
			default: ll(e, t, n);
		}
	}
	function dl(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Np(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function fl(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Np(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function pl(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new rl()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new rl()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function ml(e, t) {
		var n = pl(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = Yu.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function hl(e, t) {
		var n = t.deletions;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var a = n[r], o = e, s = t, c = s;
			a: for (; c !== null;) {
				switch (c.tag) {
					case 27:
						if (Zd(c.type)) {
							G = c.stateNode, cl = !1;
							break a;
						}
						break;
					case 5:
						G = c.stateNode, cl = !1;
						break a;
					case 3:
					case 4:
						G = c.stateNode.containerInfo, cl = !0;
						break a;
				}
				c = c.return;
			}
			if (G === null) throw Error(i(160));
			ul(o, s, a), G = null, cl = !1, o = a.alternate, o !== null && (o.return = null), a.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) _l(t, e), t = t.sibling;
	}
	var gl = null;
	function _l(e, t) {
		var n = e.alternate, r = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				hl(t, e), vl(e), r & 4 && (Hc(3, e, e.return), Vc(3, e), Hc(5, e, e.return));
				break;
			case 1:
				hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), r & 64 && el && (e = e.updateQueue, e !== null && (r = e.callbacks, r !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? r : n.concat(r))));
				break;
			case 26:
				var a = gl;
				if (hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), r & 4) {
					var o = n === null ? null : n.memoizedState;
					if (r = e.memoizedState, n === null) {
						if (r === null) {
							if (e.stateNode === null) {
								a: {
									r = e.type, n = e.memoizedProps, a = a.ownerDocument || a;
									b: switch (r) {
										case "title":
											o = a.getElementsByTagName("title")[0], (!o || o[gt] || o[lt] || o.namespaceURI === "http://www.w3.org/2000/svg" || o.hasAttribute("itemprop")) && (o = a.createElement(r), a.head.insertBefore(o, a.querySelector("head > title"))), Pd(o, r, n), o[lt] = e, St(o), r = o;
											break a;
										case "link":
											var s = Vf("link", "href", a).get(r + (n.href || ""));
											if (s) {
												for (var c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && o.getAttribute("rel") === (n.rel == null ? null : n.rel) && o.getAttribute("title") === (n.title == null ? null : n.title) && o.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Pd(o, r, n), a.head.appendChild(o);
											break;
										case "meta":
											if (s = Vf("meta", "content", a).get(r + (n.content || ""))) {
												for (c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("content") === (n.content == null ? null : "" + n.content) && o.getAttribute("name") === (n.name == null ? null : n.name) && o.getAttribute("property") === (n.property == null ? null : n.property) && o.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && o.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Pd(o, r, n), a.head.appendChild(o);
											break;
										default: throw Error(i(468, r));
									}
									o[lt] = e, St(o), r = o;
								}
								e.stateNode = r;
							} else Hf(a, e.type, e.stateNode);
						} else e.stateNode = If(a, r, e.memoizedProps);
					} else o === r ? r === null && e.stateNode !== null && Jc(e, e.memoizedProps, n.memoizedProps) : (o === null ? n.stateNode !== null && (n = n.stateNode, n.parentNode.removeChild(n)) : o.count--, r === null ? Hf(a, e.type, e.stateNode) : If(a, r, e.memoizedProps));
				}
				break;
			case 27:
				hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), n !== null && r & 4 && Jc(e, e.memoizedProps, n.memoizedProps);
				break;
			case 5:
				if (hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), e.flags & 32) {
					a = e.stateNode;
					try {
						Jt(a, "");
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				r & 4 && e.stateNode != null && (a = e.memoizedProps, Jc(e, a, n === null ? a : n.memoizedProps)), r & 1024 && (nl = !0);
				break;
			case 6:
				if (hl(t, e), vl(e), r & 4) {
					if (e.stateNode === null) throw Error(i(162));
					r = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = r;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (Bf = null, a = gl, gl = gf(t.containerInfo), hl(t, e), gl = a, vl(e), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
					Np(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				nl && (nl = !1, yl(e));
				break;
			case 4:
				r = gl, gl = gf(e.stateNode.containerInfo), hl(t, e), vl(e), gl = r;
				break;
			case 12:
				hl(t, e), vl(e);
				break;
			case 31:
				hl(t, e), vl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 13:
				hl(t, e), vl(e), e.child.flags & 8192 && e.memoizedState !== null != (n !== null && n.memoizedState !== null) && ($l = M()), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 22:
				a = e.memoizedState !== null;
				var l = n !== null && n.memoizedState !== null, u = el, d = tl;
				if (el = u || a, tl = d || l, hl(t, e), tl = d, el = u, vl(e), r & 8192) a: for (t = e.stateNode, t._visibility = a ? t._visibility & -2 : t._visibility | 1, a && (n === null || l || el || tl || xl(e)), n = null, t = e;;) {
					if (t.tag === 5 || t.tag === 26) {
						if (n === null) {
							l = n = t;
							try {
								if (o = l.stateNode, a) s = o.style, typeof s.setProperty == "function" ? s.setProperty("display", "none", "important") : s.display = "none";
								else {
									c = l.stateNode;
									var f = l.memoizedProps.style, p = f != null && f.hasOwnProperty("display") ? f.display : null;
									c.style.display = p == null || typeof p == "boolean" ? "" : ("" + p).trim();
								}
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if (t.tag === 6) {
						if (n === null) {
							l = t;
							try {
								l.stateNode.nodeValue = a ? "" : l.memoizedProps;
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if (t.tag === 18) {
						if (n === null) {
							l = t;
							try {
								var m = l.stateNode;
								a ? $d(m, !0) : $d(l.stateNode, !1);
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if ((t.tag !== 22 && t.tag !== 23 || t.memoizedState === null || t === e) && t.child !== null) {
						t.child.return = t, t = t.child;
						continue;
					}
					if (t === e) break a;
					for (; t.sibling === null;) {
						if (t.return === null || t.return === e) break a;
						n === t && (n = null), t = t.return;
					}
					n === t && (n = null), t.sibling.return = t.return, t = t.sibling;
				}
				r & 4 && (r = e.updateQueue, r !== null && (n = r.retryQueue, n !== null && (r.retryQueue = null, ml(e, n))));
				break;
			case 19:
				hl(t, e), vl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 30: break;
			case 21: break;
			default: hl(t, e), vl(e);
		}
	}
	function vl(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (Yc(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var a = n.stateNode;
						Qc(e, Xc(e), a);
						break;
					case 5:
						var o = n.stateNode;
						n.flags & 32 && (Jt(o, ""), n.flags &= -33), Qc(e, Xc(e), o);
						break;
					case 3:
					case 4:
						var s = n.stateNode.containerInfo;
						Zc(e, Xc(e), s);
						break;
					default: throw Error(i(161));
				}
			} catch (t) {
				Z(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function yl(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			yl(t), t.tag === 5 && t.flags & 1024 && t.stateNode.reset(), e = e.sibling;
		}
	}
	function bl(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) ol(e, t.alternate, t), t = t.sibling;
	}
	function xl(e) {
		for (e = e.child; e !== null;) {
			var t = e;
			switch (t.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					Hc(4, t, t.return), xl(t);
					break;
				case 1:
					Kc(t, t.return);
					var n = t.stateNode;
					typeof n.componentWillUnmount == "function" && Wc(t, t.return, n), xl(t);
					break;
				case 27: pf(t.stateNode);
				case 26:
				case 5:
					Kc(t, t.return), xl(t);
					break;
				case 22:
					t.memoizedState === null && xl(t);
					break;
				case 30:
					xl(t);
					break;
				default: xl(t);
			}
			e = e.sibling;
		}
	}
	function Sl(e, t, n) {
		for (n &&= !!(t.subtreeFlags & 8772), t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags;
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Sl(i, a, n), Vc(4, a);
					break;
				case 1:
					if (Sl(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var s = r.stateNode;
						try {
							var c = i.shared.hiddenCallbacks;
							if (c !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < c.length; i++) Xa(c[i], s);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					n && o & 64 && Uc(a), Gc(a, a.return);
					break;
				case 27: $c(a);
				case 26:
				case 5:
					Sl(i, a, n), n && r === null && o & 4 && qc(a), Gc(a, a.return);
					break;
				case 12:
					Sl(i, a, n);
					break;
				case 31:
					Sl(i, a, n), n && o & 4 && dl(i, a);
					break;
				case 13:
					Sl(i, a, n), n && o & 4 && fl(i, a);
					break;
				case 22:
					a.memoizedState === null && Sl(i, a, n), Gc(a, a.return);
					break;
				case 30: break;
				default: Sl(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Cl(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && ua(n));
	}
	function wl(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ua(e));
	}
	function Tl(e, t, n, r) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) El(e, t, n, r), t = t.sibling;
	}
	function El(e, t, n, r) {
		var i = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				Tl(e, t, n, r), i & 2048 && Vc(9, t);
				break;
			case 1:
				Tl(e, t, n, r);
				break;
			case 3:
				Tl(e, t, n, r), i & 2048 && (e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ua(e)));
				break;
			case 12:
				if (i & 2048) {
					Tl(e, t, n, r), e = t.stateNode;
					try {
						var a = t.memoizedProps, o = a.id, s = a.onPostCommit;
						typeof s == "function" && s(o, t.alternate === null ? "mount" : "update", e.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else Tl(e, t, n, r);
				break;
			case 31:
				Tl(e, t, n, r);
				break;
			case 13:
				Tl(e, t, n, r);
				break;
			case 23: break;
			case 22:
				a = t.stateNode, o = t.alternate, t.memoizedState === null ? a._visibility & 2 ? Tl(e, t, n, r) : (a._visibility |= 2, Dl(e, t, n, r, !!(t.subtreeFlags & 10256) || !1)) : a._visibility & 2 ? Tl(e, t, n, r) : Ol(e, t), i & 2048 && Cl(o, t);
				break;
			case 24:
				Tl(e, t, n, r), i & 2048 && wl(t.alternate, t);
				break;
			default: Tl(e, t, n, r);
		}
	}
	function Dl(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Dl(a, o, s, c, i), Vc(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Dl(a, o, s, c, i)) : u._visibility & 2 ? Dl(a, o, s, c, i) : Ol(a, o), i && l & 2048 && Cl(o.alternate, o);
					break;
				case 24:
					Dl(a, o, s, c, i), i && l & 2048 && wl(o.alternate, o);
					break;
				default: Dl(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Ol(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Ol(n, r), i & 2048 && Cl(r.alternate, r);
					break;
				case 24:
					Ol(n, r), i & 2048 && wl(r.alternate, r);
					break;
				default: Ol(n, r);
			}
			t = t.sibling;
		}
	}
	var kl = 8192;
	function Al(e, t, n) {
		if (e.subtreeFlags & kl) for (e = e.child; e !== null;) jl(e, t, n), e = e.sibling;
	}
	function jl(e, t, n) {
		switch (e.tag) {
			case 26:
				Al(e, t, n), e.flags & kl && e.memoizedState !== null && Gf(n, gl, e.memoizedState, e.memoizedProps);
				break;
			case 5:
				Al(e, t, n);
				break;
			case 3:
			case 4:
				var r = gl;
				gl = gf(e.stateNode.containerInfo), Al(e, t, n), gl = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = kl, kl = 16777216, Al(e, t, n), kl = r) : Al(e, t, n));
				break;
			default: Al(e, t, n);
		}
	}
	function Ml(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function Nl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				il = r, Il(r, e);
			}
			Ml(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Pl(e), e = e.sibling;
	}
	function Pl(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				Nl(e), e.flags & 2048 && Hc(9, e, e.return);
				break;
			case 3:
				Nl(e);
				break;
			case 12:
				Nl(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Fl(e)) : Nl(e);
				break;
			default: Nl(e);
		}
	}
	function Fl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				il = r, Il(r, e);
			}
			Ml(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					Hc(8, t, t.return), Fl(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Fl(t));
					break;
				default: Fl(t);
			}
			e = e.sibling;
		}
	}
	function Il(e, t) {
		for (; il !== null;) {
			var n = il;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					Hc(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: ua(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, il = r;
			else a: for (n = e; il !== null;) {
				r = il;
				var i = r.sibling, a = r.return;
				if (sl(r), r === n) {
					il = null;
					break a;
				}
				if (i !== null) {
					i.return = a, il = i;
					break a;
				}
				il = a;
			}
		}
	}
	var Ll = {
		getCacheForType: function(e) {
			var t = na(ca), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return na(ca).controller.signal;
		}
	}, Rl = typeof WeakMap == "function" ? WeakMap : Map, K = 0, q = null, J = null, Y = 0, X = 0, zl = null, Bl = !1, Vl = !1, Hl = !1, Ul = 0, Wl = 0, Gl = 0, Kl = 0, ql = 0, Jl = 0, Yl = 0, Xl = null, Zl = null, Ql = !1, $l = 0, eu = 0, tu = Infinity, nu = null, ru = null, iu = 0, au = null, ou = null, su = 0, cu = 0, lu = null, uu = null, du = 0, fu = null;
	function pu() {
		return K & 2 && Y !== 0 ? Y & -Y : D.T === null ? ot() : dd();
	}
	function mu() {
		if (Jl === 0) {
			if (!(Y & 536870912) || L) {
				var e = We;
				We <<= 1, !(We & 3932160) && (We = 262144), Jl = e;
			} else Jl = 536870912;
		}
		return e = B.current, e !== null && (e.flags |= 32), Jl;
	}
	function hu(e, t, n) {
		(e === q && (X === 2 || X === 9) || e.cancelPendingCommit !== null) && (Su(e, 0), yu(e, Y, Jl, !1)), tt(e, n), (!(K & 2) || e !== q) && (e === q && (!(K & 2) && (Kl |= n), Wl === 4 && yu(e, Y, Jl, !1)), rd(e));
	}
	function gu(e, t, n) {
		if (K & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || Xe(e, t), a = r ? Au(e, t) : Ou(e, t, !0), o = r;
		do {
			if (a === 0) {
				Vl && !r && yu(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !vu(n)) a = Ou(e, t, !1), o = !1;
			else {
				if (a === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						a: {
							var c = e;
							a = Xl;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (Su(c, s).flags |= 256), s = Ou(c, s, !1), s !== 2) {
								if (Hl && !l) {
									c.errorRecoveryDisabledLanes |= o, Kl |= o, a = 4;
									break a;
								}
								o = Zl, Zl = a, o !== null && (Zl === null ? Zl = o : Zl.push.apply(Zl, o));
							}
							a = s;
						}
						if (o = !1, a !== 2) continue;
					}
				}
				if (a === 1) {
					Su(e, 0), yu(e, t, 0, !0);
					break;
				}
				a: {
					switch (r = e, o = a, o) {
						case 0:
						case 1: throw Error(i(345));
						case 4: if ((t & 4194048) !== t) break;
						case 6:
							yu(r, t, Jl, !Bl);
							break a;
						case 2:
							Zl = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(i(329));
					}
					if ((t & 62914560) === t && (a = $l + 300 - M(), 10 < a)) {
						if (yu(r, t, Jl, !Bl), Je(r, 0, !0) !== 0) break a;
						su = t, r.timeoutHandle = Kd(_u.bind(null, r, n, Zl, nu, Ql, t, Jl, Kl, Yl, Bl, o, "Throttled", -0, 0), a);
						break a;
					}
					_u(r, n, Zl, nu, Ql, t, Jl, Kl, Yl, Bl, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		rd(e);
	}
	function _u(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		if (e.timeoutHandle = -1, d = t.subtreeFlags, d & 8192 || (d & 16785408) == 16785408) {
			d = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: nn
			}, jl(t, a, d);
			var m = (a & 62914560) === a ? $l - M() : (a & 4194048) === a ? eu - M() : 0;
			if (m = qf(d, m), m !== null) {
				su = a, e.cancelPendingCommit = m(Lu.bind(null, e, t, a, n, r, i, o, s, c, u, d, null, f, p)), yu(e, a, o, !l);
				return;
			}
		}
		Lu(e, t, a, n, r, i, o, s, c);
	}
	function vu(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!Tr(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function yu(e, t, n, r) {
		t &= ~ql, t &= ~Kl, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - ze(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && P(e, n, t);
	}
	function bu() {
		return K & 6 ? !0 : (id(0, !1), !1);
	}
	function xu() {
		if (J !== null) {
			if (X === 0) var e = J.return;
			else e = J, Ji = qi = null, Oo(e), Na = null, z = 0, e = J;
			for (; e !== null;) Bc(e.alternate, e), e = e.return;
			J = null;
		}
	}
	function Su(e, t) {
		var n = e.timeoutHandle;
		n !== -1 && (e.timeoutHandle = -1, qd(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), su = 0, xu(), q = e, J = n = pi(e.current, null), Y = t, X = 0, zl = null, Bl = !1, Vl = Xe(e, t), Hl = !1, Yl = Jl = ql = Kl = Gl = Wl = 0, Zl = Xl = null, Ql = !1, t & 8 && (t |= t & 32);
		var r = e.entangledLanes;
		if (r !== 0) for (e = e.entanglements, r &= t; 0 < r;) {
			var i = 31 - ze(r), a = 1 << i;
			t |= e[i], r &= ~a;
		}
		return Ul = t, ri(), n;
	}
	function Cu(e, t) {
		V = null, D.H = Rs, t === Ca || t === Ta ? (t = ja(), X = 3) : t === wa ? (t = ja(), X = 4) : X = t === nc ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, zl = t, J === null && (Wl = 1, Xs(e, xi(t, e.current)));
	}
	function wu() {
		var e = B.current;
		return e === null ? !0 : (Y & 4194048) === Y ? ro === null : (Y & 62914560) === Y || Y & 536870912 ? e === ro : !1;
	}
	function Tu() {
		var e = D.H;
		return D.H = Rs, e === null ? Rs : e;
	}
	function Eu() {
		var e = D.A;
		return D.A = Ll, e;
	}
	function Du() {
		Wl = 4, Bl || (Y & 4194048) !== Y && B.current !== null || (Vl = !0), !(Gl & 134217727) && !(Kl & 134217727) || q === null || yu(q, Y, Jl, !1);
	}
	function Ou(e, t, n) {
		var r = K;
		K |= 2;
		var i = Tu(), a = Eu();
		(q !== e || Y !== t) && (nu = null, Su(e, t)), t = !1;
		var o = Wl;
		a: do
			try {
				if (X !== 0 && J !== null) {
					var s = J, c = zl;
					switch (X) {
						case 8:
							xu(), o = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							B.current === null && (t = !0);
							var l = X;
							if (X = 0, zl = null, Pu(e, s, c, l), n && Vl) {
								o = 0;
								break a;
							}
							break;
						default: l = X, X = 0, zl = null, Pu(e, s, c, l);
					}
				}
				ku(), o = Wl;
				break;
			} catch (t) {
				Cu(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, Ji = qi = null, K = r, D.H = i, D.A = a, J === null && (q = null, Y = 0, ri()), o;
	}
	function ku() {
		for (; J !== null;) Mu(J);
	}
	function Au(e, t) {
		var n = K;
		K |= 2;
		var r = Tu(), a = Eu();
		q !== e || Y !== t ? (nu = null, tu = M() + 500, Su(e, t)) : Vl = Xe(e, t);
		a: do
			try {
				if (X !== 0 && J !== null) {
					t = J;
					var o = zl;
					b: switch (X) {
						case 1:
							X = 0, zl = null, Pu(e, t, o, 1);
							break;
						case 2:
						case 9:
							if (Da(o)) {
								X = 0, zl = null, Nu(t);
								break;
							}
							t = function() {
								X !== 2 && X !== 9 || q !== e || (X = 7), rd(e);
							}, o.then(t, t);
							break a;
						case 3:
							X = 7;
							break a;
						case 4:
							X = 5;
							break a;
						case 7:
							Da(o) ? (X = 0, zl = null, Nu(t)) : (X = 0, zl = null, Pu(e, t, o, 7));
							break;
						case 5:
							var s = null;
							switch (J.tag) {
								case 26: s = J.memoizedState;
								case 5:
								case 27:
									var c = J;
									if (s ? Wf(s) : c.stateNode.complete) {
										X = 0, zl = null;
										var l = c.sibling;
										if (l !== null) J = l;
										else {
											var u = c.return;
											u === null ? J = null : (J = u, Fu(u));
										}
										break b;
									}
							}
							X = 0, zl = null, Pu(e, t, o, 5);
							break;
						case 6:
							X = 0, zl = null, Pu(e, t, o, 6);
							break;
						case 8:
							xu(), Wl = 6;
							break a;
						default: throw Error(i(462));
					}
				}
				ju();
				break;
			} catch (t) {
				Cu(e, t);
			}
		while (1);
		return Ji = qi = null, D.H = r, D.A = a, K = n, J === null ? (q = null, Y = 0, ri(), Wl) : 0;
	}
	function ju() {
		for (; J !== null && !De();) Mu(J);
	}
	function Mu(e) {
		var t = Mc(e.alternate, e, Ul);
		e.memoizedProps = e.pendingProps, t === null ? Fu(e) : J = t;
	}
	function Nu(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = gc(n, t, t.pendingProps, t.type, void 0, Y);
				break;
			case 11:
				t = gc(n, t, t.pendingProps, t.type.render, t.ref, Y);
				break;
			case 5: Oo(t);
			default: Bc(n, t), t = J = mi(t, Ul), t = Mc(n, t, Ul);
		}
		e.memoizedProps = e.pendingProps, t === null ? Fu(e) : J = t;
	}
	function Pu(e, t, n, r) {
		Ji = qi = null, Oo(t), Na = null, z = 0;
		var i = t.return;
		try {
			if (tc(e, i, t, n, Y)) {
				Wl = 1, Xs(e, xi(n, e.current)), J = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw J = i, t;
			Wl = 1, Xs(e, xi(n, e.current)), J = null;
			return;
		}
		t.flags & 32768 ? (L || r === 1 ? e = !0 : Vl || Y & 536870912 ? e = !1 : (Bl = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = B.current, r !== null && r.tag === 13 && (r.flags |= 16384))), Iu(t, e)) : Fu(t);
	}
	function Fu(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				Iu(t, Bl);
				return;
			}
			e = t.return;
			var n = Rc(t.alternate, t, Ul);
			if (n !== null) {
				J = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				J = t;
				return;
			}
			J = t = e;
		} while (t !== null);
		Wl === 0 && (Wl = 5);
	}
	function Iu(e, t) {
		do {
			var n = zc(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, J = n;
				return;
			}
			if (n = e.return, n !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling, e !== null)) {
				J = e;
				return;
			}
			J = e = n;
		} while (e !== null);
		Wl = 6, J = null;
	}
	function Lu(e, t, n, r, a, o, s, c, l) {
		e.cancelPendingCommit = null;
		do
			Hu();
		while (iu !== 0);
		if (K & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			if (o = t.lanes | t.childLanes, o |= ni, nt(e, n, o, s, c, l), e === q && (J = q = null, Y = 0), ou = t, au = e, su = n, cu = o, lu = a, uu = r, t.subtreeFlags & 10256 || t.flags & 10256 ? (e.callbackNode = null, e.callbackPriority = 0, Xu(Me, function() {
				return Uu(), null;
			})) : (e.callbackNode = null, e.callbackPriority = 0), r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
				r = D.T, D.T = null, a = O.p, O.p = 2, s = K, K |= 4;
				try {
					al(e, t, n);
				} finally {
					K = s, O.p = a, D.T = r;
				}
			}
			iu = 1, Ru(), zu(), Bu();
		}
	}
	function Ru() {
		if (iu === 1) {
			iu = 0;
			var e = au, t = ou, n = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || n) {
				n = D.T, D.T = null;
				var r = O.p;
				O.p = 2;
				var i = K;
				K |= 4;
				try {
					_l(t, e);
					var a = zd, o = Ar(e.containerInfo), s = a.focusedElem, c = a.selectionRange;
					if (o !== s && s && s.ownerDocument && kr(s.ownerDocument.documentElement, s)) {
						if (c !== null && jr(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = Or(s, h), v = Or(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					sp = !!Rd, zd = Rd = null;
				} finally {
					K = i, O.p = r, D.T = n;
				}
			}
			e.current = t, iu = 2;
		}
	}
	function zu() {
		if (iu === 2) {
			iu = 0;
			var e = au, t = ou, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = D.T, D.T = null;
				var r = O.p;
				O.p = 2;
				var i = K;
				K |= 4;
				try {
					ol(e, t.alternate, t);
				} finally {
					K = i, O.p = r, D.T = n;
				}
			}
			iu = 3;
		}
	}
	function Bu() {
		if (iu === 4 || iu === 3) {
			iu = 0, Oe();
			var e = au, t = ou, n = su, r = uu;
			t.subtreeFlags & 10256 || t.flags & 10256 ? iu = 5 : (iu = 0, ou = au = null, Vu(e, e.pendingLanes));
			var i = e.pendingLanes;
			if (i === 0 && (ru = null), at(n), t = t.stateNode, N && typeof N.onCommitFiberRoot == "function") try {
				N.onCommitFiberRoot(Le, t, void 0, (t.current.flags & 128) == 128);
			} catch {}
			if (r !== null) {
				t = D.T, i = O.p, O.p = 2, D.T = null;
				try {
					for (var a = e.onRecoverableError, o = 0; o < r.length; o++) {
						var s = r[o];
						a(s.value, { componentStack: s.stack });
					}
				} finally {
					D.T = t, O.p = i;
				}
			}
			su & 3 && Hu(), rd(e), i = e.pendingLanes, n & 261930 && i & 42 ? e === fu ? du++ : (du = 0, fu = e) : du = 0, id(0, !1);
		}
	}
	function Vu(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, ua(t)));
	}
	function Hu() {
		return Ru(), zu(), Bu(), Uu();
	}
	function Uu() {
		if (iu !== 5) return !1;
		var e = au, t = cu;
		cu = 0;
		var n = at(su), r = D.T, a = O.p;
		try {
			O.p = 32 > n ? 32 : n, D.T = null, n = lu, lu = null;
			var o = au, s = su;
			if (iu = 0, ou = au = null, su = 0, K & 6) throw Error(i(331));
			var c = K;
			if (K |= 4, Pl(o.current), El(o, o.current, s, n), K = c, id(0, !1), N && typeof N.onPostCommitFiberRoot == "function") try {
				N.onPostCommitFiberRoot(Le, o);
			} catch {}
			return !0;
		} finally {
			O.p = a, D.T = r, Vu(e, t);
		}
	}
	function Wu(e, t, n) {
		t = xi(n, t), t = Qs(e.stateNode, t, 2), e = Wa(e, t, 2), e !== null && (tt(e, 2), rd(e));
	}
	function Z(e, t, n) {
		if (e.tag === 3) Wu(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				Wu(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (ru === null || !ru.has(r))) {
					e = xi(n, e), n = $s(2), r = Wa(t, n, 2), r !== null && (ec(n, r, t, e), tt(r, 2), rd(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function Gu(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new Rl();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (Hl = !0, i.add(n), e = Ku.bind(null, e, t, n), t.then(e, e));
	}
	function Ku(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, q === e && (Y & n) === n && (Wl === 4 || Wl === 3 && (Y & 62914560) === Y && 300 > M() - $l ? !(K & 2) && Su(e, 0) : ql |= n, Yl === Y && (Yl = 0)), rd(e);
	}
	function qu(e, t) {
		t === 0 && (t = $e()), e = oi(e, t), e !== null && (tt(e, t), rd(e));
	}
	function Ju(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), qu(e, n);
	}
	function Yu(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(i(314));
		}
		r !== null && r.delete(t), qu(e, n);
	}
	function Xu(e, t) {
		return Te(e, t);
	}
	var Zu = null, Qu = null, $u = !1, ed = !1, td = !1, nd = 0;
	function rd(e) {
		e !== Qu && e.next === null && (Qu === null ? Zu = Qu = e : Qu = Qu.next = e), ed = !0, $u || ($u = !0, ud());
	}
	function id(e, t) {
		if (!td && ed) {
			td = !0;
			do
				for (var n = !1, r = Zu; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - ze(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 201326741 ? a & 201326741 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, ld(r, a));
						} else a = Y, a = Je(r, r === q ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || Xe(r, a) || (n = !0, ld(r, a));
					}
					r = r.next;
				}
			while (n);
			td = !1;
		}
	}
	function ad() {
		od();
	}
	function od() {
		ed = $u = !1;
		var e = 0;
		nd !== 0 && Gd() && (e = nd);
		for (var t = M(), n = null, r = Zu; r !== null;) {
			var i = r.next, a = sd(r, t);
			a === 0 ? (r.next = null, n === null ? Zu = i : n.next = i, i === null && (Qu = n)) : (n = r, (e !== 0 || a & 3) && (ed = !0)), r = i;
		}
		iu !== 0 && iu !== 5 || id(e, !1), nd !== 0 && (nd = 0);
	}
	function sd(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - ze(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = Qe(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = q, n = Y, n = Je(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (X === 2 || X === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && Ee(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || Xe(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && Ee(r), at(n)) {
				case 2:
				case 8:
					n = je;
					break;
				case 32:
					n = Me;
					break;
				case 268435456:
					n = Pe;
					break;
				default: n = Me;
			}
			return r = cd.bind(null, e), n = Te(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && Ee(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function cd(e, t) {
		if (iu !== 0 && iu !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (Hu() && e.callbackNode !== n) return null;
		var r = Y;
		return r = Je(e, e === q ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (gu(e, r, t), sd(e, M()), e.callbackNode != null && e.callbackNode === n ? cd.bind(null, e) : null);
	}
	function ld(e, t) {
		if (Hu()) return null;
		gu(e, t, !0);
	}
	function ud() {
		Yd(function() {
			K & 6 ? Te(Ae, ad) : od();
		});
	}
	function dd() {
		if (nd === 0) {
			var e = pa;
			e === 0 && (e = Ue, Ue <<= 1, !(Ue & 261888) && (Ue = 256)), nd = e;
		}
		return nd;
	}
	function fd(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : tn("" + e);
	}
	function pd(e, t) {
		var n = t.ownerDocument.createElement("input");
		return n.name = t.name, n.value = t.value, e.id && n.setAttribute("form", e.id), t.parentNode.insertBefore(n, t), e = new FormData(e), n.parentNode.removeChild(n), e;
	}
	function md(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = fd((i[ut] || null).action), o = r.submitter;
			o && (t = (t = o[ut] || null) ? fd(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new wn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (nd !== 0) {
								var e = o ? pd(i, o) : new FormData(i);
								ws(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = o ? pd(i, o) : new FormData(i), ws(n, {
							pending: !0,
							data: e,
							method: i.method,
							action: a
						}, a, e));
					},
					currentTarget: i
				}]
			});
		}
	}
	for (var hd = 0; hd < Zr.length; hd++) {
		var gd = Zr[hd];
		Qr(gd.toLowerCase(), "on" + (gd[0].toUpperCase() + gd.slice(1)));
	}
	Qr(Ur, "onAnimationEnd"), Qr(Wr, "onAnimationIteration"), Qr(Gr, "onAnimationStart"), Qr("dblclick", "onDoubleClick"), Qr("focusin", "onFocus"), Qr("focusout", "onBlur"), Qr(Kr, "onTransitionRun"), Qr(qr, "onTransitionStart"), Qr(Jr, "onTransitionCancel"), Qr(Yr, "onTransitionEnd"), Et("onMouseEnter", ["mouseout", "mouseover"]), Et("onMouseLeave", ["mouseout", "mouseover"]), Et("onPointerEnter", ["pointerout", "pointerover"]), Et("onPointerLeave", ["pointerout", "pointerover"]), Tt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), Tt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), Tt("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), Tt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), Tt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), Tt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var _d = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), vd = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(_d));
	function yd(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			a: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						$r(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						$r(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[ft];
		n === void 0 && (n = t[ft] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (Cd(t, e, 2, !1), n.add(r));
	}
	function bd(e, t, n) {
		var r = 0;
		t && (r |= 4), Cd(n, e, r, t);
	}
	var xd = "_reactListening" + Math.random().toString(36).slice(2);
	function Sd(e) {
		if (!e[xd]) {
			e[xd] = !0, Ct.forEach(function(t) {
				t !== "selectionchange" && (vd.has(t) || bd(t, !1, e), bd(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[xd] || (t[xd] = !0, bd("selectionchange", !1, t));
		}
	}
	function Cd(e, t, n, r) {
		switch (mp(t)) {
			case 2:
				var i = cp;
				break;
			case 8:
				i = lp;
				break;
			default: i = up;
		}
		n = i.bind(null, t, n, e), i = void 0, !pn || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function wd(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) a: for (;;) {
			if (r === null) return;
			var s = r.tag;
			if (s === 3 || s === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (s === 4) for (s = r.return; s !== null;) {
					var l = s.tag;
					if ((l === 3 || l === 4) && s.stateNode.containerInfo === i) return;
					s = s.return;
				}
				for (; c !== null;) {
					if (s = vt(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue a;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		un(function() {
			var r = a, i = an(n), s = [];
			a: {
				var c = Xr.get(e);
				if (c !== void 0) {
					var l = wn, u = e;
					switch (e) {
						case "keypress": if (yn(n) === 0) break a;
						case "keydown":
						case "keyup":
							l = Hn;
							break;
						case "focusin":
							u = "focus", l = Nn;
							break;
						case "focusout":
							u = "blur", l = Nn;
							break;
						case "beforeblur":
						case "afterblur":
							l = Nn;
							break;
						case "click": if (n.button === 2) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = jn;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = Mn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = Wn;
							break;
						case Ur:
						case Wr:
						case Gr:
							l = Pn;
							break;
						case Yr:
							l = Gn;
							break;
						case "scroll":
						case "scrollend":
							l = En;
							break;
						case "wheel":
							l = Kn;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Fn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = Un;
							break;
						case "toggle":
						case "beforetoggle": l = qn;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = dn(m, p), g != null && d.push(Td(m, g, h))), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), s.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				a: {
					if (c = e === "mouseover" || e === "pointerover", l = e === "mouseout" || e === "pointerout", c && n !== rn && (u = n.relatedTarget || n.fromElement) && (vt(u) || u[dt])) break a;
					if ((l || c) && (c = i.window === i ? i : (c = i.ownerDocument) ? c.defaultView || c.parentWindow : window, l ? (u = n.relatedTarget || n.toElement, l = r, u = u ? vt(u) : null, u !== null && (f = o(u), d = u.tag, u !== f || d !== 5 && d !== 27 && d !== 6) && (u = null)) : (l = null, u = r), l !== u)) {
						if (d = jn, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = Un, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = l == null ? c : bt(l), h = u == null ? c : bt(u), c = new d(g, m + "leave", l, n, i), c.target = f, c.relatedTarget = h, g = null, vt(i) === r && (d = new d(p, m + "enter", u, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, l && u) b: {
							for (d = Dd, p = l, m = u, h = 0, g = p; g; g = d(g)) h++;
							g = 0;
							for (var _ = m; _; _ = d(_)) g++;
							for (; 0 < h - g;) p = d(p), h--;
							for (; 0 < g - h;) m = d(m), g--;
							for (; h--;) {
								if (p === m || m !== null && p === m.alternate) {
									d = p;
									break b;
								}
								p = d(p), m = d(m);
							}
							d = null;
						}
						else d = null;
						l !== null && Od(s, c, l, d, !1), u !== null && f !== null && Od(s, f, u, d, !0);
					}
				}
				a: {
					if (c = r ? bt(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var v = pr;
					else if (sr(c)) {
						if (mr) v = Cr;
						else {
							v = xr;
							var y = br;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && Qt(r.elementType) && (v = pr) : v = Sr;
					if (v &&= v(e, r)) {
						cr(s, v, n, i);
						break a;
					}
					y && y(e, c, r), e === "focusout" && r && c.type === "number" && r.memoizedProps.value != null && Wt(c, "number", c.value);
				}
				switch (y = r ? bt(r) : window, e) {
					case "focusin":
						(sr(y) || y.contentEditable === "true") && (Nr = y, Pr = r, Fr = null);
						break;
					case "focusout":
						Fr = Pr = Nr = null;
						break;
					case "mousedown":
						Ir = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Ir = !1, Lr(s, n, i);
						break;
					case "selectionchange": if (Mr) break;
					case "keydown":
					case "keyup": Lr(s, n, i);
				}
				var b;
				if (Yn) b: {
					switch (e) {
						case "compositionstart":
							var x = "onCompositionStart";
							break b;
						case "compositionend":
							x = "onCompositionEnd";
							break b;
						case "compositionupdate":
							x = "onCompositionUpdate";
							break b;
					}
					x = void 0;
				}
				else rr ? tr(e, n) && (x = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (x = "onCompositionStart");
				x && (Qn && n.locale !== "ko" && (rr || x !== "onCompositionStart" ? x === "onCompositionEnd" && rr && (b = vn()) : (hn = i, gn = "value" in hn ? hn.value : hn.textContent, rr = !0)), y = Ed(r, x), 0 < y.length && (x = new In(x, e, null, n, i), s.push({
					event: x,
					listeners: y
				}), b ? x.data = b : (b = nr(n), b !== null && (x.data = b)))), (b = Zn ? ir(e, n) : ar(e, n)) && (x = Ed(r, "onBeforeInput"), 0 < x.length && (y = new In("onBeforeInput", "beforeinput", null, n, i), s.push({
					event: y,
					listeners: x
				}), y.data = b)), md(s, e, r, n, i);
			}
			yd(s, t);
		});
	}
	function Td(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function Ed(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = dn(e, n), i != null && r.unshift(Td(e, i, a)), i = dn(e, t), i != null && r.push(Td(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function Dd(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function Od(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = dn(n, a), l != null && o.unshift(Td(n, l, c))) : i || (l = dn(n, a), l != null && o.push(Td(n, l, c)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var kd = /\r\n?/g, Ad = /\u0000|\uFFFD/g;
	function jd(e) {
		return (typeof e == "string" ? e : "" + e).replace(kd, "\n").replace(Ad, "");
	}
	function Md(e, t) {
		return t = jd(t), jd(e) === t;
	}
	function $(e, t, n, r, a, o) {
		switch (n) {
			case "children":
				typeof r == "string" ? t === "body" || t === "textarea" && r === "" || Jt(e, r) : (typeof r == "number" || typeof r == "bigint") && t !== "body" && Jt(e, "" + r);
				break;
			case "className":
				Mt(e, "class", r);
				break;
			case "tabIndex":
				Mt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				Mt(e, n, r);
				break;
			case "style":
				Zt(e, r, o);
				break;
			case "data": if (t !== "object") {
				Mt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = tn("" + r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && $(e, t, "name", a.name, a, null), $(e, t, "formEncType", a.formEncType, a, null), $(e, t, "formMethod", a.formMethod, a, null), $(e, t, "formTarget", a.formTarget, a, null)) : ($(e, t, "encType", a.encType, a, null), $(e, t, "method", a.method, a, null), $(e, t, "target", a.target, a, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = tn("" + r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = nn);
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				break;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = tn("" + r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "" + r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				Q("beforetoggle", e), Q("toggle", e), jt(e, "popover", r);
				break;
			case "xlinkActuate":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Nt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Nt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Nt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Nt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				jt(e, "is", r);
				break;
			case "innerText":
			case "textContent": break;
			default: (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") && (n = $t.get(n) || n, jt(e, n, r));
		}
	}
	function Nd(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				Zt(e, r, o);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "children":
				typeof r == "string" ? Jt(e, r) : (typeof r == "number" || typeof r == "bigint") && Jt(e, "" + r);
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				break;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				break;
			case "onClick":
				r != null && (e.onclick = nn);
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": break;
			case "innerText":
			case "textContent": break;
			default: if (!wt.hasOwnProperty(n)) a: {
				if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), t = n.slice(2, a ? n.length - 7 : void 0), o = e[ut] || null, o = o == null ? null : o[n], typeof o == "function" && e.removeEventListener(t, o, a), typeof r == "function")) {
					typeof o != "function" && o !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(t, r, a);
					break a;
				}
				n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : jt(e, n, r);
			}
		}
	}
	function Pd(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				Q("error", e), Q("load", e);
				var r = !1, a = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							a = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(i(137, t));
						default: $(e, t, o, s, n, null);
					}
				}
				a && $(e, t, "srcSet", n.srcSet, n, null), r && $(e, t, "src", n.src, n, null);
				return;
			case "input":
				Q("invalid", e);
				var c = o = s = a = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							a = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(i(137, t));
							break;
						default: $(e, t, r, d, n, null);
					}
				}
				Ut(e, o, c, l, u, s, a, !1);
				return;
			case "select":
				for (a in Q("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(a) && (c = n[a], c != null)) switch (a) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: $(e, t, a, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && Gt(e, !!r, n, !0) : Gt(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in Q("invalid", e), o = a = r = null, n) if (n.hasOwnProperty(s) && (c = n[s], c != null)) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						a = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(i(91));
						break;
					default: $(e, t, s, c, n, null);
				}
				qt(e, r, a, o);
				return;
			case "option":
				for (l in n) if (n.hasOwnProperty(l) && (r = n[l], r != null)) switch (l) {
					case "selected":
						e.selected = r && typeof r != "function" && typeof r != "symbol";
						break;
					default: $(e, t, l, r, n, null);
				}
				return;
			case "dialog":
				Q("beforetoggle", e), Q("toggle", e), Q("cancel", e), Q("close", e);
				break;
			case "iframe":
			case "object":
				Q("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < _d.length; r++) Q(_d[r], e);
				break;
			case "image":
				Q("error", e), Q("load", e);
				break;
			case "details":
				Q("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": Q("error", e), Q("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u], r != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(i(137, t));
					default: $(e, t, u, r, n, null);
				}
				return;
			default: if (Qt(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d], r !== void 0 && Nd(e, t, d, r, n, void 0));
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c], r != null && $(e, t, c, r, n, null));
	}
	function Fd(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var a = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked": break;
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || $(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							o = m;
							break;
						case "name":
							a = m;
							break;
						case "checked":
							u = m;
							break;
						case "defaultChecked":
							d = m;
							break;
						case "value":
							s = m;
							break;
						case "defaultValue":
							c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				Ht(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						p = o;
						break;
					case "defaultValue":
						c = o;
						break;
					case "multiple": s = o;
					default: o !== l && $(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? Gt(e, !!n, n ? [] : "", !1) : Gt(e, !!n, t, !0)) : Gt(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value": break;
					case "children": break;
					default: $(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						p = a;
						break;
					case "defaultValue":
						m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && $(e, t, s, a, r, o);
				}
				Kt(e, p, m);
				return;
			case "option":
				for (var h in n) if (p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h)) switch (h) {
					case "selected":
						e.selected = !1;
						break;
					default: $(e, t, h, null, r, p);
				}
				for (l in r) if (p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null)) switch (l) {
					case "selected":
						e.selected = p && typeof p != "function" && typeof p != "symbol";
						break;
					default: $(e, t, l, p, r, m);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && $(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(i(137, t));
						break;
					default: $(e, t, u, p, r, m);
				}
				return;
			default: if (Qt(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && Nd(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || Nd(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && $(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || $(e, t, f, p, r, m);
	}
	function Id(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function Ld() {
		if (typeof performance.getEntriesByType == "function") {
			for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
				var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
				if (a && s && Id(o)) {
					for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
						var c = n[r], l = c.startTime;
						if (l > s) break;
						var u = c.transferSize, d = c.initiatorType;
						u && Id(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
					}
					if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
				}
			}
			if (0 < e) return t / e / 1e6;
		}
		return navigator.connection && (e = navigator.connection.downlink, typeof e == "number") ? e : 5;
	}
	var Rd = null, zd = null;
	function Bd(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function Vd(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function Hd(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function Ud(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var Wd = null;
	function Gd() {
		var e = window.event;
		return e && e.type === "popstate" ? e !== Wd && (Wd = e, !0) : (Wd = null, !1);
	}
	var Kd = typeof setTimeout == "function" ? setTimeout : void 0, qd = typeof clearTimeout == "function" ? clearTimeout : void 0, Jd = typeof Promise == "function" ? Promise : void 0, Yd = typeof queueMicrotask == "function" ? queueMicrotask : Jd === void 0 ? Kd : function(e) {
		return Jd.resolve(null).then(e).catch(Xd);
	};
	function Xd(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function Zd(e) {
		return e === "head";
	}
	function Qd(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), Np(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") pf(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, pf(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[gt] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && pf(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		Np(t);
	}
	function $d(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if (n = r.data, n === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function ef(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					ef(n), _t(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function tf(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[gt]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if (a = e.getAttribute("rel"), a === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (a = e.getAttribute("src"), (a !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if (e = cf(e.nextSibling), e === null) break;
		}
		return null;
	}
	function nf(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = cf(e.nextSibling), e === null)) return null;
		return e;
	}
	function rf(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = cf(e.nextSibling), e === null)) return null;
		return e;
	}
	function af(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function of(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function sf(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function cf(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var lf = null;
	function uf(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return cf(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function df(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function ff(e, t, n) {
		switch (t = Bd(n), e) {
			case "html":
				if (e = t.documentElement, !e) throw Error(i(452));
				return e;
			case "head":
				if (e = t.head, !e) throw Error(i(453));
				return e;
			case "body":
				if (e = t.body, !e) throw Error(i(454));
				return e;
			default: throw Error(i(451));
		}
	}
	function pf(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		_t(e);
	}
	var mf = /* @__PURE__ */ new Map(), hf = /* @__PURE__ */ new Set();
	function gf(e) {
		return typeof e.getRootNode == "function" ? e.getRootNode() : e.nodeType === 9 ? e : e.ownerDocument;
	}
	var _f = O.d;
	O.d = {
		f: vf,
		r: yf,
		D: Sf,
		C: Cf,
		L: wf,
		m: Tf,
		X: Df,
		S: Ef,
		M: Of
	};
	function vf() {
		var e = _f.f(), t = bu();
		return e || t;
	}
	function yf(e) {
		var t = yt(e);
		t !== null && t.tag === 5 && t.type === "form" ? Es(t) : _f.r(e);
	}
	var bf = typeof document > "u" ? null : document;
	function xf(e, t, n) {
		var r = bf;
		if (r && typeof t == "string" && t) {
			var i = Vt(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), hf.has(i) || (hf.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), Pd(t, "link", e), St(t), r.head.appendChild(t)));
		}
	}
	function Sf(e) {
		_f.D(e), xf("dns-prefetch", e, null);
	}
	function Cf(e, t) {
		_f.C(e, t), xf("preconnect", e, t);
	}
	function wf(e, t, n) {
		_f.L(e, t, n);
		var r = bf;
		if (r && e && t) {
			var i = "link[rel=\"preload\"][as=\"" + Vt(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + Vt(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + Vt(n.imageSizes) + "\"]")) : i += "[href=\"" + Vt(e) + "\"]";
			var a = i;
			switch (t) {
				case "style":
					a = Af(e);
					break;
				case "script": a = Pf(e);
			}
			mf.has(a) || (e = f({
				rel: "preload",
				href: t === "image" && n && n.imageSrcSet ? void 0 : e,
				as: t
			}, n), mf.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(jf(a)) || t === "script" && r.querySelector(Ff(a)) || (t = r.createElement("link"), Pd(t, "link", e), St(t), r.head.appendChild(t)));
		}
	}
	function Tf(e, t) {
		_f.m(e, t);
		var n = bf;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + Vt(r) + "\"][href=\"" + Vt(e) + "\"]", a = i;
			switch (r) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": a = Pf(e);
			}
			if (!mf.has(a) && (e = f({
				rel: "modulepreload",
				href: e
			}, t), mf.set(a, e), n.querySelector(i) === null)) {
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (n.querySelector(Ff(a))) return;
				}
				r = n.createElement("link"), Pd(r, "link", e), St(r), n.head.appendChild(r);
			}
		}
	}
	function Ef(e, t, n) {
		_f.S(e, t, n);
		var r = bf;
		if (r && e) {
			var i = xt(r).hoistableStyles, a = Af(e);
			t ||= "default";
			var o = i.get(a);
			if (!o) {
				var s = {
					loading: 0,
					preload: null
				};
				if (o = r.querySelector(jf(a))) s.loading = 5;
				else {
					e = f({
						rel: "stylesheet",
						href: e,
						"data-precedence": t
					}, n), (n = mf.get(a)) && Rf(e, n);
					var c = o = r.createElement("link");
					St(c), Pd(c, "link", e), c._p = new Promise(function(e, t) {
						c.onload = e, c.onerror = t;
					}), c.addEventListener("load", function() {
						s.loading |= 1;
					}), c.addEventListener("error", function() {
						s.loading |= 2;
					}), s.loading |= 4, Lf(o, t, r);
				}
				o = {
					type: "stylesheet",
					instance: o,
					count: 1,
					state: s
				}, i.set(a, o);
			}
		}
	}
	function Df(e, t) {
		_f.X(e, t);
		var n = bf;
		if (n && e) {
			var r = xt(n).hoistableScripts, i = Pf(e), a = r.get(i);
			a || (a = n.querySelector(Ff(i)), a || (e = f({
				src: e,
				async: !0
			}, t), (t = mf.get(i)) && zf(e, t), a = n.createElement("script"), St(a), Pd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Of(e, t) {
		_f.M(e, t);
		var n = bf;
		if (n && e) {
			var r = xt(n).hoistableScripts, i = Pf(e), a = r.get(i);
			a || (a = n.querySelector(Ff(i)), a || (e = f({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = mf.get(i)) && zf(e, t), a = n.createElement("script"), St(a), Pd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function kf(e, t, n, r) {
		var a = (a = de.current) ? gf(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (t = Af(n.href), n = xt(a).hoistableStyles, r = n.get(t), r || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = Af(n.href);
					var o = xt(a).hoistableStyles, s = o.get(e);
					if (s || (a = a.ownerDocument || a, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = a.querySelector(jf(e))) && !o._p && (s.instance = o, s.state.loading = 5), mf.has(e) || (n = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, mf.set(e, n), o || Nf(a, e, n, s.state))), t && r === null) throw Error(i(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(i(529, ""));
				return null;
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Pf(n), n = xt(a).hoistableScripts, r = n.get(t), r || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(i(444, e));
		}
	}
	function Af(e) {
		return "href=\"" + Vt(e) + "\"";
	}
	function jf(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function Mf(e) {
		return f({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function Nf(e, t, n, r) {
		e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]") ? r.loading = 1 : (t = e.createElement("link"), r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		}), Pd(t, "link", n), St(t), e.head.appendChild(t));
	}
	function Pf(e) {
		return "[src=\"" + Vt(e) + "\"]";
	}
	function Ff(e) {
		return "script[async]" + e;
	}
	function If(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + Vt(n.href) + "\"]");
				if (r) return t.instance = r, St(r), r;
				var a = f({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), St(r), Pd(r, "style", a), Lf(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Af(n.href);
				var o = e.querySelector(jf(a));
				if (o) return t.state.loading |= 4, t.instance = o, St(o), o;
				r = Mf(n), (a = mf.get(a)) && Rf(r, a), o = (e.ownerDocument || e).createElement("link"), St(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), Pd(o, "link", r), t.state.loading |= 4, Lf(o, n.precedence, e), t.instance = o;
			case "script": return o = Pf(n.src), (a = e.querySelector(Ff(o))) ? (t.instance = a, St(a), a) : (r = n, (a = mf.get(o)) && (r = f({}, n), zf(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), St(a), Pd(a, "link", r), e.head.appendChild(a), t.instance = a);
			case "void": return null;
			default: throw Error(i(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, Lf(r, n.precedence, e));
		return t.instance;
	}
	function Lf(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n, t.insertBefore(e, t.firstChild));
	}
	function Rf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function zf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var Bf = null;
	function Vf(e, t, n) {
		if (Bf === null) {
			var r = /* @__PURE__ */ new Map(), i = Bf = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = Bf, r = i.get(n), r || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[gt] || a[lt] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function Hf(e, t, n) {
		e = e.ownerDocument || e, e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function Uf(e, t, n) {
		if (n === 1 || t.itemProp != null) return !1;
		switch (e) {
			case "meta":
			case "title": return !0;
			case "style":
				if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
				return !0;
			case "link":
				if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
				switch (t.rel) {
					case "stylesheet": return e = t.disabled, typeof t.precedence == "string" && e == null;
					default: return !0;
				}
			case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
		}
		return !1;
	}
	function Wf(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function Gf(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = Af(r.href), a = t.querySelector(jf(i));
				if (a) {
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = Jf.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, St(a);
					return;
				}
				a = t.ownerDocument || t, r = Mf(r), (i = mf.get(i)) && Rf(r, i), a = a.createElement("link"), St(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), Pd(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = Jf.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var Kf = 0;
	function qf(e, t) {
		return e.stylesheets && e.count === 0 && Xf(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
			var r = setTimeout(function() {
				if (e.stylesheets && Xf(e, e.stylesheets), e.unsuspend) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, 6e4 + t);
			0 < e.imgBytes && Kf === 0 && (Kf = 62500 * Ld());
			var i = setTimeout(function() {
				if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && Xf(e, e.stylesheets), e.unsuspend)) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, (e.imgBytes > Kf ? 50 : 800) + t);
			return e.unsuspend = n, function() {
				e.unsuspend = null, clearTimeout(r), clearTimeout(i);
			};
		} : null;
	}
	function Jf() {
		if (this.count--, this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
			if (this.stylesheets) Xf(this, this.stylesheets);
			else if (this.unsuspend) {
				var e = this.unsuspend;
				this.unsuspend = null, e();
			}
		}
	}
	var Yf = null;
	function Xf(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, Yf = /* @__PURE__ */ new Map(), t.forEach(Zf, e), Yf = null, Jf.call(e));
	}
	function Zf(e, t) {
		if (!(t.state.loading & 4)) {
			var n = Yf.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), Yf.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), a = n.get(o) || r, a === r && n.set(null, i), n.set(o, i), this.count++, r = Jf.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e, e.insertBefore(i, e.firstChild)), t.state.loading |= 4;
		}
	}
	var Qf = {
		$$typeof: b,
		Provider: null,
		Consumer: null,
		_currentValue: k,
		_currentValue2: k,
		_threadCount: 0
	};
	function $f(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = et(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = et(0), this.hiddenUpdates = et(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function ep(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new $f(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = di(3, null, null, t), e.current = a, a.stateNode = e, t = la(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, Va(a), e;
	}
	function tp(e) {
		return e ? (e = li, e) : li;
	}
	function np(e, t, n, r, i, a) {
		i = tp(i), r.context === null ? r.context = i : r.pendingContext = i, r = Ua(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = Wa(e, r, t), n !== null && (hu(n, e, t), Ga(n, e, t));
	}
	function rp(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function ip(e, t) {
		rp(e, t), (e = e.alternate) && rp(e, t);
	}
	function ap(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = oi(e, 67108864);
			t !== null && hu(t, e, 67108864), ip(e, 67108864);
		}
	}
	function op(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = pu();
			t = it(t);
			var n = oi(e, t);
			n !== null && hu(n, e, t), ip(e, t);
		}
	}
	var sp = !0;
	function cp(e, t, n, r) {
		var i = D.T;
		D.T = null;
		var a = O.p;
		try {
			O.p = 2, up(e, t, n, r);
		} finally {
			O.p = a, D.T = i;
		}
	}
	function lp(e, t, n, r) {
		var i = D.T;
		D.T = null;
		var a = O.p;
		try {
			O.p = 8, up(e, t, n, r);
		} finally {
			O.p = a, D.T = i;
		}
	}
	function up(e, t, n, r) {
		if (sp) {
			var i = dp(r);
			if (i === null) wd(e, t, r, fp, n), Cp(e, r);
			else if (Tp(i, e, t, n, r)) r.stopPropagation();
			else if (Cp(e, r), t & 4 && -1 < Sp.indexOf(e)) {
				for (; i !== null;) {
					var a = yt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = Ke(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - ze(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									rd(a), !(K & 6) && (tu = M() + 500, id(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = oi(a, 2), s !== null && hu(s, a, 2), bu(), ip(a, 2);
					}
					if (a = dp(r), a === null && wd(e, t, r, fp, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else wd(e, t, r, null, n);
		}
	}
	function dp(e) {
		return e = an(e), pp(e);
	}
	var fp = null;
	function pp(e) {
		if (fp = null, e = vt(e), e !== null) {
			var t = o(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if (e = s(t), e !== null) return e;
					e = null;
				} else if (n === 31) {
					if (e = c(t), e !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return fp = e, null;
	}
	function mp(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "resize":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (ke()) {
				case Ae: return 2;
				case je: return 8;
				case Me:
				case Ne: return 32;
				case Pe: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hp = !1, gp = null, _p = null, vp = null, yp = /* @__PURE__ */ new Map(), bp = /* @__PURE__ */ new Map(), xp = [], Sp = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function Cp(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				gp = null;
				break;
			case "dragenter":
			case "dragleave":
				_p = null;
				break;
			case "mouseover":
			case "mouseout":
				vp = null;
				break;
			case "pointerover":
			case "pointerout":
				yp.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": bp.delete(t.pointerId);
		}
	}
	function wp(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = yt(t), t !== null && ap(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function Tp(e, t, n, r, i) {
		switch (t) {
			case "focusin": return gp = wp(gp, e, t, n, r, i), !0;
			case "dragenter": return _p = wp(_p, e, t, n, r, i), !0;
			case "mouseover": return vp = wp(vp, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return yp.set(a, wp(yp.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, bp.set(a, wp(bp.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function Ep(e) {
		var t = vt(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, st(e.priority, function() {
							op(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, st(e.priority, function() {
							op(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function Dp(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = dp(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				rn = r, n.target.dispatchEvent(r), rn = null;
			} else return t = yt(n), t !== null && ap(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function Op(e, t, n) {
		Dp(e) && n.delete(t);
	}
	function kp() {
		hp = !1, gp !== null && Dp(gp) && (gp = null), _p !== null && Dp(_p) && (_p = null), vp !== null && Dp(vp) && (vp = null), yp.forEach(Op), bp.forEach(Op);
	}
	function Ap(e, n) {
		e.blockedOn === n && (e.blockedOn = null, hp || (hp = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, kp)));
	}
	var jp = null;
	function Mp(e) {
		jp !== e && (jp = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			jp === e && (jp = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (pp(r || n) === null) continue;
					break;
				}
				var a = yt(n);
				a !== null && (e.splice(t, 3), t -= 3, ws(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function Np(e) {
		function t(t) {
			return Ap(t, e);
		}
		gp !== null && Ap(gp, e), _p !== null && Ap(_p, e), vp !== null && Ap(vp, e), yp.forEach(t), bp.forEach(t);
		for (var n = 0; n < xp.length; n++) {
			var r = xp[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < xp.length && (n = xp[0], n.blockedOn === null);) Ep(n), n.blockedOn === null && xp.shift();
		if (n = (e.ownerDocument || e).$$reactFormReplay, n != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[ut] || null;
			if (typeof a == "function") o || Mp(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[ut] || null) s = o.formAction;
					else if (pp(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), Mp(n);
			}
		}
	}
	function Pp() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function Fp(e) {
		this._internalRoot = e;
	}
	Ip.prototype.render = Fp.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(i(409));
		var n = t.current;
		np(n, pu(), e, t, null, null);
	}, Ip.prototype.unmount = Fp.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			np(e.current, 2, null, e, null, null), bu(), t[dt] = null;
		}
	};
	function Ip(e) {
		this._internalRoot = e;
	}
	Ip.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = ot();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < xp.length && t !== 0 && t < xp[n].priority; n++);
			xp.splice(n, 0, e), n === 0 && Ep(e);
		}
	};
	var Lp = n.version;
	if (Lp !== "19.2.8") throw Error(i(527, Lp, "19.2.8"));
	O.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = u(t), e = e === null ? null : d(e), e = e === null ? null : e.stateNode, e;
	};
	var Rp = {
		bundleType: 0,
		version: "19.2.8",
		rendererPackageName: "react-dom",
		currentDispatcherRef: D,
		reconcilerVersion: "19.2.8"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var zp = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!zp.isDisabled && zp.supportsFiber) try {
			Le = zp.inject(Rp), N = zp;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = qs, s = Js, c = Ys;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = ep(e, 1, !1, null, null, n, r, null, o, s, c, Pp), e[dt] = t.current, Sd(e), new Fp(t);
	};
})), $e = /* @__PURE__ */ je(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = Qe();
})), et = /* @__PURE__ */ je(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.fragment");
	function r(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = n, e.jsx = r, e.jsxs = r;
})), tt = /* @__PURE__ */ je(((e, t) => {
	t.exports = et();
})), nt = $e(), P = Ye(), rt = Ze(), F = tt(), it = [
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
function at({ value: e, compact: t = !1, onChange: n, "aria-label": r = "Color" }) {
	let [i, a] = (0, P.useState)(!1), [o, s] = (0, P.useState)(e), [c, l] = (0, P.useState)({
		top: 0,
		left: 0
	}), u = (0, P.useRef)(null), d = (0, P.useRef)(null), f = (0, P.useRef)(null), p = (0, P.useRef)(""), m = (0, P.useId)(), h = /^#[0-9a-f]{6}$/i.test(o);
	(0, P.useEffect)(() => {
		s(e);
	}, [e]), (0, P.useEffect)(() => {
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
	return /* @__PURE__ */ (0, F.jsxs)("span", {
		className: `color-control${t ? " is-compact" : ""}`,
		children: [/* @__PURE__ */ (0, F.jsxs)("button", {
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
			children: [/* @__PURE__ */ (0, F.jsx)("span", {
				className: "color-chip",
				style: { background: e }
			}), /* @__PURE__ */ (0, F.jsx)("span", {
				className: "color-value",
				children: e.toUpperCase()
			})]
		}), i && (0, rt.createPortal)(/* @__PURE__ */ (0, F.jsxs)("div", {
			ref: d,
			id: m,
			role: "dialog",
			"aria-label": `${r} picker`,
			className: "retki-color-popover",
			style: c,
			children: [
				/* @__PURE__ */ (0, F.jsxs)("div", {
					className: "color-popover-heading",
					children: [/* @__PURE__ */ (0, F.jsx)("span", { children: r }), /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						"aria-label": "Close color picker",
						onClick: () => {
							a(!1), u.current?.focus();
						},
						children: "×"
					})]
				}),
				/* @__PURE__ */ (0, F.jsx)("div", {
					className: "color-palette",
					"aria-label": "Preset colors",
					children: it.map((t) => /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						"aria-label": `Use ${t}`,
						"aria-pressed": e.toLowerCase() === t,
						style: { background: t },
						onClick: () => {
							n(t, p.current), a(!1), u.current?.focus({ preventScroll: !0 });
						}
					}, t))
				}),
				/* @__PURE__ */ (0, F.jsxs)("div", {
					className: "color-custom-row",
					children: [/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Hex color", /* @__PURE__ */ (0, F.jsx)("input", {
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
					})] }), /* @__PURE__ */ (0, F.jsxs)("label", {
						className: "color-native",
						title: "Choose a custom color",
						children: [/* @__PURE__ */ (0, F.jsx)("span", { children: "Custom" }), /* @__PURE__ */ (0, F.jsx)("input", {
							type: "color",
							"aria-label": "Custom color",
							value: e,
							onChange: (e) => n(e.target.value, p.current)
						})]
					})]
				}),
				!h && /* @__PURE__ */ (0, F.jsx)("small", {
					role: "status",
					children: "Enter a six-digit hex color, such as #285b4d."
				})
			]
		}), document.body)]
	});
}
//#endregion
//#region web/mapper/upstream/editor/DeleteButton.tsx
function ot({ label: e, ...t }) {
	return /* @__PURE__ */ (0, F.jsx)("button", {
		...t,
		type: "button",
		className: "delete-icon-button",
		"aria-label": e,
		title: t.title ?? e,
		children: /* @__PURE__ */ (0, F.jsx)("svg", {
			width: "18",
			height: "18",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, F.jsx)("path", { d: "M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" })
		})
	});
}
//#endregion
//#region web/mapper/upstream/editor/AnnotationTypesEditor.tsx
function st({ editor: e, route: t }) {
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
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "Section types" }), /* @__PURE__ */ (0, F.jsxs)("section", {
			className: "control-body",
			"aria-label": "Section types",
			children: [
				/* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Edit section names and colors here. Choose a type when adding a section in the elevation profile."
				}),
				t.annotationTypes.map((t) => {
					let n = r.has(t.id);
					return /* @__PURE__ */ (0, F.jsxs)("div", {
						className: "annotation-type-row",
						children: [
							/* @__PURE__ */ (0, F.jsx)("input", {
								"aria-label": `${t.label} section type name`,
								defaultValue: t.label,
								onBlur: (n) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									label: n.target.value
								})
							}, `${t.id}:${t.label}`),
							/* @__PURE__ */ (0, F.jsx)(at, {
								compact: !0,
								"aria-label": `${t.label} color`,
								value: t.color,
								onChange: (n, r) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									color: n
								}, { historyGroup: r })
							}),
							/* @__PURE__ */ (0, F.jsx)(ot, {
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
				/* @__PURE__ */ (0, F.jsx)("button", {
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
function ct({ editor: e, route: t, section: n, scope: r, onScopeChange: i, onClose: a }) {
	let o = t.variants?.filter((e) => e.id === t.activeVariantId ? t.sections.some((e) => e.id === n.id) : e.sections?.some((e) => e.id === n.id)).map((e) => e.id) ?? [], s = t.annotationTypes.find((e) => e.id === n.annotationTypeId);
	return /* @__PURE__ */ (0, F.jsxs)("section", {
		className: "control-card",
		"aria-labelledby": "section-editor-heading",
		children: [
			/* @__PURE__ */ (0, F.jsx)("h3", {
				id: "section-editor-heading",
				children: "Selected section"
			}),
			o.length > 1 && /* @__PURE__ */ (0, F.jsxs)("label", { children: ["Apply edits to", /* @__PURE__ */ (0, F.jsxs)("select", {
				value: r,
				onChange: (e) => i(e.target.value),
				children: [/* @__PURE__ */ (0, F.jsx)("option", {
					value: "active",
					children: "This route only"
				}), /* @__PURE__ */ (0, F.jsx)("option", {
					value: "linked",
					children: "All routes using this section"
				})]
			})] }),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, F.jsxs)("fieldset", {
				className: "section-route-scope",
				children: [/* @__PURE__ */ (0, F.jsx)("legend", { children: "Applies to routes" }), t.variants?.map((r) => {
					let i = o.includes(r.id);
					return /* @__PURE__ */ (0, F.jsxs)("label", { children: [
						/* @__PURE__ */ (0, F.jsx)("input", {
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
						/* @__PURE__ */ (0, F.jsx)("span", {
							className: "variant-swatch",
							style: { background: r.color ?? "#64748b" }
						}),
						r.name
					] }, r.id);
				})]
			}),
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section name", /* @__PURE__ */ (0, F.jsx)("input", {
				defaultValue: n.name ?? "",
				onBlur: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					name: t.target.value.trim() || null
				})
			}, `${n.id}:${n.name}`)] }),
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, F.jsxs)("select", {
				value: n.annotationTypeId ?? "",
				onChange: (t) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					annotationTypeId: t.target.value || null
				}),
				children: [/* @__PURE__ */ (0, F.jsx)("option", {
					value: "",
					children: "No type"
				}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
					value: e.id,
					children: e.label
				}, e.id))]
			})] }),
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section color", /* @__PURE__ */ (0, F.jsx)(at, {
				"aria-label": "Section color",
				value: n.style?.color ?? s?.color ?? t.style.color ?? "#2563eb",
				onChange: (t, i) => e.execute({
					type: "section.update",
					sectionId: n.id,
					applyTo: r,
					style: { color: t }
				}, { historyGroup: i })
			})] }),
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section width", /* @__PURE__ */ (0, F.jsx)("input", {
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
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section opacity", /* @__PURE__ */ (0, F.jsx)("input", {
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
			/* @__PURE__ */ (0, F.jsx)(ot, {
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
function lt({ document: e, editor: t, selectedId: n, onSelect: r, onAdd: i, onClose: a }) {
	let o = (0, P.useRef)(null), [s, c] = (0, P.useState)("active"), l = e.sections.find((e) => e.id === n), u = ke(e);
	(0, P.useEffect)(() => (o.current?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Manage sections\"]")?.focus();
		});
	}), []), (0, P.useEffect)(() => c("active"), [n]), (0, P.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && !window.document.querySelector(".retki-color-popover") && (e.preventDefault(), a());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [a]);
	let d = (e) => e === void 0 ? "?" : String(Number((e * u / 1e3).toFixed(2)));
	return /* @__PURE__ */ (0, F.jsxs)("section", {
		className: "retki-climb-inspector retki-section-manager",
		"aria-label": "Route sections",
		children: [
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, F.jsxs)("span", { children: ["Sections ", /* @__PURE__ */ (0, F.jsx)("small", { children: e.sections.length })] }), /* @__PURE__ */ (0, F.jsx)("button", {
					ref: o,
					type: "button",
					"aria-label": "Close sections",
					onClick: a,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, F.jsx)("p", { children: "Select a section to edit its details. Add sections by selecting a distance range in the elevation profile." }),
			/* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				className: "retki-section-add",
				disabled: u < 1,
				onClick: i,
				children: "Add section from profile"
			}),
			e.sections.length === 0 ? /* @__PURE__ */ (0, F.jsx)("p", { children: "No sections yet." }) : /* @__PURE__ */ (0, F.jsx)("ol", {
				"aria-label": "Saved sections",
				children: e.sections.map((t, i) => /* @__PURE__ */ (0, F.jsx)("li", { children: /* @__PURE__ */ (0, F.jsxs)("button", {
					type: "button",
					"aria-pressed": t.id === n,
					onClick: () => r(t.id),
					children: [/* @__PURE__ */ (0, F.jsxs)("span", { children: [t.name || `Section ${i + 1}`, /* @__PURE__ */ (0, F.jsx)("small", { children: e.annotationTypes.find((e) => e.id === t.annotationTypeId)?.label || "No type" })] }), /* @__PURE__ */ (0, F.jsxs)("span", { children: [
						d(ge(e, t.start)),
						"–",
						d(ge(e, t.end)),
						" km"
					] })]
				}) }, t.id))
			}),
			l && /* @__PURE__ */ (0, F.jsx)(ct, {
				editor: t,
				route: e,
				section: l,
				scope: s,
				onScopeChange: c,
				onClose: () => r(void 0)
			}, l.id),
			/* @__PURE__ */ (0, F.jsx)(st, {
				editor: t,
				route: e
			})
		]
	});
}
//#endregion
//#region web/mapper/DraftRecoveryPrompt.tsx
function ut({ name: e, error: t, onChoose: n, stale: r = !1 }) {
	let i = (0, P.useRef)(null);
	return (0, P.useEffect)(() => {
		let e = i.current;
		return e?.showModal(), () => e?.close();
	}, []), /* @__PURE__ */ (0, F.jsxs)("dialog", {
		ref: i,
		className: "retki-draft-recovery",
		"aria-labelledby": "draft-recovery-title",
		"aria-describedby": "draft-recovery-description",
		onCancel: (e) => e.preventDefault(),
		children: [
			/* @__PURE__ */ (0, F.jsx)("h2", {
				id: "draft-recovery-title",
				children: r ? "Saved route has changed" : "Unfinished route found"
			}),
			/* @__PURE__ */ (0, F.jsx)("p", {
				id: "draft-recovery-description",
				children: r ? "There are local edits based on an older saved version. Restore them to export or save as a new route; the latest saved route will stay untouched." : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
					"You have an unfinished route on this device",
					e && e !== "Untitled route" ? `: ${e}` : "",
					". Restore it, or discard the draft and start with an empty map."
				] })
			}),
			t && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: t
			}),
			/* @__PURE__ */ (0, F.jsxs)("div", { children: [/* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				autoFocus: !0,
				onClick: () => n(!0),
				children: "Restore draft"
			}), /* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				onClick: () => n(!1),
				children: r ? "Use latest saved route" : "Start fresh"
			})] })
		]
	});
}
//#endregion
//#region web/mapper/ProfileSectionEditor.tsx
var dt = (e) => String(Number((e / 1e3).toFixed(3)));
function ft(e) {
	return e.segments.reduce((e, t) => e + Oe(t.geometry), 0);
}
function pt({ analysis: e, document: t, editor: n, range: r, getMap: i, onRangeChange: a, onClose: s, onAdded: c, purpose: l = "section", circuitId: u, pickingCircuit: d = !1, circuitPickError: f = "", onPickCircuit: p }) {
	(0, P.useEffect)(() => (l !== "circuit" && window.document.querySelector(".retki-range-editor input")?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Select section\"]")?.focus();
		});
	}), []);
	let m = ft(t), [h, g] = (0, P.useState)(dt(r[0] * m)), [_, v] = (0, P.useState)(dt(r[1] * m)), [y, b] = (0, P.useState)(t.annotationTypes[0]?.id ?? ""), x = S(t).find((e) => e.id === u), [w, T] = (0, P.useState)(x?.name || ""), [ee, te] = (0, P.useState)(String(x?.laps || 2)), [ne, re] = (0, P.useState)("");
	(0, P.useEffect)(() => {
		g(dt(r[0] * m)), v(dt(r[1] * m)), re("");
	}, [r, m]);
	let ie = Number(h) * 1e3, E = Number(_) * 1e3, ae = h.trim() !== "" && _.trim() !== "" && Number.isFinite(ie) && Number.isFinite(E) && ie >= 0 && E > ie && E <= m + .5 && E - ie >= 1, D = ae ? e?.range(ie, Math.min(E, m)) : null, O = ae ? j(t, ie / m) : void 0, k = ae ? j(t, Math.min(E, m) / m) : void 0;
	(0, P.useEffect)(() => {
		a(ae && !d ? ie / m : null, ae && !d ? Math.min(E, m) / m : null);
	}, [
		h,
		_,
		m,
		ae,
		d
	]), (0, P.useEffect)(() => {
		let e = i();
		if (!e) return;
		let n = [];
		if (O && k && !d) {
			let e = t.segments.findIndex((e) => e.id === O.segmentId), r = t.segments.findIndex((e) => e.id === k.segmentId);
			for (let i = e; i <= r; i++) {
				let a = Te(t.segments[i].geometry, i === e ? O.offset : 0, i === r ? k.offset : 1);
				for (let e of a.coordinates) n.push([e.longitude, e.latitude]);
			}
		}
		let r = o(e, "retki-profile-selection");
		return r.show(n, "#0f766e"), () => r.destroy();
	}, [
		t.segments,
		h,
		_,
		d
	]), (0, P.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && (e.preventDefault(), s());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [s]);
	let oe = /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsxs)("label", { children: ["From (km)", /* @__PURE__ */ (0, F.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: h,
		onChange: (e) => {
			g(e.target.value), re("");
		},
		onBlur: () => {
			h.trim() !== "" && Number.isFinite(ie) && g(dt(ie));
		}
	})] }), /* @__PURE__ */ (0, F.jsxs)("label", { children: ["To (km)", /* @__PURE__ */ (0, F.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: _,
		onChange: (e) => {
			v(e.target.value), re("");
		},
		onBlur: () => {
			_.trim() !== "" && Number.isFinite(E) && v(dt(E));
		}
	})] })] });
	return /* @__PURE__ */ (0, F.jsxs)("form", {
		className: "retki-range-editor",
		"aria-label": l === "circuit" ? "Circuit range editor" : "Elevation section editor",
		onSubmit: (e) => {
			if (e.preventDefault(), !ae || !O || !k) re(`Choose at least 1 metre, within 0–${dt(m)} km.`);
			else if (l === "circuit") {
				let e = {
					id: u || crypto.randomUUID(),
					name: w.trim() || x?.name || `Circuit ${S(t).length + 1}`,
					start: O,
					end: k,
					laps: Number(ee)
				}, r = u ? S(t).map((t) => t.id === u ? e : t) : [...S(t), e];
				try {
					de({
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
					re(e.message);
					return;
				}
				C(n, t, r), c();
			} else y && !t.annotationTypes.some((e) => e.id === y) ? re("Choose an available section type.") : (n.execute({
				type: "section.addRange",
				start: O,
				end: k,
				annotationTypeId: y || void 0,
				name: w.trim() || t.annotationTypes.find((e) => e.id === y)?.label || "Route section"
			}), c());
		},
		children: [
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, F.jsx)("span", { children: l === "circuit" ? "Repeat a circuit" : "Add a route section" }), /* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					"aria-label": "Cancel section selection",
					onClick: s,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, F.jsx)("p", { children: l === "circuit" ? d ? "Click the point where your route enters and leaves the loop. We’ll select the lap for you." : "The highlighted loop is one lap. Choose the total number of laps; the ride to and from the loop happens once." : "Drag across the elevation profile or enter a distance range." }),
			l === "circuit" && /* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				"aria-pressed": d,
				onClick: p,
				children: d ? "Waiting for a map click…" : "Choose a different loop on map"
			}),
			f && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: f
			}),
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-range-fields",
				children: [
					l !== "circuit" && oe,
					l === "circuit" ? /* @__PURE__ */ (0, F.jsxs)("label", { children: ["Circuit total laps", /* @__PURE__ */ (0, F.jsx)("input", {
						"aria-label": "Circuit total laps",
						type: "number",
						min: "2",
						max: "50",
						value: ee,
						onChange: (e) => te(e.target.value)
					})] }) : /* @__PURE__ */ (0, F.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, F.jsxs)("select", {
						value: y,
						onChange: (e) => b(e.target.value),
						children: [/* @__PURE__ */ (0, F.jsx)("option", {
							value: "",
							children: "No type"
						}), t.annotationTypes.map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Name (optional)", /* @__PURE__ */ (0, F.jsx)("input", {
						value: w,
						maxLength: l === "circuit" ? 80 : 120,
						onChange: (e) => T(e.target.value)
					})] })
				]
			}),
			l === "circuit" && !d && /* @__PURE__ */ (0, F.jsxs)("details", {
				className: "retki-circuit-adjust",
				children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "Adjust lap distances" }), /* @__PURE__ */ (0, F.jsx)("div", {
					className: "retki-range-fields",
					children: oe
				})]
			}),
			ae && !d && /* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-range-stats",
				"aria-label": "Selected range statistics",
				children: [/* @__PURE__ */ (0, F.jsxs)("span", { children: [
					String(Number(((E - ie) / 1e3).toFixed(3))),
					" km ",
					/* @__PURE__ */ (0, F.jsx)("small", { children: l === "circuit" ? "One lap" : "Distance" })
				] }), D ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
					/* @__PURE__ */ (0, F.jsxs)("span", { children: [
						"↑ ",
						Math.round(D.ascentM),
						" m ",
						/* @__PURE__ */ (0, F.jsx)("small", { children: "Ascent" })
					] }),
					/* @__PURE__ */ (0, F.jsxs)("span", { children: [
						"↓ ",
						Math.round(D.descentM),
						" m ",
						/* @__PURE__ */ (0, F.jsx)("small", { children: "Descent" })
					] }),
					/* @__PURE__ */ (0, F.jsxs)("span", { children: [
						D.grade >= 0 ? "+" : "",
						D.grade.toFixed(1),
						"% ",
						/* @__PURE__ */ (0, F.jsx)("small", { children: "Average grade" })
					] })
				] }) : /* @__PURE__ */ (0, F.jsx)("span", {
					className: "retki-range-no-height",
					children: "Elevation unavailable for this range."
				})]
			}),
			ne && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: ne
			}),
			/* @__PURE__ */ (0, F.jsx)("button", {
				className: "retki-range-add",
				type: "submit",
				disabled: l === "circuit" && d,
				children: l === "circuit" ? u ? "Update circuit" : "Add circuit" : "Add section"
			})
		]
	});
}
//#endregion
//#region web/mapper/ElevationInspector.tsx
function mt({ analysis: e, kind: t, getMap: n, onInspect: r, onClose: i, showRanges: a, onToggleMapRanges: s }) {
	let c = e[t], l = t === "climbs" ? "Climbs" : "Descents", u = t === "climbs" ? "Climb" : "Descent", d = (0, P.useRef)(null), [f, m] = (0, P.useState)(!1);
	(0, P.useEffect)(() => {
		if (d.current) return p(d.current, ".retki-range-heading", () => n()?.getContainer().getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight - 120));
	}, []);
	let [h, g] = (0, P.useState)(null);
	return (0, P.useEffect)(() => (document.querySelector(`[aria-label="Close ${t}"]`)?.focus(), () => {
		requestAnimationFrame(() => {
			document.activeElement === document.body && document.querySelector(`[aria-label="Inspect ${t}"]`)?.focus();
		});
	}), [t]), (0, P.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), i());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [i]), (0, P.useEffect)(() => {
		let r = n(), i = h === null ? void 0 : c[h];
		if (!r || !i) return;
		let a = o(r, `retki-${t}-selection`);
		return a.show(ne(e, i.startM, i.endM), t === "climbs" ? "#ea580c" : "#2563eb"), () => a.destroy();
	}, [
		e,
		h,
		t
	]), /* @__PURE__ */ (0, F.jsxs)("section", {
		ref: d,
		"data-minimized": f,
		className: "retki-climb-inspector",
		"aria-label": `Route ${t}`,
		children: [/* @__PURE__ */ (0, F.jsxs)("div", {
			className: "retki-range-heading",
			tabIndex: 0,
			"aria-label": `Move ${t} panel with arrow keys`,
			children: [
				/* @__PURE__ */ (0, F.jsxs)("span", { children: [
					l,
					" ",
					/* @__PURE__ */ (0, F.jsx)("small", { children: c.length })
				] }),
				/* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					"aria-label": f ? `Expand ${t}` : `Minimize ${t}`,
					"aria-expanded": !f,
					onClick: () => m(!f),
					children: f ? "＋" : "−"
				}),
				/* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					"aria-label": `Close ${t}`,
					onClick: i,
					children: "×"
				})
			]
		}), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "retki-climb-body",
			hidden: f,
			children: [
				/* @__PURE__ */ (0, F.jsxs)("label", {
					className: "retki-climb-toggle",
					children: [/* @__PURE__ */ (0, F.jsx)("input", {
						type: "checkbox",
						checked: a,
						onChange: s
					}), `Show ${t} on map`]
				}),
				c.length === 0 ? /* @__PURE__ */ (0, F.jsx)("p", { children: `No ${t} meet these minimums.` }) : /* @__PURE__ */ (0, F.jsx)("ol", { children: c.slice(0, 20).map((e, n) => /* @__PURE__ */ (0, F.jsx)("li", { children: /* @__PURE__ */ (0, F.jsxs)("button", {
					type: "button",
					"aria-pressed": h === n,
					onClick: () => {
						g(n), r(e.startM, e.endM);
					},
					children: [/* @__PURE__ */ (0, F.jsxs)("span", { children: [
						u,
						" ",
						n + 1,
						/* @__PURE__ */ (0, F.jsxs)("small", { children: [
							Number((e.startM / 1e3).toFixed(1)),
							"–",
							Number((e.endM / 1e3).toFixed(1)),
							" km"
						] })
					] }), /* @__PURE__ */ (0, F.jsxs)("span", { children: [
						Number((e.distanceM / 1e3).toFixed(2)),
						" km · ",
						Math.round(t === "climbs" ? e.gainM : e.lossM),
						" m ",
						t === "climbs" ? "rise" : "drop",
						/* @__PURE__ */ (0, F.jsxs)("small", { children: [
							Number(e.grade.toFixed(1)),
							"% average · ~",
							Number(e.maxGrade.toFixed(1)),
							"% ",
							t === "climbs" ? "max" : "steepest"
						] })
					] })]
				}) }, n)) }),
				c.length > 20 && /* @__PURE__ */ (0, F.jsx)("p", { children: `Showing the first 20 ${t}.` })
			]
		})]
	});
}
//#endregion
//#region web/mapper/routing-activity.ts
var ht = 0, gt = /* @__PURE__ */ new Set(), _t = () => gt.forEach((e) => e());
async function vt(e) {
	ht++, _t();
	try {
		return await e;
	} finally {
		ht--, _t();
	}
}
var yt = (e) => (gt.add(e), () => {
	gt.delete(e);
});
function bt(e = 150) {
	let t = (0, P.useSyncExternalStore)(yt, () => ht > 0, () => !1), [n, r] = (0, P.useState)(!1);
	return (0, P.useEffect)(() => {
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
var xt = {
	undo: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "M4 9h10a6 6 0 0 1 0 12h-3" })] }),
	redo: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "m15 14 5-5-5-5" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "M20 9H10a6 6 0 0 0 0 12h3" })] }),
	reverse: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M7 4 3 8l4 4" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M3 8h14" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "m17 20 4-4-4-4" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M21 16H7" })
	] }),
	loop: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M17 2l4 4-4 4" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M3 11V9a3 3 0 0 1 3-3h15" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "m7 22-4-4 4-4" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M21 13v2a3 3 0 0 1-3 3H3" })
	] }),
	fit: /* @__PURE__ */ (0, F.jsx)(F.Fragment, { children: /* @__PURE__ */ (0, F.jsx)("path", { d: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" }) }),
	points: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		/* @__PURE__ */ (0, F.jsx)("circle", {
			cx: "6",
			cy: "17",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, F.jsx)("circle", {
			cx: "18",
			cy: "7",
			r: "2.5"
		}),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M8 15.5 16 8.5" })
	] }),
	clear: /* @__PURE__ */ (0, F.jsx)(F.Fragment, { children: /* @__PURE__ */ (0, F.jsx)("path", { d: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" }) }),
	layers: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "m12 3 9 5-9 5-9-5 9-5Z" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "m3 13 9 5 9-5" })] })
};
function St({ name: e }) {
	return /* @__PURE__ */ (0, F.jsx)("svg", {
		className: "retki-tool-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: xt[e]
	});
}
function Ct({ icon: e, label: t, onClick: n, disabled: r, pressed: i, danger: a }) {
	return /* @__PURE__ */ (0, F.jsx)("button", {
		type: "button",
		className: a ? "retki-tool retki-tool--danger" : "retki-tool",
		"aria-label": t,
		title: t,
		disabled: r,
		"aria-pressed": i,
		onClick: n,
		children: /* @__PURE__ */ (0, F.jsx)(St, { name: e })
	});
}
function wt({ route: e, editor: t, distanceKm: n, climbingM: r, pointsVisible: i, onTogglePoints: a, onToggleLoop: o, onClear: s, onFit: c, mapSettings: l }) {
	let u = (0, P.useRef)(null), [d, f] = (0, P.useState)(!1), [p, m] = (0, P.useState)(!1), h = !!e.geometryLocked, g = e.segments.length > 0, _ = bt();
	return (0, P.useEffect)(() => {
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
	}, [d]), (0, P.useEffect)(() => {
		if (!p) return;
		let e = window.setTimeout(() => m(!1), 4e3);
		return () => window.clearTimeout(e);
	}, [p]), (0, P.useEffect)(() => {
		let e = (e) => {
			(e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "z" && (e.target?.closest("input, textarea, select, [contenteditable='true']") || (e.preventDefault(), e.shiftKey ? t.canRedo && t.redo() : t.canUndo && t.undo()));
		};
		return document.addEventListener("keydown", e), () => document.removeEventListener("keydown", e);
	}, [t]), /* @__PURE__ */ (0, F.jsxs)("div", {
		ref: u,
		className: "retki-map-tools",
		"aria-label": "Map tools",
		"data-expanded": d,
		children: [
			_ ? /* @__PURE__ */ (0, F.jsxs)("p", {
				className: "retki-map-tools__stats retki-map-tools__stats--routing",
				role: "status",
				children: [/* @__PURE__ */ (0, F.jsx)("span", {
					className: "retki-routing-spinner",
					"aria-hidden": "true"
				}), "Routing…"]
			}) : g && /* @__PURE__ */ (0, F.jsxs)("p", {
				className: "retki-map-tools__stats",
				"aria-label": "Route summary",
				children: [/* @__PURE__ */ (0, F.jsxs)("strong", { children: [n.toFixed(1), " km"] }), r != null && /* @__PURE__ */ (0, F.jsxs)("span", { children: [
					"↑ ",
					Math.round(r),
					" m"
				] })]
			}),
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-map-tools__group",
				role: "toolbar",
				"aria-label": "Route tools",
				children: [
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "undo",
						label: "Undo (⌘Z)",
						disabled: !t.canUndo,
						onClick: () => t.undo()
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "redo",
						label: "Redo (⇧⌘Z)",
						disabled: !t.canRedo,
						onClick: () => t.redo()
					}),
					/* @__PURE__ */ (0, F.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "reverse",
						label: "Reverse direction",
						disabled: h || e.waypoints.length < 2,
						onClick: () => t.execute({ type: "route.reverse" })
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "loop",
						label: e.closed ? "Open loop" : "Close loop",
						pressed: e.closed,
						disabled: h || !e.closed && e.waypoints.length < 2,
						onClick: o
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "fit",
						label: "Fit route to screen",
						disabled: e.waypoints.length === 0,
						onClick: c
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "points",
						label: i ? "Hide stops" : "Show stops",
						pressed: !i,
						onClick: a
					}),
					/* @__PURE__ */ (0, F.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, F.jsx)(Ct, {
						icon: "clear",
						danger: p,
						label: p ? "Click again to clear the route" : "Clear route",
						disabled: !Tt(e),
						onClick: () => {
							p ? (m(!1), s()) : m(!0);
						}
					})
				]
			}),
			/* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				className: "retki-tool retki-tool--menu",
				"data-tool-trigger": "map",
				"aria-label": "Map settings",
				title: "Map settings",
				"aria-expanded": d,
				"aria-controls": "map-settings-panel",
				onClick: () => f((e) => !e),
				children: /* @__PURE__ */ (0, F.jsx)(St, { name: "layers" })
			}),
			/* @__PURE__ */ (0, F.jsx)("section", {
				id: "map-settings-panel",
				className: "retki-map-tools__body",
				"aria-label": "Map settings",
				hidden: !d,
				children: l
			}),
			p && /* @__PURE__ */ (0, F.jsx)("p", {
				className: "retki-map-tools__confirm",
				role: "status",
				children: "Click the bin again to clear the route."
			})
		]
	});
}
function Tt(e) {
	return e.waypoints.length > 0 || e.segments.length > 0 || e.sections.length > 0 || e.markers.length > 0;
}
//#endregion
//#region web/mapper/upstream/editor/route-context-actions.ts
function Et(e) {
	let { route: t, routeAction: n, editor: r, planner: i, branch: a, onEditSection: o, setRouteAction: s, extendRouteAt: c, addWaypointAt: l, applyRouteAction: u, removeWaypoint: d } = e, { branchDraft: f, setBranchDraft: p, startBranch: m, finishBranch: h, startBranchFromSegment: g, finishBranchAtSegment: _ } = a;
	if (!n) return [];
	let v = n.target, y = v.kind === "section" ? re(t, n.coordinate) : void 0, b = t.segments.find((e) => e.id === (v.kind === "segment" ? v.segmentId : y?.segmentId)), x = b ? De(b.geometry, M(b.geometry, n.coordinate)) ?? n.coordinate : n.coordinate, S = !t.closed && t.waypoints.length > 1 ? [{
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
			let e = re(t, a.coordinate);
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
	}] : v.kind === "section" ? [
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
function Dt(e, t) {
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
function Ot(e, { compareVariants: t, branchDraft: n, surfaceFacts: r }) {
	let i = t ? (e.variants ?? []).flatMap((t) => t.id === e.activeVariantId ? [] : Ee(t, e.variantNetwork).map((e, n) => ({
		id: `variant:${t.id}:${n}`,
		geometry: e,
		style: t.style ?? { color: t.color },
		label: n === 0 ? se(t.name) : ""
	}))) : [], a = e.variants?.find(({ id: t }) => t === e.activeVariantId), o = new Set(a?.branchAssignments?.map(({ branchId: e }) => e)), s = t && a ? (e.variantNetwork?.branches ?? []).flatMap((t) => {
		let n = a.waypointIds?.indexOf(t.startWaypointId) ?? -1, r = a.waypointIds?.indexOf(t.endWaypointId) ?? -1;
		if (o.has(t.id) || n === -1 || r <= n) return [];
		let i = e.variants?.find(({ id: e }) => e === t.id);
		return Ee(t, e.variantNetwork).map((e, n) => ({
			id: `branch:${t.id}:${n}`,
			geometry: e,
			style: i?.style ?? { color: i?.color ?? "#f59e0b" },
			label: n === 0 ? `Use ${se(t.name)}` : ""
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
	}] : [], u = me(e, r ?? []);
	return [
		...i,
		...s,
		...l,
		...u
	];
}
//#endregion
//#region web/mapper/CircuitLaps.tsx
function kt({ route: e, editor: t, onSelect: n }) {
	let r = b(e), a = S(e), [o, s] = (0, P.useState)(String(r)), [c, l] = (0, P.useState)(""), [u, d] = (0, P.useState)(!1);
	if ((0, P.useEffect)(() => {
		s(String(r)), l("");
	}, [r, e.activeVariantId]), e.waypoints.length < 2) return null;
	let f = e.segments.reduce((e, t) => e + t.geometry.coordinates.length, 0), p = Math.min(50, Math.floor(v / Math.max(1, f)));
	function m() {
		if (!e.closed || a.length) return;
		let n = Number(o);
		!Number.isInteger(n) || n < 1 || n > p ? l(`Use 1–${p} total laps.`) : (l(""), n !== r && t.execute({
			type: "route.extension.set",
			pluginId: "retki.circuit",
			value: {
				...e.extensions?.["retki.circuit"] || {},
				[e.activeVariantId || "primary"]: n
			}
		}));
	}
	let h = x(e), g = i(e);
	return !u && r <= 1 && !a.length ? /* @__PURE__ */ (0, F.jsxs)("div", {
		className: "circuit-laps circuit-laps--intro",
		children: [/* @__PURE__ */ (0, F.jsx)("p", {
			className: "control-hint",
			children: "For crits and loop races. Repeat a lap and distance, climbing, elevation and GPX count every lap."
		}), /* @__PURE__ */ (0, F.jsx)("button", {
			type: "button",
			onClick: () => d(!0),
			children: "Set up laps"
		})]
	}) : /* @__PURE__ */ (0, F.jsxs)("fieldset", {
		className: "circuit-laps",
		children: [
			/* @__PURE__ */ (0, F.jsx)("legend", {
				className: "visually-hidden",
				children: "Laps"
			}),
			a.length > 0 && /* @__PURE__ */ (0, F.jsx)("ol", {
				className: "circuit-repeat-list",
				children: a.map((r, i) => /* @__PURE__ */ (0, F.jsx)(At, {
					section: r,
					index: i,
					route: e,
					editor: t,
					onEdit: () => n(r.id)
				}, r.id))
			}),
			/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Laps of the whole loop", /* @__PURE__ */ (0, F.jsx)("input", {
				"aria-label": "Total laps",
				type: "number",
				min: "1",
				max: p,
				value: o,
				disabled: !e.closed || !!a.length,
				onChange: (e) => s(e.target.value),
				onBlur: m,
				onKeyDown: (e) => {
					e.key === "Enter" && (e.preventDefault(), m()), e.key === "Escape" && (s(String(r)), l(""));
				}
			})] }),
			/* @__PURE__ */ (0, F.jsx)("p", {
				className: "control-hint",
				children: a.length ? `Circuit repeats included · ${Number((h.distance / 1e3).toFixed(1))} km total.` : e.closed ? `${r} ${r === 1 ? "lap" : "laps"} of the whole route · ${Number((h.distance / 1e3).toFixed(1))} km total.` : "Close the loop (Route tools › Close loop) to ride it more than once."
			}),
			(c || g) && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: c || g
			}),
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "circuit-laps__part",
				children: [/* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Ride in, repeat one loop, then ride out: draw one full lap, then pick where it starts and ends."
				}), /* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					disabled: r > 1 || a.length >= 8 || !e.segments.length,
					onClick: () => n(),
					children: "Repeat part of the route"
				})]
			})
		]
	});
}
function At({ section: e, index: t, route: n, editor: r, onEdit: i }) {
	let [o, s] = (0, P.useState)(String(e.laps)), [c, l] = (0, P.useState)("");
	(0, P.useEffect)(() => {
		s(String(e.laps)), l("");
	}, [e.laps]);
	let u = a(n).find((t) => t.id === e.id), d = ge(n, e.start), f = ge(n, e.end), p = e.name || `Circuit ${t + 1}`;
	function m() {
		let t = Number(o);
		!Number.isInteger(t) || t < 2 || t > 50 ? l("Use 2–50 total laps.") : (l(""), t !== e.laps && C(r, n, S(n).map((n) => n.id === e.id ? {
			...n,
			laps: t
		} : n)));
	}
	return /* @__PURE__ */ (0, F.jsxs)("li", { children: [
		/* @__PURE__ */ (0, F.jsxs)("div", {
			className: "circuit-repeat-heading",
			children: [/* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				onClick: i,
				children: p
			}), /* @__PURE__ */ (0, F.jsx)(ot, {
				label: `Remove ${p}`,
				onClick: () => C(r, n, S(n).filter((t) => t.id !== e.id))
			})]
		}),
		/* @__PURE__ */ (0, F.jsxs)("label", { children: [
			p,
			" total laps",
			/* @__PURE__ */ (0, F.jsx)("input", {
				type: "number",
				min: "2",
				max: "50",
				value: o,
				onChange: (e) => s(e.target.value),
				onBlur: m,
				onKeyDown: (t) => {
					t.key === "Enter" && (t.preventDefault(), m()), t.key === "Escape" && s(String(e.laps));
				}
			})
		] }),
		/* @__PURE__ */ (0, F.jsx)("small", { children: d === void 0 || f === void 0 ? "Select the circuit again after changing its route points." : u ? `${y(u.distanceMeters)} per lap × ${e.laps} laps = ${y(u.distanceMeters * e.laps)}. Select the name to adjust.` : `${Number((d * ke(n) / 1e3).toFixed(2))}–${Number((f * ke(n) / 1e3).toFixed(2))} km` }),
		c && /* @__PURE__ */ (0, F.jsx)("p", {
			role: "alert",
			children: c
		})
	] });
}
//#endregion
//#region web/mapper/upstream/error-message.ts
function jt(e, t) {
	return e instanceof Error ? e.message : t ?? String(e);
}
//#endregion
//#region web/mapper/upstream/editor/useRouteBranch.ts
var Mt = [
	"#2563eb",
	"#f97316",
	"#8b5cf6",
	"#059669",
	"#e11d48"
];
function Nt({ editor: e, route: t, routingProvider: n, onStart: r, onMenuClose: i }) {
	let [a, o] = (0, P.useState)(), s = (0, P.useRef)(void 0);
	(0, P.useEffect)(() => () => s.current?.abort(), []), (0, P.useEffect)(() => {
		a && t.activeVariantId !== a.sourceVariantId && (s.current?.abort(), o(void 0));
	}, [a, t.activeVariantId]);
	function c(t) {
		let n = e.document;
		n.activeVariantId || (n = e.execute({
			type: "variant.add",
			name: e.document.name,
			color: Mt[0]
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
				name: te("Alternate path", s),
				color: Mt[s.length % Mt.length],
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
				error: jt(e)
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
var Pt = class {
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
}, Ft = class {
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
}, It = /* @__PURE__ */ RegExp("^[:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
function Lt(e, t) {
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
var Rt = function(e) {
	return It.exec(e) != null;
};
function zt(e) {
	return e !== void 0;
}
var Bt = [
	"hasOwnProperty",
	"toString",
	"valueOf",
	"__defineGetter__",
	"__defineSetter__",
	"__lookupGetter__",
	"__lookupSetter__"
], Vt = [
	"__proto__",
	"constructor",
	"prototype"
], Ht = {
	allowBooleanAttributes: !1,
	unpairedTags: []
};
function Ut(e, t) {
	t = Object.assign({}, Ht, t);
	let n = [], r = !1, i = !1;
	e[0] === "﻿" && (e = e.substr(1));
	for (let a = 0; a < e.length; a++) if (e[a] === "<" && e[a + 1] === "?") {
		if (a += 2, a = Gt(e, a), a.err) return a;
	} else if (e[a] === "<") {
		let o = a;
		if (a++, e[a] === "!") {
			a = Kt(e, a);
			continue;
		}
		{
			let s = !1;
			e[a] === "/" && (s = !0, a++);
			let c = "";
			for (; a < e.length && e[a] !== ">" && e[a] !== " " && e[a] !== "	" && e[a] !== "\n" && e[a] !== "\r"; a++) c += e[a];
			if (c = c.trim(), c[c.length - 1] === "/" && (c = c.substring(0, c.length - 1), a--), !nn(c)) {
				let t;
				return t = c.trim().length === 0 ? "Invalid space after '<'." : "Tag '" + c + "' is an invalid name.", en("InvalidTag", t, rn(e, a));
			}
			let l = Yt(e, a);
			if (l === !1) return en("InvalidAttr", "Attributes for '" + c + "' have open quote.", rn(e, a));
			let u = l.value;
			if (a = l.index, u[u.length - 1] === "/") {
				let n = a - u.length;
				u = u.substring(0, u.length - 1);
				let i = Zt(u, t);
				if (i === !0) r = !0;
				else return en(i.err.code, i.err.msg, rn(e, n + i.err.line));
			} else if (s) {
				if (!l.tagClosed) return en("InvalidTag", "Closing tag '" + c + "' doesn't have proper closing.", rn(e, a));
				if (u.trim().length > 0) return en("InvalidTag", "Closing tag '" + c + "' can't have attributes or invalid starting.", rn(e, o));
				if (n.length === 0) return en("InvalidTag", "Closing tag '" + c + "' has not been opened.", rn(e, o));
				{
					let t = n.pop();
					if (c !== t.tagName) {
						let n = rn(e, t.tagStartPos);
						return en("InvalidTag", "Expected closing tag '" + t.tagName + "' (opened in line " + n.line + ", col " + n.col + ") instead of closing tag '" + c + "'.", rn(e, o));
					}
					n.length == 0 && (i = !0);
				}
			} else {
				let s = Zt(u, t);
				if (s !== !0) return en(s.err.code, s.err.msg, rn(e, a - u.length + s.err.line));
				if (i === !0) return en("InvalidXml", "Multiple possible root nodes found.", rn(e, a));
				t.unpairedTags.indexOf(c) !== -1 || n.push({
					tagName: c,
					tagStartPos: o
				}), r = !0;
			}
			for (a++; a < e.length; a++) if (e[a] === "<") {
				if (e[a + 1] === "!") {
					a++, a = Kt(e, a);
					continue;
				}
				if (e[a + 1] === "?") {
					if (a = Gt(e, ++a), a.err) return a;
				} else break;
			} else if (e[a] === "&") {
				let t = $t(e, a);
				if (t == -1) return en("InvalidChar", "char '&' is not expected.", rn(e, a));
				a = t;
			} else if (i === !0 && !Wt(e[a])) return en("InvalidXml", "Extra text at the end", rn(e, a));
			e[a] === "<" && a--;
		}
	} else {
		if (Wt(e[a])) continue;
		return en("InvalidChar", "char '" + e[a] + "' is not expected.", rn(e, a));
	}
	return r ? n.length == 1 ? en("InvalidTag", "Unclosed tag '" + n[0].tagName + "'.", rn(e, n[0].tagStartPos)) : n.length > 0 ? en("InvalidXml", "Invalid '" + JSON.stringify(n.map((e) => e.tagName), null, 4).replace(/\r?\n/g, "") + "' found.", {
		line: 1,
		col: 1
	}) : !0 : en("InvalidXml", "Start tag expected.", 1);
}
function Wt(e) {
	return e === " " || e === "	" || e === "\n" || e === "\r";
}
function Gt(e, t) {
	let n = t;
	for (; t < e.length; t++) if (e[t] == "?" || e[t] == " ") {
		let r = e.substr(n, t - n);
		if (t > 5 && r === "xml") return en("InvalidXml", "XML declaration allowed only at the start of the document.", rn(e, t));
		if (e[t] == "?" && e[t + 1] == ">") {
			t++;
			break;
		}
		continue;
	}
	return t;
}
function Kt(e, t) {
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
var qt = "\"", Jt = "'";
function Yt(e, t) {
	let n = "", r = "", i = !1;
	for (; t < e.length; t++) {
		if (e[t] === qt || e[t] === Jt) r === "" ? r = e[t] : r !== e[t] || (r = "");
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
function Xt(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n;) {
		let i = r;
		for (; r < n && Wt(e[r]);) r++;
		if (r >= n) break;
		if (e[r] === "=") {
			r = i + 1;
			continue;
		}
		let a = e.slice(i, r), o = r;
		for (; r < n && !Wt(e[r]) && e[r] !== "=";) r++;
		let s = e.slice(o, r), c, l = r;
		for (; l < n && Wt(e[l]);) l++;
		l < n && e[l] === "=" && (c = e.slice(r, l + 1), r = l + 1);
		let u, d, f = r;
		for (; f < n && Wt(e[f]);) f++;
		if (f < n && (e[f] === "\"" || e[f] === "'")) {
			let t = f + 1, n = e.indexOf(e[f], t);
			n !== -1 && (u = e[f], d = e.slice(t, n), r = n + 1);
		}
		let p = { startIndex: i };
		p[1] = a, p[2] = s, p[3] = c, p[4] = u !== void 0 || void 0, p[5] = u, p[6] = d, t.push(p);
	}
	return t;
}
function Zt(e, t) {
	let n = Xt(e), r = {};
	for (let e = 0; e < n.length; e++) {
		if (n[e][1].length === 0) return en("InvalidAttr", "Attribute '" + n[e][2] + "' has no space in starting.", an(n[e]));
		if (n[e][3] !== void 0 && n[e][4] === void 0) return en("InvalidAttr", "Attribute '" + n[e][2] + "' is without value.", an(n[e]));
		if (n[e][3] === void 0 && !t.allowBooleanAttributes) return en("InvalidAttr", "boolean attribute '" + n[e][2] + "' is not allowed.", an(n[e]));
		let i = n[e][2];
		if (!tn(i)) return en("InvalidAttr", "Attribute '" + i + "' is an invalid name.", an(n[e]));
		if (!Object.prototype.hasOwnProperty.call(r, i)) r[i] = 1;
		else return en("InvalidAttr", "Attribute '" + i + "' is repeated.", an(n[e]));
	}
	return !0;
}
function Qt(e, t) {
	let n = /\d/;
	for (e[t] === "x" && (t++, n = /[\da-fA-F]/); t < e.length; t++) {
		if (e[t] === ";") return t;
		if (!e[t].match(n)) break;
	}
	return -1;
}
function $t(e, t) {
	if (t++, e[t] === ";") return -1;
	if (e[t] === "#") return t++, Qt(e, t);
	let n = 0;
	for (; t < e.length; t++, n++) if (!(e[t].match(/\w/) && n < 20)) {
		if (e[t] === ";") break;
		return -1;
	}
	return t;
}
function en(e, t, n) {
	return { err: {
		code: e,
		msg: t,
		line: n.line || n,
		col: n.col
	} };
}
function tn(e) {
	return Rt(e);
}
function nn(e) {
	return Rt(e);
}
function rn(e, t) {
	let n = e.substring(0, t).split(/\r?\n/);
	return {
		line: n.length,
		col: n[n.length - 1].length + 1
	};
}
function an(e) {
	return e.startIndex + e[1].length;
}
//#endregion
//#region node_modules/@nodable/entities/src/entities.js
var on = {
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
}, sn = {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}, cn = {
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
}, ln = Object.freeze({
	ALLOW: "allow",
	BLOCK: "block",
	THROW: "throw"
}), un = /* @__PURE__ */ new Set("!?\\\\/[]$%{}^&*()<>|+");
function dn(e) {
	if (e[0] === "#") throw Error(`[EntityReplacer] Invalid character '#' in entity name: "${e}"`);
	for (let t of e) if (un.has(t)) throw Error(`[EntityReplacer] Invalid character '${t}' in entity name: "${e}"`);
	return e;
}
function fn(...e) {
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
var pn = "external", mn = "base", hn = "all";
function gn(e) {
	return !e || e === pn ? /* @__PURE__ */ new Set([pn]) : e === hn ? /* @__PURE__ */ new Set([hn]) : e === mn ? /* @__PURE__ */ new Set([mn]) : Array.isArray(e) ? new Set(e) : /* @__PURE__ */ new Set([pn]);
}
var _n = Object.freeze({
	allow: 0,
	leave: 1,
	remove: 2,
	throw: 3
}), vn = /* @__PURE__ */ new Set([
	9,
	10,
	13
]);
function yn(e) {
	if (!e) return {
		xmlVersion: 1,
		onLevel: _n.allow,
		nullLevel: _n.remove
	};
	let t = e.xmlVersion === 1.1 ? 1.1 : 1, n = _n[e.onNCR] ?? _n.allow, r = _n[e.nullNCR] ?? _n.remove;
	return {
		xmlVersion: t,
		onLevel: n,
		nullLevel: Math.max(r, _n.remove)
	};
}
var bn = class {
	constructor(e = {}) {
		this._limit = e.limit || {}, this._maxTotalExpansions = this._limit.maxTotalExpansions || 0, this._maxExpandedLength = this._limit.maxExpandedLength || 0, this._postCheck = typeof e.postCheck == "function" ? e.postCheck : (e) => e, this._limitTiers = gn(this._limit.applyLimitsTo ?? pn), this._numericAllowed = e.numericAllowed ?? !0, this._baseMap = fn(sn, e.namedEntities || null), this._externalMap = Object.create(null), this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this._removeSet = new Set(e.remove && Array.isArray(e.remove) ? e.remove : []), this._leaveSet = new Set(e.leave && Array.isArray(e.leave) ? e.leave : []);
		let t = yn(e.ncr);
		this._ncrXmlVersion = t.xmlVersion, this._ncrOnLevel = t.onLevel, this._ncrNullLevel = t.nullLevel, this._onExternalEntity = typeof e.onExternalEntity == "function" ? e.onExternalEntity : null, this._onInputEntity = typeof e.onInputEntity == "function" ? e.onInputEntity : null;
	}
	_applyRegistrationHook(e, t, n, r) {
		if (!e) return !0;
		let i = e(t, n);
		if (i === ln.BLOCK) return !1;
		if (i === ln.THROW) throw Error(`[EntityDecoder] Registration of ${r} entity "&${t};" was rejected by hook`);
		return !0;
	}
	setExternalEntities(e) {
		if (e) for (let t of Object.keys(e)) dn(t);
		if (!this._onExternalEntity) {
			this._externalMap = fn(e);
			return;
		}
		let t = fn(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onExternalEntity, e, r, "external") && (n[e] = r);
		this._externalMap = n;
	}
	addExternalEntity(e, t) {
		dn(e), typeof t == "string" && t.indexOf("&") === -1 && this._applyRegistrationHook(this._onExternalEntity, e, t, "external") && (this._externalMap[e] = t);
	}
	addInputEntities(e) {
		if (this._totalExpansions = 0, this._expandedLength = 0, !this._onInputEntity) {
			this._inputMap = fn(e);
			return;
		}
		let t = fn(e), n = Object.create(null);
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
			if (this._removeSet.has(l)) u = "", d === void 0 && (d = pn);
			else if (this._leaveSet.has(l)) {
				a++;
				continue;
			} else if (l.charCodeAt(0) === 35) {
				let e = this._resolveNCR(l);
				if (e === void 0) {
					a++;
					continue;
				}
				u = e, d = mn;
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
		return this._limitTiers.has(hn) ? !0 : this._limitTiers.has(e);
	}
	_resolveName(e) {
		if (e in this._inputMap) return {
			value: this._inputMap[e],
			tier: pn
		};
		if (e in this._externalMap) return {
			value: this._externalMap[e],
			tier: pn
		};
		if (e in this._baseMap) return {
			value: this._baseMap[e],
			tier: mn
		};
	}
	_classifyNCR(e) {
		return e === 0 ? this._ncrNullLevel : e >= 55296 && e <= 57343 || this._ncrXmlVersion === 1 && e >= 1 && e <= 31 && !vn.has(e) ? _n.remove : -1;
	}
	_applyNCRAction(e, t, n) {
		switch (e) {
			case _n.allow: return String.fromCodePoint(n);
			case _n.remove: return "";
			case _n.leave: return;
			case _n.throw: throw Error(`[EntityDecoder] Prohibited numeric character reference &${t}; (U+${n.toString(16).toUpperCase().padStart(4, "0")})`);
			default: return String.fromCodePoint(n);
		}
	}
	_resolveNCR(e) {
		let t = e.charCodeAt(1), n;
		if (n = t === 120 || t === 88 ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), Number.isNaN(n) || n < 0 || n > 1114111) return;
		let r = this._classifyNCR(n);
		if (!this._numericAllowed && r < _n.remove) return;
		let i = r === -1 ? this._ncrOnLevel : Math.max(this._ncrOnLevel, r);
		return this._applyNCRAction(i, e, n);
	}
}, xn = (e) => Bt.includes(e) ? "__" + e : e, Sn = {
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
	onDangerousProperty: xn
};
function Cn(e, t) {
	if (typeof e != "string") return;
	let n = e.toLowerCase();
	if (Bt.some((e) => n === e.toLowerCase()) || Vt.some((e) => n === e.toLowerCase())) throw Error(`[SECURITY] Invalid ${t}: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
}
function wn(e, t) {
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
	} : wn(!0);
}
var Tn = function(e) {
	let t = Object.assign({}, Sn, e), n = [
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
	for (let { value: e, name: t } of n) e && Cn(e, t);
	return t.onDangerousProperty === null && (t.onDangerousProperty = xn), t.processEntities = wn(t.processEntities, t.htmlEntities), t.unpairedTagsSet = new Set(t.unpairedTags), t.stopNodes && Array.isArray(t.stopNodes) && (t.stopNodes = t.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), t;
}, En = typeof Symbol == "function" ? Symbol("XML Node Metadata") : "@@xmlMetadata", Dn = class {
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
		e !== void 0 && (this.child[this.child.length - 1][En] = { startIndex: e });
	}
	addEndIndex(e) {
		let t = this.child[this.child.length - 1];
		t !== void 0 && t[En] !== void 0 && t[En].endIndex === void 0 && (t[En].endIndex = e);
	}
	static getMetaDataSymbol() {
		return En;
	}
}, On = ":A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�", kn = On + "\\-\\.\\d·̀-ͯ‿-⁀", An = ":A-Za-z_À-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿", jn = An + "\\-\\.\\d·̀-ͯ҇‿-⁀", Mn = (e, t, n = "") => {
	let r = `[${e.replace(":", "")}][${t.replace(":", "")}]*`;
	return {
		name: RegExp(`^[${e}][${t}]*$`, n),
		ncName: RegExp(`^${r}$`, n),
		qName: RegExp(`^${r}(?::${r})?$`, n),
		nmToken: RegExp(`^[${t}]+$`, n),
		nmTokens: RegExp(`^[${t}]+(?:\\s+[${t}]+)*$`, n)
	};
}, Nn = Mn(On, kn), Pn = Mn(An, jn, "u"), Fn = Mn(":A-Za-z_", ":A-Za-z_\\-\\.\\d"), In = (e = "1.0", t = !1) => t ? Fn : e === "1.1" ? Pn : Nn, Ln = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1 } = {}) => In(t, n).qName.test(e), Rn = [
	"name",
	"ncName",
	"qName",
	"nmToken",
	"nmTokens"
], zn = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1, maxCacheSize: r = 2048 } = {}) => {
	if (!Rn.includes(e)) throw TypeError(`Unknown production "${e}". Must be one of: ${Rn.join(", ")}`);
	let i = In(t, n)[e], a = /* @__PURE__ */ new Map(), o = (e) => {
		let t = a.get(e);
		if (t !== void 0) return t;
		let n = i.test(e);
		return a.size < r && a.set(e, n), n;
	};
	return o.reset = () => {
		a = /* @__PURE__ */ new Map();
	}, o;
}, Bn = class {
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
				if (a && Hn(e, "!ENTITY", t)) {
					t += 7;
					let i, a;
					if ([i, a, t] = this.readEntityExp(e, t + 1, this.suppressValidationErr), a.indexOf("&") === -1) {
						if (this.options.enabled !== !1 && this.options.maxEntityCount != null && r >= this.options.maxEntityCount) throw Error(`Entity count (${r + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`);
						n[i] = a, r++;
					}
				} else if (a && Hn(e, "!ELEMENT", t)) {
					t += 8;
					let { index: n } = this.readElementExp(e, t + 1);
					t = n;
				} else if (a && Hn(e, "!ATTLIST", t)) t += 8;
				else if (a && Hn(e, "!NOTATION", t)) {
					t += 9;
					let { index: n } = this.readNotationExp(e, t + 1, this.suppressValidationErr);
					t = n;
				} else if (Hn(e, "!--", t)) o = !0;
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
		t = Vn(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]) && e[t] !== "\"" && e[t] !== "'";) t++;
		let r = e.substring(n, t);
		if (Un(r, { xmlVersion: this.xmlVersion }), t = Vn(e, t), !this.suppressValidationErr) {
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
		t = Vn(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		!this.suppressValidationErr && Un(r, { xmlVersion: this.xmlVersion }), t = Vn(e, t);
		let i = e.substring(t, t + 6).toUpperCase();
		if (!this.suppressValidationErr && i !== "SYSTEM" && i !== "PUBLIC") throw Error(`Expected SYSTEM or PUBLIC, found "${i}"`);
		t += i.length, t = Vn(e, t);
		let a = null, o = null;
		if (i === "PUBLIC") [t, a] = this.readIdentifierVal(e, t, "publicIdentifier"), t = Vn(e, t), (e[t] === "\"" || e[t] === "'") && ([t, o] = this.readIdentifierVal(e, t, "systemIdentifier"));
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
		t = Vn(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		if (!this.suppressValidationErr && !Ln(r, { xmlVersion: this.xmlVersion })) throw Error(`Invalid element name: "${r}"`);
		t = Vn(e, t);
		let i = "";
		if (e[t] === "E" && Hn(e, "MPTY", t)) t += 4;
		else if (e[t] === "A" && Hn(e, "NY", t)) t += 2;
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
		t = Vn(e, t);
		let n = t;
		for (; t < e.length && !/\s/.test(e[t]);) t++;
		let r = e.substring(n, t);
		for (Un(r, { xmlVersion: this.xmlVersion }), t = Vn(e, t), n = t; t < e.length && !/\s/.test(e[t]);) t++;
		let i = e.substring(n, t);
		if (!Un(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid attribute name: "${i}"`);
		t = Vn(e, t);
		let a = "";
		if (e.substring(t, t + 8).toUpperCase() === "NOTATION") {
			if (a = "NOTATION", t += 8, t = Vn(e, t), e[t] !== "(") throw Error(`Expected '(', found "${e[t]}"`);
			t++;
			let n = [];
			for (; t < e.length && e[t] !== ")";) {
				let r = t;
				for (; t < e.length && e[t] !== "|" && e[t] !== ")";) t++;
				let i = e.substring(r, t);
				if (i = i.trim(), !Un(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid notation name: "${i}"`);
				n.push(i), e[t] === "|" && (t++, t = Vn(e, t));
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
		t = Vn(e, t);
		let o = "";
		return e.substring(t, t + 8).toUpperCase() === "#REQUIRED" ? (o = "#REQUIRED", t += 8) : e.substring(t, t + 7).toUpperCase() === "#IMPLIED" ? (o = "#IMPLIED", t += 7) : [t, o] = this.readIdentifierVal(e, t, "ATTLIST"), {
			elementName: r,
			attributeName: i,
			attributeType: a,
			defaultValue: o,
			index: t
		};
	}
}, Vn = (e, t) => {
	for (; t < e.length && /\s/.test(e[t]);) t++;
	return t;
};
function Hn(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r] !== e[n + r + 1]) return !1;
	return !0;
}
function Un(e, t) {
	if (Ln(e, { xmlVersion: t })) return e;
	throw Error(`Invalid entity name ${e}`);
}
//#endregion
//#region node_modules/anynum/digitTable.js
var Wn = [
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
], Gn = /* @__PURE__ */ new Map(), Kn = 65535, qn = 1632, Jn = (/* @__PURE__ */ new Uint8Array(63904)).fill(255);
for (let e of Wn) for (let t = 0; t < 10; t++) {
	let n = e + t;
	n <= Kn ? Jn[n - qn] = t : Gn.set(n, t);
}
//#endregion
//#region node_modules/anynum/anynum.js
var Yn = 48, Xn = 57, Zn = 45, Qn = /* @__PURE__ */ new Set([
	8722,
	65293,
	65123
]);
function $n(e) {
	if (typeof e != "string") return e;
	let t = e.length;
	if (t === 0) return e;
	let n = -1;
	for (let r = 0; r < t; r++) {
		let i = e.charCodeAt(r);
		if (!(i >= Yn && i <= Xn || i === Zn)) {
			if (i < 1632) {
				if (Qn.has(i)) {
					n = r;
					break;
				}
			} else if (i >= 55296 && i <= 56319) {
				if (r + 1 < t) {
					let t = e.charCodeAt(r + 1);
					if (t >= 56320 && t <= 57343) {
						let e = 65536 + (i - 55296 << 10) + (t - 56320);
						if (Gn.has(e)) {
							n = r;
							break;
						}
					}
				}
			} else if (Jn[i - 1632] !== 255 || Qn.has(i)) {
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
		if (n >= Yn && n <= Xn || n === Zn) {
			r.push(e[i]);
			continue;
		}
		if (n < 1632) {
			r.push(Qn.has(n) ? "-" : e[i]);
			continue;
		}
		if (n >= 55296 && n <= 56319) {
			if (i + 1 < t) {
				let t = e.charCodeAt(i + 1);
				if (t >= 56320 && t <= 57343) {
					let e = 65536 + (n - 55296 << 10) + (t - 56320), a = Gn.get(e);
					if (a !== void 0) {
						r.push(String.fromCharCode(a + 48)), i++;
						continue;
					}
				}
			}
			r.push(e[i]);
			continue;
		}
		if (Qn.has(n)) {
			r.push("-");
			continue;
		}
		let a = Jn[n - qn];
		r.push(a === 255 ? e[i] : String.fromCharCode(a + 48));
	}
	return r.join("");
}
//#endregion
//#region node_modules/strnum/strnum.js
var er = /^[-+]?0x[a-fA-F0-9]+$/, tr = /^0b[01]+$/, nr = /^0o[0-7]+$/, rr = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/, ir = {
	hex: !0,
	binary: !1,
	octal: !1,
	leadingZeros: !0,
	decimalPoint: ".",
	eNotation: !0,
	infinity: "original",
	unicode: !1
};
function ar(e, t = {}) {
	if (t = Object.assign({}, ir, t), !e || typeof e != "string") return e;
	let n = e.trim();
	if (n.length === 0 || t.skipLike !== void 0 && t.skipLike.test(n)) return e;
	if (n === "0" || t.unicode && (n = $n(n), n === "0")) return 0;
	if (t.hex && er.test(n)) return lr(n, 16);
	if (t.binary && tr.test(n)) return lr(n, 2);
	if (t.octal && nr.test(n)) return lr(n, 8);
	if (!isFinite(n)) {
		let r = Number(n);
		return Number.isNaN(r) ? e : ur(e, r, t);
	}
	if (n.includes("e") || n.includes("E")) return sr(e, n, t);
	{
		let r = rr.exec(n);
		if (r) {
			let i = r[1] || "", a = r[2], o = cr(r[3]), s = i ? n[a.length + 1] === "." : n[a.length] === ".";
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
var or = /^([-+])?(0*)(\d*(\.\d*)?[eE][-\+]?\d+)$/;
function sr(e, t, n) {
	if (!n.eNotation) return e;
	let r = t.match(or);
	if (r) {
		let i = r[1] || "", a = r[3].indexOf("e") === -1 ? "E" : "e", o = r[2], s = i ? t[o.length + 1] === a : t[o.length] === a;
		return o.length > 1 && s ? e : o.length === 1 && (r[3].startsWith(`.${a}`) || r[3][0] === a) ? Number(t) : o.length > 0 ? n.leadingZeros && !s ? Number(t) : e : Number(t);
	}
	return e;
}
function cr(e) {
	if (e && e.indexOf(".") !== -1) {
		let t = e.length;
		for (; t > 0 && e.charCodeAt(t - 1) === 48;) t--;
		return e = e.slice(0, t), e === "." ? e = "0" : e[0] === "." ? e = "0" + e : e[e.length - 1] === "." && (e = e.substring(0, e.length - 1)), e;
	}
	return e;
}
function lr(e, t) {
	let n = e.trim();
	if ((t === 2 || t === 8) && (e = n.substring(2)), parseInt) return parseInt(e, t);
	if (Number.parseInt) return Number.parseInt(e, t);
	if (window && window.parseInt) return window.parseInt(e, t);
	throw Error("parseInt, Number.parseInt, window.parseInt are not supported");
}
function ur(e, t, n) {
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
function dr(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/path-expression-matcher/src/Expression.js
var fr = class {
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
}, pr = class {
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
}, mr = class {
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
}, hr = class {
	constructor(e = {}) {
		this.separator = e.separator || ".", this.path = [], this.siblingStacks = [], this._pathStringCache = null, this._view = new mr(this), this._keptAttrs = [];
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
}, gr = [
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
], _r = [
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
], vr = [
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
], yr = [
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
], br = [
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
], xr = [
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
], Sr = "[\"'\\s]*:", Cr = [
	{
		id: "nosql-where-operator",
		description: "$where — executes arbitrary JavaScript server-side in MongoDB",
		pattern: RegExp(`\\$where${Sr}`, "i")
	},
	{
		id: "nosql-ne-operator",
		description: "$ne — \"not equal\" operator used to bypass equality checks",
		pattern: RegExp(`\\$ne${Sr}`, "i")
	},
	{
		id: "nosql-gt-operator",
		description: "$gt — \"greater than\" used to bypass password/value checks",
		pattern: RegExp(`\\$gte?${Sr}`, "i")
	},
	{
		id: "nosql-lt-operator",
		description: "$lt / $lte — \"less than\" bypass variants",
		pattern: RegExp(`\\$lte?${Sr}`, "i")
	},
	{
		id: "nosql-regex-operator",
		description: "$regex — can be used to extract data character by character (blind injection)",
		pattern: RegExp(`\\$regex${Sr}`, "i")
	},
	{
		id: "nosql-or-operator",
		description: "$or — logical OR; used to create always-true conditions",
		pattern: RegExp(`\\$or${Sr}\\s*\\[`, "i")
	},
	{
		id: "nosql-and-operator",
		description: "$and — logical AND operator injection",
		pattern: RegExp(`\\$and${Sr}\\s*\\[`, "i")
	},
	{
		id: "nosql-nor-operator",
		description: "$nor — logical NOR operator injection",
		pattern: RegExp(`\\$nor${Sr}\\s*\\[`, "i")
	},
	{
		id: "nosql-exists-operator",
		description: "$exists — can enumerate fields to determine schema",
		pattern: RegExp(`\\$exists${Sr}`, "i")
	},
	{
		id: "nosql-in-operator",
		description: "$in — matches any value in a list; can enumerate values",
		pattern: RegExp(`\\$in${Sr}\\s*\\[`, "i")
	},
	{
		id: "nosql-expr-operator",
		description: "$expr — allows aggregation expressions in queries (MongoDB 3.6+)",
		pattern: RegExp(`\\$expr${Sr}`, "i")
	},
	{
		id: "nosql-function-operator",
		description: "$function — executes arbitrary JavaScript in MongoDB 4.4+",
		pattern: RegExp(`\\$function${Sr}`, "i")
	},
	{
		id: "nosql-accumulator-operator",
		description: "$accumulator — custom aggregation with arbitrary JS execution",
		pattern: RegExp(`\\$accumulator${Sr}`, "i")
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
], wr = [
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
], Tr = [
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
], Er = [...yr, ...Tr];
gr.label = "HTML", _r.label = "XML", vr.label = "SVG", yr.label = "SQL", Er.label = "SQL-STRICT", br.label = "SHELL", xr.label = "REDOS", Cr.label = "NOSQL", wr.label = "LOG", Object.freeze({
	HTML: gr,
	XML: _r,
	SVG: vr,
	SQL: yr,
	"SQL-STRICT": Er,
	SHELL: br,
	REDOS: xr,
	NOSQL: Cr,
	LOG: wr
});
function Dr(e) {
	if (typeof e != "string") throw TypeError(`is-unsafe: first argument must be a string, got ${typeof e}`);
}
function Or(e) {
	if (!(e instanceof RegExp)) {
		if (Array.isArray(e)) {
			if (e.length === 0) throw TypeError("is-unsafe: context must not be an empty array");
			if (Array.isArray(e[0])) {
				for (let t of e) if (!Array.isArray(t) || t.length === 0) throw TypeError("is-unsafe: each context in the array must be a non-empty pattern array (PatternList)");
			}
		} else throw TypeError(`is-unsafe: second argument must be a PatternList (e.g. HTML), an array of PatternLists (e.g. [HTML, XML]), or a RegExp. Got: ${typeof e}`);
	}
}
function kr(e) {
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
function Ar(e, t) {
	let n = t.label ?? "CUSTOM";
	for (let r of t) if (r.pattern.test(e)) return {
		context: n,
		id: r.id,
		description: r.description,
		pattern: r.pattern
	};
	return null;
}
function jr(e, t) {
	Dr(e), Or(t);
	let { lists: n, regex: r } = kr(t);
	if (r) return r.test(e);
	for (let t of n) if (Ar(e, t) !== null) return !0;
	return !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/OrderedObjParser.js
function Mr(e, t) {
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
function Nr(e) {
	if (!e || typeof e != "string") return;
	let t = e.indexOf(":");
	if (t !== -1 && t > 0) {
		let n = e.substring(0, t);
		if (n !== "xmlns") return n;
	}
}
var Pr = class {
	constructor(e, t) {
		this.options = e, this.currentNode = null, this.tagsNodeStack = [], this.parseXml = zr, this.parseTextData = Fr, this.resolveNameSpace = Ir, this.buildAttributesMap = Rr, this.isItStopNode = Ur, this.replaceEntitiesValue = Vr, this.readStopNodeData = Jr, this.saveTextToParentTag = Hr, this.addChild = Br, this.ignoreAttributesFn = dr(this.options.ignoreAttributes), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
		let n = { ...sn };
		this.options.entityDecoder ? this.entityDecoder = this.options.entityDecoder : (typeof this.options.htmlEntities == "object" ? n = this.options.htmlEntities : this.options.htmlEntities === !0 && (n = {
			...cn,
			...on
		}), this.entityDecoder = new bn({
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
			onInputEntity: (e, t) => jr(t, [gr, _r]) ? ln.BLOCK : ln.ALLOW
		})), this.matcher = new hr(), this.readonlyMatcher = this.matcher.readOnly(), this.isCurrentNodeStopNode = !1, this.stopNodeExpressionsSet = new pr();
		let r = this.options.stopNodes;
		if (r && r.length > 0) {
			for (let e = 0; e < r.length; e++) {
				let t = r[e];
				typeof t == "string" ? this.stopNodeExpressionsSet.add(new fr(t)) : t instanceof fr && this.stopNodeExpressionsSet.add(t);
			}
			this.stopNodeExpressionsSet.seal();
		}
	}
};
function Fr(e, t, n, r, i, a, o) {
	let s = this.options;
	if (e !== void 0 && (s.trimValues && !r && (e = e.trim()), e.length > 0)) {
		o || (e = this.replaceEntitiesValue(e, t, n));
		let r = s.jPath ? n.toString() : n, c = s.tagValueProcessor(t, e, r, i, a);
		return c == null ? e : typeof c != typeof e || c !== e ? c : s.trimValues || e.trim() === e ? Yr(e, s.parseTagValue, s.numberParseOptions) : e;
	}
}
function Ir(e) {
	if (this.options.removeNSPrefix) {
		let t = e.split(":"), n = e.charAt(0) === "/" ? "/" : "";
		if (t[0] === "xmlns") return "";
		t.length === 2 && (e = n + t[1]);
	}
	return e;
}
var Lr = /* @__PURE__ */ RegExp("([^\\s=]+)\\s*(=\\s*(['\"])([\\s\\S]*?)\\3)?", "gm");
function Rr(e, t, n, r = !1) {
	let i = this.options;
	if (r === !0 || i.ignoreAttributes !== !0 && typeof e == "string") {
		let r = Lt(e, Lr), a = r.length, o = {}, s = Array(a), c = !1, l = {};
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
				if (i.transformAttributeName && (n = i.transformAttributeName(n)), n = Zr(n, i), r[e][4] !== void 0) {
					let r = s[e], a = i.attributeValueProcessor(t, r, u);
					a == null ? o[n] = r : typeof a != typeof r || a !== r ? o[n] = a : o[n] = Yr(r, i.parseAttributeValue, i.numberParseOptions), d = !0;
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
var zr = function(e) {
	e = e.replace(/\r\n?/g, "\n");
	let t = new Dn("!xml"), n = t, r = "";
	this.matcher.reset(), this.entityDecoder.reset(), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
	let i = this.options, a = new Bn(i.processEntities), o = e.length;
	for (let s = 0; s < o; s++) if (e[s] === "<") {
		let c = e.charCodeAt(s + 1);
		if (c === 47) {
			let a = Gr(e, ">", s, "Closing Tag is not closed."), o = e.substring(s + 2, a).trim();
			if (i.removeNSPrefix) {
				let e = o.indexOf(":");
				e !== -1 && (o = o.substr(e + 1));
			}
			o = Xr(i.transformTagName, o, "", i).tagName, n && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher));
			let c = this.matcher.getCurrentTag();
			if (o && i.unpairedTagsSet.has(o)) throw Error(`Unpaired tag can not be used as closing tag: </${o}>`);
			c && i.unpairedTagsSet.has(c) && (this.matcher.pop(), this.tagsNodeStack.pop()), this.matcher.pop(), this.isCurrentNodeStopNode = !1, n = this.tagsNodeStack.pop() || t, i.captureMetaData && n && n.addEndIndex(a + 1), r = "", s = a;
		} else if (c === 63) {
			let t = qr(e, s, !1, "?>");
			if (!t) throw Error("Pi Tag is not closed.");
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.buildAttributesMap(t.tagExp, this.matcher, t.tagName, !0);
			if (o) {
				let e = o[this.options.attributeNamePrefix + "version"];
				this.entityDecoder.setXmlVersion(Number(e) || 1), a.setXmlVersion(Number(e) || 1);
			}
			if (!(i.ignoreDeclaration && t.tagName === "?xml" || i.ignorePiTags)) {
				let e = new Dn(t.tagName);
				e.add(i.textNodeName, ""), t.tagName !== t.tagExp && t.attrExpPresent && i.ignoreAttributes !== !0 && (e[":@"] = o), this.addChild(n, e, this.readonlyMatcher, s), i.captureMetaData && n.addEndIndex(t.closeIndex + 2);
			}
			s = t.closeIndex + 1;
		} else if (c === 33 && e.charCodeAt(s + 2) === 45 && e.charCodeAt(s + 3) === 45) {
			let t = Gr(e, "-->", s + 4, "Comment is not closed.");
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
			let t = Gr(e, "]]>", s, "CDATA is not closed.") - 2, a = e.substring(s + 9, t);
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.parseTextData(a, n.tagname, this.readonlyMatcher, !0, !1, !0, !0);
			o ??= "", i.cdataPropName ? n.add(i.cdataPropName, [{ [i.textNodeName]: a }]) : n.add(i.textNodeName, o), s = t + 2;
		} else {
			let a = qr(e, s, i.removeNSPrefix);
			if (!a) {
				let t = e.substring(Math.max(0, s - 50), Math.min(o, s + 50));
				throw Error(`readTagExp returned undefined at position ${s}. Context: "${t}"`);
			}
			let c = a.tagName, l = a.rawTagName, u = a.tagExp, d = a.attrExpPresent, f = a.closeIndex;
			if ({tagName: c, tagExp: u} = Xr(i.transformTagName, c, u, i), i.strictReservedNames && (c === i.commentPropName || c === i.cdataPropName || c === i.textNodeName || c === i.attributesGroupName)) throw Error(`Invalid tag name: ${c}`);
			n && r && n.tagname !== "!xml" && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher, !1));
			let p = n;
			p && i.unpairedTagsSet.has(p.tagname) && (n = this.tagsNodeStack.pop(), this.matcher.pop());
			let m = !1;
			u.length > 0 && u.lastIndexOf("/") === u.length - 1 && (m = !0, c[c.length - 1] === "/" ? (c = c.substr(0, c.length - 1), u = c) : u = u.substr(0, u.length - 1), d = c !== u);
			let h = null, g;
			g = Nr(l), c !== t.tagname && this.matcher.push(c, {}, g), c !== u && d && (h = this.buildAttributesMap(u, this.matcher, c), h && Mr(h, i)), c !== t.tagname && (this.isCurrentNodeStopNode = this.isItStopNode());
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
				let r = new Dn(c);
				h && (r[":@"] = h), r.add(i.textNodeName, t), this.matcher.pop(), this.isCurrentNodeStopNode = !1, this.addChild(n, r, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(s + 1);
			} else {
				if (m) {
					({tagName: c, tagExp: u} = Xr(i.transformTagName, c, u, i));
					let e = new Dn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(f + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1;
				} else if (i.unpairedTagsSet.has(c)) {
					let e = new Dn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(a.closeIndex + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1, s = a.closeIndex;
					continue;
				} else {
					let e = new Dn(c);
					if (this.tagsNodeStack.length > i.maxNestedTags) throw Error("Maximum nested tags exceeded");
					this.tagsNodeStack.push(n), h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), n = e;
				}
				r = "", s = f;
			}
		}
	} else r += e[s];
	return t.child;
};
function Br(e, t, n, r) {
	this.options.captureMetaData || (r = void 0);
	let i = this.options.jPath ? n.toString() : n, a = this.options.updateTag(t.tagname, i, t[":@"]);
	a === !1 || (typeof a == "string" && (t.tagname = a), e.addChild(t, r));
}
function Vr(e, t, n) {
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
function Hr(e, t, n, r) {
	return e &&= (r === void 0 && (r = t.child.length === 0), e = this.parseTextData(e, t.tagname, n, !1, t[":@"] ? Object.keys(t[":@"]).length !== 0 : !1, r), e !== void 0 && e !== "" && t.add(this.options.textNodeName, e), ""), e;
}
function Ur() {
	return this.stopNodeExpressionsSet.size !== 0 && this.matcher.matchesAny(this.stopNodeExpressionsSet);
}
function Wr(e, t, n = ">") {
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
function Gr(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i + t.length - 1;
}
function Kr(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i;
}
function qr(e, t, n, r = ">") {
	let i = Wr(e, t + 1, r);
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
function Jr(e, t, n) {
	let r = n, i = 1, a = e.length;
	for (; n < a; n++) if (e[n] === "<") {
		let a = e.charCodeAt(n + 1);
		if (a === 47) {
			let a = Kr(e, ">", n, `${t} is not closed`);
			if (e.substring(n + 2, a).trim() === t && (i--, i === 0)) return {
				tagContent: e.substring(r, n),
				i: a
			};
			n = a;
		} else if (a === 63) n = Gr(e, "?>", n + 1, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 45 && e.charCodeAt(n + 3) === 45) n = Gr(e, "-->", n + 3, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 91) n = Gr(e, "]]>", n, "StopNode is not closed.") - 2;
		else {
			let r = qr(e, n, !1);
			r && ((r && r.tagName) === t && r.tagExp[r.tagExp.length - 1] !== "/" && i++, n = r.closeIndex);
		}
	}
}
function Yr(e, t, n) {
	if (t && typeof e == "string") {
		let t = e.trim();
		return t === "true" || t !== "false" && ar(e, n);
	}
	return zt(e) ? e : "";
}
function Xr(e, t, n, r) {
	if (e) {
		let r = e(t);
		n === t && (n = r), t = r;
	}
	return t = Zr(t, r), {
		tagName: t,
		tagExp: n
	};
}
function Zr(e, t) {
	if (Vt.includes(e)) throw Error(`[SECURITY] Invalid name: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
	return Bt.includes(e) ? t.onDangerousProperty(e) : e;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/node2json.js
var Qr = Dn.getMetaDataSymbol();
function $r(e, t) {
	if (!e || typeof e != "object") return {};
	if (!t) return e;
	let n = {};
	for (let r in e) if (r.startsWith(t)) {
		let i = r.substring(t.length);
		n[i] = e[r];
	} else n[r] = e[r];
	return n;
}
function ei(e, t, n, r) {
	return ti(e, t, n, r);
}
function ti(e, t, n, r) {
	let i, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = ni(s);
		if (c !== void 0 && c !== t.textNodeName) {
			let e = $r(s[":@"] || {}, t.attributeNamePrefix);
			n.push(c, e);
		}
		if (c === t.textNodeName) i === void 0 ? i = s[c] : i += "" + s[c];
		else if (c === void 0) continue;
		else if (s[c]) {
			let e = ti(s[c], t, n, r), i = ii(e, t);
			if (Object.keys(e).length === 0 && t.alwaysCreateTextNode && (e[t.textNodeName] = ""), s[":@"] ? ri(e, s[":@"], r, t) : Object.keys(e).length === 1 && e[t.textNodeName] !== void 0 && !t.alwaysCreateTextNode ? e = e[t.textNodeName] : Object.keys(e).length === 0 && (t.alwaysCreateTextNode ? e[t.textNodeName] = "" : e = ""), s[Qr] !== void 0 && typeof e == "object" && e && (e[Qr] = s[Qr]), a[c] !== void 0 && Object.prototype.hasOwnProperty.call(a, c)) Array.isArray(a[c]) || (a[c] = [a[c]]), a[c].push(e);
			else {
				let n = t.jPath ? r.toString() : r;
				a[c] = t.isArray(c, n, i) ? [e] : e;
			}
			c !== void 0 && c !== t.textNodeName && n.pop();
		}
	}
	return typeof i == "string" ? i.length > 0 && (a[t.textNodeName] = i) : i !== void 0 && (a[t.textNodeName] = i), a;
}
function ni(e) {
	let t = Object.keys(e);
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n !== ":@") return n;
	}
}
function ri(e, t, n, r) {
	if (t) {
		let i = Object.keys(t), a = i.length;
		for (let o = 0; o < a; o++) {
			let a = i[o], s = a.startsWith(r.attributeNamePrefix) ? a.substring(r.attributeNamePrefix.length) : a, c = r.jPath ? n.toString() + "." + s : n;
			e[a] = r.isArray(a, c, !0, !0) ? [t[a]] : t[a];
		}
	}
}
function ii(e, t) {
	let { textNodeName: n } = t, r = Object.keys(e).length;
	return !!(r === 0 || r === 1 && (e[n] || typeof e[n] == "boolean" || e[n] === 0));
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/XMLParser.js
var ai = class {
	constructor(e) {
		this.externalEntities = {}, this.options = Tn(e);
	}
	parse(e, t) {
		if (typeof e != "string" && e.toString) e = e.toString();
		else if (typeof e != "string") throw Error("XML data is accepted in String or Bytes[] form.");
		if (t) {
			t === !0 && (t = {});
			let n = Ut(e, t);
			if (n !== !0) throw Error(`${n.err.msg}:${n.err.line}:${n.err.col}`);
		}
		let n = new Pr(this.options, this.externalEntities), r = n.parseXml(e);
		return this.options.preserveOrder || r === void 0 ? r : ei(r, this.options, n.matcher, n.readonlyMatcher);
	}
	addEntity(e, t) {
		if (t.indexOf("&") !== -1) throw Error("Entity value can't have '&'");
		if (e.indexOf("&") !== -1 || e.indexOf(";") !== -1) throw Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
		if (t === "&") throw Error("An entity with value '&' is not permitted");
		this.externalEntities[e] = t;
	}
	static getMetaDataSymbol() {
		return Dn.getMetaDataSymbol();
	}
};
//#endregion
//#region node_modules/fast-xml-builder/src/util.js
function oi(e) {
	return typeof e == "number" && Object.is(e, -0) ? "-0" : String(e);
}
function si(e) {
	return oi(e).replace(/--/g, "- -").replace(/--/g, "- -").replace(/-$/, "- ");
}
function ci(e) {
	return oi(e).replace(/\]\]>/g, "]]]]><![CDATA[>");
}
function li(e) {
	return oi(e).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
//#endregion
//#region node_modules/fast-xml-builder/src/orderedJs2Xml.js
var ui = "\n";
function di(e, t) {
	if (!Array.isArray(e) || e.length === 0) return "1.0";
	let n = e[0];
	if (vi(n) === "?xml") {
		let e = n[":@"];
		if (e) {
			let n = t.attributeNamePrefix + "version";
			if (e[n]) return e[n];
		}
	}
	return "1.0";
}
function fi(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
function pi(e, t) {
	let n = "";
	t.format && (n = ui);
	let r = [];
	if (t.stopNodes && Array.isArray(t.stopNodes)) for (let e = 0; e < t.stopNodes.length; e++) {
		let n = t.stopNodes[e];
		typeof n == "string" ? r.push(new fr(n)) : n instanceof fr && r.push(n);
	}
	let i = zn("qName", { xmlVersion: di(e, t) }), a = new hr();
	return mi(e, t, n, a, r, i);
}
function mi(e, t, n, r, i, a) {
	let o = "", s = !1;
	if (t.maxNestedTags && r.getDepth() > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) {
		if (e != null) {
			let n = oi(e);
			return n = xi(n, t), n;
		}
		return "";
	}
	for (let c = 0; c < e.length; c++) {
		let l = e[c], u = vi(l);
		if (u === void 0) continue;
		let d = u === t.textNodeName || u === t.cdataPropName || u === t.commentPropName || u[0] === "?" ? u : fi(u, !1, t, r, a), f = hi(l[":@"], t);
		r.push(d, f);
		let p = bi(r, i);
		if (d === t.textNodeName) {
			let e = l[u];
			p || (e = t.tagValueProcessor(d, e), e = xi(e, t)), e = oi(e), s && (o += n), o += e, s = !1, r.pop();
			continue;
		}
		if (d === t.cdataPropName) {
			s && (o += n);
			let e = l[u][0][t.textNodeName], i = ci(e);
			o += `<![CDATA[${i}]]>`, s = !1, r.pop();
			continue;
		}
		if (d === t.commentPropName) {
			let e = l[u][0][t.textNodeName], i = si(e);
			o += n + `<!--${i}-->`, s = !0, r.pop();
			continue;
		}
		if (d[0] === "?") {
			let e = yi(l[":@"], t, p, r, a);
			o += (d === "?xml" ? "" : n) + `<${d}${e}?>`, s = !0, r.pop();
			continue;
		}
		let m = n;
		m !== "" && (m += t.indentBy);
		let h = n + `<${d}${yi(l[":@"], t, p, r, a)}`, g;
		g = p ? gi(l[u], t) : mi(l[u], t, m, r, i, a), t.unpairedTags.indexOf(d) === -1 ? (!g || g.length === 0) && t.suppressEmptyNode ? o += h + "/>" : g && g.endsWith(">") ? o += h + `>${g}${n}</${d}>` : (o += h + ">", g && n !== "" && (g.includes("/>") || g.includes("</")) ? o += n + t.indentBy + g + n : o += g, o += `</${d}>`) : t.suppressUnpairedNode ? o += h + ">" : o += h + "/>", s = !0, r.pop();
	}
	return o;
}
function hi(e, t) {
	if (!e || t.ignoreAttributes) return null;
	let n = {}, r = !1;
	for (let i in e) {
		if (!Object.prototype.hasOwnProperty.call(e, i)) continue;
		let a = i.startsWith(t.attributeNamePrefix) ? i.substr(t.attributeNamePrefix.length) : i;
		n[a] = li(e[i]), r = !0;
	}
	return r ? n : null;
}
function gi(e, t) {
	if (!Array.isArray(e)) return e == null ? "" : oi(e);
	let n = "";
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = vi(i);
		if (a === t.textNodeName) n += oi(i[a]);
		else if (a === t.cdataPropName) n += i[a][0][t.textNodeName];
		else if (a === t.commentPropName) n += i[a][0][t.textNodeName];
		else if (a && a[0] === "?") continue;
		else if (a) {
			let e = _i(i[":@"], t), r = gi(i[a], t);
			!r || r.length === 0 ? n += `<${a}${e}/>` : n += `<${a}${e}>${r}</${a}>`;
		}
	}
	return n;
}
function _i(e, t) {
	let n = "";
	if (e && !t.ignoreAttributes) for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = e[r];
		i === !0 && t.suppressBooleanAttributes ? n += ` ${r.substr(t.attributeNamePrefix.length)}` : n += ` ${r.substr(t.attributeNamePrefix.length)}="${li(i)}"`;
	}
	return n;
}
function vi(e) {
	let t = Object.keys(e);
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (Object.prototype.hasOwnProperty.call(e, r) && r !== ":@") return r;
	}
}
function yi(e, t, n, r, i) {
	let a = "";
	if (e && !t.ignoreAttributes) for (let o in e) {
		if (!Object.prototype.hasOwnProperty.call(e, o)) continue;
		let s = o.substr(t.attributeNamePrefix.length), c = n ? s : fi(s, !0, t, r, i), l;
		n ? l = e[o] : (l = t.attributeValueProcessor(o, e[o]), l = xi(l, t)), l === !0 && t.suppressBooleanAttributes ? a += ` ${c}` : a += ` ${c}="${li(l)}"`;
	}
	return a;
}
function bi(e, t) {
	if (!t || t.length === 0) return !1;
	for (let n = 0; n < t.length; n++) if (e.matches(t[n])) return !0;
	return !1;
}
function xi(e, t) {
	if (e && e.length > 0 && t.processEntities) for (let n = 0; n < t.entities.length; n++) {
		let r = t.entities[n];
		e = e.replace(r.regex, r.val);
	}
	return e;
}
//#endregion
//#region node_modules/fast-xml-builder/src/ignoreAttributes.js
function Si(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/fast-xml-builder/src/fxb.js
var Ci = {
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
function wi(e) {
	if (this.options = Object.assign({}, Ci, e), this.options.stopNodes && Array.isArray(this.options.stopNodes) && (this.options.stopNodes = this.options.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), this.stopNodeExpressions = [], this.options.stopNodes && Array.isArray(this.options.stopNodes)) for (let e = 0; e < this.options.stopNodes.length; e++) {
		let t = this.options.stopNodes[e];
		typeof t == "string" ? this.stopNodeExpressions.push(new fr(t)) : t instanceof fr && this.stopNodeExpressions.push(t);
	}
	this.options.ignoreAttributes === !0 || this.options.attributesGroupName ? this.isAttribute = function() {
		return !1;
	} : (this.ignoreAttributesFn = Si(this.options.ignoreAttributes), this.attrPrefixLen = this.options.attributeNamePrefix.length, this.isAttribute = ki), this.processTextOrObjNode = Di, this.options.format ? (this.indentate = Oi, this.tagEndChar = ">\n", this.newLine = "\n") : (this.indentate = function() {
		return "";
	}, this.tagEndChar = ">", this.newLine = "");
}
function Ti(e, t) {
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
function Ei(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
wi.prototype.build = function(e) {
	if (this.options.preserveOrder) return pi(e, this.options);
	{
		Array.isArray(e) && this.options.arrayNodeName && this.options.arrayNodeName.length > 1 && (e = { [this.options.arrayNodeName]: e });
		let t = new hr(), n = zn("qName", { xmlVersion: Ti(e, this.options) });
		return this.j2x(e, 0, t, n).val;
	}
}, wi.prototype.j2x = function(e, t, n, r) {
	let i = "", a = "";
	if (this.options.maxNestedTags && n.getDepth() >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	let o = this.options.jPath ? n.toString() : n, s = this.checkStopNode(n);
	for (let c in e) {
		if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
		let l = c === this.options.textNodeName || c === this.options.cdataPropName || c === this.options.commentPropName || this.options.attributesGroupName && c === this.options.attributesGroupName || this.isAttribute(c) || c[0] === "?" ? c : Ei(c, !1, this.options, n, r);
		if (e[c] === void 0) this.isAttribute(c) && (a += "");
		else if (e[c] === null) this.isAttribute(c) || l === this.options.cdataPropName || l === this.options.commentPropName ? a += "" : l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
		else if (e[c] instanceof Date) a += this.buildTextValNode(e[c], l, "", t, n);
		else if (typeof e[c] != "object") {
			let u = this.isAttribute(c);
			if (u && !this.ignoreAttributesFn(u, o)) {
				let t = Ei(u, !0, this.options, n, r);
				i += this.buildAttrPairStr(t, oi(e[c]), s);
			} else if (!u) {
				if (c === this.options.textNodeName) {
					let t = this.options.tagValueProcessor(c, oi(e[c]));
					a += this.replaceEntitiesValue(t);
				} else {
					n.push(l);
					let r = this.checkStopNode(n);
					if (n.pop(), r) {
						let n = oi(e[c]);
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
						e = this.replaceEntitiesValue(e), e = oi(e), o += e;
					} else {
						n.push(l);
						let e = this.checkStopNode(n);
						if (n.pop(), e) {
							let e = oi(i);
							o += e === "" ? this.indentate(t) + "<" + l + this.closeTag(l) + this.tagEndChar : this.indentate(t) + "<" + l + ">" + e + "</" + l + this.tagEndChar;
						} else o += this.buildTextValNode(i, l, "", t, n);
					}
				}
			}
			this.options.oneListGroup && (o = this.buildObjectNode(o, l, s, t)), a += o;
		} else if (this.options.attributesGroupName && c === this.options.attributesGroupName) {
			let t = Object.keys(e[c]), a = t.length;
			for (let o = 0; o < a; o++) {
				let a = Ei(t[o], !0, this.options, n, r);
				i += this.buildAttrPairStr(a, oi(e[c][t[o]]), s);
			}
		} else a += this.processTextOrObjNode(e[c], l, t, n, r);
	}
	return {
		attrStr: i,
		val: a
	};
}, wi.prototype.buildAttrPairStr = function(e, t, n) {
	return n || (t = this.options.attributeValueProcessor(e, oi(t)), t = this.replaceEntitiesValue(t)), this.options.suppressBooleanAttributes && t === "true" ? " " + e : " " + e + "=\"" + li(t) + "\"";
};
function Di(e, t, n, r, i) {
	let a = this.extractAttributes(e);
	if (r.push(t, a), this.checkStopNode(r)) {
		let i = this.buildRawContent(e), a = this.buildAttributesForStopNode(e);
		return r.pop(), this.buildObjectNode(i, t, a, n);
	}
	let o = this.j2x(e, n + 1, r, i);
	return r.pop(), t[0] === "?" ? this.buildTextValNode("", t, o.attrStr, n, r) : e[this.options.textNodeName] !== void 0 && Object.keys(e).length === 1 ? this.buildTextValNode(e[this.options.textNodeName], t, o.attrStr, n, r) : this.buildObjectNode(o.val, t, o.attrStr, n);
}
wi.prototype.extractAttributes = function(e) {
	if (!e || typeof e != "object") return null;
	let t = {}, n = !1;
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let r = e[this.options.attributesGroupName];
		for (let e in r) {
			if (!Object.prototype.hasOwnProperty.call(r, e)) continue;
			let i = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e;
			t[i] = li(r[e]), n = !0;
		}
	} else for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = this.isAttribute(r);
		i && (t[i] = li(e[r]), n = !0);
	}
	return n ? t : null;
}, wi.prototype.buildRawContent = function(e) {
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
}, wi.prototype.buildAttributesForStopNode = function(e) {
	if (!e || typeof e != "object") return "";
	let t = "";
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let n = e[this.options.attributesGroupName];
		for (let e in n) {
			if (!Object.prototype.hasOwnProperty.call(n, e)) continue;
			let r = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e, i = n[e];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + li(i) + "\"";
		}
	} else for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n)) continue;
		let r = this.isAttribute(n);
		if (r) {
			let i = e[n];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + li(i) + "\"";
		}
	}
	return t;
}, wi.prototype.buildObjectNode = function(e, t, n, r) {
	if (e === "") return t[0] === "?" ? this.indentate(r) + "<" + t + n + "?" + this.tagEndChar : this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar;
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = "</" + t + this.tagEndChar, a = "";
		return t[0] === "?" && (a = "?", i = ""), (n || n === "") && e.indexOf("<") === -1 ? this.indentate(r) + "<" + t + n + a + ">" + e + i : this.options.commentPropName !== !1 && t === this.options.commentPropName && a.length === 0 ? this.indentate(r) + `<!--${si(e)}-->` + this.newLine : this.indentate(r) + "<" + t + n + a + this.tagEndChar + e + this.indentate(r) + i;
	}
}, wi.prototype.closeTag = function(e) {
	let t = "";
	return this.options.unpairedTags.indexOf(e) === -1 ? t = this.options.suppressEmptyNode ? "/" : `></${e}` : this.options.suppressUnpairedNode || (t = "/"), t;
}, wi.prototype.checkStopNode = function(e) {
	if (!this.stopNodeExpressions || this.stopNodeExpressions.length === 0) return !1;
	for (let t = 0; t < this.stopNodeExpressions.length; t++) if (e.matches(this.stopNodeExpressions[t])) return !0;
	return !1;
}, wi.prototype.buildTextValNode = function(e, t, n, r, i) {
	if (this.options.cdataPropName !== !1 && t === this.options.cdataPropName) {
		let t = ci(e);
		return this.indentate(r) + `<![CDATA[${t}]]>` + this.newLine;
	}
	if (this.options.commentPropName !== !1 && t === this.options.commentPropName) {
		let t = si(e);
		return this.indentate(r) + `<!--${t}-->` + this.newLine;
	}
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = this.options.tagValueProcessor(t, e);
		return i = this.replaceEntitiesValue(i), i = oi(i), i === "" ? this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar : this.indentate(r) + "<" + t + n + ">" + i + "</" + t + this.tagEndChar;
	}
}, wi.prototype.replaceEntitiesValue = function(e) {
	if (e && e.length > 0 && this.options.processEntities) for (let t = 0; t < this.options.entities.length; t++) {
		let n = this.options.entities[t];
		e = e.replace(n.regex, n.val);
	}
	return e;
};
function Oi(e) {
	return this.options.indentBy.repeat(e);
}
function ki(e) {
	return e.startsWith(this.options.attributeNamePrefix) && e !== this.options.textNodeName ? e.substr(this.attrPrefixLen) : !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js
var Ai = wi;
//#endregion
//#region web/mapper/upstream/packages/gpx/src/portable-route-data.ts
function ji(e) {
	return {
		version: 1,
		closed: e.closed,
		style: e.style,
		annotationTypes: e.annotationTypes,
		sections: e.sections.flatMap((t) => {
			let n = ge(e, t.start), r = ge(e, t.end);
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
			let n = ge(e, t.anchor);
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
function Mi(e) {
	if (typeof e == "string") try {
		let t = JSON.parse(e);
		return Ni(t) ? t : void 0;
	} catch {
		return;
	}
}
function Ni(e) {
	return Bi(e) ? e.version === 1 && typeof e.closed == "boolean" && I(e.style) && Array.isArray(e.annotationTypes) && e.annotationTypes.every(Pi) && Array.isArray(e.sections) && e.sections.every(Fi) && Array.isArray(e.markers) && e.markers.every(Ii) : !1;
}
function Pi(e) {
	return Bi(e) && typeof e.id == "string" && typeof e.label == "string" && typeof e.color == "string" && R(e.icon);
}
function Fi(e) {
	return Bi(e) && typeof e.id == "string" && Li(e.startOffset) && Li(e.endOffset) && R(e.annotationTypeId) && R(e.name) && (e.style === void 0 || I(e.style)) && (e.data === void 0 || Bi(e.data));
}
function Ii(e) {
	return Bi(e) && typeof e.id == "string" && Li(e.offset) && R(e.kind) && R(e.annotationTypeId) && R(e.label) && (e.data === void 0 || Bi(e.data));
}
function I(e) {
	return Bi(e) ? R(e.color) && R(e.casingColor) && R(e.gradientColor) && (e.colorBy === void 0 || e.colorBy === "grade") && (e.gradientColors === void 0 || Array.isArray(e.gradientColors) && e.gradientColors.length <= 8 && e.gradientColors.every((e) => typeof e == "string")) && (e.gradientMode === void 0 || [
		"blend",
		"bands",
		"ribbon"
	].includes(e.gradientMode)) && (e.direction === void 0 || L(e.direction)) && Ri(e.opacity) && Ri(e.width) && (e.dash === void 0 || Array.isArray(e.dash) && e.dash.every(zi)) : !1;
}
function L(e) {
	return Bi(e) && (e.enabled === void 0 || typeof e.enabled == "boolean") && R(e.color) && R(e.haloColor) && Ri(e.haloWidth) && R(e.icon);
}
function Li(e) {
	return zi(e) && e >= 0 && e <= 1;
}
function R(e) {
	return e === void 0 || typeof e == "string";
}
function Ri(e) {
	return e === void 0 || zi(e);
}
function zi(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function Bi(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/export-gpx-route.ts
var Vi = new Ai({
	attributeNamePrefix: "@_",
	format: !0,
	ignoreAttributes: !1,
	suppressEmptyNode: !0
});
function Hi(t, n = {}) {
	let r = m(e(t), n.repeats, n.laps), i = r.points();
	if (i.length < 2) throw Error("A route requires at least two points to export.");
	let a = ji(t), o = r.spans.length > 1, s = /* @__PURE__ */ new Map(), c = (e, t) => r.distanceMeters > 0 ? (t.outputStartM + (e - t.startOffset) * r.baseDistance) / r.distanceMeters : 0, l = {
		...a,
		sections: r.spans.flatMap((e, t) => a.sections.flatMap((n) => {
			let r = Math.max(n.startOffset, e.startOffset), i = Math.min(n.endOffset, e.endOffset);
			return i > r ? [{
				...n,
				id: o ? `${n.id}-pass-${t + 1}` : n.id,
				startOffset: c(r, e),
				endOffset: c(i, e)
			}] : [];
		})),
		markers: a.markers.flatMap((e) => {
			let t = /* @__PURE__ */ new Set(), n = r.pointAtOffset(e.offset).coordinate;
			return r.spans.flatMap((r, i) => {
				if (e.offset < r.startOffset || e.offset > r.endOffset) return [];
				let a = c(e.offset, r), l = a.toFixed(10);
				if (t.has(l)) return [];
				t.add(l);
				let u = o ? `pass-${i + 1}:${e.id}` : e.id;
				return s.set(u, n), [{
					...e,
					id: u,
					offset: a
				}];
			});
		})
	};
	return Vi.build({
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
				name: t.name,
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
				name: t.name,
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
var Ui = class extends Error {
	constructor(e) {
		super(e), this.name = "GpxParseError";
	}
}, Wi = new ai({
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
function Gi(e) {
	let t;
	try {
		t = Wi.parse(e);
	} catch (e) {
		throw new Ui(e instanceof Error ? e.message : "GPX could not be parsed.");
	}
	let n = qi(qi(t).gpx), r = Ji(n.trk)[0], i = Ji(n.rte)[0], a = (r ? Ji(r.trkseg).flatMap((e) => Ji(e.trkpt)) : i ? Ji(i.rtept) : []).flatMap(Ki);
	if (a.length < 2) throw new Ui("A GPX route requires at least two valid points.");
	let o = Xi(r?.name ?? i?.name), s = Mi(qi(qi(n.metadata).extensions).route);
	return {
		...o ? { name: o } : {},
		points: a,
		...s ? { routeData: s } : {}
	};
}
function Ki(e) {
	let t = Yi(e.lat), n = Yi(e.lon);
	if (t === void 0 || n === void 0) return [];
	let r = Yi(e.ele);
	return [{
		coordinate: pe(n, t),
		...r === void 0 ? {} : { elevation: r }
	}];
}
function qi(e) {
	return typeof e == "object" && e ? e : {};
}
function Ji(e) {
	return Array.isArray(e) ? e.map(qi) : [];
}
function Yi(e) {
	let t = typeof e == "number" ? e : typeof e == "string" && e.trim() ? Number(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
}
function Xi(e) {
	return typeof e == "string" && e.trim() ? e.trim() : void 0;
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/import-gpx-route.ts
function Zi(e, t) {
	let n = Gi(e), r = t.createId ?? (() => crypto.randomUUID()), i = O({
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
		closed: n.routeData?.closed ?? Qi(a.coordinate, o.coordinate),
		geometryLocked: !0,
		waypoints: [s, c],
		segments: [{
			id: d,
			startWaypointId: s.id,
			endWaypointId: c.id,
			geometry: l,
			source: { providerId: "gpx" },
			distanceMeters: Oe(l),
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
			let t = j(f, e.startOffset), n = j(f, e.endOffset);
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
			let t = j(f, e.offset);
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
function Qi(e, t) {
	return e.longitude === t.longitude && e.latitude === t.latitude;
}
//#endregion
//#region web/mapper/upstream/editor/GpxTools.tsx
function $i({ editor: e, route: t }) {
	let [n, r] = (0, P.useState)();
	async function a(n) {
		let i = n.target.files?.[0];
		if (i) try {
			if (i.size > 5242880) throw Error("Choose a GPX file smaller than 5 MiB.");
			e.replaceDocument(Zi(await i.text(), { id: t.id })), r(void 0);
		} catch (e) {
			r(jt(e, "GPX import failed."));
		} finally {
			n.target.value = "";
		}
	}
	function o() {
		let e = URL.createObjectURL(new Blob([Hi(t, s(t))], { type: "application/gpx+xml" })), n = document.createElement("a");
		n.href = e, n.download = `${t.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route"}.gpx`, n.click(), URL.revokeObjectURL(e);
	}
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "GPX import & export" }), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "control-body",
			children: [
				/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Import GPX", /* @__PURE__ */ (0, F.jsx)("input", {
					type: "file",
					accept: ".gpx,application/gpx+xml",
					onChange: (e) => void a(e)
				})] }),
				/* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					disabled: !t.segments.length || !!i(t),
					onClick: o,
					children: "Export GPX"
				}),
				n && /* @__PURE__ */ (0, F.jsx)("p", {
					role: "alert",
					children: n
				}),
				t.geometryLocked && /* @__PURE__ */ (0, F.jsxs)("p", { children: [
					"Imported geometry is locked.",
					" ",
					/* @__PURE__ */ (0, F.jsx)("button", {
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
function ea({ registry: e, context: t, defaultActions: n = [], title: r, className: i, style: a, anchorPoint: o, boundary: s, renderIcon: c, onClose: l, children: u }) {
	let d = (0, P.useRef)(null), [f, p] = (0, P.useState)({
		left: 8,
		top: 8
	});
	(0, P.useLayoutEffect)(() => {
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
	let [m, h] = (0, P.useState)(), [g, _] = (0, P.useState)(), v = e.resolve(t, n);
	(0, P.useEffect)(() => {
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
	let b = /* @__PURE__ */ (0, F.jsxs)("div", {
		ref: d,
		className: i,
		style: o ? {
			...a,
			...f
		} : a,
		role: "dialog",
		"aria-label": "Route actions",
		children: [
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "route-context-menu-header",
				children: [r && /* @__PURE__ */ (0, F.jsx)("strong", { children: r }), /* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					"aria-label": "Close route actions",
					onClick: l,
					children: "×"
				})]
			}),
			u,
			v.map((e, t) => /* @__PURE__ */ (0, F.jsxs)("button", {
				type: "button",
				className: e.tone === "danger" ? "is-danger" : void 0,
				"data-action-group": e.group,
				"data-group-start": t > 0 && v[t - 1]?.group !== e.group ? "true" : void 0,
				disabled: e.disabled || m !== void 0,
				onClick: () => y(e),
				children: [e.icon && c?.(e.icon), /* @__PURE__ */ (0, F.jsx)("span", { children: m === e.id ? "Working…" : e.label })]
			}, e.id)),
			g && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: g
			})
		]
	});
	return s ? (0, rt.createPortal)(b, document.body) : b;
}
//#endregion
//#region web/mapper/upstream/packages/react/src/RouteMap.tsx
function ta({ document: e, renderer: t, ref: n, className: r, focusCoordinate: i, routeAlternatives: a = [], waypointsVisible: o = !0, onMapClick: s, onRendererError: c, onSegmentMove: l, onTargetActivate: u, onWaypointMove: d, onMarkerMove: f, onSectionBoundaryMove: p }) {
	let m = (0, P.useRef)(null), h = (0, P.useRef)(null), g = (0, P.useRef)({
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
	}, (0, P.useImperativeHandle)(n, () => ({
		fitToRoute: () => h.current?.fitToRoute(),
		focus: (e) => h.current?.focus(e)
	}), []), (0, P.useEffect)(() => {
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
	}, [t]), (0, P.useEffect)(() => {
		h.current?.setRouteAlternatives?.(a);
	}, [a]), (0, P.useEffect)(() => {
		h.current?.setWaypointVisibility?.(o);
	}, [o]), (0, P.useEffect)(() => {
		h.current?.setDocument(e);
	}, [e]), (0, P.useEffect)(() => {
		i && h.current?.focus(i);
	}, [i]), /* @__PURE__ */ (0, F.jsx)("div", {
		"aria-label": "Route map",
		className: r,
		ref: m,
		role: "region"
	});
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-editor-history-shortcuts.ts
function na(e) {
	(0, P.useEffect)(() => {
		function t(t) {
			(t.metaKey || t.ctrlKey) && t.key.toLowerCase() === "z" && (ra(t.target) || (t.preventDefault(), t.shiftKey ? e.redo() : e.undo()));
		}
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [e]);
}
function ra(e) {
	return e instanceof HTMLElement && (e.isContentEditable || [
		"INPUT",
		"SELECT",
		"TEXTAREA"
	].includes(e.tagName));
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-draft.ts
function ia(e, t, n = 500) {
	let [r, i] = (0, P.useState)("loading");
	return (0, P.useEffect)(() => {
		let r = !1, a, o, s = e.document;
		return t.load(e.document.id).then(async (c) => {
			r || (c && e.document === s ? (e.replaceDocument(c), i("recovered")) : (e.document !== s && await t.save(e.document), i("ready")), o = e.subscribe((e) => {
				a && clearTimeout(a), a = setTimeout(() => {
					t.save(e).then(() => {
						r || i((e) => e === "error" ? "ready" : e);
					}).catch(() => {
						r || i("error");
					});
				}, n);
			}));
		}).catch(() => {
			r || i("error");
		}), () => {
			r = !0, a && clearTimeout(a), o?.();
		};
	}, [
		n,
		e,
		t
	]), r;
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-editor.ts
function aa(e) {
	let t = (0, P.useCallback)((t) => e.subscribe(() => t()), [e]), n = (0, P.useCallback)(() => e.document, [e]);
	return (0, P.useSyncExternalStore)(t, n, n);
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-planner.ts
function oa(e) {
	return (0, P.useSyncExternalStore)((t) => e.subscribe(t), () => e.state);
}
//#endregion
//#region web/mapper/route-color-presets.ts
var sa = [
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
	},
	{
		id: "mono",
		label: "Mono",
		colors: [
			"#111111",
			"#6b6b6b",
			"#d9d9d9"
		],
		mode: "blend"
	}
];
function ca(e) {
	let { colors: t } = e;
	return e.mode === "blend" ? `linear-gradient(90deg, ${t.join(", ")})` : `linear-gradient(180deg, ${t.map((e, n) => `${e} ${n / t.length * 100}% ${(n + 1) / t.length * 100}%`).join(", ")})`;
}
//#endregion
//#region web/mapper/upstream/editor/RouteStyleEditor.tsx
var la = "#285b4d", ua = ["#285b4d", "#e4572e"], da = [
	{
		id: "solid",
		label: "Solid"
	},
	{
		id: "colors",
		label: "Colours"
	},
	{
		id: "grade",
		label: "Steepness"
	}
], fa = [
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
function pa({ editor: e, route: t }) {
	let n = oe(t.style), r = t.style.colorBy === "grade" ? "grade" : n ? "colors" : "solid", i = t.style.gradientMode ?? "blend", a = (t, n) => e.execute({
		type: "route.style.update",
		style: t
	}, n ? { historyGroup: n } : void 0), o = (e, t) => a({
		gradientColors: e,
		gradientColor: void 0
	}, t), s = (e) => a({
		colorBy: e === "grade" ? "grade" : void 0,
		gradientColors: e === "colors" ? n ?? ua : void 0,
		gradientColor: void 0
	});
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "Route appearance" }), /* @__PURE__ */ (0, F.jsxs)("section", {
			className: "control-body route-appearance",
			"aria-label": "Route appearance",
			children: [
				/* @__PURE__ */ (0, F.jsx)("div", {
					className: "route-appearance__modes",
					role: "radiogroup",
					"aria-label": "Route colour",
					children: da.map((e) => /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": r === e.id,
						onClick: () => r !== e.id && s(e.id),
						children: e.label
					}, e.id))
				}),
				r === "solid" && /* @__PURE__ */ (0, F.jsxs)("label", { children: ["Route color", /* @__PURE__ */ (0, F.jsx)(at, {
					"aria-label": "Route color",
					value: t.style.color ?? la,
					onChange: (e, t) => a({ color: e }, t)
				})] }),
				r === "colors" && n && /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
					/* @__PURE__ */ (0, F.jsx)("div", {
						className: "route-presets",
						role: "group",
						"aria-label": "Colour presets",
						children: sa.map((e) => /* @__PURE__ */ (0, F.jsxs)("button", {
							type: "button",
							className: "route-preset",
							title: e.label,
							"aria-pressed": n.length === e.colors.length && n.every((t, n) => t.toLowerCase() === e.colors[n]),
							onClick: () => a({
								gradientColors: e.colors,
								gradientMode: e.mode,
								gradientColor: void 0
							}),
							children: [/* @__PURE__ */ (0, F.jsx)("span", {
								className: "route-preset__swatch",
								style: { background: ca(e) },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, F.jsx)("span", { children: e.label })]
						}, e.id))
					}),
					/* @__PURE__ */ (0, F.jsx)("ol", {
						className: "route-color-list",
						"aria-label": "Route colours",
						children: n.map((e, t) => /* @__PURE__ */ (0, F.jsxs)("li", { children: [
							/* @__PURE__ */ (0, F.jsx)(at, {
								"aria-label": `Colour ${t + 1}`,
								value: e,
								onChange: (e, r) => o(n.map((n, r) => r === t ? e : n), r)
							}),
							/* @__PURE__ */ (0, F.jsx)("button", {
								type: "button",
								className: "route-color-list__icon",
								"aria-label": `Move colour ${t + 1} up`,
								title: "Move up",
								disabled: t === 0,
								onClick: () => o(n.map((e, r) => r === t - 1 ? n[t] : r === t ? n[t - 1] : e)),
								children: "↑"
							}),
							/* @__PURE__ */ (0, F.jsx)("button", {
								type: "button",
								className: "route-color-list__icon",
								"aria-label": `Remove colour ${t + 1}`,
								title: "Remove",
								disabled: n.length <= 2,
								onClick: () => o(n.filter((e, n) => n !== t)),
								children: "×"
							})
						] }, t))
					}),
					/* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						disabled: n.length >= 8,
						onClick: () => o([...n, n.at(-1) ?? la]),
						children: n.length >= 8 ? "Up to 8 colours" : "Add colour"
					}),
					/* @__PURE__ */ (0, F.jsx)("div", {
						className: "route-appearance__modes",
						role: "radiogroup",
						"aria-label": "How colours are drawn",
						children: fa.map((e) => /* @__PURE__ */ (0, F.jsx)("button", {
							type: "button",
							role: "radio",
							"aria-checked": i === e.id,
							onClick: () => i !== e.id && a({ gradientMode: e.id }),
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ (0, F.jsx)("p", {
						className: "control-hint",
						children: fa.find((e) => e.id === i).hint
					})
				] }),
				r === "grade" && /* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Blue is downhill, grey is gentle, amber is 3–6% and pink is 6% or steeper, matching the elevation profile. Needs elevation data; until then the route stays solid."
				})
			]
		})]
	});
}
//#endregion
//#region web/mapper/upstream/editor/MarkersEditor.tsx
function ma({ editor: e, route: t, kinds: n }) {
	return t.markers.length === 0 ? null : /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		open: !0,
		children: [/* @__PURE__ */ (0, F.jsxs)("summary", { children: ["Markers ", /* @__PURE__ */ (0, F.jsx)("small", { children: t.markers.length })] }), /* @__PURE__ */ (0, F.jsx)("section", {
			className: "control-body",
			"aria-label": "Markers",
			children: /* @__PURE__ */ (0, F.jsx)("ul", { children: t.markers.map((t, r) => /* @__PURE__ */ (0, F.jsxs)("li", {
				className: "marker-settings-row",
				children: [
					/* @__PURE__ */ (0, F.jsx)("input", {
						"aria-label": `Marker ${r + 1} label`,
						defaultValue: t.label ?? "",
						placeholder: `Marker ${r + 1}`,
						onBlur: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							label: n.target.value.trim() || null
						})
					}, `${t.id}:${t.label}`),
					/* @__PURE__ */ (0, F.jsxs)("select", {
						"aria-label": `Marker ${r + 1} kind`,
						value: t.kind ?? "",
						onChange: (n) => e.execute({
							type: "marker.update",
							markerId: t.id,
							kind: n.target.value || null
						}),
						children: [/* @__PURE__ */ (0, F.jsx)("option", {
							value: "",
							children: "Choose marker kind"
						}), n.values().map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					}),
					/* @__PURE__ */ (0, F.jsx)(ot, {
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
function ha({ provider: e, onResult: t, onCurrentLocation: n }) {
	let [r, i] = (0, P.useState)(""), [a, o] = (0, P.useState)([]), [s, c] = (0, P.useState)(!1), [l, u] = (0, P.useState)(), d = (0, P.useRef)(void 0), f = (0, P.useRef)(void 0), p = (0, P.useRef)(0), [m, h] = (0, P.useState)(!1), [g, _] = (0, P.useState)(-1), [v, y] = (0, P.useState)(!1);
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
				t === p.current && !n.signal.aborted && u(jt(e, "Location search failed."));
			} finally {
				t === p.current && c(!1);
			}
		}
	}
	(0, P.useEffect)(() => (f.current?.abort(), ++p.current, o([]), _(-1), c(!1), u(void 0), !m && !v && r.trim().length >= 3 && (d.current = setTimeout(() => void b(), 300)), () => {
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
	return /* @__PURE__ */ (0, F.jsxs)("section", {
		className: "control-card location-search",
		"aria-labelledby": "location-heading",
		children: [
			/* @__PURE__ */ (0, F.jsx)("h3", {
				id: "location-heading",
				children: e ? "Find a place" : "Add a place"
			}),
			e && /* @__PURE__ */ (0, F.jsxs)("form", {
				className: "inline-form",
				onSubmit: (e) => void S(e),
				children: [/* @__PURE__ */ (0, F.jsx)("input", {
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
				}), /* @__PURE__ */ (0, F.jsx)("button", {
					type: "submit",
					disabled: s || r.trim().length < 3,
					children: s ? "Searching…" : "Search"
				})]
			}),
			/* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				onClick: C,
				children: "Use current location"
			}),
			l && /* @__PURE__ */ (0, F.jsx)("p", {
				role: "alert",
				children: l
			}),
			a.length > 0 && /* @__PURE__ */ (0, F.jsx)("ol", {
				id: "place-results",
				role: "listbox",
				"aria-label": "Places",
				"aria-busy": s,
				children: a.map((e, t) => /* @__PURE__ */ (0, F.jsx)("li", {
					role: "presentation",
					children: /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						role: "option",
						id: `place-result-${t}`,
						"aria-selected": g === t,
						onClick: () => x(e),
						children: e.label
					})
				}, `${e.id}:${e.coordinate.longitude}:${e.coordinate.latitude}:${t}`))
			}),
			e && /* @__PURE__ */ (0, F.jsx)("small", { children: "Search © Mapbox" })
		]
	});
}
//#endregion
//#region web/mapper/upstream/editor/RouteLegend.tsx
function ga({ additionalEntries: e = [], route: t }) {
	if (t.segments.length === 0) return null;
	let n = fe(t);
	return /* @__PURE__ */ (0, F.jsx)("aside", {
		className: "route-legend",
		"aria-label": "Route legend",
		children: /* @__PURE__ */ (0, F.jsxs)("ul", { children: [
			/* @__PURE__ */ (0, F.jsxs)("li", {
				className: "route-legend-route",
				children: [/* @__PURE__ */ (0, F.jsx)("span", {
					className: "route-legend-line",
					style: { background: T(t) }
				}), /* @__PURE__ */ (0, F.jsx)("strong", { children: D(t) })]
			}),
			n.map((e) => /* @__PURE__ */ (0, F.jsxs)("li", { children: [/* @__PURE__ */ (0, F.jsx)("span", {
				className: "route-legend-marker",
				style: { background: e.color },
				children: e.icon ?? ""
			}), e.label] }, e.id)),
			e.map((e) => /* @__PURE__ */ (0, F.jsxs)("li", { children: [/* @__PURE__ */ (0, F.jsx)("span", {
				className: `route-legend-surface is-${e.decoration ?? "solid"}`,
				style: { backgroundColor: e.color }
			}), e.label] }, e.id))
		] })
	});
}
//#endregion
//#region web/mapper/upstream/editor/RouteVariantsEditor.tsx
function _a({ editor: e, route: t, compare: n, onCompareChange: r }) {
	let i = t.variants ?? [], a = i.find(({ id: e }) => e === t.activeVariantId);
	function o() {
		e.execute({
			type: "variant.add",
			name: i.length === 0 ? t.name : te(a?.name || t.name, i),
			color: i.length === 0 ? t.style.color : Mt[i.length % Mt.length]
		});
	}
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group route-variant-options",
		children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "Variant options" }), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "control-body",
			children: [
				i.length > 1 && /* @__PURE__ */ (0, F.jsxs)("label", {
					className: "compare-toggle",
					children: [/* @__PURE__ */ (0, F.jsx)("input", {
						type: "checkbox",
						checked: n,
						onChange: (e) => r(e.target.checked)
					}), "Compare variants on map"]
				}),
				a && /* @__PURE__ */ (0, F.jsxs)("fieldset", { children: [
					/* @__PURE__ */ (0, F.jsx)("legend", { children: "Active variant" }),
					/* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						disabled: t.geometryLocked || t.segments.length === 0,
						onClick: o,
						children: "Duplicate variant"
					}),
					/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Variant name", /* @__PURE__ */ (0, F.jsx)("input", {
						defaultValue: se(a.name),
						onBlur: (t) => {
							let n = t.target.value.trim();
							n && n !== a.name && e.execute({
								type: "variant.update",
								variantId: a.id,
								name: n
							});
						}
					}, `${a.id}:${a.name}`)] }),
					/* @__PURE__ */ (0, F.jsx)(ot, {
						label: "Remove variant",
						onClick: () => e.execute({
							type: "variant.remove",
							variantId: a.id
						})
					})
				] }),
				i.length === 0 && /* @__PURE__ */ (0, F.jsx)("button", {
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
function va({ name: e }) {
	let t = e.startsWith("marker") ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" }), /* @__PURE__ */ (0, F.jsx)("circle", {
		cx: "12",
		cy: "10",
		r: "2"
	})] }) : e.startsWith("branch") ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M6 3v5a4 4 0 0 0 4 4h8" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "m15 9 3 3-3 3" }),
		/* @__PURE__ */ (0, F.jsx)("path", { d: "M6 21v-5a4 4 0 0 1 4-4" })
	] }) : e.startsWith("section") ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "M4 16 9 6l6 12 5-10" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "M3 20h18" })] }) : e === "route.return" ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "M9 6 4 11l5 5" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "M4 11h11a5 5 0 0 1 0 10" })] }) : e.includes("refresh") ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("path", { d: "M20 7h-5V2" }), /* @__PURE__ */ (0, F.jsx)("path", { d: "M20 7a8 8 0 1 0 1 7" })] }) : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("circle", {
		cx: "12",
		cy: "12",
		r: "5"
	}), /* @__PURE__ */ (0, F.jsx)("path", { d: "M12 4V2M12 22v-2M4 12H2M22 12h-2" })] });
	return /* @__PURE__ */ (0, F.jsx)("svg", {
		className: "route-action-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: t
	});
}
//#endregion
//#region web/mapper/upstream/editor/MarkerKindIcon.tsx
function ya({ kind: e }) {
	return /* @__PURE__ */ (0, F.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ (0, F.jsx)("path", { d: {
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
function ba({ editor: e, route: t, markerId: n, kinds: r }) {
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
	return /* @__PURE__ */ (0, F.jsxs)("div", {
		className: "marker-kind-picker",
		children: [
			/* @__PURE__ */ (0, F.jsxs)("label", { children: [/* @__PURE__ */ (0, F.jsxs)("span", { children: ["Custom name ", /* @__PURE__ */ (0, F.jsx)("small", { children: "(optional)" })] }), /* @__PURE__ */ (0, F.jsx)("input", {
				defaultValue: i.label ?? "",
				placeholder: a?.label ?? "Name this stop",
				onBlur: (t) => e.execute({
					type: "marker.update",
					markerId: n,
					label: t.target.value.trim() || null
				})
			}, `${i.id}:${i.label}`)] }),
			/* @__PURE__ */ (0, F.jsx)("p", {
				className: "control-hint",
				children: "Choose a stop type"
			}),
			[...o].map(([t, r]) => /* @__PURE__ */ (0, F.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, F.jsx)("legend", { children: t }), /* @__PURE__ */ (0, F.jsx)("div", {
				className: "marker-kind-options",
				children: r.map((t) => /* @__PURE__ */ (0, F.jsxs)("button", {
					type: "button",
					"aria-pressed": i.kind === t.id,
					title: t.description,
					onClick: () => e.execute({
						type: "marker.update",
						markerId: n,
						kind: t.id
					}),
					children: [/* @__PURE__ */ (0, F.jsx)("span", {
						style: { background: t.presentation?.color ?? "#475569" },
						children: /* @__PURE__ */ (0, F.jsx)(ya, { kind: t.id })
					}), t.label]
				}, t.id))
			})] }, t)),
			a?.description && /* @__PURE__ */ (0, F.jsx)("p", {
				className: "control-hint",
				children: a.description
			}),
			a?.fields?.map((e) => /* @__PURE__ */ (0, F.jsx)("label", { children: e.type === "boolean" ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("input", {
				type: "checkbox",
				checked: i.data?.[e.key] === !0,
				onChange: (t) => l(e.key, t.target.checked)
			}), e.label] }) : e.type === "select" ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [e.label, /* @__PURE__ */ (0, F.jsxs)("select", {
				value: String(i.data?.[e.key] ?? ""),
				onChange: (t) => l(e.key, t.target.value),
				children: [/* @__PURE__ */ (0, F.jsx)("option", {
					value: "",
					children: "Not specified"
				}), e.options?.map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
					value: e.value,
					children: e.label
				}, e.value))]
			})] }) : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [e.label, /* @__PURE__ */ (0, F.jsx)("input", {
				type: e.type,
				defaultValue: String(i.data?.[e.key] ?? ""),
				placeholder: e.placeholder,
				onBlur: (t) => l(e.key, e.type === "number" ? Number.isFinite(t.target.valueAsNumber) ? t.target.valueAsNumber : void 0 : t.target.value)
			})] }) }, e.key)),
			(t.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, F.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, F.jsx)("legend", { children: "Show on routes" }), t.variants?.map((r) => {
				let i = r.id === t.activeVariantId;
				return /* @__PURE__ */ (0, F.jsxs)("label", { children: [
					/* @__PURE__ */ (0, F.jsx)("input", {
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
function xa({ route: e, enrichmentProvider: t, surfaceAnalysisAvailable: r, plannerStatus: i, hasUnroutedWaypoints: a }) {
	let o = e.segments.some(({ source: e }) => e?.providerId === "manual"), [s, c] = (0, P.useState)(), l = xe(e), u = e.activeVariantId || "primary", d = (0, P.useMemo)(() => _(e) ?? n(e) ?? (s?.shape === l && s.variant === u ? s.facts : void 0), [
		e.segments,
		e.extensions,
		e.activeVariantId,
		s
	]), f = (0, P.useRef)(void 0), p = (0, P.useRef)(void 0), m = (0, P.useRef)(0);
	(0, P.useEffect)(() => {
		f.current?.abort();
		let t = _(e), n = `${e.activeVariantId || "primary"}:${xe(e)}`;
		if (!r || o || !e.segments.length || t || i === "routing" || i === "error" || a || p.current === n) return;
		let s = ye(e)?.complete, c = setTimeout(() => {
			s || (m.current = Date.now()), h().then((e) => {
				e && (p.current = n);
			});
		}, s ? 0 : Math.max(2e3, 15e3 - (Date.now() - m.current)));
		return () => {
			clearTimeout(c), f.current?.abort();
		};
	}, [
		t,
		r,
		o,
		a,
		i,
		l,
		u
	]);
	async function h() {
		if (!r) return !1;
		f.current?.abort();
		let n = new AbortController();
		f.current = n;
		try {
			let r = await t.enrich(e, { signal: n.signal });
			if (n.signal.aborted) return !1;
			c({
				shape: xe(e),
				variant: e.activeVariantId || "primary",
				facts: r.facts.filter((e) => e.kind === "span" && e.category === "surface")
			});
		} catch {} finally {
			f.current === n && (f.current = void 0);
		}
		return !n.signal.aborted;
	}
	return d;
}
//#endregion
//#region web/mapper/route-payload.ts
function Sa(e, t) {
	let n = (e) => {
		if (!e.segments.length || e.waypoints.length < 2 || e.waypoints.length > 50) throw Error("Complete each route variant before saving.");
		s(e);
	};
	if (n(e), e.variants?.length) {
		let t = new Ae(e);
		for (let r of e.variants) t.execute({
			type: "variant.select",
			variantId: r.id
		}, { history: "ignore" }), n(t.document);
	}
	return {
		document: ce(e),
		rideType: t(e)
	};
}
//#endregion
//#region web/mapper/route-providers.ts
function Ca({ editor: e, mapboxToken: t, geocodingPermanent: n = !1, snapUrl: r, library: i, surfaceAnalysisAvailable: a, currentRideType: o }) {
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
				let { response: i, result: a } = await vt((async () => {
					let i = await fetch(r, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({
							points: t.waypoints.map((e) => ve(e)),
							rideType: o(e)
						})
					});
					return {
						response: i,
						result: await i.json()
					};
				})());
				if (!i.ok) throw Error(a.error || "A cycling route could not be found.");
				be(a.surface);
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
				}, d = w({
					Geometry: a.points.map((e) => [
						e.lng,
						e.lat,
						e.elevation
					]),
					Waypoints: t.waypoints.map((e) => ve(e))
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
				let r = ye(t), o;
				if (r?.complete) o = await ee(t, r.report);
				else {
					let e = await fetch(`${i}/surface`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({ points: E(t) })
					});
					if (o = await e.json(), !e.ok) throw Error(o.error || "Surface analysis is unavailable.");
				}
				return be(o), !n?.signal?.aborted && xe(e.document) === xe(t) && e.document.activeVariantId === t.activeVariantId && e.execute({
					type: "route.extension.set",
					pluginId: "retki.surfaces",
					value: {
						...e.document.extensions?.["retki.surfaces"] || {},
						[t.activeVariantId || "primary"]: {
							geometry: xe(t),
							report: o
						}
					}
				}, { history: "ignore" }), { facts: g(t, o) || [] };
			}
		})
	};
}
//#endregion
//#region web/mapper/route-session.ts
var wa = (e) => JSON.stringify(e ? {
	ID: e.ID,
	Revision: e.Revision
} : null), Ta = class {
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
	inFlight;
	publication;
	constructor({ editor: e, api: t, initial: n, encode: r }) {
		this.editor = e, this.library = t, this.draftPrefix = "retki.mapper-draft.", this.publication = {
			published: !!n?.PublicURL,
			publicURL: n?.PublicURL || ""
		}, this.identity = n, this.baseline = wa(n), this.savedDocument = e.document, this.savedJSON = JSON.stringify(e.document), this.encode = r;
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
		}, this.baseline = wa(o.route), this.savedDocument = t, this.savedJSON = JSON.stringify(t), this.creationKey = crypto.randomUUID(), this.creationConflict = !1, this.staleRestored = !1;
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
			return n !== null && (typeof n?.ID != "string" || !Number.isInteger(n?.Revision)) ? void 0 : (e.baseline = wa(n), e);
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
		this.pendingDraft || (!this.identity && !e.waypoints.length && !e.segments.length ? this.hasWrittenNewDraft &&= (this.clearOwnedDraft(), !1) : this.identity && JSON.stringify(e) === this.savedJSON ? this.clearOwnedDraft(e) : (localStorage.setItem(this.draftKey(), JSON.stringify({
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
}, Ea = document.getElementById("route-builder"), Da = Ea.dataset.surfaceAnalysisEnabled === "true", Oa = Ea.dataset.signedIn === "true", ka = Ea.dataset.routesUrl || "/routes", Aa = Ea.dataset.routesApi || "/api/routes", ja = () => `${Ea.dataset.loginUrl || "/login"}?next=${encodeURIComponent(location.pathname)}`, Ma = JSON.parse(document.getElementById("route-initial")?.textContent || "null"), Na = Ma?.RideType || "road", z = new Ae(ae(Ma)), Pa = 0;
z.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [];
	n.length && n.every((e) => e.type === "route.extension.set" && e.pluginId === "retki.surfaces") || Pa++;
});
function Fa(e = z.document) {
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
	].includes(t?.primary) ? t.primary : Na;
}
z.document.extensions?.["retki.routing"] || z.execute({
	type: "route.extension.set",
	pluginId: "retki.routing",
	value: { primary: Na }
}, { history: "ignore" }), z.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [], r = n.some((e) => e.type === "variant.add" && !!e.path), i = n.some((e) => e.type === "variant.add" || e.type === "variant.branch.add"), a = /* @__PURE__ */ new Set(["primary", ...(e.variants || []).map((e) => e.id)]), o = (t) => Object.fromEntries(Object.entries(e.extensions?.[t] || {}).filter(([e]) => a.has(e)));
	i && z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuit",
		value: {
			...o("retki.circuit"),
			[e.activeVariantId || "primary"]: r ? 1 : c(e)
		}
	}, { history: "ignore" }), i && z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...o("retki.circuitSections"),
			[e.activeVariantId || "primary"]: r ? [] : S(e)
		}
	}, { history: "ignore" }), (!e.extensions?.["retki.routing"] || i) && z.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...e.extensions?.["retki.routing"] || { primary: Na },
			[e.activeVariantId || "primary"]: Fa(e)
		}
	}, { history: "ignore" });
});
var Ia = new Ta({
	editor: z,
	api: Aa,
	initial: Ma,
	encode: (e) => Sa(e, Fa)
}), La = Ia.draftStore, Ra = () => Ia.recoveryIsStale, za = () => Ia.recovery, Ba = (e) => Ia.resolveRecovery(e), Va = (e = !1) => Ia.save(e), Ha = (e) => Ia.publish(e);
window.addEventListener("pagehide", () => {
	La.save(z.document).catch(() => {});
});
var Ua = !1;
async function Wa() {
	Ua = !0, await La.save(z.document).catch(() => {}), location.assign(ja());
}
window.addEventListener("beforeunload", (e) => {
	Ia.dirty && !Ua && (e.preventDefault(), e.returnValue = "");
});
var { geocoder: Ga, createRoutingProvider: Ka, createEnrichmentProvider: qa } = Ca({
	editor: z,
	mapboxToken: Ea.dataset.mapboxToken || "",
	geocodingPermanent: Ea.dataset.geocodingPermanent === "true",
	snapUrl: Ea.dataset.snapUrl,
	library: Aa,
	surfaceAnalysisAvailable: Da,
	currentRideType: Fa
});
function Ja(e) {
	Na = e;
	let t = z.document;
	z.execute({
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
var Ya = new Ft(), Xa = new Pt();
function Za({ contextActions: e = Xa, createRenderer: t, panelHeader: n, routingPreferences: r, ridePlan: i, assistantPanel: a, panelActions: o, mapTools: s, onEditSection: c, onSelectCircuit: l, onPickCircuit: u }) {
	let d = aa(z), [f] = (0, P.useState)(() => Ka()), [p] = (0, P.useState)(() => qa()), m = (0, P.useMemo)(() => {
		let e = new Fe(z, f, {
			alternatives: 1,
			debounceMs: 100
		});
		return z.document.segments.length && e.acceptCurrentGeometry(), e;
	}, [f]);
	na(z);
	let [h, g] = (0, P.useState)(d.name), [_, v] = (0, P.useState)(!0), y = (0, P.useRef)(null), b = (0, P.useRef)(null), [S] = (0, P.useState)(() => t({
		assets: Ya,
		markerKinds: A
	})), [C, w] = (0, P.useState)(), [T, ee] = (0, P.useState)(!0), [te, ne] = (0, P.useState)("routed"), [ie, E] = (0, P.useState)(!1), ae = (0, P.useRef)(void 0), [D, O] = (0, P.useState)(), [k, oe] = (0, P.useState)(), ce = Nt({
		editor: z,
		route: d,
		routingProvider: f,
		onStart: () => ee(!0),
		onMenuClose: () => oe(void 0)
	}), { branchDraft: j, setBranchDraft: ue, finishBranch: de, finishBranchAtSegment: fe, cancelBranch: pe } = ce, me = oa(m), he = ia(z, La), ge = (0, P.useMemo)(() => x(d), [d]), _e = ge.distance / 1e3, ve = (0, P.useMemo)(() => we(d), [d]), ye = new Set(d.segments.flatMap(({ startWaypointId: e, endWaypointId: t }) => [e, t])), be = d.waypoints.filter((e, t) => t > 0 && !ye.has(e.id)), xe = xa({
		route: d,
		enrichmentProvider: p,
		surfaceAnalysisAvailable: Da,
		plannerStatus: me.status,
		hasUnroutedWaypoints: be.length > 0
	}), Se = k?.target, Te = (0, P.useMemo)(() => Ot(d, {
		compareVariants: ie,
		branchDraft: j,
		surfaceFacts: xe
	}), [
		j,
		ie,
		d.activeVariantId,
		d.variantNetwork,
		d.variants,
		d.waypoints,
		xe
	]);
	(0, P.useEffect)(() => g(d.name), [d.name]), (0, P.useEffect)(() => () => m.destroy(), [m]), (0, P.useEffect)(() => {
		if (me.status === "success") {
			ae.current = void 0;
			return;
		}
		if (me.status !== "error") return;
		let e = ae.current;
		e && (ae.current = void 0, O({
			coordinate: e.coordinate,
			message: me.error.message
		}), z.execute({
			type: "waypoint.remove",
			waypointId: e.waypointId
		}, { history: "ignore" }));
	}, [me]);
	function Ee() {
		let e = h.trim();
		e ? (e !== d.name && z.execute({
			type: "route.rename",
			name: e
		}), g(e)) : g(d.name);
	}
	function Oe(e) {
		e.preventDefault(), Ee();
	}
	function ke(e) {
		if (m.state.status === "routing") return;
		O(void 0);
		let t = d.waypoints.length, n = d.waypoints.at(-1), r = z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${t + 1}`
		}).waypoints.at(-1);
		n && r && (ae.current = {
			waypointId: r.id,
			coordinate: e
		});
	}
	function Ae(e) {
		O(void 0);
		let t = z.document.waypoints.at(-1), n = z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${d.waypoints.length + 1}`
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
			distanceMeters: Ce(t.coordinate, r.coordinate)
		};
		z.execute({
			type: "segments.replace",
			segments: [...n.segments, i]
		}, { history: "ignore" }), m.acceptCurrentGeometry();
	}
	function je() {
		d.closed ? z.execute({ type: "route.openLoop" }) : z.execute({ type: "route.closeLoop" });
	}
	function Me(e, t) {
		z.execute({
			type: "waypoint.move",
			waypointId: e,
			coordinate: t
		});
	}
	function Ne(e) {
		te === "manual" ? Ae(e) : ke(e);
	}
	function Pe(e, t, n = "waypoint") {
		if (m.state.status === "routing") return;
		let r = d.segments.find(({ id: t }) => t === e);
		if (!r) return;
		let i = {
			segmentId: e,
			offset: M(r.geometry, t)
		};
		if (n === "marker") {
			let e = z.execute({
				type: "marker.add",
				anchor: i
			}).markers.at(-1)?.id;
			e && k && oe({
				...k,
				target: {
					kind: "marker",
					markerId: e
				}
			});
		} else z.execute({
			type: "waypoint.insert",
			segmentId: e,
			coordinate: De(r.geometry, i.offset) ?? t,
			name: `Waypoint ${d.waypoints.length + 1}`
		});
	}
	function Ie(e) {
		z.execute({
			type: "waypoint.remove",
			waypointId: e
		});
	}
	return /* @__PURE__ */ (0, F.jsxs)("section", {
		className: "editor-workspace",
		"aria-label": "Route editor",
		children: [
			he === "error" && /* @__PURE__ */ (0, F.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: "Local draft recovery is unavailable."
			}),
			j && /* @__PURE__ */ (0, F.jsxs)("p", {
				className: `notice${j.error ? " is-error" : ""}`,
				role: "status",
				children: [
					j.error ?? `${j.via.length} shaping point${j.via.length === 1 ? "" : "s"} added.`,
					" ",
					j.status === "drawing" && j.via.length > 0 && /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						onClick: () => ue({
							...j,
							via: j.via.slice(0, -1),
							error: void 0
						}),
						children: "Undo point"
					}),
					" ",
					/* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						onClick: pe,
						children: "Cancel branch"
					})
				]
			}),
			/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "editor-layout",
				children: [
					/* @__PURE__ */ (0, F.jsx)(wt, {
						route: d,
						editor: z,
						distanceKm: _e,
						climbingM: ve ? ge.gain ?? ve.gainMeters : void 0,
						pointsVisible: T,
						onTogglePoints: () => ee((e) => !e),
						onToggleLoop: je,
						mapSettings: s,
						onFit: () => y.current?.fitToRoute(),
						onClear: () => {
							let e = z.execute({ type: "route.clear" });
							La.save(e).catch(() => void 0), pe();
						}
					}),
					/* @__PURE__ */ (0, F.jsxs)("div", {
						ref: b,
						className: "route-map-shell",
						children: [
							/* @__PURE__ */ (0, F.jsx)(ta, {
								ref: y,
								className: "route-map",
								document: d,
								renderer: S,
								routeAlternatives: Te,
								waypointsVisible: T,
								onMapClick: (e) => {
									u ? (oe(void 0), u(e)) : (oe(void 0), j?.status === "drawing" ? ue({
										...j,
										via: [...j.via, e],
										error: void 0
									}) : j?.status !== "routing" && (d.geometryLocked || (te === "manual" ? Ae(e) : ke(e))));
								},
								onRendererError: (e) => w(e.message),
								onTargetActivate: (e, t, n, r) => {
									if (u) oe(void 0), r === "primary" && u(t);
									else if (j?.status === "drawing" && r === "primary") {
										if (e.kind === "waypoint") {
											de(e.waypointId);
											return;
										}
										if (e.kind === "segment") {
											fe(e.segmentId, t);
											return;
										}
										ue({
											...j,
											via: [...j.via, t],
											error: void 0
										}), oe(void 0);
									} else if (e.kind === "alternative") {
										let [t, n] = e.alternativeId.split(":", 2);
										if (t === "variant" && n) z.execute({
											type: "variant.select",
											variantId: n
										});
										else if (t === "branch" && n && d.activeVariantId) z.execute({
											type: "variant.branch.assign",
											variantId: d.activeVariantId,
											branchId: n
										});
										else if (t === "draft") return;
										oe(void 0);
									} else oe({
										target: e,
										coordinate: t,
										screenPoint: n
									});
								},
								onSegmentMove: (e, t) => {
									j || Pe(e, t);
								},
								onWaypointMove: (e, t) => {
									!j && !d.geometryLocked && Me(e, t);
								},
								onMarkerMove: (e, t) => {
									let n = re(d, t);
									n && z.execute({
										type: "marker.update",
										markerId: e,
										anchor: n
									});
								},
								onSectionBoundaryMove: (e, t, n) => {
									let r = re(d, n);
									r && z.execute({
										type: "section.update",
										sectionId: e,
										[t]: r
									});
								}
							}),
							k && /* @__PURE__ */ (0, F.jsx)(ea, {
								registry: e,
								context: {
									document: d,
									target: k.target,
									coordinate: k.coordinate
								},
								defaultActions: Et({
									route: d,
									routeAction: k,
									editor: z,
									planner: m,
									branch: ce,
									onEditSection: c,
									setRouteAction: oe,
									extendRouteAt: Ne,
									addWaypointAt: ke,
									applyRouteAction: Pe,
									removeWaypoint: Ie
								}),
								title: Dt(d, k),
								renderIcon: (e) => /* @__PURE__ */ (0, F.jsx)(va, { name: e }),
								className: "route-action-popup",
								onClose: () => oe(void 0),
								anchorPoint: k.screenPoint,
								boundary: b.current,
								children: Se?.kind === "marker" && /* @__PURE__ */ (0, F.jsx)(F.Fragment, { children: /* @__PURE__ */ (0, F.jsx)(ba, {
									editor: z,
									route: d,
									markerId: Se.markerId,
									kinds: A
								}) })
							}),
							/* @__PURE__ */ (0, F.jsx)(ga, {
								route: d,
								additionalEntries: le(xe ?? [])
							})
						]
					}),
					/* @__PURE__ */ (0, F.jsxs)("aside", {
						className: "editor-panel",
						"aria-label": "Route controls",
						"data-collapsed": _,
						children: [
							/* @__PURE__ */ (0, F.jsxs)("button", {
								type: "button",
								className: "retki-mobile-drawer-toggle",
								"aria-expanded": !_,
								onClick: () => v(!_),
								children: [_ ? "Edit route" : "Hide route controls", /* @__PURE__ */ (0, F.jsx)("span", {
									"aria-hidden": "true",
									children: _ ? "＋" : "−"
								})]
							}),
							(d.variants?.length ?? 0) > 1 && /* @__PURE__ */ (0, F.jsxs)("label", {
								className: "route-variant-picker",
								children: [/* @__PURE__ */ (0, F.jsx)("span", { children: "Editing variant" }), /* @__PURE__ */ (0, F.jsx)("select", {
									"aria-label": "Active route variant",
									value: d.activeVariantId,
									onChange: (e) => z.execute({
										type: "variant.select",
										variantId: e.target.value
									}),
									children: d.variants?.map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
										value: e.id,
										children: se(e.name)
									}, e.id))
								})]
							}),
							/* @__PURE__ */ (0, F.jsxs)("div", {
								className: "editor-panel__scroll",
								children: [
									he === "recovered" && /* @__PURE__ */ (0, F.jsx)("p", {
										className: "draft-recovery-notice",
										role: "status",
										children: "Recovered your local draft. Save to keep these changes."
									}),
									n,
									a,
									/* @__PURE__ */ (0, F.jsx)("form", {
										className: "route-identity",
										"aria-label": "Route name",
										onSubmit: Oe,
										children: /* @__PURE__ */ (0, F.jsxs)("label", { children: ["Route name", /* @__PURE__ */ (0, F.jsx)("input", {
											value: h,
											maxLength: 100,
											required: !0,
											onChange: (e) => g(e.target.value),
											onBlur: Ee,
											onKeyDown: (e) => {
												e.key === "Escape" && (e.preventDefault(), g(d.name));
											}
										})] })
									}),
									/* @__PURE__ */ (0, F.jsx)(_a, {
										editor: z,
										route: d,
										compare: ie,
										onCompareChange: E
									}),
									/* @__PURE__ */ (0, F.jsx)(ha, {
										provider: Ga,
										onResult: (e) => {
											y.current?.focus(e.coordinate), d.waypoints.length === 0 && ke(e.coordinate);
										},
										onCurrentLocation: (e) => y.current?.focus(e)
									}),
									C && /* @__PURE__ */ (0, F.jsxs)("p", {
										className: "notice is-error",
										role: "alert",
										children: ["Map rendering failed: ", C]
									}),
									/* @__PURE__ */ (0, F.jsxs)("details", {
										className: "control-group",
										children: [/* @__PURE__ */ (0, F.jsx)("summary", { children: "Routing settings" }), /* @__PURE__ */ (0, F.jsxs)("div", {
											className: "control-body",
											children: [/* @__PURE__ */ (0, F.jsxs)("fieldset", {
												className: "route-drawing-mode",
												children: [
													/* @__PURE__ */ (0, F.jsx)("legend", { children: "Drawing mode" }),
													/* @__PURE__ */ (0, F.jsx)("button", {
														type: "button",
														"aria-pressed": te === "routed",
														onClick: () => ne("routed"),
														children: "Follow cycling paths"
													}),
													/* @__PURE__ */ (0, F.jsx)("button", {
														type: "button",
														"aria-pressed": te === "manual",
														onClick: () => ne("manual"),
														children: "Draw straight lines"
													}),
													/* @__PURE__ */ (0, F.jsx)("small", { children: te === "manual" ? "Use short clicks to trace a legal trail missing from routing data." : "New points follow roads and trails allowed by the routing provider." })
												]
											}), r]
										})]
									}),
									/* @__PURE__ */ (0, F.jsx)(pa, {
										editor: z,
										route: d
									}),
									i,
									d.waypoints.length >= 2 && /* @__PURE__ */ (0, F.jsxs)("details", {
										className: "control-group",
										children: [/* @__PURE__ */ (0, F.jsxs)("summary", { children: ["Laps for crits & loops ", /* @__PURE__ */ (0, F.jsx)("span", {
											className: "control-optional",
											children: "Optional"
										})] }), /* @__PURE__ */ (0, F.jsx)("div", {
											className: "control-body",
											children: /* @__PURE__ */ (0, F.jsx)(kt, {
												route: d,
												editor: z,
												onSelect: l
											})
										})]
									}),
									me.status === "routing" && /* @__PURE__ */ (0, F.jsx)("p", {
										className: "notice",
										role: "status",
										children: "Calculating route…"
									}),
									me.status === "error" && !D && /* @__PURE__ */ (0, F.jsxs)("div", {
										className: "notice is-error",
										role: "alert",
										children: [/* @__PURE__ */ (0, F.jsxs)("p", { children: ["Routing failed: ", me.error.message] }), /* @__PURE__ */ (0, F.jsxs)("div", {
											className: "notice-actions",
											children: [/* @__PURE__ */ (0, F.jsx)("button", {
												type: "button",
												onClick: () => m.recalculate(),
												children: "Try again"
											}), be.length > 0 && /* @__PURE__ */ (0, F.jsxs)("button", {
												type: "button",
												onClick: () => z.executeAll(be.map(({ id: e }) => ({
													type: "waypoint.remove",
													waypointId: e
												}))),
												children: [
													"Remove ",
													be.length,
													" unrouted ",
													be.length === 1 ? "point" : "points"
												]
											})]
										})]
									}),
									D && /* @__PURE__ */ (0, F.jsxs)("div", {
										className: "notice is-error",
										role: "alert",
										children: [
											/* @__PURE__ */ (0, F.jsx)("p", { children: "The last point was removed because it could not be connected." }),
											/* @__PURE__ */ (0, F.jsx)("small", { children: D.message }),
											/* @__PURE__ */ (0, F.jsxs)("div", {
												className: "notice-actions",
												children: [/* @__PURE__ */ (0, F.jsx)("button", {
													type: "button",
													onClick: () => ke(D.coordinate),
													children: "Try routing again"
												}), /* @__PURE__ */ (0, F.jsx)("button", {
													type: "button",
													onClick: () => {
														ne("manual"), Ae(D.coordinate);
													},
													children: "Connect manually"
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, F.jsx)(ma, {
										editor: z,
										route: d,
										kinds: A
									}),
									/* @__PURE__ */ (0, F.jsx)($i, {
										editor: z,
										route: d
									})
								]
							}),
							o && /* @__PURE__ */ (0, F.jsx)("footer", {
								className: "editor-panel__actions",
								"aria-label": "Save route",
								children: o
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
var Qa = {
	road: 26,
	gravel: 20,
	mountain_bike: 13
}, $a = {
	road: 4,
	gravel: 5,
	mountain_bike: 7
};
function eo(e) {
	return e === "gravel" || e === "mountain_bike" ? e : "road";
}
function to(e, t, n, r) {
	if (!(e > 0) || !(n > 0)) return 0;
	let i = e / 1e3 / n * 60, a = Math.max(0, t) / 100 * $a[r];
	return Math.round(i + a);
}
function no(e) {
	let t = Math.max(0, Math.round(e)), n = Math.floor(t / 60), r = t % 60;
	return n ? r ? `${n} h ${r} min` : `${n} h` : `${r} min`;
}
var B = Math.PI / 180, ro = (e) => e.getTime() / 864e5 + 2440587.5, io = (e) => /* @__PURE__ */ new Date((e - 2440587.5) * 864e5);
function ao(e, t, n) {
	let r = new Date(e.getTime() + n / 360 * 864e5), i = Math.round(ro(new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 12))) - 2451545) - n / 360, a = (357.5291 + .98560028 * i) % 360, o = (a + (1.9148 * Math.sin(a * B) + .02 * Math.sin(2 * a * B) + 3e-4 * Math.sin(3 * a * B)) + 180 + 102.9372) % 360, s = 2451545 + i + .0053 * Math.sin(a * B) - .0069 * Math.sin(2 * o * B), c = Math.asin(Math.sin(o * B) * Math.sin(23.4397 * B)), l = (Math.sin(-.833 * B) - Math.sin(t * B) * Math.sin(c)) / (Math.cos(t * B) * Math.cos(c));
	if (l < -1) return "polar-day";
	if (l > 1) return "polar-night";
	let u = Math.acos(l) / B;
	return {
		sunrise: io(s - u / 360),
		sunset: io(s + u / 360)
	};
}
function oo(e, t, n, r) {
	let i = ao(e, n, r);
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
var so = 6371008.8;
function co(e, t) {
	let n = (t.lat - e.lat) * B, r = (t.lng - e.lng) * B, i = Math.sin(n / 2) ** 2 + Math.cos(e.lat * B) * Math.cos(t.lat * B) * Math.sin(r / 2) ** 2;
	return 2 * so * Math.asin(Math.sqrt(i));
}
function lo(e, t) {
	let n = Math.sin((t.lng - e.lng) * B) * Math.cos(t.lat * B), r = Math.cos(e.lat * B) * Math.sin(t.lat * B) - Math.sin(e.lat * B) * Math.cos(t.lat * B) * Math.cos((t.lng - e.lng) * B);
	return (Math.atan2(n, r) / B + 360) % 360;
}
function uo(e, t) {
	return e.windSpeedKph * Math.cos((e.windFromDegrees - t) * B);
}
var fo = [
	"N",
	"NE",
	"E",
	"SE",
	"S",
	"SW",
	"W",
	"NW"
], V = (e) => fo[Math.round((e % 360 + 360) % 360 / 45) % 8];
function H(e, t) {
	let n = [0];
	for (let t = 1; t < e.length; t++) n.push(n[t - 1] + co(e[t - 1], e[t]));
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
function po(e, t, n = 4) {
	let r = t.length, i = [0];
	for (let t = 1; t < e.length; t++) i.push(i[t - 1] + co(e[t - 1], e[t]));
	let a = i.at(-1) ?? 0;
	if (!r || a <= 0) return [];
	let o = Array(r).fill(0), s = Array(r).fill(0);
	for (let n = 1; n < e.length; n++) {
		let c = i[n] - i[n - 1];
		if (c <= 0) continue;
		let l = (i[n] + i[n - 1]) / 2, u = Math.min(r - 1, Math.floor(l / a * r));
		o[u] += uo(t[u], lo(e[n - 1], e[n])) * c, s[u] += c;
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
//#endregion
//#region web/mapper/RidePlan.tsx
var mo = 8, ho = {
	head: "Headwind",
	cross: "Crosswind or light",
	tail: "Tailwind"
}, go = (e) => `retki.plan.speed.${e}`, _o = (e) => String(e).padStart(2, "0"), vo = (e) => `${e.getFullYear()}-${_o(e.getMonth() + 1)}-${_o(e.getDate())}T${_o(e.getHours())}:${_o(e.getMinutes())}`, yo = (e) => e.toLocaleTimeString([], {
	hour: "numeric",
	minute: "2-digit"
});
function bo() {
	let e = /* @__PURE__ */ new Date();
	return e.setHours(e.getHours() + 1, 0, 0, 0), e;
}
function U(e, t) {
	try {
		let n = Number(localStorage.getItem(go(e)));
		return n >= 5 && n <= 60 ? n : t;
	} catch {
		return t;
	}
}
function xo({ route: e, rideType: t, api: n }) {
	let r = eo(t), [i, a] = (0, P.useState)(() => U(r, Qa[r])), [o, s] = (0, P.useState)(() => vo(bo()));
	(0, P.useEffect)(() => {
		a(U(r, Qa[r]));
	}, [r]);
	let [c, l] = (0, P.useState)(), [u, d] = (0, P.useState)(!1), [f, p] = (0, P.useState)(""), m = (0, P.useMemo)(() => x(e), [e]), h = to(m.distance, m.gain ?? 0, i, r), g = e.waypoints[0]?.coordinate, _ = new Date(o), v = h > 0 && !Number.isNaN(_.getTime()), y = v ? new Date(_.getTime() + h * 6e4) : void 0, b = v && y && g ? oo(_, y, g.latitude, g.longitude) : void 0, S = `${e.segments.length ? xe(e) : ""}|${o}|${i}`, C = c?.key === S ? c : void 0;
	async function w() {
		if (v) {
			d(!0), p("");
			try {
				let t = E(e), r = H(t, mo).map(({ point: e }, t) => ({
					latitude: e.lat,
					longitude: e.lng,
					time: new Date(_.getTime() + h * 6e4 * (t + .5) / mo).toISOString()
				})), i = await fetch(`${n}/weather`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ samples: r })
				}), a = await i.json().catch(() => ({}));
				if (!i.ok) throw Error(a.error || "The forecast couldn’t be loaded. Try again.");
				l({
					key: S,
					points: a.points,
					sections: po(t, a.points)
				});
			} catch (e) {
				p(e.message);
			} finally {
				d(!1);
			}
		}
	}
	function T(e) {
		let t = Number(e);
		if (t >= 5 && t <= 60) {
			a(t);
			try {
				localStorage.setItem(go(r), String(t));
			} catch {}
		}
	}
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, F.jsxs)("summary", { children: ["Ride time", h > 0 && /* @__PURE__ */ (0, F.jsxs)("span", {
			className: "control-summary-value",
			children: ["≈ ", no(h)]
		})] }), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "control-body ride-plan",
			children: [
				h > 0 ? /* @__PURE__ */ (0, F.jsxs)("p", {
					className: "ride-plan__estimate",
					children: [
						/* @__PURE__ */ (0, F.jsxs)("strong", { children: ["≈ ", no(h)] }),
						" moving",
						m.laps > 1 ? `, all ${m.laps} laps` : ""
					]
				}) : /* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Add two or more stops to estimate ride time."
				}),
				/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Average speed on the flat", /* @__PURE__ */ (0, F.jsxs)("span", {
					className: "ride-plan__unit",
					children: [/* @__PURE__ */ (0, F.jsx)("input", {
						type: "number",
						min: 5,
						max: 60,
						step: .5,
						value: i,
						"aria-label": "Average speed on the flat in km/h",
						onChange: (e) => T(e.target.value)
					}), " km/h"]
				})] }),
				/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Start", /* @__PURE__ */ (0, F.jsx)("input", {
					type: "datetime-local",
					value: o,
					onChange: (e) => s(e.target.value)
				})] }),
				y && b && /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
					/* @__PURE__ */ (0, F.jsxs)("p", {
						className: "ride-plan__finish",
						children: [
							"Finish around ",
							/* @__PURE__ */ (0, F.jsx)("strong", { children: yo(y) }),
							"sunset" in b && /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [" · sunset ", yo(b.sunset)] })
						]
					}),
					b.kind === "after-sunset" && /* @__PURE__ */ (0, F.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Finishes ",
							no(b.minutesAfter),
							" after sunset. Bring lights or start earlier."
						]
					}),
					b.kind === "before-sunrise" && /* @__PURE__ */ (0, F.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Starts ",
							no(b.minutesBefore),
							" before sunrise (",
							yo(b.sunrise),
							"). Bring lights."
						]
					}),
					b.kind === "polar-night" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: "The sun doesn’t rise here on this date."
					})
				] }),
				v && /* @__PURE__ */ (0, F.jsxs)("div", {
					className: "ride-weather",
					children: [
						c && !C && /* @__PURE__ */ (0, F.jsx)("p", {
							className: "control-hint",
							children: "The route, start or speed changed since the last forecast."
						}),
						/* @__PURE__ */ (0, F.jsx)("button", {
							type: "button",
							disabled: u,
							"aria-busy": u,
							onClick: () => void w(),
							children: u ? "Checking…" : C ? "Check again" : "Check wind & weather"
						}),
						f && /* @__PURE__ */ (0, F.jsx)("p", {
							role: "alert",
							children: f
						}),
						C && /* @__PURE__ */ (0, F.jsx)(So, { weather: C })
					]
				}),
				/* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Moving time only: flat speed plus a climbing allowance for this ride type. Times use your device’s time zone."
				})
			]
		})]
	});
}
function So({ weather: e }) {
	let { points: t, sections: n } = e, r = t.map((e) => e.windSpeedKph), i = t.map((e) => e.temperatureC), a = Math.max(...t.map((e) => e.windGustKph)), o = Math.max(...t.map((e) => e.precipitationProbability)), s = n.at(-1)?.endMeters ?? 0, c = (e) => s > 0 ? Math.round(n.filter((t) => t.kind === e).reduce((e, t) => e + t.endMeters - t.startMeters, 0) / s * 100) : 0, l = (e, t) => {
		let n = Math.round(Math.min(...e)), r = Math.round(Math.max(...e));
		return n === r ? `${n}${t}` : `${n}–${r}${t}`;
	}, u = t.reduce((e, t) => e + Math.sin(t.windFromDegrees * Math.PI / 180), 0), d = t.reduce((e, t) => e + Math.cos(t.windFromDegrees * Math.PI / 180), 0), f = V(Math.atan2(u, d) * 180 / Math.PI), p = c("head"), m = c("tail");
	return /* @__PURE__ */ (0, F.jsxs)("div", {
		className: "ride-weather__result",
		children: [
			/* @__PURE__ */ (0, F.jsx)("ol", {
				className: "ride-weather__strip",
				"aria-label": "Wind along the route",
				children: n.map((e, t) => /* @__PURE__ */ (0, F.jsx)("li", {
					className: `ride-weather__section ride-weather__section--${e.kind}`,
					title: `${(e.startMeters / 1e3).toFixed(1)}–${(e.endMeters / 1e3).toFixed(1)} km: ${ho[e.kind].toLowerCase()} ${Math.abs(Math.round(e.headwindKph))} km/h`,
					children: /* @__PURE__ */ (0, F.jsx)("span", {
						className: "visually-hidden",
						children: `${(e.startMeters / 1e3).toFixed(1)} to ${(e.endMeters / 1e3).toFixed(1)} km: ${ho[e.kind]}`
					})
				}, t))
			}),
			/* @__PURE__ */ (0, F.jsxs)("p", {
				className: "ride-weather__legend",
				children: [/* @__PURE__ */ (0, F.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--head",
					children: [
						"Headwind ",
						p,
						"%"
					]
				}), /* @__PURE__ */ (0, F.jsxs)("span", {
					className: "ride-weather__key ride-weather__key--tail",
					children: [
						"Tailwind ",
						m,
						"%"
					]
				})]
			}),
			/* @__PURE__ */ (0, F.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					"Wind ",
					/* @__PURE__ */ (0, F.jsx)("strong", { children: l(r, " km/h") }),
					" from ",
					f,
					a > 0 && /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [", gusts to ", Math.round(a)] })
				]
			}),
			/* @__PURE__ */ (0, F.jsxs)("p", {
				className: "ride-weather__line",
				children: [
					/* @__PURE__ */ (0, F.jsx)("strong", { children: l(i, " °C") }),
					" · rain chance up to ",
					o,
					"%"
				]
			}),
			/* @__PURE__ */ (0, F.jsx)("p", {
				className: "control-hint",
				children: "Forecast by Open-Meteo for when you’d reach each part of the route."
			})
		]
	});
}
//#endregion
//#region web/mapper/ShareRoute.tsx
function Co({ publication: e, publish: t, onChange: n }) {
	let [r, i] = (0, P.useState)(!1), [a, o] = (0, P.useState)(""), s = e.publicURL ? new URL(e.publicURL, location.origin).href : "";
	async function c(e) {
		try {
			await navigator.clipboard.writeText(e), o("Link copied.");
		} catch {
			o("Copy the link above to share it.");
		}
	}
	async function l() {
		if (!r) {
			i(!0), o("");
			try {
				let r = e.published ? e : await t(!0);
				n(r);
				let i = new URL(r.publicURL, location.origin).href;
				if (navigator.share && matchMedia("(pointer: coarse)").matches) try {
					await navigator.share({
						title: document.title,
						url: i
					}), o("");
				} catch {}
				else await c(i);
			} catch (e) {
				o(e.message || "The link couldn’t be created. Try again.");
			} finally {
				i(!1);
			}
		}
	}
	async function u() {
		if (!r) {
			i(!0), o("");
			try {
				n(await t(!1)), o("Sharing stopped. The old link no longer works; sharing again brings it back.");
			} catch (e) {
				o(e.message || "Sharing couldn’t be stopped. Try again.");
			} finally {
				i(!1);
			}
		}
	}
	return /* @__PURE__ */ (0, F.jsxs)("section", {
		className: "retki-share",
		"aria-label": "Share route",
		children: [e.published && s ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsxs)("div", {
			className: "retki-share__link",
			children: [/* @__PURE__ */ (0, F.jsx)("input", {
				type: "text",
				readOnly: !0,
				value: s,
				"aria-label": "Public link",
				onFocus: (e) => e.currentTarget.select()
			}), /* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				onClick: () => void c(s),
				children: "Copy"
			})]
		}), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "retki-share__actions",
			children: [/* @__PURE__ */ (0, F.jsx)("a", {
				href: s,
				target: "_blank",
				rel: "noopener",
				children: "Open public page"
			}), /* @__PURE__ */ (0, F.jsx)("button", {
				type: "button",
				className: "retki-share__stop",
				disabled: r,
				onClick: () => void u(),
				children: "Stop sharing"
			})]
		})] }) : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("button", {
			type: "button",
			className: "retki-share__primary",
			disabled: r,
			"aria-busy": r,
			onClick: () => void l(),
			children: r ? "Creating link…" : "Share link"
		}), /* @__PURE__ */ (0, F.jsx)("p", {
			className: "retki-share__hint",
			children: "Creates a public page anyone with the link can view, with the map, options and GPX download."
		})] }), a && /* @__PURE__ */ (0, F.jsx)("p", {
			className: "retki-share__status",
			role: "status",
			children: a
		})]
	});
}
//#endregion
//#region web/mapper/StopsFinder.tsx
var wo = {
	water: "Drinking water",
	cafe: "Café",
	shop: "Shop"
}, To = (e) => `${(e / 1e3).toFixed(1)} km`, Eo = 3e4;
function Do(e, t) {
	let n = e.filter((e) => e.kind === "water").map((e) => e.distanceAlongMeters).sort((e, t) => e - t), r = 0, i = 0;
	for (let e of [...n, t]) i = Math.max(i, e - r), r = e;
	return i;
}
function Oo(e) {
	let t = E(e), n = 0;
	for (let e = 1; e < t.length; e++) {
		let r = t[e - 1], i = t[e], a = Math.PI / 180, o = (i.lat - r.lat) * a, s = (i.lng - r.lng) * a, c = Math.sin(o / 2) ** 2 + Math.cos(r.lat * a) * Math.cos(i.lat * a) * Math.sin(s / 2) ** 2;
		n += 12742017.6 * Math.asin(Math.sqrt(c));
	}
	return n;
}
var ko = (e) => e?.state === "done" ? e.amenities : [];
function Ao({ route: e, api: t, getMap: n }) {
	let [r, i] = (0, P.useState)(), [a, o] = (0, P.useState)(""), s = (0, P.useRef)([]), c = e.segments.length ? xe(e) : "", l = r && r.key === c ? r : void 0, u = l?.places.state === "loading" || l?.water.state === "loading", d = l ? [...ko(l.places), ...ko(l.water)].sort((e, t) => e.distanceAlongMeters - t.distanceAlongMeters) : [];
	(0, P.useEffect)(() => {
		let e = n(), t = window.mapboxgl?.Marker;
		if (e && t && d.length) return s.current = d.map((n) => {
			let r = document.createElement("div");
			return r.className = `retki-stop-marker retki-stop-marker--${n.kind}`, r.title = `${n.name || wo[n.kind]} · ${To(n.distanceAlongMeters)}`, new t({ element: r }).setLngLat([n.longitude, n.latitude]).addTo(e);
		}), () => {
			s.current.forEach((e) => e.remove()), s.current = [];
		};
	}, [
		l?.places,
		l?.water,
		n
	]);
	async function f(n) {
		try {
			let r = await fetch(`${t}/amenities?only=${n}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ points: E(e) }),
				signal: AbortSignal.timeout(Eo)
			}), i = await r.json().catch(() => ({}));
			return r.ok ? i.waterUnavailable || i.placesUnavailable ? { state: "unavailable" } : {
				state: "done",
				amenities: i.amenities ?? []
			} : ((r.status === 429 || r.status === 422) && o(i.error || "Stops couldn’t be found. Try again."), { state: "unavailable" });
		} catch {
			return { state: "unavailable" };
		}
	}
	function p() {
		o(""), i({
			key: c,
			places: { state: "loading" },
			water: { state: "loading" }
		});
		for (let e of ["places", "water"]) f(e).then((t) => i((n) => n && n.key === c ? {
			...n,
			[e]: t
		} : n));
	}
	let m = l ? Oo(e) : 0, h = [
		"water",
		"cafe",
		"shop"
	].map((e) => [e, d.filter((t) => t.kind === e).length]), g = (e, t) => e === "water" ? `${t} water` : e === "cafe" ? `${t} ${t === 1 ? "café" : "cafés"}` : `${t} ${t === 1 ? "shop" : "shops"}`;
	return /* @__PURE__ */ (0, F.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, F.jsxs)("summary", { children: ["Water & food", l && !u && /* @__PURE__ */ (0, F.jsxs)("span", {
			className: "control-summary-value",
			children: [d.length, " stops"]
		})] }), /* @__PURE__ */ (0, F.jsxs)("div", {
			className: "control-body stops-finder",
			children: [
				!l && /* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "Find drinking water, cafés and shops along the route."
				}),
				r && !l && /* @__PURE__ */ (0, F.jsx)("p", {
					className: "control-hint",
					children: "The route changed since the last search."
				}),
				/* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					disabled: u || !e.segments.length,
					"aria-busy": u,
					onClick: p,
					children: u ? "Searching…" : l ? "Search again" : "Find stops along the route"
				}),
				a && /* @__PURE__ */ (0, F.jsx)("p", {
					role: "alert",
					children: a
				}),
				l && /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
					/* @__PURE__ */ (0, F.jsx)("p", {
						className: "stops-finder__summary",
						children: h.map(([e, t]) => (e === "water" ? l.water : l.places).state === "done" ? /* @__PURE__ */ (0, F.jsx)("span", {
							className: `stops-finder__count stops-finder__count--${e}`,
							children: g(e, t)
						}, e) : null)
					}),
					l.places.state === "loading" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Finding cafés and shops…"
					}),
					l.places.state === "unavailable" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "stops-finder__note",
						role: "status",
						children: "Cafés and shops couldn’t be checked right now. Search again in a minute."
					}),
					l.water.state === "loading" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Checking water taps…"
					}),
					l.water.state === "unavailable" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "stops-finder__note",
						role: "status",
						children: "Water taps couldn’t be checked right now (OpenStreetMap is busy). Search again in a few minutes."
					}),
					l.water.state === "done" && /* @__PURE__ */ (0, F.jsxs)("p", {
						className: "stops-finder__dry",
						children: ["Longest stretch without water: ", /* @__PURE__ */ (0, F.jsx)("strong", { children: To(Do(d, m)) })]
					}),
					d.length > 0 && /* @__PURE__ */ (0, F.jsx)("ol", {
						className: "stops-finder__list",
						children: d.map((e, t) => /* @__PURE__ */ (0, F.jsx)("li", { children: /* @__PURE__ */ (0, F.jsxs)("button", {
							type: "button",
							onClick: () => n()?.flyTo({
								center: [e.longitude, e.latitude],
								zoom: Math.max(n()?.getZoom?.() ?? 15, 15)
							}),
							children: [
								/* @__PURE__ */ (0, F.jsx)("span", {
									className: "stops-finder__km",
									children: To(e.distanceAlongMeters)
								}),
								/* @__PURE__ */ (0, F.jsx)("span", {
									className: `retki-stop-marker retki-stop-marker--${e.kind}`,
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, F.jsxs)("span", {
									className: "stops-finder__name",
									children: [e.name || wo[e.kind], e.name && /* @__PURE__ */ (0, F.jsx)("small", { children: wo[e.kind] })]
								}),
								e.offRouteMeters > 30 && /* @__PURE__ */ (0, F.jsxs)("span", {
									className: "stops-finder__off",
									children: [e.offRouteMeters, " m off"]
								})
							]
						}) }, `${e.kind}:${e.latitude},${e.longitude}:${t}`))
					}),
					!u && d.length === 0 && l.places.state === "done" && /* @__PURE__ */ (0, F.jsx)("p", {
						className: "control-hint",
						children: "No stops found near this route."
					}),
					/* @__PURE__ */ (0, F.jsx)("p", {
						className: "control-hint",
						children: "Places from Mapbox; water from © OpenStreetMap contributors. Opening hours aren’t checked."
					})
				] })
			]
		})]
	});
}
//#endregion
//#region web/mapper/main.tsx
var jo = null, Mo = null, No = null, Po = () => jo, Fo = null, Io = null, Lo = "loading", Ro, zo = /* @__PURE__ */ new Set();
function Bo(e) {
	Lo = e;
	for (let e of zo) e();
}
function Vo() {
	let e = window.document.querySelector(".editor-panel")?.getBoundingClientRect();
	if (!r()) return {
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
	let i = e && e.height > 0 ? e.height : n?.height || 0;
	return {
		top: Math.min(96, t * .25),
		right: 35,
		bottom: Math.min(i + 24, t * .4),
		left: 35
	};
}
var Ho = new t();
Ho.register({
	id: "retki-map",
	mount({ map: e, getDocument: t }) {
		jo = e;
		let n = d(e, Vo);
		Fo = _e(e, "climbs"), Io = _e(e, "descents");
		let r = !1, i, a;
		Ea.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-fdcT_L36.js").then(({ mountRouteFlyover: n }) => {
			r || (a = n(e, () => E(t())));
		});
		let o = null, s = !1, c = (e) => {
			e.originalEvent && (s = !0);
		};
		e.on("movestart", c);
		let l = (t) => {
			let n = t.segments.flatMap((e) => e.geometry.coordinates);
			if (n.length < 2) return;
			let r = new h();
			for (let e of n) r.extend([e.longitude, e.latitude]);
			e.fitBounds(r, {
				padding: Vo(),
				maxZoom: 15,
				duration: 0
			});
		}, u = (t, n = !1) => {
			if (r || !n && t.segments === o) return;
			if (o = t.segments, i?.abort(), i = void 0, !t.segments.length || we(t)) {
				Bo("idle");
				return;
			}
			let a = t.segments, s = new AbortController();
			i = s, Bo("loading"), ue(e, t, s.signal).then((e) => {
				r || s.signal.aborted || z.document.segments !== a || (e ? (z.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), Bo("idle")) : Bo("unavailable"));
			}).catch(() => {
				!r && !s.signal.aborted && Bo("unavailable");
			});
		};
		l(t()), u(z.document);
		let f = z.subscribe((e, t) => {
			t.type === "document.replace" && !s && l(e);
		}), p = () => {
			l(z.document), u(z.document, !0);
		};
		Ro = p;
		let m = ie(e, () => z.document, () => No);
		return e.scrollZoom.enable(), {
			setDocument(e) {
				u(e), n.update(e), a?.update();
			},
			destroy() {
				n.destroy(), a?.destroy(), Fo?.destroy(), Fo = null, Io?.destroy(), Io = null, m(), r = !0, i?.abort(), f(), e.off("movestart", c), Ro === p && (Ro = void 0), Mo?.remove(), Mo = null, jo === e && (jo = null);
			}
		};
	}
});
function Uo() {
	let [e, t] = (0, P.useState)(z.document), [n, r] = (0, P.useState)(za), [i, o] = (0, P.useState)(""), [s, c] = (0, P.useState)(!1), [d, p] = (0, P.useState)(Ia.publication), [m, g] = (0, P.useState)(Lo);
	(0, P.useEffect)(() => {
		let e = () => g(Lo);
		return zo.add(e), e(), () => {
			zo.delete(e);
		};
	}, []);
	let [_, v] = (0, P.useState)(""), [y, x] = (0, P.useState)(!1), [C, w] = (0, P.useState)(Fa()), [T, ee] = (0, P.useState)(null), [te, re] = (0, P.useState)(!1), ie = (0, P.useRef)(z.document);
	(0, P.useEffect)(() => {
		if (!T || T.kind === "saving" || T.kind === "error" || !te) return;
		let e = window.setTimeout(() => re(!1), 8e3);
		return () => window.clearTimeout(e);
	}, [T, te]), (0, P.useEffect)(() => {
		T?.kind === "success" && e !== ie.current && (ee(null), re(!1), v("Unsaved changes"));
	}, [e, T]);
	let [ae, D] = (0, P.useState)("outdoors"), [O, oe] = (0, P.useState)(!1), [se, ce] = (0, P.useState)(null), [A, j] = (0, P.useState)("section"), [le, ue] = (0, P.useState)(), [de, fe] = (0, P.useState)(!1), [pe, me] = (0, P.useState)(""), [_e, ve] = (0, P.useState)(!1), [ye, be] = (0, P.useState)(null), Ce = ye === "climbs", Te = ye === "descents", Ee = ye === "sections", [De, Oe] = (0, P.useState)(!1), [M, ke] = (0, P.useState)(!1), [Ae, je] = (0, P.useState)(), Me = b(e), Ne = S(e), Pe = (0, P.useMemo)(() => E(e), [e.segments, e.activeVariantId]), Fe = (0, P.useMemo)(() => u(Pe), [Pe]);
	(0, P.useEffect)(() => {
		Fo?.update(Fe, De), Io?.update(Fe, M);
	}, [
		Fe,
		De,
		M
	]);
	let Ie = xe(e), Le = (0, P.useRef)(null), N = (0, P.useRef)(null);
	(0, P.useEffect)(() => z.subscribe(() => t(z.document)), []), (0, P.useEffect)(() => w(Fa(e)), [e.activeVariantId, e.extensions]), (0, P.useEffect)(() => {
		ce(null), ve(!1), fe(!1), be(null), je(void 0);
	}, [Ie, e.activeVariantId]), (0, P.useEffect)(() => {
		if (!Le.current) return;
		let t = k(Le.current, Pe, !!we(e), (e) => {
			if (!e) Mo?.remove(), Mo = null;
			else if (jo) {
				if (Mo) Mo.setLngLat([e.lng, e.lat]);
				else {
					let t = window.document.createElement("span");
					t.className = "route-profile-marker", Mo = new Se({ element: t }).setLngLat([e.lng, e.lat]).addTo(jo);
				}
			}
		}, {
			laps: Me,
			circuitRepeats: Ne.length > 0,
			circuits: a(e),
			..._e ? { onSelectRange: (e, t) => ce([e, t]) } : {},
			onToggleSelection: He,
			onToggleClimbs: () => ze(Ce ? null : "climbs"),
			climbsOpen: Ce,
			onToggleMapClimbs: () => Oe(!De),
			mapClimbsVisible: De,
			onToggleDescents: () => ze(Te ? null : "descents"),
			descentsOpen: Te,
			onToggleMapDescents: () => ke(!M),
			mapDescentsVisible: M,
			onManageSections: Be,
			sectionsOpen: Ee
		});
		return N.current = t ?? null, No = N.current, () => {
			t?.destroy(), No === t && (No = null), N.current === t && (N.current = null);
		};
	}, [
		Pe,
		_e,
		Ce,
		Te,
		Ee,
		De,
		M,
		Me,
		Ne,
		e.style.color
	]), (0, P.useEffect)(() => {
		let t = e.sections.find((e) => e.id === Ae), n = t && ge(e, t.start), r = t && ge(e, t.end);
		Ee && n !== void 0 && r !== void 0 ? N.current?.setSelection(n, r) : _e || N.current?.clearSelection();
	}, [
		Ee,
		Ae,
		e.sections,
		Pe
	]), (0, P.useEffect)(() => {
		let e = jo;
		if (!e) return;
		let t = () => {
			(O || e.getSource("retki-terrain-dem")) && (e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})), e.easeTo({ pitch: O ? 55 : 0 });
		};
		return e.on("style.load", t), e.getLayer("the-mapper-route") && t(), () => {
			e.off("style.load", t);
		};
	}, [O, ae]);
	let Re = ({ assets: e, markerKinds: t }) => he({
		fitPadding: Vo,
		accessToken: Ea.dataset.mapboxToken,
		markerAssets: e,
		markerKinds: t,
		contributions: Ho
	});
	function ze(e) {
		if ((Ce || Te) && e !== ye && (N.current?.zoomTo(0, 1), jo && Pe.length > 1)) {
			let e = new h();
			for (let t of Pe) e.extend([t.lng, t.lat]);
			jo.stop(), jo.fitBounds(e, {
				padding: Vo(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}
		ve(!1), fe(!1), ce(null), be(e);
	}
	function Be() {
		ze(Ee ? null : "sections");
	}
	function Ve(e) {
		je(e), ze("sections");
	}
	function He() {
		if (j("section"), fe(!1), ue(void 0), be(null), _e) {
			ve(!1), ce(null);
			return;
		}
		let t = ft(e), n = N.current?.getViewport();
		t > 1 && (ve(!0), ce(n && (n[0] > 0 || n[1] < 1) ? n : [0, Math.min(1, 5e3 / t)]));
	}
	function Ue(t) {
		let n = Ne.find((e) => e.id === t), r = n && ge(e, n.start), i = n && ge(e, n.end);
		be(null), j("circuit"), ue(t), ve(!0), fe(!t), me("");
		let a = ft(e), o = N.current?.getViewport();
		a > 1 && ce(r !== void 0 && i !== void 0 ? [r, i] : o && (o[0] > 0 || o[1] < 1) ? o : [0, Math.min(1, 5e3 / a)]);
	}
	async function We() {
		if (!y) {
			x(!0), v(""), re(!0), ee({
				kind: "saving",
				title: "Saving route…",
				detail: "Saving your route and all variants."
			});
			try {
				let e = await Va(s);
				c(!1), ie.current = e.savedDocument, p(Ia.publication), ee(e.changedDuringSave ? {
					kind: "warning",
					title: "Saved — newer edits need saving",
					detail: "Your earlier changes were saved. Save again to keep the edits made while saving."
				} : {
					kind: "success",
					title: "Route saved",
					detail: "All variants and changes have been saved."
				});
			} catch (e) {
				(e.status === 409 || e.status === 428) && c(!0), ee({
					kind: "error",
					title: "Route wasn’t saved",
					detail: e.message || "Please try again. Your edits are still here."
				});
			} finally {
				x(!1);
			}
		}
	}
	let Ke = T && /* @__PURE__ */ (0, F.jsx)("span", {
		className: `retki-save-icon retki-save-icon--${T.kind}`,
		"aria-hidden": "true",
		children: T.kind === "saving" ? /* @__PURE__ */ (0, F.jsx)("span", { className: "retki-save-spinner" }) : /* @__PURE__ */ (0, F.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: T.kind === "success" ? /* @__PURE__ */ (0, F.jsx)("path", { d: "m5 12 4 4L19 6" }) : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
				/* @__PURE__ */ (0, F.jsx)("path", { d: "M12 8v5" }),
				/* @__PURE__ */ (0, F.jsx)("path", { d: "M12 17h.01" }),
				/* @__PURE__ */ (0, F.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "10"
				})
			] })
		})
	}), qe = /* @__PURE__ */ (0, F.jsxs)("header", {
		className: "retki-editor-heading",
		children: [
			/* @__PURE__ */ (0, F.jsxs)("div", { children: [/* @__PURE__ */ (0, F.jsx)("p", {
				className: "eyebrow",
				children: "Route builder"
			}), /* @__PURE__ */ (0, F.jsx)("h1", { children: Ia.routeID ? "Edit route" : "Create route" })] }),
			Oa ? /* @__PURE__ */ (0, F.jsx)("a", {
				href: ka,
				children: "Your routes"
			}) : /* @__PURE__ */ (0, F.jsx)("a", {
				href: ja(),
				onClick: (e) => {
					e.preventDefault(), Wa();
				},
				children: "Sign in"
			}),
			/* @__PURE__ */ (0, F.jsx)("p", {
				className: "retki-editor-intro",
				children: "Click the map to add stops. Drag the line to reshape it. Select a stop to edit it."
			})
		]
	}), Je = /* @__PURE__ */ (0, F.jsxs)("div", {
		className: "routing-preferences",
		children: [/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Routing preference", /* @__PURE__ */ (0, F.jsxs)("select", {
			"aria-label": "Routing preference",
			value: C,
			onChange: (e) => {
				w(e.target.value), Ja(e.target.value), v("Routing preference changed. New and recalculated legs will use it.");
			},
			children: [
				/* @__PURE__ */ (0, F.jsx)("option", {
					value: "road",
					children: "Prefer paved roads"
				}),
				/* @__PURE__ */ (0, F.jsx)("option", {
					value: "gravel",
					children: "Mixed roads and trails"
				}),
				/* @__PURE__ */ (0, F.jsx)("option", {
					value: "mountain_bike",
					children: "Mountain bike trails"
				})
			]
		})] }), /* @__PURE__ */ (0, F.jsx)("p", {
			className: "control-hint",
			children: "Chooses roads for new or recalculated legs. Actual surfaces are detected from map data; missing tags stay unknown."
		})]
	}), Ye = Oa && (Ia.routeID ? /* @__PURE__ */ (0, F.jsx)(Co, {
		publication: d,
		publish: Ha,
		onChange: p
	}) : /* @__PURE__ */ (0, F.jsx)("p", {
		className: "retki-share__hint",
		children: "Save the route to get a link you can share."
	})), Xe = Oa ? /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		/* @__PURE__ */ (0, F.jsx)("button", {
			type: "button",
			className: "retki-save",
			disabled: y || !e.segments.length,
			"aria-busy": y,
			onClick: () => void We(),
			children: y ? "Saving…" : s ? "Save as a new route" : T?.kind === "success" ? "✓ Saved" : "Save route"
		}),
		T ? /* @__PURE__ */ (0, F.jsxs)("div", {
			className: `retki-save-result retki-save-result--${T.kind}`,
			children: [Ke, /* @__PURE__ */ (0, F.jsx)("span", { children: T.title })]
		}) : _ && /* @__PURE__ */ (0, F.jsx)("p", {
			className: "retki-save-status",
			role: "status",
			children: _
		}),
		Ye
	] }) : /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)("a", {
		className: "retki-save",
		href: ja(),
		onClick: (e) => {
			e.preventDefault(), Wa();
		},
		children: "Sign in to save"
	}), _ ? /* @__PURE__ */ (0, F.jsx)("p", {
		className: "retki-save-status",
		role: "status",
		children: _
	}) : /* @__PURE__ */ (0, F.jsx)("p", {
		className: "retki-save-status",
		children: "Sign in to save and share. Drawing and GPX export work without an account."
	})] }), Ze = /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsxs)("label", { children: ["Map", /* @__PURE__ */ (0, F.jsxs)("span", {
		className: "map-theme-select",
		children: [/* @__PURE__ */ (0, F.jsx)("select", {
			"aria-label": "Map theme",
			value: ae,
			onChange: (e) => {
				D(e.target.value), jo?.setStyle(f[e.target.value]);
			},
			children: [
				"outdoors",
				"streets",
				"satelliteStreets",
				"light",
				"dark"
			].map((e) => /* @__PURE__ */ (0, F.jsx)("option", {
				value: e,
				children: e === "satelliteStreets" ? "Satellite" : e[0].toUpperCase() + e.slice(1)
			}, e))
		}), /* @__PURE__ */ (0, F.jsx)("svg", {
			viewBox: "0 0 20 20",
			width: "14",
			height: "14",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.6",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, F.jsx)("path", {
				d: "m5 7.5 5 5 5-5",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})
		})]
	})] }), /* @__PURE__ */ (0, F.jsx)("button", {
		type: "button",
		"aria-pressed": O,
		onClick: () => oe(!O),
		children: "3D terrain"
	})] });
	return /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [
		T && te && /* @__PURE__ */ (0, F.jsxs)("div", {
			className: `retki-save-notice retki-save-result--${T.kind}`,
			role: T.kind === "error" ? "alert" : "status",
			"aria-atomic": "true",
			children: [
				Ke,
				/* @__PURE__ */ (0, F.jsxs)("div", { children: [/* @__PURE__ */ (0, F.jsx)("strong", { children: T.title }), /* @__PURE__ */ (0, F.jsx)("p", { children: T.detail })] }),
				T.kind !== "saving" && /* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss save notification",
					onClick: () => re(!1),
					children: /* @__PURE__ */ (0, F.jsx)("svg", {
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, F.jsx)("path", { d: "m6 6 12 12M18 6 6 18" })
					})
				})
			]
		}),
		n && /* @__PURE__ */ (0, F.jsx)(ut, {
			stale: Ra(),
			name: n.name,
			error: i,
			onChoose: (e) => {
				try {
					let t = Ra();
					Ba(e), t && e && c(!0), r(void 0), o(""), e && v(t ? "Older local edits restored. Save as a new route to keep both versions." : "Draft restored. Save to create this route.");
				} catch {
					o("This draft could not be restored. Start fresh to open an empty route.");
				}
			}
		}),
		Oa && /* @__PURE__ */ (0, F.jsx)("a", {
			className: "retki-editor-close",
			href: ka,
			"aria-label": "Close route builder",
			children: "×"
		}),
		/* @__PURE__ */ (0, F.jsx)(Za, {
			onPickCircuit: de ? (t) => {
				let n = Ge(e, t);
				n ? (ce(n), fe(!1), me("")) : me("No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.");
			} : void 0,
			onEditSection: Ve,
			onSelectCircuit: Ue,
			createRenderer: Re,
			panelHeader: qe,
			routingPreferences: Je,
			ridePlan: /* @__PURE__ */ (0, F.jsxs)(F.Fragment, { children: [/* @__PURE__ */ (0, F.jsx)(xo, {
				route: e,
				rideType: C,
				api: Ea.dataset.routesApi || "/api/routes"
			}), /* @__PURE__ */ (0, F.jsx)(Ao, {
				route: e,
				api: Ea.dataset.routesApi || "/api/routes",
				getMap: Po
			})] }),
			panelActions: Xe,
			mapTools: Ze
		}),
		Ee && /* @__PURE__ */ (0, F.jsx)(lt, {
			document: e,
			editor: z,
			selectedId: Ae,
			onSelect: je,
			onAdd: He,
			onClose: () => be(null)
		}),
		(Ce || Te) && Fe && /* @__PURE__ */ (0, F.jsx)(mt, {
			kind: Te ? "descents" : "climbs",
			analysis: Fe,
			showRanges: Te ? M : De,
			onToggleMapRanges: () => Te ? ke(!M) : Oe(!De),
			getMap: () => jo,
			onClose: () => ze(null),
			onInspect: (e, t) => {
				N.current?.zoomTo(e / Fe.total, t / Fe.total), jo && l(jo, ne(Fe, e, t), {
					padding: Vo(),
					duration: 0
				});
			}
		}, ye),
		se && /* @__PURE__ */ (0, F.jsx)(pt, {
			purpose: A,
			circuitId: le,
			pickingCircuit: de,
			circuitPickError: pe,
			onPickCircuit: () => {
				fe(!0), me("");
			},
			analysis: Fe,
			document: e,
			editor: z,
			range: se,
			getMap: () => jo,
			onRangeChange: (e, t) => {
				e === null || t === null ? N.current?.clearSelection() : N.current?.setSelection(e, t);
			},
			onClose: () => {
				ce(null), ve(!1), fe(!1);
			},
			onAdded: () => {
				ce(null), ve(!1), fe(!1), v(`${A === "circuit" ? "Circuit updated" : "Section added"}. Undo is available; save when ready.`);
			}
		}, `${A}:${le || "new"}`),
		e.segments.length > 0 && !we(e) && /* @__PURE__ */ (0, F.jsxs)("section", {
			className: "retki-elevation-message",
			"aria-label": "Route elevation status",
			children: [/* @__PURE__ */ (0, F.jsxs)("div", {
				className: "elevation-profile__header",
				children: [/* @__PURE__ */ (0, F.jsx)("span", {
					className: "elevation-profile__title",
					children: "Elevation"
				}), /* @__PURE__ */ (0, F.jsxs)("div", {
					className: "elevation-profile__actions",
					children: [/* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						"aria-label": "Select section",
						"aria-pressed": _e,
						onClick: He,
						children: "Add section"
					}), /* @__PURE__ */ (0, F.jsx)("button", {
						type: "button",
						"aria-label": "Manage sections",
						"aria-pressed": Ee,
						onClick: Be,
						children: "Manage sections"
					})]
				})]
			}), /* @__PURE__ */ (0, F.jsxs)("div", {
				className: "retki-elevation-status",
				children: [/* @__PURE__ */ (0, F.jsx)("p", {
					role: "status",
					children: m === "loading" ? "Loading terrain elevation…" : "No elevation data is available for this route yet."
				}), m !== "loading" && /* @__PURE__ */ (0, F.jsx)("button", {
					type: "button",
					onClick: () => Ro?.(),
					children: "Retry elevation"
				})]
			})]
		}),
		/* @__PURE__ */ (0, F.jsx)("div", {
			ref: Le,
			id: "route-elevation-profile",
			className: "elevation-profile retki-elevation",
			hidden: !0,
			role: "region",
			"aria-label": "Route elevation profile"
		})
	] });
}
if (Ea.dataset.mapboxToken?.trim()) (0, nt.createRoot)(Ea).render(/* @__PURE__ */ (0, F.jsx)(Uo, {}));
else {
	let e = window.document.createElement("p");
	e.textContent = "The map is unavailable. Please try again later.", Ea.replaceChildren(e);
	let t = window.document.createElement("a");
	t.href = Ea.dataset.routesUrl, t.textContent = "Return to routes", Ea.append(t);
}
//#endregion

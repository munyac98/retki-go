import { $ as e, A as t, At as n, B as r, C as i, Ct as a, Dt as o, E as s, Et as c, F as l, G as u, H as d, I as f, J as p, L as m, M as h, Mt as g, N as _, Nt as v, Ot as y, P as b, Pt as x, Q as S, R as C, S as w, St as T, T as E, Tt as D, U as O, V as k, W as A, X as j, Y as M, Z as ee, _ as N, _t as te, a as ne, at as re, b as P, bt as ie, c as F, ct as ae, d as oe, dt as I, et as se, f as L, ft as R, g as ce, gt as le, h as ue, ht as de, i as z, it as fe, jt as pe, k as me, kt as he, l as ge, lt as B, m as _e, mt as ve, n as ye, nt as be, o as xe, ot as Se, p as Ce, pt as we, q as Te, r as Ee, rt as De, s as V, st as Oe, t as ke, tt as Ae, u as je, ut as H, v as Me, w as Ne, wt as Pe, x as Fe, xt as Ie, y as Le, yt as Re, z as ze } from "./route-renderer-xy1xUihL.js";
import { a as Be, c as Ve, i as He, l as Ue, n as We, o as Ge, r as Ke, s as qe, t as Je } from "./mapper-shared-Dz_00ooq.js";
//#region web/mapper/CustomCursorPicker.tsx
var U = le(), W = de();
function Ye({ selected: e }) {
	let t = (0, U.useSyncExternalStore)(x, pe, () => null), [r, i] = (0, U.useState)(!1), [a, s] = (0, U.useState)(""), l = (0, U.useRef)(0);
	(0, U.useEffect)(() => () => {
		l.current++;
	}, []);
	async function u(e) {
		let t = ++l.current, r = c();
		i(!0), s("");
		try {
			let i = await n(e);
			if (t !== l.current) {
				g(i);
				return;
			}
			let a = c() === r;
			v(i), a && o("custom");
		} catch (e) {
			t === l.current && s(e.message);
		} finally {
			t === l.current && i(!1);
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
						e.target.value = "", t && u(t);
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
				t && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("div", {
						className: "route-custom-cursor__preview",
						children: [
							/* @__PURE__ */ (0, W.jsx)("img", {
								src: t.stillURL,
								alt: "Your custom route marker",
								className: t.circle ? "is-circle" : ""
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								"aria-pressed": e === "custom",
								onClick: () => o("custom"),
								children: "Use custom image"
							}),
							/* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								disabled: r,
								onClick: () => {
									v(null), o("dot"), s("");
								},
								children: "Remove"
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Size ",
							/* @__PURE__ */ (0, W.jsxs)("output", { children: [t.size, " px"] }),
							/* @__PURE__ */ (0, W.jsx)("input", {
								"aria-label": "Custom marker size",
								type: "range",
								min: "16",
								max: "64",
								step: "1",
								value: t.size,
								onChange: (e) => he({ size: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", {
						className: "route-music__slider",
						children: [
							"Vertical position ",
							/* @__PURE__ */ (0, W.jsxs)("output", { children: [t.offset, " px"] }),
							/* @__PURE__ */ (0, W.jsx)("input", {
								"aria-label": "Custom marker vertical position",
								type: "range",
								min: "-32",
								max: "32",
								step: "1",
								value: t.offset,
								onChange: (e) => he({ offset: Number(e.target.value) })
							})
						]
					}),
					/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Shape", /* @__PURE__ */ (0, W.jsxs)("select", {
						value: t.circle ? "circle" : "original",
						onChange: (e) => he({ circle: e.target.value === "circle" }),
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
							checked: t.flip,
							onChange: (e) => he({ flip: e.target.checked })
						}), "Flip with travel direction"]
					})
				] })
			]
		})]
	});
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/routing/result-cache.ts
var Xe = class {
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
function Ze(e, t) {
	return `${e}:${Qe(t)}`;
}
function Qe(e) {
	return Array.isArray(e) ? `[${e.map(Qe).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${Qe(t)}`).join(",")}}` : JSON.stringify(e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/routing/route-planner.ts
var $e = class {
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
		this.editor = e, this.provider = t, this.options = n, this.#l = n.createId ?? (() => crypto.randomUUID()), this.#u = n.debounceMs ?? 250, this.#d = n.resultCache ?? new Xe(), this.#r = rt(e.document), this.rememberDocumentPairs(e.document), this.#c = e.subscribe((e, t) => {
			e.geometryLocked ? this.cancelRouting() : (t.type === "history.undo" || t.type === "history.redo") && rt(e) !== this.#r || t.type === "document.replace" ? (this.#r = rt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting(), at(e).some(([t, n]) => !lt(e, t, n)) && this.schedule()) : (t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : []).some((e) => e.type === "variant.add" && !!e.path || e.type === "variant.select" || e.type === "variant.remove" || e.type === "variant.branch.add") ? (this.#r = rt(e), this.#i = [], this.#a = void 0, this.rememberDocumentPairs(e), this.cancelRouting()) : nt(e, t, this.#r) && (this.#r = rt(e), this.schedule());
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
		this.#r = rt(this.editor.document), this.rememberDocumentPairs(this.editor.document), this.#i = [], this.#a = void 0, this.cancelRouting(), this.editor.document.segments.length > 0 && this.setSuccess(0);
	}
	selectAlternative(e) {
		let t = this.#i[e];
		if (!t) throw RangeError(`Route alternative ${e} was not found.`);
		if (this.#a) {
			let [e, n] = this.#a, r = this.editor.document, i = r.waypoints.find(({ id: t }) => t === e), a = r.waypoints.find(({ id: e }) => e === n), o = t.legs[0];
			if (!i || !a || !o) throw Error("The route changed before selecting an alternative.");
			this.replacePairs(r, /* @__PURE__ */ new Map([[ot(i, a), o]])), this.#o.set(ot(i, a), st(i, a));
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
			pendingLegs: [ct(r, i)]
		});
		try {
			let n = await this.routeRequest({
				waypoints: [r.coordinate, i.coordinate],
				...this.options.profileId ? { profileId: this.options.profileId } : {},
				...this.options.routingOptions ? { options: this.options.routingOptions } : {}
			}, a.signal), o = n.routes[0]?.legs[0];
			if (!o) throw Error(`${this.provider.id} returned no route leg.`);
			if (a.signal.aborted || rt(this.editor.document) !== rt(t)) return;
			this.editor.execute({
				type: "segments.replace",
				segments: t.segments.map((t) => t.id === e ? this.createSegment(r, i, o, t) : t)
			}, { history: "ignore" }), this.#o.set(ot(r, i), st(r, i)), this.#a = [r.id, i.id], this.#i = n.routes, this.setSuccess(0);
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
		let t = at(e).filter(([t, n]) => this.#o.get(ot(t, n)) !== st(t, n) || !lt(e, t, n));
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
			pendingLegs: t.map(([e, t]) => ct(e, t))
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
		let n = at(e), r = (await this.routeRequest({
			waypoints: it(e),
			...this.options.profileId ? { profileId: this.options.profileId } : {},
			...this.options.alternatives ? { alternatives: this.options.alternatives } : {},
			...this.options.routingOptions ? { options: this.options.routingOptions } : {}
		}, t)).routes.filter(({ legs: e }) => e.length === n.length), i = r[0];
		if (!i) throw Error(`${this.provider.id} returned an unexpected number of route legs.`);
		t.aborted || rt(this.editor.document) !== rt(e) || (this.#i = r, this.#a = void 0, this.applyCandidate(e, i), this.rememberRoutedPairs(e), this.setSuccess(0));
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
		if (n.aborted || rt(this.editor.document) !== rt(e)) return;
		this.replacePairs(e, new Map(i.map(({ start: e, end: t, leg: n }) => [ot(e, t), n])));
		for (let { start: e, end: t } of i) this.#o.set(ot(e, t), st(e, t));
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
		let n = at(e), r = [];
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
		let n = at(e).flatMap(([n, r]) => {
			let i = t.get(ot(n, r));
			if (i) return [this.createSegment(n, r, i, lt(e, n, r))];
			let a = lt(e, n, r);
			return a ? [a] : [];
		});
		this.editor.execute({
			type: "segments.replace",
			segments: n
		}, { history: "ignore" });
	}
	rememberDocumentPairs(e) {
		this.#o.clear();
		for (let [t, n] of at(e)) lt(e, t, n) && this.#o.set(ot(t, n), st(t, n));
	}
	rememberRoutedPairs(e) {
		this.#o.clear();
		for (let [t, n] of at(e)) this.#o.set(ot(t, n), st(t, n));
	}
	forgetRemovedPairs(e) {
		let t = new Set(at(e).map(([e, t]) => ot(e, t)));
		for (let e of this.#o.keys()) t.has(e) || this.#o.delete(e);
	}
	async routeRequest(e, t) {
		let n = Ze(this.provider.id, e), r = this.#d.get(n);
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
			alternatives: this.#i.map(et)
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
function et(e, t) {
	return {
		index: t,
		geometry: e.geometry,
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { climbingMeters: tt(e.elevations) }
	};
}
function tt(e) {
	let t = 0;
	for (let n = 1; n < e.length; n += 1) t += Math.max(0, (e[n] ?? 0) - (e[n - 1] ?? 0));
	return t;
}
function nt(e, t, n) {
	return t.type === "command" && t.command.type === "segments.replace" ? !1 : rt(e) !== n;
}
function rt(e) {
	let t = e.waypoints.map(({ id: e, coordinate: t }) => `${e}:${t.longitude},${t.latitude}`).join(";");
	return `${e.activeVariantId ?? "primary"}:${e.closed ? "closed" : "open"}:${t}`;
}
function it(e) {
	let t = e.waypoints.map(({ coordinate: e }) => e), n = t[0];
	return e.closed && n ? [...t, n] : t;
}
function at(e) {
	let t = [];
	for (let n = 0; n < e.waypoints.length - 1; n += 1) {
		let r = e.waypoints[n], i = e.waypoints[n + 1];
		r && i && t.push([r, i]);
	}
	let n = e.waypoints[0], r = e.waypoints.at(-1);
	return e.closed && n && r && t.push([r, n]), t;
}
function ot(e, t) {
	return `${e.id}->${t.id}`;
}
function st(e, t) {
	return [e, t].map(({ coordinate: e }) => `${e.longitude},${e.latitude}`).join(";");
}
function ct(e, t) {
	return {
		startWaypointId: e.id,
		endWaypointId: t.id,
		geometry: {
			type: "LineString",
			coordinates: [e.coordinate, t.coordinate]
		}
	};
}
function lt(e, t, n) {
	return e.segments.find(({ startWaypointId: e, endWaypointId: r }) => e === t.id && r === n.id);
}
//#endregion
//#region web/mapper/MemeMode.tsx
function ut({ points: e, onPoint: t, onPlaying: n, getMap: r, onControls: i, presentation: a, onPresentationChange: s }) {
	let [l] = (0, U.useState)(() => a ?? te), [u, d] = (0, U.useState)(!1), [f, p] = (0, U.useState)(l.enabled), [m, h] = (0, U.useState)(l.music), [g, _] = (0, U.useState)(l.beatOffset), b = (0, U.useSyncExternalStore)(x, pe, () => null), [S, C] = (0, U.useState)(!1), [w, E] = (0, U.useState)(!1), [O, k] = (0, U.useState)(l.speed), [A, j] = (0, U.useState)(String(l.bpm)), [M, ee] = (0, U.useState)(l.intensity), N = Math.max(40, Math.min(240, Number(A) || 128)), [ne, P] = (0, U.useState)(!1), ie = (0, U.useRef)(null), F = (0, U.useRef)(null), ae = (0, U.useRef)([]), oe = (0, U.useRef)(l.beatOffset), I = (0, U.useRef)({
		speed: O,
		bpm: N,
		intensity: M
	});
	I.current = {
		speed: O,
		bpm: N,
		intensity: M
	};
	let se = (0, U.useRef)(!1), L = (0, U.useRef)(!1), R = (0, U.useRef)(null), ce = (0, U.useCallback)(() => {
		ie.current?.pause(), R.current?.pause();
	}, []);
	(0, U.useEffect)(() => (i?.({ pause: ce }), () => i?.(null)), [ce, i]), (0, U.useEffect)(() => {
		let i = null, a = () => {
			let e = r();
			return !i && e && (i = fe(e, ce), F.current = i), i;
		}, o = Oe(e, (e) => {
			t(e), e && se.current && ie.current && a()?.show(e, ie.current.time() - oe.current, I.current.bpm, I.current.intensity);
		}, (e) => {
			se.current = e, C(e), n(e), e || (L.current || ie.current?.pause(), i?.reset());
		});
		o.setSpeed(I.current.speed), R.current = o, E(o.available);
		let s = () => {
			document.hidden && ce();
		};
		return document.addEventListener("visibilitychange", s), () => {
			o.destroy(), i?.destroy(), F.current = null, R.current = null, document.removeEventListener("visibilitychange", s);
		};
	}, [
		e,
		t,
		n,
		r,
		ce
	]), (0, U.useEffect)(() => {
		R.current?.setSpeed(O);
	}, [O]), (0, U.useEffect)(() => {
		M === 0 && F.current?.reset();
	}, [M]);
	let le = (0, U.useCallback)((e) => {
		R.current?.pause(), ie.current = e, P(!!e);
	}, []), ue = (0, U.useCallback)((e) => {
		L.current = !0;
		try {
			e ? R.current?.play() : R.current?.pause();
		} finally {
			L.current = !1;
		}
	}, []);
	function de() {
		let e = performance.now(), t = ae.current.at(-1);
		oe.current = Math.min(120, ie.current?.time() ?? 0), _(oe.current), (t === void 0 || e - t >= 2e3) && (ae.current = []), ae.current = [...ae.current.slice(-7), e];
		let n = Se(ae.current);
		n && j(String(n));
	}
	let z = (0, U.useSyncExternalStore)(y, c, () => "dot");
	return (0, U.useEffect)(() => {
		v(Ie(l.custom)), o(l.cursor), d(!0);
	}, [l]), (0, U.useEffect)(() => {
		u && s?.({
			version: 1,
			enabled: f,
			cursor: z,
			speed: O,
			bpm: N,
			intensity: M,
			beatOffset: g,
			music: m,
			custom: T(b)
		});
	}, [
		u,
		f,
		z,
		O,
		N,
		M,
		g,
		m,
		b,
		s
	]), /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group route-cursor-picker",
		onToggle: (e) => {
			e.currentTarget.open || ce();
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
						checked: f,
						onChange: (e) => p(e.target.checked)
					}), "Show this presentation on the public page"]
				}),
				/* @__PURE__ */ (0, W.jsxs)("div", {
					className: "route-cursor-picker__playback",
					children: [/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						disabled: !w,
						"aria-pressed": S,
						onClick: () => {
							S ? R.current?.pause() : ie.current ? ie.current.play() : R.current?.play();
						},
						children: S ? "Pause" : "Play route"
					}), /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						disabled: !w,
						onClick: () => {
							R.current?.restart(), ie.current?.restart();
						},
						children: "Restart"
					})]
				}),
				/* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: w ? `One lap in ${Math.round(60 / O)} seconds. Loops until paused.` : "Draw or import a route to play it."
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", {
					className: "route-music__slider",
					children: [
						"Playback speed ",
						/* @__PURE__ */ (0, W.jsxs)("output", { children: [O, "×"] }),
						/* @__PURE__ */ (0, W.jsx)("input", {
							"aria-label": "Playback speed",
							type: "range",
							min: ".5",
							max: "16",
							step: ".5",
							value: O,
							onChange: (e) => k(Number(e.target.value))
						})
					]
				}),
				/* @__PURE__ */ (0, W.jsx)(re, {
					initialClip: l.music,
					onClipChange: h,
					onReady: le,
					onPlaying: ue
				}),
				ne && /* @__PURE__ */ (0, W.jsxs)("div", {
					className: "route-music__settings",
					children: [
						/* @__PURE__ */ (0, W.jsxs)("div", {
							className: "route-music__row",
							children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Tempo (BPM)", /* @__PURE__ */ (0, W.jsx)("input", {
								type: "number",
								min: "40",
								max: "240",
								value: A,
								onChange: (e) => j(e.target.value),
								onBlur: () => j(String(N))
							})] }), /* @__PURE__ */ (0, W.jsx)("button", {
								type: "button",
								onClick: de,
								children: "Tap beat"
							})]
						}),
						/* @__PURE__ */ (0, W.jsxs)("label", {
							className: "route-music__slider",
							children: [
								"Camera pulse ",
								/* @__PURE__ */ (0, W.jsx)("output", { children: M === 0 ? "Off" : `${Math.round(M / .6 * 100)}%` }),
								/* @__PURE__ */ (0, W.jsx)("input", {
									"aria-label": "Camera pulse intensity",
									type: "range",
									min: "0",
									max: ".6",
									step: ".05",
									value: M,
									onChange: (e) => ee(Number(e.target.value))
								})
							]
						}),
						/* @__PURE__ */ (0, W.jsx)("p", {
							className: "control-hint",
							children: "Tap along with the music to align the beat. Camera motion is disabled when reduced motion is enabled. Dragging the map pauses the preview."
						})
					]
				}),
				/* @__PURE__ */ (0, W.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, W.jsx)("legend", {
					className: "visually-hidden",
					children: "Moving route marker"
				}), /* @__PURE__ */ (0, W.jsx)("div", {
					className: "route-cursor-picker__choices",
					children: D.map((e) => /* @__PURE__ */ (0, W.jsxs)("label", { children: [
						/* @__PURE__ */ (0, W.jsx)("input", {
							type: "radio",
							name: "route-cursor",
							value: e.id,
							checked: z === e.id,
							onChange: () => o(e.id)
						}),
						/* @__PURE__ */ (0, W.jsx)("span", {
							className: "route-cursor-picker__art",
							"aria-hidden": "true",
							dangerouslySetInnerHTML: { __html: Pe(e.id, !1) }
						}),
						/* @__PURE__ */ (0, W.jsx)("span", { children: e.label })
					] }, e.id))
				})] }),
				/* @__PURE__ */ (0, W.jsx)(Ye, { selected: z }),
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
function dt(e, t) {
	let n = B(e), r, i = Infinity;
	for (let e = 1; e < n.length; e++) {
		let a = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, o = We(a, Ke(a, t));
		if (!o) continue;
		let s = Be(t, o);
		s < i && (i = s, r = o);
	}
	if (!r || i > 30) return;
	let a = [], o = 0, s;
	for (let e = 1; e < n.length; e++) {
		let t = {
			type: "LineString",
			coordinates: [n[e - 1].coordinate, n[e].coordinate]
		}, i = Be(t.coordinates[0], t.coordinates[1]), c = Ke(t, r), l = We(t, c), u = Be(r, l);
		u <= 10 ? (!s || u < s.distance) && (s = {
			metres: o + i * c,
			distance: u,
			coordinate: l
		}) : s &&= (a.push(s), void 0), s && Be(r, t.coordinates[1]) > 10 && (a.push(s), s = void 0), o += i;
	}
	s && a.push(s);
	for (let e = 1; e < a.length; e++) {
		let t = a[e - 1], n = a[e];
		if (n.metres - t.metres >= 50 && Be(t.coordinate, n.coordinate) <= 20) return [t.metres / o, n.metres / o];
	}
}
//#endregion
//#region web/mapper/upstream/editor/ColorPicker.tsx
var ft = l(), pt = f(), mt = [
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
function ht({ value: e, compact: t = !1, onChange: n, "aria-label": r = "Color" }) {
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
		}), i && (0, pt.createPortal)(/* @__PURE__ */ (0, W.jsxs)("div", {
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
					children: mt.map((t) => /* @__PURE__ */ (0, W.jsx)("button", {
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
function gt({ label: e, ...t }) {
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
function _t({ editor: e, route: t }) {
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
							/* @__PURE__ */ (0, W.jsx)(ht, {
								compact: !0,
								"aria-label": `${t.label} color`,
								value: t.color,
								onChange: (n, r) => e.execute({
									type: "annotationType.update",
									annotationTypeId: t.id,
									color: n
								}, { historyGroup: r })
							}),
							/* @__PURE__ */ (0, W.jsx)(gt, {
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
function vt({ editor: e, route: t, section: n, scope: r, onScopeChange: i, onClose: a }) {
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
			/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section color", /* @__PURE__ */ (0, W.jsx)(ht, {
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
			/* @__PURE__ */ (0, W.jsx)(gt, {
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
function yt({ document: e, editor: t, selectedId: n, onSelect: r, onAdd: i, onClose: a }) {
	let o = (0, U.useRef)(null), [s, c] = (0, U.useState)("active"), l = e.sections.find((e) => e.id === n), u = qe(e);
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
						d(I(e, t.start)),
						"–",
						d(I(e, t.end)),
						" km"
					] })]
				}) }, t.id))
			}),
			l && /* @__PURE__ */ (0, W.jsx)(vt, {
				editor: t,
				route: e,
				section: l,
				scope: s,
				onScopeChange: c,
				onClose: () => r(void 0)
			}, l.id),
			/* @__PURE__ */ (0, W.jsx)(_t, {
				editor: t,
				route: e
			})
		]
	});
}
//#endregion
//#region web/mapper/DraftRecoveryPrompt.tsx
function bt({ name: e, error: t, onChoose: n, stale: r = !1 }) {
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
var xt = (e) => String(Number((e / 1e3).toFixed(3)));
function St(e) {
	return e.segments.reduce((e, t) => e + Ge(t.geometry), 0);
}
function Ct({ analysis: t, document: n, editor: r, range: i, getMap: a, onRangeChange: o, onClose: s, onAdded: c, purpose: l = "section", circuitId: u, pickingCircuit: f = !1, circuitPickError: p = "", onPickCircuit: m }) {
	(0, U.useEffect)(() => (l !== "circuit" && window.document.querySelector(".retki-range-editor input")?.focus(), () => {
		requestAnimationFrame(() => {
			window.document.activeElement === window.document.body && window.document.querySelector("[aria-label=\"Select section\"]")?.focus();
		});
	}), []);
	let h = St(n), [g, _] = (0, U.useState)(xt(i[0] * h)), [v, y] = (0, U.useState)(xt(i[1] * h)), [b, x] = (0, U.useState)(n.annotationTypes[0]?.id ?? ""), S = Ae(n).find((e) => e.id === u), [C, w] = (0, U.useState)(S?.name || ""), [T, E] = (0, U.useState)(String(S?.laps || 2)), [D, O] = (0, U.useState)("");
	(0, U.useEffect)(() => {
		_(xt(i[0] * h)), y(xt(i[1] * h)), O("");
	}, [i, h]);
	let k = Number(g) * 1e3, A = Number(v) * 1e3, j = g.trim() !== "" && v.trim() !== "" && Number.isFinite(k) && Number.isFinite(A) && k >= 0 && A > k && A <= h + .5 && A - k >= 1, M = j ? t?.range(k, Math.min(A, h)) : null, ee = j ? R(n, k / h) : void 0, N = j ? R(n, Math.min(A, h) / h) : void 0;
	(0, U.useEffect)(() => {
		o(j && !f ? k / h : null, j && !f ? Math.min(A, h) / h : null);
	}, [
		g,
		v,
		h,
		j,
		f
	]), (0, U.useEffect)(() => {
		let e = a();
		if (!e) return;
		let t = [];
		if (ee && N && !f) {
			let e = n.segments.findIndex((e) => e.id === ee.segmentId), r = n.segments.findIndex((e) => e.id === N.segmentId);
			for (let i = e; i <= r; i++) {
				let a = He(n.segments[i].geometry, i === e ? ee.offset : 0, i === r ? N.offset : 1);
				for (let e of a.coordinates) t.push([e.longitude, e.latitude]);
			}
		}
		let r = d(e, "retki-profile-selection");
		return r.show(t, "#0f766e"), () => r.destroy();
	}, [
		n.segments,
		g,
		v,
		f
	]), (0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && (e.preventDefault(), s());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [s]);
	let te = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["From (km)", /* @__PURE__ */ (0, W.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: g,
		onChange: (e) => {
			_(e.target.value), O("");
		},
		onBlur: () => {
			g.trim() !== "" && Number.isFinite(k) && _(xt(k));
		}
	})] }), /* @__PURE__ */ (0, W.jsxs)("label", { children: ["To (km)", /* @__PURE__ */ (0, W.jsx)("input", {
		type: "number",
		step: "0.001",
		min: "0",
		value: v,
		onChange: (e) => {
			y(e.target.value), O("");
		},
		onBlur: () => {
			v.trim() !== "" && Number.isFinite(A) && y(xt(A));
		}
	})] })] });
	return /* @__PURE__ */ (0, W.jsxs)("form", {
		className: "retki-range-editor",
		"aria-label": l === "circuit" ? "Circuit range editor" : "Elevation section editor",
		onSubmit: (t) => {
			if (t.preventDefault(), !j || !ee || !N) O(`Choose at least 1 metre, within 0–${xt(h)} km.`);
			else if (l === "circuit") {
				let t = {
					id: u || crypto.randomUUID(),
					name: C.trim() || S?.name || `Circuit ${Ae(n).length + 1}`,
					start: ee,
					end: N,
					laps: Number(T)
				}, i = u ? Ae(n).map((e) => e.id === u ? t : e) : [...Ae(n), t];
				try {
					e({
						...n,
						extensions: {
							...n.extensions,
							"retki.circuitSections": {
								...n.extensions?.["retki.circuitSections"] || {},
								[n.activeVariantId || "primary"]: i
							}
						}
					});
				} catch (e) {
					O(e.message);
					return;
				}
				De(r, n, i), c();
			} else b && !n.annotationTypes.some((e) => e.id === b) ? O("Choose an available section type.") : (r.execute({
				type: "section.addRange",
				start: ee,
				end: N,
				annotationTypeId: b || void 0,
				name: C.trim() || n.annotationTypes.find((e) => e.id === b)?.label || "Route section"
			}), c());
		},
		children: [
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-heading",
				children: [/* @__PURE__ */ (0, W.jsx)("span", { children: l === "circuit" ? "Repeat a circuit" : "Add a route section" }), /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Cancel section selection",
					onClick: s,
					children: "×"
				})]
			}),
			/* @__PURE__ */ (0, W.jsx)("p", { children: l === "circuit" ? f ? "Click the point where your route enters and leaves the loop. We’ll select the lap for you." : "The highlighted loop is one lap. Choose the total number of laps; the ride to and from the loop happens once." : "Drag across the elevation profile or enter a distance range." }),
			l === "circuit" && /* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				"aria-pressed": f,
				onClick: m,
				children: f ? "Waiting for a map click…" : "Choose a different loop on map"
			}),
			p && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: p
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-fields",
				children: [
					l !== "circuit" && te,
					l === "circuit" ? /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Circuit total laps", /* @__PURE__ */ (0, W.jsx)("input", {
						"aria-label": "Circuit total laps",
						type: "number",
						min: "2",
						max: "50",
						value: T,
						onChange: (e) => E(e.target.value)
					})] }) : /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Section type", /* @__PURE__ */ (0, W.jsxs)("select", {
						value: b,
						onChange: (e) => x(e.target.value),
						children: [/* @__PURE__ */ (0, W.jsx)("option", {
							value: "",
							children: "No type"
						}), n.annotationTypes.map((e) => /* @__PURE__ */ (0, W.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Name (optional)", /* @__PURE__ */ (0, W.jsx)("input", {
						value: C,
						maxLength: l === "circuit" ? 80 : 120,
						onChange: (e) => w(e.target.value)
					})] })
				]
			}),
			l === "circuit" && !f && /* @__PURE__ */ (0, W.jsxs)("details", {
				className: "retki-circuit-adjust",
				children: [/* @__PURE__ */ (0, W.jsx)("summary", { children: "Adjust lap distances" }), /* @__PURE__ */ (0, W.jsx)("div", {
					className: "retki-range-fields",
					children: te
				})]
			}),
			j && !f && /* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-range-stats",
				"aria-label": "Selected range statistics",
				children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: [
					String(Number(((A - k) / 1e3).toFixed(3))),
					" km ",
					/* @__PURE__ */ (0, W.jsx)("small", { children: l === "circuit" ? "One lap" : "Distance" })
				] }), M ? /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						"↑ ",
						Math.round(M.ascentM),
						" m ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Ascent" })
					] }),
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						"↓ ",
						Math.round(M.descentM),
						" m ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Descent" })
					] }),
					/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						M.grade >= 0 ? "+" : "",
						M.grade.toFixed(1),
						"% ",
						/* @__PURE__ */ (0, W.jsx)("small", { children: "Average grade" })
					] })
				] }) : /* @__PURE__ */ (0, W.jsx)("span", {
					className: "retki-range-no-height",
					children: "Elevation unavailable for this range."
				})]
			}),
			D && /* @__PURE__ */ (0, W.jsx)("p", {
				role: "alert",
				children: D
			}),
			/* @__PURE__ */ (0, W.jsx)("button", {
				className: "retki-range-add",
				type: "submit",
				disabled: l === "circuit" && f,
				children: l === "circuit" ? u ? "Update circuit" : "Add circuit" : "Add section"
			})
		]
	});
}
//#endregion
//#region web/mapper/ElevationInspector.tsx
function wt({ analysis: e, kind: t, getMap: n, onInspect: i, onClose: a, showRanges: o, onToggleMapRanges: s }) {
	let c = e[t], l = "Descents", u = "Descent", f = "#2563eb";
	t === "climbs" && (l = "Climbs", u = "Climb", f = "#ea580c"), t === "steepDrops" && (l = "Steep drops", u = "Steep drop", f = "#b45309");
	let p = l.toLowerCase(), m = (0, U.useRef)(null), [h, g] = (0, U.useState)(!1);
	(0, U.useEffect)(() => {
		if (m.current) return r(m.current, ".retki-range-heading", () => n()?.getContainer().getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight - 120));
	}, []);
	let [_, v] = (0, U.useState)(null);
	return (0, U.useEffect)(() => (document.querySelector(`[aria-label="Close ${p}"]`)?.focus(), () => {
		requestAnimationFrame(() => {
			document.activeElement === document.body && document.querySelector(`[aria-label^="Inspect ${p} ("]`)?.focus();
		});
	}), [t]), (0, U.useEffect)(() => {
		let e = (e) => {
			e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), a());
		};
		return window.addEventListener("keydown", e), () => window.removeEventListener("keydown", e);
	}, [a]), (0, U.useEffect)(() => {
		let r = n(), i = _ === null ? void 0 : c[_];
		if (!r || !i) return;
		let a = d(r, `retki-${t}-selection`);
		return a.show(L(e, i.startM, i.endM), f), () => a.destroy();
	}, [
		e,
		_,
		t
	]), /* @__PURE__ */ (0, W.jsxs)("section", {
		ref: m,
		"data-minimized": h,
		className: "retki-climb-inspector",
		"aria-label": `Route ${p}`,
		children: [/* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-range-heading",
			tabIndex: 0,
			"aria-label": `Move ${p} panel with arrow keys`,
			children: [
				/* @__PURE__ */ (0, W.jsxs)("span", { children: [
					l,
					" ",
					/* @__PURE__ */ (0, W.jsx)("small", { children: c.length })
				] }),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": h ? `Expand ${p}` : `Minimize ${p}`,
					"aria-expanded": !h,
					onClick: () => g(!h),
					children: h ? "＋" : "−"
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": `Close ${p}`,
					onClick: a,
					children: "×"
				})
			]
		}), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-climb-body",
			hidden: h,
			children: [
				t !== "steepDrops" && /* @__PURE__ */ (0, W.jsxs)("label", {
					className: "retki-climb-toggle",
					children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: o,
						onChange: s
					}), `Show ${t} on map`]
				}),
				t === "steepDrops" && /* @__PURE__ */ (0, W.jsx)("p", { children: "Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile." }),
				c.length === 0 ? /* @__PURE__ */ (0, W.jsx)("p", { children: `No ${p} meet these minimums.` }) : /* @__PURE__ */ (0, W.jsx)("ol", { children: c.slice(0, 20).map((e, n) => /* @__PURE__ */ (0, W.jsx)("li", { children: /* @__PURE__ */ (0, W.jsxs)("button", {
					type: "button",
					"aria-pressed": _ === n,
					onClick: () => {
						v(n), i(e.startM, e.endM);
					},
					children: [/* @__PURE__ */ (0, W.jsxs)("span", { children: [
						u,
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
				c.length > 20 && /* @__PURE__ */ (0, W.jsx)("p", { children: `Showing the first 20 ${p}.` })
			]
		})]
	});
}
//#endregion
//#region web/mapper/routing-activity.ts
var Tt = 0, Et = /* @__PURE__ */ new Set(), Dt = () => Et.forEach((e) => e());
async function Ot(e) {
	Tt++, Dt();
	try {
		return await e;
	} finally {
		Tt--, Dt();
	}
}
var kt = (e) => (Et.add(e), () => {
	Et.delete(e);
});
function At(e = 150) {
	let t = (0, U.useSyncExternalStore)(kt, () => Tt > 0, () => !1), [n, r] = (0, U.useState)(!1);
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
var jt = {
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
function Mt({ name: e }) {
	return /* @__PURE__ */ (0, W.jsx)("svg", {
		className: "retki-tool-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: jt[e]
	});
}
function Nt({ icon: e, label: t, onClick: n, disabled: r, pressed: i, danger: a }) {
	return /* @__PURE__ */ (0, W.jsx)("button", {
		type: "button",
		className: a ? "retki-tool retki-tool--danger" : "retki-tool",
		"aria-label": t,
		title: t,
		disabled: r,
		"aria-pressed": i,
		onClick: n,
		children: /* @__PURE__ */ (0, W.jsx)(Mt, { name: e })
	});
}
function Pt({ route: e, editor: t, distanceKm: n, climbingM: r, pointsVisible: i, onTogglePoints: a, onToggleLoop: o, onClear: s, onFit: c, mapSettings: l }) {
	let u = (0, U.useRef)(null), [d, f] = (0, U.useState)(!1), [p, m] = (0, U.useState)(!1), h = !!e.geometryLocked, g = e.segments.length > 0, _ = At();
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
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "undo",
						label: "Undo (⌘Z)",
						disabled: !t.canUndo,
						onClick: () => t.undo()
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "redo",
						label: "Redo (⇧⌘Z)",
						disabled: !t.canRedo,
						onClick: () => t.redo()
					}),
					/* @__PURE__ */ (0, W.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "reverse",
						label: "Reverse direction",
						disabled: h || e.waypoints.length < 2,
						onClick: () => t.execute({ type: "route.reverse" })
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "loop",
						label: e.closed ? "Open loop" : "Close loop",
						pressed: e.closed,
						disabled: h || !e.closed && e.waypoints.length < 2,
						onClick: o
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "fit",
						label: "Fit route to screen",
						disabled: e.waypoints.length === 0,
						onClick: c
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "points",
						label: i ? "Hide map markers" : "Show map markers",
						pressed: !i,
						onClick: a
					}),
					/* @__PURE__ */ (0, W.jsx)("span", {
						className: "retki-map-tools__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, W.jsx)(Nt, {
						icon: "clear",
						danger: p,
						label: p ? "Click again to clear the route" : "Clear route",
						disabled: !Ft(e),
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
				children: /* @__PURE__ */ (0, W.jsx)(Mt, { name: "layers" })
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
function Ft(e) {
	return e.waypoints.length > 0 || e.segments.length > 0 || e.sections.length > 0 || e.markers.length > 0;
}
//#endregion
//#region web/mapper/upstream/editor/route-context-actions.ts
function It(e) {
	let { route: t, routeAction: n, editor: r, planner: i, branch: a, onEditSection: o, setRouteAction: s, extendRouteAt: c, addWaypointAt: l, applyRouteAction: u, removeWaypoint: d } = e, { branchDraft: f, setBranchDraft: p, startBranch: m, finishBranch: h, startBranchFromSegment: g, finishBranchAtSegment: _ } = a;
	if (!n) return [];
	let v = n.target, y = v.kind === "section" ? H(t, n.coordinate) : void 0, b = t.segments.find((e) => e.id === (v.kind === "segment" ? v.segmentId : y?.segmentId)), x = b ? We(b.geometry, Ke(b.geometry, n.coordinate)) ?? n.coordinate : n.coordinate, S = !t.closed && t.waypoints.length > 1 ? [{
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
			let e = H(t, a.coordinate);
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
function Lt(e, t) {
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
function Rt(e, { compareVariants: t, branchDraft: n, surfaceFacts: r }) {
	let i = t ? (e.variants ?? []).flatMap((t) => t.id === e.activeVariantId ? [] : Ue(t, e.variantNetwork).map((e, n) => ({
		id: `variant:${t.id}:${n}`,
		geometry: e,
		style: t.style ?? { color: t.color },
		label: n === 0 ? je(t.name) : ""
	}))) : [], a = e.variants?.find(({ id: t }) => t === e.activeVariantId), o = new Set(a?.branchAssignments?.map(({ branchId: e }) => e)), s = t && a ? (e.variantNetwork?.branches ?? []).flatMap((t) => {
		let n = a.waypointIds?.indexOf(t.startWaypointId) ?? -1, r = a.waypointIds?.indexOf(t.endWaypointId) ?? -1;
		if (o.has(t.id) || n === -1 || r <= n) return [];
		let i = e.variants?.find(({ id: e }) => e === t.id);
		return Ue(t, e.variantNetwork).map((e, n) => ({
			id: `branch:${t.id}:${n}`,
			geometry: e,
			style: i?.style ?? { color: i?.color ?? "#f59e0b" },
			label: n === 0 ? `Use ${je(t.name)}` : ""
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
	}] : [], u = F(e, r ?? []);
	return [
		...i,
		...s,
		...l,
		...u
	];
}
//#endregion
//#region web/mapper/CircuitLaps.tsx
function zt({ route: e, editor: t, onSelect: n }) {
	let r = j(e), i = Ae(e), [a, o] = (0, U.useState)(String(r)), [s, c] = (0, U.useState)(""), [l, u] = (0, U.useState)(!1);
	if ((0, U.useEffect)(() => {
		o(String(r)), c("");
	}, [r, e.activeVariantId]), e.waypoints.length < 2) return null;
	let d = e.segments.reduce((e, t) => e + t.geometry.coordinates.length, 0), f = Math.min(50, Math.floor(M / Math.max(1, d)));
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
	let m = be(e), h = ee(e);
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
				children: i.map((r, i) => /* @__PURE__ */ (0, W.jsx)(Bt, {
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
function Bt({ section: e, index: t, route: n, editor: r, onEdit: i }) {
	let [a, o] = (0, U.useState)(String(e.laps)), [s, c] = (0, U.useState)("");
	(0, U.useEffect)(() => {
		o(String(e.laps)), c("");
	}, [e.laps]);
	let l = p(n).find((t) => t.id === e.id), u = I(n, e.start), d = I(n, e.end), f = e.name || `Circuit ${t + 1}`;
	function m() {
		let t = Number(a);
		!Number.isInteger(t) || t < 2 || t > 50 ? c("Use 2–50 total laps.") : (c(""), t !== e.laps && De(r, n, Ae(n).map((n) => n.id === e.id ? {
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
			}), /* @__PURE__ */ (0, W.jsx)(gt, {
				label: `Remove ${f}`,
				onClick: () => De(r, n, Ae(n).filter((t) => t.id !== e.id))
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
				onBlur: m,
				onKeyDown: (t) => {
					t.key === "Enter" && (t.preventDefault(), m()), t.key === "Escape" && o(String(e.laps));
				}
			})
		] }),
		/* @__PURE__ */ (0, W.jsx)("small", { children: u === void 0 || d === void 0 ? "Select the circuit again after changing its route points." : l ? `${Te(l.distanceMeters)} per lap × ${e.laps} laps = ${Te(l.distanceMeters * e.laps)}. Select the name to adjust.` : `${Number((u * qe(n) / 1e3).toFixed(2))}–${Number((d * qe(n) / 1e3).toFixed(2))} km` }),
		s && /* @__PURE__ */ (0, W.jsx)("p", {
			role: "alert",
			children: s
		})
	] });
}
//#endregion
//#region web/mapper/upstream/error-message.ts
function Vt(e, t) {
	return e instanceof Error ? e.message : t ?? String(e);
}
//#endregion
//#region web/mapper/upstream/editor/useRouteBranch.ts
var Ht = [
	"#2563eb",
	"#f97316",
	"#8b5cf6",
	"#059669",
	"#e11d48"
];
function Ut({ editor: e, route: t, routingProvider: n, onStart: r, onMenuClose: i }) {
	let [a, o] = (0, U.useState)(), s = (0, U.useRef)(void 0);
	(0, U.useEffect)(() => () => s.current?.abort(), []), (0, U.useEffect)(() => {
		a && t.activeVariantId !== a.sourceVariantId && (s.current?.abort(), o(void 0));
	}, [a, t.activeVariantId]);
	function c(t) {
		let n = e.document;
		n.activeVariantId || (n = e.execute({
			type: "variant.add",
			name: e.document.name,
			color: Ht[0]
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
				name: ge("Alternate path", s),
				color: Ht[s.length % Ht.length],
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
				error: Vt(e)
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
var Wt = class {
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
}, Gt = class {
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
}, Kt = /* @__PURE__ */ RegExp("^[:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
function qt(e, t) {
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
var Jt = function(e) {
	return Kt.exec(e) != null;
};
function Yt(e) {
	return e !== void 0;
}
var Xt = [
	"hasOwnProperty",
	"toString",
	"valueOf",
	"__defineGetter__",
	"__defineSetter__",
	"__lookupGetter__",
	"__lookupSetter__"
], Zt = [
	"__proto__",
	"constructor",
	"prototype"
], Qt = {
	allowBooleanAttributes: !1,
	unpairedTags: []
};
function $t(e, t) {
	t = Object.assign({}, Qt, t);
	let n = [], r = !1, i = !1;
	e[0] === "﻿" && (e = e.substr(1));
	for (let a = 0; a < e.length; a++) if (e[a] === "<" && e[a + 1] === "?") {
		if (a += 2, a = tn(e, a), a.err) return a;
	} else if (e[a] === "<") {
		let o = a;
		if (a++, e[a] === "!") {
			a = nn(e, a);
			continue;
		}
		{
			let s = !1;
			e[a] === "/" && (s = !0, a++);
			let c = "";
			for (; a < e.length && e[a] !== ">" && e[a] !== " " && e[a] !== "	" && e[a] !== "\n" && e[a] !== "\r"; a++) c += e[a];
			if (c = c.trim(), c[c.length - 1] === "/" && (c = c.substring(0, c.length - 1), a--), !fn(c)) {
				let t;
				return t = c.trim().length === 0 ? "Invalid space after '<'." : "Tag '" + c + "' is an invalid name.", G("InvalidTag", t, K(e, a));
			}
			let l = on(e, a);
			if (l === !1) return G("InvalidAttr", "Attributes for '" + c + "' have open quote.", K(e, a));
			let u = l.value;
			if (a = l.index, u[u.length - 1] === "/") {
				let n = a - u.length;
				u = u.substring(0, u.length - 1);
				let i = cn(u, t);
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
				let s = cn(u, t);
				if (s !== !0) return G(s.err.code, s.err.msg, K(e, a - u.length + s.err.line));
				if (i === !0) return G("InvalidXml", "Multiple possible root nodes found.", K(e, a));
				t.unpairedTags.indexOf(c) !== -1 || n.push({
					tagName: c,
					tagStartPos: o
				}), r = !0;
			}
			for (a++; a < e.length; a++) if (e[a] === "<") {
				if (e[a + 1] === "!") {
					a++, a = nn(e, a);
					continue;
				}
				if (e[a + 1] === "?") {
					if (a = tn(e, ++a), a.err) return a;
				} else break;
			} else if (e[a] === "&") {
				let t = un(e, a);
				if (t == -1) return G("InvalidChar", "char '&' is not expected.", K(e, a));
				a = t;
			} else if (i === !0 && !en(e[a])) return G("InvalidXml", "Extra text at the end", K(e, a));
			e[a] === "<" && a--;
		}
	} else {
		if (en(e[a])) continue;
		return G("InvalidChar", "char '" + e[a] + "' is not expected.", K(e, a));
	}
	return r ? n.length == 1 ? G("InvalidTag", "Unclosed tag '" + n[0].tagName + "'.", K(e, n[0].tagStartPos)) : n.length > 0 ? G("InvalidXml", "Invalid '" + JSON.stringify(n.map((e) => e.tagName), null, 4).replace(/\r?\n/g, "") + "' found.", {
		line: 1,
		col: 1
	}) : !0 : G("InvalidXml", "Start tag expected.", 1);
}
function en(e) {
	return e === " " || e === "	" || e === "\n" || e === "\r";
}
function tn(e, t) {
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
function nn(e, t) {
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
var rn = "\"", an = "'";
function on(e, t) {
	let n = "", r = "", i = !1;
	for (; t < e.length; t++) {
		if (e[t] === rn || e[t] === an) r === "" ? r = e[t] : r !== e[t] || (r = "");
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
function sn(e) {
	let t = [], n = e.length, r = 0;
	for (; r < n;) {
		let i = r;
		for (; r < n && en(e[r]);) r++;
		if (r >= n) break;
		if (e[r] === "=") {
			r = i + 1;
			continue;
		}
		let a = e.slice(i, r), o = r;
		for (; r < n && !en(e[r]) && e[r] !== "=";) r++;
		let s = e.slice(o, r), c, l = r;
		for (; l < n && en(e[l]);) l++;
		l < n && e[l] === "=" && (c = e.slice(r, l + 1), r = l + 1);
		let u, d, f = r;
		for (; f < n && en(e[f]);) f++;
		if (f < n && (e[f] === "\"" || e[f] === "'")) {
			let t = f + 1, n = e.indexOf(e[f], t);
			n !== -1 && (u = e[f], d = e.slice(t, n), r = n + 1);
		}
		let p = { startIndex: i };
		p[1] = a, p[2] = s, p[3] = c, p[4] = u !== void 0 || void 0, p[5] = u, p[6] = d, t.push(p);
	}
	return t;
}
function cn(e, t) {
	let n = sn(e), r = {};
	for (let e = 0; e < n.length; e++) {
		if (n[e][1].length === 0) return G("InvalidAttr", "Attribute '" + n[e][2] + "' has no space in starting.", pn(n[e]));
		if (n[e][3] !== void 0 && n[e][4] === void 0) return G("InvalidAttr", "Attribute '" + n[e][2] + "' is without value.", pn(n[e]));
		if (n[e][3] === void 0 && !t.allowBooleanAttributes) return G("InvalidAttr", "boolean attribute '" + n[e][2] + "' is not allowed.", pn(n[e]));
		let i = n[e][2];
		if (!dn(i)) return G("InvalidAttr", "Attribute '" + i + "' is an invalid name.", pn(n[e]));
		if (!Object.prototype.hasOwnProperty.call(r, i)) r[i] = 1;
		else return G("InvalidAttr", "Attribute '" + i + "' is repeated.", pn(n[e]));
	}
	return !0;
}
function ln(e, t) {
	let n = /\d/;
	for (e[t] === "x" && (t++, n = /[\da-fA-F]/); t < e.length; t++) {
		if (e[t] === ";") return t;
		if (!e[t].match(n)) break;
	}
	return -1;
}
function un(e, t) {
	if (t++, e[t] === ";") return -1;
	if (e[t] === "#") return t++, ln(e, t);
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
function dn(e) {
	return Jt(e);
}
function fn(e) {
	return Jt(e);
}
function K(e, t) {
	let n = e.substring(0, t).split(/\r?\n/);
	return {
		line: n.length,
		col: n[n.length - 1].length + 1
	};
}
function pn(e) {
	return e.startIndex + e[1].length;
}
//#endregion
//#region node_modules/@nodable/entities/src/entities.js
var mn = {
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
}, hn = {
	amp: "&",
	apos: "'",
	gt: ">",
	lt: "<",
	quot: "\""
}, gn = {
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
}, _n = Object.freeze({
	ALLOW: "allow",
	BLOCK: "block",
	THROW: "throw"
}), vn = /* @__PURE__ */ new Set("!?\\\\/[]$%{}^&*()<>|+");
function yn(e) {
	if (e[0] === "#") throw Error(`[EntityReplacer] Invalid character '#' in entity name: "${e}"`);
	for (let t of e) if (vn.has(t)) throw Error(`[EntityReplacer] Invalid character '${t}' in entity name: "${e}"`);
	return e;
}
function bn(...e) {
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
var xn = "external", Sn = "base", Cn = "all";
function wn(e) {
	return !e || e === xn ? /* @__PURE__ */ new Set([xn]) : e === Cn ? /* @__PURE__ */ new Set([Cn]) : e === Sn ? /* @__PURE__ */ new Set([Sn]) : Array.isArray(e) ? new Set(e) : /* @__PURE__ */ new Set([xn]);
}
var Tn = Object.freeze({
	allow: 0,
	leave: 1,
	remove: 2,
	throw: 3
}), En = /* @__PURE__ */ new Set([
	9,
	10,
	13
]);
function Dn(e) {
	if (!e) return {
		xmlVersion: 1,
		onLevel: Tn.allow,
		nullLevel: Tn.remove
	};
	let t = e.xmlVersion === 1.1 ? 1.1 : 1, n = Tn[e.onNCR] ?? Tn.allow, r = Tn[e.nullNCR] ?? Tn.remove;
	return {
		xmlVersion: t,
		onLevel: n,
		nullLevel: Math.max(r, Tn.remove)
	};
}
var On = class {
	constructor(e = {}) {
		this._limit = e.limit || {}, this._maxTotalExpansions = this._limit.maxTotalExpansions || 0, this._maxExpandedLength = this._limit.maxExpandedLength || 0, this._postCheck = typeof e.postCheck == "function" ? e.postCheck : (e) => e, this._limitTiers = wn(this._limit.applyLimitsTo ?? xn), this._numericAllowed = e.numericAllowed ?? !0, this._baseMap = bn(hn, e.namedEntities || null), this._externalMap = Object.create(null), this._inputMap = Object.create(null), this._totalExpansions = 0, this._expandedLength = 0, this._removeSet = new Set(e.remove && Array.isArray(e.remove) ? e.remove : []), this._leaveSet = new Set(e.leave && Array.isArray(e.leave) ? e.leave : []);
		let t = Dn(e.ncr);
		this._ncrXmlVersion = t.xmlVersion, this._ncrOnLevel = t.onLevel, this._ncrNullLevel = t.nullLevel, this._onExternalEntity = typeof e.onExternalEntity == "function" ? e.onExternalEntity : null, this._onInputEntity = typeof e.onInputEntity == "function" ? e.onInputEntity : null;
	}
	_applyRegistrationHook(e, t, n, r) {
		if (!e) return !0;
		let i = e(t, n);
		if (i === _n.BLOCK) return !1;
		if (i === _n.THROW) throw Error(`[EntityDecoder] Registration of ${r} entity "&${t};" was rejected by hook`);
		return !0;
	}
	setExternalEntities(e) {
		if (e) for (let t of Object.keys(e)) yn(t);
		if (!this._onExternalEntity) {
			this._externalMap = bn(e);
			return;
		}
		let t = bn(e), n = Object.create(null);
		for (let [e, r] of Object.entries(t)) this._applyRegistrationHook(this._onExternalEntity, e, r, "external") && (n[e] = r);
		this._externalMap = n;
	}
	addExternalEntity(e, t) {
		yn(e), typeof t == "string" && t.indexOf("&") === -1 && this._applyRegistrationHook(this._onExternalEntity, e, t, "external") && (this._externalMap[e] = t);
	}
	addInputEntities(e) {
		if (this._totalExpansions = 0, this._expandedLength = 0, !this._onInputEntity) {
			this._inputMap = bn(e);
			return;
		}
		let t = bn(e), n = Object.create(null);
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
			if (this._removeSet.has(l)) u = "", d === void 0 && (d = xn);
			else if (this._leaveSet.has(l)) {
				a++;
				continue;
			} else if (l.charCodeAt(0) === 35) {
				let e = this._resolveNCR(l);
				if (e === void 0) {
					a++;
					continue;
				}
				u = e, d = Sn;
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
		return this._limitTiers.has(Cn) ? !0 : this._limitTiers.has(e);
	}
	_resolveName(e) {
		if (e in this._inputMap) return {
			value: this._inputMap[e],
			tier: xn
		};
		if (e in this._externalMap) return {
			value: this._externalMap[e],
			tier: xn
		};
		if (e in this._baseMap) return {
			value: this._baseMap[e],
			tier: Sn
		};
	}
	_classifyNCR(e) {
		return e === 0 ? this._ncrNullLevel : e >= 55296 && e <= 57343 || this._ncrXmlVersion === 1 && e >= 1 && e <= 31 && !En.has(e) ? Tn.remove : -1;
	}
	_applyNCRAction(e, t, n) {
		switch (e) {
			case Tn.allow: return String.fromCodePoint(n);
			case Tn.remove: return "";
			case Tn.leave: return;
			case Tn.throw: throw Error(`[EntityDecoder] Prohibited numeric character reference &${t}; (U+${n.toString(16).toUpperCase().padStart(4, "0")})`);
			default: return String.fromCodePoint(n);
		}
	}
	_resolveNCR(e) {
		let t = e.charCodeAt(1), n;
		if (n = t === 120 || t === 88 ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), Number.isNaN(n) || n < 0 || n > 1114111) return;
		let r = this._classifyNCR(n);
		if (!this._numericAllowed && r < Tn.remove) return;
		let i = r === -1 ? this._ncrOnLevel : Math.max(this._ncrOnLevel, r);
		return this._applyNCRAction(i, e, n);
	}
}, kn = (e) => Xt.includes(e) ? "__" + e : e, An = {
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
	onDangerousProperty: kn
};
function jn(e, t) {
	if (typeof e != "string") return;
	let n = e.toLowerCase();
	if (Xt.some((e) => n === e.toLowerCase()) || Zt.some((e) => n === e.toLowerCase())) throw Error(`[SECURITY] Invalid ${t}: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
}
function Mn(e, t) {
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
	} : Mn(!0);
}
var Nn = function(e) {
	let t = Object.assign({}, An, e), n = [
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
	for (let { value: e, name: t } of n) e && jn(e, t);
	return t.onDangerousProperty === null && (t.onDangerousProperty = kn), t.processEntities = Mn(t.processEntities, t.htmlEntities), t.unpairedTagsSet = new Set(t.unpairedTags), t.stopNodes && Array.isArray(t.stopNodes) && (t.stopNodes = t.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), t;
}, Pn = typeof Symbol == "function" ? Symbol("XML Node Metadata") : "@@xmlMetadata", Fn = class {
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
		e !== void 0 && (this.child[this.child.length - 1][Pn] = { startIndex: e });
	}
	addEndIndex(e) {
		let t = this.child[this.child.length - 1];
		t !== void 0 && t[Pn] !== void 0 && t[Pn].endIndex === void 0 && (t[Pn].endIndex = e);
	}
	static getMetaDataSymbol() {
		return Pn;
	}
}, In = ":A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�", Ln = In + "\\-\\.\\d·̀-ͯ‿-⁀", Rn = ":A-Za-z_À-˿Ͱ-ͽͿ-҆҈-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿", zn = Rn + "\\-\\.\\d·̀-ͯ҇‿-⁀", Bn = (e, t, n = "") => {
	let r = `[${e.replace(":", "")}][${t.replace(":", "")}]*`;
	return {
		name: RegExp(`^[${e}][${t}]*$`, n),
		ncName: RegExp(`^${r}$`, n),
		qName: RegExp(`^${r}(?::${r})?$`, n),
		nmToken: RegExp(`^[${t}]+$`, n),
		nmTokens: RegExp(`^[${t}]+(?:\\s+[${t}]+)*$`, n)
	};
}, Vn = Bn(In, Ln), Hn = Bn(Rn, zn, "u"), Un = Bn(":A-Za-z_", ":A-Za-z_\\-\\.\\d"), Wn = (e = "1.0", t = !1) => t ? Un : e === "1.1" ? Hn : Vn, Gn = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1 } = {}) => Wn(t, n).qName.test(e), Kn = [
	"name",
	"ncName",
	"qName",
	"nmToken",
	"nmTokens"
], qn = (e, { xmlVersion: t = "1.0", asciiOnly: n = !1, maxCacheSize: r = 2048 } = {}) => {
	if (!Kn.includes(e)) throw TypeError(`Unknown production "${e}". Must be one of: ${Kn.join(", ")}`);
	let i = Wn(t, n)[e], a = /* @__PURE__ */ new Map(), o = (e) => {
		let t = a.get(e);
		if (t !== void 0) return t;
		let n = i.test(e);
		return a.size < r && a.set(e, n), n;
	};
	return o.reset = () => {
		a = /* @__PURE__ */ new Map();
	}, o;
}, Jn = class {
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
				if (a && Yn(e, "!ENTITY", t)) {
					t += 7;
					let i, a;
					if ([i, a, t] = this.readEntityExp(e, t + 1, this.suppressValidationErr), a.indexOf("&") === -1) {
						if (this.options.enabled !== !1 && this.options.maxEntityCount != null && r >= this.options.maxEntityCount) throw Error(`Entity count (${r + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`);
						n[i] = a, r++;
					}
				} else if (a && Yn(e, "!ELEMENT", t)) {
					t += 8;
					let { index: n } = this.readElementExp(e, t + 1);
					t = n;
				} else if (a && Yn(e, "!ATTLIST", t)) t += 8;
				else if (a && Yn(e, "!NOTATION", t)) {
					t += 9;
					let { index: n } = this.readNotationExp(e, t + 1, this.suppressValidationErr);
					t = n;
				} else if (Yn(e, "!--", t)) o = !0;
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
		if (Xn(r, { xmlVersion: this.xmlVersion }), t = q(e, t), !this.suppressValidationErr) {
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
		!this.suppressValidationErr && Xn(r, { xmlVersion: this.xmlVersion }), t = q(e, t);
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
		if (!this.suppressValidationErr && !Gn(r, { xmlVersion: this.xmlVersion })) throw Error(`Invalid element name: "${r}"`);
		t = q(e, t);
		let i = "";
		if (e[t] === "E" && Yn(e, "MPTY", t)) t += 4;
		else if (e[t] === "A" && Yn(e, "NY", t)) t += 2;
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
		for (Xn(r, { xmlVersion: this.xmlVersion }), t = q(e, t), n = t; t < e.length && !/\s/.test(e[t]);) t++;
		let i = e.substring(n, t);
		if (!Xn(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid attribute name: "${i}"`);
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
				if (i = i.trim(), !Xn(i, { xmlVersion: this.xmlVersion })) throw Error(`Invalid notation name: "${i}"`);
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
function Yn(e, t, n) {
	for (let r = 0; r < t.length; r++) if (t[r] !== e[n + r + 1]) return !1;
	return !0;
}
function Xn(e, t) {
	if (Gn(e, { xmlVersion: t })) return e;
	throw Error(`Invalid entity name ${e}`);
}
//#endregion
//#region node_modules/anynum/digitTable.js
var Zn = [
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
], Qn = /* @__PURE__ */ new Map(), $n = 65535, er = 1632, tr = (/* @__PURE__ */ new Uint8Array(63904)).fill(255);
for (let e of Zn) for (let t = 0; t < 10; t++) {
	let n = e + t;
	n <= $n ? tr[n - er] = t : Qn.set(n, t);
}
//#endregion
//#region node_modules/anynum/anynum.js
var nr = 48, rr = 57, ir = 45, ar = /* @__PURE__ */ new Set([
	8722,
	65293,
	65123
]);
function or(e) {
	if (typeof e != "string") return e;
	let t = e.length;
	if (t === 0) return e;
	let n = -1;
	for (let r = 0; r < t; r++) {
		let i = e.charCodeAt(r);
		if (!(i >= nr && i <= rr || i === ir)) {
			if (i < 1632) {
				if (ar.has(i)) {
					n = r;
					break;
				}
			} else if (i >= 55296 && i <= 56319) {
				if (r + 1 < t) {
					let t = e.charCodeAt(r + 1);
					if (t >= 56320 && t <= 57343) {
						let e = 65536 + (i - 55296 << 10) + (t - 56320);
						if (Qn.has(e)) {
							n = r;
							break;
						}
					}
				}
			} else if (tr[i - 1632] !== 255 || ar.has(i)) {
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
		if (n >= nr && n <= rr || n === ir) {
			r.push(e[i]);
			continue;
		}
		if (n < 1632) {
			r.push(ar.has(n) ? "-" : e[i]);
			continue;
		}
		if (n >= 55296 && n <= 56319) {
			if (i + 1 < t) {
				let t = e.charCodeAt(i + 1);
				if (t >= 56320 && t <= 57343) {
					let e = 65536 + (n - 55296 << 10) + (t - 56320), a = Qn.get(e);
					if (a !== void 0) {
						r.push(String.fromCharCode(a + 48)), i++;
						continue;
					}
				}
			}
			r.push(e[i]);
			continue;
		}
		if (ar.has(n)) {
			r.push("-");
			continue;
		}
		let a = tr[n - er];
		r.push(a === 255 ? e[i] : String.fromCharCode(a + 48));
	}
	return r.join("");
}
//#endregion
//#region node_modules/strnum/strnum.js
var sr = /^[-+]?0x[a-fA-F0-9]+$/, cr = /^0b[01]+$/, lr = /^0o[0-7]+$/, ur = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/, dr = {
	hex: !0,
	binary: !1,
	octal: !1,
	leadingZeros: !0,
	decimalPoint: ".",
	eNotation: !0,
	infinity: "original",
	unicode: !1
};
function fr(e, t = {}) {
	if (t = Object.assign({}, dr, t), !e || typeof e != "string") return e;
	let n = e.trim();
	if (n.length === 0 || t.skipLike !== void 0 && t.skipLike.test(n)) return e;
	if (n === "0" || t.unicode && (n = or(n), n === "0")) return 0;
	if (t.hex && sr.test(n)) return gr(n, 16);
	if (t.binary && cr.test(n)) return gr(n, 2);
	if (t.octal && lr.test(n)) return gr(n, 8);
	if (!isFinite(n)) {
		let r = Number(n);
		return Number.isNaN(r) ? e : _r(e, r, t);
	}
	if (n.includes("e") || n.includes("E")) return mr(e, n, t);
	{
		let r = ur.exec(n);
		if (r) {
			let i = r[1] || "", a = r[2], o = hr(r[3]), s = i ? n[a.length + 1] === "." : n[a.length] === ".";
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
var pr = /^([-+])?(0*)(\d*(\.\d*)?[eE][-\+]?\d+)$/;
function mr(e, t, n) {
	if (!n.eNotation) return e;
	let r = t.match(pr);
	if (r) {
		let i = r[1] || "", a = r[3].indexOf("e") === -1 ? "E" : "e", o = r[2], s = i ? t[o.length + 1] === a : t[o.length] === a;
		return o.length > 1 && s ? e : o.length === 1 && (r[3].startsWith(`.${a}`) || r[3][0] === a) ? Number(t) : o.length > 0 ? n.leadingZeros && !s ? Number(t) : e : Number(t);
	}
	return e;
}
function hr(e) {
	if (e && e.indexOf(".") !== -1) {
		let t = e.length;
		for (; t > 0 && e.charCodeAt(t - 1) === 48;) t--;
		return e = e.slice(0, t), e === "." ? e = "0" : e[0] === "." ? e = "0" + e : e[e.length - 1] === "." && (e = e.substring(0, e.length - 1)), e;
	}
	return e;
}
function gr(e, t) {
	let n = e.trim();
	if ((t === 2 || t === 8) && (e = n.substring(2)), parseInt) return parseInt(e, t);
	if (Number.parseInt) return Number.parseInt(e, t);
	if (window && window.parseInt) return window.parseInt(e, t);
	throw Error("parseInt, Number.parseInt, window.parseInt are not supported");
}
function _r(e, t, n) {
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
function vr(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/path-expression-matcher/src/Expression.js
var yr = class {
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
}, br = class {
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
}, xr = class {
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
}, Sr = class {
	constructor(e = {}) {
		this.separator = e.separator || ".", this.path = [], this.siblingStacks = [], this._pathStringCache = null, this._view = new xr(this), this._keptAttrs = [];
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
}, Cr = [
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
], wr = [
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
], Tr = [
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
], Er = [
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
], Dr = [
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
], Or = [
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
], kr = "[\"'\\s]*:", Ar = [
	{
		id: "nosql-where-operator",
		description: "$where — executes arbitrary JavaScript server-side in MongoDB",
		pattern: RegExp(`\\$where${kr}`, "i")
	},
	{
		id: "nosql-ne-operator",
		description: "$ne — \"not equal\" operator used to bypass equality checks",
		pattern: RegExp(`\\$ne${kr}`, "i")
	},
	{
		id: "nosql-gt-operator",
		description: "$gt — \"greater than\" used to bypass password/value checks",
		pattern: RegExp(`\\$gte?${kr}`, "i")
	},
	{
		id: "nosql-lt-operator",
		description: "$lt / $lte — \"less than\" bypass variants",
		pattern: RegExp(`\\$lte?${kr}`, "i")
	},
	{
		id: "nosql-regex-operator",
		description: "$regex — can be used to extract data character by character (blind injection)",
		pattern: RegExp(`\\$regex${kr}`, "i")
	},
	{
		id: "nosql-or-operator",
		description: "$or — logical OR; used to create always-true conditions",
		pattern: RegExp(`\\$or${kr}\\s*\\[`, "i")
	},
	{
		id: "nosql-and-operator",
		description: "$and — logical AND operator injection",
		pattern: RegExp(`\\$and${kr}\\s*\\[`, "i")
	},
	{
		id: "nosql-nor-operator",
		description: "$nor — logical NOR operator injection",
		pattern: RegExp(`\\$nor${kr}\\s*\\[`, "i")
	},
	{
		id: "nosql-exists-operator",
		description: "$exists — can enumerate fields to determine schema",
		pattern: RegExp(`\\$exists${kr}`, "i")
	},
	{
		id: "nosql-in-operator",
		description: "$in — matches any value in a list; can enumerate values",
		pattern: RegExp(`\\$in${kr}\\s*\\[`, "i")
	},
	{
		id: "nosql-expr-operator",
		description: "$expr — allows aggregation expressions in queries (MongoDB 3.6+)",
		pattern: RegExp(`\\$expr${kr}`, "i")
	},
	{
		id: "nosql-function-operator",
		description: "$function — executes arbitrary JavaScript in MongoDB 4.4+",
		pattern: RegExp(`\\$function${kr}`, "i")
	},
	{
		id: "nosql-accumulator-operator",
		description: "$accumulator — custom aggregation with arbitrary JS execution",
		pattern: RegExp(`\\$accumulator${kr}`, "i")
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
], jr = [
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
], Mr = [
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
], Nr = [...Er, ...Mr];
Cr.label = "HTML", wr.label = "XML", Tr.label = "SVG", Er.label = "SQL", Nr.label = "SQL-STRICT", Dr.label = "SHELL", Or.label = "REDOS", Ar.label = "NOSQL", jr.label = "LOG", Object.freeze({
	HTML: Cr,
	XML: wr,
	SVG: Tr,
	SQL: Er,
	"SQL-STRICT": Nr,
	SHELL: Dr,
	REDOS: Or,
	NOSQL: Ar,
	LOG: jr
});
function Pr(e) {
	if (typeof e != "string") throw TypeError(`is-unsafe: first argument must be a string, got ${typeof e}`);
}
function Fr(e) {
	if (!(e instanceof RegExp)) {
		if (Array.isArray(e)) {
			if (e.length === 0) throw TypeError("is-unsafe: context must not be an empty array");
			if (Array.isArray(e[0])) {
				for (let t of e) if (!Array.isArray(t) || t.length === 0) throw TypeError("is-unsafe: each context in the array must be a non-empty pattern array (PatternList)");
			}
		} else throw TypeError(`is-unsafe: second argument must be a PatternList (e.g. HTML), an array of PatternLists (e.g. [HTML, XML]), or a RegExp. Got: ${typeof e}`);
	}
}
function Ir(e) {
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
function Lr(e, t) {
	let n = t.label ?? "CUSTOM";
	for (let r of t) if (r.pattern.test(e)) return {
		context: n,
		id: r.id,
		description: r.description,
		pattern: r.pattern
	};
	return null;
}
function Rr(e, t) {
	Pr(e), Fr(t);
	let { lists: n, regex: r } = Ir(t);
	if (r) return r.test(e);
	for (let t of n) if (Lr(e, t) !== null) return !0;
	return !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/OrderedObjParser.js
function zr(e, t) {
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
function Br(e) {
	if (!e || typeof e != "string") return;
	let t = e.indexOf(":");
	if (t !== -1 && t > 0) {
		let n = e.substring(0, t);
		if (n !== "xmlns") return n;
	}
}
var Vr = class {
	constructor(e, t) {
		this.options = e, this.currentNode = null, this.tagsNodeStack = [], this.parseXml = Kr, this.parseTextData = Hr, this.resolveNameSpace = Ur, this.buildAttributesMap = Gr, this.isItStopNode = Xr, this.replaceEntitiesValue = Jr, this.readStopNodeData = ti, this.saveTextToParentTag = Yr, this.addChild = qr, this.ignoreAttributesFn = vr(this.options.ignoreAttributes), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
		let n = { ...hn };
		this.options.entityDecoder ? this.entityDecoder = this.options.entityDecoder : (typeof this.options.htmlEntities == "object" ? n = this.options.htmlEntities : this.options.htmlEntities === !0 && (n = {
			...gn,
			...mn
		}), this.entityDecoder = new On({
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
			onInputEntity: (e, t) => Rr(t, [Cr, wr]) ? _n.BLOCK : _n.ALLOW
		})), this.matcher = new Sr(), this.readonlyMatcher = this.matcher.readOnly(), this.isCurrentNodeStopNode = !1, this.stopNodeExpressionsSet = new br();
		let r = this.options.stopNodes;
		if (r && r.length > 0) {
			for (let e = 0; e < r.length; e++) {
				let t = r[e];
				typeof t == "string" ? this.stopNodeExpressionsSet.add(new yr(t)) : t instanceof yr && this.stopNodeExpressionsSet.add(t);
			}
			this.stopNodeExpressionsSet.seal();
		}
	}
};
function Hr(e, t, n, r, i, a, o) {
	let s = this.options;
	if (e !== void 0 && (s.trimValues && !r && (e = e.trim()), e.length > 0)) {
		o || (e = this.replaceEntitiesValue(e, t, n));
		let r = s.jPath ? n.toString() : n, c = s.tagValueProcessor(t, e, r, i, a);
		return c == null ? e : typeof c != typeof e || c !== e ? c : s.trimValues || e.trim() === e ? ni(e, s.parseTagValue, s.numberParseOptions) : e;
	}
}
function Ur(e) {
	if (this.options.removeNSPrefix) {
		let t = e.split(":"), n = e.charAt(0) === "/" ? "/" : "";
		if (t[0] === "xmlns") return "";
		t.length === 2 && (e = n + t[1]);
	}
	return e;
}
var Wr = /* @__PURE__ */ RegExp("([^\\s=]+)\\s*(=\\s*(['\"])([\\s\\S]*?)\\3)?", "gm");
function Gr(e, t, n, r = !1) {
	let i = this.options;
	if (r === !0 || i.ignoreAttributes !== !0 && typeof e == "string") {
		let r = qt(e, Wr), a = r.length, o = {}, s = Array(a), c = !1, l = {};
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
				if (i.transformAttributeName && (n = i.transformAttributeName(n)), n = ii(n, i), r[e][4] !== void 0) {
					let r = s[e], a = i.attributeValueProcessor(t, r, u);
					a == null ? o[n] = r : typeof a != typeof r || a !== r ? o[n] = a : o[n] = ni(r, i.parseAttributeValue, i.numberParseOptions), d = !0;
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
var Kr = function(e) {
	e = e.replace(/\r\n?/g, "\n");
	let t = new Fn("!xml"), n = t, r = "";
	this.matcher.reset(), this.entityDecoder.reset(), this.entityExpansionCount = 0, this.currentExpandedLength = 0, this.doctypefound = !1;
	let i = this.options, a = new Jn(i.processEntities), o = e.length;
	for (let s = 0; s < o; s++) if (e[s] === "<") {
		let c = e.charCodeAt(s + 1);
		if (c === 47) {
			let a = Qr(e, ">", s, "Closing Tag is not closed."), o = e.substring(s + 2, a).trim();
			if (i.removeNSPrefix) {
				let e = o.indexOf(":");
				e !== -1 && (o = o.substr(e + 1));
			}
			o = ri(i.transformTagName, o, "", i).tagName, n && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher));
			let c = this.matcher.getCurrentTag();
			if (o && i.unpairedTagsSet.has(o)) throw Error(`Unpaired tag can not be used as closing tag: </${o}>`);
			c && i.unpairedTagsSet.has(c) && (this.matcher.pop(), this.tagsNodeStack.pop()), this.matcher.pop(), this.isCurrentNodeStopNode = !1, n = this.tagsNodeStack.pop() || t, i.captureMetaData && n && n.addEndIndex(a + 1), r = "", s = a;
		} else if (c === 63) {
			let t = ei(e, s, !1, "?>");
			if (!t) throw Error("Pi Tag is not closed.");
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.buildAttributesMap(t.tagExp, this.matcher, t.tagName, !0);
			if (o) {
				let e = o[this.options.attributeNamePrefix + "version"];
				this.entityDecoder.setXmlVersion(Number(e) || 1), a.setXmlVersion(Number(e) || 1);
			}
			if (!(i.ignoreDeclaration && t.tagName === "?xml" || i.ignorePiTags)) {
				let e = new Fn(t.tagName);
				e.add(i.textNodeName, ""), t.tagName !== t.tagExp && t.attrExpPresent && i.ignoreAttributes !== !0 && (e[":@"] = o), this.addChild(n, e, this.readonlyMatcher, s), i.captureMetaData && n.addEndIndex(t.closeIndex + 2);
			}
			s = t.closeIndex + 1;
		} else if (c === 33 && e.charCodeAt(s + 2) === 45 && e.charCodeAt(s + 3) === 45) {
			let t = Qr(e, "-->", s + 4, "Comment is not closed.");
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
			let t = Qr(e, "]]>", s, "CDATA is not closed.") - 2, a = e.substring(s + 9, t);
			r = this.saveTextToParentTag(r, n, this.readonlyMatcher);
			let o = this.parseTextData(a, n.tagname, this.readonlyMatcher, !0, !1, !0, !0);
			o ??= "", i.cdataPropName ? n.add(i.cdataPropName, [{ [i.textNodeName]: a }]) : n.add(i.textNodeName, o), s = t + 2;
		} else {
			let a = ei(e, s, i.removeNSPrefix);
			if (!a) {
				let t = e.substring(Math.max(0, s - 50), Math.min(o, s + 50));
				throw Error(`readTagExp returned undefined at position ${s}. Context: "${t}"`);
			}
			let c = a.tagName, l = a.rawTagName, u = a.tagExp, d = a.attrExpPresent, f = a.closeIndex;
			if ({tagName: c, tagExp: u} = ri(i.transformTagName, c, u, i), i.strictReservedNames && (c === i.commentPropName || c === i.cdataPropName || c === i.textNodeName || c === i.attributesGroupName)) throw Error(`Invalid tag name: ${c}`);
			n && r && n.tagname !== "!xml" && (r = this.saveTextToParentTag(r, n, this.readonlyMatcher, !1));
			let p = n;
			p && i.unpairedTagsSet.has(p.tagname) && (n = this.tagsNodeStack.pop(), this.matcher.pop());
			let m = !1;
			u.length > 0 && u.lastIndexOf("/") === u.length - 1 && (m = !0, c[c.length - 1] === "/" ? (c = c.substr(0, c.length - 1), u = c) : u = u.substr(0, u.length - 1), d = c !== u);
			let h = null, g;
			g = Br(l), c !== t.tagname && this.matcher.push(c, {}, g), c !== u && d && (h = this.buildAttributesMap(u, this.matcher, c), h && zr(h, i)), c !== t.tagname && (this.isCurrentNodeStopNode = this.isItStopNode());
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
				let r = new Fn(c);
				h && (r[":@"] = h), r.add(i.textNodeName, t), this.matcher.pop(), this.isCurrentNodeStopNode = !1, this.addChild(n, r, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(s + 1);
			} else {
				if (m) {
					({tagName: c, tagExp: u} = ri(i.transformTagName, c, u, i));
					let e = new Fn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(f + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1;
				} else if (i.unpairedTagsSet.has(c)) {
					let e = new Fn(c);
					h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), i.captureMetaData && n.addEndIndex(a.closeIndex + 1), this.matcher.pop(), this.isCurrentNodeStopNode = !1, s = a.closeIndex;
					continue;
				} else {
					let e = new Fn(c);
					if (this.tagsNodeStack.length > i.maxNestedTags) throw Error("Maximum nested tags exceeded");
					this.tagsNodeStack.push(n), h && (e[":@"] = h), this.addChild(n, e, this.readonlyMatcher, _), n = e;
				}
				r = "", s = f;
			}
		}
	} else r += e[s];
	return t.child;
};
function qr(e, t, n, r) {
	this.options.captureMetaData || (r = void 0);
	let i = this.options.jPath ? n.toString() : n, a = this.options.updateTag(t.tagname, i, t[":@"]);
	a === !1 || (typeof a == "string" && (t.tagname = a), e.addChild(t, r));
}
function Jr(e, t, n) {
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
function Yr(e, t, n, r) {
	return e &&= (r === void 0 && (r = t.child.length === 0), e = this.parseTextData(e, t.tagname, n, !1, t[":@"] ? Object.keys(t[":@"]).length !== 0 : !1, r), e !== void 0 && e !== "" && t.add(this.options.textNodeName, e), ""), e;
}
function Xr() {
	return this.stopNodeExpressionsSet.size !== 0 && this.matcher.matchesAny(this.stopNodeExpressionsSet);
}
function Zr(e, t, n = ">") {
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
function Qr(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i + t.length - 1;
}
function $r(e, t, n, r) {
	let i = e.indexOf(t, n);
	if (i === -1) throw Error(r);
	return i;
}
function ei(e, t, n, r = ">") {
	let i = Zr(e, t + 1, r);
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
function ti(e, t, n) {
	let r = n, i = 1, a = e.length;
	for (; n < a; n++) if (e[n] === "<") {
		let a = e.charCodeAt(n + 1);
		if (a === 47) {
			let a = $r(e, ">", n, `${t} is not closed`);
			if (e.substring(n + 2, a).trim() === t && (i--, i === 0)) return {
				tagContent: e.substring(r, n),
				i: a
			};
			n = a;
		} else if (a === 63) n = Qr(e, "?>", n + 1, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 45 && e.charCodeAt(n + 3) === 45) n = Qr(e, "-->", n + 3, "StopNode is not closed.");
		else if (a === 33 && e.charCodeAt(n + 2) === 91) n = Qr(e, "]]>", n, "StopNode is not closed.") - 2;
		else {
			let r = ei(e, n, !1);
			r && ((r && r.tagName) === t && r.tagExp[r.tagExp.length - 1] !== "/" && i++, n = r.closeIndex);
		}
	}
}
function ni(e, t, n) {
	if (t && typeof e == "string") {
		let t = e.trim();
		return t === "true" || t !== "false" && fr(e, n);
	}
	return Yt(e) ? e : "";
}
function ri(e, t, n, r) {
	if (e) {
		let r = e(t);
		n === t && (n = r), t = r;
	}
	return t = ii(t, r), {
		tagName: t,
		tagExp: n
	};
}
function ii(e, t) {
	if (Zt.includes(e)) throw Error(`[SECURITY] Invalid name: "${e}" is a reserved JavaScript keyword that could cause prototype pollution`);
	return Xt.includes(e) ? t.onDangerousProperty(e) : e;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/node2json.js
var ai = Fn.getMetaDataSymbol();
function oi(e, t) {
	if (!e || typeof e != "object") return {};
	if (!t) return e;
	let n = {};
	for (let r in e) if (r.startsWith(t)) {
		let i = r.substring(t.length);
		n[i] = e[r];
	} else n[r] = e[r];
	return n;
}
function si(e, t, n, r) {
	return ci(e, t, n, r);
}
function ci(e, t, n, r) {
	let i, a = {};
	for (let o = 0; o < e.length; o++) {
		let s = e[o], c = li(s);
		if (c !== void 0 && c !== t.textNodeName) {
			let e = oi(s[":@"] || {}, t.attributeNamePrefix);
			n.push(c, e);
		}
		if (c === t.textNodeName) i === void 0 ? i = s[c] : i += "" + s[c];
		else if (c === void 0) continue;
		else if (s[c]) {
			let e = ci(s[c], t, n, r), i = di(e, t);
			if (Object.keys(e).length === 0 && t.alwaysCreateTextNode && (e[t.textNodeName] = ""), s[":@"] ? ui(e, s[":@"], r, t) : Object.keys(e).length === 1 && e[t.textNodeName] !== void 0 && !t.alwaysCreateTextNode ? e = e[t.textNodeName] : Object.keys(e).length === 0 && (t.alwaysCreateTextNode ? e[t.textNodeName] = "" : e = ""), s[ai] !== void 0 && typeof e == "object" && e && (e[ai] = s[ai]), a[c] !== void 0 && Object.prototype.hasOwnProperty.call(a, c)) Array.isArray(a[c]) || (a[c] = [a[c]]), a[c].push(e);
			else {
				let n = t.jPath ? r.toString() : r;
				a[c] = t.isArray(c, n, i) ? [e] : e;
			}
			c !== void 0 && c !== t.textNodeName && n.pop();
		}
	}
	return typeof i == "string" ? i.length > 0 && (a[t.textNodeName] = i) : i !== void 0 && (a[t.textNodeName] = i), a;
}
function li(e) {
	let t = Object.keys(e);
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		if (n !== ":@") return n;
	}
}
function ui(e, t, n, r) {
	if (t) {
		let i = Object.keys(t), a = i.length;
		for (let o = 0; o < a; o++) {
			let a = i[o], s = a.startsWith(r.attributeNamePrefix) ? a.substring(r.attributeNamePrefix.length) : a, c = r.jPath ? n.toString() + "." + s : n;
			e[a] = r.isArray(a, c, !0, !0) ? [t[a]] : t[a];
		}
	}
}
function di(e, t) {
	let { textNodeName: n } = t, r = Object.keys(e).length;
	return !!(r === 0 || r === 1 && (e[n] || typeof e[n] == "boolean" || e[n] === 0));
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlparser/XMLParser.js
var fi = class {
	constructor(e) {
		this.externalEntities = {}, this.options = Nn(e);
	}
	parse(e, t) {
		if (typeof e != "string" && e.toString) e = e.toString();
		else if (typeof e != "string") throw Error("XML data is accepted in String or Bytes[] form.");
		if (t) {
			t === !0 && (t = {});
			let n = $t(e, t);
			if (n !== !0) throw Error(`${n.err.msg}:${n.err.line}:${n.err.col}`);
		}
		let n = new Vr(this.options, this.externalEntities), r = n.parseXml(e);
		return this.options.preserveOrder || r === void 0 ? r : si(r, this.options, n.matcher, n.readonlyMatcher);
	}
	addEntity(e, t) {
		if (t.indexOf("&") !== -1) throw Error("Entity value can't have '&'");
		if (e.indexOf("&") !== -1 || e.indexOf(";") !== -1) throw Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
		if (t === "&") throw Error("An entity with value '&' is not permitted");
		this.externalEntities[e] = t;
	}
	static getMetaDataSymbol() {
		return Fn.getMetaDataSymbol();
	}
};
//#endregion
//#region node_modules/fast-xml-builder/src/util.js
function J(e) {
	return typeof e == "number" && Object.is(e, -0) ? "-0" : String(e);
}
function pi(e) {
	return J(e).replace(/--/g, "- -").replace(/--/g, "- -").replace(/-$/, "- ");
}
function mi(e) {
	return J(e).replace(/\]\]>/g, "]]]]><![CDATA[>");
}
function hi(e) {
	return J(e).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
//#endregion
//#region node_modules/fast-xml-builder/src/orderedJs2Xml.js
var gi = "\n";
function _i(e, t) {
	if (!Array.isArray(e) || e.length === 0) return "1.0";
	let n = e[0];
	if (wi(n) === "?xml") {
		let e = n[":@"];
		if (e) {
			let n = t.attributeNamePrefix + "version";
			if (e[n]) return e[n];
		}
	}
	return "1.0";
}
function vi(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
function yi(e, t) {
	let n = "";
	t.format && (n = gi);
	let r = [];
	if (t.stopNodes && Array.isArray(t.stopNodes)) for (let e = 0; e < t.stopNodes.length; e++) {
		let n = t.stopNodes[e];
		typeof n == "string" ? r.push(new yr(n)) : n instanceof yr && r.push(n);
	}
	let i = qn("qName", { xmlVersion: _i(e, t) }), a = new Sr();
	return bi(e, t, n, a, r, i);
}
function bi(e, t, n, r, i, a) {
	let o = "", s = !1;
	if (t.maxNestedTags && r.getDepth() > t.maxNestedTags) throw Error("Maximum nested tags exceeded");
	if (!Array.isArray(e)) {
		if (e != null) {
			let n = J(e);
			return n = Di(n, t), n;
		}
		return "";
	}
	for (let c = 0; c < e.length; c++) {
		let l = e[c], u = wi(l);
		if (u === void 0) continue;
		let d = u === t.textNodeName || u === t.cdataPropName || u === t.commentPropName || u[0] === "?" ? u : vi(u, !1, t, r, a), f = xi(l[":@"], t);
		r.push(d, f);
		let p = Ei(r, i);
		if (d === t.textNodeName) {
			let e = l[u];
			p || (e = t.tagValueProcessor(d, e), e = Di(e, t)), e = J(e), s && (o += n), o += e, s = !1, r.pop();
			continue;
		}
		if (d === t.cdataPropName) {
			s && (o += n);
			let e = l[u][0][t.textNodeName], i = mi(e);
			o += `<![CDATA[${i}]]>`, s = !1, r.pop();
			continue;
		}
		if (d === t.commentPropName) {
			let e = l[u][0][t.textNodeName], i = pi(e);
			o += n + `<!--${i}-->`, s = !0, r.pop();
			continue;
		}
		if (d[0] === "?") {
			let e = Ti(l[":@"], t, p, r, a);
			o += (d === "?xml" ? "" : n) + `<${d}${e}?>`, s = !0, r.pop();
			continue;
		}
		let m = n;
		m !== "" && (m += t.indentBy);
		let h = n + `<${d}${Ti(l[":@"], t, p, r, a)}`, g;
		g = p ? Si(l[u], t) : bi(l[u], t, m, r, i, a), t.unpairedTags.indexOf(d) === -1 ? (!g || g.length === 0) && t.suppressEmptyNode ? o += h + "/>" : g && g.endsWith(">") ? o += h + `>${g}${n}</${d}>` : (o += h + ">", g && n !== "" && (g.includes("/>") || g.includes("</")) ? o += n + t.indentBy + g + n : o += g, o += `</${d}>`) : t.suppressUnpairedNode ? o += h + ">" : o += h + "/>", s = !0, r.pop();
	}
	return o;
}
function xi(e, t) {
	if (!e || t.ignoreAttributes) return null;
	let n = {}, r = !1;
	for (let i in e) {
		if (!Object.prototype.hasOwnProperty.call(e, i)) continue;
		let a = i.startsWith(t.attributeNamePrefix) ? i.substr(t.attributeNamePrefix.length) : i;
		n[a] = hi(e[i]), r = !0;
	}
	return r ? n : null;
}
function Si(e, t) {
	if (!Array.isArray(e)) return e == null ? "" : J(e);
	let n = "";
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = wi(i);
		if (a === t.textNodeName) n += J(i[a]);
		else if (a === t.cdataPropName) n += i[a][0][t.textNodeName];
		else if (a === t.commentPropName) n += i[a][0][t.textNodeName];
		else if (a && a[0] === "?") continue;
		else if (a) {
			let e = Ci(i[":@"], t), r = Si(i[a], t);
			!r || r.length === 0 ? n += `<${a}${e}/>` : n += `<${a}${e}>${r}</${a}>`;
		}
	}
	return n;
}
function Ci(e, t) {
	let n = "";
	if (e && !t.ignoreAttributes) for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = e[r];
		i === !0 && t.suppressBooleanAttributes ? n += ` ${r.substr(t.attributeNamePrefix.length)}` : n += ` ${r.substr(t.attributeNamePrefix.length)}="${hi(i)}"`;
	}
	return n;
}
function wi(e) {
	let t = Object.keys(e);
	for (let n = 0; n < t.length; n++) {
		let r = t[n];
		if (Object.prototype.hasOwnProperty.call(e, r) && r !== ":@") return r;
	}
}
function Ti(e, t, n, r, i) {
	let a = "";
	if (e && !t.ignoreAttributes) for (let o in e) {
		if (!Object.prototype.hasOwnProperty.call(e, o)) continue;
		let s = o.substr(t.attributeNamePrefix.length), c = n ? s : vi(s, !0, t, r, i), l;
		n ? l = e[o] : (l = t.attributeValueProcessor(o, e[o]), l = Di(l, t)), l === !0 && t.suppressBooleanAttributes ? a += ` ${c}` : a += ` ${c}="${hi(l)}"`;
	}
	return a;
}
function Ei(e, t) {
	if (!t || t.length === 0) return !1;
	for (let n = 0; n < t.length; n++) if (e.matches(t[n])) return !0;
	return !1;
}
function Di(e, t) {
	if (e && e.length > 0 && t.processEntities) for (let n = 0; n < t.entities.length; n++) {
		let r = t.entities[n];
		e = e.replace(r.regex, r.val);
	}
	return e;
}
//#endregion
//#region node_modules/fast-xml-builder/src/ignoreAttributes.js
function Oi(e) {
	return typeof e == "function" ? e : Array.isArray(e) ? (t) => {
		for (let n of e) if (typeof n == "string" && t === n || n instanceof RegExp && n.test(t)) return !0;
	} : () => !1;
}
//#endregion
//#region node_modules/fast-xml-builder/src/fxb.js
var ki = {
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
function Ai(e) {
	if (this.options = Object.assign({}, ki, e), this.options.stopNodes && Array.isArray(this.options.stopNodes) && (this.options.stopNodes = this.options.stopNodes.map((e) => typeof e == "string" && e.startsWith("*.") ? ".." + e.substring(2) : e)), this.stopNodeExpressions = [], this.options.stopNodes && Array.isArray(this.options.stopNodes)) for (let e = 0; e < this.options.stopNodes.length; e++) {
		let t = this.options.stopNodes[e];
		typeof t == "string" ? this.stopNodeExpressions.push(new yr(t)) : t instanceof yr && this.stopNodeExpressions.push(t);
	}
	this.options.ignoreAttributes === !0 || this.options.attributesGroupName ? this.isAttribute = function() {
		return !1;
	} : (this.ignoreAttributesFn = Oi(this.options.ignoreAttributes), this.attrPrefixLen = this.options.attributeNamePrefix.length, this.isAttribute = Fi), this.processTextOrObjNode = Ni, this.options.format ? (this.indentate = Pi, this.tagEndChar = ">\n", this.newLine = "\n") : (this.indentate = function() {
		return "";
	}, this.tagEndChar = ">", this.newLine = "");
}
function ji(e, t) {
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
function Mi(e, t, n, r, i) {
	return !n.sanitizeName || i(e) ? e : n.sanitizeName(e, {
		isAttribute: t,
		matcher: r.readOnly()
	});
}
Ai.prototype.build = function(e) {
	if (this.options.preserveOrder) return yi(e, this.options);
	{
		Array.isArray(e) && this.options.arrayNodeName && this.options.arrayNodeName.length > 1 && (e = { [this.options.arrayNodeName]: e });
		let t = new Sr(), n = qn("qName", { xmlVersion: ji(e, this.options) });
		return this.j2x(e, 0, t, n).val;
	}
}, Ai.prototype.j2x = function(e, t, n, r) {
	let i = "", a = "";
	if (this.options.maxNestedTags && n.getDepth() >= this.options.maxNestedTags) throw Error("Maximum nested tags exceeded");
	let o = this.options.jPath ? n.toString() : n, s = this.checkStopNode(n);
	for (let c in e) {
		if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
		let l = c === this.options.textNodeName || c === this.options.cdataPropName || c === this.options.commentPropName || this.options.attributesGroupName && c === this.options.attributesGroupName || this.isAttribute(c) || c[0] === "?" ? c : Mi(c, !1, this.options, n, r);
		if (e[c] === void 0) this.isAttribute(c) && (a += "");
		else if (e[c] === null) this.isAttribute(c) || l === this.options.cdataPropName || l === this.options.commentPropName ? a += "" : l[0] === "?" ? a += this.indentate(t) + "<" + l + "?" + this.tagEndChar : a += this.indentate(t) + "<" + l + "/" + this.tagEndChar;
		else if (e[c] instanceof Date) a += this.buildTextValNode(e[c], l, "", t, n);
		else if (typeof e[c] != "object") {
			let u = this.isAttribute(c);
			if (u && !this.ignoreAttributesFn(u, o)) {
				let t = Mi(u, !0, this.options, n, r);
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
				let a = Mi(t[o], !0, this.options, n, r);
				i += this.buildAttrPairStr(a, J(e[c][t[o]]), s);
			}
		} else a += this.processTextOrObjNode(e[c], l, t, n, r);
	}
	return {
		attrStr: i,
		val: a
	};
}, Ai.prototype.buildAttrPairStr = function(e, t, n) {
	return n || (t = this.options.attributeValueProcessor(e, J(t)), t = this.replaceEntitiesValue(t)), this.options.suppressBooleanAttributes && t === "true" ? " " + e : " " + e + "=\"" + hi(t) + "\"";
};
function Ni(e, t, n, r, i) {
	let a = this.extractAttributes(e);
	if (r.push(t, a), this.checkStopNode(r)) {
		let i = this.buildRawContent(e), a = this.buildAttributesForStopNode(e);
		return r.pop(), this.buildObjectNode(i, t, a, n);
	}
	let o = this.j2x(e, n + 1, r, i);
	return r.pop(), t[0] === "?" ? this.buildTextValNode("", t, o.attrStr, n, r) : e[this.options.textNodeName] !== void 0 && Object.keys(e).length === 1 ? this.buildTextValNode(e[this.options.textNodeName], t, o.attrStr, n, r) : this.buildObjectNode(o.val, t, o.attrStr, n);
}
Ai.prototype.extractAttributes = function(e) {
	if (!e || typeof e != "object") return null;
	let t = {}, n = !1;
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let r = e[this.options.attributesGroupName];
		for (let e in r) {
			if (!Object.prototype.hasOwnProperty.call(r, e)) continue;
			let i = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e;
			t[i] = hi(r[e]), n = !0;
		}
	} else for (let r in e) {
		if (!Object.prototype.hasOwnProperty.call(e, r)) continue;
		let i = this.isAttribute(r);
		i && (t[i] = hi(e[r]), n = !0);
	}
	return n ? t : null;
}, Ai.prototype.buildRawContent = function(e) {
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
}, Ai.prototype.buildAttributesForStopNode = function(e) {
	if (!e || typeof e != "object") return "";
	let t = "";
	if (this.options.attributesGroupName && e[this.options.attributesGroupName]) {
		let n = e[this.options.attributesGroupName];
		for (let e in n) {
			if (!Object.prototype.hasOwnProperty.call(n, e)) continue;
			let r = e.startsWith(this.options.attributeNamePrefix) ? e.substring(this.options.attributeNamePrefix.length) : e, i = n[e];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + hi(i) + "\"";
		}
	} else for (let n in e) {
		if (!Object.prototype.hasOwnProperty.call(e, n)) continue;
		let r = this.isAttribute(n);
		if (r) {
			let i = e[n];
			i === !0 && this.options.suppressBooleanAttributes ? t += " " + r : t += " " + r + "=\"" + hi(i) + "\"";
		}
	}
	return t;
}, Ai.prototype.buildObjectNode = function(e, t, n, r) {
	if (e === "") return t[0] === "?" ? this.indentate(r) + "<" + t + n + "?" + this.tagEndChar : this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar;
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = "</" + t + this.tagEndChar, a = "";
		return t[0] === "?" && (a = "?", i = ""), (n || n === "") && e.indexOf("<") === -1 ? this.indentate(r) + "<" + t + n + a + ">" + e + i : this.options.commentPropName !== !1 && t === this.options.commentPropName && a.length === 0 ? this.indentate(r) + `<!--${pi(e)}-->` + this.newLine : this.indentate(r) + "<" + t + n + a + this.tagEndChar + e + this.indentate(r) + i;
	}
}, Ai.prototype.closeTag = function(e) {
	let t = "";
	return this.options.unpairedTags.indexOf(e) === -1 ? t = this.options.suppressEmptyNode ? "/" : `></${e}` : this.options.suppressUnpairedNode || (t = "/"), t;
}, Ai.prototype.checkStopNode = function(e) {
	if (!this.stopNodeExpressions || this.stopNodeExpressions.length === 0) return !1;
	for (let t = 0; t < this.stopNodeExpressions.length; t++) if (e.matches(this.stopNodeExpressions[t])) return !0;
	return !1;
}, Ai.prototype.buildTextValNode = function(e, t, n, r, i) {
	if (this.options.cdataPropName !== !1 && t === this.options.cdataPropName) {
		let t = mi(e);
		return this.indentate(r) + `<![CDATA[${t}]]>` + this.newLine;
	}
	if (this.options.commentPropName !== !1 && t === this.options.commentPropName) {
		let t = pi(e);
		return this.indentate(r) + `<!--${t}-->` + this.newLine;
	}
	if (t[0] === "?") return this.indentate(r) + "<" + t + n + "?" + this.tagEndChar;
	{
		let i = this.options.tagValueProcessor(t, e);
		return i = this.replaceEntitiesValue(i), i = J(i), i === "" ? this.indentate(r) + "<" + t + n + this.closeTag(t) + this.tagEndChar : this.indentate(r) + "<" + t + n + ">" + i + "</" + t + this.tagEndChar;
	}
}, Ai.prototype.replaceEntitiesValue = function(e) {
	if (e && e.length > 0 && this.options.processEntities) for (let t = 0; t < this.options.entities.length; t++) {
		let n = this.options.entities[t];
		e = e.replace(n.regex, n.val);
	}
	return e;
};
function Pi(e) {
	return this.options.indentBy.repeat(e);
}
function Fi(e) {
	return e.startsWith(this.options.attributeNamePrefix) && e !== this.options.textNodeName ? e.substr(this.attrPrefixLen) : !1;
}
//#endregion
//#region node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js
var Ii = Ai;
//#endregion
//#region web/mapper/upstream/packages/gpx/src/portable-route-data.ts
function Li(e) {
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
function Ri(e) {
	if (typeof e == "string") try {
		let t = JSON.parse(e);
		return zi(t) ? t : void 0;
	} catch {
		return;
	}
}
function zi(e) {
	return Yi(e) ? e.version === 1 && typeof e.closed == "boolean" && Ui(e.style) && Array.isArray(e.annotationTypes) && e.annotationTypes.every(Bi) && Array.isArray(e.sections) && e.sections.every(Vi) && Array.isArray(e.markers) && e.markers.every(Hi) : !1;
}
function Bi(e) {
	return Yi(e) && typeof e.id == "string" && typeof e.label == "string" && typeof e.color == "string" && Ki(e.icon);
}
function Vi(e) {
	return Yi(e) && typeof e.id == "string" && Gi(e.startOffset) && Gi(e.endOffset) && Ki(e.annotationTypeId) && Ki(e.name) && (e.style === void 0 || Ui(e.style)) && (e.data === void 0 || Yi(e.data));
}
function Hi(e) {
	return Yi(e) && typeof e.id == "string" && Gi(e.offset) && Ki(e.kind) && Ki(e.annotationTypeId) && Ki(e.label) && (e.data === void 0 || Yi(e.data));
}
function Ui(e) {
	return Yi(e) ? Ki(e.color) && Ki(e.casingColor) && Ki(e.gradientColor) && (e.colorBy === void 0 || e.colorBy === "elevation" || e.colorBy === "grade") && (e.gradientColors === void 0 || Array.isArray(e.gradientColors) && e.gradientColors.length <= 8 && e.gradientColors.every((e) => typeof e == "string")) && (e.gradientMode === void 0 || [
		"blend",
		"bands",
		"ribbon"
	].includes(e.gradientMode)) && (e.direction === void 0 || Wi(e.direction)) && qi(e.opacity) && qi(e.width) && (e.dash === void 0 || Array.isArray(e.dash) && e.dash.every(Ji)) : !1;
}
function Wi(e) {
	return Yi(e) && (e.enabled === void 0 || typeof e.enabled == "boolean") && Ki(e.color) && Ki(e.haloColor) && qi(e.haloWidth) && Ki(e.icon);
}
function Gi(e) {
	return Ji(e) && e >= 0 && e <= 1;
}
function Ki(e) {
	return e === void 0 || typeof e == "string";
}
function qi(e) {
	return e === void 0 || Ji(e);
}
function Ji(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function Yi(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/export-gpx-route.ts
var Xi = new Ii({
	attributeNamePrefix: "@_",
	format: !0,
	ignoreAttributes: !1,
	suppressEmptyNode: !0
});
function Zi(e, t = {}) {
	let n = ae(B(e), t.repeats, t.laps), r = n.points();
	if (r.length < 2) throw Error("A route requires at least two points to export.");
	let i = Li(e), a = n.spans.length > 1, o = /* @__PURE__ */ new Map(), s = (e, t) => n.distanceMeters > 0 ? (t.outputStartM + (e - t.startOffset) * n.baseDistance) / n.distanceMeters : 0, c = {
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
	return Xi.build({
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
//#endregion
//#region web/mapper/upstream/packages/gpx/src/parse-gpx.ts
var Qi = class extends Error {
	constructor(e) {
		super(e), this.name = "GpxParseError";
	}
}, $i = new fi({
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
function ea(e) {
	let t;
	try {
		t = $i.parse(e);
	} catch (e) {
		throw new Qi(e instanceof Error ? e.message : "GPX could not be parsed.");
	}
	let n = na(na(t).gpx), r = ra(n.trk)[0], i = ra(n.rte)[0], a = (r ? ra(r.trkseg).flatMap((e) => ra(e.trkpt)) : i ? ra(i.rtept) : []).flatMap(ta);
	if (a.length < 2) throw new Qi("A GPX route requires at least two valid points.");
	let o = aa(r?.name ?? i?.name), s = Ri(na(na(n.metadata).extensions).route);
	return {
		...o ? { name: o } : {},
		points: a,
		...s ? { routeData: s } : {}
	};
}
function ta(e) {
	let t = ia(e.lat), n = ia(e.lon);
	if (t === void 0 || n === void 0) return [];
	let r = ia(e.ele);
	return [{
		coordinate: we(n, t),
		...r === void 0 ? {} : { elevation: r }
	}];
}
function na(e) {
	return typeof e == "object" && e ? e : {};
}
function ra(e) {
	return Array.isArray(e) ? e.map(na) : [];
}
function ia(e) {
	let t = typeof e == "number" ? e : typeof e == "string" && e.trim() ? Number(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
}
function aa(e) {
	return typeof e == "string" && e.trim() ? e.trim() : void 0;
}
//#endregion
//#region web/mapper/upstream/packages/gpx/src/import-gpx-route.ts
function oa(e, t) {
	let n = ea(e), r = t.createId ?? (() => crypto.randomUUID()), i = ve({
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
		closed: n.routeData?.closed ?? sa(a.coordinate, o.coordinate),
		geometryLocked: !0,
		waypoints: [s, c],
		segments: [{
			id: d,
			startWaypointId: s.id,
			endWaypointId: c.id,
			geometry: l,
			source: { providerId: "gpx" },
			distanceMeters: Ge(l),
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
			let t = R(f, e.startOffset), n = R(f, e.endOffset);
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
			let t = R(f, e.offset);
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
function sa(e, t) {
	return e.longitude === t.longitude && e.latitude === t.latitude;
}
//#endregion
//#region web/mapper/upstream/editor/GpxTools.tsx
function ca({ editor: e, route: t }) {
	let [n, r] = (0, U.useState)();
	async function i(n) {
		let i = n.target.files?.[0];
		if (i) try {
			if (i.size > 5242880) throw Error("Choose a GPX file smaller than 5 MiB.");
			e.replaceDocument(oa(await i.text(), { id: t.id })), r(void 0);
		} catch (e) {
			r(Vt(e, "GPX import failed."));
		} finally {
			n.target.value = "";
		}
	}
	function a() {
		let e = URL.createObjectURL(new Blob([Zi(t, se(t))], { type: "application/gpx+xml" })), n = document.createElement("a");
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
					disabled: !t.segments.length || !!ee(t),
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
function la({ registry: e, context: t, defaultActions: n = [], title: r, className: i, style: a, anchorPoint: o, boundary: s, renderIcon: c, onClose: l, children: u }) {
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
	return s ? (0, pt.createPortal)(b, document.body) : b;
}
//#endregion
//#region web/mapper/upstream/packages/react/src/RouteMap.tsx
function ua({ document: e, renderer: t, ref: n, className: r, focusCoordinate: i, routeAlternatives: a = [], waypointsVisible: o = !0, onMapClick: s, onRendererError: c, onSegmentMove: l, onTargetActivate: u, onWaypointMove: d, onMarkerMove: f, onSectionBoundaryMove: p }) {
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
function da(e) {
	(0, U.useEffect)(() => {
		function t(t) {
			t.defaultPrevented || t.altKey || !(t.metaKey || t.ctrlKey) || t.key.toLowerCase() !== "z" || fa(t.target) || (t.preventDefault(), t.shiftKey ? e.redo() : e.undo());
		}
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [e]);
}
function fa(e) {
	return e instanceof HTMLElement && !!e.closest("input, select, textarea, [contenteditable='true']");
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-draft.ts
function pa(e, t, n = 500) {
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
function ma(e) {
	let t = (0, U.useCallback)((t) => e.subscribe(() => t()), [e]), n = (0, U.useCallback)(() => e.document, [e]);
	return (0, U.useSyncExternalStore)(t, n, n);
}
//#endregion
//#region web/mapper/upstream/packages/react/src/use-route-planner.ts
function ha(e) {
	return (0, U.useSyncExternalStore)((t) => e.subscribe(t), () => e.state);
}
//#endregion
//#region web/mapper/route-color-presets.ts
var ga = [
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
function _a(e) {
	let { colors: t } = e;
	return e.mode === "blend" ? `linear-gradient(90deg, ${t.join(", ")})` : `linear-gradient(180deg, ${t.map((e, n) => `${e} ${n / t.length * 100}% ${(n + 1) / t.length * 100}%`).join(", ")})`;
}
//#endregion
//#region web/mapper/upstream/editor/RouteStyleEditor.tsx
var va = "#285b4d", ya = ["#285b4d", "#e4572e"], ba = [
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
], xa = [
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
], Sa = [{
	id: "blend",
	label: "Blend",
	hint: "Colours fade smoothly from the lowest point to the highest."
}, {
	id: "bands",
	label: "Bands",
	hint: "Contour-style steps: each colour covers an equal slice of height."
}];
function Ca({ editor: e, route: n }) {
	let r = n.style.colorBy === "elevation" || n.style.colorBy === "grade", i = t(n.style), a = r ? "elevation" : i ? "colors" : "solid", o = i ?? (a === "elevation" ? h : void 0), s = a === "elevation" ? Sa : xa, c = n.style.gradientMode ?? "blend", l = s.some((e) => e.id === c) ? c : "blend", u = a === "elevation" ? _(n) : void 0, d = (t, n) => e.execute({
		type: "route.style.update",
		style: t
	}, n ? { historyGroup: n } : void 0), f = (e, t) => d({
		gradientColors: e,
		gradientColor: void 0
	}, t), p = (e) => d({
		colorBy: e === "elevation" ? "elevation" : void 0,
		gradientColors: e === "solid" ? void 0 : i ?? (e === "elevation" ? h : ya),
		gradientMode: e === "elevation" && c === "ribbon" ? "blend" : n.style.gradientMode,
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
					children: ba.map((e) => /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": a === e.id,
						onClick: () => a !== e.id && p(e.id),
						children: e.label
					}, e.id))
				}),
				a === "solid" && /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Route color", /* @__PURE__ */ (0, W.jsx)(ht, {
					"aria-label": "Route color",
					value: n.style.color ?? va,
					onChange: (e, t) => d({ color: e }, t)
				})] }),
				a !== "solid" && o && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsx)("div", {
						className: "route-presets",
						role: "group",
						"aria-label": "Colour presets",
						children: ga.map((e) => /* @__PURE__ */ (0, W.jsxs)("button", {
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
								style: { background: _a(e) },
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
							/* @__PURE__ */ (0, W.jsx)(ht, {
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
						onClick: () => f([...o, o.at(-1) ?? va]),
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
function wa({ editor: e, route: t, kinds: n }) {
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
					/* @__PURE__ */ (0, W.jsx)(gt, {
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
function Ta({ provider: e, onResult: t, onCurrentLocation: n }) {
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
				t === p.current && !n.signal.aborted && u(Vt(e, "Location search failed."));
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
function Ea({ additionalEntries: e = [], route: t }) {
	if (t.segments.length === 0) return null;
	let n = z(t);
	return /* @__PURE__ */ (0, W.jsx)("aside", {
		className: "route-legend",
		"aria-label": "Route legend",
		children: /* @__PURE__ */ (0, W.jsxs)("ul", { children: [
			/* @__PURE__ */ (0, W.jsxs)("li", {
				className: "route-legend-route",
				children: [/* @__PURE__ */ (0, W.jsx)("span", {
					className: "route-legend-line",
					style: { background: xe(t) }
				}), /* @__PURE__ */ (0, W.jsx)("strong", { children: ne(t) })]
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
function Da({ editor: e, route: t, compare: n, onCompareChange: r }) {
	let i = t.variants ?? [], a = i.find(({ id: e }) => e === t.activeVariantId);
	function o() {
		e.execute({
			type: "variant.add",
			name: i.length === 0 ? t.name : ge(a?.name || t.name, i),
			color: i.length === 0 ? t.style.color : Ht[i.length % Ht.length]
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
						defaultValue: je(a.name),
						onBlur: (t) => {
							let n = t.target.value.trim();
							n && n !== a.name && e.execute({
								type: "variant.update",
								variantId: a.id,
								name: n
							});
						}
					}, `${a.id}:${a.name}`)] }),
					/* @__PURE__ */ (0, W.jsx)(gt, {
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
function Oa({ name: e }) {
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
function ka({ kind: e }) {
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
function Aa({ editor: e, route: t, markerId: n, kinds: r }) {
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
						children: /* @__PURE__ */ (0, W.jsx)(ka, { kind: t.id })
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
function ja({ route: e, enrichmentProvider: t, surfaceAnalysisAvailable: n, plannerStatus: r, hasUnroutedWaypoints: i }) {
	let a = e.segments.some(({ source: e }) => e?.providerId === "manual"), [o, c] = (0, U.useState)(), l = P(e), u = e.activeVariantId || "primary", d = (0, U.useMemo)(() => {
		if (n) return s(e) ?? Ne(e) ?? (o?.shape === l && o.variant === u ? o.facts : void 0);
	}, [
		e.segments,
		e.extensions,
		e.activeVariantId,
		o,
		n
	]), f = (0, U.useRef)(void 0), p = (0, U.useRef)(void 0), m = (0, U.useRef)(0);
	(0, U.useEffect)(() => {
		f.current?.abort();
		let t = s(e), o = `${e.activeVariantId || "primary"}:${P(e)}`;
		if (!n || a || !e.segments.length || t || r === "routing" || r === "error" || i || p.current === o) return;
		let c = E(e)?.complete, l = setTimeout(() => {
			c || (m.current = Date.now()), h().then((e) => {
				e && (p.current = o);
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
				shape: P(e),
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
function Ma(e, t) {
	let n = e.segments.find(({ id: e }) => e === t.segmentId);
	return n ? We(n.geometry, t.offset) : void 0;
}
var Na = (e, t) => I(e, t.start) !== void 0 && I(e, t.end) !== void 0;
function Pa(e, t, n, r) {
	let i;
	for (let a of e.segments) {
		let o = Ke(a.geometry, t), s = We(a.geometry, o);
		if (!s || Be(s, t) > 30) continue;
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
function Fa(e, t) {
	let n = Ae(t);
	if (!n.length || n.every((e) => Na(t, e))) return {
		sections: n,
		removed: [],
		changed: !1
	};
	let r = qe(e), i = qe(t), a = [], o = [];
	for (let s of n) {
		if (Na(t, s)) {
			a.push(s);
			continue;
		}
		let n = Ma(e, s.start), c = Ma(e, s.end), l = I(e, s.start), u = I(e, s.end), d = n && l !== void 0 ? Pa(t, n, l * r, i) : void 0, f = c && u !== void 0 ? Pa(t, c, u * r, i) : void 0, p = d && I(t, d), m = f && I(t, f);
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
function Ia(e, t) {
	let n = new Set(Ae(e).map(({ id: e }) => e));
	return t.filter((t) => !n.has(t.id) && Na(e, t));
}
//#endregion
//#region web/mapper/route-payload.ts
function La(e, t) {
	let n = (e, t) => {
		if (!e.segments.length || e.waypoints.length < 2) throw Error(`“${t}” needs a route with at least two waypoints before saving.`);
		if (e.waypoints.length > 600) throw Error(`“${t}” has ${e.waypoints.length} waypoints. The save limit is 600 per variant.`);
		se(e);
	};
	if (n(e, e.variants?.find((t) => t.id === e.activeVariantId)?.name || e.name), e.variants?.length) {
		let t = new Je(e);
		for (let r of e.variants) t.execute({
			type: "variant.select",
			variantId: r.id
		}, { history: "ignore" }), n(t.document, r.name);
	}
	return {
		document: ue(e),
		rideType: t(e)
	};
}
//#endregion
//#region web/mapper/route-providers.ts
function Ra({ editor: e, mapboxToken: t, geocodingPermanent: n = !1, snapUrl: r, library: a, surfaceAnalysisAvailable: o, currentRideType: s }) {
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
						coordinate: we(t[0], t[1])
					}];
				});
			}
		} : void 0,
		createRoutingProvider: (e) => ({
			get id() {
				return `retki-${s(e)}`;
			},
			capabilities: {
				maximumWaypoints: 50,
				elevation: !0,
				alternatives: !1
			},
			async route(t, n) {
				if (t.waypoints.length > 50) throw Error("A route can contain up to 50 stops.");
				let { response: i, result: a } = await Ot((async () => {
					let i = await fetch(r, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({
							points: t.waypoints.map((e) => Le(e)),
							rideType: s(e)
						})
					});
					return {
						response: i,
						result: await i.json()
					};
				})());
				if (!i.ok) throw Error(a.error || "A cycling route could not be found.");
				w(a.surface);
				let o = a.points.map((e) => ({
					coordinate: we(e.lng, e.lat),
					elevation: e.elevation
				})), c = {
					type: "LineString",
					coordinates: o.map((e) => e.coordinate)
				}, l = o.every((e) => Number.isFinite(e.elevation)) ? o.map((e) => e.elevation) : void 0, u = {
					geometry: c,
					distanceMeters: a.distanceMeters,
					...l ? { elevations: l } : {}
				}, d = Me({
					Geometry: a.points.map((e) => [
						e.lng,
						e.lat,
						e.elevation
					]),
					Waypoints: t.waypoints.map((e) => Le(e))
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
				if (!o) throw Error("Surface detection is not enabled yet.");
				let r = E(t), s;
				if (r?.complete) s = await Fe(t, r.report);
				else {
					let e = await fetch(`${a}/surface`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						signal: n?.signal,
						body: JSON.stringify({ points: N(t) })
					});
					if (s = await e.json(), !e.ok) throw Error(s.error || "Surface analysis is unavailable.");
				}
				return w(s), !n?.signal?.aborted && P(e.document) === P(t) && e.document.activeVariantId === t.activeVariantId && e.execute({
					type: "route.extension.set",
					pluginId: "retki.surfaces",
					value: {
						...e.document.extensions?.["retki.surfaces"] || {},
						[t.activeVariantId || "primary"]: {
							geometry: P(t),
							report: s
						}
					}
				}, { history: "ignore" }), { facts: i(t, s) || [] };
			}
		})
	};
}
//#endregion
//#region web/mapper/route-session.ts
var za = (e) => JSON.stringify(e ? {
	ID: e.ID,
	Revision: e.Revision
} : null), Ba = class {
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
		}, this.identity = n, this.baseline = za(n), this.savedDocument = e.document, this.savedJSON = JSON.stringify(e.document), this.encode = r;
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
		}, this.baseline = za(o.route), this.savedDocument = t, this.savedJSON = JSON.stringify(t), this.creationKey = crypto.randomUUID(), this.creationConflict = !1, this.staleRestored = !1;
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
			return n !== null && (typeof n?.ID != "string" || !Number.isInteger(n?.Revision)) ? void 0 : (e.baseline = za(n), e);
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
}, Y = ye(document), X = document.getElementById("route-builder"), Va = X.dataset.surfaceAnalysisEnabled === "true", Ha = X.dataset.signedIn === "true", Ua = X.dataset.routesUrl || "/routes", Wa = X.dataset.routesApi || "/api/routes", Ga = () => `${X.dataset.loginUrl || "/login"}?next=${encodeURIComponent(location.pathname)}`, Ka = JSON.parse(document.getElementById("route-initial")?.textContent || "null"), qa = Ka?.RideType || "road", Z = new Je(ce(Ka));
function Ja(e = Z.document) {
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
	].includes(t?.primary) ? t.primary : qa;
}
Z.document.extensions?.["retki.routing"] || Z.execute({
	type: "route.extension.set",
	pluginId: "retki.routing",
	value: { primary: qa }
}, { history: "ignore" }), Z.subscribe((e, t) => {
	let n = t.type === "command" ? [t.command] : t.type === "commands" ? t.commands : [], r = n.some((e) => e.type === "variant.add" && !!e.path), i = n.some((e) => e.type === "variant.add" || e.type === "variant.branch.add"), a = /* @__PURE__ */ new Set(["primary", ...(e.variants || []).map((e) => e.id)]), o = (t) => Object.fromEntries(Object.entries(e.extensions?.[t] || {}).filter(([e]) => a.has(e)));
	i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuit",
		value: {
			...o("retki.circuit"),
			[e.activeVariantId || "primary"]: r ? 1 : S(e)
		}
	}, { history: "ignore" }), i && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...o("retki.circuitSections"),
			[e.activeVariantId || "primary"]: r ? [] : Ae(e)
		}
	}, { history: "ignore" }), (!e.extensions?.["retki.routing"] || i) && Z.execute({
		type: "route.extension.set",
		pluginId: "retki.routing",
		value: {
			...e.extensions?.["retki.routing"] || { primary: qa },
			[e.activeVariantId || "primary"]: Ja(e)
		}
	}, { history: "ignore" });
});
var Ya = /* @__PURE__ */ new Set(), Xa = (e) => (Ya.add(e), () => {
	Ya.delete(e);
}), Za = Z.document, Qa = !1, $a = [];
Z.subscribe((e) => {
	if (Qa) return;
	let t = Za;
	if (Za = e, t.segments === e.segments && !$a.length) return;
	let n = (t.activeVariantId ?? "") === (e.activeVariantId ?? "") ? Fa(t, e) : {
		sections: Ae(e),
		removed: [],
		changed: !1
	}, r = Ia(e, $a);
	if (!n.changed && !r.length) return;
	$a = [...$a.filter((e) => !r.includes(e)), ...n.removed].slice(-20);
	let i = [...n.sections, ...r].sort((t, n) => (I(e, t.start) ?? 0) - (I(e, n.start) ?? 0));
	Qa = !0;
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
		Qa = !1, Za = Z.document;
	}
	n.removed.length && Ya.forEach((e) => e({ removed: n.removed.map((e, t) => e.name || `Circuit ${t + 1}`) }));
});
var eo = new Ba({
	editor: Z,
	api: Wa,
	initial: Ka,
	encode: (e) => La(e, Ja)
}), to = eo.draftStore, no = () => eo.recoveryIsStale, ro = () => eo.recovery, io = (e) => eo.resolveRecovery(e), ao = (e = !1) => eo.save(e), oo = (e) => eo.publish(e);
window.addEventListener("pagehide", () => {
	to.save(Z.document).catch(() => {});
});
var so = !1;
function co() {
	(!eo.dirty || window.confirm("Start a new route? Unsaved changes to this route will be discarded.")) && (eo.discardForNewRoute(), so = !0, location.assign("/"));
}
async function lo() {
	so = !0, await to.save(Z.document).catch(() => {}), location.assign(Ga());
}
window.addEventListener("beforeunload", (e) => {
	eo.dirty && !so && (e.preventDefault(), e.returnValue = "");
});
var { geocoder: uo, createRoutingProvider: fo, createEnrichmentProvider: po } = Ra({
	editor: Z,
	mapboxToken: X.dataset.mapboxToken || "",
	geocodingPermanent: X.dataset.geocodingPermanent === "true",
	snapUrl: X.dataset.snapUrl,
	library: Wa,
	surfaceAnalysisAvailable: Va,
	currentRideType: Ja
});
function mo(e) {
	qa = e;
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
var ho = new Gt(), go = new Wt();
function _o({ contextActions: e = go, createRenderer: t, panelHeader: n, routingPreferences: r, ridePlan: i, stopFinder: a, assistantPanel: o, memeMode: s, panelActions: c, mapTools: l, onEditSection: u, onSelectCircuit: d, onPickCircuit: f }) {
	let p = ma(Z), [m] = (0, U.useState)(() => fo()), [h] = (0, U.useState)(() => po()), g = (0, U.useMemo)(() => {
		let e = new $e(Z, m, {
			alternatives: 1,
			debounceMs: 100
		});
		return Z.document.segments.length && e.acceptCurrentGeometry(), e;
	}, [m]);
	da(Z);
	let [_, v] = (0, U.useState)("build"), [y, b] = (0, U.useState)(p.name), [x, S] = (0, U.useState)(!0), C = (0, U.useRef)(null), w = (0, U.useRef)(null), [T] = (0, U.useState)(() => t({
		assets: ho,
		markerKinds: Ee
	})), [E, D] = (0, U.useState)(), [O, k] = (0, U.useState)(!0), [A, j] = (0, U.useState)("routed"), [M, ee] = (0, U.useState)(!1), N = (0, U.useRef)(void 0), [te, ne] = (0, U.useState)(), [re, P] = (0, U.useState)(), ie = Ut({
		editor: Z,
		route: p,
		routingProvider: m,
		onStart: () => k(!0),
		onMenuClose: () => P(void 0)
	}), { branchDraft: F, setBranchDraft: ae, finishBranch: oe, finishBranchAtSegment: I, cancelBranch: se } = ie, L = ha(g), R = pa(Z, to), ce = (0, U.useMemo)(() => be(p), [p]), le = ce.distance / 1e3, ue = (0, U.useMemo)(() => Ve(p), [p]), de = new Set(p.segments.flatMap(({ startWaypointId: e, endWaypointId: t }) => [e, t])), z = p.waypoints.filter((e, t) => t > 0 && !de.has(e.id)), fe = ja({
		route: p,
		enrichmentProvider: h,
		surfaceAnalysisAvailable: Va,
		plannerStatus: L.status,
		hasUnroutedWaypoints: z.length > 0
	}), pe = re?.target, me = (0, U.useMemo)(() => Rt(p, {
		compareVariants: M,
		branchDraft: F,
		surfaceFacts: fe
	}), [
		F,
		M,
		p.activeVariantId,
		p.variantNetwork,
		p.variants,
		p.waypoints,
		p.style,
		fe
	]);
	(0, U.useEffect)(() => b(p.name), [p.name]), (0, U.useEffect)(() => () => g.destroy(), [g]), (0, U.useEffect)(() => {
		if (L.status === "success") {
			N.current = void 0;
			return;
		}
		if (L.status !== "error") return;
		let e = N.current;
		e && (N.current = void 0, ne({
			coordinate: e.coordinate,
			message: L.error.message
		}), Z.execute({
			type: "waypoint.remove",
			waypointId: e.waypointId
		}, { history: "ignore" }));
	}, [L]);
	function he() {
		let e = y.trim();
		e ? (e !== p.name && Z.execute({
			type: "route.rename",
			name: e
		}), b(e)) : b(p.name);
	}
	function ge(e) {
		e.preventDefault(), he();
	}
	function B(e) {
		if (g.state.status === "routing") return;
		ne(void 0);
		let t = p.waypoints.length, n = p.waypoints.at(-1), r = Z.execute({
			type: "waypoint.add",
			coordinate: e,
			name: `Waypoint ${t + 1}`
		}).waypoints.at(-1);
		n && r && (N.current = {
			waypointId: r.id,
			coordinate: e
		});
	}
	function _e(e) {
		ne(void 0);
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
			distanceMeters: Be(t.coordinate, r.coordinate)
		};
		Z.execute({
			type: "segments.replace",
			segments: [...n.segments, i]
		}, { history: "ignore" }), g.acceptCurrentGeometry();
	}
	function ve() {
		p.closed ? Z.execute({ type: "route.openLoop" }) : Z.execute({ type: "route.closeLoop" });
	}
	function ye(e, t) {
		Z.execute({
			type: "waypoint.move",
			waypointId: e,
			coordinate: t
		});
	}
	function xe(e) {
		A === "manual" ? _e(e) : B(e);
	}
	function Se(e, t, n = "waypoint") {
		if (g.state.status === "routing") return;
		let r = p.segments.find(({ id: t }) => t === e);
		if (!r) return;
		let i = {
			segmentId: e,
			offset: Ke(r.geometry, t)
		};
		if (n === "marker") {
			let e = Z.execute({
				type: "marker.add",
				anchor: i
			}).markers.at(-1)?.id;
			e && re && P({
				...re,
				target: {
					kind: "marker",
					markerId: e
				}
			});
		} else Z.execute({
			type: "waypoint.insert",
			segmentId: e,
			coordinate: We(r.geometry, i.offset) ?? t,
			name: `Waypoint ${p.waypoints.length + 1}`
		});
	}
	function Ce(e) {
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
						onClick: () => ae({
							...F,
							via: F.via.slice(0, -1),
							error: void 0
						}),
						children: "Undo point"
					}),
					" ",
					/* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						onClick: se,
						children: "Cancel branch"
					})
				]
			}),
			/* @__PURE__ */ (0, W.jsxs)("div", {
				className: "editor-layout",
				children: [
					/* @__PURE__ */ (0, W.jsx)(Pt, {
						route: p,
						editor: Z,
						distanceKm: le,
						climbingM: ue ? ce.gain ?? ue.gainMeters : void 0,
						pointsVisible: O,
						onTogglePoints: () => k((e) => !e),
						onToggleLoop: ve,
						mapSettings: l,
						onFit: () => C.current?.fitToRoute(),
						onClear: () => {
							let e = Z.execute({ type: "route.clear" });
							to.save(e).catch(() => void 0), se();
						}
					}),
					/* @__PURE__ */ (0, W.jsxs)("div", {
						ref: w,
						className: "route-map-shell",
						children: [
							/* @__PURE__ */ (0, W.jsx)(ua, {
								ref: C,
								className: "route-map",
								document: p,
								renderer: T,
								routeAlternatives: me,
								waypointsVisible: O,
								onMapClick: (e) => {
									f ? (P(void 0), f(e)) : (P(void 0), F?.status === "drawing" ? ae({
										...F,
										via: [...F.via, e],
										error: void 0
									}) : F?.status !== "routing" && (p.geometryLocked || (A === "manual" ? _e(e) : B(e))));
								},
								onRendererError: (e) => D(e.message),
								onTargetActivate: (e, t, n, r) => {
									if (f) P(void 0), r === "primary" && f(t);
									else if (F?.status === "drawing" && r === "primary") {
										if (e.kind === "waypoint") {
											oe(e.waypointId);
											return;
										}
										if (e.kind === "segment") {
											I(e.segmentId, t);
											return;
										}
										ae({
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
									F || Se(e, t);
								},
								onWaypointMove: (e, t) => {
									!F && !p.geometryLocked && ye(e, t);
								},
								onMarkerMove: (e, t) => {
									let n = H(p, t);
									n && Z.execute({
										type: "marker.update",
										markerId: e,
										anchor: n
									});
								},
								onSectionBoundaryMove: (e, t, n) => {
									if (!Y.sections) return;
									let r = H(p, n);
									r && Z.execute({
										type: "section.update",
										sectionId: e,
										[t]: r
									});
								}
							}),
							re && /* @__PURE__ */ (0, W.jsx)(la, {
								registry: e,
								context: {
									document: p,
									target: re.target,
									coordinate: re.coordinate
								},
								defaultActions: It({
									sectionsEnabled: Y.sections,
									route: p,
									routeAction: re,
									editor: Z,
									planner: g,
									branch: ie,
									onEditSection: u,
									setRouteAction: P,
									extendRouteAt: xe,
									addWaypointAt: B,
									applyRouteAction: Se,
									removeWaypoint: Ce
								}),
								title: Lt(p, re),
								renderIcon: (e) => /* @__PURE__ */ (0, W.jsx)(Oa, { name: e }),
								className: "route-action-popup",
								onClose: () => P(void 0),
								anchorPoint: re.screenPoint,
								boundary: w.current,
								children: pe?.kind === "marker" && /* @__PURE__ */ (0, W.jsx)(W.Fragment, { children: /* @__PURE__ */ (0, W.jsx)(Aa, {
									editor: Z,
									route: p,
									markerId: pe.markerId,
									kinds: Ee
								}) })
							}),
							/* @__PURE__ */ (0, W.jsx)(Ea, {
								route: Y.sections ? p : {
									...p,
									sections: []
								},
								additionalEntries: V(fe ?? [])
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
										children: je(e.name)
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
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsxs)("strong", { children: [le.toFixed(1), /* @__PURE__ */ (0, W.jsx)("small", { children: " km" })] }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Distance" })] }),
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsxs)("strong", { children: [ue ? Math.round(ce.gain ?? ue.gainMeters) : "—", /* @__PURE__ */ (0, W.jsx)("small", { children: " m" })] }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Climbing" })] }),
													/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: p.waypoints.length }), /* @__PURE__ */ (0, W.jsx)("span", { children: "Waypoints" })] })
												]
											}),
											/* @__PURE__ */ (0, W.jsx)("form", {
												className: "route-identity",
												"aria-label": "Route name",
												onSubmit: ge,
												children: /* @__PURE__ */ (0, W.jsxs)("label", { children: ["Route name", /* @__PURE__ */ (0, W.jsx)("input", {
													value: y,
													maxLength: 100,
													required: !0,
													onChange: (e) => b(e.target.value),
													onBlur: he,
													onKeyDown: (e) => {
														e.key === "Escape" && (e.preventDefault(), b(p.name));
													}
												})] })
											}),
											/* @__PURE__ */ (0, W.jsx)(Da, {
												editor: Z,
												route: p,
												compare: M,
												onCompareChange: ee
											}),
											/* @__PURE__ */ (0, W.jsx)(Ta, {
												provider: uo,
												onResult: (e) => {
													C.current?.focus(e.coordinate), p.waypoints.length === 0 && B(e.coordinate);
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
																onClick: () => j("routed"),
																children: "Follow cycling paths"
															}),
															/* @__PURE__ */ (0, W.jsx)("button", {
																type: "button",
																"aria-pressed": A === "manual",
																onClick: () => j("manual"),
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
													children: /* @__PURE__ */ (0, W.jsx)(zt, {
														route: p,
														editor: Z,
														onSelect: d
													})
												})]
											}),
											/* @__PURE__ */ (0, W.jsx)(ca, {
												editor: Z,
												route: p
											})
										]
									}),
									/* @__PURE__ */ (0, W.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-stops",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-stops",
										hidden: _ !== "stops",
										children: [a?.(g, O), /* @__PURE__ */ (0, W.jsx)(wa, {
											editor: Z,
											route: p,
											kinds: Ee
										})]
									}),
									/* @__PURE__ */ (0, W.jsxs)("div", {
										className: "studio-page",
										id: "studio-panel-style",
										role: "tabpanel",
										"aria-labelledby": "studio-tab-style",
										hidden: _ !== "style",
										children: [/* @__PURE__ */ (0, W.jsx)(Ca, {
											editor: Z,
											route: p
										}), s]
									}),
									L.status === "routing" && /* @__PURE__ */ (0, W.jsx)("p", {
										className: "notice",
										role: "status",
										children: "Calculating route…"
									}),
									L.status === "error" && !te && /* @__PURE__ */ (0, W.jsxs)("div", {
										className: "notice is-error",
										role: "alert",
										children: [/* @__PURE__ */ (0, W.jsxs)("p", { children: ["Routing failed: ", L.error.message] }), /* @__PURE__ */ (0, W.jsxs)("div", {
											className: "notice-actions",
											children: [/* @__PURE__ */ (0, W.jsx)("button", {
												type: "button",
												onClick: () => g.recalculate(),
												children: "Try again"
											}), z.length > 0 && /* @__PURE__ */ (0, W.jsxs)("button", {
												type: "button",
												onClick: () => Z.executeAll(z.map(({ id: e }) => ({
													type: "waypoint.remove",
													waypointId: e
												}))),
												children: [
													"Remove ",
													z.length,
													" unrouted ",
													z.length === 1 ? "point" : "points"
												]
											})]
										})]
									}),
									te && /* @__PURE__ */ (0, W.jsxs)("div", {
										className: "notice is-error",
										role: "alert",
										children: [
											/* @__PURE__ */ (0, W.jsx)("p", { children: "The last point was removed because it could not be connected." }),
											/* @__PURE__ */ (0, W.jsx)("small", { children: te.message }),
											/* @__PURE__ */ (0, W.jsxs)("div", {
												className: "notice-actions",
												children: [/* @__PURE__ */ (0, W.jsx)("button", {
													type: "button",
													onClick: () => B(te.coordinate),
													children: "Try routing again"
												}), /* @__PURE__ */ (0, W.jsx)("button", {
													type: "button",
													onClick: () => {
														j("manual"), _e(te.coordinate);
													},
													children: "Connect manually"
												})]
											})
										]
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
var vo = {
	road: 26,
	gravel: 20,
	mountain_bike: 13
}, yo = {
	road: 4,
	gravel: 5,
	mountain_bike: 7
};
function bo(e) {
	return e === "gravel" || e === "mountain_bike" ? e : "road";
}
function xo(e, t, n, r) {
	if (!(e > 0) || !(n > 0)) return 0;
	let i = e / 1e3 / n * 60, a = Math.max(0, t) / 100 * yo[r];
	return Math.round(i + a);
}
function So(e) {
	let t = Math.max(0, Math.round(e)), n = Math.floor(t / 60), r = t % 60;
	return n ? r ? `${n} h ${r} min` : `${n} h` : `${r} min`;
}
var Q = Math.PI / 180, Co = (e) => e.getTime() / 864e5 + 2440587.5, wo = (e) => /* @__PURE__ */ new Date((e - 2440587.5) * 864e5);
function To(e, t, n) {
	let r = new Date(e.getTime() + n / 360 * 864e5), i = Math.round(Co(new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 12))) - 2451545) - n / 360, a = (357.5291 + .98560028 * i) % 360, o = (a + (1.9148 * Math.sin(a * Q) + .02 * Math.sin(2 * a * Q) + 3e-4 * Math.sin(3 * a * Q)) + 180 + 102.9372) % 360, s = 2451545 + i + .0053 * Math.sin(a * Q) - .0069 * Math.sin(2 * o * Q), c = Math.asin(Math.sin(o * Q) * Math.sin(23.4397 * Q)), l = (Math.sin(-.833 * Q) - Math.sin(t * Q) * Math.sin(c)) / (Math.cos(t * Q) * Math.cos(c));
	if (l < -1) return "polar-day";
	if (l > 1) return "polar-night";
	let u = Math.acos(l) / Q;
	return {
		sunrise: wo(s - u / 360),
		sunset: wo(s + u / 360)
	};
}
function Eo(e, t, n, r) {
	let i = To(e, n, r);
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
var Do = 6371008.8;
function Oo(e, t) {
	let n = (t.lat - e.lat) * Q, r = (t.lng - e.lng) * Q, i = Math.sin(n / 2) ** 2 + Math.cos(e.lat * Q) * Math.cos(t.lat * Q) * Math.sin(r / 2) ** 2;
	return 2 * Do * Math.asin(Math.sqrt(i));
}
function ko(e, t) {
	let n = Math.sin((t.lng - e.lng) * Q) * Math.cos(t.lat * Q), r = Math.cos(e.lat * Q) * Math.sin(t.lat * Q) - Math.sin(e.lat * Q) * Math.cos(t.lat * Q) * Math.cos((t.lng - e.lng) * Q);
	return (Math.atan2(n, r) / Q + 360) % 360;
}
function Ao(e, t) {
	return e.windSpeedKph * Math.cos((e.windFromDegrees - t) * Q);
}
var jo = [
	"N",
	"NE",
	"E",
	"SE",
	"S",
	"SW",
	"W",
	"NW"
], Mo = (e) => jo[Math.round((e % 360 + 360) % 360 / 45) % 8];
function No(e, t) {
	let n = [0];
	for (let t = 1; t < e.length; t++) n.push(n[t - 1] + Oo(e[t - 1], e[t]));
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
function Po(e, t, n = 4) {
	let r = t.length, i = [0];
	for (let t = 1; t < e.length; t++) i.push(i[t - 1] + Oo(e[t - 1], e[t]));
	let a = i.at(-1) ?? 0;
	if (!r || a <= 0) return [];
	let o = Array(r).fill(0), s = Array(r).fill(0);
	for (let n = 1; n < e.length; n++) {
		let c = i[n] - i[n - 1];
		if (c <= 0) continue;
		let l = (i[n] + i[n - 1]) / 2, u = Math.min(r - 1, Math.floor(l / a * r));
		o[u] += Ao(t[u], ko(e[n - 1], e[n])) * c, s[u] += c;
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
function Fo(e) {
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
		label: `Wind from ${Mo(c)}`,
		speedLabel: i
	};
}
//#endregion
//#region web/mapper/wind-compass.ts
function Io(e, t) {
	let n = Fo(t), r = document.createElement("div");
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
var Lo = 8, Ro = {
	head: "Headwind",
	cross: "Crosswind or light",
	tail: "Tailwind"
}, zo = (e) => `retki.plan.speed.${e}`, Bo = (e) => String(e).padStart(2, "0"), Vo = (e) => `${e.getFullYear()}-${Bo(e.getMonth() + 1)}-${Bo(e.getDate())}T${Bo(e.getHours())}:${Bo(e.getMinutes())}`, Ho = (e) => e.toLocaleTimeString([], {
	hour: "numeric",
	minute: "2-digit"
});
function Uo() {
	let e = /* @__PURE__ */ new Date();
	return e.setHours(e.getHours() + 1, 0, 0, 0), e;
}
function Wo(e, t) {
	try {
		let n = Number(localStorage.getItem(zo(e)));
		return n >= 5 && n <= 60 ? n : t;
	} catch {
		return t;
	}
}
function Go({ route: e, rideType: t, api: n, getMap: r }) {
	let i = bo(t), [a, o] = (0, U.useState)(() => Wo(i, vo[i])), [s, c] = (0, U.useState)(() => String(Wo(i, vo[i]))), [l, u] = (0, U.useState)(!0), [d, f] = (0, U.useState)(() => Vo(Uo()));
	(0, U.useEffect)(() => {
		let e = Wo(i, vo[i]);
		o(e), c(String(e));
	}, [i]);
	let [p, m] = (0, U.useState)(), [h, g] = (0, U.useState)(!1), [_, v] = (0, U.useState)(""), y = (0, U.useMemo)(() => be(e), [e]), b = xo(y.distance, y.gain ?? 0, a, i), x = e.waypoints[0]?.coordinate, S = new Date(d), C = b > 0 && !Number.isNaN(S.getTime()), w = C ? new Date(S.getTime() + b * 6e4) : void 0, T = C && w && x ? Eo(S, w, x.latitude, x.longitude) : void 0, E = `${e.segments.length ? P(e) : ""}|${d}|${a}`, D = p?.key === E ? p : void 0, O = (0, U.useRef)(void 0);
	(0, U.useEffect)(() => (g(!1), v(""), () => O.current?.abort()), [E]), (0, U.useEffect)(() => {
		let e = r?.();
		if (e && D && l) return Io(e, D.points);
	}, [
		D,
		l,
		r
	]);
	async function k() {
		if (!C) return;
		O.current?.abort();
		let t = new AbortController();
		O.current = t, g(!0), v("");
		try {
			let r = N(e), i = No(r, Lo).map(({ point: e }, t) => ({
				latitude: e.lat,
				longitude: e.lng,
				time: new Date(S.getTime() + b * 6e4 * (t + .5) / Lo).toISOString()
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
			m({
				key: E,
				points: o.points,
				sections: Po(r, o.points)
			});
		} catch (e) {
			t.signal.aborted || v(e instanceof Error ? e.message : String(e));
		} finally {
			t.signal.aborted || g(!1);
		}
	}
	function A(e) {
		c(e);
		let t = Number(e);
		if (e.trim() && t >= 5 && t <= 60) {
			o(t);
			try {
				localStorage.setItem(zo(i), String(t));
			} catch {}
		}
	}
	return /* @__PURE__ */ (0, W.jsxs)("details", {
		className: "control-group",
		children: [/* @__PURE__ */ (0, W.jsxs)("summary", { children: ["Ride time", b > 0 && /* @__PURE__ */ (0, W.jsxs)("span", {
			className: "control-summary-value",
			children: ["≈ ", So(b)]
		})] }), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body ride-plan",
			children: [
				/* @__PURE__ */ (0, W.jsxs)("div", {
					className: "ride-plan__pace",
					children: [b > 0 ? /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__estimate",
						children: [
							/* @__PURE__ */ (0, W.jsxs)("strong", { children: ["≈ ", So(b)] }),
							" moving",
							y.laps > 1 ? `, all ${y.laps} laps` : ""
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
								value: s,
								"aria-label": "Average speed on the flat in km/h",
								onChange: (e) => A(e.target.value),
								onBlur: () => c(String(a))
							}), " km/h"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Start", /* @__PURE__ */ (0, W.jsx)("input", {
					type: "datetime-local",
					value: d,
					onChange: (e) => f(e.target.value)
				})] }),
				w && T && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__finish",
						children: [
							"Finish around ",
							/* @__PURE__ */ (0, W.jsx)("strong", { children: Ho(w) }),
							"sunset" in T && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [" · sunset ", Ho(T.sunset)] })
						]
					}),
					T.kind === "after-sunset" && /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Finishes ",
							So(T.minutesAfter),
							" after sunset. Bring lights or start earlier."
						]
					}),
					T.kind === "before-sunrise" && /* @__PURE__ */ (0, W.jsxs)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: [
							"Starts ",
							So(T.minutesBefore),
							" before sunrise (",
							Ho(T.sunrise),
							"). Bring lights."
						]
					}),
					T.kind === "polar-night" && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "ride-plan__warning",
						role: "status",
						children: "The sun doesn’t rise here on this date."
					})
				] }),
				C && /* @__PURE__ */ (0, W.jsxs)("div", {
					className: "ride-weather",
					children: [
						p && !D && /* @__PURE__ */ (0, W.jsx)("p", {
							className: "control-hint",
							children: "The route, start or speed changed since the last forecast."
						}),
						/* @__PURE__ */ (0, W.jsx)("button", {
							type: "button",
							disabled: h,
							"aria-busy": h,
							onClick: () => void k(),
							children: h ? "Checking…" : D ? "Check again" : "Check wind & weather"
						}),
						_ && /* @__PURE__ */ (0, W.jsx)("p", {
							role: "alert",
							children: _
						}),
						D && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsx)(Ko, { weather: D }), r && /* @__PURE__ */ (0, W.jsxs)("label", {
							className: "wind-map-toggle",
							children: [/* @__PURE__ */ (0, W.jsx)("input", {
								type: "checkbox",
								checked: l,
								onChange: (e) => u(e.target.checked)
							}), "Show wind compass"]
						})] })
					]
				})
			]
		})]
	});
}
function Ko({ weather: e }) {
	let { points: t, sections: n } = e, r = Fo(t), i = t.map((e) => e.temperatureC), a = Math.max(...t.map((e) => e.windGustKph)), o = Math.max(...t.map((e) => e.precipitationProbability)), s = n.at(-1)?.endMeters ?? 0, c = (e) => s > 0 ? Math.round(n.filter((t) => t.kind === e).reduce((e, t) => e + t.endMeters - t.startMeters, 0) / s * 100) : 0, l = (e, t) => {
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
					title: `${(e.startMeters / 1e3).toFixed(1)}–${(e.endMeters / 1e3).toFixed(1)} km: ${Ro[e.kind].toLowerCase()} ${Math.abs(Math.round(e.headwindKph))} km/h`,
					children: /* @__PURE__ */ (0, W.jsx)("span", {
						className: "visually-hidden",
						children: `${(e.startMeters / 1e3).toFixed(1)} to ${(e.endMeters / 1e3).toFixed(1)} km: ${Ro[e.kind]}`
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
var qo = [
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
function Jo({ value: e, onChange: t }) {
	return /* @__PURE__ */ (0, W.jsxs)("fieldset", {
		className: "routing-preferences",
		"aria-describedby": "routing-profile-hint",
		title: "Applies to new and recalculated legs",
		children: [
			/* @__PURE__ */ (0, W.jsx)("legend", { children: "Route for" }),
			/* @__PURE__ */ (0, W.jsx)("div", {
				className: "routing-preferences__choices",
				children: qo.map((n) => /* @__PURE__ */ (0, W.jsxs)("label", {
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
function Yo({ publication: e, publish: t, onChange: n }) {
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
//#region web/mapper/stop-icons.tsx
var Xo = {
	water: "Drinking water",
	cafe: "Café",
	food: "Food"
}, Zo = {
	water: "<path d=\"M12 3.5s5.5 6 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 9.5 12 3.5 12 3.5Z\"/>",
	cafe: "<path d=\"M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z\"/><path d=\"M16 11.5h1.2a2.3 2.3 0 0 1 0 4.6H16\"/><path d=\"M9 4.5v2.5M12 4.5v2.5\"/>",
	food: "<path d=\"M8 3v7a2 2 0 0 1-2 2M8 3v7a2 2 0 0 0 2 2M8 12v9M6 3v4M10 3v4\"/><path d=\"M17 21V3c-2 1.2-3 4-3 7.5h3\"/>"
};
function Qo(e) {
	return `<svg viewBox="0 0 24 24" aria-hidden="true">${Zo[e]}</svg>`;
}
function $o({ kind: e }) {
	return /* @__PURE__ */ (0, W.jsx)("span", {
		className: `retki-stop-icon retki-stop-icon--${e}`,
		"aria-hidden": "true",
		dangerouslySetInnerHTML: { __html: Qo(e) }
	});
}
//#endregion
//#region web/mapper/stop-popup.ts
function es(e, t, n) {
	let r = (e, t, n) => {
		let r = document.createElement(e);
		return r.className = t, n !== void 0 && (r.textContent = n), r;
	}, i = r("div", "retki-stop-popup");
	i.append(r("span", "retki-stop-popup__category", Xo[e.kind])), i.append(r("h3", "retki-stop-popup__title", e.name || Xo[e.kind])), e.address && i.append(r("p", "retki-stop-popup__address", e.address));
	let a = r("dl", "retki-stop-popup__metrics");
	for (let [t, n] of [["Along route", `${(e.distanceAlongMeters / 1e3).toFixed(1)} km`], ["Off route", `${e.offRouteMeters} m`]]) {
		let e = r("div", "retki-stop-popup__metric");
		e.append(r("dt", "", t), r("dd", "", n)), a.append(e);
	}
	if (i.append(a), e.openingHours?.length) {
		let t = r("details", "retki-stop-popup__hours");
		t.append(r("summary", "", "Business hours"));
		let n = r("ul", "");
		for (let t of e.openingHours) n.append(r("li", "", t));
		t.append(n, r("p", "retki-stop-popup__hours-note", "Local business times. Holiday hours may differ.")), i.append(t);
	} else i.append(r("p", "retki-stop-popup__unavailable", "Hours unavailable"));
	let o = document.createElement("button");
	return o.className = "retki-stop-popup__add", o.type = "button", o.textContent = "Add to route", o.disabled = t, o.addEventListener("click", (e) => {
		e.stopPropagation(), n();
	}), i.append(o), i.addEventListener("click", (e) => e.stopPropagation()), i;
}
function ts(e, t, n) {
	let r = e.getContainer(), i = r.ownerDocument, a = i.querySelector(".editor-panel"), o = i.querySelector(".retki-map-tools"), s = r.querySelector(".mapboxgl-ctrl-top-right"), c = 0, l = () => {
		c = 0;
		let i = r.getBoundingClientRect();
		if (!i.width || !i.height) return;
		let l = i.left + 12, u = i.right - 12, d = i.top + 12, f = i.bottom - 28;
		if (a) {
			let e = a.getBoundingClientRect();
			e.width && e.height && (e.width < i.width * .6 && e.left < i.left + i.width * .3 ? l = Math.max(l, e.right + 12) : e.top > i.top && e.width >= i.width * .6 && (f = Math.min(f, e.top - 12)));
		}
		if (o) {
			let e = o.getBoundingClientRect();
			e.width && e.height && (d = Math.max(d, e.bottom + 12));
		}
		if (s) {
			let e = s.getBoundingClientRect();
			e.width && e.height && (u = Math.min(u, e.left - 12));
		}
		n.style.maxWidth = `${Math.max(1, u - l - 2)}px`, n.style.maxHeight = `${Math.max(1, f - d - 18)}px`, t.setOffset(18);
		let p = t.getElement().getBoundingClientRect(), m = 0, h = 0;
		p.left < l ? m = p.left - l : p.right > u && (m = p.right - u), p.top < d ? h = p.top - d : p.bottom > f && (h = p.bottom - f), (Math.abs(m) > 1 || Math.abs(h) > 1) && e.panBy([m, h], { duration: 0 });
	}, u = () => {
		cancelAnimationFrame(c), c = requestAnimationFrame(l);
	}, d = new ResizeObserver(u);
	for (let e of [
		n,
		r,
		a,
		o,
		s
	]) e && d.observe(e);
	return u(), () => {
		d.disconnect(), cancelAnimationFrame(c);
	};
}
//#endregion
//#region web/mapper/StopsFinder.tsx
var ns = (e) => `${(e / 1e3).toFixed(1)} km`, rs = 3e4, is = ["cafe", "food"], as = (e, t) => e === "water" ? `${t} water` : e === "cafe" ? `${t} ${t === 1 ? "café" : "cafés"}` : `${t} food`, os = (e) => e?.state === "done" ? e.amenities : [];
function ss({ route: e, editor: t, planner: n, api: r, getMap: i, markersVisible: a = !0 }) {
	let [o, s] = (0, U.useState)(), [c, l] = (0, U.useState)(""), [u, d] = (0, U.useState)(["cafe"]), [f, p] = (0, U.useState)(), [m, h] = (0, U.useState)(), [g, _] = (0, U.useState)(), v = ha(n), y = v.status === "routing", b = (0, U.useRef)(void 0), x = e.segments.length ? P(e) : "", S = o && o.key === x ? o : void 0, C = S?.places.state === "loading", w = (0, U.useMemo)(() => [...os(S?.places)].sort((e, t) => e.distanceAlongMeters - t.distanceAlongMeters), [S?.places]);
	(0, U.useEffect)(() => (l(""), s((e) => e?.places.state === "loading" ? void 0 : e), () => b.current?.abort()), [x, u]), (0, U.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Marker;
		if (!a || !e || !t || !w.length) return;
		let n = w.map((n) => {
			let r = document.createElement("button");
			return r.type = "button", r.setAttribute("aria-label", `Show ${n.name || Xo[n.kind]}`), r.addEventListener("click", (e) => {
				e.stopPropagation(), _(n);
			}), r.className = `retki-stop-icon retki-stop-icon--${n.kind} retki-stop-pin`, r.innerHTML = Qo(n.kind), r.title = `${n.name || Xo[n.kind]} · ${ns(n.distanceAlongMeters)}`, new t({ element: r }).setLngLat([n.longitude, n.latitude]).addTo(e);
		});
		return () => {
			n.forEach((e) => e.remove());
		};
	}, [
		w,
		a,
		i
	]);
	let T = (0, U.useCallback)(async (t, n) => {
		let i = await fetch(`${r}/amenities?only=${t}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ points: N(e) }),
			signal: AbortSignal.any([n, AbortSignal.timeout(rs)])
		}), a = await i.json();
		if (!i.ok) throw Error(a.error || "Stops couldn’t be found. Try again.");
		if (a.placesUnavailable) throw Error(`${t === "cafe" ? "Cafés" : "Food places"} couldn’t be checked right now.`);
		if (!Array.isArray(a.amenities)) throw Error("The stop search returned an incomplete response. Try again.");
		return a.amenities;
	}, [r, e]), E = (0, U.useCallback)(() => {
		b.current?.abort();
		let e = new AbortController();
		b.current = e, l(""), s({
			key: x,
			places: { state: "loading" }
		}), Promise.allSettled(u.map((t) => T(t, e.signal))).then((t) => {
			if (e.signal.aborted) return;
			let n = [], r = [], i = !1;
			for (let e of t) e.status === "fulfilled" ? (i = !0, n.push(...e.value)) : r.push(e.reason instanceof Error ? e.reason.message : String(e.reason));
			l(r.join(" ")), s({
				key: x,
				places: i ? {
					state: "done",
					amenities: n
				} : { state: "unavailable" }
			});
		});
	}, [
		T,
		x,
		u
	]);
	function D(r) {
		let i = we(r.longitude, r.latitude), a = H(e, i);
		if (!a) return;
		let o = r.name || Xo[r.kind];
		h(void 0);
		let s = qe(e), c = n.state;
		try {
			let n = t.execute({
				type: "waypoint.insert",
				segmentId: a.segmentId,
				coordinate: i,
				name: o
			}).waypoints.find((t) => !e.waypoints.some((e) => e.id === t.id));
			p({
				name: o,
				beforeMeters: s,
				waypointId: n.id,
				initialState: c
			});
		} catch (e) {
			l(e instanceof Error ? e.message : String(e));
		}
	}
	return (0, U.useEffect)(() => {
		let e = i(), t = window.mapboxgl?.Popup;
		if (!a) {
			_(void 0);
			return;
		}
		if (!g || !e || !t || !w.includes(g)) return;
		let n = es(g, !!f || y, () => {
			_(void 0), D(g);
		}), r = new t({
			anchor: "bottom",
			offset: 18,
			maxWidth: "300px",
			className: "retki-place-popup"
		}).setLngLat([g.longitude, g.latitude]).setDOMContent(n).addTo(e), o = ts(e, r, n), s = () => _((e) => e === g ? void 0 : e);
		return r.on("close", s), () => {
			o(), r.off("close", s), r.remove();
		};
	}, [
		g,
		w,
		e,
		f,
		y,
		a,
		i
	]), (0, U.useEffect)(() => {
		if (!f) return;
		if (!e.waypoints.some((e) => e.id === f.waypointId)) {
			p(void 0);
			return;
		}
		if (v === f.initialState || v.status === "routing") return;
		if (v.status === "error") {
			l(`The stop could not be routed: ${v.error.message}`), p(void 0);
			return;
		}
		if (v.status !== "success") return;
		let t = qe(e) - f.beforeMeters;
		h({ text: `Added “${f.name}” to the route (${t >= 0 ? "+" : "−"}${ns(Math.abs(t))}).` }), p(void 0), o && E();
	}, [
		f,
		v,
		e,
		o,
		E
	]), /* @__PURE__ */ (0, W.jsxs)("section", {
		className: "control-group stops-finder-panel",
		children: [/* @__PURE__ */ (0, W.jsx)("header", {
			className: "stops-finder-heading",
			children: /* @__PURE__ */ (0, W.jsx)("h2", { children: "Find stops" })
		}), /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "control-body stops-finder",
			children: [
				o && !S && !f && /* @__PURE__ */ (0, W.jsx)("p", {
					className: "control-hint",
					children: "The route changed since the last search."
				}),
				/* @__PURE__ */ (0, W.jsxs)("fieldset", {
					className: "stops-finder__choices",
					disabled: C || !!f,
					children: [/* @__PURE__ */ (0, W.jsx)("legend", { children: "Search for" }), is.map((e) => /* @__PURE__ */ (0, W.jsxs)("label", { children: [/* @__PURE__ */ (0, W.jsx)("input", {
						type: "checkbox",
						checked: u.includes(e),
						onChange: (t) => {
							d((n) => t.target.checked ? [...n, e] : n.filter((t) => t !== e)), s(void 0);
						}
					}), e === "cafe" ? "Cafés & bakeries" : "Restaurants & food"] }, e))]
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					disabled: !u.length || C || !!f || !e.segments.length,
					"aria-busy": C,
					onClick: E,
					children: C ? "Searching…" : S ? "Search again" : "Explore along this route"
				}),
				c && /* @__PURE__ */ (0, W.jsx)("p", {
					className: "stops-finder__note",
					role: "alert",
					children: c
				}),
				f && /* @__PURE__ */ (0, W.jsxs)("p", {
					className: "stops-finder__pending",
					role: "status",
					children: [
						"Adding “",
						f.name,
						"” to the route…"
					]
				}),
				m && /* @__PURE__ */ (0, W.jsx)("p", {
					className: "stops-finder__added",
					role: "status",
					children: /* @__PURE__ */ (0, W.jsx)("span", { children: m.text })
				}),
				S && /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
					/* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__summary",
						children: is.map((e) => S.places.state === "done" ? /* @__PURE__ */ (0, W.jsxs)("span", {
							className: "stops-finder__count",
							children: [/* @__PURE__ */ (0, W.jsx)($o, { kind: e }), as(e, w.filter((t) => t.kind === e).length)]
						}, e) : null)
					}),
					S.places.state === "loading" && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "stops-finder__pending",
						role: "status",
						children: "Finding cafés and food…"
					}),
					w.length > 0 && /* @__PURE__ */ (0, W.jsx)("ol", {
						className: "stops-finder__list",
						children: w.map((e, t) => /* @__PURE__ */ (0, W.jsxs)("li", { children: [/* @__PURE__ */ (0, W.jsxs)("button", {
							type: "button",
							className: "stops-finder__place",
							title: "Show on map",
							onClick: () => {
								_(e), i()?.flyTo({
									center: [e.longitude, e.latitude],
									zoom: Math.max(i()?.getZoom?.() ?? 15, 15)
								});
							},
							children: [
								/* @__PURE__ */ (0, W.jsx)("span", {
									className: "stops-finder__km",
									children: ns(e.distanceAlongMeters)
								}),
								/* @__PURE__ */ (0, W.jsx)($o, { kind: e.kind }),
								/* @__PURE__ */ (0, W.jsxs)("span", {
									className: "stops-finder__name",
									children: [e.name || Xo[e.kind], e.offRouteMeters > 30 && /* @__PURE__ */ (0, W.jsxs)("small", { children: [e.offRouteMeters, " m off route"] })]
								})
							]
						}), /* @__PURE__ */ (0, W.jsx)("button", {
							type: "button",
							className: "stops-finder__add",
							disabled: !!f || y,
							"aria-label": `Add ${e.name || Xo[e.kind]} to the route`,
							title: "Add to route as a stop",
							onClick: () => D(e),
							children: "Add"
						})] }, `${e.kind}:${e.latitude},${e.longitude}:${t}`))
					}),
					!C && w.length === 0 && S.places.state === "done" && /* @__PURE__ */ (0, W.jsx)("p", {
						className: "control-hint",
						children: "No stops found near this route."
					})
				] })
			]
		})]
	});
}
//#endregion
//#region web/mapper/main.tsx
var $ = null, cs = null, ls = null, us = !1, ds = (e) => cs?.show(e), fs = (e) => {
	us = e;
}, ps = (e) => {
	let t = ie(Z.document);
	JSON.stringify(t) !== JSON.stringify(e) && Z.execute({
		type: "route.extension.set",
		pluginId: Re,
		value: e
	}, { history: "ignore" });
}, ms = () => $, hs, gs = null, _s = null, vs = null, ys = "loading", bs, xs = /* @__PURE__ */ new Set();
function Ss(e) {
	ys = e;
	for (let e of xs) e();
}
function Cs() {
	let e = window.document.querySelector(".editor-panel")?.getBoundingClientRect();
	if (!k()) return {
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
var ws = new b();
ws.register({
	id: "retki-map",
	mount({ map: e, getDocument: t }) {
		$ = e, hs = d(e, "retki-profile-zoom"), gs && hs.show(gs, "#0f766e");
		let n = Y.crits ? ze(e, Cs) : void 0, r = a(e, (e) => new u({ element: e }));
		cs = r, _s = oe(e, "climbs"), vs = oe(e, "descents");
		let i = !1, o, s;
		X.getAttribute("data-preview-3d-enabled") === "true" && import("./route-flyover-Bb4yjPVE.js").then(({ mountRouteFlyover: n }) => {
			i || (s = n(e, () => N(t())));
		});
		let c = null, l, f = !1, p = (e) => {
			e.originalEvent && (f = !0);
		};
		e.on("movestart", p);
		let m = (t) => {
			let n = t.segments.flatMap((e) => e.geometry.coordinates);
			if (n.length < 2) return;
			let r = new A();
			for (let e of n) r.extend([e.longitude, e.latitude]);
			e.fitBounds(r, {
				padding: Cs(),
				maxZoom: 15,
				duration: 0
			});
		}, h = (t, n = !1) => {
			if (i || !n && t.segments === c) return;
			if (c = t.segments, o?.abort(), o = void 0, !t.segments.length || Ve(t)) {
				Ss("idle");
				return;
			}
			let r = t.segments, a = new AbortController();
			o = a, Ss("loading"), _e(e, t, a.signal).then((e) => {
				i || a.signal.aborted || Z.document.segments !== r || (e ? (Z.execute({
					type: "segments.replace",
					segments: e
				}, { history: "ignore" }), Ss("idle")) : Ss("unavailable"));
			}).catch(() => {
				!i && !a.signal.aborted && Ss("unavailable");
			});
		};
		m(t()), h(Z.document);
		let g = Z.subscribe((e, t) => {
			t.type === "document.replace" && !f && m(e);
		}), _ = () => {
			m(Z.document), h(Z.document, !0);
		};
		bs = _;
		let v = Ce(e, () => Z.document, () => ls);
		return e.scrollZoom.enable(), {
			setDocument(e) {
				clearTimeout(l), l = setTimeout(() => h(Z.document), 180), n?.update(e), s?.update();
			},
			destroy() {
				hs?.destroy(), hs = void 0, clearTimeout(l), n?.destroy(), s?.destroy(), _s?.destroy(), _s = null, vs?.destroy(), vs = null, v(), i = !0, o?.abort(), g(), e.off("movestart", p), bs === _ && (bs = void 0), r.destroy(), cs === r && (cs = null), $ === e && ($ = null);
			}
		};
	}
});
function Ts() {
	let [e, t] = (0, U.useState)(Z.document), n = (0, U.useMemo)(() => ie(e), [e.extensions?.[Re]]), [r, i] = (0, U.useState)(ro), [a, o] = (0, U.useState)(""), [s, c] = (0, U.useState)(!1), [l, u] = (0, U.useState)(eo.publication), [d, f] = (0, U.useState)(ys);
	(0, U.useEffect)(() => {
		let e = () => f(ys);
		return xs.add(e), e(), () => {
			xs.delete(e);
		};
	}, []);
	let [h, g] = (0, U.useState)(""), [_, v] = (0, U.useState)(!1), [y, b] = (0, U.useState)(Ja()), [x, S] = (0, U.useState)(null), [w, T] = (0, U.useState)("");
	(0, U.useEffect)(() => Xa(({ removed: e }) => {
		D(!1), T(e.length === 1 ? `“${e[0]}” was removed because its loop is no longer on the route.` : `${e.length} circuits were removed because their loops are no longer on the route.`);
	}), []), (0, U.useEffect)(() => {
		if (!w) return;
		let e = window.setTimeout(() => T(""), 1e4);
		return () => window.clearTimeout(e);
	}, [w]);
	let [E, D] = (0, U.useState)(!1), k = (0, U.useRef)(Z.document);
	(0, U.useEffect)(() => {
		if (!x || x.kind === "saving" || x.kind === "error" || !E) return;
		let e = window.setTimeout(() => D(!1), 8e3);
		return () => window.clearTimeout(e);
	}, [x, E]), (0, U.useEffect)(() => {
		x?.kind === "success" && e !== k.current && (S(null), D(!1), g("Unsaved changes"));
	}, [e, x]);
	let [M, ee] = (0, U.useState)("outdoors"), [te, ne] = (0, U.useState)(!1), [re, F] = (0, U.useState)(null), [ae, oe] = (0, U.useState)("section"), [se, R] = (0, U.useState)(), [ce, le] = (0, U.useState)(!1), [ue, de] = (0, U.useState)(""), [z, fe] = (0, U.useState)(!1), [pe, he] = (0, U.useState)(null), ge = pe === "climbs", B = pe === "descents", _e = pe === "steepDrops", ve = pe === "sections", [ye, be] = (0, U.useState)(!1), [xe, Se] = (0, U.useState)(!1), [Ce, we] = (0, U.useState)(), Te = j(e), Ee = Ae(e), De = (0, U.useMemo)(() => N(e), [e.segments, e.activeVariantId]), V = (0, U.useMemo)(() => C(De), [De]);
	(0, U.useEffect)(() => {
		_s?.update(V, ye), vs?.update(V, xe);
	}, [
		V,
		ye,
		xe
	]);
	let Oe = P(e), je = (0, U.useRef)(null), H = (0, U.useRef)(null);
	(0, U.useEffect)(() => Z.subscribe(() => t(Z.document)), []), (0, U.useEffect)(() => b(Ja(e)), [e.activeVariantId, e.extensions]), (0, U.useEffect)(() => {
		F(null), fe(!1), le(!1), he(null), we(void 0);
	}, [Oe, e.activeVariantId]), (0, U.useEffect)(() => {
		if (!je.current) return;
		let t = m(je.current, De, !!Ve(e), (e) => {
			us || cs?.show(e);
		}, {
			laps: Te,
			onZoomRange: (e, t) => {
				if (gs = V && e ? L(V, e[0] * V.total, e[1] * V.total) : null, gs ? hs?.show(gs, "#0f766e") : hs?.clear(), t && $ && V) {
					let e = gs ?? L(V, 0, V.total);
					O($, e, {
						padding: Cs(),
						duration: 250
					});
				}
			},
			circuitRepeats: Ee.length > 0,
			circuits: Y.crits ? p(e) : [],
			...z ? { onSelectRange: (e, t) => F([e, t]) } : {},
			onToggleSelection: Y.sections ? Le : void 0,
			onToggleClimbs: () => Pe(ge ? null : "climbs"),
			climbsOpen: ge,
			onToggleMapClimbs: () => be(!ye),
			mapClimbsVisible: ye,
			onToggleSteepDrops: () => Pe(_e ? null : "steepDrops"),
			steepDropsOpen: _e,
			onToggleDescents: () => Pe(B ? null : "descents"),
			descentsOpen: B,
			onToggleMapDescents: () => Se(!xe),
			mapDescentsVisible: xe,
			onManageSections: Y.sections ? Fe : void 0,
			sectionsOpen: ve
		});
		return H.current = t ?? null, ls = H.current, () => {
			t?.destroy(), ls === t && (ls = null), H.current === t && (H.current = null);
		};
	}, [
		De,
		z,
		ge,
		B,
		_e,
		ve,
		ye,
		xe,
		Te,
		Ee,
		e.style.color
	]), (0, U.useEffect)(() => {
		let t = e.sections.find((e) => e.id === Ce), n = t && I(e, t.start), r = t && I(e, t.end);
		ve && n !== void 0 && r !== void 0 ? H.current?.setSelection(n, r) : z || H.current?.clearSelection();
	}, [
		ve,
		Ce,
		e.sections,
		De
	]), (0, U.useEffect)(() => {
		let e = $;
		if (!e) return;
		let t = () => {
			(te || e.getSource("retki-terrain-dem")) && (e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			})), e.easeTo({ pitch: te ? 55 : 0 });
		};
		return e.on("style.load", t), e.getLayer("the-mapper-route") && t(), () => {
			e.off("style.load", t);
		};
	}, [te, M]);
	let Me = "climbs";
	B && (Me = "descents"), _e && (Me = "steepDrops");
	let Ne = ({ assets: e, markerKinds: t }) => ke({
		sectionsVisible: Y.sections,
		fitPadding: Cs,
		accessToken: X.dataset.mapboxToken,
		markerAssets: e,
		markerKinds: t,
		contributions: ws
	});
	function Pe(e) {
		if ((ge || B || _e) && e !== pe && (H.current?.zoomTo(0, 1), $ && De.length > 1)) {
			let e = new A();
			for (let t of De) e.extend([t.lng, t.lat]);
			$.stop(), $.fitBounds(e, {
				padding: Cs(),
				maxZoom: 15,
				duration: 0,
				retainPadding: !1
			});
		}
		fe(!1), le(!1), F(null), he(e);
	}
	function Fe() {
		Y.sections && Pe(ve ? null : "sections");
	}
	function Ie(e) {
		Y.sections && (we(e), Pe("sections"));
	}
	function Le() {
		if (!Y.sections) return;
		if (oe("section"), le(!1), R(void 0), he(null), z) {
			fe(!1), F(null);
			return;
		}
		let t = St(e), n = H.current?.getViewport();
		t > 1 && (fe(!0), F(n && (n[0] > 0 || n[1] < 1) ? n : [0, Math.min(1, 5e3 / t)]));
	}
	function ze(t) {
		if (!Y.crits) return;
		let n = Ee.find((e) => e.id === t), r = n && I(e, n.start), i = n && I(e, n.end);
		he(null), oe("circuit"), R(t), fe(!0), le(!t), de("");
		let a = St(e), o = H.current?.getViewport();
		a > 1 && F(r !== void 0 && i !== void 0 ? [r, i] : o && (o[0] > 0 || o[1] < 1) ? o : [0, Math.min(1, 5e3 / a)]);
	}
	async function Be() {
		if (!_) {
			v(!0), g(""), D(!0), S({
				kind: "saving",
				title: "Saving route…",
				detail: "Saving your route and all variants."
			});
			try {
				let e = await ao(s);
				c(!1), k.current = e.savedDocument, u(eo.publication), S(e.changedDuringSave ? {
					kind: "warning",
					title: "Saved — newer edits need saving",
					detail: "Your earlier changes were saved. Save again to keep the edits made while saving."
				} : {
					kind: "success",
					title: "Route saved",
					detail: "All variants and changes have been saved."
				});
			} catch (e) {
				(e.status === 409 || e.status === 428) && c(!0), S({
					kind: "error",
					title: "Route wasn’t saved",
					detail: e.message || "Please try again. Your edits are still here."
				});
			} finally {
				v(!1);
			}
		}
	}
	let He = x && /* @__PURE__ */ (0, W.jsx)("span", {
		className: `retki-save-icon retki-save-icon--${x.kind}`,
		"aria-hidden": "true",
		children: x.kind === "saving" ? /* @__PURE__ */ (0, W.jsx)("span", { className: "retki-save-spinner" }) : /* @__PURE__ */ (0, W.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: x.kind === "success" ? /* @__PURE__ */ (0, W.jsx)("path", { d: "m5 12 4 4L19 6" }) : /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
				/* @__PURE__ */ (0, W.jsx)("path", { d: "M12 8v5" }),
				/* @__PURE__ */ (0, W.jsx)("path", { d: "M12 17h.01" }),
				/* @__PURE__ */ (0, W.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "10"
				})
			] })
		})
	}), Ue = /* @__PURE__ */ (0, W.jsxs)("header", {
		className: "retki-editor-heading",
		children: [/* @__PURE__ */ (0, W.jsx)("h1", { children: "Route builder" }), /* @__PURE__ */ (0, W.jsxs)("nav", {
			"aria-label": "Route navigation",
			children: [/* @__PURE__ */ (0, W.jsx)("button", {
				type: "button",
				disabled: _,
				onClick: () => {
					try {
						co();
					} catch (e) {
						g(e.message);
					}
				},
				children: "New route"
			}), /* @__PURE__ */ (0, W.jsx)("a", {
				href: Ua,
				children: "Your routes"
			})]
		})]
	}), We = /* @__PURE__ */ (0, W.jsx)(Jo, {
		value: y,
		onChange: (e) => {
			b(e), mo(e), g("Routing preference changed. New and recalculated legs will use it.");
		}
	}), Ge = eo.routeID ? /* @__PURE__ */ (0, W.jsx)(Yo, {
		publication: l,
		publish: oo,
		onChange: u
	}) : /* @__PURE__ */ (0, W.jsx)("button", {
		type: "button",
		className: "retki-share__direct",
		disabled: !0,
		title: "Save the route before sharing",
		children: "Share"
	}), Ke = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		/* @__PURE__ */ (0, W.jsx)("button", {
			type: "button",
			className: "retki-save",
			disabled: _ || !e.segments.length,
			"aria-busy": _,
			onClick: () => void Be(),
			children: _ ? "Saving…" : s ? "Save as a new route" : x?.kind === "success" ? "✓ Saved" : "Save route"
		}),
		x && (x.kind === "error" || x.kind === "warning") && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: `retki-save-result retki-save-result--${x.kind}`,
			children: [He, /* @__PURE__ */ (0, W.jsx)("span", { children: x.title })]
		}),
		!x && h && /* @__PURE__ */ (0, W.jsx)("p", {
			className: "retki-save-status",
			role: "status",
			children: h
		}),
		Ge,
		!Ha && /* @__PURE__ */ (0, W.jsxs)("p", {
			className: "retki-guest-note",
			children: [
				"Guest routes belong to this browser. Clearing cookies loses editing access. ",
				/* @__PURE__ */ (0, W.jsx)("a", {
					href: Ga(),
					onClick: (e) => {
						e.preventDefault(), lo();
					},
					children: "Sign in to keep them"
				}),
				"."
			]
		})
	] }), qe = /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [/* @__PURE__ */ (0, W.jsxs)("label", { children: ["Map", /* @__PURE__ */ (0, W.jsxs)("span", {
		className: "map-theme-select",
		children: [/* @__PURE__ */ (0, W.jsx)("select", {
			"aria-label": "Map theme",
			value: M,
			onChange: (e) => {
				ee(e.target.value), $?.setStyle(me[e.target.value]);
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
		"aria-pressed": te,
		onClick: () => ne(!te),
		children: "3D terrain"
	})] });
	return /* @__PURE__ */ (0, W.jsxs)(W.Fragment, { children: [
		w && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: "retki-save-notice retki-save-result--warning",
			role: "status",
			"aria-atomic": "true",
			children: [
				/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: "Circuit removed" }), /* @__PURE__ */ (0, W.jsx)("p", { children: w })] }),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					className: "retki-notice-action",
					onClick: () => {
						Z.undo(), T("");
					},
					children: "Undo"
				}),
				/* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss",
					onClick: () => T(""),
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
		x && E && /* @__PURE__ */ (0, W.jsxs)("div", {
			className: `retki-save-notice retki-save-result--${x.kind}`,
			role: x.kind === "error" ? "alert" : "status",
			"aria-atomic": "true",
			children: [
				He,
				/* @__PURE__ */ (0, W.jsxs)("div", { children: [/* @__PURE__ */ (0, W.jsx)("strong", { children: x.title }), /* @__PURE__ */ (0, W.jsx)("p", { children: x.detail })] }),
				x.kind !== "saving" && /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					"aria-label": "Dismiss save notification",
					onClick: () => D(!1),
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
		r && /* @__PURE__ */ (0, W.jsx)(bt, {
			stale: no(),
			name: r.name,
			error: a,
			onChoose: (e) => {
				try {
					let t = no();
					io(e), t && e && c(!0), i(void 0), o(""), e && g(t ? "Older local edits restored. Save as a new route to keep both versions." : "Draft restored. Save to create this route.");
				} catch {
					o("This draft could not be restored. Start fresh to open an empty route.");
				}
			}
		}),
		/* @__PURE__ */ (0, W.jsx)("a", {
			className: "retki-editor-close",
			href: Ua,
			"aria-label": "Close route builder",
			children: "×"
		}),
		/* @__PURE__ */ (0, W.jsx)(_o, {
			memeMode: /* @__PURE__ */ (0, W.jsx)(ut, {
				presentation: n,
				onPresentationChange: ps,
				getMap: ms,
				points: De,
				onPoint: ds,
				onPlaying: fs
			}, e.id),
			onPickCircuit: ce ? (t) => {
				let n = dt(e, t);
				n ? (F(n), le(!1), de("")) : de("No complete loop found here. Click where the route enters and leaves the loop. If it doesn’t return there yet, draw one complete lap first.");
			} : void 0,
			onEditSection: Ie,
			onSelectCircuit: ze,
			createRenderer: Ne,
			panelHeader: Ue,
			routingPreferences: We,
			ridePlan: /* @__PURE__ */ (0, W.jsx)(Go, {
				route: e,
				getMap: ms,
				rideType: y,
				api: X.dataset.routesApi || "/api/routes"
			}),
			stopFinder: (t, n) => /* @__PURE__ */ (0, W.jsx)(ss, {
				markersVisible: n,
				planner: t,
				route: e,
				editor: Z,
				api: X.dataset.routesApi || "/api/routes",
				getMap: ms
			}),
			panelActions: Ke,
			mapTools: qe
		}),
		Y.sections && ve && /* @__PURE__ */ (0, W.jsx)(yt, {
			document: e,
			editor: Z,
			selectedId: Ce,
			onSelect: we,
			onAdd: Le,
			onClose: () => he(null)
		}),
		(ge || B || _e) && V && /* @__PURE__ */ (0, W.jsx)(wt, {
			kind: Me,
			analysis: V,
			showRanges: B ? xe : ye,
			onToggleMapRanges: () => B ? Se(!xe) : be(!ye),
			getMap: () => $,
			onClose: () => Pe(null),
			onInspect: (e, t) => {
				H.current?.zoomTo(e / V.total, t / V.total), $ && O($, L(V, e, t), {
					padding: Cs(),
					duration: 0
				});
			}
		}, pe),
		re && (ae === "circuit" ? Y.crits : Y.sections) && /* @__PURE__ */ (0, W.jsx)(Ct, {
			purpose: ae,
			circuitId: se,
			pickingCircuit: ce,
			circuitPickError: ue,
			onPickCircuit: () => {
				le(!0), de("");
			},
			analysis: V,
			document: e,
			editor: Z,
			range: re,
			getMap: () => $,
			onRangeChange: (e, t) => {
				e === null || t === null ? H.current?.clearSelection() : H.current?.setSelection(e, t);
			},
			onClose: () => {
				F(null), fe(!1), le(!1);
			},
			onAdded: () => {
				F(null), fe(!1), le(!1), g(`${ae === "circuit" ? "Circuit updated" : "Section added"}. Undo is available; save when ready.`);
			}
		}, `${ae}:${se || "new"}`),
		e.segments.length > 0 && !Ve(e) && /* @__PURE__ */ (0, W.jsxs)("section", {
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
						"aria-pressed": z,
						onClick: Le,
						children: "Add section"
					}), /* @__PURE__ */ (0, W.jsx)("button", {
						type: "button",
						"aria-label": "Manage sections",
						"aria-pressed": ve,
						onClick: Fe,
						children: "Manage sections"
					})] })
				})]
			}), /* @__PURE__ */ (0, W.jsxs)("div", {
				className: "retki-elevation-status",
				children: [/* @__PURE__ */ (0, W.jsx)("p", {
					role: "status",
					children: d === "loading" ? "Loading terrain elevation…" : "No elevation data is available for this route yet."
				}), d !== "loading" && /* @__PURE__ */ (0, W.jsx)("button", {
					type: "button",
					onClick: () => bs?.(),
					children: "Retry elevation"
				})]
			})]
		}),
		/* @__PURE__ */ (0, W.jsx)("div", {
			ref: je,
			id: "route-elevation-profile",
			className: "elevation-profile retki-elevation",
			hidden: !0,
			role: "region",
			"aria-label": "Route elevation profile"
		})
	] });
}
if (X.dataset.mapboxToken?.trim()) (0, ft.createRoot)(X).render(/* @__PURE__ */ (0, W.jsx)(Ts, {}));
else {
	let e = window.document.createElement("p");
	e.textContent = "The map is unavailable. Please try again later.", X.replaceChildren(e);
	let t = window.document.createElement("a");
	t.href = X.dataset.routesUrl, t.textContent = "Return to routes", X.append(t);
}
//#endregion

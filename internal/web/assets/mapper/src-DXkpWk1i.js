//#region web/mapper/upstream/packages/engine/src/document/variant.ts
function e(e, t) {
	return !t || !e.traversal ? [...e.path?.segments ?? []] : e.traversal.flatMap(({ segmentId: e, direction: n }) => {
		let r = t.segments.find(({ id: t }) => t === e);
		return r ? n === "forward" ? [r] : [{
			...r,
			startWaypointId: r.endWaypointId,
			endWaypointId: r.startWaypointId,
			geometry: {
				type: "LineString",
				coordinates: [...r.geometry.coordinates].reverse()
			},
			...r.elevations ? { elevations: [...r.elevations].reverse() } : {}
		}] : [];
	});
}
function t(t, n) {
	let r = [];
	for (let i of e(t, n)) {
		let e = i.geometry.coordinates;
		if (e.length < 2) continue;
		let t = r.at(-1), n = t?.at(-1), a = e[0];
		t && n && a && n.latitude === a.latitude && n.longitude === a.longitude ? t.push(...e.slice(1)) : r.push([...e]);
	}
	return r.map((e) => ({
		type: "LineString",
		coordinates: e
	}));
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/variant-migration.ts
function n(e) {
	let t = r(e);
	if (!t.variants?.length) return t;
	let n = t.style.gradientAnimation ?? t.variants.find(({ id: e }) => e === t.activeVariantId)?.style?.gradientAnimation ?? { enabled: !1 }, i = t.variants.map((e) => {
		let r = e.style ? {
			width: t.style.width,
			direction: t.style.direction,
			...e.style
		} : { ...t.style };
		return e.style?.color === void 0 && e.color && (r.color = e.color), r.gradientAnimation = { ...n }, {
			...e,
			style: r,
			color: r.color
		};
	}), a = i.find(({ id: e }) => e === t.activeVariantId);
	return {
		...t,
		variants: i,
		style: a?.style ?? t.style
	};
}
function r(t) {
	let n = t.variants ?? [];
	if (n.length === 0 || t.variantNetwork && n.every(({ path: e }) => !e)) return t;
	let r = [...t.variantNetwork?.waypoints ?? []], a = [...t.variantNetwork?.segments ?? []], o = n.map((e) => i(e, r, a)), s = {
		waypoints: r,
		segments: a
	}, c = o.find(({ id: e }) => e === t.activeVariantId), l = {
		...t,
		variants: o,
		variantNetwork: s
	};
	return c ? {
		...l,
		closed: c.closed ?? !1,
		geometryLocked: c.geometryLocked ?? !1,
		waypoints: (c.waypointIds ?? []).flatMap((e) => {
			let t = r.find((t) => t.id === e);
			return t ? [t] : [];
		}),
		segments: e(c, s),
		sections: c.sections ?? [],
		markers: c.markers ?? []
	} : l;
}
function i(e, t, n) {
	if (!e.path) return e;
	let r = /* @__PURE__ */ new Map();
	for (let n of e.path.waypoints) {
		let i = a(n, t, e.id, o);
		r.set(n.id, i), t.some((e) => e.id === i) || t.push({
			...n,
			id: i
		});
	}
	let i = /* @__PURE__ */ new Map();
	for (let t of e.path.segments) {
		let o = {
			...t,
			startWaypointId: r.get(t.startWaypointId) ?? t.startWaypointId,
			endWaypointId: r.get(t.endWaypointId) ?? t.endWaypointId
		}, c = a(o, n, e.id, s);
		i.set(t.id, c), n.some((e) => e.id === c) || n.push({
			...o,
			id: c
		});
	}
	return {
		id: e.id,
		name: e.name,
		...e.style ? { style: e.style } : {},
		...e.sourceVariantId ? { sourceVariantId: e.sourceVariantId } : {},
		...e.color === void 0 ? {} : { color: e.color },
		waypointIds: e.path.waypoints.map(({ id: e }) => r.get(e) ?? e),
		traversal: e.path.segments.map(({ id: e }) => ({
			segmentId: i.get(e) ?? e,
			direction: "forward"
		})),
		closed: e.path.closed,
		geometryLocked: e.path.geometryLocked,
		sections: e.path.sections.map((e) => ({
			...e,
			start: {
				...e.start,
				segmentId: i.get(e.start.segmentId) ?? e.start.segmentId
			},
			end: {
				...e.end,
				segmentId: i.get(e.end.segmentId) ?? e.end.segmentId
			}
		})),
		markers: e.path.markers.map((e) => ({
			...e,
			anchor: {
				...e.anchor,
				segmentId: i.get(e.anchor.segmentId) ?? e.anchor.segmentId
			}
		}))
	};
}
function a(e, t, n, r) {
	let i = t.find(({ id: t }) => t === e.id);
	if (!i || r(i, e)) return e.id;
	let a = `${n}:${e.id}`, o = 2;
	for (; t.some(({ id: e }) => e === a);) a = `${n}:${e.id}:${o++}`;
	return a;
}
function o(e, t) {
	return e.coordinate.latitude === t.coordinate.latitude && e.coordinate.longitude === t.coordinate.longitude && e.name === t.name;
}
function s(e, t) {
	return e.startWaypointId === t.startWaypointId && e.endWaypointId === t.endWaypointId && JSON.stringify(e.geometry) === JSON.stringify(t.geometry);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/error.ts
var c = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "RouteEditorError", this.code = e;
	}
}, l = Symbol.for("immer-nothing"), u = Symbol.for("immer-draftable"), d = Symbol.for("immer-state");
function f(e, ...t) {
	throw Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`);
}
var p = Object, m = p.getPrototypeOf, h = "constructor", g = "prototype", _ = "configurable", v = "enumerable", y = "writable", b = "value", x = (e) => !!e && !!e[d];
function S(e) {
	return e ? ne(e) || D(e) || !!e[u] || !!e[h]?.[u] || O(e) || k(e) : !1;
}
var ee = p[g][h].toString(), te = /* @__PURE__ */ new WeakMap();
function ne(e) {
	if (!e || !A(e)) return !1;
	let t = m(e);
	if (t === null || t === p[g]) return !0;
	let n = p.hasOwnProperty.call(t, h) && t[h];
	if (n === Object) return !0;
	if (!j(n)) return !1;
	let r = te.get(n);
	return r === void 0 && (r = Function.toString.call(n), te.set(n, r)), r === ee;
}
function C(e, t, n = !0) {
	w(e) === 0 ? (n ? Reflect.ownKeys(e) : p.keys(e)).forEach((n) => {
		t(n, e[n], e);
	}) : e.forEach((n, r) => t(r, n, e));
}
function w(e) {
	let t = e[d];
	return t ? t.type_ : D(e) ? 1 : O(e) ? 2 : k(e) ? 3 : 0;
}
var T = (e, t, n = w(e)) => n === 2 ? e.has(t) : p[g].hasOwnProperty.call(e, t), E = (e, t, n = w(e)) => n === 2 ? e.get(t) : e[t], re = (e, t, n, r = w(e)) => {
	r === 2 ? e.set(t, n) : r === 3 ? e.add(n) : e[t] = n;
};
function ie(e, t) {
	return e === t ? e !== 0 || 1 / e == 1 / t : e !== e && t !== t;
}
var D = Array.isArray, O = (e) => e instanceof Map, k = (e) => e instanceof Set, A = (e) => typeof e == "object", j = (e) => typeof e == "function", ae = (e) => typeof e == "boolean";
function oe(e) {
	let t = +e;
	return Number.isInteger(t) && String(t) === e;
}
var se = (e) => A(e) ? e?.[d] : null, M = (e) => e.copy_ || e.base_, ce = (e) => e.modified_ ? e.copy_ : e.base_;
function le(e, t) {
	if (O(e)) return new Map(e);
	if (k(e)) return new Set(e);
	if (D(e)) return Array[g].slice.call(e);
	let n = ne(e);
	if (t === !0 || t === "class_only" && !n) {
		let t = p.getOwnPropertyDescriptors(e);
		delete t[d];
		let n = Reflect.ownKeys(t);
		for (let r = 0; r < n.length; r++) {
			let i = n[r], a = t[i];
			a[y] === !1 && (a[y] = !0, a[_] = !0), (a.get || a.set) && (t[i] = {
				[_]: !0,
				[y]: !0,
				[v]: a[v],
				[b]: e[i]
			});
		}
		return p.create(m(e), t);
	}
	{
		let t = m(e);
		if (t !== null && n) return { ...e };
		let r = p.create(t);
		return p.assign(r, e);
	}
}
function N(e, t = !1) {
	return F(e) || x(e) || !S(e) || (w(e) > 1 && p.defineProperties(e, {
		set: P,
		add: P,
		clear: P,
		delete: P
	}), p.freeze(e), t && C(e, (e, t) => {
		N(t, !0);
	}, !1)), e;
}
function ue() {
	f(2);
}
var P = { [b]: ue };
function F(e) {
	return e === null || !A(e) || p.isFrozen(e);
}
var I = "MapSet", L = "Patches", de = "ArrayMethods", R = {};
function z(e) {
	let t = R[e];
	return t || f(0, e), t;
}
var fe = (e) => !!R[e];
function pe(e, t) {
	R[e] || (R[e] = t);
}
var B, me = () => B, he = (e, t) => ({
	drafts_: [],
	parent_: e,
	immer_: t,
	canAutoFreeze_: !0,
	unfinalizedDrafts_: 0,
	handledSet_: /* @__PURE__ */ new Set(),
	processedForPatches_: /* @__PURE__ */ new Set(),
	mapSetPlugin_: fe(I) ? z(I) : void 0,
	arrayMethodsPlugin_: fe(de) ? z(de) : void 0
});
function ge(e, t) {
	t && (e.patchPlugin_ = z(L), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t);
}
function _e(e) {
	ve(e), e.drafts_.forEach(be), e.drafts_ = null;
}
function ve(e) {
	e === B && (B = e.parent_);
}
var ye = (e) => B = he(B, e);
function be(e) {
	let t = e[d];
	t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0;
}
function xe(e, t) {
	t.unfinalizedDrafts_ = t.drafts_.length;
	let n = t.drafts_[0];
	if (e !== void 0 && e !== n) {
		n[d].modified_ && (_e(t), f(4)), S(e) && (e = Se(t, e));
		let { patchPlugin_: r } = t;
		r && r.generateReplacementPatches_(n[d].base_, e, t);
	} else e = Se(t, n);
	return Ce(t, e, !0), _e(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e === l ? void 0 : e;
}
function Se(e, t) {
	if (F(t)) return t;
	let n = t[d];
	if (!n) return H(t, e.handledSet_, e);
	if (!V(n, e)) return t;
	if (!n.modified_) return n.base_;
	if (!n.finalized_) {
		let { callbacks_: t } = n;
		if (t) for (; t.length > 0;) t.pop()(e);
		Oe(n, e);
	}
	return n.copy_;
}
function Ce(e, t, n = !1) {
	!e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && N(t, n);
}
function we(e) {
	e.finalized_ = !0, e.scope_.unfinalizedDrafts_--;
}
var V = (e, t) => e.scope_ === t, Te = [];
function Ee(e, t, n, r) {
	let i = M(e), a = e.type_;
	if (r !== void 0 && E(i, r, a) === t) {
		re(i, r, n, a);
		return;
	}
	if (!e.draftLocations_) {
		let t = e.draftLocations_ = /* @__PURE__ */ new Map();
		C(i, (e, n) => {
			if (x(n)) {
				let r = t.get(n) || [];
				r.push(e), t.set(n, r);
			}
		});
	}
	let o = e.draftLocations_.get(t) ?? Te;
	for (let e of o) re(i, e, n, a);
}
function De(e, t, n) {
	e.callbacks_.push(function(r) {
		let i = t;
		if (!i || !V(i, r)) return;
		r.mapSetPlugin_?.fixSetContents(i);
		let a = ce(i);
		Ee(e, i.draft_ ?? i, a, n), Oe(i, r);
	});
}
function Oe(e, t) {
	if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (e.assigned_?.size ?? 0) > 0)) {
		let { patchPlugin_: n } = t;
		if (n) {
			let r = n.getPath(e);
			r && n.generatePatches_(e, r, t);
		}
		we(e);
	}
}
function ke(e, t, n) {
	let { scope_: r } = e;
	if (x(n)) {
		let i = n[d];
		V(i, r) && i.callbacks_.push(function() {
			Ie(e), Ee(e, n, ce(i), t);
		});
	} else S(n) && e.callbacks_.push(function() {
		let i = M(e);
		e.type_ === 3 ? i.has(n) && H(n, r.handledSet_, r) : E(i, t, e.type_) === n && r.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && H(E(e.copy_, t, e.type_), r.handledSet_, r);
	});
}
function H(e, t, n) {
	return !n.immer_.autoFreeze_ && n.unfinalizedDrafts_ < 1 || x(e) || t.has(e) || !S(e) || F(e) || (t.add(e), C(e, (r, i) => {
		if (x(i)) {
			let t = i[d];
			V(t, n) && (re(e, r, ce(t), e.type_), we(t));
		} else S(i) && H(i, t, n);
	})), e;
}
function Ae(e, t) {
	let n = D(e), r = {
		type_: +!!n,
		scope_: t ? t.scope_ : me(),
		modified_: !1,
		finalized_: !1,
		assigned_: void 0,
		parent_: t,
		base_: e,
		draft_: null,
		copy_: null,
		revoke_: null,
		isManual_: !1,
		callbacks_: void 0
	}, i = r, a = U;
	n && (i = [r], a = W);
	let { revoke: o, proxy: s } = Proxy.revocable(i, a);
	return r.draft_ = s, r.revoke_ = o, [s, r];
}
var U = {
	get(e, t) {
		if (t === d) return e;
		let n = e.scope_.arrayMethodsPlugin_, r = e.type_ === 1 && typeof t == "string";
		if (r && n?.isArrayOperationMethod(t)) return n.createMethodInterceptor(e, t);
		let i = M(e);
		if (!T(i, t, e.type_)) return Ne(e, i, t);
		let a = i[t];
		if (e.finalized_ || !S(a) || r && e.operationMethod && n?.isMutatingArrayMethod(e.operationMethod) && oe(t)) return a;
		if (a === je(e.base_, t) || Me(e, t, a)) {
			Ie(e);
			let n = e.type_ === 1 ? +t : t, r = Re(e.scope_, a, e, n);
			return e.copy_[n] = r;
		}
		return a;
	},
	has(e, t) {
		return t in M(e);
	},
	ownKeys(e) {
		return Reflect.ownKeys(M(e));
	},
	set(e, t, n) {
		let r = Pe(M(e), t);
		if (r?.set) return r.set.call(e.draft_, n), !0;
		if (!e.modified_) {
			let r = je(M(e), t), i = r?.[d];
			if (i && i.base_ === n) return e.copy_[t] = n, e.assigned_.set(t, !1), !0;
			if (ie(n, r) && (n !== void 0 || T(e.base_, t, e.type_))) return !0;
			Ie(e), Fe(e);
		}
		return e.copy_[t] === n && (n !== void 0 || T(e.copy_, t, e.type_)) || Number.isNaN(n) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = n, e.assigned_.set(t, !0), ke(e, t, n)), !0;
	},
	deleteProperty(e, t) {
		return Ie(e), je(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), Fe(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = M(e), r = Reflect.getOwnPropertyDescriptor(n, t);
		return r && {
			[y]: !0,
			[_]: e.type_ !== 1 || t !== "length",
			[v]: r[v],
			[b]: n[t]
		};
	},
	defineProperty() {
		f(11);
	},
	getPrototypeOf(e) {
		return m(e.base_);
	},
	setPrototypeOf() {
		f(12);
	}
}, W = {};
for (let e in U) {
	let t = U[e];
	W[e] = function() {
		let e = arguments;
		return e[0] = e[0][0], t.apply(this, e);
	};
}
W.deleteProperty = function(e, t) {
	return W.set.call(this, e, t, void 0);
}, W.set = function(e, t, n) {
	return U.set.call(this, e[0], t, n, e[0]);
};
function je(e, t) {
	let n = e[d];
	return (n ? M(n) : e)[t];
}
function Me(e, t, n) {
	return e.type_ !== 1 || !e.allIndicesReassigned_ || e.assigned_?.get(t) || !S(n) || n[d] ? !1 : e.baseRefs_.has(n);
}
function Ne(e, t, n) {
	let r = Pe(t, n);
	return r ? b in r ? r[b] : r.get?.call(e.draft_) : void 0;
}
function Pe(e, t) {
	if (!(t in e)) return;
	let n = m(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptor(n, t);
		if (e) return e;
		n = m(n);
	}
}
function Fe(e) {
	e.modified_ || (e.modified_ = !0, e.parent_ && Fe(e.parent_));
}
function Ie(e) {
	e.copy_ ||= (e.assigned_ = /* @__PURE__ */ new Map(), le(e.base_, e.scope_.immer_.useStrictShallowCopy_));
}
var Le = class {
	constructor(e) {
		this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (e, t, n) => {
			if (j(e) && !j(t)) {
				let n = t;
				t = e;
				let r = this;
				return function(e = n, ...i) {
					return r.produce(e, (e) => t.call(this, e, ...i));
				};
			}
			j(t) || f(6), n !== void 0 && !j(n) && f(7);
			let r;
			if (S(e)) {
				let i = ye(this), a = Re(i, e, void 0), o = !0;
				try {
					r = t(a), o = !1;
				} finally {
					o ? _e(i) : ve(i);
				}
				return ge(i, n), xe(r, i);
			}
			if (!e || !A(e)) {
				if (r = t(e), r === void 0 && (r = e), r === l && (r = void 0), this.autoFreeze_ && N(r, !0), n) {
					let t = [], i = [];
					z(L).generateReplacementPatches_(e, r, {
						patches_: t,
						inversePatches_: i
					}), n(t, i);
				}
				return r;
			}
			f(1, e);
		}, this.produceWithPatches = (e, t) => {
			if (j(e)) return (t, ...n) => this.produceWithPatches(t, (t) => e(t, ...n));
			let n, r;
			return [
				this.produce(e, t, (e, t) => {
					n = e, r = t;
				}),
				n,
				r
			];
		}, ae(e?.autoFreeze) && this.setAutoFreeze(e.autoFreeze), ae(e?.useStrictShallowCopy) && this.setUseStrictShallowCopy(e.useStrictShallowCopy), ae(e?.useStrictIteration) && this.setUseStrictIteration(e.useStrictIteration);
	}
	createDraft(e) {
		S(e) || f(8), x(e) && (e = ze(e));
		let t = ye(this), n = Re(t, e, void 0);
		return n[d].isManual_ = !0, ve(t), n;
	}
	finishDraft(e, t) {
		let n = e && e[d];
		(!n || !n.isManual_) && f(9);
		let { scope_: r } = n;
		return ge(r, t), xe(void 0, r);
	}
	setAutoFreeze(e) {
		this.autoFreeze_ = e;
	}
	setUseStrictShallowCopy(e) {
		this.useStrictShallowCopy_ = e;
	}
	setUseStrictIteration(e) {
		this.useStrictIteration_ = e;
	}
	shouldUseStrictIteration() {
		return this.useStrictIteration_;
	}
	applyPatches(e, t) {
		let n;
		for (n = t.length - 1; n >= 0; n--) {
			let r = t[n];
			if (r.path.length === 0 && r.op === "replace") {
				e = r.value;
				break;
			}
		}
		n > -1 && (t = t.slice(n + 1));
		let r = z(L).applyPatches_;
		return x(e) ? r(e, t) : this.produce(e, (e) => r(e, t));
	}
};
function Re(e, t, n, r) {
	let [i, a] = O(t) ? z(I).proxyMap_(t, n) : k(t) ? z(I).proxySet_(t, n) : Ae(t, n);
	return (n?.scope_ ?? me()).drafts_.push(i), a.callbacks_ = n?.callbacks_ ?? [], a.key_ = r, n && r !== void 0 ? De(n, a, r) : a.callbacks_.push(function(e) {
		e.mapSetPlugin_?.fixSetContents(a);
		let { patchPlugin_: t } = e;
		a.modified_ && t && t.generatePatches_(a, [], e);
	}), i;
}
function ze(e) {
	return x(e) || f(10, e), Be(e);
}
function Be(e) {
	if (!S(e) || F(e)) return e;
	let t = e[d], n, r = !0;
	if (t) {
		if (!t.modified_) return t.base_;
		t.finalized_ = !0, n = le(e, t.scope_.immer_.useStrictShallowCopy_), r = t.scope_.immer_.shouldUseStrictIteration();
	} else n = le(e, !0);
	return C(n, (e, t) => {
		re(n, e, Be(t));
	}, r), t && (t.finalized_ = !1), n;
}
function Ve() {
	function e(n, r = []) {
		if (n.key_ !== void 0) {
			let e = n.parent_.copy_ ?? n.parent_.base_, t = se(E(e, n.key_)), i = E(e, n.key_);
			if (i === void 0 || i !== n.draft_ && i !== n.base_ && i !== n.copy_ || t != null && t.base_ !== n.base_) return null;
			let a = n.parent_.type_ === 3, o;
			if (a) {
				let e = n.parent_;
				o = Array.from(e.drafts_.keys()).indexOf(n.key_);
			} else o = n.key_;
			if (!(a && e.size > o || T(e, o))) return null;
			r.push(o);
		}
		if (n.parent_) return e(n.parent_, r);
		r.reverse();
		try {
			t(n.copy_, r);
		} catch {
			return null;
		}
		return r;
	}
	function t(e, t) {
		let n = e;
		for (let e = 0; e < t.length - 1; e++) {
			let r = t[e];
			if (n = E(n, r), !A(n) || n === null) throw Error(`Cannot resolve path at '${t.join("/")}'`);
		}
		return n;
	}
	let n = "replace", r = "remove";
	function i(e, t, n) {
		if (e.scope_.processedForPatches_.has(e)) return;
		e.scope_.processedForPatches_.add(e);
		let { patches_: r, inversePatches_: i } = n;
		switch (e.type_) {
			case 0:
			case 2: return o(e, t, r, i);
			case 1: return a(e, t, r, i);
			case 3: return s(e, t, r, i);
		}
	}
	function a(e, t, i, a) {
		let { base_: o, assigned_: s } = e, c = e.copy_;
		c.length < o.length && ([o, c] = [c, o], [i, a] = [a, i]);
		let l = e.allIndicesReassigned_ === !0;
		for (let e = 0; e < o.length; e++) {
			let r = c[e], u = o[e];
			if ((l || s?.get(e.toString())) && r !== u) {
				let o = r?.[d];
				if (o && o.modified_) continue;
				let s = t.concat([e]);
				i.push({
					op: n,
					path: s,
					value: v(r)
				}), a.push({
					op: n,
					path: s,
					value: v(u)
				});
			}
		}
		for (let e = o.length; e < c.length; e++) {
			let n = t.concat([e]);
			i.push({
				op: "add",
				path: n,
				value: v(c[e])
			});
		}
		for (let e = c.length - 1; o.length <= e; --e) {
			let n = t.concat([e]);
			a.push({
				op: r,
				path: n
			});
		}
	}
	function o(e, t, i, a) {
		let { base_: o, copy_: s, type_: c } = e;
		C(e.assigned_, (e, l) => {
			let u = E(o, e, c), d = E(s, e, c), f = l ? T(o, e) ? n : "add" : r;
			if (u === d && f === n) return;
			let p = t.concat(e);
			i.push(f === r ? {
				op: f,
				path: p
			} : {
				op: f,
				path: p,
				value: v(d)
			}), a.push(f === "add" ? {
				op: r,
				path: p
			} : f === r ? {
				op: "add",
				path: p,
				value: v(u)
			} : {
				op: n,
				path: p,
				value: v(u)
			});
		});
	}
	function s(e, t, n, i) {
		let { base_: a, copy_: o } = e, s = 0;
		a.forEach((e) => {
			if (!o.has(e)) {
				let a = t.concat([s]);
				n.push({
					op: r,
					path: a,
					value: e
				}), i.unshift({
					op: "add",
					path: a,
					value: e
				});
			}
			s++;
		}), s = 0, o.forEach((e) => {
			if (!a.has(e)) {
				let a = t.concat([s]);
				n.push({
					op: "add",
					path: a,
					value: e
				}), i.unshift({
					op: r,
					path: a,
					value: e
				});
			}
			s++;
		});
	}
	function c(e, t, r) {
		let { patches_: i, inversePatches_: a } = r;
		i.push({
			op: n,
			path: [],
			value: t === l ? void 0 : t
		}), a.push({
			op: n,
			path: [],
			value: e
		});
	}
	function p(e, t) {
		return t.forEach((t) => {
			let { path: i, op: a } = t, o = e;
			for (let e = 0; e < i.length - 1; e++) {
				let t = w(o), n = i[e];
				typeof n != "string" && typeof n != "number" && (n = "" + n), (t === 0 || t === 1) && (n === "__proto__" || n === h) && f(19), j(o) && n === g && f(19), o = E(o, n), (o === null || !A(o)) && f(18, i.join("/"));
			}
			let s = w(o), c = _(t.value), l = i[i.length - 1];
			switch (a) {
				case n: switch (s) {
					case 2: return o.set(l, c);
					case 3: f(16);
					default: return o[l] = c;
				}
				case "add": switch (s) {
					case 1: return l === "-" ? o.push(c) : o.splice(l, 0, c);
					case 2: return o.set(l, c);
					case 3: return o.add(c);
					default: return o[l] = c;
				}
				case r: switch (s) {
					case 1: return o.splice(l, 1);
					case 2: return o.delete(l);
					case 3: return o.delete(t.value);
					default: return delete o[l];
				}
				default: f(17, a);
			}
		}), e;
	}
	function _(e) {
		if (!S(e)) return e;
		if (D(e)) return e.map(_);
		if (O(e)) return new Map(Array.from(e.entries()).map(([e, t]) => [e, _(t)]));
		if (k(e)) return new Set(Array.from(e).map(_));
		let t = Object.create(m(e));
		for (let n in e) t[n] = _(e[n]);
		return T(e, u) && (t[u] = e[u]), t;
	}
	function v(e) {
		return x(e) ? _(e) : e;
	}
	pe(L, {
		applyPatches_: p,
		generatePatches_: i,
		generateReplacementPatches_: c,
		getPath: e
	});
}
globalThis.Iterator?.from;
var G = new Le();
G.produce;
var He = /* @__PURE__ */ G.produceWithPatches.bind(G), Ue = /* @__PURE__ */ G.applyPatches.bind(G), K = (e) => e;
//#endregion
//#region web/mapper/upstream/packages/engine/src/history/patch-history.ts
Ve();
var We = class {
	#e = [];
	#t = [];
	get canUndo() {
		return this.#e.length > 0;
	}
	get canRedo() {
		return this.#t.length > 0;
	}
	clear() {
		this.#e.length = 0, this.#t.length = 0;
	}
	record(e, t, n, r) {
		if (e.length === 0) return;
		let i = this.#e.at(-1);
		n && i?.group === n ? this.#e[this.#e.length - 1] = {
			group: n,
			...(i.before ?? r) === void 0 ? {} : { before: i.before ?? r },
			patches: [...i.patches, ...e],
			inversePatches: [...t, ...i.inversePatches]
		} : (this.#e.push({
			patches: e,
			inversePatches: t,
			...n ? { group: n } : {},
			...r === void 0 ? {} : { before: r }
		}), this.#e.length > 100 && this.#e.shift()), this.#t.length = 0;
	}
	undo(e) {
		let t = this.#e.pop();
		return t ? (this.#t.push(t.before === void 0 ? t : {
			...t,
			after: e
		}), t.before ?? Ue(e, t.inversePatches)) : e;
	}
	redo(e) {
		let t = this.#t.pop();
		return t ? (this.#e.push(t), t.after ?? Ue(e, t.patches)) : e;
	}
}, Ge = 6371008.8;
function Ke(e) {
	return e.segments.reduce((e, t) => e + (t.distanceMeters ?? q(t.geometry)), 0);
}
function qe(e) {
	let t = Je(e);
	if (t) return t.slice(1).reduce((e, n, r) => {
		let i = n - (t[r] ?? n);
		return i >= 0 ? {
			...e,
			gainMeters: e.gainMeters + i
		} : {
			...e,
			lossMeters: e.lossMeters - i
		};
	}, {
		gainMeters: 0,
		lossMeters: 0
	});
}
function Je(e) {
	if (e.segments.length === 0) return;
	let t = [];
	for (let [n, r] of e.segments.entries()) {
		if (!r.elevations || r.elevations.length !== r.geometry.coordinates.length) return;
		t.push(...r.elevations.slice(n === 0 ? 0 : 1));
	}
	return t.length > 0 ? t : void 0;
}
function q(e) {
	return e.coordinates.slice(1).reduce((t, n, r) => {
		let i = e.coordinates[r];
		return i ? t + Ye(i, n) : t;
	}, 0);
}
function Ye(e, t) {
	let n = Xe(t.latitude - e.latitude), r = Xe(t.longitude - e.longitude), i = Xe(e.latitude), a = Xe(t.latitude), o = Math.sin(n / 2) ** 2 + Math.cos(i) * Math.cos(a) * Math.sin(r / 2) ** 2;
	return 2 * Ge * Math.asin(Math.sqrt(o));
}
function Xe(e) {
	return e * Math.PI / 180;
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/line-position.ts
function Ze(e, t) {
	let n = tt(e), r = at(n);
	if (r === 0) return 0;
	let i = 0, a = {
		distanceSquared: Infinity,
		offset: 0
	};
	for (let o = 0; o < e.coordinates.length - 1; o += 1) {
		let s = e.coordinates[o], c = e.coordinates[o + 1], l = n[o] ?? 0;
		if (!s || !c) continue;
		let u = nt(t, s, c);
		u.distanceSquared < a.distanceSquared && (a = {
			distanceSquared: u.distanceSquared,
			offset: (i + l * u.ratio) / r
		}), i += l;
	}
	return a.offset;
}
function Qe(e, t, n) {
	let r = it(Math.min(t, n)), i = it(Math.max(t, n)), a = tt(e), o = at(a);
	if (o === 0) return {
		type: "LineString",
		coordinates: []
	};
	let s = [et(e, a, o, r)], c = 0;
	for (let t = 1; t < e.coordinates.length - 1; t += 1) {
		c += a[t - 1] ?? 0;
		let n = c / o, l = e.coordinates[t];
		l && n > r && n < i && s.push(l);
	}
	return s.push(et(e, a, o, i)), {
		type: "LineString",
		coordinates: s
	};
}
function $e(e, t) {
	let n = e.coordinates[0];
	if (!n) return;
	let r = tt(e), i = at(r);
	return i === 0 ? n : et(e, r, i, it(t));
}
function et(e, t, n, r) {
	let i = n * r, a = 0;
	for (let n = 0; n < t.length; n += 1) {
		let r = t[n] ?? 0, o = e.coordinates[n], s = e.coordinates[n + 1];
		if (o && s && a + r >= i) return rt(o, s, r === 0 ? 0 : (i - a) / r);
		a += r;
	}
	return e.coordinates.at(-1) ?? {
		longitude: 0,
		latitude: 0
	};
}
function tt(e) {
	return e.coordinates.slice(1).map((t, n) => Ye(e.coordinates[n] ?? t, t));
}
function nt(e, t, n) {
	let r = Math.cos(e.latitude * Math.PI / 180), i = (e.longitude - t.longitude) * r, a = e.latitude - t.latitude, o = (n.longitude - t.longitude) * r, s = n.latitude - t.latitude, c = o * o + s * s, l = c === 0 ? 0 : it((i * o + a * s) / c);
	return {
		ratio: l,
		distanceSquared: (i - o * l) ** 2 + (a - s * l) ** 2
	};
}
function rt(e, t, n) {
	return {
		longitude: e.longitude + (t.longitude - e.longitude) * n,
		latitude: e.latitude + (t.latitude - e.latitude) * n
	};
}
function it(e) {
	return Math.max(0, Math.min(1, e));
}
function at(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/variant-branch-assignment.ts
function ot(e, t, n) {
	let r = ct(e, t);
	if (r.branchAssignments?.some((e) => e.branchId === n)) return !1;
	let i = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!i) throw lt(`Branch ${n} was not found.`);
	let a = r.waypointIds ?? [], o = r.traversal ?? [], s = a.indexOf(i.startWaypointId), c = a.indexOf(i.endWaypointId);
	if (s === -1 || c <= s || c > o.length) throw lt("This branch does not connect to the selected variant.");
	let l = o.slice(s, c), u = new Set(l.map(({ segmentId: e }) => e)), d = (r.sections ?? []).filter(({ start: e, end: t }) => u.has(e.segmentId) || u.has(t.segmentId)), f = (r.markers ?? []).filter(({ anchor: e }) => u.has(e.segmentId));
	return r.waypointIds = [
		...a.slice(0, s),
		...i.waypointIds,
		...a.slice(c + 1)
	], r.traversal = [
		...o.slice(0, s),
		...i.traversal,
		...o.slice(c)
	], r.sections = (r.sections ?? []).filter((e) => !d.includes(e)), r.markers = (r.markers ?? []).filter((e) => !f.includes(e)), r.branchAssignments = [...r.branchAssignments ?? [], {
		branchId: i.id,
		replacedWaypointIds: a.slice(s, c + 1),
		replacedTraversal: l,
		replacedSections: d,
		replacedMarkers: f
	}], !0;
}
function st(e, t, n) {
	let r = ct(e, t), i = r.branchAssignments ?? [], a = i.findIndex((e) => e.branchId === n);
	if (a === -1) return !1;
	let o = i[a], s = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!s) throw lt(`Branch ${n} was not found.`);
	let c = r.waypointIds ?? [], l = r.traversal ?? [], u = c.indexOf(s.startWaypointId), d = c.indexOf(s.endWaypointId), f = l.slice(u, d);
	if (u === -1 || d <= u || f.length !== s.traversal.length || f.some(({ segmentId: e }, t) => e !== s.traversal[t]?.segmentId)) throw lt("Remove the newer branch choice first.");
	return r.waypointIds = [
		...c.slice(0, u),
		...o.replacedWaypointIds,
		...c.slice(d + 1)
	], r.traversal = [
		...l.slice(0, u),
		...o.replacedTraversal,
		...l.slice(d)
	], r.sections = [...r.sections ?? [], ...o.replacedSections], r.markers = [...r.markers ?? [], ...o.replacedMarkers], r.branchAssignments = i.filter((e, t) => t !== a), !0;
}
function ct(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new c("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function lt(e) {
	return new c("invalid_variant_branch", e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/apply-command.ts
var ut = 10;
function dt(e, t, n) {
	ft(t) && pt(e, n);
	let r = mt(e, t, n);
	return r && (Et(e), e.updatedAt = n.now()), r;
}
function ft(e) {
	return e.type === "waypoint.move" || e.type === "waypoint.insert" || e.type === "segments.replace";
}
function pt(e, t) {
	let n = e.variants?.find(({ id: t }) => t === e.activeVariantId), r = e.variantNetwork, i = e.variants?.filter(({ id: t }) => t !== e.activeVariantId) ?? [];
	if (!n || !r || i.length === 0) return;
	let a = new Set(n.waypointIds ?? []), o = new Set(n.traversal?.map(({ segmentId: e }) => e)), s = new Set(i.flatMap(({ waypointIds: e }) => e ?? [])), c = new Set(i.flatMap(({ traversal: e }) => e?.map(({ segmentId: e }) => e) ?? []));
	if (!([...s].some((e) => a.has(e)) || [...c].some((e) => o.has(e)))) return;
	let l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
	for (let e of s) l.set(e, t.createId());
	for (let e of c) u.set(e, t.createId());
	let d = r.waypoints.flatMap((e) => {
		let t = l.get(e.id);
		return t ? [{
			...e,
			id: t
		}] : [];
	}), f = r.segments.flatMap((e) => {
		let t = u.get(e.id);
		return t ? [{
			...e,
			id: t,
			startWaypointId: l.get(e.startWaypointId) ?? e.startWaypointId,
			endWaypointId: l.get(e.endWaypointId) ?? e.endWaypointId
		}] : [];
	});
	r.waypoints.push(...K(d)), r.segments.push(...K(f));
	for (let e of i) e.waypointIds = e.waypointIds?.map((e) => l.get(e) ?? e), e.traversal = e.traversal?.map((e) => ({
		...e,
		segmentId: u.get(e.segmentId) ?? e.segmentId
	})), e.sections = e.sections?.map((e) => ({
		...e,
		start: {
			...e.start,
			segmentId: u.get(e.start.segmentId) ?? e.start.segmentId
		},
		end: {
			...e.end,
			segmentId: u.get(e.end.segmentId) ?? e.end.segmentId
		}
	})), e.markers = e.markers?.map((e) => ({
		...e,
		anchor: {
			...e.anchor,
			segmentId: u.get(e.anchor.segmentId) ?? e.anchor.segmentId
		}
	}));
}
function mt(e, t, n) {
	switch (t.type) {
		case "route.rename": return Mt(e, t);
		case "route.style.update": return Nt(e, t);
		case "route.labels.update": return Ft(e, t);
		case "route.extension.set": return ht(e, t);
		case "route.reverse": return It(e);
		case "route.closeLoop": return Lt(e);
		case "route.openLoop": return Rt(e);
		case "route.clear": return zt(e);
		case "route.geometryLock": return Bt(e, t);
		case "variant.add": return gt(e, t, n);
		case "variant.update": return _t(e, t);
		case "variant.select": return vt(e, t);
		case "variant.remove": return bt(e, t);
		case "variant.branch.add": return xt(e, t, n);
		case "variant.branch.assign": return St(e, t);
		case "variant.branch.unassign": return Ct(e, t);
		case "waypoint.add": return Vt(e, t, n);
		case "waypoint.insert": return Ht(e, t, n);
		case "waypoint.move": return Kt(e, t);
		case "waypoint.remove": return qt(e, t);
		case "waypoint.reorder": return Jt(e, t);
		case "annotationType.add": return Yt(e, t, n);
		case "annotationType.update": return Xt(e, t);
		case "annotationType.remove": return Zt(e, t);
		case "marker.add": return Qt(e, t, n);
		case "marker.update": return $t(e, t);
		case "marker.variants.set": return en(e, t);
		case "marker.remove": return tn(e, t);
		case "section.add": return cn(e, t, n);
		case "section.addRange": return ln(e, t, n);
		case "section.update": return pn(e, t);
		case "section.variants.set": return gn(e, t);
		case "section.remove": return _n(e, t);
		case "segments.replace": return jt(e, t);
		default: return Cn(t);
	}
}
function ht(e, t) {
	let n = t.pluginId.trim(), r = e;
	if (!n) throw new c("invalid_plugin_id", "A route extension needs a plugin id.");
	return t.value === null ? r.extensions?.[n] !== void 0 && (delete r.extensions[n], Object.keys(r.extensions).length === 0 && delete r.extensions, !0) : (r.extensions ??= {}, r.extensions[n] = t.value, !0);
}
function gt(e, t, n) {
	let r = t.name.trim();
	if (!r) throw new c("invalid_variant_name", "Variant name cannot be empty.");
	e.variants ??= [], Dt(e);
	let i = e.activeVariantId, a = n.createId();
	return e.variants.push({
		id: a,
		name: r,
		...i === void 0 ? {} : { sourceVariantId: i },
		...Tt(e),
		style: {
			...e.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? e.style.color
	}), e.activeVariantId = a, e.style = { ...e.variants.at(-1).style }, !0;
}
function _t(e, t) {
	let n = J(e, t.variantId), r = !1;
	if (t.name !== void 0) {
		let e = t.name.trim();
		if (!e) throw new c("invalid_variant_name", "Variant name cannot be empty.");
		n.name !== e && (n.name = e, r = !0);
	}
	return t.color === null && n.color !== void 0 && (delete n.color, n.style && delete n.style.color, r = !0), typeof t.color == "string" && n.color !== t.color && (n.color = t.color, n.style ??= {}, n.style.color = t.color, r = !0), t.style?.gradientAnimation && Pt(e, t.style.gradientAnimation), t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, K(t.style)), typeof t.style.color == "string" && (n.color = t.style.color), r = !0), r && e.activeVariantId === n.id && (e.style = { ...n.style }, n.color && (e.style.color = n.color)), r;
}
function vt(e, t) {
	if (e.activeVariantId === t.variantId) return !1;
	let n = J(e, t.variantId);
	return yt(e, n), e.activeVariantId = n.id, Y(e, n), !0;
}
function yt(e, t) {
	for (let n of t.sections ?? []) {
		let r = e.sections.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Q(e, t, r.start), a = Q(e, t, r.end);
		if (!i || !a) continue;
		let o = xn(t, i, a);
		n.start = K(o[0]), n.end = K(o[1]);
	}
	for (let n of t.markers ?? []) {
		let r = e.markers.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Q(e, t, r.anchor);
		i && (n.anchor = K(i));
	}
}
function bt(e, t) {
	let n = e.variants ?? [], r = n.findIndex(({ id: e }) => e === t.variantId);
	r === -1 && J(e, t.variantId), n.splice(r, 1);
	for (let e of n) e.sourceVariantId === t.variantId && delete e.sourceVariantId;
	if (e.activeVariantId !== t.variantId) return Ot(e), !0;
	let i = n[Math.min(r, n.length - 1)];
	return i ? (e.activeVariantId = i.id, Y(e, i)) : delete e.activeVariantId, Ot(e), !0;
}
function xt(e, t, n) {
	let r = J(e, t.sourceVariantId), i = t.name.trim();
	if (!i) throw wt("A branch variant needs a name.");
	let a = r.waypointIds ?? [], o = a.indexOf(t.startWaypointId), s = a.indexOf(t.endWaypointId);
	if (o === -1 || s <= o) throw wt("The branch must rejoin at a later waypoint.");
	if (t.legs.length !== t.via.length + 1) throw wt("The routed branch does not match its shaping points.");
	let c = Dt(e), l = n.createId(), u = t.via.map((e) => ({
		id: n.createId(),
		coordinate: e
	}));
	c.waypoints.push(...K(u));
	let d = [
		t.startWaypointId,
		...u.map(({ id: e }) => e),
		t.endWaypointId
	], f = t.legs.map((e, r) => ({
		id: n.createId(),
		startWaypointId: d[r],
		endWaypointId: d[r + 1],
		geometry: e.geometry,
		source: {
			providerId: t.providerId,
			...t.profileId ? { profileId: t.profileId } : {}
		},
		...e.distanceMeters === void 0 ? {} : { distanceMeters: e.distanceMeters },
		...e.durationSeconds === void 0 ? {} : { durationSeconds: e.durationSeconds },
		...e.elevations === void 0 ? {} : { elevations: e.elevations }
	}));
	c.segments.push(...K(f));
	let p = r.traversal ?? [];
	if (s > p.length) throw wt("The source variant has an incomplete traversal.");
	let m = [
		...p.slice(0, o),
		...f.map(({ id: e }) => ({
			segmentId: e,
			direction: "forward"
		})),
		...p.slice(s)
	], h = f.map(({ id: e }) => ({
		segmentId: e,
		direction: "forward"
	})), g = new Set(m.map(({ segmentId: e }) => e)), _ = (r.sections ?? []).filter(({ start: e, end: t }) => g.has(e.segmentId) && g.has(t.segmentId)), v = (r.markers ?? []).filter(({ anchor: e }) => g.has(e.segmentId));
	c.branches ??= [], c.branches.push(K({
		id: l,
		name: i,
		startWaypointId: t.startWaypointId,
		endWaypointId: t.endWaypointId,
		waypointIds: d,
		traversal: h
	}));
	let y = (r.branchAssignments ?? []).filter(({ branchId: e }) => (c.branches?.find(({ id: t }) => t === e))?.traversal.every(({ segmentId: e }) => g.has(e))), b = {
		id: l,
		name: i,
		sourceVariantId: r.id,
		style: {
			...r.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? r.style?.color ?? r.color,
		waypointIds: [
			...a.slice(0, o + 1),
			...u.map(({ id: e }) => e),
			...a.slice(s)
		],
		traversal: m,
		closed: r.closed ?? !1,
		geometryLocked: !1,
		sections: _,
		markers: v,
		branchAssignments: [...y, {
			branchId: l,
			replacedWaypointIds: a.slice(o, s + 1),
			replacedTraversal: p.slice(o, s),
			replacedSections: (r.sections ?? []).filter((e) => !_.includes(e)),
			replacedMarkers: (r.markers ?? []).filter((e) => !v.includes(e))
		}]
	};
	return e.variants ??= [], e.variants.push(K(b)), e.activeVariantId = l, Y(e, K(b)), !0;
}
function St(e, t) {
	let n = ot(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Y(e, J(e, t.variantId)), n;
}
function Ct(e, t) {
	let n = st(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && Y(e, J(e, t.variantId)), n;
}
function wt(e) {
	return new c("invalid_variant_branch", e);
}
function J(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new c("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function Tt(e) {
	return {
		style: { ...e.style },
		color: e.style.color,
		closed: e.closed,
		geometryLocked: e.geometryLocked,
		waypointIds: e.waypoints.map(({ id: e }) => e),
		traversal: e.segments.map(({ id: e }) => ({
			segmentId: e,
			direction: "forward"
		})),
		sections: e.sections,
		markers: e.markers
	};
}
function Y(e, t) {
	let n = Dt(e), r = e.style.gradientAnimation;
	e.style = {
		...t.style,
		gradientAnimation: r
	}, t.color && !e.style.color && (e.style.color = t.color), e.closed = t.closed ?? !1, e.geometryLocked = t.geometryLocked ?? !1, e.waypoints = K((t.waypointIds ?? []).flatMap((e) => {
		let t = n.waypoints.find((t) => t.id === e);
		return t ? [t] : [];
	})), e.segments = K((t.traversal ?? []).flatMap(({ segmentId: e, direction: t }) => {
		let r = n.segments.find(({ id: t }) => t === e);
		return r ? [t === "forward" ? r : At(r)] : [];
	})), e.sections = K(t.sections ?? []), e.markers = K(t.markers ?? []);
}
function Et(e) {
	let t = e.variants?.find(({ id: t }) => t === e.activeVariantId);
	if (!t) return;
	let n = Dt(e), r = new Map(t.traversal?.map(({ segmentId: e, direction: t }) => [e, t]));
	kt(n.waypoints, e.waypoints), kt(n.segments, e.segments.map((e) => r.get(e.id) === "reverse" ? At(e) : e)), Object.assign(t, K(Tt(e))), t.traversal = e.segments.map(({ id: e }) => ({
		segmentId: e,
		direction: r.get(e) ?? "forward"
	}));
}
function Dt(e) {
	return e.variantNetwork ??= {
		waypoints: K([...e.waypoints]),
		segments: K([...e.segments])
	}, e.variantNetwork;
}
function Ot(e) {
	let t = e.variantNetwork, n = e.variants ?? [];
	if (!t) return;
	if (n.length === 0) {
		delete e.variantNetwork;
		return;
	}
	let r = t.branches ?? [], i = n.flatMap((e) => e.branchAssignments ?? []), a = /* @__PURE__ */ new Set([
		...n.flatMap((e) => e.waypointIds ?? []),
		...r.flatMap(({ waypointIds: e }) => e),
		...i.flatMap(({ replacedWaypointIds: e }) => e)
	]), o = new Set(n.flatMap((e) => e.traversal?.map(({ segmentId: e }) => e) ?? []));
	for (let e of r) for (let { segmentId: t } of e.traversal) o.add(t);
	for (let e of i) for (let { segmentId: t } of e.replacedTraversal) o.add(t);
	t.waypoints = t.waypoints.filter(({ id: e }) => a.has(e)), t.segments = t.segments.filter(({ id: e }) => o.has(e));
}
function kt(e, t) {
	for (let n of t) {
		let t = e.findIndex(({ id: e }) => e === n.id);
		t === -1 ? e.push(n) : e[t] = n;
	}
}
function At(e) {
	return K({
		...e,
		startWaypointId: e.endWaypointId,
		endWaypointId: e.startWaypointId,
		geometry: {
			...e.geometry,
			coordinates: [...e.geometry.coordinates].reverse()
		},
		...e.elevations ? { elevations: [...e.elevations].reverse() } : {}
	});
}
function jt(e, t) {
	$(e);
	let n = new Set(e.waypoints.map(({ id: e }) => e)), r = t.segments.find(({ startWaypointId: e, endWaypointId: t }) => !n.has(e) || !n.has(t));
	if (r) throw new c("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	return e.segments = K(t.segments), !0;
}
function Mt(e, t) {
	let n = t.name.trim();
	if (!n) throw new c("invalid_route_name", "Route name cannot be empty.");
	return n !== e.name && (e.name = n, !0);
}
function Nt(e, t) {
	return Object.assign(e.style, K(t.style)), t.style.gradientAnimation && Pt(e, t.style.gradientAnimation), !0;
}
function Pt(e, t) {
	e.style.gradientAnimation = { ...t };
	for (let n of e.variants ?? []) n.style ??= {}, n.style.gradientAnimation = { ...t };
}
function Ft(e, t) {
	return e.labels ??= {}, Object.assign(e.labels, t.labels), !0;
}
function It(e) {
	return $(e), e.waypoints.length < 2 ? !1 : (e.waypoints.reverse(), Sn(e, new Set(e.segments.map(({ id: e }) => e))), !0);
}
function Lt(e) {
	if ($(e), e.closed) return !1;
	if (e.waypoints.length < 2) throw new c("insufficient_waypoints", "A loop requires at least two waypoints.");
	return e.closed = !0, !0;
}
function Rt(e) {
	if ($(e), !e.closed) return !1;
	e.closed = !1;
	let t = e.waypoints[0], n = e.waypoints.at(-1);
	return t && n && Sn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: r }) => e === n.id && r === t.id).map(({ id: e }) => e))), !0;
}
function zt(e) {
	return !e.closed && !e.geometryLocked && e.waypoints.length === 0 && e.segments.length === 0 && e.sections.length === 0 && e.markers.length === 0 && (e.variants?.length ?? 0) === 0 ? !1 : (e.closed = !1, e.geometryLocked = !1, e.waypoints = [], e.segments = [], e.sections = [], e.markers = [], e.variants = [], delete e.activeVariantId, delete e.variantNetwork, !0);
}
function Bt(e, t) {
	return e.geometryLocked !== t.locked && (e.geometryLocked = t.locked, !0);
}
function Vt(e, t, n) {
	$(e);
	let r = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.push(K(r)), !0;
}
function Ht(e, t, n) {
	$(e);
	let r = e.segments.find(({ id: e }) => e === t.segmentId);
	if (!r) throw new c("segment_not_found", `Segment ${t.segmentId} was not found.`);
	let i = e.waypoints.findIndex(({ id: e }) => e === r.startWaypointId);
	if (i === -1) throw new c("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	let a = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name }
	};
	return e.waypoints.splice(i + 1, 0, K(a)), Ut(e, r, a, n.createId()), !0;
}
function Ut(e, t, n, r) {
	let i = Ze(t.geometry, n.coordinate), a = Qe(t.geometry, 0, i), o = Qe(t.geometry, i, 1), s = e.waypoints.find(({ id: e }) => e === t.startWaypointId)?.coordinate, c = e.waypoints.find(({ id: e }) => e === t.endWaypointId)?.coordinate, l = e.segments.findIndex(({ id: e }) => e === t.id);
	e.segments.splice(l, 1, K({
		id: t.id,
		startWaypointId: t.startWaypointId,
		endWaypointId: n.id,
		geometry: Wt(a, n.coordinate, "end", s),
		...t.source ? { source: t.source } : {}
	}), K({
		id: r,
		startWaypointId: n.id,
		endWaypointId: t.endWaypointId,
		geometry: Wt(o, n.coordinate, "start", c),
		...t.source ? { source: t.source } : {}
	})), Gt(e, t.id, r, i);
}
function Wt(e, t, n, r) {
	let i = [...e.coordinates];
	return i.length === 0 && r ? {
		type: "LineString",
		coordinates: n === "start" ? [t, r] : [r, t]
	} : (n === "start" ? i[0] = t : i[i.length - 1] = t, {
		type: "LineString",
		coordinates: i
	});
}
function Gt(e, t, n, r) {
	let i = [...e.markers.map(({ anchor: e }) => e), ...e.sections.flatMap(({ start: e, end: t }) => [e, t])];
	for (let e of i) e.segmentId === t && (e.offset <= r ? e.offset = r === 0 ? 1 : e.offset / r : (e.segmentId = n, e.offset = r === 1 ? 0 : (e.offset - r) / (1 - r)));
}
function Kt(e, t) {
	$(e);
	let n = e.waypoints.find(({ id: e }) => e === t.waypointId);
	if (!n) throw new c("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	let { latitude: r, longitude: i } = t.coordinate;
	return n.coordinate.latitude === r && n.coordinate.longitude === i ? !1 : (n.coordinate = K(t.coordinate), !0);
}
function qt(e, t) {
	$(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new c("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	return e.waypoints.splice(n, 1), Sn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: n }) => e === t.waypointId || n === t.waypointId).map(({ id: e }) => e))), !0;
}
function Jt(e, t) {
	$(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new c("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	if (!Number.isInteger(t.toIndex) || t.toIndex < 0 || t.toIndex >= e.waypoints.length) throw new c("invalid_waypoint_index", `Waypoint index ${t.toIndex} is outside the route.`);
	if (n === t.toIndex) return !1;
	let [r] = e.waypoints.splice(n, 1);
	return r ? (e.waypoints.splice(t.toIndex, 0, r), Sn(e, new Set(e.segments.map(({ id: e }) => e))), !0) : !1;
}
function Yt(e, t, n) {
	let r = t.label.trim();
	if (!r) throw new c("invalid_route_name", "Annotation type label cannot be empty.");
	let i = {
		id: n.createId(),
		label: r,
		color: t.color,
		...t.icon?.trim() ? { icon: t.icon.trim() } : {},
		...t.markerPresentation ? { markerPresentation: t.markerPresentation } : {}
	};
	return e.annotationTypes.push(K(i)), !0;
}
function Xt(e, t) {
	let n = e.annotationTypes.find(({ id: e }) => e === t.annotationTypeId);
	if (!n) throw X(t.annotationTypeId);
	let r = !1;
	if (t.label !== void 0) {
		let e = t.label.trim();
		if (!e) throw new c("invalid_route_name", "Annotation type label cannot be empty.");
		n.label !== e && (n.label = e, r = !0);
	}
	if (t.color !== void 0 && n.color !== t.color && (n.color = t.color, r = !0), t.icon === null && n.icon !== void 0 && (delete n.icon, r = !0), typeof t.icon == "string") {
		let e = t.icon.trim();
		n.icon !== e && (n.icon = e, r = !0);
	}
	return t.markerPresentation === null && n.markerPresentation !== void 0 ? (delete n.markerPresentation, r = !0) : t.markerPresentation && JSON.stringify(t.markerPresentation) !== JSON.stringify(n.markerPresentation) && (n.markerPresentation = K(t.markerPresentation), r = !0), r;
}
function Zt(e, t) {
	let n = e.annotationTypes.findIndex(({ id: e }) => e === t.annotationTypeId);
	if (n === -1) throw X(t.annotationTypeId);
	if (e.sections.some(({ annotationTypeId: e }) => e === t.annotationTypeId) || e.markers.some(({ annotationTypeId: e }) => e === t.annotationTypeId)) throw new c("annotation_type_in_use", `Annotation type ${t.annotationTypeId} is in use.`);
	return e.annotationTypes.splice(n, 1), !0;
}
function X(e) {
	return new c("annotation_type_not_found", `Annotation type ${e} was not found.`);
}
function Qt(e, t, n) {
	sn(e, t.anchor), on(e, t.annotationTypeId);
	let r = {
		id: n.createId(),
		anchor: t.anchor,
		...t.kind === void 0 ? {} : { kind: t.kind },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope },
		...t.variantScope === "all" ? { variantIds: e.variants?.map(({ id: e }) => e) ?? [] } : {},
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.label === void 0 ? {} : { label: t.label.trim() },
		...t.presentation ? { presentation: t.presentation } : {}
	};
	return e.markers.push(K(r)), t.variantScope === "all" && nn(e, r), !0;
}
function $t(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new c("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = !1;
	if (t.kind === null && n.kind !== void 0 ? (delete n.kind, r = !0) : typeof t.kind == "string" && t.kind !== n.kind && (n.kind = t.kind, r = !0), t.anchor && (sn(e, t.anchor), (n.anchor.segmentId !== t.anchor.segmentId || n.anchor.offset !== t.anchor.offset) && (n.anchor = K(t.anchor), r = !0)), t.annotationTypeId === null && n.annotationTypeId !== void 0 ? (delete n.annotationTypeId, r = !0) : typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId && (on(e, t.annotationTypeId), n.annotationTypeId = t.annotationTypeId, r = !0), t.label === null && n.label !== void 0) delete n.label, r = !0;
	else if (typeof t.label == "string") {
		let e = t.label.trim();
		n.label !== e && (n.label = e, r = !0);
	}
	return t.presentation === null && n.presentation !== void 0 ? (delete n.presentation, r = !0) : t.presentation && JSON.stringify(t.presentation) !== JSON.stringify(n.presentation) && (n.presentation = K(t.presentation), r = !0), t.data === null && n.data !== void 0 ? (delete n.data, r = !0) : t.data && JSON.stringify(t.data) !== JSON.stringify(n.data) && (n.data = t.data, r = !0), r && rn(e, n), r;
}
function en(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new c("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) J(e, t);
	let a = an(e.segments, n.anchor);
	if (a === void 0) throw new c("invalid_route_anchor", "Marker anchor must be on the route.");
	let o = r.length > 0 && i.size === r.length, s = {
		...n,
		variantIds: [...i],
		...o ? { variantScope: "all" } : {}
	};
	o || delete s.variantScope;
	for (let t of r) {
		let r = t.markers?.find(({ id: e }) => e === n.id);
		if (!i.has(t.id)) {
			r && (t.markers = t.markers?.filter(({ id: e }) => e !== n.id));
			continue;
		}
		let l = t.id === e.activeVariantId ? n.anchor : Z(e, t, [a, a], [n.anchor, n.anchor])?.[0];
		if (!l) throw new c("invalid_route_anchor", `Marker could not be placed on route ${t.name}.`);
		let u = K({
			...s,
			anchor: l
		});
		r ? (Object.assign(r, u), o || delete r.variantScope) : (t.markers ??= [], t.markers.push(u));
	}
	return o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, n.variantIds = [...i], !0;
}
function tn(e, t) {
	let n = e.markers.findIndex(({ id: e }) => e === t.markerId);
	if (n === -1) throw new c("marker_not_found", `Marker ${t.markerId} was not found.`);
	let [r] = e.markers.splice(n, 1);
	if (r?.variantIds) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.markers = t.markers?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function nn(e, t) {
	let n = an(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = Z(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && (r.markers ??= [], r.markers.push(K({
			...t,
			anchor: i
		})));
	}
}
function rn(e, t) {
	if (!t.variantIds) return;
	let n = an(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId || !t.variantIds.includes(r.id)) continue;
		let i = r.markers?.find(({ id: e }) => e === t.id), a = Z(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && a && (Object.assign(i, K({
			...t,
			anchor: a
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function an(e, t) {
	let n = e.map(({ geometry: e }) => q(e)), r = n.reduce((e, t) => e + t, 0), i = e.findIndex(({ id: e }) => e === t.segmentId);
	if (r !== 0 && i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
}
function on(e, t) {
	if (t !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t)) throw X(t);
}
function sn(e, t) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId) || !fn(t.offset)) throw new c("invalid_route_anchor", "Marker anchor must be on the route.");
}
function cn(e, t, n) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId)) throw new c("segment_not_found", `Segment ${t.segmentId} was not found.`);
	return un(e, {
		start: {
			segmentId: t.segmentId,
			offset: 0
		},
		end: {
			segmentId: t.segmentId,
			offset: 1
		},
		annotationTypeId: t.annotationTypeId,
		name: t.name,
		style: t.style,
		variantScope: t.variantScope
	}, n);
}
function ln(e, t, n) {
	return un(e, t, n);
}
function un(e, t, n) {
	let [r, i] = dn(e, t.start, t.end);
	if (t.annotationTypeId !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw X(t.annotationTypeId);
	let a = {
		id: n.createId(),
		start: r,
		end: i,
		...t.annotationTypeId === void 0 ? {} : { annotationTypeId: t.annotationTypeId },
		...t.name === void 0 ? {} : { name: t.name.trim() },
		...t.style === void 0 ? {} : { style: t.style },
		...t.variantScope === void 0 ? {} : { variantScope: t.variantScope }
	};
	return e.sections.push(K(a)), t.variantScope === "all" && vn(e, a), !0;
}
function dn(e, t, n) {
	let r = e.segments.findIndex(({ id: e }) => e === t.segmentId), i = e.segments.findIndex(({ id: e }) => e === n.segmentId);
	if (r === -1 || i === -1 || !fn(t.offset) || !fn(n.offset)) throw new c("invalid_route_anchor", "Section anchors must be on the route.");
	return r > i || r === i && t.offset > n.offset ? [n, t] : [t, n];
}
function fn(e) {
	return Number.isFinite(e) && e >= 0 && e <= 1;
}
function pn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new c("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = !1;
	if (t.start || t.end) {
		let [i, a] = dn(e, t.start ?? n.start, t.end ?? n.end);
		(i.segmentId !== n.start.segmentId || i.offset !== n.start.offset || a.segmentId !== n.end.segmentId || a.offset !== n.end.offset) && (n.start = K(i), n.end = K(a), r = !0);
	}
	if (t.name === null && n.name !== void 0 && (delete n.name, r = !0), typeof t.name == "string") {
		let e = t.name.trim();
		n.name !== e && (n.name = e, r = !0);
	}
	if (t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, K(t.style)), r = !0), t.annotationTypeId === null && n.annotationTypeId !== void 0) delete n.annotationTypeId, r = !0;
	else if (typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId) {
		if (!e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw X(t.annotationTypeId);
		n.annotationTypeId = t.annotationTypeId, r = !0;
	}
	if (t.externalReferences !== void 0) {
		let e = t.externalReferences?.map(mn) ?? [];
		hn(n.externalReferences ?? [], e) || (e.length === 0 ? delete n.externalReferences : n.externalReferences = K(e), r = !0);
	}
	return r && t.applyTo === "linked" && yn(e, n), r;
}
function mn(e) {
	let t = e.providerId.trim(), n = e.externalId.trim(), r = e.url.trim();
	if (!t || !n || !r) throw new c("invalid_external_reference", "External references require a provider, identifier, and URL.");
	return {
		providerId: t,
		externalId: n,
		url: r,
		...e.label?.trim() ? { label: e.label.trim() } : {}
	};
}
function hn(e, t) {
	return e.length === t.length && e.every((e, n) => {
		let r = t[n];
		return r !== void 0 && e.providerId === r.providerId && e.externalId === r.externalId && e.url === r.url && e.label === r.label;
	});
}
function gn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new c("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) J(e, t);
	let a = bn(e.segments, n);
	if (!a) throw new c("invalid_route_anchor", "Section anchors must be on the route.");
	let o = r.length > 0 && i.size === r.length, s = {
		...n,
		...o ? { variantScope: "all" } : {}
	};
	o || delete s.variantScope;
	for (let t of r) {
		let r = t.sections?.find(({ id: e }) => e === n.id);
		if (!i.has(t.id)) {
			r && (t.sections = t.sections?.filter(({ id: e }) => e !== n.id));
			continue;
		}
		let l = t.id === e.activeVariantId ? [n.start, n.end] : Z(e, t, a, [n.start, n.end]);
		if (!l) throw new c("invalid_route_anchor", `Section could not be placed on route ${t.name}.`);
		let u = K({
			...s,
			start: l[0],
			end: l[1]
		});
		r ? (Object.assign(r, u), o || delete r.variantScope) : (t.sections ??= [], t.sections.push(u));
	}
	let l = e.activeVariantId;
	return l && !i.has(l) ? e.sections = e.sections.filter(({ id: e }) => e !== n.id) : o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, !0;
}
function _n(e, t) {
	let n = e.sections.findIndex(({ id: e }) => e === t.sectionId);
	if (n === -1) throw new c("section_not_found", `Section ${t.sectionId} was not found.`);
	let [r] = e.sections.splice(n, 1);
	if (r) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.sections = t.sections?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function vn(e, t) {
	let n = bn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = Z(e, r, n, [t.start, t.end]);
		i && (r.sections ??= [], r.sections.push(K({
			...t,
			start: i[0],
			end: i[1]
		})));
	}
}
function yn(e, t) {
	let n = bn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = r.sections?.find(({ id: e }) => e === t.id), a = Z(e, r, n, [t.start, t.end]);
		i && a && (Object.assign(i, K({
			...t,
			start: a[0],
			end: a[1]
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function bn(e, t) {
	let n = e.map(({ geometry: e }) => q(e)), r = n.reduce((e, t) => e + t, 0);
	if (r === 0) return;
	let i = (t) => {
		let i = e.findIndex(({ id: e }) => e === t.segmentId);
		if (i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
	}, a = i(t.start), o = i(t.end);
	return a === void 0 || o === void 0 ? void 0 : [a, o];
}
function Z(e, t, n, r) {
	let i = e.variantNetwork;
	if (!i || !t.traversal) return;
	let a = t.traversal.flatMap(({ segmentId: e, direction: t }) => {
		let n = i.segments.find(({ id: t }) => t === e);
		return n ? [{
			segmentId: e,
			direction: t,
			length: q(n.geometry)
		}] : [];
	}), o = a.reduce((e, { length: t }) => e + t, 0);
	if (o === 0) return;
	let s = (e) => {
		let t = o * Math.max(0, Math.min(1, e)), n = 0;
		for (let [e, r] of a.entries()) {
			if (n + r.length >= t || e === a.length - 1) return {
				segmentId: r.segmentId,
				offset: r.length === 0 ? 0 : (t - n) / r.length
			};
			n += r.length;
		}
	}, c = Q(e, t, r[0]) ?? s(n[0]), l = Q(e, t, r[1]) ?? s(n[1]);
	if (c && l) return xn(t, c, l);
}
function Q(e, t, n) {
	let r = e.variantNetwork, i = e.segments.find(({ id: e }) => e === n.segmentId), a = i ? $e(i.geometry, n.offset) : void 0;
	if (!r || !a) return;
	let o;
	for (let { segmentId: e, direction: n } of t.traversal ?? []) {
		let t = r.segments.find(({ id: t }) => t === e);
		if (!t) continue;
		let i = Ze(t.geometry, a), s = $e(t.geometry, i);
		if (!s) continue;
		let c = Ye(a, s);
		(!o || c < o.distanceMeters) && (o = {
			anchor: {
				segmentId: e,
				offset: n === "forward" ? i : 1 - i
			},
			distanceMeters: c
		});
	}
	return o && o.distanceMeters <= ut ? o.anchor : void 0;
}
function xn(e, t, n) {
	let r = e.traversal ?? [], i = r.findIndex(({ segmentId: e }) => e === t.segmentId), a = r.findIndex(({ segmentId: e }) => e === n.segmentId);
	return i > a || i === a && t.offset > n.offset ? [n, t] : [t, n];
}
function Sn(e, t) {
	e.segments = e.segments.filter(({ id: e }) => !t.has(e)), e.sections = e.sections.filter(({ start: e, end: n }) => !t.has(e.segmentId) && !t.has(n.segmentId)), e.markers = e.markers.filter(({ anchor: e }) => !t.has(e.segmentId));
}
function $(e) {
	if (e.geometryLocked) throw new c("geometry_locked", "Route geometry is locked.");
}
function Cn(e) {
	throw Error(`Unhandled command: ${JSON.stringify(e)}`);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/route-editor.ts
var wn = class {
	#e;
	#t = new We();
	#n = /* @__PURE__ */ new Set();
	#r;
	#i;
	constructor(e, t = {}) {
		this.#e = N(n(e), !0), this.#r = t.createId ?? (() => crypto.randomUUID()), this.#i = t.now ?? (() => /* @__PURE__ */ new Date());
	}
	get document() {
		return this.#e;
	}
	get canUndo() {
		return this.#t.canUndo;
	}
	get canRedo() {
		return this.#t.canRedo;
	}
	execute(e, t = {}) {
		let n = this.#e, [r, i, a] = He(this.#e, (t) => {
			dt(t, e, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, Tn(e) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "command",
			command: e
		}), r;
	}
	executeAll(e, t = {}) {
		let n = this.#e, [r, i, a] = He(this.#e, (t) => {
			for (let n of e) dt(t, n, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, e.some(Tn) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "commands",
			commands: e
		}), r;
	}
	replaceDocument(e) {
		return this.#e = N(n(e), !0), this.#t.clear(), this.#a({ type: "document.replace" }), this.#e;
	}
	undo() {
		let e = this.#e;
		return this.#e = this.#t.undo(this.#e), this.#e !== e && this.#a({ type: "history.undo" }), this.#e;
	}
	redo() {
		let e = this.#e;
		return this.#e = this.#t.redo(this.#e), this.#e !== e && this.#a({ type: "history.redo" }), this.#e;
	}
	subscribe(e) {
		return this.#n.add(e), () => {
			this.#n.delete(e);
		};
	}
	#a(e) {
		for (let t of this.#n) t(this.#e, e);
	}
};
function Tn(e) {
	return e.type.startsWith("waypoint.") || e.type === "segments.replace" || [
		"route.clear",
		"route.reverse",
		"route.closeLoop",
		"route.openLoop",
		"variant.add",
		"variant.remove",
		"variant.select",
		"variant.branch.add",
		"variant.branch.assign",
		"variant.branch.unassign"
	].includes(e.type);
}
//#endregion
export { Ye as a, qe as c, Qe as i, t as l, $e as n, q as o, Ze as r, Ke as s, wn as t, e as u };

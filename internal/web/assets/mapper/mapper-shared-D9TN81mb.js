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
	let t = r(e), n = {
		...t,
		style: c(t.style),
		sections: t.sections.map((e) => ({
			...e,
			...e.style ? { style: c(e.style) } : {}
		}))
	};
	if (!n.variants?.length) return n;
	let i = n.variants.map((e) => {
		let t = e.style ? {
			width: n.style.width,
			direction: n.style.direction,
			...c(e.style)
		} : { ...n.style };
		return e.style?.color === void 0 && e.color && (t.color = e.color), {
			...e,
			style: t,
			color: t.color,
			sections: e.sections?.map((e) => ({
				...e,
				...e.style ? { style: c(e.style) } : {}
			}))
		};
	}), a = i.find(({ id: e }) => e === n.activeVariantId);
	return {
		...n,
		variants: i,
		style: a?.style ?? n.style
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
	return e.coordinate.latitude === t.coordinate.latitude && e.coordinate.longitude === t.coordinate.longitude && e.name === t.name && JSON.stringify(e.data) === JSON.stringify(t.data);
}
function s(e, t) {
	return e.startWaypointId === t.startWaypointId && e.endWaypointId === t.endWaypointId && JSON.stringify(e.geometry) === JSON.stringify(t.geometry);
}
function c(e) {
	return Object.fromEntries([
		"color",
		"casingColor",
		"gradientColor",
		"gradientColors",
		"gradientMode",
		"colorBy",
		"dash",
		"direction",
		"opacity",
		"pattern",
		"width"
	].filter((t) => e[t] !== void 0).map((t) => [t, e[t]]));
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/error.ts
var l = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "RouteEditorError", this.code = e;
	}
}, u = Symbol.for("immer-nothing"), d = Symbol.for("immer-draftable"), f = Symbol.for("immer-state");
function p(e, ...t) {
	throw Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`);
}
var m = Object, h = m.getPrototypeOf, g = "constructor", _ = "prototype", v = "configurable", y = "enumerable", b = "writable", x = "value", S = (e) => !!e && !!e[f];
function C(e) {
	return e ? ne(e) || O(e) || !!e[d] || !!e[g]?.[d] || k(e) || A(e) : !1;
}
var ee = m[_][g].toString(), te = /* @__PURE__ */ new WeakMap();
function ne(e) {
	if (!e || !j(e)) return !1;
	let t = h(e);
	if (t === null || t === m[_]) return !0;
	let n = m.hasOwnProperty.call(t, g) && t[g];
	if (n === Object) return !0;
	if (!M(n)) return !1;
	let r = te.get(n);
	return r === void 0 && (r = Function.toString.call(n), te.set(n, r)), r === ee;
}
function w(e, t, n = !0) {
	T(e) === 0 ? (n ? Reflect.ownKeys(e) : m.keys(e)).forEach((n) => {
		t(n, e[n], e);
	}) : e.forEach((n, r) => t(r, n, e));
}
function T(e) {
	let t = e[f];
	return t ? t.type_ : O(e) ? 1 : k(e) ? 2 : A(e) ? 3 : 0;
}
var E = (e, t, n = T(e)) => n === 2 ? e.has(t) : m[_].hasOwnProperty.call(e, t), D = (e, t, n = T(e)) => n === 2 ? e.get(t) : e[t], re = (e, t, n, r = T(e)) => {
	r === 2 ? e.set(t, n) : r === 3 ? e.add(n) : e[t] = n;
};
function ie(e, t) {
	return e === t ? e !== 0 || 1 / e == 1 / t : e !== e && t !== t;
}
var O = Array.isArray, k = (e) => e instanceof Map, A = (e) => e instanceof Set, j = (e) => typeof e == "object", M = (e) => typeof e == "function", ae = (e) => typeof e == "boolean";
function oe(e) {
	let t = +e;
	return Number.isInteger(t) && String(t) === e;
}
var se = (e) => j(e) ? e?.[f] : null, N = (e) => e.copy_ || e.base_, ce = (e) => e.modified_ ? e.copy_ : e.base_;
function le(e, t) {
	if (k(e)) return new Map(e);
	if (A(e)) return new Set(e);
	if (O(e)) return Array[_].slice.call(e);
	let n = ne(e);
	if (t === !0 || t === "class_only" && !n) {
		let t = m.getOwnPropertyDescriptors(e);
		delete t[f];
		let n = Reflect.ownKeys(t);
		for (let r = 0; r < n.length; r++) {
			let i = n[r], a = t[i];
			a[b] === !1 && (a[b] = !0, a[v] = !0), (a.get || a.set) && (t[i] = {
				[v]: !0,
				[b]: !0,
				[y]: a[y],
				[x]: e[i]
			});
		}
		return m.create(h(e), t);
	}
	{
		let t = h(e);
		if (t !== null && n) return { ...e };
		let r = m.create(t);
		return m.assign(r, e);
	}
}
function P(e, t = !1) {
	return I(e) || S(e) || !C(e) || (T(e) > 1 && m.defineProperties(e, {
		set: F,
		add: F,
		clear: F,
		delete: F
	}), m.freeze(e), t && w(e, (e, t) => {
		P(t, !0);
	}, !1)), e;
}
function ue() {
	p(2);
}
var F = { [x]: ue };
function I(e) {
	return e === null || !j(e) || m.isFrozen(e);
}
var de = "MapSet", fe = "Patches", pe = "ArrayMethods", me = {};
function L(e) {
	let t = me[e];
	return t || p(0, e), t;
}
var he = (e) => !!me[e];
function ge(e, t) {
	me[e] || (me[e] = t);
}
var R, _e = () => R, ve = (e, t) => ({
	drafts_: [],
	parent_: e,
	immer_: t,
	canAutoFreeze_: !0,
	unfinalizedDrafts_: 0,
	handledSet_: /* @__PURE__ */ new Set(),
	processedForPatches_: /* @__PURE__ */ new Set(),
	mapSetPlugin_: he(de) ? L(de) : void 0,
	arrayMethodsPlugin_: he(pe) ? L(pe) : void 0
});
function ye(e, t) {
	t && (e.patchPlugin_ = L(fe), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t);
}
function be(e) {
	xe(e), e.drafts_.forEach(Ce), e.drafts_ = null;
}
function xe(e) {
	e === R && (R = e.parent_);
}
var Se = (e) => R = ve(R, e);
function Ce(e) {
	let t = e[f];
	t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0;
}
function we(e, t) {
	t.unfinalizedDrafts_ = t.drafts_.length;
	let n = t.drafts_[0];
	if (e !== void 0 && e !== n) {
		n[f].modified_ && (be(t), p(4)), C(e) && (e = Te(t, e));
		let { patchPlugin_: r } = t;
		r && r.generateReplacementPatches_(n[f].base_, e, t);
	} else e = Te(t, n);
	return Ee(t, e, !0), be(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e === u ? void 0 : e;
}
function Te(e, t) {
	if (I(t)) return t;
	let n = t[f];
	if (!n) return z(t, e.handledSet_, e);
	if (!Oe(n, e)) return t;
	if (!n.modified_) return n.base_;
	if (!n.finalized_) {
		let { callbacks_: t } = n;
		if (t) for (; t.length > 0;) t.pop()(e);
		Me(n, e);
	}
	return n.copy_;
}
function Ee(e, t, n = !1) {
	!e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && P(t, n);
}
function De(e) {
	e.finalized_ = !0, e.scope_.unfinalizedDrafts_--;
}
var Oe = (e, t) => e.scope_ === t, ke = [];
function Ae(e, t, n, r) {
	let i = N(e), a = e.type_;
	if (r !== void 0 && D(i, r, a) === t) {
		re(i, r, n, a);
		return;
	}
	if (!e.draftLocations_) {
		let t = e.draftLocations_ = /* @__PURE__ */ new Map();
		w(i, (e, n) => {
			if (S(n)) {
				let r = t.get(n) || [];
				r.push(e), t.set(n, r);
			}
		});
	}
	let o = e.draftLocations_.get(t) ?? ke;
	for (let e of o) re(i, e, n, a);
}
function je(e, t, n) {
	e.callbacks_.push(function(r) {
		let i = t;
		if (!i || !Oe(i, r)) return;
		r.mapSetPlugin_?.fixSetContents(i);
		let a = ce(i);
		Ae(e, i.draft_ ?? i, a, n), Me(i, r);
	});
}
function Me(e, t) {
	if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (e.assigned_?.size ?? 0) > 0)) {
		let { patchPlugin_: n } = t;
		if (n) {
			let r = n.getPath(e);
			r && n.generatePatches_(e, r, t);
		}
		De(e);
	}
}
function Ne(e, t, n) {
	let { scope_: r } = e;
	if (S(n)) {
		let i = n[f];
		Oe(i, r) && i.callbacks_.push(function() {
			V(e), Ae(e, n, ce(i), t);
		});
	} else C(n) && e.callbacks_.push(function() {
		let i = N(e);
		e.type_ === 3 ? i.has(n) && z(n, r.handledSet_, r) : D(i, t, e.type_) === n && r.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && z(D(e.copy_, t, e.type_), r.handledSet_, r);
	});
}
function z(e, t, n) {
	return !n.immer_.autoFreeze_ && n.unfinalizedDrafts_ < 1 || S(e) || t.has(e) || !C(e) || I(e) || (t.add(e), w(e, (r, i) => {
		if (S(i)) {
			let t = i[f];
			Oe(t, n) && (re(e, r, ce(t), e.type_), De(t));
		} else C(i) && z(i, t, n);
	})), e;
}
function Pe(e, t) {
	let n = O(e), r = {
		type_: +!!n,
		scope_: t ? t.scope_ : _e(),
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
	}, i = r, a = Fe;
	n && (i = [r], a = B);
	let { revoke: o, proxy: s } = Proxy.revocable(i, a);
	return r.draft_ = s, r.revoke_ = o, [s, r];
}
var Fe = {
	get(e, t) {
		if (t === f) return e;
		let n = e.scope_.arrayMethodsPlugin_, r = e.type_ === 1 && typeof t == "string";
		if (r && n?.isArrayOperationMethod(t)) return n.createMethodInterceptor(e, t);
		let i = N(e);
		if (!E(i, t, e.type_)) return Re(e, i, t);
		let a = i[t];
		if (e.finalized_ || !C(a) || r && e.operationMethod && n?.isMutatingArrayMethod(e.operationMethod) && oe(t)) return a;
		if (a === Ie(e.base_, t) || Le(e, t, a)) {
			V(e);
			let n = e.type_ === 1 ? +t : t, r = He(e.scope_, a, e, n);
			return e.copy_[n] = r;
		}
		return a;
	},
	has(e, t) {
		return t in N(e);
	},
	ownKeys(e) {
		return Reflect.ownKeys(N(e));
	},
	set(e, t, n) {
		let r = ze(N(e), t);
		if (r?.set) return r.set.call(e.draft_, n), !0;
		if (!e.modified_) {
			let r = Ie(N(e), t), i = r?.[f];
			if (i && i.base_ === n) return e.copy_[t] = n, e.assigned_.set(t, !1), !0;
			if (ie(n, r) && (n !== void 0 || E(e.base_, t, e.type_))) return !0;
			V(e), Be(e);
		}
		return e.copy_[t] === n && (n !== void 0 || E(e.copy_, t, e.type_)) || Number.isNaN(n) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = n, e.assigned_.set(t, !0), Ne(e, t, n)), !0;
	},
	deleteProperty(e, t) {
		return V(e), Ie(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), Be(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = N(e), r = Reflect.getOwnPropertyDescriptor(n, t);
		return r && {
			[b]: !0,
			[v]: e.type_ !== 1 || t !== "length",
			[y]: r[y],
			[x]: n[t]
		};
	},
	defineProperty() {
		p(11);
	},
	getPrototypeOf(e) {
		return h(e.base_);
	},
	setPrototypeOf() {
		p(12);
	}
}, B = {};
for (let e in Fe) {
	let t = Fe[e];
	B[e] = function() {
		let e = arguments;
		return e[0] = e[0][0], t.apply(this, e);
	};
}
B.deleteProperty = function(e, t) {
	return B.set.call(this, e, t, void 0);
}, B.set = function(e, t, n) {
	return Fe.set.call(this, e[0], t, n, e[0]);
};
function Ie(e, t) {
	let n = e[f];
	return (n ? N(n) : e)[t];
}
function Le(e, t, n) {
	return e.type_ !== 1 || !e.allIndicesReassigned_ || e.assigned_?.get(t) || !C(n) || n[f] ? !1 : e.baseRefs_.has(n);
}
function Re(e, t, n) {
	let r = ze(t, n);
	return r ? x in r ? r[x] : r.get?.call(e.draft_) : void 0;
}
function ze(e, t) {
	if (!(t in e)) return;
	let n = h(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptor(n, t);
		if (e) return e;
		n = h(n);
	}
}
function Be(e) {
	e.modified_ || (e.modified_ = !0, e.parent_ && Be(e.parent_));
}
function V(e) {
	e.copy_ ||= (e.assigned_ = /* @__PURE__ */ new Map(), le(e.base_, e.scope_.immer_.useStrictShallowCopy_));
}
var Ve = class {
	constructor(e) {
		this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (e, t, n) => {
			if (M(e) && !M(t)) {
				let n = t;
				t = e;
				let r = this;
				return function(e = n, ...i) {
					return r.produce(e, (e) => t.call(this, e, ...i));
				};
			}
			M(t) || p(6), n !== void 0 && !M(n) && p(7);
			let r;
			if (C(e)) {
				let i = Se(this), a = He(i, e, void 0), o = !0;
				try {
					r = t(a), o = !1;
				} finally {
					o ? be(i) : xe(i);
				}
				return ye(i, n), we(r, i);
			}
			if (!e || !j(e)) {
				if (r = t(e), r === void 0 && (r = e), r === u && (r = void 0), this.autoFreeze_ && P(r, !0), n) {
					let t = [], i = [];
					L(fe).generateReplacementPatches_(e, r, {
						patches_: t,
						inversePatches_: i
					}), n(t, i);
				}
				return r;
			}
			p(1, e);
		}, this.produceWithPatches = (e, t) => {
			if (M(e)) return (t, ...n) => this.produceWithPatches(t, (t) => e(t, ...n));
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
		C(e) || p(8), S(e) && (e = Ue(e));
		let t = Se(this), n = He(t, e, void 0);
		return n[f].isManual_ = !0, xe(t), n;
	}
	finishDraft(e, t) {
		let n = e && e[f];
		(!n || !n.isManual_) && p(9);
		let { scope_: r } = n;
		return ye(r, t), we(void 0, r);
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
		let r = L(fe).applyPatches_;
		return S(e) ? r(e, t) : this.produce(e, (e) => r(e, t));
	}
};
function He(e, t, n, r) {
	let [i, a] = k(t) ? L(de).proxyMap_(t, n) : A(t) ? L(de).proxySet_(t, n) : Pe(t, n);
	return (n?.scope_ ?? _e()).drafts_.push(i), a.callbacks_ = n?.callbacks_ ?? [], a.key_ = r, n && r !== void 0 ? je(n, a, r) : a.callbacks_.push(function(e) {
		e.mapSetPlugin_?.fixSetContents(a);
		let { patchPlugin_: t } = e;
		a.modified_ && t && t.generatePatches_(a, [], e);
	}), i;
}
function Ue(e) {
	return S(e) || p(10, e), We(e);
}
function We(e) {
	if (!C(e) || I(e)) return e;
	let t = e[f], n, r = !0;
	if (t) {
		if (!t.modified_) return t.base_;
		t.finalized_ = !0, n = le(e, t.scope_.immer_.useStrictShallowCopy_), r = t.scope_.immer_.shouldUseStrictIteration();
	} else n = le(e, !0);
	return w(n, (e, t) => {
		re(n, e, We(t));
	}, r), t && (t.finalized_ = !1), n;
}
function Ge() {
	function e(n, r = []) {
		if (n.key_ !== void 0) {
			let e = n.parent_.copy_ ?? n.parent_.base_, t = se(D(e, n.key_)), i = D(e, n.key_);
			if (i === void 0 || i !== n.draft_ && i !== n.base_ && i !== n.copy_ || t != null && t.base_ !== n.base_) return null;
			let a = n.parent_.type_ === 3, o;
			if (a) {
				let e = n.parent_;
				o = Array.from(e.drafts_.keys()).indexOf(n.key_);
			} else o = n.key_;
			if (!(a && e.size > o || E(e, o))) return null;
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
			if (n = D(n, r), !j(n) || n === null) throw Error(`Cannot resolve path at '${t.join("/")}'`);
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
				let o = r?.[f];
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
		w(e.assigned_, (e, l) => {
			let u = D(o, e, c), d = D(s, e, c), f = l ? E(o, e) ? n : "add" : r;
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
			value: t === u ? void 0 : t
		}), a.push({
			op: n,
			path: [],
			value: e
		});
	}
	function l(e, t) {
		return t.forEach((t) => {
			let { path: i, op: a } = t, o = e;
			for (let e = 0; e < i.length - 1; e++) {
				let t = T(o), n = i[e];
				typeof n != "string" && typeof n != "number" && (n = "" + n), (t === 0 || t === 1) && (n === "__proto__" || n === g) && p(19), M(o) && n === _ && p(19), o = D(o, n), (o === null || !j(o)) && p(18, i.join("/"));
			}
			let s = T(o), c = m(t.value), l = i[i.length - 1];
			switch (a) {
				case n: switch (s) {
					case 2: return o.set(l, c);
					case 3: p(16);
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
				default: p(17, a);
			}
		}), e;
	}
	function m(e) {
		if (!C(e)) return e;
		if (O(e)) return e.map(m);
		if (k(e)) return new Map(Array.from(e.entries()).map(([e, t]) => [e, m(t)]));
		if (A(e)) return new Set(Array.from(e).map(m));
		let t = Object.create(h(e));
		for (let n in e) t[n] = m(e[n]);
		return E(e, d) && (t[d] = e[d]), t;
	}
	function v(e) {
		return S(e) ? m(e) : e;
	}
	ge(fe, {
		applyPatches_: l,
		generatePatches_: i,
		generateReplacementPatches_: c,
		getPath: e
	});
}
globalThis.Iterator?.from;
var H = new Ve();
H.produce;
var Ke = /* @__PURE__ */ H.produceWithPatches.bind(H), qe = /* @__PURE__ */ H.applyPatches.bind(H), U = (e) => e;
//#endregion
//#region web/mapper/upstream/packages/engine/src/history/patch-history.ts
Ge();
var Je = class {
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
		}), t.before ?? qe(e, t.inversePatches)) : e;
	}
	redo(e) {
		let t = this.#t.pop();
		return t ? (this.#e.push(t), t.after ?? qe(e, t.patches)) : e;
	}
}, Ye = 6371008.8;
function Xe(e) {
	return e.segments.reduce((e, t) => e + (t.distanceMeters ?? W(t.geometry)), 0);
}
function Ze(e) {
	let t = Qe(e);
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
function Qe(e) {
	if (e.segments.length === 0) return;
	let t = [];
	for (let [n, r] of e.segments.entries()) {
		if (!r.elevations || r.elevations.length !== r.geometry.coordinates.length) return;
		t.push(...r.elevations.slice(n === 0 ? 0 : 1));
	}
	return t.length > 0 ? t : void 0;
}
var $e = /* @__PURE__ */ new WeakMap();
function W(e) {
	let t = $e.get(e.coordinates);
	if (t !== void 0) return t;
	let n = 0;
	for (let t = 1; t < e.coordinates.length; t++) n += G(e.coordinates[t - 1], e.coordinates[t]);
	return $e.set(e.coordinates, n), n;
}
function G(e, t) {
	let n = K(t.latitude - e.latitude), r = K(t.longitude - e.longitude), i = K(e.latitude), a = K(t.latitude), o = Math.sin(n / 2) ** 2 + Math.cos(i) * Math.cos(a) * Math.sin(r / 2) ** 2;
	return 2 * Ye * Math.asin(Math.sqrt(o));
}
function K(e) {
	return e * Math.PI / 180;
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/line-position.ts
function et(e, t) {
	let n = it(e), r = ct(n);
	if (r === 0) return 0;
	let i = 0, a = {
		distanceSquared: Infinity,
		offset: 0
	};
	for (let o = 0; o < e.coordinates.length - 1; o += 1) {
		let s = e.coordinates[o], c = e.coordinates[o + 1], l = n[o] ?? 0;
		if (!s || !c) continue;
		let u = at(t, s, c);
		u.distanceSquared < a.distanceSquared && (a = {
			distanceSquared: u.distanceSquared,
			offset: (i + l * u.ratio) / r
		}), i += l;
	}
	return a.offset;
}
function tt(e, t, n) {
	let r = st(Math.min(t, n)), i = st(Math.max(t, n)), a = it(e), o = ct(a);
	if (o === 0) return {
		type: "LineString",
		coordinates: []
	};
	let s = [rt(e, a, o, r)], c = 0;
	for (let t = 1; t < e.coordinates.length - 1; t += 1) {
		c += a[t - 1] ?? 0;
		let n = c / o, l = e.coordinates[t];
		l && n > r && n < i && s.push(l);
	}
	return s.push(rt(e, a, o, i)), {
		type: "LineString",
		coordinates: s
	};
}
function nt(e, t) {
	let n = e.coordinates[0];
	if (!n) return;
	let r = it(e), i = ct(r);
	return i === 0 ? n : rt(e, r, i, st(t));
}
function rt(e, t, n, r) {
	let i = n * r, a = 0;
	for (let n = 0; n < t.length; n += 1) {
		let r = t[n] ?? 0, o = e.coordinates[n], s = e.coordinates[n + 1];
		if (o && s && a + r >= i) return ot(o, s, r === 0 ? 0 : (i - a) / r);
		a += r;
	}
	return e.coordinates.at(-1) ?? {
		longitude: 0,
		latitude: 0
	};
}
function it(e) {
	return e.coordinates.slice(1).map((t, n) => G(e.coordinates[n] ?? t, t));
}
function at(e, t, n) {
	let r = Math.cos(e.latitude * Math.PI / 180), i = (e.longitude - t.longitude) * r, a = e.latitude - t.latitude, o = (n.longitude - t.longitude) * r, s = n.latitude - t.latitude, c = o * o + s * s, l = c === 0 ? 0 : st((i * o + a * s) / c);
	return {
		ratio: l,
		distanceSquared: (i - o * l) ** 2 + (a - s * l) ** 2
	};
}
function ot(e, t, n) {
	return {
		longitude: e.longitude + (t.longitude - e.longitude) * n,
		latitude: e.latitude + (t.latitude - e.latitude) * n
	};
}
function st(e) {
	return Math.max(0, Math.min(1, e));
}
function ct(e) {
	return e.reduce((e, t) => e + t, 0);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/variant-branch-assignment.ts
function lt(e, t, n) {
	let r = dt(e, t);
	if (r.branchAssignments?.some((e) => e.branchId === n)) return !1;
	let i = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!i) throw ft(`Branch ${n} was not found.`);
	let a = r.waypointIds ?? [], o = r.traversal ?? [], s = a.indexOf(i.startWaypointId), c = a.indexOf(i.endWaypointId);
	if (s === -1 || c <= s || c > o.length) throw ft("This branch does not connect to the selected variant.");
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
function ut(e, t, n) {
	let r = dt(e, t), i = r.branchAssignments ?? [], a = i.findIndex((e) => e.branchId === n);
	if (a === -1) return !1;
	let o = i[a], s = e.variantNetwork?.branches?.find(({ id: e }) => e === n);
	if (!s) throw ft(`Branch ${n} was not found.`);
	let c = r.waypointIds ?? [], l = r.traversal ?? [], u = c.indexOf(s.startWaypointId), d = c.indexOf(s.endWaypointId), f = l.slice(u, d);
	if (u === -1 || d <= u || f.length !== s.traversal.length || f.some(({ segmentId: e }, t) => e !== s.traversal[t]?.segmentId)) throw ft("Remove the newer branch choice first.");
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
function dt(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new l("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function ft(e) {
	return new l("invalid_variant_branch", e);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/apply-command.ts
var pt = 10;
function mt(e, t, n) {
	ht(t) && gt(e, n);
	let r = _t(e, t, n);
	return r && (kt(e), e.updatedAt = n.now()), r;
}
function ht(e) {
	return e.type === "waypoint.move" || e.type === "waypoint.insert" || e.type === "segments.replace";
}
function gt(e, t) {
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
	r.waypoints.push(...U(d)), r.segments.push(...U(f));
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
function _t(e, t, n) {
	switch (t.type) {
		case "route.rename": return Pt(e, t);
		case "route.style.update": return Ft(e, t);
		case "route.labels.update": return It(e, t);
		case "route.extension.set": return vt(e, t);
		case "route.reverse": return Lt(e);
		case "route.closeLoop": return Rt(e, t, n);
		case "route.openLoop": return zt(e);
		case "route.clear": return Bt(e);
		case "route.geometryLock": return Vt(e, t);
		case "variant.add": return yt(e, t, n);
		case "variant.update": return bt(e, t);
		case "variant.select": return xt(e, t);
		case "variant.remove": return Ct(e, t);
		case "variant.branch.add": return wt(e, t, n);
		case "variant.branch.assign": return Tt(e, t);
		case "variant.branch.unassign": return Et(e, t);
		case "waypoint.add": return Ht(e, t, n);
		case "waypoint.insert": return Ut(e, t, n);
		case "waypoint.move": return qt(e, t);
		case "waypoint.remove": return Jt(e, t);
		case "waypoint.reorder": return Yt(e, t);
		case "annotationType.add": return Xt(e, t, n);
		case "annotationType.update": return Zt(e, t);
		case "annotationType.remove": return Qt(e, t);
		case "marker.add": return $t(e, t, n);
		case "marker.update": return en(e, t);
		case "marker.variants.set": return tn(e, t);
		case "marker.remove": return nn(e, t);
		case "section.add": return ln(e, t, n);
		case "section.addRange": return un(e, t, n);
		case "section.update": return mn(e, t);
		case "section.variants.set": return _n(e, t);
		case "section.remove": return vn(e, t);
		case "segments.replace": return Nt(e, t);
		default: return wn(t);
	}
}
function vt(e, t) {
	let n = t.pluginId.trim(), r = e;
	if (!n) throw new l("invalid_plugin_id", "A route extension needs a plugin id.");
	return t.value === null ? r.extensions?.[n] !== void 0 && (delete r.extensions[n], Object.keys(r.extensions).length === 0 && delete r.extensions, !0) : (r.extensions ??= {}, r.extensions[n] = t.value, !0);
}
function yt(e, t, n) {
	let r = t.name.trim();
	if (!r) throw new l("invalid_variant_name", "Variant name cannot be empty.");
	e.variants ??= [], Y(e);
	let i = t.path ? void 0 : e.activeVariantId;
	if (t.path) {
		let n = t.path;
		if (n.waypoints.length < 2 || n.waypoints.length > 600 || !n.segments.length) throw new l("invalid_route_segment", "A route option needs a complete path.");
		e.closed = n.closed, e.geometryLocked = n.geometryLocked, e.waypoints = U([...n.waypoints]), e.segments = U([...n.segments]), e.sections = U([...n.sections]), e.markers = U([...n.markers]);
	}
	let a = n.createId();
	return e.variants.push({
		id: a,
		name: r,
		...i === void 0 ? {} : { sourceVariantId: i },
		...Ot(e),
		style: {
			...e.style,
			...t.color ? { color: t.color } : {}
		},
		color: t.color ?? e.style.color
	}), e.activeVariantId = a, e.style = { ...e.variants.at(-1).style }, !0;
}
function bt(e, t) {
	let n = q(e, t.variantId), r = !1;
	if (t.name !== void 0) {
		let e = t.name.trim();
		if (!e) throw new l("invalid_variant_name", "Variant name cannot be empty.");
		n.name !== e && (n.name = e, r = !0);
	}
	return t.color === null && n.color !== void 0 && (delete n.color, n.style && delete n.style.color, r = !0), typeof t.color == "string" && n.color !== t.color && (n.color = t.color, n.style ??= {}, n.style.color = t.color, r = !0), t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, U(t.style)), typeof t.style.color == "string" && (n.color = t.style.color), r = !0), r && e.activeVariantId === n.id && (e.style = { ...n.style }, n.color && (e.style.color = n.color)), r;
}
function xt(e, t) {
	if (e.activeVariantId === t.variantId) return !1;
	let n = q(e, t.variantId);
	return St(e, n), e.activeVariantId = n.id, J(e, n), !0;
}
function St(e, t) {
	for (let n of t.sections ?? []) {
		let r = e.sections.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Q(e, t, r.start), a = Q(e, t, r.end);
		if (!i || !a) continue;
		let o = Sn(t, i, a);
		n.start = U(o[0]), n.end = U(o[1]);
	}
	for (let n of t.markers ?? []) {
		let r = e.markers.find(({ id: e }) => e === n.id);
		if (!r) continue;
		let i = Q(e, t, r.anchor);
		i && (n.anchor = U(i));
	}
}
function Ct(e, t) {
	let n = e.variants ?? [], r = n.findIndex(({ id: e }) => e === t.variantId);
	r === -1 && q(e, t.variantId), n.splice(r, 1);
	for (let e of n) e.sourceVariantId === t.variantId && delete e.sourceVariantId;
	if (e.activeVariantId !== t.variantId) return At(e), !0;
	let i = n[Math.min(r, n.length - 1)];
	return i ? (e.activeVariantId = i.id, J(e, i)) : delete e.activeVariantId, At(e), !0;
}
function wt(e, t, n) {
	let r = q(e, t.sourceVariantId), i = t.name.trim();
	if (!i) throw Dt("A branch variant needs a name.");
	let a = r.waypointIds ?? [], o = a.indexOf(t.startWaypointId), s = a.indexOf(t.endWaypointId);
	if (o === -1 || s <= o) throw Dt("The branch must rejoin at a later waypoint.");
	if (t.legs.length !== t.via.length + 1) throw Dt("The routed branch does not match its shaping points.");
	let c = Y(e), l = n.createId(), u = t.via.map((e) => ({
		id: n.createId(),
		coordinate: e
	}));
	c.waypoints.push(...U(u));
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
	c.segments.push(...U(f));
	let p = r.traversal ?? [];
	if (s > p.length) throw Dt("The source variant has an incomplete traversal.");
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
	c.branches ??= [], c.branches.push(U({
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
	return e.variants ??= [], e.variants.push(U(b)), e.activeVariantId = l, J(e, U(b)), !0;
}
function Tt(e, t) {
	let n = lt(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && J(e, q(e, t.variantId)), n;
}
function Et(e, t) {
	let n = ut(e, t.variantId, t.branchId);
	return n && e.activeVariantId === t.variantId && J(e, q(e, t.variantId)), n;
}
function Dt(e) {
	return new l("invalid_variant_branch", e);
}
function q(e, t) {
	let n = e.variants?.find(({ id: e }) => e === t);
	if (!n) throw new l("variant_not_found", `Variant ${t} was not found.`);
	return n;
}
function Ot(e) {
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
function J(e, t) {
	let n = Y(e);
	e.style = { ...t.style }, t.color && !e.style.color && (e.style.color = t.color), e.closed = t.closed ?? !1, e.geometryLocked = t.geometryLocked ?? !1, e.waypoints = U((t.waypointIds ?? []).flatMap((e) => {
		let t = n.waypoints.find((t) => t.id === e);
		return t ? [t] : [];
	})), e.segments = U((t.traversal ?? []).flatMap(({ segmentId: e, direction: t }) => {
		let r = n.segments.find(({ id: t }) => t === e);
		return r ? [t === "forward" ? r : Mt(r)] : [];
	})), e.sections = U(t.sections ?? []), e.markers = U(t.markers ?? []);
}
function kt(e) {
	let t = e.variants?.find(({ id: t }) => t === e.activeVariantId);
	if (!t) return;
	let n = Y(e), r = new Map(t.traversal?.map(({ segmentId: e, direction: t }) => [e, t]));
	jt(n.waypoints, e.waypoints), jt(n.segments, e.segments.map((e) => r.get(e.id) === "reverse" ? Mt(e) : e)), Object.assign(t, U(Ot(e))), t.traversal = e.segments.map(({ id: e }) => ({
		segmentId: e,
		direction: r.get(e) ?? "forward"
	}));
}
function Y(e) {
	return e.variantNetwork ??= {
		waypoints: U([...e.waypoints]),
		segments: U([...e.segments])
	}, e.variantNetwork;
}
function At(e) {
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
function jt(e, t) {
	for (let n of t) {
		let t = e.findIndex(({ id: e }) => e === n.id);
		t === -1 ? e.push(n) : e[t] = n;
	}
}
function Mt(e) {
	return U({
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
function Nt(e, t) {
	$(e);
	let n = new Set(e.waypoints.map(({ id: e }) => e)), r = t.segments.find(({ startWaypointId: e, endWaypointId: t }) => !n.has(e) || !n.has(t));
	if (r) throw new l("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	return e.segments = U(t.segments), !0;
}
function Pt(e, t) {
	let n = t.name.trim();
	if (!n) throw new l("invalid_route_name", "Route name cannot be empty.");
	return n !== e.name && (e.name = n, !0);
}
function Ft(e, t) {
	return Object.assign(e.style, U(t.style)), !0;
}
function It(e, t) {
	return e.labels ??= {}, Object.assign(e.labels, t.labels), !0;
}
function Lt(e) {
	return $(e), e.waypoints.length < 2 ? !1 : (e.waypoints.reverse(), Cn(e, new Set(e.segments.map(({ id: e }) => e))), !0);
}
function Rt(e, t, n) {
	if ($(e), e.closed) return !1;
	if (e.waypoints.length < 2) throw new l("insufficient_waypoints", "A loop requires at least two waypoints.");
	if (e.closed = !0, t.returnLeg) {
		let r = e.waypoints[0], i = e.waypoints.at(-1);
		e.segments.push(U({
			id: n.createId(),
			startWaypointId: i.id,
			endWaypointId: r.id,
			...t.returnLeg
		}));
	}
	return !0;
}
function zt(e) {
	if ($(e), !e.closed) return !1;
	e.closed = !1;
	let t = e.waypoints[0], n = e.waypoints.at(-1);
	return t && n && Cn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: r }) => e === n.id && r === t.id).map(({ id: e }) => e))), !0;
}
function Bt(e) {
	return !e.closed && !e.geometryLocked && e.waypoints.length === 0 && e.segments.length === 0 && e.sections.length === 0 && e.markers.length === 0 && (e.variants?.length ?? 0) === 0 ? !1 : (e.closed = !1, e.geometryLocked = !1, e.waypoints = [], e.segments = [], e.sections = [], e.markers = [], e.variants = [], delete e.activeVariantId, delete e.variantNetwork, !0);
}
function Vt(e, t) {
	return e.geometryLocked !== t.locked && (e.geometryLocked = t.locked, !0);
}
function Ht(e, t, n) {
	$(e);
	let r = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name },
		...t.data === void 0 ? {} : { data: t.data }
	};
	return e.waypoints.push(U(r)), !0;
}
function Ut(e, t, n) {
	$(e);
	let r = e.segments.find(({ id: e }) => e === t.segmentId);
	if (!r) throw new l("segment_not_found", `Segment ${t.segmentId} was not found.`);
	let i = e.waypoints.findIndex(({ id: e }) => e === r.startWaypointId);
	if (i === -1) throw new l("invalid_route_segment", `Segment ${r.id} references an unknown waypoint.`);
	let a = {
		id: n.createId(),
		coordinate: t.coordinate,
		...t.name === void 0 ? {} : { name: t.name },
		...t.data === void 0 ? {} : { data: t.data }
	};
	return e.waypoints.splice(i + 1, 0, U(a)), Wt(e, r, a, n.createId()), !0;
}
function Wt(e, t, n, r) {
	let i = et(t.geometry, n.coordinate), a = tt(t.geometry, 0, i), o = tt(t.geometry, i, 1), s = e.waypoints.find(({ id: e }) => e === t.startWaypointId)?.coordinate, c = e.waypoints.find(({ id: e }) => e === t.endWaypointId)?.coordinate, l = e.segments.findIndex(({ id: e }) => e === t.id);
	e.segments.splice(l, 1, U({
		id: t.id,
		startWaypointId: t.startWaypointId,
		endWaypointId: n.id,
		geometry: Gt(a, n.coordinate, "end", s),
		...t.source ? { source: t.source } : {}
	}), U({
		id: r,
		startWaypointId: n.id,
		endWaypointId: t.endWaypointId,
		geometry: Gt(o, n.coordinate, "start", c),
		...t.source ? { source: t.source } : {}
	})), Kt(e, t.id, r, i);
}
function Gt(e, t, n, r) {
	let i = [...e.coordinates];
	return i.length === 0 && r ? {
		type: "LineString",
		coordinates: n === "start" ? [t, r] : [r, t]
	} : (n === "start" ? i[0] = t : i[i.length - 1] = t, {
		type: "LineString",
		coordinates: i
	});
}
function Kt(e, t, n, r) {
	let i = [...e.markers.map(({ anchor: e }) => e), ...e.sections.flatMap(({ start: e, end: t }) => [e, t])];
	for (let e of i) e.segmentId === t && (e.offset <= r ? e.offset = r === 0 ? 1 : e.offset / r : (e.segmentId = n, e.offset = r === 1 ? 0 : (e.offset - r) / (1 - r)));
}
function qt(e, t) {
	$(e);
	let n = e.waypoints.find(({ id: e }) => e === t.waypointId);
	if (!n) throw new l("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	let { latitude: r, longitude: i } = t.coordinate;
	return n.coordinate.latitude === r && n.coordinate.longitude === i ? !1 : (n.coordinate = U(t.coordinate), !0);
}
function Jt(e, t) {
	$(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new l("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	return e.waypoints.splice(n, 1), Cn(e, new Set(e.segments.filter(({ startWaypointId: e, endWaypointId: n }) => e === t.waypointId || n === t.waypointId).map(({ id: e }) => e))), !0;
}
function Yt(e, t) {
	$(e);
	let n = e.waypoints.findIndex(({ id: e }) => e === t.waypointId);
	if (n === -1) throw new l("waypoint_not_found", `Waypoint ${t.waypointId} was not found.`);
	if (!Number.isInteger(t.toIndex) || t.toIndex < 0 || t.toIndex >= e.waypoints.length) throw new l("invalid_waypoint_index", `Waypoint index ${t.toIndex} is outside the route.`);
	if (n === t.toIndex) return !1;
	let [r] = e.waypoints.splice(n, 1);
	return r ? (e.waypoints.splice(t.toIndex, 0, r), Cn(e, new Set(e.segments.map(({ id: e }) => e))), !0) : !1;
}
function Xt(e, t, n) {
	let r = t.label.trim();
	if (!r) throw new l("invalid_route_name", "Annotation type label cannot be empty.");
	let i = {
		id: n.createId(),
		label: r,
		color: t.color,
		...t.icon?.trim() ? { icon: t.icon.trim() } : {},
		...t.markerPresentation ? { markerPresentation: t.markerPresentation } : {}
	};
	return e.annotationTypes.push(U(i)), !0;
}
function Zt(e, t) {
	let n = e.annotationTypes.find(({ id: e }) => e === t.annotationTypeId);
	if (!n) throw X(t.annotationTypeId);
	let r = !1;
	if (t.label !== void 0) {
		let e = t.label.trim();
		if (!e) throw new l("invalid_route_name", "Annotation type label cannot be empty.");
		n.label !== e && (n.label = e, r = !0);
	}
	if (t.color !== void 0 && n.color !== t.color && (n.color = t.color, r = !0), t.icon === null && n.icon !== void 0 && (delete n.icon, r = !0), typeof t.icon == "string") {
		let e = t.icon.trim();
		n.icon !== e && (n.icon = e, r = !0);
	}
	return t.markerPresentation === null && n.markerPresentation !== void 0 ? (delete n.markerPresentation, r = !0) : t.markerPresentation && JSON.stringify(t.markerPresentation) !== JSON.stringify(n.markerPresentation) && (n.markerPresentation = U(t.markerPresentation), r = !0), r;
}
function Qt(e, t) {
	let n = e.annotationTypes.findIndex(({ id: e }) => e === t.annotationTypeId);
	if (n === -1) throw X(t.annotationTypeId);
	if (e.sections.some(({ annotationTypeId: e }) => e === t.annotationTypeId) || e.markers.some(({ annotationTypeId: e }) => e === t.annotationTypeId)) throw new l("annotation_type_in_use", `Annotation type ${t.annotationTypeId} is in use.`);
	return e.annotationTypes.splice(n, 1), !0;
}
function X(e) {
	return new l("annotation_type_not_found", `Annotation type ${e} was not found.`);
}
function $t(e, t, n) {
	cn(e, t.anchor), sn(e, t.annotationTypeId);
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
	return e.markers.push(U(r)), t.variantScope === "all" && rn(e, r), !0;
}
function en(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new l("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = !1;
	if (t.kind === null && n.kind !== void 0 ? (delete n.kind, r = !0) : typeof t.kind == "string" && t.kind !== n.kind && (n.kind = t.kind, r = !0), t.anchor && (cn(e, t.anchor), (n.anchor.segmentId !== t.anchor.segmentId || n.anchor.offset !== t.anchor.offset) && (n.anchor = U(t.anchor), r = !0)), t.annotationTypeId === null && n.annotationTypeId !== void 0 ? (delete n.annotationTypeId, r = !0) : typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId && (sn(e, t.annotationTypeId), n.annotationTypeId = t.annotationTypeId, r = !0), t.label === null && n.label !== void 0) delete n.label, r = !0;
	else if (typeof t.label == "string") {
		let e = t.label.trim();
		n.label !== e && (n.label = e, r = !0);
	}
	return t.presentation === null && n.presentation !== void 0 ? (delete n.presentation, r = !0) : t.presentation && JSON.stringify(t.presentation) !== JSON.stringify(n.presentation) && (n.presentation = U(t.presentation), r = !0), t.data === null && n.data !== void 0 ? (delete n.data, r = !0) : t.data && JSON.stringify(t.data) !== JSON.stringify(n.data) && (n.data = t.data, r = !0), r && an(e, n), r;
}
function tn(e, t) {
	let n = e.markers.find(({ id: e }) => e === t.markerId);
	if (!n) throw new l("marker_not_found", `Marker ${t.markerId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) q(e, t);
	let a = on(e.segments, n.anchor);
	if (a === void 0) throw new l("invalid_route_anchor", "Marker anchor must be on the route.");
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
		let c = t.id === e.activeVariantId ? n.anchor : Z(e, t, [a, a], [n.anchor, n.anchor])?.[0];
		if (!c) throw new l("invalid_route_anchor", `Marker could not be placed on route ${t.name}.`);
		let u = U({
			...s,
			anchor: c
		});
		r ? (Object.assign(r, u), o || delete r.variantScope) : (t.markers ??= [], t.markers.push(u));
	}
	return o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, n.variantIds = [...i], !0;
}
function nn(e, t) {
	let n = e.markers.findIndex(({ id: e }) => e === t.markerId);
	if (n === -1) throw new l("marker_not_found", `Marker ${t.markerId} was not found.`);
	let [r] = e.markers.splice(n, 1);
	if (r?.variantIds) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.markers = t.markers?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function rn(e, t) {
	let n = on(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = Z(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && (r.markers ??= [], r.markers.push(U({
			...t,
			anchor: i
		})));
	}
}
function an(e, t) {
	if (!t.variantIds) return;
	let n = on(e.segments, t.anchor);
	if (n !== void 0) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId || !t.variantIds.includes(r.id)) continue;
		let i = r.markers?.find(({ id: e }) => e === t.id), a = Z(e, r, [n, n], [t.anchor, t.anchor])?.[0];
		i && a && (Object.assign(i, U({
			...t,
			anchor: a
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function on(e, t) {
	let n = e.map(({ geometry: e }) => W(e)), r = n.reduce((e, t) => e + t, 0), i = e.findIndex(({ id: e }) => e === t.segmentId);
	if (r !== 0 && i !== -1) return (n.slice(0, i).reduce((e, t) => e + t, 0) + (n[i] ?? 0) * t.offset) / r;
}
function sn(e, t) {
	if (t !== void 0 && !e.annotationTypes.some(({ id: e }) => e === t)) throw X(t);
}
function cn(e, t) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId) || !pn(t.offset)) throw new l("invalid_route_anchor", "Marker anchor must be on the route.");
}
function ln(e, t, n) {
	if (!e.segments.some(({ id: e }) => e === t.segmentId)) throw new l("segment_not_found", `Segment ${t.segmentId} was not found.`);
	return dn(e, {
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
function un(e, t, n) {
	return dn(e, t, n);
}
function dn(e, t, n) {
	let [r, i] = fn(e, t.start, t.end);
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
	return e.sections.push(U(a)), t.variantScope === "all" && yn(e, a), !0;
}
function fn(e, t, n) {
	let r = e.segments.findIndex(({ id: e }) => e === t.segmentId), i = e.segments.findIndex(({ id: e }) => e === n.segmentId);
	if (r === -1 || i === -1 || !pn(t.offset) || !pn(n.offset)) throw new l("invalid_route_anchor", "Section anchors must be on the route.");
	return r > i || r === i && t.offset > n.offset ? [n, t] : [t, n];
}
function pn(e) {
	return Number.isFinite(e) && e >= 0 && e <= 1;
}
function mn(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new l("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = !1;
	if (t.start || t.end) {
		let [i, a] = fn(e, t.start ?? n.start, t.end ?? n.end);
		(i.segmentId !== n.start.segmentId || i.offset !== n.start.offset || a.segmentId !== n.end.segmentId || a.offset !== n.end.offset) && (n.start = U(i), n.end = U(a), r = !0);
	}
	if (t.name === null && n.name !== void 0 && (delete n.name, r = !0), typeof t.name == "string") {
		let e = t.name.trim();
		n.name !== e && (n.name = e, r = !0);
	}
	if (t.style && Object.entries(t.style).some(([e, t]) => n.style?.[e] !== t) && (n.style ??= {}, Object.assign(n.style, U(t.style)), r = !0), t.annotationTypeId === null && n.annotationTypeId !== void 0) delete n.annotationTypeId, r = !0;
	else if (typeof t.annotationTypeId == "string" && t.annotationTypeId !== n.annotationTypeId) {
		if (!e.annotationTypes.some(({ id: e }) => e === t.annotationTypeId)) throw X(t.annotationTypeId);
		n.annotationTypeId = t.annotationTypeId, r = !0;
	}
	if (t.externalReferences !== void 0) {
		let e = t.externalReferences?.map(hn) ?? [];
		gn(n.externalReferences ?? [], e) || (e.length === 0 ? delete n.externalReferences : n.externalReferences = U(e), r = !0);
	}
	return r && t.applyTo === "linked" && bn(e, n), r;
}
function hn(e) {
	let t = e.providerId.trim(), n = e.externalId.trim(), r = e.url.trim();
	if (!t || !n || !r) throw new l("invalid_external_reference", "External references require a provider, identifier, and URL.");
	return {
		providerId: t,
		externalId: n,
		url: r,
		...e.label?.trim() ? { label: e.label.trim() } : {}
	};
}
function gn(e, t) {
	return e.length === t.length && e.every((e, n) => {
		let r = t[n];
		return r !== void 0 && e.providerId === r.providerId && e.externalId === r.externalId && e.url === r.url && e.label === r.label;
	});
}
function _n(e, t) {
	let n = e.sections.find(({ id: e }) => e === t.sectionId);
	if (!n) throw new l("section_not_found", `Section ${t.sectionId} was not found.`);
	let r = e.variants ?? [], i = new Set(t.variantIds);
	for (let t of i) q(e, t);
	let a = xn(e.segments, n);
	if (!a) throw new l("invalid_route_anchor", "Section anchors must be on the route.");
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
		let c = t.id === e.activeVariantId ? [n.start, n.end] : Z(e, t, a, [n.start, n.end]);
		if (!c) throw new l("invalid_route_anchor", `Section could not be placed on route ${t.name}.`);
		let u = U({
			...s,
			start: c[0],
			end: c[1]
		});
		r ? (Object.assign(r, u), o || delete r.variantScope) : (t.sections ??= [], t.sections.push(u));
	}
	let c = e.activeVariantId;
	return c && !i.has(c) ? e.sections = e.sections.filter(({ id: e }) => e !== n.id) : o ? n.variantScope = "all" : n.variantScope !== void 0 && delete n.variantScope, !0;
}
function vn(e, t) {
	let n = e.sections.findIndex(({ id: e }) => e === t.sectionId);
	if (n === -1) throw new l("section_not_found", `Section ${t.sectionId} was not found.`);
	let [r] = e.sections.splice(n, 1);
	if (r) for (let t of e.variants ?? []) t.id !== e.activeVariantId && (t.sections = t.sections?.filter(({ id: e }) => e !== r.id));
	return !0;
}
function yn(e, t) {
	let n = xn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = Z(e, r, n, [t.start, t.end]);
		i && (r.sections ??= [], r.sections.push(U({
			...t,
			start: i[0],
			end: i[1]
		})));
	}
}
function bn(e, t) {
	let n = xn(e.segments, t);
	if (n) for (let r of e.variants ?? []) {
		if (r.id === e.activeVariantId) continue;
		let i = r.sections?.find(({ id: e }) => e === t.id), a = Z(e, r, n, [t.start, t.end]);
		i && a && (Object.assign(i, U({
			...t,
			start: a[0],
			end: a[1]
		})), t.variantScope === void 0 && delete i.variantScope);
	}
}
function xn(e, t) {
	let n = e.map(({ geometry: e }) => W(e)), r = n.reduce((e, t) => e + t, 0);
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
			length: W(n.geometry)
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
	if (c && l) return Sn(t, c, l);
}
function Q(e, t, n) {
	let r = e.variantNetwork, i = e.segments.find(({ id: e }) => e === n.segmentId), a = i ? nt(i.geometry, n.offset) : void 0;
	if (!r || !a) return;
	let o;
	for (let { segmentId: e, direction: n } of t.traversal ?? []) {
		let t = r.segments.find(({ id: t }) => t === e);
		if (!t) continue;
		let i = et(t.geometry, a), s = nt(t.geometry, i);
		if (!s) continue;
		let c = G(a, s);
		(!o || c < o.distanceMeters) && (o = {
			anchor: {
				segmentId: e,
				offset: n === "forward" ? i : 1 - i
			},
			distanceMeters: c
		});
	}
	return o && o.distanceMeters <= pt ? o.anchor : void 0;
}
function Sn(e, t, n) {
	let r = e.traversal ?? [], i = r.findIndex(({ segmentId: e }) => e === t.segmentId), a = r.findIndex(({ segmentId: e }) => e === n.segmentId);
	return i > a || i === a && t.offset > n.offset ? [n, t] : [t, n];
}
function Cn(e, t) {
	e.segments = e.segments.filter(({ id: e }) => !t.has(e)), e.sections = e.sections.filter(({ start: e, end: n }) => !t.has(e.segmentId) && !t.has(n.segmentId)), e.markers = e.markers.filter(({ anchor: e }) => !t.has(e.segmentId));
}
function $(e) {
	if (e.geometryLocked) throw new l("geometry_locked", "Route geometry is locked.");
}
function wn(e) {
	throw Error(`Unhandled command: ${JSON.stringify(e)}`);
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/editor/route-editor.ts
var Tn = class {
	#e;
	#t = new Je();
	#n = /* @__PURE__ */ new Set();
	#r;
	#i;
	constructor(e, t = {}) {
		this.#e = P(n(e), !0), this.#r = t.createId ?? (() => crypto.randomUUID()), this.#i = t.now ?? (() => /* @__PURE__ */ new Date());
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
		let n = this.#e, [r, i, a] = Ke(this.#e, (t) => {
			mt(t, e, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, En(e) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "command",
			command: e
		}), r;
	}
	executeAll(e, t = {}) {
		let n = this.#e, [r, i, a] = Ke(this.#e, (t) => {
			for (let n of e) mt(t, n, {
				createId: this.#r,
				now: () => this.#i().toISOString()
			});
		});
		return t.history !== "ignore" && this.#t.record(i, a, t.historyGroup, e.some(En) ? n : void 0), this.#e = r, r !== n && this.#a({
			type: "commands",
			commands: e
		}), r;
	}
	replaceDocument(e) {
		return this.#e = P(n(e), !0), this.#t.clear(), this.#a({ type: "document.replace" }), this.#e;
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
function En(e) {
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
export { G as a, Ze as c, tt as i, t as l, nt as n, W as o, et as r, Xe as s, Tn as t, e as u };

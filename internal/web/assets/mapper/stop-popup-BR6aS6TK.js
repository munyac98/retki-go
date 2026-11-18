import { S as e, T as t, _ as n, f as r, i, m as a, n as o, o as s, r as c, s as l, v as u, w as d, x as f, y as p } from "./client-DWuVMq92.js";
import { a as m, c as h, i as g, n as _, o as v, s as y, u as ee } from "./mapper-shared-D9TN81mb.js";
import { i as b, n as te, r as ne, t as x } from "./mapbox-global-C6vdzS76.js";
//#region web/mapper/upstream/packages/map-gl/src/layer-ids.ts
var S = "the-mapper-route-alternatives", re = "the-mapper-route-alternatives-casing", ie = "the-mapper-route-alternatives", ae = "the-mapper-route-alternatives-labels", C = "the-mapper-route-alternatives-hit-area", w = "the-mapper-route", T = "the-mapper-route-shadow", oe = "the-mapper-route-casing", E = "the-mapper-route", D = "the-mapper-route-pattern", O = "the-mapper-route-arrows", k = "the-mapper-route-label", A = "the-mapper-route-overlays", se = "the-mapper-route-overlays-dashed", j = "the-mapper-route-overlays-dotted", M = "the-mapper-direction-", N = "the-mapper-pattern-", P = "the-mapper-route-drag", ce = "the-mapper-route-drag", le = "the-mapper-route-hit-area", F = "the-mapper-route-hit-area", I = "the-mapper-sections", L = "the-mapper-section-casing", ue = "the-mapper-sections", de = "the-mapper-section-patterns", R = "the-mapper-section-labels", z = "the-mapper-section-boundaries", B = "the-mapper-section-boundary-shadows", V = "the-mapper-section-boundaries", H = "the-mapper-section-boundary-labels", U = "the-mapper-markers", W = "the-mapper-marker-shadows", G = "the-mapper-markers", fe = "the-mapper-marker-assets", pe = "the-mapper-marker-overlap-assets", me = "the-mapper-marker-labels", he = "the-mapper-marker-text", ge = "the-mapper-marker-asset-", K = "the-mapper-waypoints", q = "the-mapper-waypoint-hit-area", _e = "the-mapper-waypoint-shadows", ve = "the-mapper-waypoints", ye = "the-mapper-waypoint-labels";
//#endregion
//#region web/mapper/playback-arrows.ts
function be(e, t) {
	let n = !1;
	function r() {
		if (!e.getLayer("the-mapper-route-arrows")) return;
		let r = !n && t().style.direction?.enabled !== !1 ? "visible" : "none";
		e.getLayoutProperty("the-mapper-route-arrows", "visibility") !== r && e.setLayoutProperty(O, "visibility", r);
	}
	return e.on("styledata", r), {
		setPlaying(e) {
			n = e, r();
		},
		destroy() {
			e.off("styledata", r), n = !1, r();
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/document/route-document.ts
function xe({ id: e, name: t = "Untitled route", now: n = /* @__PURE__ */ new Date() }) {
	let r = n.toISOString();
	return {
		schemaVersion: 1,
		id: e,
		name: t,
		closed: !1,
		geometryLocked: !1,
		waypoints: [],
		segments: [],
		sections: [],
		annotationTypes: [],
		markers: [],
		variants: [],
		style: {},
		createdAt: r,
		updatedAt: r
	};
}
//#endregion
//#region web/mapper/upstream/packages/engine/src/geo/coordinate.ts
function Se(e, t) {
	if (!Number.isFinite(e) || e < -180 || e > 180) throw RangeError("Longitude must be between -180 and 180 degrees.");
	if (!Number.isFinite(t) || t < -90 || t > 90) throw RangeError("Latitude must be between -90 and 90 degrees.");
	return {
		latitude: t,
		longitude: e
	};
}
function Ce(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => ({
		coordinate: n,
		...e.elevations?.length === e.geometry.coordinates.length ? { elevation: e.elevations[r + +!!t] } : {}
	})));
}
function we(e, t = [], n = 1) {
	if (!Number.isInteger(n) || n < 1 || n > 50 || t.length > 8) throw Error("Use up to 8 circuits and 1–50 total laps.");
	if (n > 1 && t.length) throw Error("Use circuit sections or whole-route laps, not both.");
	let r = [0], i = [0], a = e.length > 1;
	for (let t = 0; t < e.length; t++) Number.isFinite(e[t].elevation) || (a = !1), t && (r.push(r[t - 1] + m(e[t - 1].coordinate, e[t].coordinate)), i.push(i[t - 1] + Math.max(0, (e[t].elevation ?? 0) - (e[t - 1].elevation ?? 0))));
	let o = r.at(-1) ?? 0, s = (t) => {
		let n = 0, o = Math.max(0, e.length - 1);
		for (; n < o;) {
			let e = n + o >>> 1;
			r[e] < t ? n = e + 1 : o = e;
		}
		if (!e[n]) throw Error("Draw a route before adding circuit laps.");
		if (Math.abs(r[n] - t) < 1e-7) return {
			point: a ? e[n] : { coordinate: e[n].coordinate },
			rise: i[n]
		};
		let s = Math.max(0, n - 1), c = r[n] - r[s], l = c > 0 ? (t - r[s]) / c : 0, u = e[s], d = e[n], f = d.coordinate.longitude - u.coordinate.longitude;
		return f > 180 && (f -= 360), f < -180 && (f += 360), {
			point: {
				coordinate: {
					longitude: (u.coordinate.longitude + f * l + 540) % 360 - 180,
					latitude: u.coordinate.latitude + (d.coordinate.latitude - u.coordinate.latitude) * l
				},
				...a ? { elevation: u.elevation + (d.elevation - u.elevation) * l } : {}
			},
			rise: i[s] + Math.max(0, (d.elevation ?? 0) - (u.elevation ?? 0)) * l
		};
	}, c = [], l = 0;
	for (let e of [...t].sort((e, t) => e.startOffset - t.startOffset)) {
		if (!Number.isFinite(e.startOffset) || !Number.isFinite(e.endOffset) || e.startOffset < l || e.startOffset < 0 || e.endOffset > 1 || e.endOffset <= e.startOffset || !Number.isInteger(e.laps) || e.laps < 2 || e.laps > 50) throw Error("Choose separate circuit ranges and 2–50 total laps.");
		let t = e.startOffset * o, n = e.endOffset * o;
		if (n - t < 50) throw Error("Select a complete circuit at least 50 m long.");
		if (m(s(t).point.coordinate, s(n).point.coordinate) > 20) throw Error("This selection doesn’t form a loop. Choose where the loop starts and finishes on the map, or draw its return leg first.");
		e.startOffset > l && c.push({
			startOffset: l,
			endOffset: e.startOffset
		});
		for (let t = 0; t < e.laps; t++) c.push({
			startOffset: e.startOffset,
			endOffset: e.endOffset
		});
		l = e.endOffset;
	}
	if (t.length) l < 1 && c.push({
		startOffset: l,
		endOffset: 1
	});
	else for (let e = 0; e < n; e++) c.push({
		startOffset: 0,
		endOffset: 1
	});
	if (n > 1 && e.length > 1 && m(e[0].coordinate, e.at(-1).coordinate) > 20) throw Error("Close the route before repeating the whole route.");
	let u = 0, d = 0, f = 0, p, h = c.map((e) => {
		let t = e.startOffset * o, n = e.endOffset * o, i = s(t), a = s(n);
		p && (u += m(p.coordinate, i.point.coordinate), d += Math.max(0, (i.point.elevation ?? 0) - (p.elevation ?? 0)));
		let c = u;
		u += n - t, d += a.rise - i.rise, p = a.point;
		let l = (e, t) => {
			let n = 0, i = r.length;
			for (; n < i;) {
				let a = n + i >>> 1;
				r[a] < e || t && r[a] === e ? n = a + 1 : i = a;
			}
			return n;
		}, h = l(t, !0), g = l(n, !1);
		return f += 2 + Math.max(0, g - h), {
			...e,
			startM: t,
			endM: n,
			outputStartM: c,
			outputEndM: u,
			first: h,
			after: g,
			start: i.point,
			end: a.point
		};
	});
	if (f > 2e5) throw Error("Reduce the laps: GPX exports support up to 200,000 points.");
	return {
		baseDistance: o,
		distanceMeters: u,
		gainMeters: a ? d : void 0,
		pointCount: f,
		spans: h,
		pointAtOffset: (e) => s(Math.max(0, Math.min(1, e)) * o).point,
		points: () => h.flatMap((t) => [
			t.start,
			...e.slice(t.first, t.after).map((e) => a ? e : { coordinate: e.coordinate }),
			t.end
		])
	};
}
//#endregion
//#region web/mapper/presentation-settings.ts
var Te = "retki.presentation", Ee = {
	version: 1,
	enabled: !1,
	repeat: "loop",
	cursor: "dot",
	speed: 4,
	bpm: 128,
	intensity: .2,
	beatOffset: 0,
	music: null,
	custom: null
};
function De(e, t = !1) {
	return typeof e == "string" && e.length < 3145728 && (t ? /^data:image\/(?:png|gif);base64,[A-Za-z0-9+/]+={0,2}$/ : /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/).test(e);
}
function Oe(e) {
	return !!e && typeof e == "object" && !Array.isArray(e);
}
function ke(e, t, n, r) {
	return typeof e == "number" && Number.isFinite(e) && e >= t && e <= n ? e : r;
}
function Ae(e) {
	let t = e.extensions?.[Te];
	if (!t || t.version !== 1) return Ee;
	let n = null, r = t.custom;
	Oe(r) && De(r.image, !0) && De(r.still) && (n = {
		image: r.image,
		still: r.still,
		size: ke(r.size, 16, 64, 28),
		offset: ke(r.offset, -32, 32, -7),
		circle: r.circle === !0,
		flip: r.flip === !0
	});
	let i = l.find((e) => e.id === t.cursor)?.id ?? "dot";
	t.cursor === "custom" && n && (i = "custom");
	let a = null, o = t.music;
	return Oe(o) && typeof o.videoId == "string" && /^[\w-]{11}$/.test(o.videoId) && typeof o.start == "number" && Number.isInteger(o.start) && o.start >= 0 && o.start <= 86400 && typeof o.duration == "number" && Number.isInteger(o.duration) && o.duration >= 5 && o.duration <= 120 && (a = {
		videoId: o.videoId,
		start: o.start,
		duration: o.duration
	}), {
		version: 1,
		enabled: t.enabled === !0,
		repeat: t.repeat === "once" ? "once" : "loop",
		cursor: i,
		speed: ke(t.speed, .5, 16, 4),
		bpm: ke(t.bpm, 40, 240, 128),
		intensity: ke(t.intensity, 0, .6, .2),
		beatOffset: ke(t.beatOffset, 0, 120, 0),
		music: a,
		custom: n
	};
}
function je(e) {
	return !e?.imageData || !e.stillData ? null : {
		image: e.imageData,
		still: e.stillData,
		size: e.size,
		offset: e.offset,
		circle: e.circle,
		flip: e.flip
	};
}
function Me(e) {
	return e ? {
		url: e.image,
		stillURL: e.still,
		imageData: e.image,
		stillData: e.still,
		size: e.size,
		offset: e.offset,
		circle: e.circle,
		flip: e.flip
	} : null;
}
function Ne(e) {
	return {
		choice: e.enabled ? e.cursor : "dot",
		custom: Me(e.custom)
	};
}
//#endregion
//#region web/mapper/PlaybackButtons.tsx
var J = i();
function Pe({ name: e }) {
	let t;
	switch (e) {
		case "play":
			t = /* @__PURE__ */ (0, J.jsx)("path", {
				d: "m8 5 11 7-11 7Z",
				fill: "currentColor",
				stroke: "none"
			});
			break;
		case "pause":
			t = /* @__PURE__ */ (0, J.jsx)(J.Fragment, { children: /* @__PURE__ */ (0, J.jsx)("path", {
				d: "M8 5v14M16 5v14",
				strokeWidth: "3"
			}) });
			break;
		case "restart":
			t = /* @__PURE__ */ (0, J.jsxs)(J.Fragment, { children: [/* @__PURE__ */ (0, J.jsx)("path", { d: "M4 10a8 8 0 1 1 1 8" }), /* @__PURE__ */ (0, J.jsx)("path", { d: "M4 4v6h6" })] });
			break;
		case "once":
			t = /* @__PURE__ */ (0, J.jsxs)(J.Fragment, { children: [/* @__PURE__ */ (0, J.jsx)("circle", {
				cx: "12",
				cy: "12",
				r: "9"
			}), /* @__PURE__ */ (0, J.jsx)("path", { d: "m10 10 2-2v8m-2 0h4" })] });
			break;
		case "loop": t = /* @__PURE__ */ (0, J.jsx)("path", { d: "M12 12c-3-5-8-5-8 0s5 5 8 0 8-5 8 0-5 5-8 0Z" });
	}
	return /* @__PURE__ */ (0, J.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		focusable: "false",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: t
	});
}
function Fe({ playing: e, disabled: t = !1, restartDisabled: n = !1, repeat: r, onRepeatChange: i, onPlayPause: a, onRestart: o, subject: s = "route", showRepeat: c = !0 }) {
	let l = `${e ? "Pause" : "Play"} ${s}`;
	return /* @__PURE__ */ (0, J.jsxs)("div", {
		className: "route-playback-controls",
		role: "group",
		"aria-label": `${s} playback`,
		children: [
			/* @__PURE__ */ (0, J.jsx)("button", {
				type: "button",
				className: "route-playback-controls__play",
				"aria-label": l,
				title: l,
				"aria-pressed": e,
				disabled: t,
				onClick: a,
				children: /* @__PURE__ */ (0, J.jsx)(Pe, { name: e ? "pause" : "play" })
			}),
			/* @__PURE__ */ (0, J.jsx)("button", {
				type: "button",
				"aria-label": `Restart ${s}`,
				title: `Restart ${s}`,
				disabled: t || n,
				onClick: o,
				children: /* @__PURE__ */ (0, J.jsx)(Pe, { name: "restart" })
			}),
			c && /* @__PURE__ */ (0, J.jsxs)(J.Fragment, { children: [
				/* @__PURE__ */ (0, J.jsx)("span", {
					className: "route-playback-controls__separator",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, J.jsx)("button", {
					type: "button",
					"aria-label": "Play once",
					title: "Play once",
					"aria-pressed": r === "once",
					onClick: () => i("once"),
					children: /* @__PURE__ */ (0, J.jsx)(Pe, { name: "once" })
				}),
				/* @__PURE__ */ (0, J.jsx)("button", {
					type: "button",
					"aria-label": "Loop continuously",
					title: "Loop continuously",
					"aria-pressed": r === "loop",
					onClick: () => i("loop"),
					children: /* @__PURE__ */ (0, J.jsx)(Pe, { name: "loop" })
				})
			] })
		]
	});
}
//#endregion
//#region web/mapper/PaceSectionPicker.tsx
var Ie = o();
function Le({ options: e, selection: t, start: n, end: r, maxKm: i, onChange: a, onStartChange: o, onEndChange: s }) {
	let c = e.filter((e) => e.id !== "all"), l = c.some((e) => e.id === t);
	return /* @__PURE__ */ (0, J.jsxs)("fieldset", {
		className: "pace-section-picker",
		children: [
			/* @__PURE__ */ (0, J.jsx)("legend", { children: "Compare" }),
			/* @__PURE__ */ (0, J.jsxs)("div", {
				className: "pace-section-picker__modes",
				children: [
					/* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						"aria-pressed": t === "all",
						onClick: () => a("all"),
						children: "Whole route"
					}),
					/* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						"aria-pressed": t === "custom",
						onClick: () => a("custom"),
						children: "Custom distance"
					}),
					c.length > 0 && /* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						"aria-pressed": l,
						onClick: () => a(l ? t : c[0].id),
						children: "Saved sections"
					})
				]
			}),
			t === "custom" && /* @__PURE__ */ (0, J.jsxs)("div", {
				className: "pace-section-picker__distances",
				children: [/* @__PURE__ */ (0, J.jsxs)("label", { children: ["Start · km", /* @__PURE__ */ (0, J.jsx)("input", {
					"aria-label": "Comparison start distance",
					type: "number",
					min: "0",
					max: i,
					step: "any",
					value: n,
					onChange: (e) => o(e.target.value)
				})] }), /* @__PURE__ */ (0, J.jsxs)("label", { children: ["Finish · km", /* @__PURE__ */ (0, J.jsx)("input", {
					"aria-label": "Comparison finish distance",
					type: "number",
					min: "0",
					max: i,
					step: "any",
					value: r,
					onChange: (e) => s(e.target.value)
				})] })]
			}),
			l && /* @__PURE__ */ (0, J.jsxs)("label", { children: ["Saved section", /* @__PURE__ */ (0, J.jsx)("select", {
				value: t,
				onChange: (e) => a(e.target.value),
				children: c.map((e) => /* @__PURE__ */ (0, J.jsx)("option", {
					value: e.id,
					children: e.name
				}, e.id))
			})] })
		]
	});
}
//#endregion
//#region web/mapper/PaceRiderAppearance.tsx
var Y = c();
function Re({ index: e, avatar: t, image: n, size: i, onAvatar: o, onImage: s, onSize: c }) {
	let [u, d] = (0, Y.useState)(!1), [f, p] = (0, Y.useState)(""), m = (0, Y.useRef)(0);
	(0, Y.useEffect)(() => () => {
		m.current++;
	}, []);
	function h() {
		m.current++, d(!1), p("");
	}
	async function g(e) {
		let t = ++m.current;
		d(!0), p("");
		try {
			let n = await r(e);
			if (t !== m.current) {
				a(n);
				return;
			}
			s({
				...n,
				circle: !0,
				offset: 0,
				flip: !1
			});
		} catch (e) {
			t === m.current && p(e instanceof Error ? e.message : String(e));
		} finally {
			t === m.current && d(!1);
		}
	}
	return /* @__PURE__ */ (0, J.jsxs)("div", {
		className: "pace-appearance",
		children: [
			/* @__PURE__ */ (0, J.jsxs)("div", {
				className: "pace-appearance__choices",
				children: [
					/* @__PURE__ */ (0, J.jsxs)("label", { children: ["Marker", /* @__PURE__ */ (0, J.jsxs)("select", {
						"aria-label": `Rider ${e + 1} marker`,
						value: n ? "custom" : t,
						onChange: (e) => {
							e.target.value !== "custom" && (h(), s(null), o(e.target.value));
						},
						children: [n && /* @__PURE__ */ (0, J.jsx)("option", {
							value: "custom",
							children: "Custom image"
						}), l.map((e) => /* @__PURE__ */ (0, J.jsx)("option", {
							value: e.id,
							children: e.label
						}, e.id))]
					})] }),
					/* @__PURE__ */ (0, J.jsxs)("label", {
						className: "pace-appearance__upload",
						children: [u ? "Replace image…" : "Upload image", /* @__PURE__ */ (0, J.jsx)("input", {
							"aria-label": `Rider ${e + 1} custom image`,
							type: "file",
							accept: "image/png,image/jpeg,image/webp,image/gif",
							onChange: (e) => {
								let t = e.target.files?.[0];
								e.target.value = "", t && g(t);
							}
						})]
					}),
					n && /* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						onClick: () => {
							h(), s(null);
						},
						children: "Remove image"
					})
				]
			}),
			/* @__PURE__ */ (0, J.jsxs)("label", {
				className: "pace-comparison__size",
				children: [
					"Marker size ",
					/* @__PURE__ */ (0, J.jsxs)("output", { children: [i, " px"] }),
					/* @__PURE__ */ (0, J.jsx)("input", {
						"aria-label": `Rider ${e + 1} marker size`,
						type: "range",
						min: "16",
						max: "48",
						step: "2",
						value: i,
						onChange: (e) => c(Number(e.target.value))
					})
				]
			}),
			n && /* @__PURE__ */ (0, J.jsxs)("label", {
				className: "pace-appearance__crop",
				children: [/* @__PURE__ */ (0, J.jsx)("input", {
					type: "checkbox",
					checked: n.circle,
					onChange: (e) => s({
						...n,
						circle: e.target.checked
					})
				}), "Circle crop"]
			}),
			u && /* @__PURE__ */ (0, J.jsx)("p", {
				role: "status",
				children: "Preparing image…"
			}),
			f && /* @__PURE__ */ (0, J.jsx)("p", {
				className: "pace-appearance__error",
				role: "alert",
				children: f
			}),
			/* @__PURE__ */ (0, J.jsx)("small", { children: "PNG, JPG, WebP or GIF · up to 2 MB · 2048 × 2048 max. Kept on this page only." })
		]
	});
}
//#endregion
//#region web/mapper/use-pace-images.ts
function ze(e) {
	let [t, n] = (0, Y.useState)({}), r = (0, Y.useRef)({}), i = (0, Y.useCallback)((e, t) => {
		let i = r.current[e], o = { ...r.current };
		t ? o[e] = t : delete o[e], r.current = o, n(o), i && i.url !== t?.url && a(i);
	}, []);
	return (0, Y.useEffect)(() => {
		let t = Object.keys(r.current).filter((t) => !e.some((e) => e.id === t));
		for (let e of t) i(e, null);
	}, [e, i]), (0, Y.useEffect)(() => () => {
		Object.values(r.current).forEach(a), r.current = {};
	}, []), {
		images: t,
		replace: i
	};
}
//#endregion
//#region web/mapper/pace-markers.ts
var Be = [
	"#285b4d",
	"#974b24",
	"#55549a",
	"#306b8b",
	"#8a395d",
	"#6e651e"
];
function Ve(e, t, n, r) {
	let i = t.map((t, i) => {
		let a = document.createElement("div");
		a.className = "pace-map-rider", a.style.setProperty("--rider-color", Be[i % Be.length]), a.style.setProperty("--rider-label-offset", `${i * 16}px`);
		let o = document.createElement("span");
		o.className = "pace-map-rider__label", o.textContent = `${t.name} · ${t.speedKph} km/h`, o.title = `${t.name} · ${t.speedKph} km/h`;
		let c = document.createElement("span");
		c.className = "pace-map-rider__art";
		let l = null;
		function u(e) {
			if (l = e, c.replaceChildren(), c.style.transform = "", e) {
				let t = document.createElement("img");
				t.src = r ? e.stillURL : e.url, t.alt = "", t.draggable = !1, t.className = e.circle ? "is-circle" : "", t.style.imageRendering = "auto", c.append(t);
			} else c.innerHTML = s(t.avatar, !r);
		}
		u(null), a.append(o, c);
		let d = n(a, [0, 0]), f = !1, p;
		return {
			id: t.id,
			show(t) {
				let n = e.project([t.point.lng, t.point.lat]).x;
				(!l || l.flip) && p !== void 0 && Math.abs(n - p) > 1 && (c.style.transform = `scaleX(${n < p ? -1 : 1})`), p = n, d.setLngLat([t.point.lng, t.point.lat]), f ||= (d.addTo(e), !0), a.classList.toggle("is-finished", t.finished);
			},
			image(e) {
				e !== l && u(e);
			},
			resize(e) {
				a.style.setProperty("--rider-size", `${e}px`);
			},
			destroy() {
				d.remove();
			}
		};
	});
	return {
		images(e) {
			for (let t of i) t.image(e[t.id] ?? null);
		},
		resize(e) {
			for (let t of i) t.resize(e[t.id] ?? 24);
		},
		show(e) {
			for (let t of e) i.find((e) => e.id === t.id)?.show(t);
		},
		destroy() {
			i.forEach((e) => e.destroy());
		}
	};
}
//#endregion
//#region web/mapper/PaceComparison.tsx
var He = [];
function Ue({ points: t, getMap: r, splits: i = He, onStart: a, onControls: o, fitPadding: c, onPlaying: l, enabled: d = !0, controlsHost: m }) {
	let [h, g] = (0, Y.useState)(!1), [_, v] = (0, Y.useState)(!1), [y, ee] = (0, Y.useState)(2), [b, te] = (0, Y.useState)("all"), [ne, x] = (0, Y.useState)(() => p.map((e) => ({
		...e,
		speed: String(e.speedKph)
	}))), [S, re] = (0, Y.useState)(null), { images: ie, replace: ae } = ze(ne), [C, w] = (0, Y.useState)("once"), [T, oe] = (0, Y.useState)({}), [E, D] = (0, Y.useState)(0), [O, k] = (0, Y.useState)(""), [A, se] = (0, Y.useState)(!1), j = (0, Y.useMemo)(() => u(t), [t]), M = Number((j.total / 1e3).toFixed(3)), [N, P] = (0, Y.useState)("0"), [ce, le] = (0, Y.useState)(String(M));
	(0, Y.useEffect)(() => {
		P("0"), le(String(M)), te("all");
	}, [j]);
	let F = [{
		id: "all",
		name: "Whole route",
		start: 0,
		end: 1
	}, ...i], I = b === "custom", L = Number(N), ue = Number(ce), de = !I || N.trim() !== "" && ce.trim() !== "" && Number.isFinite(L) && Number.isFinite(ue) && L >= 0 && ue > L && ue <= M && L * 1e3 < j.total, R = I ? {
		id: "custom",
		name: `${N}–${ce} km`,
		start: 0,
		end: 1
	} : F.find((e) => e.id === b) ?? F[0], z = I ? L * 1e3 : R.start * j.total, B = I ? Math.min(ue * 1e3, j.total) : R.end * j.total, V = de ? B - z : 0, H = ne.every((e) => e.name.trim().length > 0 && e.name.length <= 40 && e.speed.trim() !== "" && Number.isFinite(Number(e.speed)) && Number(e.speed) >= 5 && Number(e.speed) <= 80), U = (0, Y.useMemo)(() => ne.map((e) => ({
		id: e.id,
		name: e.name.trim(),
		avatar: e.avatar,
		speedKph: Number(e.speed)
	})), [ne]), W = (0, Y.useRef)(null), G = (0, Y.useRef)(y);
	G.current = y;
	function fe() {
		let e = W.current;
		W.current = null, e && (e.player.destroy(), e.pins.destroy());
	}
	(0, Y.useEffect)(() => (fe(), D(0), k(""), fe), [
		j,
		U,
		z,
		B,
		h,
		d
	]), (0, Y.useEffect)(() => {
		W.current?.player.setRate(y);
	}, [y]), (0, Y.useEffect)(() => {
		W.current?.player.setRepeat(C);
	}, [C]), (0, Y.useEffect)(() => {
		W.current?.pins.resize(T);
	}, [T]), (0, Y.useEffect)(() => {
		W.current?.pins.images(ie);
	}, [ie]), (0, Y.useEffect)(() => (o?.({ pause: () => W.current?.player.pause() }), () => o?.(null)), [o]), (0, Y.useEffect)(() => {
		let e = window.matchMedia("(prefers-reduced-motion: reduce)"), t = () => {
			se(e.matches), e.matches && fe();
		}, n = () => {
			document.hidden && W.current?.player.pause();
		};
		return t(), e.addEventListener("change", t), document.addEventListener("visibilitychange", n), () => {
			e.removeEventListener("change", t), document.removeEventListener("visibilitychange", n);
		};
	}, []);
	function pe() {
		if (!d || !H || A || V <= 0) return;
		if (a?.(), W.current) {
			W.current.player.play();
			return;
		}
		let e = r(), t = window.mapboxgl?.Marker;
		if (!e || !t) {
			k("The map is still loading. Try again in a moment.");
			return;
		}
		k(""), e.fitBounds(j.bounds(z, B), {
			padding: c?.() ?? {
				top: m ? 48 : 128,
				bottom: m ? Math.min(96, e.getContainer().clientHeight * .25) : 48,
				left: 32,
				right: 32
			},
			maxZoom: 15,
			duration: 400
		});
		let i = Ve(e, U, (e, n) => new t({
			element: e,
			offset: n,
			anchor: "bottom"
		}), !1);
		i.resize(T), i.images(ie);
		let o = -Infinity, s = n(j, U, z, B, (e, t) => {
			i.show(e);
			let n = performance.now();
			(n - o > 200 || e.every((e) => e.finished) || t === 0) && (o = n, D(t));
		}, (e) => {
			v(e), l?.(e);
		});
		s.setRate(G.current), s.setRepeat(C), W.current = {
			player: s,
			pins: i
		}, s.play();
	}
	function me(e, t) {
		x((n) => n.map((n) => n.id === e ? {
			...n,
			...t
		} : n));
	}
	let he = U[0], ge = H && V > 0 ? f(V, he.speedKph) : 0;
	function K() {
		x((e) => e.length >= 6 ? e : [...e, {
			id: crypto.randomUUID(),
			name: `Rider ${e.length + 1}`,
			speed: "28",
			avatar: "turtle"
		}]);
	}
	function q(e) {
		x((t) => t.length <= 2 ? t : t.filter((t) => t.id !== e));
	}
	let _e = (0, Y.useRef)(null), ve = /* @__PURE__ */ (0, J.jsxs)("label", {
		className: "pace-comparison__rate",
		children: [
			"Replay speed ",
			/* @__PURE__ */ (0, J.jsxs)("output", { children: [y, "×"] }),
			/* @__PURE__ */ (0, J.jsx)("input", {
				"aria-label": "Comparison replay speed",
				type: "range",
				min: ".5",
				max: "16",
				step: ".5",
				value: y,
				onChange: (e) => ee(Number(e.target.value))
			})
		]
	}), ye = /* @__PURE__ */ (0, J.jsxs)("div", {
		className: "pace-comparison__playback",
		children: [
			/* @__PURE__ */ (0, J.jsx)(Fe, {
				showRepeat: !m,
				subject: "comparison",
				playing: _,
				disabled: !H || V <= 0 || A,
				restartDisabled: !W.current,
				repeat: C,
				onRepeatChange: w,
				onPlayPause: () => {
					_ ? W.current?.player.pause() : pe();
				},
				onRestart: () => {
					W.current?.player.restart(), D(0);
				}
			}),
			!m && ve,
			/* @__PURE__ */ (0, J.jsxs)("span", {
				className: "pace-comparison__clock",
				"aria-label": `Ride clock ${e(E)}`,
				children: [!m && "Ride clock", /* @__PURE__ */ (0, J.jsx)("strong", { children: e(E) })]
			})
		]
	});
	return d ? /* @__PURE__ */ (0, J.jsxs)("details", {
		ref: _e,
		className: "pace-comparison",
		open: h,
		onToggle: (e) => g(e.currentTarget.open),
		children: [/* @__PURE__ */ (0, J.jsxs)("summary", { children: ["Let’s race ", /* @__PURE__ */ (0, J.jsx)("small", { children: "Experiment" })] }), h && /* @__PURE__ */ (0, J.jsxs)("div", {
			className: "pace-comparison__body",
			children: [
				/* @__PURE__ */ (0, J.jsx)("p", {
					className: "pace-comparison__intro",
					children: "Set moving speeds in km/h. Click an avatar for custom images."
				}),
				/* @__PURE__ */ (0, J.jsxs)("div", {
					className: "pace-comparison__toolbar",
					children: [/* @__PURE__ */ (0, J.jsx)(Le, {
						options: F,
						selection: I ? "custom" : R.id,
						start: N,
						end: ce,
						maxKm: M,
						onChange: te,
						onStartChange: P,
						onEndChange: le
					}), /* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						disabled: ne.length >= 6,
						onClick: K,
						children: "Add rider"
					})]
				}),
				/* @__PURE__ */ (0, J.jsx)("div", {
					className: "pace-roster",
					children: /* @__PURE__ */ (0, J.jsxs)("table", { children: [
						/* @__PURE__ */ (0, J.jsxs)("caption", { children: [
							"Estimated moving times · ",
							(V / 1e3).toFixed(1),
							" km · gaps against ",
							he.name || "the first rider"
						] }),
						/* @__PURE__ */ (0, J.jsx)("thead", { children: /* @__PURE__ */ (0, J.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, J.jsx)("th", {
								scope: "col",
								children: "Rider"
							}),
							/* @__PURE__ */ (0, J.jsx)("th", {
								scope: "col",
								children: "km/h"
							}),
							/* @__PURE__ */ (0, J.jsx)("th", {
								scope: "col",
								children: "Time"
							}),
							/* @__PURE__ */ (0, J.jsx)("th", {
								scope: "col",
								children: "Gap"
							}),
							/* @__PURE__ */ (0, J.jsx)("th", {
								scope: "col",
								children: /* @__PURE__ */ (0, J.jsx)("span", {
									className: "visually-hidden",
									children: "Remove"
								})
							})
						] }) }),
						ne.map((t, n) => {
							let r = ie[t.id] ?? null, i = Number(t.speed), a = V > 0 && i >= 5 && i <= 80 ? f(V, i) : null, o = "—";
							a !== null && ge > 0 && Math.abs(a - ge) >= .5 && (o = `${a > ge ? "+" : "−"}${e(a - ge)}`);
							let c = S === t.id;
							return /* @__PURE__ */ (0, J.jsxs)("tbody", { children: [/* @__PURE__ */ (0, J.jsxs)("tr", {
								className: "pace-roster__row",
								children: [
									/* @__PURE__ */ (0, J.jsx)("th", {
										scope: "row",
										children: /* @__PURE__ */ (0, J.jsxs)("div", {
											className: "pace-roster__identity",
											children: [/* @__PURE__ */ (0, J.jsx)("button", {
												type: "button",
												className: "pace-roster__avatar",
												"aria-label": `Rider ${n + 1} appearance`,
												title: "Edit marker image and size",
												"aria-controls": `pace-appearance-${t.id}`,
												"aria-expanded": c,
												onClick: () => re(c ? null : t.id),
												children: r ? /* @__PURE__ */ (0, J.jsx)("img", {
													src: r.stillURL,
													alt: "",
													className: r.circle ? "is-circle" : ""
												}) : /* @__PURE__ */ (0, J.jsx)("span", {
													"aria-hidden": "true",
													dangerouslySetInnerHTML: { __html: s(t.avatar, !1) }
												})
											}), /* @__PURE__ */ (0, J.jsx)("div", {
												className: "pace-roster__name",
												children: /* @__PURE__ */ (0, J.jsx)("input", {
													"aria-label": `Rider ${n + 1} name`,
													maxLength: 40,
													value: t.name,
													placeholder: "Rider name",
													onChange: (e) => me(t.id, { name: e.target.value })
												})
											})]
										})
									}),
									/* @__PURE__ */ (0, J.jsx)("td", {
										className: "pace-roster__speed",
										children: /* @__PURE__ */ (0, J.jsx)("input", {
											"aria-label": `Rider ${n + 1} speed`,
											type: "number",
											min: "5",
											max: "80",
											step: ".1",
											value: t.speed,
											onChange: (e) => me(t.id, { speed: e.target.value })
										})
									}),
									/* @__PURE__ */ (0, J.jsxs)("td", {
										className: "pace-roster__time",
										"data-label": "Time",
										children: [/* @__PURE__ */ (0, J.jsx)("span", { children: a === null ? "—" : e(a) }), a !== null && E >= a && /* @__PURE__ */ (0, J.jsx)("small", { children: "Finished" })]
									}),
									/* @__PURE__ */ (0, J.jsx)("td", {
										className: "pace-roster__gap",
										"data-label": "Gap",
										children: o
									}),
									/* @__PURE__ */ (0, J.jsx)("td", {
										className: "pace-roster__remove",
										children: /* @__PURE__ */ (0, J.jsx)("button", {
											type: "button",
											disabled: ne.length <= 2,
											"aria-label": `Remove rider ${n + 1}`,
											title: "Remove rider",
											onClick: () => q(t.id),
											children: "×"
										})
									})
								]
							}), /* @__PURE__ */ (0, J.jsx)("tr", {
								id: `pace-appearance-${t.id}`,
								className: "pace-roster__appearance-row",
								hidden: !c,
								children: /* @__PURE__ */ (0, J.jsx)("td", {
									colSpan: 5,
									children: /* @__PURE__ */ (0, J.jsx)(Re, {
										index: n,
										avatar: t.avatar,
										image: r,
										size: T[t.id] ?? 24,
										onAvatar: (e) => me(t.id, { avatar: e }),
										onImage: (e) => ae(t.id, e),
										onSize: (e) => oe((n) => ({
											...n,
											[t.id]: e
										}))
									})
								})
							})] }, t.id);
						})
					] })
				}),
				!de && /* @__PURE__ */ (0, J.jsxs)("p", {
					className: "pace-comparison__hint",
					role: "alert",
					children: [
						"Choose a start and finish between 0 and ",
						M,
						" km, with the finish after the start."
					]
				}),
				!H && /* @__PURE__ */ (0, J.jsx)("p", {
					className: "pace-comparison__hint",
					role: "status",
					children: "Give each rider a name and a speed from 5 to 80 km/h."
				}),
				m ? /* @__PURE__ */ (0, J.jsxs)(J.Fragment, { children: [/* @__PURE__ */ (0, J.jsx)("button", {
					type: "button",
					disabled: !H || V <= 0 || A,
					onClick: pe,
					children: "Watch comparison on map"
				}), (0, Ie.createPortal)(/* @__PURE__ */ (0, J.jsxs)("section", {
					className: "pace-map-controls pace-comparison",
					"aria-label": "Race controls",
					children: [
						ye,
						/* @__PURE__ */ (0, J.jsxs)("details", {
							className: "pace-map-controls__options",
							children: [/* @__PURE__ */ (0, J.jsx)("summary", {
								"aria-label": "Comparison options",
								title: "Comparison options",
								children: "···"
							}), /* @__PURE__ */ (0, J.jsxs)("div", {
								className: "pace-map-controls__menu",
								children: [
									/* @__PURE__ */ (0, J.jsx)("span", { children: R.name }),
									ve,
									/* @__PURE__ */ (0, J.jsxs)("label", {
										className: "pace-map-controls__loop",
										children: [/* @__PURE__ */ (0, J.jsx)("input", {
											type: "checkbox",
											checked: C === "loop",
											onChange: (e) => w(e.target.checked ? "loop" : "once")
										}), "Loop playback"]
									}),
									/* @__PURE__ */ (0, J.jsx)("button", {
										type: "button",
										onClick: () => _e.current?.scrollIntoView({
											block: "center",
											behavior: A ? "instant" : "smooth"
										}),
										children: "Edit riders"
									})
								]
							})]
						}),
						O && /* @__PURE__ */ (0, J.jsx)("p", {
							role: "alert",
							children: O
						})
					]
				}), m)] }) : ye,
				/* @__PURE__ */ (0, J.jsxs)("p", {
					className: "pace-comparison__hint",
					children: [A ? "Reduced motion is on; animation is disabled." : `${C === "loop" ? "Loops" : "Plays once"} in about ${Math.round(60 / y)} seconds.`, " Constant speeds; hills, wind, drafting and stops aren’t modelled."]
				}),
				/* @__PURE__ */ (0, J.jsx)("p", {
					className: "pace-comparison__privacy",
					children: "Names, settings and uploaded images stay on this page. Reloading clears them."
				}),
				O && /* @__PURE__ */ (0, J.jsx)("p", {
					role: "alert",
					children: O
				})
			]
		})]
	}) : null;
}
//#endregion
//#region web/mapper/cursor-playback.ts
function We(e, t, n) {
	let r = [0], i = 1, a = "loop", o = 0, s = 0, c, l = 0, u = !1, d = !1;
	for (let t = 1; t < e.length; t++) o += m({
		longitude: e[t - 1].lng,
		latitude: e[t - 1].lat
	}, {
		longitude: e[t].lng,
		latitude: e[t].lat
	}), r.push(o);
	let f = e.length > 1 && o > 0;
	function p() {
		let n = s * o, i = 1, a = e.length - 1;
		for (; i < a;) {
			let e = i + a >>> 1;
			r[e] < n ? i = e + 1 : a = e;
		}
		let c = i - 1, l = r[i] - r[c], u = l ? (n - r[c]) / l : 0, d = (e[i].lng - e[c].lng + 540) % 360 - 180;
		t({
			lng: e[c].lng + d * u,
			lat: e[c].lat + (e[i].lat - e[c].lat) * u
		});
	}
	function h(e) {
		if (u && !d) {
			if (c !== void 0 && (s += (e - c) * i / 6e4), c = e, s >= 1) {
				if (a === "loop") s %= 1;
				else {
					s = 1, p(), g();
					return;
				}
			}
			p(), l = requestAnimationFrame(h);
		}
	}
	function g() {
		u && (u = !1, cancelAnimationFrame(l), c = void 0, n(!1));
	}
	return {
		available: f,
		get finished() {
			return a === "once" && s >= 1;
		},
		setRepeat(e) {
			a = e;
		},
		setSpeed(e) {
			Number.isFinite(e) && e >= .25 && e <= 16 && (i = e);
		},
		play() {
			!f || u || d || (s >= 1 && (s = 0), u = !0, c = void 0, n(!0), p(), l = requestAnimationFrame(h));
		},
		pause: g,
		restart() {
			!d && f && (s = 0, c = void 0, p());
		},
		destroy() {
			g(), d = !0, t(null);
		}
	};
}
//#endregion
//#region web/mapper/route-music.ts
function Ge(e) {
	try {
		let t = new URL(e);
		if (t.protocol !== "https:" && t.protocol !== "http:") return null;
		let n = null;
		if (t.hostname === "youtu.be" && (n = t.pathname.slice(1)), [
			"youtube.com",
			"www.youtube.com",
			"m.youtube.com",
			"www.youtube-nocookie.com"
		].includes(t.hostname)) {
			let [e, r] = t.pathname.split("/").filter(Boolean);
			n = e === "watch" ? t.searchParams.get("v") : [
				"shorts",
				"embed",
				"live"
			].includes(e) ? r : null;
		}
		return n && /^[\w-]{11}$/.test(n) ? n : null;
	} catch {
		return null;
	}
}
function Ke(e) {
	if (e.length < 2) return null;
	let t = e.slice(1).map((t, n) => t - e[n]), n = t.reduce((e, t) => e + t, 0) / t.length;
	return n < 250 || n > 1500 ? null : Math.round(6e5 / n) / 10;
}
function qe(e, t, n) {
	let r = (e * t / 60 % 1 + 1) % 1, i = Math.min(.18, 60 / t * .45), a = Math.max(0, 1 - r * 60 / t / i);
	return n * 2 * a * a;
}
function Je(e, t, n) {
	let r = 60 / n;
	return ((e + t) % r + r) % r;
}
var Ye;
function Xe() {
	return window.YT?.Player ? Promise.resolve(window.YT) : Ye || (Ye = new Promise((e, t) => {
		let n = document.createElement("script");
		n.src = "https://www.youtube.com/iframe_api", n.async = !0;
		let r = !1, i = window.onYouTubeIframeAPIReady, a = () => {
			clearTimeout(c), window.onYouTubeIframeAPIReady === s && (window.onYouTubeIframeAPIReady = i);
		}, o = () => {
			r || (r = !0, a(), n.remove(), Ye = void 0, t(/* @__PURE__ */ Error("YouTube could not load. Check your connection or content blocker, then try again.")));
		}, s = () => {
			r || (window.YT?.Player ? (r = !0, a(), e(window.YT), i?.()) : o());
		}, c = setTimeout(o, 15e3);
		window.onYouTubeIframeAPIReady = s, n.onerror = o, document.head.append(n);
	}), Ye);
}
//#endregion
//#region web/mapper/RouteMusic.tsx
function Ze(e) {
	return e === 101 || e === 150 ? "This video does not allow embedding. Try another YouTube link." : e === 100 ? "This video is unavailable or private. Try another link." : "YouTube could not play this video. Try another link.";
}
function Qe({ onReady: e, onPlaying: t, initialClip: n, onClipChange: r, readOnly: i = !1 }) {
	let [a, o] = (0, Y.useState)(n ? `https://www.youtube.com/watch?v=${n.videoId}` : ""), [s, c] = (0, Y.useState)(String(n?.start ?? 0)), [l, u] = (0, Y.useState)(String(n?.duration ?? 30)), [d, f] = (0, Y.useState)(i ? n ?? null : null), [p, m] = (0, Y.useState)(""), [h, g] = (0, Y.useState)(!1), [_, v] = (0, Y.useState)(!!n), y = (0, Y.useRef)(null);
	return (0, Y.useEffect)(() => {
		if (!d || !y.current) return;
		let n = !1, r, i, a = document.createElement("div");
		y.current.replaceChildren(a), e(null), g(!0), m("");
		let o = (r) => {
			n || (clearTimeout(i), t(!1), e(null), g(!1), m(r));
		};
		return Xe().then((s) => {
			n || (i = setTimeout(() => o("The video did not become ready. Try another video or load it again."), 15e3), r = new s.Player(a, {
				host: "https://www.youtube-nocookie.com",
				videoId: d.videoId,
				playerVars: {
					origin: window.location.origin,
					playsinline: 1,
					start: d.start,
					end: d.start + d.duration,
					enablejsapi: 1
				},
				events: {
					onReady: ({ target: t }) => {
						n || (clearTimeout(i), g(!1), e({
							play: () => t.playVideo(),
							pause: () => t.pauseVideo(),
							restart: () => t.seekTo(d.start, !0),
							time: () => Math.max(0, t.getCurrentTime() - d.start)
						}));
					},
					onStateChange: ({ target: e, data: r }) => {
						n || (r === 0 ? (t(!1), e.pauseVideo(), e.seekTo(d.start, !0)) : (r === 1 && m(""), t(r === 1)));
					},
					onError: ({ data: e }) => o(Ze(e)),
					onAutoplayBlocked: () => {
						n || (t(!1), m("Press Play in the YouTube player to allow audio."));
					}
				}
			}));
		}).catch((e) => o(e.message)), () => {
			n = !0, clearTimeout(i), t(!1), e(null), r?.destroy();
		};
	}, [
		d,
		e,
		t
	]), i ? /* @__PURE__ */ (0, J.jsxs)("section", {
		className: "route-presentation__music",
		"aria-label": "Route soundtrack",
		children: [
			h && /* @__PURE__ */ (0, J.jsx)("p", {
				role: "status",
				children: "Loading soundtrack…"
			}),
			p && /* @__PURE__ */ (0, J.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: p
			}),
			/* @__PURE__ */ (0, J.jsx)("div", {
				className: "route-music__video",
				ref: y
			})
		]
	}) : /* @__PURE__ */ (0, J.jsxs)("details", {
		className: "route-music",
		onToggle: (e) => {
			e.currentTarget.open || f(null);
		},
		children: [
			/* @__PURE__ */ (0, J.jsx)("summary", { children: "Music & camera" }),
			/* @__PURE__ */ (0, J.jsx)("p", {
				className: "control-hint",
				children: "Load a YouTube clip to add music. This connects to YouTube only when you choose Load clip. Tempo is manual."
			}),
			/* @__PURE__ */ (0, J.jsxs)("form", {
				onSubmit: (e) => {
					e.preventDefault();
					let t = Ge(a), n = Number(s), i = Number(l);
					if (!t) {
						m("Enter a valid YouTube video link.");
						return;
					}
					if (!s.trim() || !l.trim() || !Number.isFinite(n) || n < 0 || n > 86400 || !Number.isInteger(n) || !Number.isFinite(i) || i < 5 || i > 120 || !Number.isInteger(i)) {
						m("Use a start time of 0–86400 seconds and a clip length of 5–120 seconds.");
						return;
					}
					let o = {
						videoId: t,
						start: n,
						duration: i
					};
					f(o), v(!0), r?.(o);
				},
				children: [
					/* @__PURE__ */ (0, J.jsxs)("label", { children: ["YouTube link", /* @__PURE__ */ (0, J.jsx)("input", {
						type: "url",
						required: !0,
						value: a,
						onChange: (e) => o(e.target.value),
						placeholder: "https://www.youtube.com/watch?v=…"
					})] }),
					/* @__PURE__ */ (0, J.jsxs)("div", {
						className: "route-music__row",
						children: [/* @__PURE__ */ (0, J.jsxs)("label", { children: ["Start (seconds)", /* @__PURE__ */ (0, J.jsx)("input", {
							type: "number",
							min: "0",
							max: "86400",
							step: "1",
							required: !0,
							value: s,
							onChange: (e) => c(e.target.value)
						})] }), /* @__PURE__ */ (0, J.jsxs)("label", { children: ["Length (seconds)", /* @__PURE__ */ (0, J.jsx)("input", {
							type: "number",
							min: "5",
							max: "120",
							step: "1",
							required: !0,
							value: l,
							onChange: (e) => u(e.target.value)
						})] })]
					}),
					/* @__PURE__ */ (0, J.jsx)("button", {
						type: "submit",
						children: h ? "Reload clip" : "Load clip"
					}),
					_ && /* @__PURE__ */ (0, J.jsx)("button", {
						type: "button",
						onClick: () => {
							f(null), v(!1), m(""), r?.(null);
						},
						children: "Remove music"
					})
				]
			}),
			h && /* @__PURE__ */ (0, J.jsx)("p", {
				role: "status",
				children: "Loading YouTube…"
			}),
			p && /* @__PURE__ */ (0, J.jsx)("p", {
				className: "notice is-error",
				role: "alert",
				children: p
			}),
			/* @__PURE__ */ (0, J.jsx)("div", {
				className: "route-music__video",
				ref: y,
				hidden: !d
			})
		]
	});
}
//#endregion
//#region web/mapper/beat-camera.ts
function $e(e, t) {
	let n = window.matchMedia("(prefers-reduced-motion: reduce)"), r, i = -Infinity;
	function a(t = !0) {
		let n = r;
		r = void 0, i = -Infinity, n && t && e.jumpTo(n);
	}
	let o = (e) => {
		e.originalEvent && (a(!1), t());
	}, s = () => {
		n.matches && a();
	};
	return e.on("movestart", o), n.addEventListener("change", s), {
		show(t, o, s, c) {
			if (n.matches || c === 0) {
				a();
				return;
			}
			let l = performance.now();
			if (l - i < 16) return;
			i = l, r ??= {
				center: e.getCenter(),
				zoom: e.getZoom(),
				pitch: e.getPitch(),
				bearing: e.getBearing()
			};
			let u = e.getMaxZoom(), d = e.getMinZoom(), f = r.zoom + qe(0, s, c) > u ? -1 : 1, p = Math.max(d, Math.min(u, r.zoom + f * qe(o, s, c)));
			e.jumpTo({
				center: [t.lng, t.lat],
				zoom: p
			});
		},
		reset: a,
		destroy() {
			a(), e.off("movestart", o), n.removeEventListener("change", s);
		}
	};
}
var et = 2e5, tt = (e) => typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 50;
function nt(e, t = e.activeVariantId) {
	let n = e.extensions?.["retki.circuit"], r = t;
	for (let t = 0; r && t < 12; t++) {
		let t = n?.[r];
		if (tt(t)) return t;
		r = e.variants?.find((e) => e.id === r)?.sourceVariantId;
	}
	return tt(n?.primary) ? n.primary : 1;
}
function rt(e) {
	return e.closed ? nt(e) : 1;
}
var it = Object.freeze([]);
function at(e) {
	let t = e.extensions?.["retki.circuitSections"], n = e.activeVariantId;
	for (let r = 0; n && r < 12; r++) {
		if (Array.isArray(t?.[n])) return t[n];
		n = e.variants?.find((e) => e.id === n)?.sourceVariantId;
	}
	return Array.isArray(t?.primary) ? t.primary : it;
}
function ot(e, t, n) {
	e.execute({
		type: "route.extension.set",
		pluginId: "retki.circuitSections",
		value: {
			...t.extensions?.["retki.circuitSections"] || {},
			[t.activeVariantId || "primary"]: n
		}
	});
}
var st = /* @__PURE__ */ new WeakMap();
function ct(e) {
	let t = at(e), n = rt(e), r = st.get(e.segments);
	if (r?.sections === t && r.laps === n) return r.plan;
	let i = t.map((t) => {
		let n = d(e, t.start), r = d(e, t.end);
		if (n === void 0 || r === void 0) throw Error(`Reselect or remove “${t.name || "Circuit"}”: its route points have changed.`);
		return {
			startOffset: n,
			endOffset: r,
			laps: t.laps
		};
	}), a = we(Ce(e), i, n);
	return st.set(e.segments, {
		sections: t,
		laps: n,
		plan: a
	}), a;
}
function lt(e) {
	return ct(e), {
		laps: rt(e),
		repeats: at(e).map((t) => ({
			startOffset: d(e, t.start),
			endOffset: d(e, t.end),
			laps: t.laps
		}))
	};
}
function ut(e) {
	try {
		return e.segments.length && ct(e), "";
	} catch (e) {
		return e.message;
	}
}
function dt(e) {
	let t = rt(e);
	try {
		if (e.segments.length) {
			let n = ct(e);
			return {
				laps: t,
				distance: n.distanceMeters,
				gain: n.gainMeters
			};
		}
	} catch {}
	return {
		laps: t,
		distance: y(e),
		gain: h(e)?.gainMeters
	};
}
//#endregion
//#region web/mapper/circuit-visuals.ts
var ft = /* @__PURE__ */ new WeakMap();
function pt(e) {
	let t = ft.get(e);
	if (t) return t;
	let n = y(e), r = rt(e), i = at(e), a = i.length ? i.flatMap((t) => {
		let n = d(e, t.start), r = d(e, t.end);
		return n !== void 0 && r !== void 0 ? [{
			...t,
			startOffset: n,
			endOffset: r
		}] : [];
	}) : r > 1 ? [{
		id: "whole-route",
		name: e.name || "Circuit",
		laps: r,
		startOffset: 0,
		endOffset: 1
	}] : [], o = [];
	for (let t of a) {
		if (n <= 0 || t.endOffset <= t.startOffset) continue;
		let r = t.startOffset * n, i = t.endOffset * n, a = [], s = 0;
		for (let t of e.segments) {
			let e = v(t.geometry), n = s + e;
			if (e > 0 && n > r && s < i) {
				let n = g(t.geometry, Math.max(0, (r - s) / e), Math.min(1, (i - s) / e));
				for (let e of n.coordinates) a.push([e.longitude, e.latitude]);
			}
			s = n;
		}
		a.length < 2 || o.push({
			...t,
			distanceMeters: i - r,
			color: e.style.color || "#285b4d",
			coordinates: a
		});
	}
	return ft.set(e, o), o;
}
function mt(e) {
	return `${Number((e / 1e3).toFixed(1))} km`;
}
//#endregion
//#region web/mapper/range-highlight.ts
function ht(e, t, n) {
	if (t.length < 2) return;
	let r = new x();
	for (let e of t) r.extend(e);
	e.stop(), e.fitBounds(r, {
		maxZoom: 15,
		retainPadding: !1,
		...n
	});
}
function gt(e, t) {
	let n, r = () => {
		if (!n || !e.getLayer("the-mapper-route")) return;
		let r = {
			type: "FeatureCollection",
			features: [{
				type: "Feature",
				properties: {},
				geometry: {
					type: "LineString",
					coordinates: n.coordinates
				}
			}]
		}, i = e.getSource(t);
		i ? i.setData(r) : (e.addSource(t, {
			type: "geojson",
			data: r
		}), e.addLayer({
			id: t,
			type: "line",
			source: t,
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": n.color,
				"line-width": 14,
				"line-opacity": .45
			}
		})), e.setPaintProperty(t, "line-color", n.color);
	}, i = () => {
		n = void 0, e.getLayer(t) && e.removeLayer(t), e.getSource(t) && e.removeSource(t);
	}, a = () => {
		n && !e.getSource(t) && r();
	};
	return e.on("style.load", a), e.on("styledata", a), {
		show(t, i, a) {
			t.length < 2 || (n = {
				coordinates: t,
				color: i
			}, r(), a && ht(e, t, a));
		},
		clear: i,
		destroy() {
			e.off("style.load", a), e.off("styledata", a), i();
		}
	};
}
//#endregion
//#region web/mapper/panel-drag.ts
var _t = () => window.matchMedia("(max-width:760px), (max-height:500px) and (pointer:coarse)").matches;
function vt(e, t, n) {
	let r = 0, i = 0, a, o = (t, a) => {
		let o = n(), s = e.getBoundingClientRect(), c = s.left - r, l = s.top - i;
		r = Math.max(o.left + 8 - c, Math.min(t, Math.max(o.left + 8, o.right - s.width - 8) - c)), i = Math.max(o.top + 8 - l, Math.min(a, Math.max(o.top + 8, o.bottom - s.height - 8) - l)), e.style.transform = `translate(${r}px,${i}px)`;
	}, s = (n) => {
		let o = n.target;
		n.button === 0 && o.closest(t) && !o.closest("button,a,input,select") && (n.preventDefault(), n.stopPropagation(), a = {
			id: n.pointerId,
			startX: n.clientX,
			startY: n.clientY,
			x: r,
			y: i
		}, e.setPointerCapture(n.pointerId));
	}, c = (e) => {
		a && e.pointerId === a.id && (e.preventDefault(), o(a.x + e.clientX - a.startX, a.y + e.clientY - a.startY));
	}, l = () => {
		a = void 0;
	}, u = (n) => {
		if (!n.target.matches(t)) return;
		let a = n.shiftKey ? 40 : 16, s = {
			ArrowLeft: [-a, 0],
			ArrowRight: [a, 0],
			ArrowUp: [0, -a],
			ArrowDown: [0, a]
		};
		n.key === "Home" ? (n.preventDefault(), r = 0, i = 0, e.style.transform = "") : s[n.key] && (n.preventDefault(), o(r + s[n.key][0], i + s[n.key][1]));
	}, d = () => {
		(r || i) && o(r, i);
	};
	return e.addEventListener("pointerdown", s), e.addEventListener("pointermove", c), e.addEventListener("pointerup", l), e.addEventListener("pointercancel", l), e.addEventListener("keydown", u), window.addEventListener("resize", d), () => {
		e.removeEventListener("pointerdown", s), e.removeEventListener("pointermove", c), e.removeEventListener("pointerup", l), e.removeEventListener("pointercancel", l), e.removeEventListener("keydown", u), window.removeEventListener("resize", d);
	};
}
//#endregion
//#region web/mapper/map-circuits.ts
function yt(e, t) {
	let n = "retki-circuits", r = n + "-band", i = n + "-gate", a, o = [], s = [], c = () => {
		if (!a || !e.getLayer("the-mapper-route")) return;
		let t = {
			type: "FeatureCollection",
			features: o.flatMap((e) => [{
				type: "Feature",
				properties: { color: e.color },
				geometry: {
					type: "LineString",
					coordinates: e.coordinates
				}
			}, {
				type: "Feature",
				properties: { color: e.color },
				geometry: {
					type: "Point",
					coordinates: e.coordinates[0]
				}
			}])
		}, s = e.getSource(n);
		s ? s.setData(t) : e.addSource(n, {
			type: "geojson",
			data: t
		}), e.getLayer(r) ? e.setPaintProperty(r, "line-width", (a.style.width || 6) + 14) : e.addLayer({
			id: r,
			type: "line",
			source: n,
			filter: [
				"==",
				["geometry-type"],
				"LineString"
			],
			layout: {
				"line-cap": "round",
				"line-join": "round"
			},
			paint: {
				"line-color": ["get", "color"],
				"line-width": (a.style.width || 6) + 14,
				"line-opacity": .2
			}
		}, e.getLayer("the-mapper-route-casing") ? "the-mapper-route-casing" : "the-mapper-route"), e.getLayer(i) || e.addLayer({
			id: i,
			type: "circle",
			source: n,
			filter: [
				"==",
				["geometry-type"],
				"Point"
			],
			paint: {
				"circle-radius": 6,
				"circle-color": "#fff",
				"circle-stroke-color": ["get", "color"],
				"circle-stroke-width": 3
			}
		});
	}, l = () => {
		a && !e.getSource(n) && c();
	};
	e.on("style.load", l), e.on("styledata", l);
	let u = () => {
		for (let e of s) e.remove();
		s.length = 0;
	};
	return {
		update(n) {
			n !== a && (a = n, o = pt(n), c(), u(), o.forEach((n, r) => {
				let i = document.createElement("button");
				i.type = "button", i.className = "route-circuit-badge", i.style.setProperty("--circuit-color", n.color), i.setAttribute("aria-label", `${n.name}, ${n.laps} laps, ${mt(n.distanceMeters)} per lap. Show circuit`), i.title = `${mt(n.distanceMeters)} per lap · ${mt(n.distanceMeters * n.laps)} over ${n.laps} laps`;
				let a = document.createElement("span");
				a.className = "route-circuit-badge__name", a.textContent = n.name;
				let c = document.createElement("span");
				c.className = "route-circuit-badge__count", c.textContent = `↻ ${n.laps} laps`, i.append(a, c), i.addEventListener("click", (r) => {
					r.stopPropagation(), ht(e, n.coordinates, {
						padding: t?.() || {
							top: 48,
							right: 32,
							bottom: 48,
							left: 32
						},
						duration: 300
					});
				}), i.addEventListener("dblclick", (e) => e.stopPropagation());
				let l = o.slice(0, r).filter((e) => Math.abs(e.coordinates[0][0] - n.coordinates[0][0]) < 2e-4 && Math.abs(e.coordinates[0][1] - n.coordinates[0][1]) < 2e-4).length;
				s.push(new ne({
					element: i,
					anchor: "bottom-left",
					offset: [10, -10 - l * 36]
				}).setLngLat(n.coordinates[0]).addTo(e));
			}));
		},
		destroy() {
			e.off("style.load", l), e.off("styledata", l), u();
			for (let t of [i, r]) e.getLayer(t) && e.removeLayer(t);
			e.getSource(n) && e.removeSource(n);
		}
	};
}
//#endregion
//#region web/mapper/visuals/geometry.ts
function bt(e) {
	return "lng" in e ? {
		lng: Number(e.lng),
		lat: Number(e.lat),
		elevation: e.elevation == null ? null : Number(e.elevation)
	} : {
		lng: Number(e[0]),
		lat: Number(e[1]),
		elevation: e[2] == null ? null : Number(e[2])
	};
}
function xt(e) {
	return e.length >= 2 && e.map(bt).every((e) => Number.isFinite(e.elevation));
}
function St(e, t) {
	let n = Math.PI / 180, r = (t.lat - e.lat) * n, i = (t.lng - e.lng) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.lat * n) * Math.cos(t.lat * n) * Math.sin(i / 2) ** 2;
	return 12742e3 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
var Ct = /* @__PURE__ */ new WeakMap();
function wt(e, t) {
	let n = Ct.get(e);
	if (!n) {
		let t = e.map(bt), r = [0];
		for (let e = 1; e < t.length; e++) r.push(r[e - 1] + St(t[e - 1], t[e]));
		n = {
			points: t,
			distances: r
		}, Ct.set(e, n);
	}
	let { points: r, distances: i } = n;
	if (r.length < 2) return 0;
	let a = Infinity, o = 0, s = Math.cos(t.lat * Math.PI / 180), c = (e) => (e + 540) % 360 - 180;
	for (let e = 1; e < r.length; e++) {
		let n = r[e - 1], l = r[e], u = c(l.lng - n.lng) * s, d = l.lat - n.lat, f = u * u + d * d, p = f === 0 ? 0 : Math.max(0, Math.min(1, (c(t.lng - n.lng) * s * u + (t.lat - n.lat) * d) / f)), m = c(t.lng - n.lng) * s - u * p, h = t.lat - n.lat - d * p, g = m * m + h * h;
		g < a && (a = g, o = i[e - 1] + (i[e] - i[e - 1]) * p);
	}
	return Math.round(o);
}
//#endregion
//#region web/mapper/visuals/elevation-analysis.ts
var Tt = /* @__PURE__ */ new WeakMap();
function Et(e) {
	if (Tt.has(e)) return Tt.get(e);
	let t = e.map(bt);
	if (t.length < 2 || !t.every((e) => Number.isFinite(e.lng) && Number.isFinite(e.lat) && typeof e.elevation == "number" && Number.isFinite(e.elevation))) return null;
	let n = t, r = 0, i = 0, a = 0, o = n.map((e, t) => {
		if (t) {
			r += St(n[t - 1], e);
			let o = e.elevation - n[t - 1].elevation;
			i += Math.max(o, 0), a += Math.max(-o, 0);
		}
		return {
			distance: r,
			elevation: e.elevation,
			ascent: i,
			descent: a
		};
	});
	if (r < 1) return null;
	let s = (e) => {
		let t = 0, n = o.length - 1;
		for (; t < n;) {
			let r = t + n >>> 1;
			o[r].distance < e ? t = r + 1 : n = r;
		}
		return t;
	}, c = (e) => {
		let t = Math.max(0, Math.min(r, e)), i = s(t), a = Math.max(0, i - 1), c = o[i].distance - o[a].distance, l = c > 0 ? (t - o[a].distance) / c : 0, u = (e) => o[a][e] + (o[i][e] - o[a][e]) * l;
		return {
			distance: t,
			elevation: u("elevation"),
			ascent: u("ascent"),
			descent: u("descent"),
			index: i,
			point: {
				lng: n[a].lng + (n[i].lng - n[a].lng) * l,
				lat: n[a].lat + (n[i].lat - n[a].lat) * l
			}
		};
	}, l = (e, t) => {
		if (!Number.isFinite(e) || !Number.isFinite(t) || t <= e || e < 0 || t > r + .5) return null;
		let n = c(e), i = c(t), a = i.distance - n.distance;
		return a < 1 ? null : {
			startM: n.distance,
			endM: i.distance,
			distanceM: a,
			ascentM: Math.max(0, i.ascent - n.ascent),
			descentM: Math.max(0, i.descent - n.descent),
			netM: i.elevation - n.elevation,
			grade: (i.elevation - n.elevation) / a * 100
		};
	}, u = (e) => {
		let t = Math.max(0, e - 100), n = Math.min(r, e + 100);
		return n - t >= 50 ? (c(n).elevation - c(t).elevation) / (n - t) * 100 : null;
	}, d = Math.max(25, r / 6e3), f = /* @__PURE__ */ new Map(), p = (e) => {
		if (f.has(e)) return f.get(e);
		let t = c(e), n = [
			c(e - d).elevation,
			t.elevation,
			c(e + d).elevation
		].sort((e, t) => e - t), r = {
			...t,
			elevation: Math.abs(t.elevation - n[1]) > 8 ? n[1] : t.elevation
		};
		return f.set(e, r), r;
	}, m = (e, t) => {
		let n = e.endM - 100, r = -Infinity, i = (e) => {
			let n = (p(e + 100).elevation - p(e).elevation) / 100 * 100;
			n * t > r && (r = n * t);
		};
		for (let t = e.startM; t < n; t += d) i(t);
		return i(n), {
			maxGrade: r * t,
			maxGradeWindowM: 100
		};
	}, h = (e, t, n, r) => {
		let i = [], a = (t) => {
			let n = p(t);
			return {
				...n,
				elevation: n.elevation * e
			};
		}, u = a(0), f = u, h = !1, g = () => {
			if (!h) return;
			let p = l(u.distance, f.distance);
			if (p && p.grade * e < t - 1e-6) {
				let r = [], i = [];
				for (let e = u.distance; e < f.distance; e += d) r.push(c(e));
				r.push(c(f.distance));
				let a = r.map((n) => n.elevation * e - t / 100 * (n.distance - u.distance));
				for (let e = 0; e < r.length; e++) (!i.length || a[e] < a[i.at(-1)]) && i.push(e);
				p = null;
				for (let e = r.length - 1; e >= 0; e--) for (; i.length && a[e] >= a[i.at(-1)] - 1e-8;) {
					let t = i.pop(), a = r[e].distance - r[t].distance;
					a >= n - 1e-6 && (!p || a > p.distanceM) && (p = l(r[t].distance, r[e].distance));
				}
			}
			if (p) {
				let r = a(p.startM);
				for (let e = s(Math.max(0, p.startM - 100)); e < o.length && o[e].distance <= p.endM - n; e++) {
					let t = a(o[e].distance);
					(t.elevation < r.elevation - .1 || Math.abs(t.elevation - r.elevation) <= .1 && t.distance < r.distance) && (r = t);
				}
				let i = l(r.distance, p.endM);
				i && i.grade * e >= t - 1e-6 && (p = i);
			}
			p && p.distanceM >= n - 1e-6 && p.grade * e >= t - 1e-6 && a(p.endM).elevation - a(p.startM).elevation >= r - 1e-6 && i.push({
				...p,
				...m(p, e),
				gainM: Math.max(0, p.netM),
				lossM: Math.max(0, -p.netM)
			});
		};
		for (let e = 1; e < o.length; e++) {
			let t = o[e - 1].distance, n = o[e].distance - t, r = Math.max(1, Math.ceil(n / d));
			for (let e = 1; e <= r; e++) {
				let i = a(t + n * e / r), o = i.elevation - u.elevation;
				!h && o >= 3 && (h = !0), i.elevation < u.elevation - .1 ? (g(), u = i, f = i, h = !1) : i.elevation > f.elevation + .1 ? f = i : (f.elevation - i.elevation >= Math.max(8, Math.min(15, (f.elevation - u.elevation) * .15)) || i.distance - f.distance >= 500) && (g(), u = i, f = i, h = !1);
			}
		}
		return g(), i;
	}, g = h(1, 5, 500, 15), _ = h(-1, 6, 1e3, 15), v = h(-1, 12, 500, 60).filter((e) => e.distanceM > 500 + 1e-6 && e.grade < -12 - 1e-6), y = {
		points: n,
		samples: o,
		total: r,
		ascent: i,
		descent: a,
		at: c,
		range: l,
		gradeAt: u,
		climbs: g,
		descents: _,
		steepDrops: v,
		sampleStepM: d
	};
	return Tt.set(e, y), y;
}
//#endregion
//#region web/mapper/visuals/elevation-profile.ts
var Dt = "http://www.w3.org/2000/svg", X = (e, t, n) => e.setAttribute(t, String(n)), Ot = /* @__PURE__ */ new WeakMap(), kt = 0, At = /* @__PURE__ */ new WeakMap();
function jt(e, t, n = !0, r = null, i = {}) {
	if (!e) return;
	Ot.get(e)?.();
	let a = n ? Et(t) : null;
	if (!a) e.hidden = !0, e.replaceChildren();
	else return Mt(e, t, a, r, i);
}
function Mt(e, t, n, r, i) {
	let { samples: a, total: o } = n, s = At.get(e), c = s?.points === t ? [...s.view] : [0, o], l = c[0], u = !1, d = !1, f = null, p = null, m = s?.points === t && !!s.grades, h = 0, g = 0, _ = 0, v = 0, y = 0, ee = 8, b = 0, te = 0, ne = 1, x = (e, t = {}) => {
		let n = document.createElementNS(Dt, e);
		for (let [e, r] of Object.entries(t)) X(n, e, String(r));
		return n;
	}, S = x("svg", { "aria-hidden": "true" }), re = `elevation-fill-${++kt}`, ie = x("defs"), ae = x("linearGradient", {
		id: re,
		x1: 0,
		y1: 0,
		x2: 0,
		y2: 1
	});
	ae.append(x("stop", {
		offset: "0%",
		"stop-color": "var(--accent)",
		"stop-opacity": .28
	}), x("stop", {
		offset: "100%",
		"stop-color": "var(--accent)",
		"stop-opacity": .025
	})), ie.append(ae);
	let C = x("g", { class: "elevation-profile__circuits" }), w = x("g", { class: "elevation-profile__grid" }), T = x("path", {
		class: "elevation-profile__fill",
		fill: `url(#${re})`
	}), oe = x("path", { class: "elevation-profile__line" }), E = x("g", { class: "elevation-profile__grades" }), D = x("line", {
		class: "elevation-profile__cursor",
		visibility: "hidden"
	}), O = x("circle", {
		class: "elevation-profile__cursor-point",
		r: 4.5,
		visibility: "hidden"
	}), k = x("rect", {
		class: "elevation-profile__selection",
		visibility: "hidden",
		fill: "var(--accent)",
		"fill-opacity": .15
	});
	S.append(ie, C, w, T, k, oe, E, D, O);
	let A = document.createElement("div");
	A.className = "elevation-profile__header";
	let se = document.createElement("span");
	se.className = "elevation-profile__title", se.textContent = "Elevation", (i.circuitRepeats || (i.laps ?? 1) > 1) && (se.title = "Circuits are shown once; their lap counts appear above the profile.");
	let j = document.createElement("div");
	j.className = "elevation-profile__actions";
	let M = document.createElement("span");
	M.className = "elevation-profile__totals";
	let N = (e, t, n, r) => {
		let i = document.createElement("button");
		i.type = "button", i.className = "elevation-profile__action", X(i, "aria-label", e), i.title = e, i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${n}</svg>`;
		let a = document.createElement("span");
		return a.className = "elevation-profile__action-label", a.textContent = t, i.append(a), i.addEventListener("click", r), j.append(i), i;
	}, P = N("Zoom profile", "Zoom", "<circle cx=\"10\" cy=\"10\" r=\"6\"/><path d=\"m15 15 5 5M7 10h6M10 7v6\"/>", () => {
		d = !d, X(P, "aria-pressed", String(d)), P.title = d ? "Drag across the profile to zoom. Escape cancels." : "Zoom profile", S.style.touchAction = d ? "none" : "pan-y", S.style.cursor = d ? "zoom-in" : "crosshair";
	});
	X(P, "aria-pressed", "false"), P.disabled = !!i.onSelectRange;
	let ce = N("Reset profile zoom", "Reset", "<path d=\"M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5\"/>", () => W(0, o));
	if (ce.hidden = c[0] === 0 && c[1] === o, i.onToggleSteepDrops && n.steepDrops.length > 0) {
		let e = N(`Inspect steep drops (${n.steepDrops.length})`, `Steep drops ${n.steepDrops.length}`, "<path d=\"M12 3 2 21h20L12 3Z\"/><path d=\"M12 9v5m0 3h.01\"/>", i.onToggleSteepDrops);
		e.classList.toggle("is-warning", !0), X(e, "aria-pressed", String(!!i.steepDropsOpen)), e.title = "Steep downhill sections: above 12% average for more than 500 m. Select to inspect.";
	}
	if (i.onToggleSelection && X(N("Select section", "Add section", "<path d=\"M8 4H4v16h4m8-16h4v16h-4M8 12h8\"/>", i.onToggleSelection), "aria-pressed", String(!!i.onSelectRange)), i.onManageSections && X(N(i.sectionCount == null ? "Manage sections" : "Show sections", i.sectionCount == null ? "Sections" : `Sections ${i.sectionCount}`, "<path d=\"M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1\"/>", i.onManageSections), "aria-pressed", String(!!i.sectionsOpen)), i.onToggleMapClimbs && n.climbs.length > 0) {
		let e = N("Show climbs on map", "Map climbs", "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/><path d=\"M17 3v5m-2-2 2 2 2-2\"/>", i.onToggleMapClimbs);
		X(e, "aria-pressed", String(!!i.mapClimbsVisible)), e.disabled = n.climbs.length === 0, e.title = n.climbs.length ? i.mapClimbsVisible ? "Hide climb highlights and labels" : "Show climb highlights and labels on the map" : "No sustained climbs detected";
	}
	if (i.onToggleClimbs && n.climbs.length > 0 && X(N(`Inspect climbs (${n.climbs.length})`, `Climbs ${n.climbs.length}`, "<path d=\"m2 20 7-14 5 9 3-6 5 11H2Z\"/>", i.onToggleClimbs), "aria-pressed", String(!!i.climbsOpen)), i.onToggleMapDescents && n.descents.length > 0) {
		let e = N("Show descents on map", "Map descents", "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleMapDescents);
		X(e, "aria-pressed", String(!!i.mapDescentsVisible)), e.disabled = n.descents.length === 0;
	}
	i.onToggleDescents && n.descents.length > 0 && X(N(`Inspect descents (${n.descents.length})`, `Descents ${n.descents.length}`, "<path d=\"M3 5h5l5 14h8M17 14l4 5-4 2\"/>", i.onToggleDescents), "aria-pressed", String(!!i.descentsOpen));
	let le = document.createElement("div");
	le.className = "elevation-profile__grade-legend";
	let F = [
		{
			color: "#2563eb",
			label: "Downhill",
			detail: "Downhill: steeper than 3% downward"
		},
		{
			color: "#64748b",
			label: "Gentle",
			detail: "Gentle: less than 3% uphill or downhill"
		},
		{
			color: "#c27803",
			label: "Uphill 3–6%",
			detail: "Uphill: 3% to below 6%"
		},
		{
			color: "#be185d",
			label: "Steep 6%+",
			detail: "Steep uphill: 6% or more"
		}
	];
	for (let e of F) {
		let t = document.createElement("span"), n = document.createElement("i");
		n.style.backgroundColor = e.color, X(n, "aria-hidden", "true"), t.title = e.detail, X(t, "aria-label", e.detail), t.append(n, document.createTextNode(e.label)), le.append(t);
	}
	let I = N("Color elevation by slope", "Slope", "<path d=\"M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15\"/>", () => {
		m = !m, At.set(e, {
			points: t,
			view: c,
			grades: m
		}), H();
	});
	X(I, "aria-pressed", String(m)), I.disabled = o < 50, o < 50 && (I.title = "Grade coloring needs at least 50 metres of elevation data."), A.append(se, j, M);
	let L = document.createElement("span");
	L.className = "elevation-profile__detail", L.hidden = !0;
	let ue = document.createElement("span"), de = document.createElement("span");
	ue.className = "elevation-profile__reading", de.className = "elevation-profile__slope", L.append(ue, de), e.replaceChildren(A, le, S, L), e.classList.toggle("has-circuits", !!i.circuits?.length), X(e, "role", "region"), X(e, "aria-label", `Elevation profile over ${(o / 1e3).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`), X(e, "aria-keyshortcuts", "ArrowLeft ArrowRight Home End + - Escape"), e.tabIndex = 0, e.hidden = !1;
	let R = (e) => ({
		x: 48 + (e.distance - c[0]) / (c[1] - c[0]) * (y - 48),
		y: b - (e.elevation - te) / (ne - te) * (b - ee)
	});
	function z() {
		u = !1, X(D, "visibility", "hidden"), X(O, "visibility", "hidden"), L.hidden = !0, r?.(null);
	}
	function B(t, i = !0) {
		l = Math.max(c[0], Math.min(c[1], t)), u = !0;
		let a = n.at(l), o = R(a), s = n.gradeAt(l);
		X(D, "x1", o.x), X(D, "x2", o.x), X(O, "cx", o.x), X(O, "cy", o.y), X(D, "visibility", "visible"), X(O, "visibility", "visible"), ue.textContent = `${Number((a.distance / 1e3).toFixed(2))} km · ${Math.round(a.elevation)} m`, de.hidden = s === null, de.textContent = s === null ? "" : Math.abs(s) < .05 ? "Level" : `~${Number(Math.abs(s).toFixed(1))}% ${s < 0 ? "downhill" : "uphill"}`, L.hidden = !1;
		let d = L.offsetWidth, f = L.offsetHeight, p = Math.max(8, e.clientWidth - d - 8);
		L.style.left = `${Math.max(8, Math.min(p, _ + o.x - d / 2))}px`;
		let m = v + o.y - f - 12, h = m >= v + ee ? m : v + o.y + 12, g = Math.max(8, e.clientHeight - f - 8);
		L.style.top = `${Math.max(8, Math.min(g, h))}px`, i && r?.({
			...a.point,
			elevation: a.elevation
		});
	}
	function V(e, t) {
		p = [e, t];
		let n = Math.max(c[0], Math.min(e, t) * o), r = Math.min(c[1], Math.max(e, t) * o);
		r <= n ? X(k, "visibility", "hidden") : (X(k, "x", R({
			distance: n,
			elevation: te
		}).x), X(k, "width", (r - n) / (c[1] - c[0]) * (y - 48)), X(k, "y", ee), X(k, "height", b - ee), X(k, "visibility", "visible"));
	}
	function H() {
		e.classList.toggle("is-grade", m), le.hidden = !m, X(I, "aria-pressed", String(m));
		let t = S.getBoundingClientRect();
		if (!t.width || !t.height) return;
		h = t.width, g = t.height;
		let r = e.getBoundingClientRect();
		_ = t.left - r.left, v = t.top - r.top, y = h - 16, b = g - 22;
		let s = (i.circuits || []).filter((e) => e.endOffset * o > c[0] && e.startOffset * o < c[1]);
		ee = s.length ? 30 : 8;
		let d = [
			n.at(c[0]),
			...a.filter((e) => e.distance > c[0] && e.distance < c[1]),
			n.at(c[1])
		], f = Infinity, re = -Infinity;
		for (let e of d) f = Math.min(f, e.elevation), re = Math.max(re, e.elevation);
		let ie = Math.max(re - f, 10);
		te = f - ie * .08, ne = re + ie * .12;
		let ae = n.range(...c);
		M.innerHTML = `<span title="${c[0] || c[1] < o ? "Visible range ascent" : "Total ascent"}">↑ ${Math.round(ae?.ascentM ?? 0)} m</span><span title="${c[0] || c[1] < o ? "Visible range descent" : "Total descent"}">↓ ${Math.round(ae?.descentM ?? 0)} m</span>`, X(S, "viewBox", `0 0 ${h} ${g}`), w.replaceChildren(), C.replaceChildren();
		for (let e of s) {
			let t = Math.max(c[0], e.startOffset * o), n = Math.min(c[1], e.endOffset * o), r = R({
				distance: t,
				elevation: te
			}).x, i = (n - t) / (c[1] - c[0]) * (y - 48), a = x("g", { "data-circuit-id": e.id }), s = x("title");
			s.textContent = `${e.name} · ${e.laps} laps`, a.append(s, x("rect", {
				class: "elevation-profile__circuit-rail",
				x: r,
				y: 10,
				width: i,
				height: 2,
				rx: 1,
				fill: e.color
			}));
			for (let t of [r, r + i]) a.append(x("line", {
				x1: t,
				x2: t,
				y1: 7,
				y2: 15,
				stroke: e.color,
				"stroke-width": 1.5
			}));
			let l = `${e.laps} laps`, u = Math.max(54, l.length * 6 + 16);
			if (i >= u + 12) {
				a.append(x("rect", {
					class: "elevation-profile__circuit-badge",
					x: r + (i - u) / 2,
					y: 1,
					width: u,
					height: 20,
					rx: 10
				}));
				let e = x("text", {
					class: "elevation-profile__circuit-label",
					x: r + i / 2,
					y: 14,
					"text-anchor": "middle"
				});
				e.textContent = l, a.append(e);
			}
			C.append(a);
		}
		for (let e = 0; e < 3; e++) {
			let t = f + (re - f) * e / 2, n = R({
				distance: c[0],
				elevation: t
			}).y;
			if (w.append(x("line", {
				x1: 48,
				x2: y,
				y1: n,
				y2: n
			})), e === 0 || re - f >= 4) {
				let e = x("text", {
					x: 39,
					y: n + 3,
					"text-anchor": "end"
				});
				e.textContent = `${Math.round(t)} m`, w.append(e);
			}
		}
		let O = h < 500 ? 2 : 5;
		for (let e = 0; e <= O; e++) {
			let t = x("text", {
				x: 48 + e / O * (y - 48),
				y: g - 4,
				"text-anchor": e === 0 ? "start" : e === O ? "end" : "middle"
			});
			t.textContent = `${Number(((c[0] + (c[1] - c[0]) * e / O) / 1e3).toFixed(2))} km`, w.append(t);
		}
		let k = d;
		if (d.length > h * 2) {
			let e = /* @__PURE__ */ new Map();
			d.forEach((t, n) => {
				let r = Math.floor(R(t).x), i = e.get(r);
				i ? (t.elevation < d[i[0]].elevation && (i[0] = n), t.elevation > d[i[1]].elevation && (i[1] = n)) : e.set(r, [n, n]);
			}), k = [.../* @__PURE__ */ new Set([
				0,
				...[...e.values()].flat(),
				d.length - 1
			])].sort((e, t) => e - t).map((e) => d[e]);
		}
		let A = k.map((e, t) => {
			let n = R(e);
			return `${t ? "L" : "M"}${n.x.toFixed(1)},${n.y.toFixed(1)}`;
		}).join(" ");
		if (oe.style.display = m ? "none" : "", T.style.display = m ? "none" : "", E.replaceChildren(), m) {
			let e = F.map(() => []), t = F.map(() => []);
			for (let r = 1; r < k.length; r++) {
				let i = k[r - 1], a = k[r], o = Math.round((n.gradeAt((i.distance + a.distance) / 2) ?? 0) * 10) / 10, s = o < -3 ? 0 : o < 3 ? 1 : o < 6 ? 2 : 3, c = R(i), l = R(a);
				e[s].push(`M${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`), t[s].push(`M${c.x.toFixed(1)},${b} L${c.x.toFixed(1)},${c.y.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)} L${l.x.toFixed(1)},${b} Z`);
			}
			t.forEach((e, t) => {
				e.length && E.append(x("path", {
					d: e.join(" "),
					fill: F[t].color,
					"fill-opacity": .14
				}));
			}), e.forEach((e, t) => {
				e.length && E.append(x("path", {
					d: e.join(" "),
					fill: "none",
					stroke: F[t].color,
					"stroke-width": 3,
					"stroke-linecap": "round",
					"vector-effect": "non-scaling-stroke"
				}));
			});
		}
		X(oe, "d", A), X(T, "d", `${A} L${y},${b} L48,${b} Z`), X(D, "y1", ee), X(D, "y2", b), u && B(l, !1), p && V(...p);
	}
	function U(e = !1) {
		i.onZoomRange?.(c[0] === 0 && c[1] === o ? null : [c[0] / o, c[1] / o], e);
	}
	function W(n, r) {
		let a = Math.max(0, Math.min(o, n)), s = Math.max(0, Math.min(o, r));
		s - a < Math.min(25, o) || (c = [a, s], At.set(e, {
			points: t,
			view: c,
			grades: m
		}), d = !1, X(P, "aria-pressed", "false"), P.title = "Zoom profile", S.style.touchAction = i.onSelectRange ? "none" : "pan-y", S.style.cursor = "crosshair", ce.hidden = a === 0 && s === o, z(), H(), U(!0));
	}
	let G = (e) => {
		let t = Math.max(0, Math.min(1, (e.clientX - S.getBoundingClientRect().left - 48) / (y - 48)));
		return (c[0] + t * (c[1] - c[0])) / o;
	}, fe = (e) => {
		B(G(e) * o), (i.onSelectRange || d) && e.button === 0 && (f = {
			start: G(e),
			x: e.clientX,
			id: e.pointerId,
			zoom: d
		}, S.setPointerCapture(e.pointerId));
	}, pe = (e) => {
		B(G(e) * o), f && (V(f.start, G(e)), f.zoom && i.onZoomRange?.([Math.min(f.start, G(e)), Math.max(f.start, G(e))], !1));
	}, me = (e) => {
		if (!f) return;
		let { start: t, x: n, zoom: r } = f, a = G(e);
		f = null, S.hasPointerCapture(e.pointerId) && S.releasePointerCapture(e.pointerId), Math.abs(e.clientX - n) >= 4 && Math.abs(a - t) * o >= (r ? 25 : 1) ? r ? (p = null, X(k, "visibility", "hidden"), W(Math.min(t, a) * o, Math.max(t, a) * o)) : i.onSelectRange?.(Math.min(t, a), Math.max(t, a)) : (p = null, X(k, "visibility", "hidden"), r && U());
	}, he = () => {
		f && S.hasPointerCapture(f.id) && S.releasePointerCapture(f.id), f = null, p = null, X(k, "visibility", "hidden"), z(), U();
	}, ge = () => B(l), K = (t) => {
		if (t.target === e) {
			if (t.key === "Escape") he(), d = !1, X(P, "aria-pressed", "false"), S.style.touchAction = i.onSelectRange ? "none" : "pan-y", S.style.cursor = "crosshair";
			else if ([
				"ArrowLeft",
				"ArrowRight",
				"Home",
				"End"
			].includes(t.key)) t.preventDefault(), B(t.key === "Home" ? c[0] : t.key === "End" ? c[1] : l + (t.key === "ArrowRight" ? 1 : -1) * (c[1] - c[0]) / 100);
			else if ([
				"+",
				"=",
				"-"
			].includes(t.key)) {
				t.preventDefault();
				let e = Math.min(o, Math.max(25, (c[1] - c[0]) * (t.key === "-" ? 2 : .5))), n = Math.max(0, Math.min(o - e, l - e / 2));
				W(n, n + e);
			}
		}
	};
	i.onSelectRange && (S.style.touchAction = "none", S.style.cursor = "crosshair"), S.addEventListener("pointermove", pe), S.addEventListener("pointerdown", fe), S.addEventListener("pointerup", me), S.addEventListener("pointerleave", () => {
		f || z();
	}), S.addEventListener("pointercancel", he), e.addEventListener("focus", ge), e.addEventListener("blur", z), e.addEventListener("keydown", K), e.classList.toggle("is-grade", m), le.hidden = !m;
	let q = new ResizeObserver(H);
	return q.observe(S), H(), U(), Ot.set(e, () => {
		he(), i.onZoomRange?.(null, !1), q.disconnect(), e.removeEventListener("focus", ge), e.removeEventListener("blur", z), e.removeEventListener("keydown", K), Ot.delete(e);
	}), {
		clearSelection: () => {
			p = null, X(k, "visibility", "hidden");
		},
		destroy() {
			Ot.get(e)?.();
		},
		setSelection(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && e >= 0 && t <= 1 && t > e ? V(e, t) : (p = null, X(k, "visibility", "hidden"));
		},
		zoomTo(e, t) {
			Number.isFinite(e) && Number.isFinite(t) && W(e * o, t * o);
		},
		getViewport() {
			return [c[0] / o, c[1] / o];
		},
		focusDistance(e) {
			return !Number.isFinite(e) || e < c[0] || e > c[1] ? (z(), !1) : (B(e), !0);
		},
		clearHover() {
			z();
		}
	};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-contributions.ts
var Nt = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	values() {
		return [...this.#e.values()];
	}
	register(e) {
		let t = e.id.trim();
		if (!t) throw Error("A Map GL contribution needs an id.");
		if (this.#e.has(t)) throw Error(`Map GL contribution ${t} is already registered.`);
		let n = {
			...e,
			id: t
		};
		return this.#e.set(t, n), this.#n({
			type: "set",
			contribution: n
		}), () => {
			this.#e.get(t) === n && (this.#e.delete(t), this.#n({
				type: "remove",
				id: t
			}));
		};
	}
	subscribe(e) {
		return this.#t.add(e), () => this.#t.delete(e);
	}
	#n(e) {
		for (let t of this.#t) t(e);
	}
}, Pt = [
	"#2d6a4f",
	"#74c69d",
	"#e9c46a",
	"#bc6c25",
	"#f4f1ea"
], Ft = 240, It = 60, Lt = 5, Rt = /* @__PURE__ */ new WeakMap();
function zt(e, t) {
	let n = Math.PI / 180, r = (t.latitude - e.latitude) * n, i = (t.longitude - e.longitude) * n, a = Math.sin(r / 2) ** 2 + Math.cos(e.latitude * n) * Math.cos(t.latitude * n) * Math.sin(i / 2) ** 2;
	return 12742017.6 * Math.asin(Math.sqrt(a));
}
function Bt(e) {
	let t = Rt.get(e.segments);
	if (t !== void 0) return t;
	let n = [], r = 0, i = 0, a = 0, o, s = null;
	build: {
		for (let t of e.segments) {
			let e = t.geometry.coordinates;
			for (let s = 0; s < e.length; s++) {
				let c = e[s];
				if (o) {
					let e = zt(o, c);
					if (s === 0 && e > 1) break build;
					if (s === 0) continue;
					r += e;
				}
				o = c, a++;
				let l = t.elevations?.[s];
				typeof l == "number" && Number.isFinite(l) ? n.push({
					distance: r,
					elevation: l
				}) : i++;
			}
		}
		if (r <= 0 || n.length < 2 || i > a * .2) break build;
		let t = Infinity, c = -Infinity;
		for (let { elevation: e } of n) t = Math.min(t, e), c = Math.max(c, e);
		s = {
			points: n,
			total: r,
			min: t,
			max: c
		};
	}
	return Rt.set(e.segments, s), s;
}
function Vt(e) {
	let t = Bt(e);
	return t ? {
		min: t.min,
		max: t.max
	} : void 0;
}
var Ht = (e) => {
	let t = e.replace("#", ""), n = t.length === 3 ? t.split("").map((e) => e + e).join("") : t;
	return [
		0,
		2,
		4
	].map((e) => Number.parseInt(n.slice(e, e + 2), 16));
};
function Ut(e, t) {
	if (e.length === 1) return e[0];
	let n = Math.min(1, Math.max(0, t)) * (e.length - 1), r = Math.min(e.length - 2, Math.floor(n)), i = n - r, a = Ht(e[r]), o = Ht(e[r + 1]);
	return "#" + a.map((e, t) => Math.round(e + (o[t] - e) * i).toString(16).padStart(2, "0")).join("");
}
function Wt(e, t, n) {
	let r = n;
	for (; r < e.length - 2 && e[r + 1].distance < t;) r++;
	let i = e[r], a = e[r + 1] ?? i, o = a.distance - i.distance, s = o > 0 ? Math.min(1, Math.max(0, (t - i.distance) / o)) : 0;
	return [i.elevation + (a.elevation - i.elevation) * s, r];
}
function Gt(e, t, n) {
	let r = Bt(e);
	if (!r || t.length === 0) return;
	let { points: i, total: a, min: o, max: s } = r;
	if (s - o < Lt) return [
		"step",
		["line-progress"],
		t[0]
	];
	let c = (e) => (e - o) / (s - o);
	if (n === "bands") {
		let e = (e) => Math.min(t.length - 1, Math.floor(c(e) * t.length)), n = [];
		for (let t of i) n.at(-1)?.band !== e(t.elevation) && n.push({
			band: e(t.elevation),
			start: t.distance
		});
		let r = [];
		n.forEach((e, t) => {
			let i = n[t + 1]?.start ?? a;
			r.length && i - e.start < It || r.at(-1)?.band !== e.band && r.push(e);
		});
		let o = [
			"step",
			["line-progress"],
			t[r[0]?.band ?? 0]
		], s = 0;
		for (let e of r.slice(1, 400)) {
			let n = Math.min(1, Math.max(s + 1e-6, e.start / a));
			o.push(n, t[e.band]), s = n;
		}
		return o;
	}
	let l = [
		"interpolate",
		["linear"],
		["line-progress"]
	], u = 0;
	for (let e = 0; e <= Ft; e++) {
		let n = e / Ft, [r, o] = Wt(i, n * a, u);
		u = o, l.push(n, Ut(t, c(r)));
	}
	return l;
}
var Kt = "the-mapper-route-ribbon-", qt = 2.5;
function Jt(e) {
	let t = e.gradientColors?.slice(0, 8);
	if (t && t.length >= 2) return t;
	if (e.gradientColor) return [e.color ?? "#285b4d", e.gradientColor];
}
function Yt(e, t) {
	if (t === "bands") {
		let t = [
			"step",
			["line-progress"],
			e[0]
		];
		return e.slice(1).forEach((n, r) => t.push((r + 1) / e.length, n)), t;
	}
	let n = [
		"interpolate",
		["linear"],
		["line-progress"]
	];
	return e.forEach((t, r) => n.push(r / (e.length - 1), t)), n;
}
function Xt(e, t) {
	return Math.max(t, e.length * qt);
}
function Zt(e, t, n, r) {
	let i = t?.length ?? 0, a = i ? n / i : 0;
	for (let n = 0; n < 8; n++) {
		let o = `${Kt}${n}`, s = !!e.getLayer(o);
		if (n >= i) {
			s && e.removeLayer(o);
			continue;
		}
		let c = (n - (i - 1) / 2) * a, l = {
			"line-color": t[n],
			"line-width": a + .6,
			"line-offset": c,
			"line-opacity": r
		};
		if (!s) e.addLayer({
			id: o,
			type: "line",
			source: w,
			layout: {
				"line-cap": "butt",
				"line-join": "round"
			},
			paint: l
		}, e.getLayer("the-mapper-route-arrows") ? O : void 0);
		else for (let [t, n] of Object.entries(l)) e.setPaintProperty(o, t, n);
	}
}
//#endregion
//#region node_modules/@fortawesome/free-solid-svg-icons/index.mjs
var Qt = {
	prefix: "fas",
	iconName: "flag-checkered",
	icon: [
		448,
		512,
		[127937],
		"f11e",
		"M32 0C49.7 0 64 14.3 64 32l0 16 69-17.2c38.1-9.5 78.3-5.1 113.5 12.5 46.3 23.2 100.8 23.2 147.1 0l9.6-4.8C423.8 28.1 448 43.1 448 66.1l0 279.7c0 13.3-8.3 25.3-20.8 30l-34.7 13c-46.2 17.3-97.6 14.6-141.7-7.4-37.9-19-81.4-23.7-122.5-13.4L64 384 64 480c0 17.7-14.3 32-32 32S0 497.7 0 480L0 32C0 14.3 14.3 0 32 0zM64 187.1l64-13.9 0 65.5-64 13.9 0 65.5 48.8-12.2c5.1-1.3 10.1-2.4 15.2-3.3l0-63.9 38.9-8.4c8.3-1.8 16.7-2.5 25.1-2.1l0-64c13.6 .4 27.2 2.6 40.4 6.4l23.6 6.9 0 66.7-41.7-12.3c-7.3-2.1-14.8-3.4-22.3-3.8l0 71.4c21.8 1.9 43.3 6.7 64 14.4l0-69.8 22.7 6.7c13.5 4 27.3 6.4 41.3 7.4l0-64.2c-7.8-.8-15.6-2.3-23.2-4.5l-40.8-12 0-62c-13-3.8-25.8-8.8-38.2-15-8.2-4.1-16.9-7-25.8-8.8l0 72.4c-13-.4-26 .8-38.7 3.6l-25.3 5.5 0-75.2-64 16 0 73.1zM320 335.7c16.8 1.5 33.9-.7 50-6.8l14-5.2 0-71.7-7.9 1.8c-18.4 4.3-37.3 5.7-56.1 4.5l0 77.4zm64-149.4l0-70.8c-20.9 6.1-42.4 9.1-64 9.1l0 69.4c13.9 1.4 28 .5 41.7-2.6l22.3-5.2z"
	]
}, $t = {
	prefix: "fas",
	iconName: "flag",
	icon: [
		448,
		512,
		[127988, 61725],
		"f024",
		"M64 32C64 14.3 49.7 0 32 0S0 14.3 0 32L0 480c0 17.7 14.3 32 32 32s32-14.3 32-32l0-121.6 62.7-18.8c41.9-12.6 87.1-8.7 126.2 10.9 42.7 21.4 92.5 24 137.2 7.2l37.1-13.9c12.5-4.7 20.8-16.6 20.8-30l0-247.7c0-23-24.2-38-44.8-27.7l-11.8 5.9c-44.9 22.5-97.8 22.5-142.8 0-36.4-18.2-78.3-21.8-117.2-10.1L64 54.4 64 32z"
	]
};
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/waypoint-icons.ts
function en(e) {
	return `the-mapper-waypoint-${e}`;
}
function tn() {
	let e = document.createElement("canvas");
	e.width = e.height = 64;
	let t = e.getContext("2d");
	if (!t) throw Error("The map endpoint icons could not be drawn.");
	return [
		"start",
		"finish",
		"loop"
	].map((e) => {
		let [n, r, , , i] = (e === "start" ? $t : Qt).icon, a = 32 / Math.max(n, r);
		t.clearRect(0, 0, 64, 64), t.save(), t.translate((64 - n * a) / 2, (64 - r * a) / 2), t.scale(a, a), t.fillStyle = "#ffffff";
		for (let e of typeof i == "string" ? [i] : i) t.fill(new Path2D(e));
		return t.restore(), {
			id: en(e),
			image: t.getImageData(0, 0, 64, 64)
		};
	});
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-geo-json.ts
function Z(e) {
	return [e.longitude, e.latitude];
}
function nn(e) {
	let t = e.segments.flatMap(({ geometry: e }) => e.coordinates);
	return t.length > 0 ? t : e.waypoints.map(({ coordinate: e }) => e);
}
function rn(e) {
	let t = [];
	for (let { id: n, geometry: r } of e.segments) {
		if (r.coordinates.length < 2) continue;
		let e = [...r.coordinates], i = t.at(-1), a = i?.coordinates.at(-1), o = e[0];
		i && a && o && on(a, o) ? i.coordinates.push(...e.slice(1)) : t.push({
			id: n,
			coordinates: e
		});
	}
	return {
		type: "FeatureCollection",
		features: t.map(({ id: t, coordinates: n }, r) => ({
			type: "Feature",
			id: t,
			properties: {
				segmentId: t,
				routePart: r,
				label: e.labels?.routeName === !0 && r === 0 ? an(e) : ""
			},
			geometry: {
				type: "LineString",
				coordinates: n.map(Z)
			}
		}))
	};
}
function an(e) {
	return e.variants?.find(({ id: t }) => t === e.activeVariantId)?.name ?? e.name;
}
function on(e, t) {
	let n = 1e-7;
	return Math.abs(e.latitude - t.latitude) < n && Math.abs(e.longitude - t.longitude) < n;
}
function sn(e) {
	return {
		type: "FeatureCollection",
		features: e.flatMap(({ id: e, geometry: t, interactive: n = !0, placement: r = "below-route", label: i, color: a, opacity: o, width: s, decoration: c, decorationColor: l, style: u }) => t.coordinates.length < 2 ? [] : [{
			type: "Feature",
			id: e,
			properties: {
				alternativeId: e,
				interactive: n,
				placement: r,
				label: i ?? "",
				color: u?.color ?? a ?? "#64748b",
				opacity: u?.pattern?.id || u?.dash ? 0 : u?.opacity ?? o ?? .62,
				casingColor: u?.casingColor ?? "#ffffff",
				casingOpacity: r === "above-route" || u?.dash || !u?.casingColor ? 0 : (u?.opacity ?? o ?? 1) * .72,
				width: u?.width ?? s ?? 4,
				decoration: c ?? "",
				decorationColor: l ?? "#422006"
			},
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Z)
			}
		}])
	};
}
function cn(e, t, n) {
	let r = e.segments.find(({ id: e }) => e === t)?.geometry, i = r?.coordinates[0], a = r?.coordinates.at(-1);
	return !i || !a ? ln() : {
		type: "Feature",
		properties: {},
		geometry: {
			type: "LineString",
			coordinates: [
				i,
				n,
				a
			].map(Z)
		}
	};
}
function ln() {
	return {
		type: "FeatureCollection",
		features: []
	};
}
function un(e) {
	return {
		type: "FeatureCollection",
		features: e.segments.map(({ id: e, geometry: t }) => ({
			type: "Feature",
			id: e,
			properties: { segmentId: e },
			geometry: {
				type: "LineString",
				coordinates: t.coordinates.map(Z)
			}
		}))
	};
}
function dn(e, t) {
	let n = new Map(e.waypoints.map((e) => [e.id, e.coordinate])), r = new Map(n), i = /* @__PURE__ */ new Map();
	for (let a of e.segments) {
		let e = n.get(a.startWaypointId), o = n.get(a.endWaypointId);
		if (!e || !o) continue;
		let s = t.get(a.geometry);
		s || (s = {
			start: e,
			end: o
		}, t.set(a.geometry, s));
		for (let [t, n, c, l] of [[
			a.startWaypointId,
			e,
			s.start,
			a.geometry.coordinates[0]
		], [
			a.endWaypointId,
			o,
			s.end,
			a.geometry.coordinates.at(-1)
		]]) {
			if (!l || n.longitude !== c.longitude || n.latitude !== c.latitude) continue;
			let e = m(n, l);
			e < (i.get(t) ?? Infinity) && (r.set(t, l), i.set(t, e));
		}
	}
	return r;
}
function fn(e, t, n, r = {}, i = /* @__PURE__ */ new WeakMap()) {
	let a = dn(e, i);
	return {
		type: "FeatureCollection",
		features: e.waypoints.map((i, o) => {
			let s = o === e.waypoints.length - 1, c = e.closed && o === 0 ? "loop" : o === 0 ? "start" : s && !e.closed ? "finish" : "via", l = pn(c, r, e.style.color);
			return {
				type: "Feature",
				id: i.id,
				properties: {
					...l,
					kind: c,
					name: i.name ?? "",
					waypointId: i.id
				},
				geometry: {
					type: "Point",
					coordinates: i.id === t && n ? n : Z(a.get(i.id) ?? i.coordinate)
				}
			};
		}).filter((e) => !r.hideViaPoints || e.properties.kind !== "via")
	};
}
function pn(e, t, n) {
	let r = t.endpointRadius ?? 10;
	switch (e) {
		case "start": return {
			color: t.startColor ?? "#16a34a",
			icon: en("start"),
			radius: r
		};
		case "finish": return {
			color: t.finishColor ?? "#dc2626",
			icon: en("finish"),
			radius: r
		};
		case "loop": return {
			color: t.loopColor ?? "#2563eb",
			icon: en("loop"),
			radius: r
		};
		case "via": return {
			color: t.viaColor ?? n ?? "#2563eb",
			icon: "",
			radius: t.viaRadius ?? 3
		};
	}
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/annotation-geo-json.ts
function mn(e, t, n, r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Map()) {
	let a = new Map(e.segments.map((e) => [e.id, e])), o = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.markers.flatMap((e) => {
			let s = a.get(e.anchor.segmentId), c = s ? _(s.geometry, e.anchor.offset) : void 0;
			if (!c) return [];
			let l = e.annotationTypeId ? o.get(e.annotationTypeId) : void 0, u = e.kind ? i.get(e.kind) : void 0, d = {
				...u?.presentation,
				...l?.markerPresentation,
				...e.presentation,
				label: {
					...l?.markerPresentation?.label,
					...e.presentation?.label
				}
			}, f = d.assetId && r.has(d.assetId) ? d.assetId : void 0;
			return [{
				type: "Feature",
				id: e.id,
				properties: {
					color: d.color ?? l?.color ?? "#7c3aed",
					glyph: d.glyph ?? l?.icon ?? ((e.label ?? l?.label ?? u?.label ?? "M").trim().charAt(0).toUpperCase() || "M"),
					label: e.label ?? l?.label ?? u?.label ?? "Marker",
					labelVisible: d.label.visible ?? !1,
					labelColor: d.label.color ?? "#0f172a",
					labelSize: d.label.size ?? 12,
					labelHaloColor: d.label.haloColor ?? "rgba(255,255,255,0.94)",
					labelHaloWidth: d.label.haloWidth ?? 2,
					labelOffset: d.label.offset ?? [0, 1.5],
					size: d.size ?? 1,
					opacity: d.opacity ?? 1,
					rotation: d.rotation ?? 0,
					anchor: d.anchor ?? "center",
					allowOverlap: d.allowOverlap ?? !1,
					offset: d.offset ?? [0, 0],
					...f ? { assetId: f } : {},
					markerId: e.id
				},
				geometry: {
					type: "Point",
					coordinates: e.id === t && n ? n : vn(c)
				}
			}];
		})
	};
}
function hn(e, t, n) {
	let r = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((i) => {
			let a = i.annotationTypeId ? r.get(i.annotationTypeId) : void 0;
			return ["start", "end"].flatMap((r) => {
				let o = i[r], s = e.segments.find(({ id: e }) => e === o.segmentId), c = s ? _(s.geometry, o.offset) : void 0;
				if (!c) return [];
				let l = t?.sectionId === i.id && t.boundary === r && n;
				return [{
					type: "Feature",
					id: `${i.id}:${r}`,
					properties: {
						sectionId: i.id,
						boundary: r,
						label: r === "start" ? "S" : "E",
						color: i.style?.color ?? a?.color ?? e.style.color ?? "#2563eb"
					},
					geometry: {
						type: "Point",
						coordinates: l || vn(c)
					}
				}];
			});
		})
	};
}
function gn(e) {
	let t = new Map(e.annotationTypes.map((e) => [e.id, e]));
	return {
		type: "FeatureCollection",
		features: e.sections.flatMap((n) => {
			let r = _n(e, n);
			if (r.length < 2) return [];
			let i = n.annotationTypeId ? t.get(n.annotationTypeId) : void 0;
			return [{
				type: "Feature",
				id: n.id,
				properties: {
					sectionId: n.id,
					color: n.style?.color ?? i?.color ?? e.style.color ?? "#2563eb",
					label: e.labels?.sectionNames === !1 ? "" : n.name ?? i?.label ?? "",
					opacity: n.style?.opacity ?? e.style.opacity ?? 1,
					pattern: n.style?.pattern?.id ?? "",
					width: n.style?.width ?? e.style.width ?? 4
				},
				geometry: {
					type: "LineString",
					coordinates: r.map(vn)
				}
			}];
		})
	};
}
function _n(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return [];
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = g(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.longitude !== e.longitude || t.latitude !== e.latitude) && i.push(e);
		}
	}
	return i;
}
function vn(e) {
	return [e.longitude, e.latitude];
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/renderer-math.ts
function yn(e, t, n) {
	let r = n.x - t.x, i = n.y - t.y, a = r * r + i * i, o = a === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - t.x) * r + (e.y - t.y) * i) / a));
	return Math.hypot(e.x - (t.x + o * r), e.y - (t.y + o * i));
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-images.ts
function bn() {
	return [
		Cn("chevron", [
			[17, 16],
			[22, 16],
			[30, 24],
			[22, 32],
			[17, 32],
			[25, 24]
		]),
		Cn("bold", [
			[13, 12],
			[22, 12],
			[34, 24],
			[22, 36],
			[13, 36],
			[25, 24]
		]),
		Cn("arrow", [
			[14, 22],
			[24, 22],
			[24, 17],
			[32, 24],
			[24, 31],
			[24, 26],
			[14, 26]
		]),
		Cn("triangle", [
			[18, 17],
			[28, 24],
			[18, 31]
		])
	];
}
function xn(e = 0) {
	return [
		{
			id: "dots",
			image: Sn(24, 5, e),
			pixelRatio: 2
		},
		{
			id: "confetti",
			image: En(12, 1.75, e),
			pixelRatio: 2
		},
		{
			id: "stripes",
			image: Dn(16, e),
			pixelRatio: 2
		}
	];
}
function Sn(e, t, n) {
	let r = new Uint8Array(e * e * 4), i = e / 2;
	for (let a = 0; a < e; a += 1) for (let o = 0; o < e; o += 1) {
		let s = (a * e + o) * 4, c = (o + n * e) % e, l = Math.hypot(c - i, a - i) <= t;
		r[s] = l ? 220 : 255, r[s + 1] = l ? 38 : 255, r[s + 2] = l ? 38 : 255, r[s + 3] = 255;
	}
	return {
		width: e,
		height: e,
		data: r
	};
}
function Cn(e, t) {
	return {
		id: e,
		image: An(t),
		pixelRatio: 2,
		sdf: !0
	};
}
function wn(e) {
	return `${M}${e}`;
}
function Tn(e) {
	return `${N}${e}`;
}
function En(e, t, n) {
	return On(e, (r, i) => {
		let a = e / 2, o = (r + n * e) % e;
		return Math.hypot(o - a, i - a) <= t;
	});
}
function Dn(e, t) {
	return On(e, (n, r) => (n + r + t * e) % e < e * .32);
}
function On(e, t) {
	let n = new Uint8Array(e * e * 4);
	for (let r = 0; r < e; r += 1) for (let i = 0; i < e; i += 1) {
		let a = (r * e + i) * 4;
		n[a] = 255, n[a + 1] = 255, n[a + 2] = 255, n[a + 3] = t(i, r) ? 235 : 0;
	}
	return {
		width: e,
		height: e,
		data: n
	};
}
function kn(e) {
	return Math.round(Math.max(0, Math.min(255, 255 * (.75 + e / 8))));
}
function An(e) {
	let t = /* @__PURE__ */ new Uint8Array(9216);
	for (let n = 0; n < 48; n += 1) for (let r = 0; r < 48; r += 1) {
		let i = jn(r + .5, n + .5, e), a = Mn(r + .5, n + .5, e), o = kn(i ? a : -a), s = (n * 48 + r) * 4;
		t[s] = 255, t[s + 1] = 255, t[s + 2] = 255, t[s + 3] = o;
	}
	return {
		width: 48,
		height: 48,
		data: t
	};
}
function jn(e, t, n) {
	let r = !1;
	for (let i = 0, a = n.length - 1; i < n.length; a = i, i += 1) {
		let o = n[i], s = n[a];
		if (!o || !s) continue;
		let [c = 0, l = 0] = o, [u = 0, d = 0] = s;
		l > t != d > t && e < (u - c) * (t - l) / (d - l) + c && (r = !r);
	}
	return r;
}
function Mn(e, t, n) {
	let r = Infinity;
	for (let i = 0; i < n.length; i += 1) {
		let a = n[i], o = n[(i + 1) % n.length];
		a && o && (r = Math.min(r, yn({
			x: e,
			y: t
		}, {
			x: a[0] ?? 0,
			y: a[1] ?? 0
		}, {
			x: o[0] ?? 0,
			y: o[1] ?? 0
		})));
	}
	return r;
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/route-layers.ts
function Nn({ map: e, document: t, options: n, defaultTextFont: r, alternatives: i, routeData: a, waypoints: o, assetIds: s, markerKinds: c, getDocument: l, isDraggingWaypoint: u, renderAlternativeStyles: d, bindHoverEvents: f }) {
	e.addSource(S, {
		type: "geojson",
		data: sn(i)
	}), e.addLayer({
		id: re,
		type: "line",
		source: S,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "casingColor"],
			"line-opacity": ["get", "casingOpacity"],
			"line-width": [
				"+",
				["get", "width"],
				3
			]
		}
	}), e.addLayer({
		id: ie,
		type: "line",
		source: S,
		filter: [
			"!=",
			["get", "placement"],
			"above-route"
		],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "color"],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: ae,
		type: "symbol",
		source: S,
		filter: [
			"!=",
			["get", "label"],
			""
		],
		layout: {
			"symbol-placement": "line-center",
			"text-field": ["get", "label"],
			"text-size": 11,
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": "#334155",
			"text-halo-color": "rgba(255,255,255,0.92)",
			"text-halo-width": 3
		}
	}), e.addLayer({
		id: C,
		type: "line",
		source: S,
		filter: [
			"==",
			["get", "interactive"],
			!0
		],
		paint: {
			"line-color": "#000000",
			"line-opacity": .01,
			"line-width": 18
		}
	}), f && (e.on("mouseenter", C, () => {
		e.getCanvas().style.cursor = "pointer";
	}), e.on("mouseleave", C, () => {
		e.getCanvas().style.cursor = "";
	})), d(), e.addSource(w, {
		type: "geojson",
		data: a,
		lineMetrics: !0
	}), e.addLayer({
		id: T,
		type: "line",
		source: w,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": n.routeAppearance?.shadowColor ?? "#0f172a",
			"line-opacity": n.routeAppearance?.shadowOpacity ?? .18,
			"line-blur": n.routeAppearance?.shadowBlur ?? 1.2,
			"line-translate": [0, 1],
			"line-width": 12
		}
	}), e.addLayer({
		id: oe,
		type: "line",
		source: w,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": n.routeAppearance?.casingColor ?? "#ffffff",
			"line-opacity": n.routeAppearance?.casingOpacity ?? (t.style.casingColor ? .88 : 0),
			"line-width": 9
		}
	}), e.addLayer({
		id: E,
		type: "line",
		source: w,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		}
	});
	for (let t of xn()) {
		let n = Tn(t.id);
		e.hasImage(n) || e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	for (let t of n.linePatterns ?? []) {
		let n = Tn(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, { pixelRatio: t.pixelRatio ?? 1 });
	}
	e.addLayer({
		id: D,
		type: "line",
		source: w,
		layout: {
			"line-cap": "round",
			"line-join": "round",
			visibility: "none"
		},
		paint: {
			"line-pattern": Tn("dots"),
			"line-width": 5
		}
	});
	for (let t of bn()) {
		let n = wn(t.id);
		e.hasImage(n) || e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	for (let t of n.directionIcons ?? []) {
		let n = wn(t.id);
		e.hasImage(n) && e.removeImage(n), e.addImage(n, t.image, {
			pixelRatio: t.pixelRatio ?? 1,
			sdf: t.sdf ?? !1
		});
	}
	e.addLayer({
		id: A,
		type: "line",
		source: S,
		filter: [
			"==",
			["get", "placement"],
			"above-route"
		],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "color"],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: se,
		type: "line",
		source: S,
		filter: [
			"all",
			[
				"==",
				["get", "placement"],
				"above-route"
			],
			[
				"==",
				["get", "decoration"],
				"dashed"
			]
		],
		layout: {
			"line-cap": "butt",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "decorationColor"],
			"line-opacity": ["get", "opacity"],
			"line-width": 1.25,
			"line-dasharray": [1, 3]
		}
	}), e.addLayer({
		id: j,
		type: "line",
		source: S,
		filter: [
			"all",
			[
				"==",
				["get", "placement"],
				"above-route"
			],
			[
				"==",
				["get", "decoration"],
				"dotted"
			]
		],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "decorationColor"],
			"line-opacity": ["get", "opacity"],
			"line-width": 1.8,
			"line-dasharray": [.1, 3]
		}
	}), e.addLayer({
		id: O,
		type: "symbol",
		source: w,
		layout: {
			"symbol-placement": "line",
			"symbol-spacing": 160,
			"icon-image": wn("chevron"),
			"icon-keep-upright": !1,
			"icon-rotation-alignment": "map",
			"icon-size": .95,
			"icon-padding": 2,
			"icon-allow-overlap": !0,
			"icon-ignore-placement": !0
		},
		paint: {
			"icon-color": "#ffffff",
			"icon-halo-color": "rgba(0,0,0,0)",
			"icon-halo-width": 0
		}
	}), e.addLayer({
		id: k,
		type: "symbol",
		source: w,
		filter: [
			"!=",
			["get", "label"],
			""
		],
		layout: {
			"symbol-placement": "line-center",
			"text-field": ["get", "label"],
			"text-size": 12,
			"text-offset": [0, -1.2],
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": "#0f172a",
			"text-halo-color": "rgba(255,255,255,0.96)",
			"text-halo-width": 2
		}
	}), e.addSource(P, {
		type: "geojson",
		data: ln()
	}), e.addLayer({
		id: ce,
		type: "line",
		source: P,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": "#f59e0b",
			"line-dasharray": [2, 2],
			"line-width": 4
		}
	}), e.addSource(le, {
		type: "geojson",
		data: un(t)
	}), e.addLayer({
		id: F,
		type: "line",
		source: le,
		paint: {
			"line-color": "#000000",
			"line-opacity": .01,
			"line-width": 20
		}
	}), e.addSource(I, {
		type: "geojson",
		data: gn(t)
	}), e.addLayer({
		id: L,
		type: "line",
		source: I,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": "#ffffff",
			"line-opacity": .94,
			"line-width": [
				"+",
				["get", "width"],
				4
			]
		}
	}), e.addLayer({
		id: ue,
		type: "line",
		source: I,
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": ["get", "color"],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: de,
		type: "line",
		source: I,
		filter: [
			"!=",
			["get", "pattern"],
			""
		],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-pattern": ["image", [
				"concat",
				N,
				["get", "pattern"]
			]],
			"line-opacity": ["get", "opacity"],
			"line-width": ["get", "width"]
		}
	}), e.addLayer({
		id: R,
		type: "symbol",
		source: I,
		filter: [
			"!=",
			["get", "label"],
			""
		],
		layout: {
			"symbol-placement": "line-center",
			"text-field": ["get", "label"],
			"text-size": 12,
			"text-offset": [0, -1.1],
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": "#111827",
			"text-halo-color": "#ffffff",
			"text-halo-width": 2
		}
	}), e.addSource(z, {
		type: "geojson",
		data: hn(t)
	}), e.addLayer({
		id: B,
		type: "circle",
		source: z,
		paint: Pn(10)
	}), e.addLayer({
		id: V,
		type: "circle",
		source: z,
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": 7,
			"circle-stroke-color": "#ffffff",
			"circle-stroke-width": 2
		}
	}), e.addLayer({
		id: H,
		type: "symbol",
		source: z,
		layout: {
			"text-field": ["get", "label"],
			"text-size": 10,
			...In(n.textFont ?? r)
		},
		paint: { "text-color": "#ffffff" }
	}), e.addSource(U, {
		type: "geojson",
		data: mn(t, void 0, void 0, s, c)
	}), e.addLayer({
		id: W,
		type: "circle",
		source: U,
		filter: ["!", ["has", "assetId"]],
		paint: Pn(12)
	}), e.addLayer({
		id: G,
		type: "circle",
		source: U,
		filter: ["!", ["has", "assetId"]],
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": [
				"*",
				9,
				["get", "size"]
			],
			"circle-opacity": ["get", "opacity"],
			"circle-stroke-color": "#ffffff",
			"circle-stroke-width": 2
		}
	}), e.addLayer({
		id: me,
		type: "symbol",
		source: U,
		filter: ["!", ["has", "assetId"]],
		layout: {
			"text-field": ["get", "glyph"],
			"text-size": [
				"*",
				11,
				["get", "size"]
			],
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": "#ffffff",
			"text-opacity": ["get", "opacity"]
		}
	}), e.addLayer(Fn(fe, !1)), e.addLayer(Fn(pe, !0)), e.addLayer({
		id: he,
		type: "symbol",
		source: U,
		filter: [
			"==",
			["get", "labelVisible"],
			!0
		],
		layout: {
			"text-field": ["get", "label"],
			"text-size": ["get", "labelSize"],
			"text-offset": ["get", "labelOffset"],
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": ["get", "labelColor"],
			"text-halo-color": ["get", "labelHaloColor"],
			"text-halo-width": ["get", "labelHaloWidth"]
		}
	}), f && (e.on("mouseenter", F, () => {
		e.getCanvas().style.cursor = l().geometryLocked ? "pointer" : "grab";
	}), e.on("mouseleave", F, () => {
		u() || (e.getCanvas().style.cursor = "");
	})), e.addSource(K, {
		type: "geojson",
		data: o
	}), e.addLayer({
		id: q,
		type: "circle",
		source: K,
		paint: {
			"circle-radius": [
				"case",
				[
					"==",
					["get", "kind"],
					"via"
				],
				12,
				[
					"+",
					["get", "radius"],
					4
				]
			],
			"circle-opacity": .01
		}
	}), e.addLayer({
		id: _e,
		type: "circle",
		source: K,
		filter: [
			"!=",
			["get", "kind"],
			"via"
		],
		paint: {
			...Pn(7),
			"circle-radius": [
				"+",
				["get", "radius"],
				2
			]
		}
	}), e.addLayer({
		id: ve,
		type: "circle",
		source: K,
		paint: {
			"circle-color": ["get", "color"],
			"circle-radius": [
				"case",
				[
					"all",
					[
						"==",
						["get", "kind"],
						"via"
					],
					[
						"boolean",
						["feature-state", "hover"],
						!1
					]
				],
				6,
				["get", "radius"]
			],
			"circle-opacity": [
				"case",
				[
					"==",
					["get", "kind"],
					"via"
				],
				.55,
				1
			],
			"circle-stroke-color": n.waypointStyle?.strokeColor ?? "#ffffff",
			"circle-stroke-width": 2.5
		}
	});
	for (let t of tn()) e.hasImage(t.id) || e.addImage(t.id, t.image, { pixelRatio: 2 });
	e.addLayer({
		id: ye,
		type: "symbol",
		source: K,
		filter: [
			"!=",
			["get", "icon"],
			""
		],
		layout: {
			"icon-image": ["get", "icon"],
			"icon-allow-overlap": !0,
			"icon-ignore-placement": !0,
			"text-optional": !0,
			"text-field": [
				"match",
				["get", "kind"],
				"start",
				"Start",
				"finish",
				"Finish",
				"loop",
				"Start / finish",
				""
			],
			"text-size": 11,
			"text-anchor": "top",
			"text-offset": [0, 1.6],
			...In(n.textFont ?? r)
		},
		paint: {
			"text-color": "#283d48",
			"text-halo-color": "#ffffff",
			"text-halo-width": 1.5
		}
	});
}
function Pn(e) {
	return {
		"circle-color": "#0f172a",
		"circle-radius": e,
		"circle-opacity": .2,
		"circle-blur": .55,
		"circle-translate": [0, 1]
	};
}
function Fn(e, t) {
	return {
		id: e,
		type: "symbol",
		source: U,
		filter: [
			"all",
			["has", "assetId"],
			[
				t ? "==" : "!=",
				["get", "allowOverlap"],
				!0
			]
		],
		layout: {
			"icon-image": [
				"concat",
				ge,
				["get", "assetId"]
			],
			"icon-size": ["get", "size"],
			"icon-rotate": ["get", "rotation"],
			"icon-anchor": ["get", "anchor"],
			"icon-offset": ["get", "offset"],
			"icon-allow-overlap": t
		},
		paint: { "icon-opacity": ["get", "opacity"] }
	};
}
function In(e) {
	return e ? { "text-font": [...e] } : {};
}
//#endregion
//#region web/mapper/upstream/packages/map-gl/src/map-gl-renderer.ts
var Ln = class {
	runtime;
	options;
	id;
	constructor(e, t = {}) {
		this.runtime = e, this.options = t, this.id = e.id;
	}
	mount(e, t) {
		return new Rn(e, t, this.runtime, this.options);
	}
}, Rn = class {
	container;
	runtime;
	options;
	document;
	alternatives = [];
	listeners = /* @__PURE__ */ new Set();
	map;
	resizeObserver;
	draggedWaypointId;
	hoveredWaypointId;
	draggedAnnotation;
	lineDrag;
	suppressClickUntil = 0;
	pendingMapClicks = /* @__PURE__ */ new Set();
	waypointDragStart;
	waypointDragCoordinate;
	waypointDragOffset = {
		x: 0,
		y: 0
	};
	waypointRequests = /* @__PURE__ */ new WeakMap();
	waypointDragMoved = !1;
	alternativeStyleResources = [];
	contributionSessions = new globalThis.Map();
	waypointsVisible = !0;
	ready = !1;
	renderedDocument;
	interactionsMounted = !1;
	unsubscribeAssets;
	unsubscribeMarkerKinds;
	unsubscribeContributions;
	constructor(e, t, n, r) {
		this.container = e, this.runtime = n, this.options = r, this.document = Bn(t, r), this.unsubscribeAssets = this.imageRegistry()?.subscribe((e) => {
			this.ready && this.updateRendererImage(e);
		}), this.unsubscribeMarkerKinds = r.markerKinds?.subscribe(() => this.render(!0)), this.unsubscribeContributions = r.contributions?.subscribe((e) => {
			this.ready && (e.type === "set" ? this.mountContribution(e.contribution) : this.removeContribution(e.id));
		}), this.map = n.createMap({
			container: e,
			style: r.style ?? n.defaultStyle,
			center: Z(r.center ?? {
				longitude: -79.8711,
				latitude: 43.2557
			}),
			zoom: r.zoom ?? 12
		}), this.resizeObserver = new ResizeObserver(() => this.map.resize()), this.resizeObserver.observe(e), this.map.addControl(n.createNavigationControl(), "top-right"), this.map.on("error", (e) => {
			this.emit({
				type: "renderer.error",
				error: e.error instanceof Error ? e.error : Error(String(e.error))
			});
		}), this.map.on("mousedown", (e) => {
			this.suppressClickUntil = 0, (e.originalEvent.detail ?? 0) > 1 && this.cancelPendingMapClicks();
		}), this.map.on("touchstart", () => {
			this.suppressClickUntil = 0;
		});
		let i = () => this.cancelPendingMapClicks();
		this.map.on("dblclick", i), this.map.on("movestart", i), this.map.on("click", (e) => {
			let t = e.originalEvent.target;
			if (t instanceof Element && t.closest(".mapboxgl-ctrl, .maplibregl-ctrl, button, a, input, select, textarea") || Date.now() < this.suppressClickUntil) return;
			if ((e.originalEvent.detail ?? 0) > 1) {
				this.cancelPendingMapClicks();
				return;
			}
			let n = this.targetAt(e.point), r = this.targetCoordinate(n, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}), i = {
				x: e.point.x,
				y: e.point.y
			};
			this.queuePrimaryClick(() => {
				n.kind === "map" ? this.emit({
					type: "map.click",
					coordinate: r
				}) : this.emit({
					type: "target.activate",
					target: n,
					coordinate: r,
					screenPoint: i,
					trigger: "primary"
				});
			});
		}), this.map.on("contextmenu", (e) => {
			this.cancelPendingMapClicks(), e.originalEvent.preventDefault();
			let t = this.targetAt(e.point);
			this.emit({
				type: "target.activate",
				target: t,
				coordinate: this.targetCoordinate(t, {
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat
				}),
				screenPoint: {
					x: e.point.x,
					y: e.point.y
				},
				trigger: "context"
			});
		}), this.map.on("styledataloading", () => {
			this.ready = !1;
		}), this.map.on("style.load", () => {
			this.ready = !0, this.renderedDocument = void 0;
			for (let e of this.imageRegistry()?.values() ?? []) this.setRendererImage(e);
			if (this.addRouteLayers(), this.setWaypointVisibility(this.waypointsVisible), !this.interactionsMounted) {
				this.interactionsMounted = !0, this.addWaypointDragging(), this.addAnnotationDragging(), this.addLineDragging();
				for (let e of this.options.contributions?.values() ?? []) this.mountContribution(e);
			}
			this.render();
		});
	}
	setDocument(e) {
		(e.segments !== this.document.segments || e.waypoints !== this.document.waypoints) && (this.lineDrag = void 0, this.map.dragPan.enable(), this.ready && Q(this.map, P).setData(ln())), this.document = Bn(e, this.options), this.render();
		for (let t of this.contributionSessions.values()) t.setDocument?.(e);
	}
	setRouteAlternatives(e) {
		if (this.alternatives = this.options.decorativePatterns === !1 ? e.map((e) => e.style?.pattern ? {
			...e,
			style: {
				...e.style,
				pattern: void 0
			}
		} : e) : e, this.ready) {
			Q(this.map, S).setData(sn(this.alternatives)), this.renderAlternativeStyles();
			for (let t of this.contributionSessions.values()) t.setRouteAlternatives?.(e);
		}
	}
	setWaypointVisibility(e) {
		if (this.waypointsVisible = e, !this.ready) return;
		let t = e ? "visible" : "none";
		for (let e of [
			ve,
			q,
			_e,
			ye,
			G,
			W,
			me,
			he,
			fe,
			pe
		]) this.map.setLayoutProperty(e, "visibility", t);
	}
	fitToRoute() {
		let e = nn(this.document), t = e[0];
		if (!t) return;
		let n = this.runtime.createBounds(Z(t));
		for (let t of e.slice(1)) n.extend(Z(t));
		this.map.resize(), this.map.fitBounds(n, {
			maxZoom: 15,
			padding: this.options.fitPadding?.() ?? 48,
			retainPadding: !1
		});
	}
	focus(e) {
		this.map.flyTo({
			center: Z(e),
			zoom: Math.max(this.map.getZoom(), 15)
		});
	}
	subscribe(e) {
		return this.listeners.add(e), () => this.listeners.delete(e);
	}
	queuePrimaryClick(e) {
		let t = setTimeout(() => {
			this.pendingMapClicks.delete(t), e();
		}, 500);
		this.pendingMapClicks.add(t);
	}
	cancelPendingMapClicks() {
		for (let e of this.pendingMapClicks) clearTimeout(e);
		this.pendingMapClicks.clear();
	}
	destroy() {
		this.resizeObserver.disconnect(), this.cancelPendingMapClicks();
		for (let e of [...this.contributionSessions.keys()].reverse()) this.removeContribution(e);
		this.unsubscribeContributions?.(), this.listeners.clear(), this.unsubscribeAssets?.(), this.unsubscribeMarkerKinds?.();
		try {
			this.map.remove();
		} catch {}
	}
	addRouteLayers() {
		let e = rn(this.document);
		Nn({
			map: this.map,
			document: this.document,
			options: this.options,
			defaultTextFont: this.runtime.defaultTextFont,
			alternatives: this.alternatives,
			routeData: e,
			waypoints: this.waypointData(),
			assetIds: this.markerAssetIds(),
			markerKinds: this.markerKinds(),
			getDocument: () => this.document,
			isDraggingWaypoint: () => !!this.draggedWaypointId,
			renderAlternativeStyles: () => this.renderAlternativeStyles(),
			bindHoverEvents: !this.interactionsMounted
		});
	}
	addWaypointDragging() {
		this.map.on("mouseenter", q, (e) => {
			let t = e.features?.[0]?.id;
			t !== void 0 && this.setHoveredWaypoint(String(t)), this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", q, () => {
			this.setHoveredWaypoint(void 0), this.draggedWaypointId || (this.map.getCanvas().style.cursor = "");
		});
		let e = (e) => {
			let t = e.originalEvent.touches;
			if (this.document.geometryLocked || (t ? t.length !== 1 : e.originalEvent.button !== 0)) return;
			let n = e.features?.[0], r = n?.properties?.waypointId ?? n?.id;
			if (r === void 0) return;
			e.preventDefault(), this.draggedWaypointId = String(r), this.waypointDragStart = {
				x: e.point.x,
				y: e.point.y
			}, this.waypointDragMoved = !1, this.waypointDragCoordinate = this.targetCoordinate({
				kind: "waypoint",
				waypointId: String(r)
			}, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			});
			let i = this.map.project(Z(this.waypointDragCoordinate));
			this.waypointDragOffset = {
				x: i.x - e.point.x,
				y: i.y - e.point.y
			}, this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing";
		}, t = (e) => {
			if (!this.draggedWaypointId || !this.waypointDragStart || (this.waypointDragMoved ||= Math.hypot(e.point.x - this.waypointDragStart.x, e.point.y - this.waypointDragStart.y) >= 4, !this.waypointDragMoved)) return;
			let t = this.map.unproject([e.point.x + this.waypointDragOffset.x, e.point.y + this.waypointDragOffset.y]);
			this.waypointDragCoordinate = {
				longitude: t.lng,
				latitude: t.lat
			}, Q(this.map, K).setData(this.waypointData(this.draggedWaypointId, [t.lng, t.lat]));
		}, n = () => {
			let e = this.draggedWaypointId, t = this.waypointDragCoordinate, n = this.waypointDragStart;
			e && t && n && (this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", this.suppressClickUntil = Date.now() + 500, Q(this.map, K).setData(this.waypointData()), this.waypointDragMoved ? this.emit({
				type: "waypoint.move",
				waypointId: e,
				coordinate: t
			}) : this.queuePrimaryClick(() => this.emit({
				type: "target.activate",
				target: {
					kind: "waypoint",
					waypointId: e
				},
				coordinate: t,
				screenPoint: {
					x: n.x,
					y: n.y
				},
				trigger: "primary"
			})));
		};
		this.map.on("mousedown", q, e), this.map.on("touchstart", q, e), this.map.on("mousemove", t), this.map.on("touchmove", t), this.map.on("mouseup", n), this.map.on("touchend", n), this.map.on("touchcancel", () => {
			this.draggedWaypointId = void 0, this.waypointDragStart = void 0, this.map.dragPan.enable(), Q(this.map, K).setData(this.waypointData());
		});
	}
	setHoveredWaypoint(e) {
		this.hoveredWaypointId !== e && (this.hoveredWaypointId && this.map.setFeatureState({
			source: K,
			id: this.hoveredWaypointId
		}, { hover: !1 }), this.hoveredWaypointId = e, e && this.map.setFeatureState({
			source: K,
			id: e
		}, { hover: !0 }));
	}
	addAnnotationDragging() {
		for (let e of [
			G,
			fe,
			pe,
			V
		]) this.map.on("mouseenter", e, () => {
			this.map.getCanvas().style.cursor = "grab";
		}), this.map.on("mouseleave", e, () => {
			this.draggedAnnotation || (this.map.getCanvas().style.cursor = "");
		});
		for (let e of [
			G,
			fe,
			pe
		]) this.map.on("mousedown", e, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0], n = t?.properties?.markerId ?? t?.id;
			n !== void 0 && (e.preventDefault(), this.draggedAnnotation = {
				kind: "marker",
				markerId: String(n)
			}, this.startAnnotationDrag());
		});
		this.map.on("mousedown", V, (e) => {
			if (e.originalEvent.button !== 0) return;
			let t = e.features?.[0]?.properties, n = t?.sectionId, r = t?.boundary;
			typeof n != "string" || r !== "start" && r !== "end" || (e.preventDefault(), this.draggedAnnotation = {
				kind: "section",
				sectionId: n,
				boundary: r
			}, this.startAnnotationDrag());
		}), this.map.on("mousemove", (e) => {
			let t = this.draggedAnnotation;
			if (!t) return;
			let n = [e.lngLat.lng, e.lngLat.lat];
			t.kind === "marker" ? Q(this.map, U).setData(mn(this.document, t.markerId, n, this.markerAssetIds(), this.markerKinds())) : Q(this.map, z).setData(hn(this.document, t, n));
		}), this.map.on("mouseup", (e) => {
			let t = this.draggedAnnotation;
			if (!t) return;
			this.draggedAnnotation = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab";
			let n = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			};
			this.emit(t.kind === "marker" ? {
				type: "marker.move",
				markerId: t.markerId,
				coordinate: n
			} : {
				type: "section.boundary.move",
				sectionId: t.sectionId,
				boundary: t.boundary,
				coordinate: n
			});
		});
	}
	startAnnotationDrag() {
		this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing";
	}
	addLineDragging() {
		this.map.on("mousedown", (e) => {
			if (this.document.geometryLocked || e.originalEvent.button !== 0 || this.pointFeatureAt(e.point)) return;
			let t = this.segmentAt(e.point);
			t && (e.preventDefault(), this.lineDrag = {
				segmentId: t,
				start: {
					x: e.point.x,
					y: e.point.y
				},
				moved: !1
			}, this.map.dragPan.disable(), this.map.getCanvas().style.cursor = "grabbing");
		}), this.map.on("mousemove", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			let n = t.moved || Math.hypot(e.point.x - t.start.x, e.point.y - t.start.y) >= 4;
			this.lineDrag = {
				...t,
				moved: n
			}, n && Q(this.map, P).setData(cn(this.document, t.segmentId, {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			}));
		}), this.map.on("mouseup", (e) => {
			let t = this.lineDrag;
			if (!t) return;
			this.lineDrag = void 0, this.map.dragPan.enable(), this.map.getCanvas().style.cursor = "grab", Q(this.map, P).setData(ln()), this.suppressClickUntil = Date.now() + 500;
			let n = {
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat
			};
			if (t.moved) this.emit({
				type: "segment.move",
				segmentId: t.segmentId,
				coordinate: n
			});
			else {
				let t = this.targetAt(e.point);
				this.queuePrimaryClick(() => this.emit({
					type: "target.activate",
					target: t,
					coordinate: n,
					screenPoint: {
						x: e.point.x,
						y: e.point.y
					},
					trigger: "primary"
				}));
			}
		});
	}
	waypointData(e, t) {
		return fn(this.document, e, t, this.options.waypointStyle, this.waypointRequests);
	}
	targetCoordinate(e, t) {
		return e.kind === "waypoint" ? dn(this.document, this.waypointRequests).get(e.waypointId) ?? t : t;
	}
	targetAt(e) {
		let t = this.featureAt(e, q), n = t?.properties?.waypointId ?? t?.id;
		if (n !== void 0) return {
			kind: "waypoint",
			waypointId: String(n)
		};
		let r = this.featureAt(e, "the-mapper-marker-overlap-assets") ?? this.featureAt(e, "the-mapper-marker-assets") ?? this.featureAt(e, "the-mapper-markers"), i = r?.properties?.markerId ?? r?.id;
		if (i !== void 0) return {
			kind: "marker",
			markerId: String(i)
		};
		let a = this.featureAt(e, V)?.properties?.sectionId;
		if (a !== void 0) return {
			kind: "section",
			sectionId: String(a)
		};
		let o = this.featureAt(e, ue), s = o?.properties?.sectionId ?? o?.id;
		if (s !== void 0) return {
			kind: "section",
			sectionId: String(s)
		};
		let c = this.segmentAt(e);
		if (c) return {
			kind: "segment",
			segmentId: c
		};
		let l = this.featureAt(e, C), u = l?.properties?.alternativeId ?? l?.id;
		return u === void 0 ? { kind: "map" } : {
			kind: "alternative",
			alternativeId: String(u)
		};
	}
	featureAt(e, t) {
		return this.map.getLayer(t) ? this.map.queryRenderedFeatures([e.x, e.y], { layers: [t] })[0] : void 0;
	}
	pointFeatureAt(e) {
		return this.map.queryRenderedFeatures([e.x, e.y], { layers: [
			q,
			G,
			fe,
			pe,
			V
		] }).length > 0;
	}
	segmentAt(e) {
		let t;
		for (let n of this.document.segments) for (let r = 0; r < n.geometry.coordinates.length - 1; r += 1) {
			let i = n.geometry.coordinates[r], a = n.geometry.coordinates[r + 1];
			if (!i || !a) continue;
			let o = yn(e, this.map.project(Z(i)), this.map.project(Z(a)));
			(!t || o < t.distance) && (t = {
				id: n.id,
				distance: o
			});
		}
		return t && t.distance <= 12 ? t.id : void 0;
	}
	imageRegistry() {
		return this.options.assets ?? this.options.markerAssets;
	}
	mountContribution(e) {
		if (!e.renderers || e.renderers.includes(this.runtime.id)) try {
			let t = e.mount({
				map: this.map,
				rendererId: this.runtime.id,
				container: this.container,
				assets: this.imageRegistry(),
				imageId: (e, t) => `${t === "direction" ? M : t === "pattern" ? N : ge}${e}`,
				getDocument: () => this.document
			});
			this.contributionSessions.set(e.id, t ?? {});
		} catch (e) {
			this.emit({
				type: "renderer.error",
				error: e instanceof Error ? e : Error(String(e))
			});
		}
	}
	removeContribution(e) {
		let t = this.contributionSessions.get(e);
		if (t) {
			try {
				t.destroy?.();
			} catch (e) {
				this.emit({
					type: "renderer.error",
					error: e instanceof Error ? e : Error(String(e))
				});
			}
			this.contributionSessions.delete(e);
		}
	}
	markerAssetIds() {
		return new Set((this.imageRegistry()?.values() ?? []).map(({ id: e }) => e));
	}
	markerKinds() {
		return new globalThis.Map((this.options.markerKinds?.values() ?? []).map((e) => [e.id, e]));
	}
	updateRendererImage(e) {
		let t = e.type === "set" ? e.asset.id : e.id;
		for (let e of [
			ge,
			M,
			N
		]) {
			let n = `${e}${t}`;
			this.map.hasImage(n) && this.map.removeImage(n);
		}
		e.type === "set" && this.setRendererImage(e.asset), this.render(!0);
	}
	setRendererImage(e) {
		for (let t of [
			ge,
			M,
			N
		]) {
			let n = `${t}${e.id}`;
			this.map.hasImage(n) && this.map.removeImage(n), this.map.addImage(n, e.image, {
				pixelRatio: e.pixelRatio ?? 1,
				sdf: e.sdf ?? !1
			});
		}
	}
	renderAlternativeStyles() {
		for (let e of [...this.alternativeStyleResources].reverse()) this.map.getLayer(e) && this.map.removeLayer(e), this.map.getSource(e) && this.map.removeSource(e);
		let e = [];
		this.alternatives.forEach((t, n) => {
			let r = t.style;
			if (!r || !r.pattern?.id && !r.dash) return;
			let i = `${S}-style-${n}`;
			this.map.addSource(i, {
				type: "geojson",
				data: sn([t])
			}), e.push(i);
			let a = r.width ?? t.width ?? 4, o = r.opacity ?? t.opacity ?? .72;
			if (r.dash) {
				let n = `${i}-casing`;
				if (this.map.addLayer({
					id: n,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-color": r.casingColor ?? "#ffffff",
						"line-width": a + 3,
						"line-opacity": r.casingColor ? o * .72 : 0,
						"line-dasharray": r.dash.map((e) => e * a / (a + 3))
					}
				}, ae), e.push(n), !r.pattern?.id) {
					let n = `${i}-solid`;
					this.map.addLayer({
						id: n,
						type: "line",
						source: i,
						layout: {
							"line-cap": "round",
							"line-join": "round"
						},
						paint: {
							"line-color": r.color ?? t.color ?? "#64748b",
							"line-width": a,
							"line-opacity": o,
							"line-dasharray": [...r.dash]
						}
					}, ae), e.push(n);
				}
			}
			if (r.pattern?.id) {
				let n = `${i}-pattern`;
				this.map.addLayer({
					id: n,
					type: "line",
					source: i,
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-pattern": Tn(r.pattern.id),
						"line-opacity": r.opacity ?? t.opacity ?? .72,
						"line-width": a,
						...r.dash ? { "line-dasharray": [...r.dash] } : {}
					}
				}, ae), e.push(n);
			}
		}), this.alternativeStyleResources = e;
	}
	render(e = !1) {
		if (!this.ready) return;
		let t = this.renderedDocument, n = !t || t.segments !== this.document.segments;
		(n || t?.labels?.routeName !== this.document.labels?.routeName || an(t) !== an(this.document)) && Q(this.map, w).setData(rn(this.document)), n && Q(this.map, le).setData(un(this.document)), (!t || t.sections !== this.document.sections || this.document.sections.length > 0) && (Q(this.map, I).setData(gn(this.document)), Q(this.map, z).setData(hn(this.document)));
		let r = !t || t.markers !== this.document.markers;
		(e || r || this.document.markers.length > 0) && Q(this.map, U).setData(mn(this.document, void 0, void 0, this.markerAssetIds(), this.markerKinds())), (!t || t.waypoints !== this.document.waypoints || n) && Q(this.map, K).setData(this.waypointData()), this.renderedDocument = this.document, this.map.setPaintProperty(E, "line-color", this.document.style.color ?? "#285b4d");
		let i = this.document.style.gradientMode ?? "blend", a = this.document.style.colorBy === "elevation" || this.document.style.colorBy === "grade", o = a ? Gt(this.document, Jt(this.document.style) ?? Pt, i === "bands" ? "bands" : "blend") : void 0, s = a ? void 0 : Jt(this.document.style), c = s && i === "ribbon" ? s : void 0;
		this.map.setPaintProperty(E, "line-gradient", o ?? (s && !c ? Yt(s, i === "bands" ? "bands" : "blend") : void 0)), this.map.setPaintProperty(oe, "line-color", this.document.style.casingColor ?? this.options.routeAppearance?.casingColor ?? "#ffffff"), this.map.setPaintProperty(E, "line-opacity", c ? 0 : this.document.style.opacity ?? 1), this.map.setPaintProperty(D, "line-opacity", this.document.style.opacity ?? 1);
		let l = c ? Xt(c, this.document.style.width ?? 5) : this.document.style.width ?? 5;
		Zt(this.map, c, l, this.document.style.opacity ?? 1);
		let u = this.document.style.dash, d = l + (this.options.routeAppearance?.casingWidth ?? 4), f = l + (this.options.routeAppearance?.shadowWidth ?? 7);
		this.map.setPaintProperty(oe, "line-dasharray", u?.map((e) => e * l / d) ?? [1, 0]), this.map.setPaintProperty(T, "line-dasharray", u?.map((e) => e * l / f) ?? [1, 0]), this.map.setPaintProperty(D, "line-dasharray", u ? [...u] : [1, 0]);
		let p = this.document.style.opacity ?? 1;
		this.map.setPaintProperty(oe, "line-opacity", p * (this.options.routeAppearance?.casingOpacity ?? (this.document.style.casingColor ? .88 : 0))), this.map.setPaintProperty(T, "line-opacity", p * (this.options.routeAppearance?.shadowOpacity ?? .18)), this.map.setPaintProperty(E, "line-width", l), this.map.setPaintProperty(D, "line-width", l), this.map.setPaintProperty(oe, "line-width", l + (this.options.routeAppearance?.casingWidth ?? 4)), this.map.setPaintProperty(T, "line-width", l + (this.options.routeAppearance?.shadowWidth ?? 7)), this.map.setPaintProperty(E, "line-dasharray", this.document.style.dash ? [...this.document.style.dash] : [1, 0]);
		let m = this.document.style.pattern?.id;
		if (this.map.setLayoutProperty(D, "visibility", m ? "visible" : "none"), m) {
			let e = Tn(m);
			this.map.hasImage(e) && this.map.setPaintProperty(D, "line-pattern", e);
		}
		let h = this.document.style.direction;
		this.map.setLayoutProperty(O, "visibility", h?.enabled === !1 ? "none" : "visible");
		let g = wn(h?.icon ?? "chevron");
		this.map.setLayoutProperty(O, "icon-image", this.map.hasImage(g) ? g : wn("chevron")), this.map.setPaintProperty(O, "icon-color", h?.color ?? "#ffffff"), this.map.setPaintProperty(O, "icon-halo-color", h?.haloColor ?? "rgba(30,55,42,0.45)"), this.map.setPaintProperty(O, "icon-halo-width", h?.haloWidth ?? .4), this.map.setPaintProperty(O, "icon-opacity", h?.opacity ?? .95);
		let _ = Math.min(1.2, Math.max(1, l / 8));
		this.map.setLayoutProperty(O, "icon-size", h?.size ?? [
			"interpolate",
			["linear"],
			["zoom"],
			10,
			.7 * _,
			14,
			.9 * _,
			17,
			1.05 * _
		]), this.map.setLayoutProperty(O, "symbol-spacing", h?.spacing ?? 200);
	}
	emit(e) {
		for (let t of this.listeners) t(e);
	}
};
function Q(e, t) {
	let n = e.getSource(t);
	if (!n) throw Error(`MapLibre source ${t} was not found.`);
	return n;
}
function zn(e) {
	return !e.style.pattern && !e.sections.some((e) => e.style?.pattern) ? e : {
		...e,
		style: e.style.pattern ? {
			...e.style,
			pattern: void 0
		} : e.style,
		sections: e.sections.map((e) => e.style?.pattern ? {
			...e,
			style: {
				...e.style,
				pattern: void 0
			}
		} : e)
	};
}
function Bn(e, t) {
	let n = t.sectionsVisible === !1 && e.sections.length ? {
		...e,
		sections: []
	} : e;
	return t.decorativePatterns === !1 ? zn(n) : n;
}
//#endregion
//#region web/mapper/upstream/packages/mapbox/src/mapbox-renderer.ts
var Vn = {
	standard: "mapbox://styles/mapbox/standard",
	standardSatellite: "mapbox://styles/mapbox/standard-satellite",
	streets: "mapbox://styles/mapbox/streets-v12",
	outdoors: "mapbox://styles/mapbox/outdoors-v12",
	light: "mapbox://styles/mapbox/light-v11",
	dark: "mapbox://styles/mapbox/dark-v11",
	satellite: "mapbox://styles/mapbox/satellite-v9",
	satelliteStreets: "mapbox://styles/mapbox/satellite-streets-v12",
	navigationDay: "mapbox://styles/mapbox/navigation-day-v1",
	navigationNight: "mapbox://styles/mapbox/navigation-night-v1"
}, Hn = class extends Ln {
	constructor({ accessToken: e, ...t }) {
		if (!e.trim()) throw Error("Mapbox requires an access token.");
		super({
			id: "mapbox",
			defaultStyle: Vn.standard,
			createMap: (t) => new te({
				...t,
				accessToken: e
			}),
			createNavigationControl: () => new b(),
			createBounds: (e) => new x(e, e)
		}, t);
	}
}, Un = {
	paved: {
		key: "paved",
		label: "Paved",
		color: "#0284c7"
	},
	unpaved: {
		key: "unpaved",
		label: "Unpaved",
		color: "#b45309"
	},
	unknown: {
		key: "unknown",
		label: "Unknown",
		color: "#737373"
	}
};
function Wn(e) {
	return [
		"paved",
		"rough",
		"paved_smooth",
		"paved_rough"
	].includes(e) ? Un.paved : [
		"gravel",
		"compacted",
		"dirt",
		"unpaved"
	].includes(e) ? Un.unpaved : Un.unknown;
}
function Gn(e, t, n = {}) {
	if (!t) return;
	if (t.replaceChildren(), !e) {
		t.textContent = "Not checked yet.";
		return;
	}
	t.hidden = !1;
	let r = document.createElement("strong");
	r.textContent = "Surface estimate", t.append(r);
	let i = {
		paved: 0,
		unpaved: 0,
		unknown: 0
	};
	for (let [t, n] of Object.entries(e.totals || {})) Number.isFinite(n) && n > 0 && (i[Wn(t).key] += n);
	for (let [n, r] of Object.entries(Un)) {
		let a = i[r.key];
		if (a <= 0) continue;
		let o = document.createElement("div");
		o.className = "route-surface-row";
		let s = document.createElement("span");
		s.textContent = n === "unknown" ? "Not mapped" : r.label;
		let c = document.createElement("span");
		c.textContent = `${Number((a / 1e3).toFixed(1))} km · ${Math.round(a / e.totalMeters * 100)}%`, o.append(s, c), t.append(o);
	}
	if (i.unknown > 0 || n.repeats) {
		let e = document.createElement("small");
		e.textContent = [i.unknown > 0 ? "Some surfaces haven’t been mapped." : "", n.repeats ? "Each circuit shown once." : ""].filter(Boolean).join(" "), t.append(e);
	}
}
//#endregion
//#region web/mapper/surfaces.ts
var Kn = /* @__PURE__ */ new WeakMap();
function qn(e) {
	let t = Kn.get(e.segments);
	if (t) return t;
	let n = 2166136261, r = 5381, i = 0;
	for (let [t, a] of e.segments.entries()) for (let e of a.geometry.coordinates.slice(+!!t)) {
		let t = `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)};`;
		for (let e of t) n = Math.imul(n ^ e.charCodeAt(0), 16777619), r = Math.imul(r, 33) ^ e.charCodeAt(0);
		i++;
	}
	let a = `${n >>> 0}-${r >>> 0}-${i}`;
	return Kn.set(e.segments, a), a;
}
function Jn(e) {
	let t = e.extensions?.["retki.surfaces"], n = t?.[e.activeVariantId || "primary"] || t?.primary;
	return n?.geometry === qn(e) ? n.report : void 0;
}
function Yn(e, n) {
	if (!Array.isArray(n?.segments) || !n.segments.length || !Number.isFinite(n.totalMeters) || !(n.totalMeters > 0) || !(y(e) > 0)) return;
	let r = [];
	for (let e of n.segments) {
		let t = Wn(e.kind).key, n = r.at(-1);
		n?.kind === t ? n.lengthMeters += e.lengthMeters : r.push({
			kind: t,
			lengthMeters: e.lengthMeters
		});
	}
	let i = 0;
	return r.flatMap((r, a) => {
		let o = t(e, Math.min(1, i / n.totalMeters));
		i += r.lengthMeters;
		let s = t(e, Math.min(1, i / n.totalMeters));
		return o && s ? [{
			id: `surface-${a}`,
			kind: "span",
			category: "surface",
			value: r.kind,
			start: o,
			end: s
		}] : [];
	});
}
function Xn(e) {
	let t = Jn(e);
	return t && ir(t), Yn(e, t);
}
var Zn = /* @__PURE__ */ new Map(), Qn = /* @__PURE__ */ new Set(), $n = /* @__PURE__ */ new WeakMap(), er = 0, tr = /* @__PURE__ */ new Set([
	"paved",
	"rough",
	"gravel",
	"compacted",
	"dirt",
	"unpaved",
	"unknown"
]);
function nr(e) {
	return `${e.longitude.toFixed(6)},${e.latitude.toFixed(6)}`;
}
function rr(e) {
	return Array.isArray(e) && e.length === 2 && Number.isFinite(e[0]) && Number.isFinite(e[1]) && Math.abs(e[0]) <= 180 && Math.abs(e[1]) <= 90;
}
function ir(e) {
	if (e?.provider !== "brouter-osm" || !Array.isArray(e.segments) || e.segments.length > 1e3 || !Number.isFinite(Date.parse(e.checkedAt))) return;
	let t = 0;
	for (let n of e.segments) if (!tr.has(n?.kind) || !Array.isArray(n.geometry) || n.geometry.length < 2 || (t += n.geometry.length, t > 12e3 || !n.geometry.every(rr))) return;
	let n = `${e.geometryHash}:${e.checkedAt}`;
	if (!Qn.has(n)) {
		Qn.add(n), Qn.size > 64 && Qn.delete(Qn.values().next().value);
		for (let t of e.segments) for (let n = 1; n < t.geometry.length; n++) {
			let r = t.geometry[n - 1], i = t.geometry[n], a = nr({
				longitude: r[0],
				latitude: r[1]
			}), o = nr({
				longitude: i[0],
				latitude: i[1]
			});
			for (let n of [`${a}:${o}`, `${o}:${a}`]) {
				let r = Zn.get(n);
				t.kind === "unknown" && r?.kind !== "unknown" && r && Date.parse(r.checkedAt) > Date.now() - 864e5 || (Zn.delete(n), Zn.set(n, {
					kind: t.kind,
					checkedAt: e.checkedAt
				}), Zn.size > 4e4 && Zn.delete(Zn.keys().next().value));
			}
		}
		er++;
	}
}
function ar(e) {
	let t = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t));
	if (t.length < 2 || !Zn.size) return;
	let n = [], r = {}, i = 0, a = 0, o = !0, s = (/* @__PURE__ */ new Date()).toISOString();
	for (let e = 1; e < t.length; e++) {
		let c = t[e - 1], l = t[e], u = m(c, l);
		if (u <= 0) continue;
		let d = Zn.get(`${nr(c)}:${nr(l)}`), f = d && Date.parse(d.checkedAt) > Date.now() - 864e5, p = f ? d.kind : "unknown";
		f ? (a++, d.checkedAt < s && (s = d.checkedAt)) : o = !1, i += u, r[p] = (r[p] || 0) + u;
		let h = n.at(-1), g = [l.longitude, l.latitude];
		h?.kind === p ? (h.lengthMeters += u, h.geometry.push(g)) : n.push({
			kind: p,
			lengthMeters: u,
			geometry: [[c.longitude, c.latitude], g]
		});
	}
	return a ? {
		complete: o,
		report: {
			provider: "brouter-osm",
			geometryHash: "",
			checkedAt: s,
			totalMeters: i,
			totals: r,
			segments: n
		}
	} : void 0;
}
function or(e) {
	let t = Jn(e);
	t && ir(t);
	let n = $n.get(e.segments);
	if (n?.revision === er) return n.value;
	let r = ar(e);
	return $n.set(e.segments, {
		revision: er,
		value: r
	}), r;
}
function sr(e) {
	let t = or(e);
	return t && Yn(e, t.report);
}
async function cr(e, t) {
	let n = e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t)).map((e) => `${nr(e)};`).join(""), r = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n));
	return {
		...t,
		geometryHash: Array.from(new Uint8Array(r), (e) => e.toString(16).padStart(2, "0")).join("")
	};
}
function lr(e) {
	return e.data?.unpaved === !0 || Wn(String(e.value)).key === "unpaved";
}
//#endregion
//#region web/mapper/visuals/terrain-sampling.ts
async function ur(e, t, n = {}) {
	let r = t.map(bt);
	if (r.length < 2 || r.some((e) => !Number.isFinite(e.lng) || !Number.isFinite(e.lat))) return null;
	if (xt(t)) return {
		points: r,
		elevationGain: dr(r)
	};
	let i = n.signal, a = Math.max(1, Math.ceil((r.length - 1) / 511)), o = [];
	for (let e = 0; e < r.length; e += a) o.push(e);
	o.at(-1) !== r.length - 1 && o.push(r.length - 1);
	let s = [0];
	for (let e = 1; e < r.length; e++) s.push(s[e - 1] + St(r[e - 1], r[e]));
	let c = Date.now() + 8e3;
	do {
		if (i?.aborted) return null;
		try {
			e.getSource("retki-terrain-dem") || e.addSource("retki-terrain-dem", {
				type: "raster-dem",
				url: "mapbox://mapbox.mapbox-terrain-dem-v1",
				tileSize: 512,
				maxzoom: 14
			}), e.getTerrain()?.source !== "retki-terrain-dem" && e.setTerrain({
				source: "retki-terrain-dem",
				exaggeration: 1
			});
			let t = o.map((t) => ({
				index: t,
				elevation: e.queryTerrainElevation([r[t].lng, r[t].lat], { exaggerated: !1 })
			}));
			if (t.every((e) => Number.isFinite(e.elevation))) {
				let e = r.map((e) => ({
					...e,
					elevation: e.elevation ?? NaN
				}));
				for (let n = 1; n < t.length; n++) {
					let r = t[n - 1], i = t[n], a = s[i.index] - s[r.index];
					for (let t = r.index; t <= i.index; t++) {
						if (Number.isFinite(e[t].elevation)) continue;
						let n = a > 0 ? (s[t] - s[r.index]) / a : 0;
						e[t].elevation = r.elevation + (i.elevation - r.elevation) * n;
					}
				}
				return {
					points: e,
					elevationGain: dr(e)
				};
			}
		} catch {}
		await new Promise((e) => {
			let t = () => {
				window.clearTimeout(n), i?.removeEventListener("abort", t), e();
			}, n = window.setTimeout(t, 250);
			i?.addEventListener("abort", t, { once: !0 });
		});
	} while (Date.now() < c);
	return null;
}
function dr(e) {
	let t = 0, n = e[0]?.elevation || 0;
	for (let r = 1; r < e.length; r++) {
		let i = e[r].elevation - n;
		i >= 1 ? (t += i, n = e[r].elevation) : i <= -1 && (n = e[r].elevation);
	}
	return Math.round(t);
}
//#endregion
//#region web/mapper/route-document.ts
var fr = () => crypto.randomUUID(), pr = (e) => "lng" in e, mr = (e) => pr(e) ? Se(e.lng, e.lat) : Se(e[0], e[1]), hr = (e, t) => ({
	lng: e.longitude,
	lat: e.latitude,
	...Number.isFinite(t) ? { elevation: t } : {}
});
function gr(e) {
	let t = e?.appearance || {};
	return {
		color: t.color || "#285b4d",
		width: t.width || 6,
		direction: {
			enabled: t.directionIcon !== "none",
			...t.directionIcon && t.directionIcon !== "chevron" && t.directionIcon !== "none" ? { icon: t.directionIcon } : {}
		},
		...t.pattern === "dashed" ? { dash: [2, 2] } : t.pattern === "dotted" ? { dash: [.25, 1.5] } : {}
	};
}
function _r(e, n) {
	let r = {
		...xe({
			id: n,
			name: e.Name || "Untitled route"
		}),
		style: gr(e.Annotations)
	}, i = (e.Geometry || []).map((e) => ({
		coordinate: mr(e),
		elevation: pr(e) ? e.elevation : e[2]
	}));
	if (i.length < 2) return r;
	let a = e.Waypoints || [];
	if (a.length < 2) {
		let e = Math.max(1, Math.ceil(i.length / 49));
		a = i.filter((t, n) => n % e === 0 || n === i.length - 1).map((e) => hr(e.coordinate));
	}
	let o = mr(a[0]), s = mr(a.at(-1)), c = a.length > 2 && m(o, s) < 1;
	r.closed = c || (e.Annotations?.laps ?? 0) > 1 && m(i[0].coordinate, i.at(-1).coordinate) <= 20, c && (a = a.slice(0, -1)), r.waypoints = a.map((e) => ({
		id: fr(),
		coordinate: mr(e)
	}));
	let l = 0, u = [];
	r.segments = u;
	for (let e = 1; e < (r.closed ? r.waypoints.length + 1 : r.waypoints.length); e++) {
		let t = i.length - 1;
		if (e < (r.closed ? r.waypoints.length : r.waypoints.length - 1)) {
			let n = Infinity;
			for (let a = l; a < i.length; a++) {
				let o = m(i[a].coordinate, r.waypoints[e].coordinate);
				o < n && (n = o, t = a);
			}
		}
		let n = i.slice(l, t + 1);
		n.length < 2 && n.push(n[0] || i[l]);
		let a = {
			type: "LineString",
			coordinates: n.map((e) => e.coordinate)
		};
		u.push({
			id: fr(),
			startWaypointId: r.waypoints[e - 1].id,
			endWaypointId: r.waypoints[e % r.waypoints.length].id,
			geometry: a,
			distanceMeters: v(a),
			source: { providerId: "saved" },
			...n.every((e) => Number.isFinite(e.elevation)) ? { elevations: n.map((e) => e.elevation) } : {}
		}), l = t;
	}
	let d = e.Annotations || {}, f = y(r);
	return r.annotationTypes = (d.guides || []).map((e) => ({
		id: e.id,
		label: e.label,
		color: e.color
	})), r.sections = (d.sections || []).flatMap((e) => {
		let n = t(r, e.startM / f), i = t(r, e.endM / f);
		return n && i ? [{
			id: e.id,
			start: n,
			end: i,
			annotationTypeId: e.guideId,
			name: e.label
		}] : [];
	}), r.markers = (d.markers || []).flatMap((e) => {
		let n = t(r, e.distanceM / f);
		return n ? [{
			id: e.id,
			anchor: n,
			label: e.label,
			kind: {
				REGROUP: "regroup",
				WATER: "water",
				CAUTION: "hazard"
			}[e.type] || "regroup"
		}] : [];
	}), d.surface && (r.extensions = { "retki.surfaces": { primary: {
		geometry: qn(r),
		report: d.surface
	} } }), d.laps && d.laps > 1 && (r.extensions = {
		...r.extensions,
		"retki.circuit": { primary: d.laps }
	}), d.circuits?.length && (r.extensions = {
		...r.extensions,
		"retki.circuitSections": { primary: d.circuits.flatMap((e) => {
			let n = t(r, e.startOffset), i = t(r, e.endOffset);
			return n && i ? [{
				id: e.id,
				name: e.name || "Circuit",
				start: n,
				end: i,
				laps: e.laps
			}] : [];
		}) }
	}), r;
}
function vr(e, t = e?.ID || "new") {
	return e?.Variants?.mapperDocument ? Sr(xr(e.Variants.mapperDocument)) : _r(e || {}, t);
}
function yr(e) {
	return e.segments.flatMap((e, t) => e.geometry.coordinates.slice(+!!t).map((n, r) => hr(n, e.elevations?.[r + +!!t])));
}
function br(e) {
	return !e.variants?.length || !e.variantNetwork ? e : {
		...e,
		waypoints: [],
		segments: [],
		sections: [],
		markers: []
	};
}
function xr(e) {
	let t = e.variants?.find((t) => t.id === e.activeVariantId);
	if (!t || !e.variantNetwork) return e;
	let n = new Map(e.variantNetwork.waypoints.map((e) => [e.id, e]));
	return {
		...e,
		closed: t.closed ?? !1,
		geometryLocked: t.geometryLocked ?? !1,
		waypoints: (t.waypointIds || []).flatMap((e) => {
			let t = n.get(e);
			return t ? [t] : [];
		}),
		segments: ee(t, e.variantNetwork),
		sections: t.sections || [],
		markers: t.markers || [],
		style: {
			...t.style,
			color: t.style?.color ?? t.color ?? e.style.color ?? "#285b4d"
		}
	};
}
function Sr(e) {
	let t = (e) => e?.icon === "chevron" && e.size === .95 && e.spacing === 160, n = (e) => {
		if (!t(e.direction)) return e;
		let { icon: n, size: r, spacing: i, ...a } = e.direction;
		return {
			...e,
			direction: a
		};
	}, r = n(e.style), i = e.variants?.map((e) => e.style && t(e.style.direction) ? {
		...e,
		style: n(e.style)
	} : e);
	return r === e.style && i?.every((t, n) => t === e.variants[n]) !== !1 ? e : {
		...e,
		style: r,
		...i ? { variants: i } : {}
	};
}
//#endregion
//#region web/mapper/terrain-elevation.ts
async function Cr(e, t, n) {
	let r = await ur(e, yr(t), { signal: n });
	if (!r || n.aborted) return null;
	let i = 0;
	return t.segments.map((e) => {
		let t = r.points.slice(i, i + e.geometry.coordinates.length).map((e) => e.elevation);
		return i += e.geometry.coordinates.length - 1, {
			...e,
			elevations: t
		};
	});
}
//#endregion
//#region web/mapper/profile-hover.ts
function wr(e, t, n) {
	let r = 0, i = null, a = !1, o = null, s = /* @__PURE__ */ new Map(), c = () => {
		r && cancelAnimationFrame(r), r = 0, i = null, a && n()?.clearHover(), a = !1;
	}, l = () => {
		r = 0;
		let l = i;
		i = null;
		let u = n();
		if (!l || !u || l.originalEvent?.buttons || e.isMoving() || !e.getLayer("the-mapper-route-hit-area")) {
			c();
			return;
		}
		let d = l.originalEvent?.target;
		if (d instanceof Element && d.closest("button, a, input, select, textarea, .mapboxgl-ctrl")) {
			c();
			return;
		}
		let f = e.queryRenderedFeatures(l.point, { layers: ["the-mapper-route-hit-area"] })[0];
		if (!f) {
			c();
			return;
		}
		let p = t();
		if (p.segments !== o) {
			s.clear();
			let e = 0;
			for (let t of p.segments) s.has(t.id) || s.set(t.id, {
				offset: e,
				points: t.geometry.coordinates.map((e) => ({
					lng: e.longitude,
					lat: e.latitude
				}))
			}), e += v(t.geometry);
			o = p.segments;
		}
		let m = s.get(String(f.properties?.segmentId));
		if (!m) {
			c();
			return;
		}
		let h = m.offset + wt(m.points, {
			lng: l.lngLat.lng,
			lat: l.lngLat.lat
		});
		a = u.focusDistance(h);
	}, u = (e) => {
		i = e, r ||= requestAnimationFrame(l);
	};
	return e.on("mousemove", u), e.on("mouseout", c), e.on("movestart", c), () => {
		c(), e.off("mousemove", u), e.off("mouseout", c), e.off("movestart", c);
	};
}
//#endregion
//#region web/mapper/elevation-range.ts
function Tr(e, t, n) {
	let r = e.at(t).point, i = e.at(n).point, a = 0, o = e.samples.length;
	for (; a < o;) {
		let n = a + o >>> 1;
		e.samples[n].distance <= t ? a = n + 1 : o = n;
	}
	let s = [[r.lng, r.lat]];
	for (let t = a; t < e.points.length && e.samples[t].distance < n; t++) s.push([e.points[t].lng, e.points[t].lat]);
	return s.push([i.lng, i.lat]), s;
}
//#endregion
//#region web/mapper/map-slopes.ts
function Er(e, t, n) {
	let r = `retki-map-${t}`, i = [
		`${r}-halo`,
		`${r}-line`,
		`${r}-ends`,
		`${r}-labels`
	], a = t === "climbs" ? "#ea580c" : "#2563eb", o = t === "climbs" ? "#9a3412" : "#1e40af", s = t === "climbs" ? "Climb" : "Descent", c = null, l = !1, u = null, d = {
		type: "FeatureCollection",
		features: []
	}, f = () => {
		if (e.getLayer("the-mapper-route")) {
			e.getSource(r) || (e.addSource(r, {
				type: "geojson",
				data: d
			}), e.addLayer({
				id: i[0],
				type: "line",
				source: r,
				filter: [
					"==",
					["geometry-type"],
					"LineString"
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": "#fff",
					"line-width": 13,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: i[1],
				type: "line",
				source: r,
				filter: [
					"==",
					["geometry-type"],
					"LineString"
				],
				layout: {
					"line-cap": "round",
					"line-join": "round"
				},
				paint: {
					"line-color": a,
					"line-width": 7,
					"line-opacity": .95
				}
			}), e.addLayer({
				id: i[2],
				type: "circle",
				source: r,
				filter: [
					"==",
					["get", "role"],
					"end"
				],
				paint: {
					"circle-radius": 4,
					"circle-color": a,
					"circle-stroke-color": "#fff",
					"circle-stroke-width": 2
				}
			}), e.addLayer({
				id: i[3],
				type: "symbol",
				source: r,
				filter: [
					"==",
					["get", "role"],
					"label"
				],
				layout: {
					"text-field": ["get", "label"],
					"text-size": 12,
					"text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
					"text-anchor": "bottom",
					"text-offset": [0, -1],
					"text-padding": 8
				},
				paint: {
					"text-color": o,
					"text-halo-color": "#fff",
					"text-halo-width": 2
				}
			})), e.getSource(r).setData(d);
			for (let n of i) e.setLayoutProperty(n, "visibility", l && c?.[t].length ? "visible" : "none");
		}
	}, p = (e, n) => {
		c = e, l = n, e !== u && (u = e, d = {
			type: "FeatureCollection",
			features: e?.[t].flatMap((n, r) => {
				let i = Tr(e, n.startM, n.endM), a = e.at((n.startM + n.endM) / 2).point, o = {
					climb: r + 1,
					grade: n.grade,
					distanceMeters: n.distanceM,
					gainMeters: n.gainM,
					lossMeters: n.lossM,
					kind: t,
					label: `${s} ${r + 1} · ${Number(n.grade.toFixed(1))}%`
				};
				return [
					{
						type: "Feature",
						properties: o,
						geometry: {
							type: "LineString",
							coordinates: i
						}
					},
					{
						type: "Feature",
						properties: {
							...o,
							role: "label"
						},
						geometry: {
							type: "Point",
							coordinates: [a.lng, a.lat]
						}
					},
					...[i[0], i.at(-1)].map((e) => ({
						type: "Feature",
						properties: {
							...o,
							role: "end"
						},
						geometry: {
							type: "Point",
							coordinates: e
						}
					}))
				];
			}) || []
		}), f();
	}, m = (r) => {
		if (!n || !l || !c || !r.lngLat) return;
		let a = e.queryRenderedFeatures(r.point, { layers: i.filter((t) => e.getLayer(t)) })[0], o = Number(a?.properties?.climb) - 1, s = c[t][o];
		s && Number.isFinite(r.lngLat.lng) && Number.isFinite(r.lngLat.lat) && n(s, o, [r.lngLat.lng, r.lngLat.lat]);
	};
	return n && e.on("click", m), e.on("style.load", f), {
		update: p,
		destroy() {
			n && e.off("click", m), e.off("style.load", f);
			for (let t of [...i].reverse()) e.getLayer(t) && e.removeLayer(t);
			e.getSource(r) && e.removeSource(r);
		}
	};
}
//#endregion
//#region web/mapper/variant-name.ts
function Dr(e) {
	return e.replace(/^(?:[A-Z]\s*·\s*)+/, "").trim() || "Route option";
}
function Or(e, t) {
	let n = Dr(e).slice(0, 85), r = `${n} copy`, i = 2;
	for (; t.some((e) => Dr(e.name) === r);) r = `${n} copy ${i++}`;
	return r;
}
//#endregion
//#region web/mapper/surface-overlays.ts
function kr(e, t) {
	let n = e.style.width ?? 5, r = Math.max(5, n);
	return Pr(e, t).flatMap((t) => {
		let n = Fr(e, t), i = Lr();
		return n ? [{
			id: `surface:${t.id}`,
			geometry: n,
			interactive: !1,
			placement: "above-route",
			color: i.color,
			decoration: i.decoration,
			decorationColor: i.decorationColor,
			opacity: 1,
			width: r
		}] : [];
	});
}
var Ar = 200, jr = 50, Mr = 30, Nr = .01;
function Pr(e, t) {
	let n = /* @__PURE__ */ new Map(), r = 0, i, a = [];
	for (let t of e.segments) {
		let e = t.geometry.coordinates[0];
		i && e && m(i, e) > 1 && a.push(r), i = t.geometry.coordinates.at(-1);
		let o = v(t.geometry);
		n.set(t.id, {
			start: r,
			length: o
		}), r += o;
	}
	let o = (e, t) => !a.some((n) => n >= e - Nr && n <= t + Nr), s = [];
	for (let e of t) {
		let t = n.get(e.start.segmentId), r = n.get(e.end.segmentId);
		t && r && s.push({
			fact: e,
			start: t.start + t.length * e.start.offset,
			end: r.start + r.length * e.end.offset,
			kind: lr(e) ? "unpaved" : Wn(String(e.value)).key
		});
	}
	s.sort((e, t) => e.start - t.start || e.end - t.end);
	let c = (e, t) => ({
		...e,
		end: t.end,
		fact: {
			...e.fact,
			end: t.fact.end
		}
	}), l = [];
	for (let e of s) {
		if (e.kind !== "unpaved") continue;
		let t = l.at(-1);
		t && e.start <= t.end + Nr && o(t.end, e.start) ? e.end > t.end && (l[l.length - 1] = c(t, e)) : l.push(e);
	}
	let u = (e, t) => s.some((n) => n.kind === "paved" && n.start < t - Nr && n.end > e + Nr), d = [];
	for (let e of l) {
		let t = d.at(-1), n = t ? e.start - t.end : Infinity, r = t ? Math.min(t.end - t.start, e.end - e.start) : 0, i = t && u(t.end, e.start) ? jr : Ar;
		t && r >= Mr && n <= Math.min(i, r) && o(t.end, e.start) ? d[d.length - 1] = c(t, e) : d.push(e);
	}
	return d.map((e) => e.fact);
}
function Fr(e, t) {
	let n = e.segments.findIndex(({ id: e }) => e === t.start.segmentId), r = e.segments.findIndex(({ id: e }) => e === t.end.segmentId);
	if (n === -1 || r < n) return;
	let i = [];
	for (let a = n; a <= r; a += 1) {
		let o = e.segments[a];
		if (!o) continue;
		let s = g(o.geometry, a === n ? t.start.offset : 0, a === r ? t.end.offset : 1);
		for (let e of s.coordinates) {
			let t = i.at(-1);
			(t?.latitude !== e.latitude || t.longitude !== e.longitude) && i.push(e);
		}
	}
	return i.length < 2 ? void 0 : {
		type: "LineString",
		coordinates: i
	};
}
function Ir(e) {
	return [...new Set(e.filter(lr).map(({ value: e }) => Wn(String(e)).key))].map((e) => {
		let t = Lr();
		return {
			id: `surface:${e}`,
			label: Wn(e).label,
			color: t.color,
			decoration: t.decoration,
			description: "Known unpaved surfaces. The route color does not imply pavement; missing surface tags remain unknown. Short gaps may be joined visually without changing surface totals."
		};
	});
}
function Lr() {
	return {
		color: "#9a6700",
		decorationColor: "#fff6df",
		decoration: "dotted"
	};
}
//#endregion
//#region web/mapper/upstream/packages/renderer/src/marker-kinds.ts
var Rr = class {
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
	register(e) {
		if (!e.id.trim() || !e.label.trim()) throw Error("A marker kind needs an id and label.");
		let t = { ...e };
		return this.#e.set(e.id, t), this.#n(), () => {
			this.#e.get(e.id) === t && (this.#e.delete(e.id), this.#n());
		};
	}
	subscribe(e) {
		return this.#t.add(e), () => this.#t.delete(e);
	}
	#n() {
		for (let e of this.#t) e();
	}
}, zr = (e) => e.style.colorBy === "elevation" || e.style.colorBy === "grade";
function Br(e) {
	let t = /* @__PURE__ */ new Set([...e.sections.map(({ annotationTypeId: e }) => e), ...e.markers.map(({ annotationTypeId: e }) => e)]), n = e.annotationTypes.filter(({ id: e }) => t.has(e)).map(({ id: e, label: t, color: n, icon: r }) => ({
		id: `type:${e}`,
		label: t,
		color: n,
		...r ? { icon: r } : {}
	}));
	if (zr(e)) {
		let t = Jt(e.style) ?? Pt, r = Vt(e);
		r && (n.push({
			id: "elevation:low",
			label: `Lowest ${Math.round(r.min)} m`,
			color: t[0]
		}), n.push({
			id: "elevation:high",
			label: `Highest ${Math.round(r.max)} m`,
			color: t.at(-1)
		}));
	}
	for (let t of e.sections) !t.annotationTypeId && t.name && n.push({
		id: `section:${t.id}`,
		label: t.name,
		color: t.style?.color ?? e.style.color ?? "#2563eb"
	});
	return n;
}
function Vr(e) {
	let t = e.variants ?? [], n = t.findIndex(({ id: t }) => t === e.activeVariantId);
	return n >= 0 ? Dr(t[n].name || e.name) : e.name;
}
function Hr(e) {
	let t = e.style.color ?? "#285b4d";
	if (zr(e)) return `linear-gradient(90deg, ${(Jt(e.style) ?? Pt).join(", ")})`;
	let n = Jt(e.style);
	if (!n) return t;
	let r = e.style.gradientMode ?? "blend";
	if (r === "blend") return `linear-gradient(90deg, ${n.join(", ")})`;
	let i = n.map((e, t) => `${e} ${t / n.length * 100}% ${(t + 1) / n.length * 100}%`);
	return `linear-gradient(${r === "ribbon" ? "180deg" : "90deg"}, ${i.join(", ")})`;
}
var Ur = new Rr([
	$("regroup", "Regroup", "Ride", "R", "#0f766e", "Wait here so the group can come back together.", [{
		key: "waitMinutes",
		label: "Maximum wait (minutes)",
		type: "number"
	}, {
		key: "instructions",
		label: "Regroup instructions",
		type: "text",
		placeholder: "Wait past the intersection"
	}]),
	$("cafe", "Café stop", "Food & drink", "C", "#92400e", "Coffee, food, and a planned break.", [{
		key: "plannedMinutes",
		label: "Planned stop (minutes)",
		type: "number"
	}, {
		key: "website",
		label: "Website",
		type: "text",
		placeholder: "https://…"
	}]),
	$("water", "Water", "Food & drink", "W", "#0284c7", "A place to refill bottles."),
	$("food", "Food", "Food & drink", "F", "#ea580c", "A planned food stop."),
	$("viewpoint", "Viewpoint", "Places", "V", "#7c3aed", "A lookout or scenic stop."),
	$("photo", "Photo spot", "Places", "P", "#db2777", "A planned photo stop."),
	$("repair", "Bike repair", "Support", "B", "#475569", "Bike shop, tools, or mechanical support."),
	$("first-aid", "First aid", "Support", "+", "#dc2626", "Medical or first-aid support."),
	$("toilets", "Toilets", "Support", "T", "#4f46e5", "Public washrooms."),
	$("hazard", "Hazard", "Safety", "!", "#dc2626", "A dangerous crossing, surface, or obstruction.", [{
		key: "severity",
		label: "Severity",
		type: "select",
		options: [
			{
				value: "caution",
				label: "Caution"
			},
			{
				value: "danger",
				label: "Danger"
			},
			{
				value: "impassable",
				label: "Impassable"
			}
		]
	}, {
		key: "warning",
		label: "Warning",
		type: "text",
		placeholder: "Describe the hazard"
	}]),
	$("parking", "Parking", "Logistics", "P", "#334155", "Vehicle parking or ride meeting point."),
	$("lodging", "Lodging", "Logistics", "L", "#0369a1", "Hotel, campsite, or overnight stop.")
]);
function $(e, t, n, r, i, a, o) {
	return {
		id: e,
		label: t,
		category: n,
		description: a,
		presentation: {
			glyph: r,
			color: i,
			label: { visible: !0 }
		},
		...o ? { fields: o } : {}
	};
}
//#endregion
//#region web/mapper/feature-flags.ts
function Wr(e) {
	let t = e.getElementById("route-feature-flags")?.textContent, n = t ? JSON.parse(t) : null;
	return Object.freeze({
		crits: n?.crits === !0,
		sections: n?.sections === !0,
		surfaces: n?.surfaces === !0,
		memeMusic: n?.memeMusic === !0,
		memeMode: n?.memeMode === !0
	});
}
//#endregion
//#region web/mapper/route-renderer.ts
function Gr(e) {
	return new Hn({
		decorativePatterns: !1,
		style: Vn.outdoors,
		...e,
		waypointStyle: {
			endpointRadius: 12,
			viaRadius: 2.5,
			startColor: "#416c86",
			finishColor: "#283d48",
			loopColor: "#416c86",
			...e.waypointStyle
		}
	});
}
//#endregion
//#region web/mapper/stop-icons.tsx
var Kr = {
	water: "Drinking water",
	cafe: "Café",
	food: "Food"
}, qr = {
	water: "<path d=\"M12 3.5s5.5 6 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 9.5 12 3.5 12 3.5Z\"/>",
	cafe: "<path d=\"M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4Z\"/><path d=\"M16 11.5h1.2a2.3 2.3 0 0 1 0 4.6H16\"/><path d=\"M9 4.5v2.5M12 4.5v2.5\"/>",
	food: "<path d=\"M8 3v7a2 2 0 0 1-2 2M8 3v7a2 2 0 0 0 2 2M8 12v9M6 3v4M10 3v4\"/><path d=\"M17 21V3c-2 1.2-3 4-3 7.5h3\"/>"
};
function Jr(e) {
	return `<svg viewBox="0 0 24 24" aria-hidden="true">${qr[e]}</svg>`;
}
function Yr({ kind: e }) {
	return /* @__PURE__ */ (0, J.jsx)("span", {
		className: `retki-stop-icon retki-stop-icon--${e}`,
		"aria-hidden": "true",
		dangerouslySetInnerHTML: { __html: Jr(e) }
	});
}
//#endregion
//#region web/mapper/planned-stops.ts
function Xr(e) {
	return {
		placeKind: e.kind,
		...e.source ? { placeSource: e.source } : {},
		...e.address ? { address: e.address } : {},
		...e.openingHours?.length ? { openingHours: [...e.openingHours] } : {}
	};
}
function Zr(e) {
	let t = /* @__PURE__ */ new Map(), n = 0;
	for (let r of e.segments) t.has(r.startWaypointId) || t.set(r.startWaypointId, n), n += v(r.geometry), t.has(r.endWaypointId) || t.set(r.endWaypointId, n);
	let r = [];
	for (let n of e.waypoints) {
		let i = t.get(n.id);
		if (!n.name?.trim() || i === void 0) continue;
		let a = n.data ?? {}, o = typeof a.placeKind == "string" ? a.placeKind : "", s = n.id === e.waypoints[0]?.id || n.id === e.waypoints.at(-1)?.id, c = n.name.trim();
		(o || !/^Waypoint \d+$/.test(c) && (!s || c !== "Start" && c !== "Finish")) && r.push({
			id: `waypoint:${n.id}`,
			name: n.name,
			kind: o,
			kindLabel: Ur.get(o)?.label ?? "Stop",
			coordinate: n.coordinate,
			distanceM: i,
			...a.placeSource === "osm" || a.placeSource === "mapbox" ? { source: a.placeSource } : {},
			...typeof a.address == "string" ? { address: a.address } : {},
			openingHours: Array.isArray(a.openingHours) ? a.openingHours.filter((e) => typeof e == "string") : []
		});
	}
	let i = n;
	for (let t of e.markers) {
		let n = d(e, t.anchor), a = e.segments.find((e) => e.id === t.anchor.segmentId);
		if (n === void 0 || !a) continue;
		let o = _(a.geometry, t.anchor.offset);
		if (!o) continue;
		let s = t.kind ? Ur.get(t.kind) : void 0;
		r.push({
			id: `marker:${t.id}`,
			name: t.label?.trim() || s?.label || "Stop",
			kind: t.kind ?? "",
			kindLabel: s?.label ?? "Stop",
			coordinate: o,
			distanceM: n * i,
			openingHours: []
		});
	}
	return r.sort((e, t) => e.distanceM - t.distanceM);
}
//#endregion
//#region web/mapper/stop-popup.ts
function Qr(e, t, n) {
	let r = (e, t, n) => {
		let r = document.createElement(e);
		return r.className = t, n !== void 0 && (r.textContent = n), r;
	}, i = r("div", "retki-stop-popup");
	i.append(r("span", "retki-stop-popup__category", Kr[e.kind])), i.append(r("h3", "retki-stop-popup__title", e.name || Kr[e.kind])), e.address && i.append(r("p", "retki-stop-popup__address", e.address));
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
function $r(e, t, n) {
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
export { ct as $, Yn as A, jt as B, vr as C, qn as D, hr as E, Gn as F, gt as G, yt as H, Vn as I, pt as J, ht as K, Jt as L, or as M, Xn as N, cr as O, Jn as P, nt as Q, Pt as R, br as S, O as St, _r as T, vt as U, Et as V, _t as W, rt as X, et as Y, ut as Z, Dr as _, we as _t, Kr as a, Qe as at, wr as b, xe as bt, Gr as c, We as ct, Br as d, Ee as dt, lt as et, Vr as f, Ne as ft, Or as g, je as gt, kr as h, Me as ht, Zr as i, $e as it, sr as j, ir as k, Wr as l, Ue as lt, Ir as m, Ae as mt, Qr as n, dt as nt, Yr as o, Je as ot, Hr as p, Te as pt, mt as q, Xr as r, ot as rt, Jr as s, Ke as st, $r as t, at as tt, Ur as u, Fe as ut, Er as v, Ce as vt, yr as w, Cr as x, be as xt, Tr as y, Se as yt, Nt as z };

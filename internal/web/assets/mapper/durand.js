import { S as e, i as t, o as n, r, t as i, v as a } from "./client-DWuVMq92.js";
//#region web/mapper/experiments/durand-data.ts
var o = r(), s = i(), c = [
	{
		lng: -79.8845,
		lat: 43.2493
	},
	{
		lng: -79.8845,
		lat: 43.2536
	},
	{
		lng: -79.8844,
		lat: 43.2578
	},
	{
		lng: -79.8778,
		lat: 43.2578
	},
	{
		lng: -79.8705,
		lat: 43.2577
	},
	{
		lng: -79.8634,
		lat: 43.2576
	},
	{
		lng: -79.8635,
		lat: 43.2535
	},
	{
		lng: -79.8636,
		lat: 43.2492
	},
	{
		lng: -79.8637,
		lat: 43.2449
	},
	{
		lng: -79.8706,
		lat: 43.245
	},
	{
		lng: -79.8776,
		lat: 43.2451
	},
	{
		lng: -79.8846,
		lat: 43.2452
	},
	{
		lng: -79.8845,
		lat: 43.2493
	}
], l = a(c), u = [
	0,
	.08,
	.17,
	.26,
	.36,
	.45,
	.55,
	.65,
	.75,
	.85,
	.94
];
function d(e, t) {
	return [...e.map((e, t) => ({
		seconds: t * 60,
		meters: e * l.total
	})), {
		seconds: t,
		meters: l.total
	}];
}
var f = [
	{
		id: "riley",
		name: "Riley",
		color: "#a95432",
		avatar: "cat",
		samples: d([
			0,
			.08,
			.22,
			.32,
			.37,
			.45,
			.55,
			.65,
			.75,
			.85,
			.95
		], 620)
	},
	{
		id: "jules",
		name: "Jules",
		color: "#596c9b",
		avatar: "dog",
		samples: d([
			0,
			.08,
			.17,
			.26,
			.36,
			.45,
			.6,
			.72,
			.79,
			.85,
			.94
		], 628)
	},
	{
		id: "sam",
		name: "Sam",
		color: "#285b4d",
		avatar: "duck",
		samples: d([...u.slice(0, 10), .98], 612)
	},
	{
		id: "alex",
		name: "Alex",
		color: "#93733f",
		avatar: "panda",
		samples: d(u, 633)
	},
	{
		id: "morgan",
		name: "Morgan",
		color: "#825b81",
		avatar: "turtle",
		samples: d(u.map((e, t) => Math.max(0, e - (t ? .003 : 0))), 638)
	},
	{
		id: "kit",
		name: "Kit",
		color: "#3e7b86",
		avatar: "cockatiel",
		samples: d(u.map((e, t) => Math.max(0, e - (t ? .006 : 0))), 644)
	}
], p = Math.max(...f.map((e) => e.samples.at(-1).seconds)), m = [
	{
		seconds: 0,
		label: "Roll out",
		headline: "Together at the start",
		detail: "Six simulated riders. One clock. Watch the gaps open and close."
	},
	{
		seconds: 100,
		label: "Attack",
		headline: "Riley goes clear",
		detail: "The cat accelerates away from the group. The gap is distance on the road, not a different replay speed."
	},
	{
		seconds: 300,
		label: "Catch",
		headline: "Back together",
		detail: "The group catches Riley. Everyone reaches the same part of the course at the same time."
	},
	{
		seconds: 355,
		label: "Counter",
		headline: "Jules counterattacks",
		detail: "A second acceleration opens a new gap. Riley is back in the chasing group."
	},
	{
		seconds: 540,
		label: "Caught again",
		headline: "The chase comes back",
		detail: "Jules is caught. The leading riders are together again before the finish."
	},
	{
		seconds: 590,
		label: "Sprint",
		headline: "Sam opens the sprint",
		detail: "Watch the duck come through. Different finishing times determine the final order."
	}
];
function h(e, t) {
	let n = 1;
	for (; n < e.length - 1 && e[n].seconds < t;) n++;
	let r = e[n - 1], i = e[n], a = Math.max(0, Math.min(1, (t - r.seconds) / (i.seconds - r.seconds)));
	return {
		meters: r.meters + (i.meters - r.meters) * a,
		speed: t >= e.at(-1).seconds ? 0 : (i.meters - r.meters) / (i.seconds - r.seconds) * 3.6
	};
}
//#endregion
//#region web/mapper/experiments/durand.tsx
var g = t();
function _({ token: t }) {
	let r = (0, o.useRef)(null), i = (0, o.useRef)(null), a = (0, o.useRef)([]), s = (0, o.useRef)(0), [u, d] = (0, o.useState)(0), [_, v] = (0, o.useState)(!1), [y, b] = (0, o.useState)(8), [x, S] = (0, o.useState)(""), C = (0, o.useCallback)((e) => {
		let t = f.map((t) => ({
			rider: t,
			...h(t.samples, e)
		})), n = [...t].sort((e, t) => t.meters - e.meters || e.rider.samples.at(-1).seconds - t.rider.samples.at(-1).seconds)[0].rider.id;
		for (let e of a.current) {
			let r = t.find((t) => t.rider.id === e.rider.id), i = l.at(r.meters);
			e.marker.setLngLat([i.lng, i.lat]), e.element.classList.toggle("is-leader", e.rider.id === n);
		}
	}, []);
	(0, o.useEffect)(() => {
		let e = !1;
		return import("./mapbox-global-DT0LsVV7.js").then(({ Map: o, Marker: u, NavigationControl: d }) => {
			if (e || !r.current) return;
			if (!t) {
				S("A Mapbox token is needed to display the map. The replay controls and standings still work.");
				return;
			}
			let p = new o({
				container: r.current,
				accessToken: t,
				style: "mapbox://styles/mapbox/outdoors-v12",
				center: [-79.874, 43.251],
				zoom: 13.5,
				attributionControl: !0
			});
			i.current = p, p.addControl(new d({ showCompass: !1 }), "top-right");
			let m = () => p.fitBounds(l.bounds(0, l.total), {
				padding: {
					top: 64,
					bottom: 72,
					left: 52,
					right: 52
				},
				duration: 0
			});
			p.on("resize", m), p.on("error", () => S("Some map tiles could not load. Check your connection.")), p.on("load", () => {
				if (e) return;
				S(""), p.addSource("demo-course", {
					type: "geojson",
					data: {
						type: "Feature",
						properties: {},
						geometry: {
							type: "LineString",
							coordinates: c.map((e) => [e.lng, e.lat])
						}
					}
				}), p.addLayer({
					id: "demo-course-outline",
					type: "line",
					source: "demo-course",
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-color": "#fff",
						"line-width": 8
					}
				}), p.addLayer({
					id: "demo-course-line",
					type: "line",
					source: "demo-course",
					layout: {
						"line-cap": "round",
						"line-join": "round"
					},
					paint: {
						"line-color": "#285b4d",
						"line-width": 4
					}
				}), m();
				let t = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
				a.current = f.map((e, r) => {
					let i = document.createElement("div");
					i.className = "durand-rider", i.style.setProperty("--rider-color", e.color);
					let a = document.createElement("span");
					a.className = "durand-rider__label", a.textContent = e.name;
					let o = document.createElement("span");
					o.className = "durand-rider__art", o.innerHTML = n(e.avatar, !t), i.append(a, o), i.title = e.name;
					let s = c[0];
					return {
						rider: e,
						marker: new u({
							element: i,
							offset: [(r % 3 - 1) * 12, Math.floor(r / 3) * 10],
							anchor: "bottom"
						}).setLngLat([s.lng, s.lat]).addTo(p),
						element: i
					};
				}), C(s.current);
			});
		}).catch(() => {
			e || S("The map could not load. You can still explore the timeline and standings.");
		}), () => {
			e = !0, a.current.forEach((e) => e.marker.remove()), a.current = [], i.current?.remove(), i.current = null;
		};
	}, [t, C]), (0, o.useEffect)(() => {
		if (!_) return;
		let e = 0, t, n = -Infinity, r = (i) => {
			t !== void 0 && (s.current = Math.min(p, s.current + (i - t) / 1e3 * y)), t = i, C(s.current), (i - n >= 100 || s.current >= p) && (d(s.current), n = i), s.current >= p ? v(!1) : e = requestAnimationFrame(r);
		};
		return e = requestAnimationFrame(r), () => cancelAnimationFrame(e);
	}, [
		_,
		y,
		C
	]), (0, o.useEffect)(() => {
		let e = () => {
			document.hidden && v(!1);
		};
		return document.addEventListener("visibilitychange", e), () => document.removeEventListener("visibilitychange", e);
	}, []);
	function w(e) {
		s.current = e, d(e), C(e);
	}
	function T() {
		s.current >= p && w(0), v((e) => !e);
	}
	let E = f.map((e) => ({
		rider: e,
		...h(e.samples, u)
	})).sort((e, t) => t.meters - e.meters || e.rider.samples.at(-1).seconds - t.rider.samples.at(-1).seconds), D = E[0], O = [...m].reverse().find((e) => e.seconds <= u) ?? m[0], k = u >= p;
	return /* @__PURE__ */ (0, g.jsxs)("div", {
		className: "durand-shell",
		children: [
			/* @__PURE__ */ (0, g.jsxs)("header", {
				className: "durand-header",
				children: [/* @__PURE__ */ (0, g.jsxs)("a", {
					href: "/",
					className: "durand-brand",
					children: ["Retki", /* @__PURE__ */ (0, g.jsx)("span", { children: "/ Durand" })]
				}), /* @__PURE__ */ (0, g.jsx)("span", {
					className: "durand-experiment-tag",
					children: "Replay experiment"
				})]
			}),
			/* @__PURE__ */ (0, g.jsxs)("div", {
				className: "durand-title",
				children: [/* @__PURE__ */ (0, g.jsxs)("div", { children: [/* @__PURE__ */ (0, g.jsx)("h1", { children: "A little friendly competition." }), /* @__PURE__ */ (0, g.jsx)("p", { children: "A shared clock. Real changes of pace. A race you can rewind." })] }), /* @__PURE__ */ (0, g.jsxs)("span", {
					className: "durand-disclaimer",
					children: [
						"Simulated riders & timings",
						/* @__PURE__ */ (0, g.jsx)("br", {}),
						"Illustrative Hamilton course"
					]
				})]
			}),
			/* @__PURE__ */ (0, g.jsxs)("main", {
				className: "durand-layout",
				children: [
					/* @__PURE__ */ (0, g.jsxs)("section", {
						className: "durand-stage",
						"aria-label": "Race replay map",
						children: [
							/* @__PURE__ */ (0, g.jsx)("div", {
								className: "durand-map",
								ref: r
							}),
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-map-label",
								children: [
									/* @__PURE__ */ (0, g.jsx)("span", { className: "durand-status-dot" }),
									"Hamilton · ",
									(l.total / 1e3).toFixed(1),
									" km",
									/* @__PURE__ */ (0, g.jsx)("span", { children: "Illustrative circuit" })
								]
							}),
							x && /* @__PURE__ */ (0, g.jsx)("p", {
								className: "durand-map-error",
								role: "alert",
								children: x
							}),
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-map-clock",
								children: [/* @__PURE__ */ (0, g.jsx)("span", { children: _ ? "Replay" : "Paused" }), /* @__PURE__ */ (0, g.jsx)("strong", { children: e(u) })]
							})
						]
					}),
					/* @__PURE__ */ (0, g.jsxs)("aside", {
						className: "durand-standings",
						"aria-label": "Live standings",
						children: [
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-standing-heading",
								children: [/* @__PURE__ */ (0, g.jsx)("h2", { children: "On the road" }), /* @__PURE__ */ (0, g.jsxs)("span", { children: [f.length, " riders"] })]
							}),
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-columns",
								children: [
									/* @__PURE__ */ (0, g.jsx)("span", { children: "Rider" }),
									/* @__PURE__ */ (0, g.jsx)("span", { children: "km/h" }),
									/* @__PURE__ */ (0, g.jsx)("span", { children: "Gap" })
								]
							}),
							/* @__PURE__ */ (0, g.jsx)("ol", { children: E.map((t, n) => {
								let r = D.meters - t.meters, i = u >= t.rider.samples.at(-1).seconds;
								return /* @__PURE__ */ (0, g.jsxs)("li", {
									style: { "--rider-color": t.rider.color },
									children: [
										/* @__PURE__ */ (0, g.jsx)("span", {
											className: "durand-position",
											children: n + 1
										}),
										/* @__PURE__ */ (0, g.jsx)("span", { className: "durand-swatch" }),
										/* @__PURE__ */ (0, g.jsxs)("span", {
											className: "durand-rider-name",
											children: [t.rider.name, /* @__PURE__ */ (0, g.jsx)("small", { children: i ? `Finished ${e(t.rider.samples.at(-1).seconds)}` : n === 0 ? "Leading" : r < 8 ? "In the group" : "Chasing" })]
										}),
										/* @__PURE__ */ (0, g.jsx)("span", {
											className: "durand-speed",
											children: i ? "—" : t.speed.toFixed(1)
										}),
										/* @__PURE__ */ (0, g.jsx)("span", {
											className: "durand-gap",
											children: i ? `+${e(t.rider.samples.at(-1).seconds - E[0].rider.samples.at(-1).seconds)}` : n === 0 ? "Lead" : r < 8 ? "Group" : `+${Math.round(r)} m`
										})
									]
								}, t.rider.id);
							}) }),
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-moment",
								children: [
									/* @__PURE__ */ (0, g.jsx)("span", { children: k ? "Finish" : O.label }),
									/* @__PURE__ */ (0, g.jsx)("h3", { children: k ? "Sam takes the sprint." : O.headline }),
									/* @__PURE__ */ (0, g.jsx)("p", { children: k ? "The final order comes from each rider’s finishing timestamp, not their average speed." : O.detail })
								]
							}),
							/* @__PURE__ */ (0, g.jsx)("p", {
								className: "durand-note",
								children: "This is synthetic distance-over-time data. No Strava data or real rider results are used. With recordings, these movements would follow the riders’ actual timestamps."
							})
						]
					}),
					/* @__PURE__ */ (0, g.jsxs)("section", {
						className: "durand-timeline",
						"aria-label": "Replay controls",
						children: [
							/* @__PURE__ */ (0, g.jsxs)("div", {
								className: "durand-playback",
								children: [
									/* @__PURE__ */ (0, g.jsx)("button", {
										type: "button",
										className: "durand-play",
										"aria-label": _ ? "Pause replay" : "Play replay",
										onClick: T,
										children: /* @__PURE__ */ (0, g.jsx)("svg", {
											width: "16",
											height: "16",
											viewBox: "0 0 24 24",
											"aria-hidden": "true",
											children: _ ? /* @__PURE__ */ (0, g.jsx)("path", { d: "M7 5h4v14H7zm6 0h4v14h-4z" }) : /* @__PURE__ */ (0, g.jsx)("path", { d: "m7 4 14 8-14 8z" })
										})
									}),
									/* @__PURE__ */ (0, g.jsx)("button", {
										type: "button",
										onClick: () => {
											v(!1), w(0);
										},
										children: "Restart"
									}),
									/* @__PURE__ */ (0, g.jsxs)("span", {
										className: "durand-time",
										children: [
											e(u),
											" ",
											/* @__PURE__ */ (0, g.jsxs)("span", { children: ["/ ", e(p)] })
										]
									}),
									/* @__PURE__ */ (0, g.jsxs)("label", {
										className: "durand-rate",
										children: ["Replay speed", /* @__PURE__ */ (0, g.jsx)("select", {
											"aria-label": "Replay speed",
											value: y,
											onChange: (e) => b(Number(e.target.value)),
											children: [
												1,
												4,
												8,
												16,
												32
											].map((e) => /* @__PURE__ */ (0, g.jsxs)("option", {
												value: e,
												children: [e, "×"]
											}, e))
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, g.jsxs)("label", {
								className: "durand-scrub",
								children: [/* @__PURE__ */ (0, g.jsx)("span", {
									className: "visually-hidden",
									children: "Race time"
								}), /* @__PURE__ */ (0, g.jsx)("input", {
									"aria-label": "Race time",
									type: "range",
									min: "0",
									max: p,
									step: ".1",
									value: u,
									onChange: (e) => {
										v(!1), w(Number(e.target.value));
									}
								})]
							}),
							/* @__PURE__ */ (0, g.jsx)("div", {
								className: "durand-moments",
								"aria-label": "Jump to a race moment",
								children: m.map((t) => /* @__PURE__ */ (0, g.jsxs)("button", {
									type: "button",
									"aria-pressed": t === O,
									onClick: () => {
										w(Math.max(0, t.seconds - 12)), v(!0);
									},
									children: [/* @__PURE__ */ (0, g.jsx)("span", { children: e(t.seconds) }), t.label]
								}, t.seconds))
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, g.jsx)("footer", {
				className: "durand-footer",
				children: "Experimental branch · Synthetic replay, not an official Durand event or Strava integration."
			})
		]
	});
}
var v = document.getElementById("durand-replay");
v && (0, s.createRoot)(v).render(/* @__PURE__ */ (0, g.jsx)(_, { token: v.dataset.mapboxToken ?? "" }));
//#endregion

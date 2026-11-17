var { Map: e, Marker: t, Popup: n, NavigationControl: r, LngLatBounds: i } = await new Promise((e, t) => {
	if (window.mapboxgl) {
		e(window.mapboxgl);
		return;
	}
	let n = document.querySelector("script[src^=\"https://api.mapbox.com/mapbox-gl-js/\"]"), r = () => {
		let e = document.getElementById("public-route-map") || document.getElementById("route-builder");
		e && (e.textContent = "The map could not load. Check your connection and try again."), t(/* @__PURE__ */ Error("Mapbox SDK could not load."));
	};
	if (!n) {
		r();
		return;
	}
	let i = setTimeout(r, 15e3);
	n.addEventListener("load", () => {
		clearTimeout(i), window.mapboxgl ? e(window.mapboxgl) : r();
	}, { once: !0 }), n.addEventListener("error", () => {
		clearTimeout(i), r();
	}, { once: !0 });
});
//#endregion
export { n as a, r as i, e as n, t as r, i as t };

import { a as e } from "./mapper-shared-BdFc_xi_.js";
//#region web/mapper/route-flyover.ts
function t(t, n) {
	let r = document.createElement("details");
	r.className = "retki-flyover", r.innerHTML = "<summary>3D preview <small>Beta</small></summary><div class=\"retki-flyover-controls\"><p>Fly along one lap. Dragging the map pauses playback.</p><div><button type=\"button\" data-play>Play</button><button type=\"button\" data-restart>Restart</button><button type=\"button\" data-close aria-label=\"Close 3D preview\">×</button></div><label>Progress<input type=\"range\" min=\"0\" max=\"100\" step=\"0.1\" value=\"0\" aria-label=\"3D preview progress\"></label><p role=\"status\"></p></div>";
	for (let e of [
		"mousedown",
		"mouseup",
		"click",
		"dblclick",
		"touchstart",
		"touchend",
		"wheel",
		"contextmenu"
	]) r.addEventListener(e, (e) => e.stopPropagation());
	t.getContainer().append(r);
	let i = r.querySelector("[data-play]"), a = r.querySelector("[data-restart]"), o = r.querySelector("[data-close]"), s = r.querySelector("input"), c = r.querySelector("[role=\"status\"]"), l = [], u = [], d = 0, f = 0, p = !1, m = 0, h = 0, g = 0, _ = 0, v = 0, y = "", b = !1, x, S = (e) => ({
		longitude: e.lng,
		latitude: e.lat
	});
	function C(e) {
		let t = 0, n = u.length - 1;
		for (; t < n;) {
			let r = t + n >>> 1;
			u[r] < e ? t = r + 1 : n = r;
		}
		let r = Math.max(0, t - 1), i = u[t] - u[r], a = i ? (e - u[r]) / i : 0;
		return {
			lng: l[r].lng + ((l[t].lng - l[r].lng + 540) % 360 - 180) * a,
			lat: l[r].lat + (l[t].lat - l[r].lat) * a
		};
	}
	function w() {
		p = !1, cancelAnimationFrame(m), h = 0, i.textContent = f >= 1 ? "Replay" : "Play";
	}
	function T() {
		w(), x &&= (t.setTerrain(x.terrain && t.getSource(x.terrain.source) ? x.terrain : null), t.jumpTo(x.camera), void 0);
	}
	function E() {
		x || (x = {
			camera: {
				center: t.getCenter(),
				zoom: t.getZoom(),
				pitch: t.getPitch(),
				bearing: t.getBearing(),
				padding: t.getPadding()
			},
			terrain: t.getTerrain?.()
		}, v = t.getBearing(), t.getSource("retki-terrain-dem") || t.addSource("retki-terrain-dem", {
			type: "raster-dem",
			url: "mapbox://mapbox.mapbox-terrain-dem-v1",
			tileSize: 512,
			maxzoom: 14
		}), t.setTerrain({
			source: "retki-terrain-dem",
			exaggeration: 1
		}));
	}
	function D(e = !1) {
		if (!d) return;
		let n = C(f * d), r = C(Math.max(0, f * d - 50)), i = C(Math.min(d, f * d + 150)), a = (Math.atan2(((i.lng - r.lng + 540) % 360 - 180) * Math.cos(n.lat * Math.PI / 180), i.lat - r.lat) * 180 / Math.PI - v + 540) % 360 - 180;
		v += e ? a : a * .18, t.jumpTo({
			center: [n.lng, n.lat],
			pitch: 60,
			bearing: v,
			zoom: 14.5
		});
	}
	function O(e) {
		p && !b && (e - g >= 33 && (h && (f = Math.min(1, f + (e - h) / (Math.max(30, Math.min(180, d / 1e3 * 3)) * 1e3))), h = e, g = e, D(), (e - _ >= 100 || f === 1) && (s.value = String(f * 100), c.textContent = `${(f * d / 1e3).toFixed(1)} / ${(d / 1e3).toFixed(1)} km`, _ = e), f >= 1) ? (w(), c.textContent = "Preview complete. Replay or close to return to your map.") : m = requestAnimationFrame(O));
	}
	i.onclick = () => {
		p ? w() : d && (f >= 1 && (f = 0), E(), p = !0, h = 0, g = 0, i.textContent = "Pause", D(!0), m = requestAnimationFrame(O));
	}, a.onclick = () => {
		w(), f = 0, s.value = "0", d && (E(), D(!0)), c.textContent = "Ready to play.";
	}, o.onclick = () => {
		r.open = !1, T(), r.querySelector("summary")?.focus();
	}, s.oninput = () => {
		w(), f = Number(s.value) / 100, d && (E(), D(!0)), c.textContent = `${(f * d / 1e3).toFixed(1)} / ${(d / 1e3).toFixed(1)} km`;
	}, r.addEventListener("toggle", () => {
		r.open || T();
	});
	let k = (e) => {
		e.originalEvent && w();
	}, A = () => {
		document.hidden && w();
	}, j = (e) => {
		r.open && e.key === "Escape" && !e.defaultPrevented && (e.preventDefault(), r.open = !1, T(), r.querySelector("summary")?.focus());
	}, M = () => {
		T(), r.open = !1;
	};
	t.on("movestart", k), t.on("style.load", M), document.addEventListener("visibilitychange", A), window.addEventListener("keydown", j);
	function N() {
		let t = n(), r = t.map((e) => `${e.lng},${e.lat}`).join(";");
		if (r !== y) {
			y = r, T(), l = t, u = [], d = 0, f = 0, s.value = "0";
			for (let t = 0; t < l.length; t++) t && (d += e(S(l[t - 1]), S(l[t]))), u.push(d);
			i.disabled = a.disabled = s.disabled = l.length < 2 || d < 1, c.textContent = d >= 1 ? "View only. Close to restore your map." : "Add a route to preview.";
		}
	}
	return N(), {
		update: N,
		destroy() {
			b = !0, T(), t.off("movestart", k), t.off("style.load", M), document.removeEventListener("visibilitychange", A), window.removeEventListener("keydown", j), r.remove();
		}
	};
}
//#endregion
export { t as mountRouteFlyover };

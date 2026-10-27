import type {SurfaceReport,SurfaceCategory} from '../surface-types';

const surfaceDefinitions:Record<SurfaceCategory['key'],SurfaceCategory> = {
	paved: { key: "paved", label: "Paved", color: "#0284c7" },
	unpaved: { key: "unpaved", label: "Unpaved", color: "#b45309" },
	unknown: { key: "unknown", label: "Unknown", color: "#737373" },
};
export function surfaceCategory(kind:string):SurfaceCategory {
	if (["paved", "rough", "paved_smooth", "paved_rough"].includes(kind)) return surfaceDefinitions.paved;
	if (["gravel", "compacted", "dirt", "unpaved"].includes(kind)) return surfaceDefinitions.unpaved;
	return surfaceDefinitions.unknown;
}
export function renderSurfaceSummary(report:SurfaceReport|undefined,container:HTMLElement|null,options:{repeats?:boolean}={}) {
	if (!container) return;
	container.replaceChildren();
	if (!report) { container.textContent = "Not checked yet."; return; }
	container.hidden = false;
	const title = document.createElement("strong"); title.textContent = "Surface estimate"; container.append(title);
	const totals = { paved: 0, unpaved: 0, unknown: 0 };
	for (const [kind, meters] of Object.entries(report.totals || {})) {
		if (Number.isFinite(meters) && meters > 0) totals[surfaceCategory(kind).key] += meters;
	}
	for (const [kind, definition] of Object.entries(surfaceDefinitions)) {
		const meters = totals[definition.key]; if (meters <= 0) continue;
		const row = document.createElement("div"); row.className = "route-surface-row";
		const label = document.createElement("span"); label.textContent = kind === "unknown" ? "Not mapped" : definition.label;
		const value = document.createElement("span"); value.textContent = `${Number((meters / 1000).toFixed(1))} km · ${Math.round(meters / report.totalMeters * 100)}%`;
		row.append(label, value); container.append(row);
	}
        if (totals.unknown > 0 || options.repeats) {
          const help = document.createElement("small");
          help.textContent = [totals.unknown > 0 ? "Some surfaces haven’t been mapped." : "", options.repeats ? "Each circuit shown once." : ""].filter(Boolean).join(" ");
          container.append(help);
        }
}

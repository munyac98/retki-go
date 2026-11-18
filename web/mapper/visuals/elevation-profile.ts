import {analyzeElevation} from './elevation-analysis';
import type {RawElevationPoint,ProfilePoint,ProfileOptions,ProfileControls,ElevationAnalysis} from './types';
const svgNS='http://www.w3.org/2000/svg';
const attribute=(element:Element,key:string,value:string|number)=>element.setAttribute(key,String(value));

const profileCleanups = new WeakMap<HTMLElement,()=>void>();
let profileSequence = 0;

const profileViews = new WeakMap<HTMLElement,{points:readonly RawElevationPoint[];view:[number,number];grades:boolean}>();
export function renderElevationProfile(container:HTMLElement|null,rawPoints:readonly RawElevationPoint[],elevationAvailable=true,onFocusPoint:((point:ProfilePoint|null)=>void)|null=null,options:ProfileOptions={}):ProfileControls|undefined {
	if (!container) return;
	profileCleanups.get(container)?.();
	const analysis = elevationAvailable ? analyzeElevation(rawPoints) : null;
	if (!analysis) { container.hidden = true; container.replaceChildren(); return; }
	return renderProfile(container,rawPoints,analysis,onFocusPoint,options);
}

function renderProfile(container:HTMLElement,rawPoints:readonly RawElevationPoint[],analysis:ElevationAnalysis,onFocusPoint:((point:ProfilePoint|null)=>void)|null,options:ProfileOptions):ProfileControls {
	const { samples, total } = analysis;
	const cached = profileViews.get(container);
	let view:[number,number] = cached?.points === rawPoints ? [...cached.view] : [0, total];
	let selectedDistance=view[0],focused=false,zooming=false;
 let drag:{start:number;x:number;id:number;zoom:boolean}|null=null,selectionRange:[number,number]|null=null;
	let grades = cached?.points === rawPoints && !!cached.grades;
	let width = 0, height = 0, plotOffset = 0, plotTop = 0, left = 48, right = 0, top = 8, bottom = 0, lower = 0, upper = 1;
	const svgElement = <K extends keyof SVGElementTagNameMap>(name:K,attributes:Record<string,string|number>={}) => {
		const element = document.createElementNS(svgNS, name);
		for (const [key, value] of Object.entries(attributes)) attribute(element,key, String(value));
		return element;
	};
	const svg = svgElement('svg', { 'aria-hidden': 'true' });
	const gradientID = `elevation-fill-${++profileSequence}`;
	const definitions = svgElement('defs');
	const gradient = svgElement('linearGradient', { id: gradientID, x1: 0, y1: 0, x2: 0, y2: 1 });
	gradient.append(svgElement('stop', { offset: '0%', 'stop-color': 'var(--accent)', 'stop-opacity': .28 }), svgElement('stop', { offset: '100%', 'stop-color': 'var(--accent)', 'stop-opacity': .025 }));
	definitions.append(gradient);
	const circuits = svgElement('g', {class:'elevation-profile__circuits'});
	const grid = svgElement('g', { class: 'elevation-profile__grid' });
	const fill = svgElement('path', { class: 'elevation-profile__fill', fill: `url(#${gradientID})` });
	const stroke = svgElement('path', { class: 'elevation-profile__line' });
	const gradeLines = svgElement('g', { class: 'elevation-profile__grades' });
	const cursor = svgElement('line', { class: 'elevation-profile__cursor', visibility: 'hidden' });
	const cursorPoint = svgElement('circle', { class: 'elevation-profile__cursor-point', r: 4.5, visibility: 'hidden' });
	const selection = svgElement('rect', { class: 'elevation-profile__selection', visibility: 'hidden', fill: 'var(--accent)', 'fill-opacity': .15 });
	svg.append(definitions, circuits, grid, fill, selection, stroke, gradeLines, cursor, cursorPoint);
	const header = document.createElement('div'); header.className = 'elevation-profile__header';
	const title = document.createElement('span'); title.className = 'elevation-profile__title'; title.textContent = 'Elevation';
	if (options.circuitRepeats || (options.laps ?? 1) > 1) title.title = 'Circuits are shown once; their lap counts appear above the profile.';
	const actions = document.createElement('div'); actions.className = 'elevation-profile__actions';
	const totals = document.createElement('span'); totals.className = 'elevation-profile__totals';
	const button = (label:string,text:string,icon:string,action:()=>void) => {
		const element = document.createElement('button'); element.type = 'button'; element.className = 'elevation-profile__action';
		attribute(element,'aria-label', label); element.title = label;
		element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`;
		const caption = document.createElement('span'); caption.className = 'elevation-profile__action-label'; caption.textContent = text; element.append(caption);
		element.addEventListener('click', action); actions.append(element); return element;
	};
	const zoomButton = button('Zoom profile', 'Zoom', '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M7 10h6M10 7v6"/>', () => {
		zooming = !zooming; attribute(zoomButton,'aria-pressed', String(zooming));
		zoomButton.title = zooming ? 'Drag across the profile to zoom. Escape cancels.' : 'Zoom profile';
		svg.style.touchAction = zooming ? 'none' : 'pan-y'; svg.style.cursor = zooming ? 'zoom-in' : 'crosshair';
	});
	attribute(zoomButton,'aria-pressed', 'false'); zoomButton.disabled = !!options.onSelectRange;
	const resetButton = button('Reset profile zoom', 'Reset', '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>', () => setView(0, total));
	resetButton.hidden = view[0] === 0 && view[1] === total;
 if (options.onToggleSteepDrops && analysis.steepDrops.length > 0) {
  const warning = button(`Inspect steep drops (${analysis.steepDrops.length})`, `Steep drops ${analysis.steepDrops.length}`, '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5m0 3h.01"/>', options.onToggleSteepDrops);
  warning.classList.toggle('is-warning', true);
  attribute(warning, 'aria-pressed', String(!!options.steepDropsOpen));
  warning.title = 'Steep downhill sections: above 12% average for more than 500 m. Select to inspect.';
 }

	if (options.onToggleSelection) {
		const selectButton = button('Select section', 'Add section', '<path d="M8 4H4v16h4m8-16h4v16h-4M8 12h8"/>', options.onToggleSelection);
		attribute(selectButton,'aria-pressed', String(!!options.onSelectRange));
	}
	if (options.onManageSections) {
		// The builder manages sections; the public page only lists them, with their count.
		const sectionsLabel = options.sectionCount == null ? 'Manage sections' : 'Show sections';
		const sectionsText = options.sectionCount == null ? 'Sections' : `Sections ${options.sectionCount}`;
		const manageButton = button(sectionsLabel, sectionsText, '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>', options.onManageSections);
		attribute(manageButton,'aria-pressed', String(!!options.sectionsOpen));
	}
  // Climb and descent tools only appear when there is something to show.
  if (options.onToggleMapClimbs && analysis.climbs.length > 0) {
   const mapButton=button('Show climbs on map', 'Map climbs', '<path d="m2 20 7-14 5 9 3-6 5 11H2Z"/><path d="M17 3v5m-2-2 2 2 2-2"/>', options.onToggleMapClimbs);
   attribute(mapButton,'aria-pressed', String(!!options.mapClimbsVisible));
   mapButton.disabled = analysis.climbs.length === 0;
   mapButton.title = analysis.climbs.length ? (options.mapClimbsVisible ? 'Hide climb highlights and labels' : 'Show climb highlights and labels on the map') : 'No sustained climbs detected';
  }

	if (options.onToggleClimbs && analysis.climbs.length > 0) {
		const climbsButton = button(`Inspect climbs (${analysis.climbs.length})`, `Climbs ${analysis.climbs.length}`, '<path d="m2 20 7-14 5 9 3-6 5 11H2Z"/>', options.onToggleClimbs);
		attribute(climbsButton,'aria-pressed', String(!!options.climbsOpen));
	}
        if (options.onToggleMapDescents && analysis.descents.length > 0) {
            const mapButton = button('Show descents on map', 'Map descents', '<path d="M3 5h5l5 14h8M17 14l4 5-4 2"/>', options.onToggleMapDescents);
            attribute(mapButton,'aria-pressed', String(!!options.mapDescentsVisible));
            mapButton.disabled = analysis.descents.length === 0;
        }
        if (options.onToggleDescents && analysis.descents.length > 0) {
            const descentsButton = button(`Inspect descents (${analysis.descents.length})`, `Descents ${analysis.descents.length}`, '<path d="M3 5h5l5 14h8M17 14l4 5-4 2"/>', options.onToggleDescents);
            attribute(descentsButton,'aria-pressed', String(!!options.descentsOpen));
        }
	const legend = document.createElement('div'); legend.className = 'elevation-profile__grade-legend';
	const bands = [
		{ color:'#2563eb', label:'Downhill', detail:'Downhill: steeper than 3% downward' },
		{ color:'#64748b', label:'Gentle', detail:'Gentle: less than 3% uphill or downhill' },
		{ color:'#c27803', label:'Uphill 3–6%', detail:'Uphill: 3% to below 6%' },
		{ color:'#be185d', label:'Steep 6%+', detail:'Steep uphill: 6% or more' },
	];
	for(const band of bands){const item=document.createElement('span'),chip=document.createElement('i');chip.style.backgroundColor=band.color;attribute(chip,'aria-hidden','true');item.title=band.detail;attribute(item,'aria-label',band.detail);item.append(chip,document.createTextNode(band.label));legend.append(item);}
	const gradeButton = button('Color elevation by slope', 'Slope', '<path d="M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15"/>',()=>{
		grades=!grades;profileViews.set(container,{points:rawPoints,view,grades});draw();
	});
	attribute(gradeButton,'aria-pressed',String(grades));
	gradeButton.disabled=total<50;if(total<50)gradeButton.title='Grade coloring needs at least 50 metres of elevation data.';
	header.append(title, actions, totals);
	const detail = document.createElement('span'); detail.className = 'elevation-profile__detail'; detail.hidden = true;
	const detailReading = document.createElement('span'), detailSlope = document.createElement('span');
	detailReading.className = 'elevation-profile__reading'; detailSlope.className = 'elevation-profile__slope';
	detail.append(detailReading, detailSlope);
	container.replaceChildren(header, legend, svg, detail); container.classList.toggle('has-circuits', !!options.circuits?.length); attribute(container,'role', 'region');
	attribute(container,'aria-label', `Elevation profile over ${(total / 1000).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`);
	attribute(container,'aria-keyshortcuts', 'ArrowLeft ArrowRight Home End + - Escape'); container.tabIndex = 0; container.hidden = false;
	const plot = (sample:{distance:number;elevation:number}) => ({ x: left + (sample.distance - view[0]) / (view[1] - view[0]) * (right - left), y: bottom - (sample.elevation - lower) / (upper - lower) * (bottom - top) });
	function hideSample() { focused = false; attribute(cursor,'visibility', 'hidden'); attribute(cursorPoint,'visibility', 'hidden'); detail.hidden = true; onFocusPoint?.(null); }
	function showDistance(distance:number, notify = true) {
		selectedDistance = Math.max(view[0], Math.min(view[1], distance)); focused = true;
		const sample = analysis.at(selectedDistance), point = plot(sample), grade = analysis.gradeAt(selectedDistance);
		attribute(cursor,'x1', point.x); attribute(cursor,'x2', point.x); attribute(cursorPoint,'cx', point.x); attribute(cursorPoint,'cy', point.y);
		attribute(cursor,'visibility', 'visible'); attribute(cursorPoint,'visibility', 'visible');
		detailReading.textContent = `${Number((sample.distance / 1000).toFixed(2))} km · ${Math.round(sample.elevation)} m`;
		detailSlope.hidden = grade === null;
		detailSlope.textContent = grade === null ? '' : Math.abs(grade) < .05 ? 'Level' : `~${Number(Math.abs(grade).toFixed(1))}% ${grade < 0 ? 'downhill' : 'uphill'}`;
		detail.hidden = false;
		const detailWidth = detail.offsetWidth, detailHeight = detail.offsetHeight, inset = 8;
		const maxLeft = Math.max(inset, container.clientWidth - detailWidth - inset);
		detail.style.left = `${Math.max(inset, Math.min(maxLeft, plotOffset + point.x - detailWidth / 2))}px`;
		const above = plotTop + point.y - detailHeight - 12;
		const preferredTop = above >= plotTop + top ? above : plotTop + point.y + 12;
		const maxTop = Math.max(inset, container.clientHeight - detailHeight - inset);
		detail.style.top = `${Math.max(inset, Math.min(maxTop, preferredTop))}px`;
		if (notify) onFocusPoint?.({ ...sample.point, elevation: sample.elevation });
	}
	function paintSelection(start:number,end:number) {
		selectionRange = [start, end];
		const a = Math.max(view[0], Math.min(start, end) * total), b = Math.min(view[1], Math.max(start, end) * total);
		if (b <= a) { attribute(selection,'visibility', 'hidden'); return; }
		attribute(selection,'x', plot({ distance: a, elevation: lower }).x); attribute(selection,'width', (b - a) / (view[1] - view[0]) * (right - left));
		attribute(selection,'y', top); attribute(selection,'height', bottom - top); attribute(selection,'visibility', 'visible');
	}
	function draw() {
		container.classList.toggle('is-grade',grades);legend.hidden=!grades;attribute(gradeButton,'aria-pressed',String(grades));
		const bounds = svg.getBoundingClientRect(); if (!bounds.width || !bounds.height) return;
		width = bounds.width; height = bounds.height;
		const containerBounds = container.getBoundingClientRect(); plotOffset = bounds.left - containerBounds.left; plotTop = bounds.top - containerBounds.top;
		right = width - 16; bottom = height - 22;
		const visibleCircuits = (options.circuits || []).filter(circuit => circuit.endOffset * total > view[0] && circuit.startOffset * total < view[1]);
		// Circuit metadata has its own lane, clear of the elevation line and grid.
		top = visibleCircuits.length ? 30 : 8;
		const visibleSamples = [analysis.at(view[0]), ...samples.filter(s => s.distance > view[0] && s.distance < view[1]), analysis.at(view[1])];
		let minimum = Infinity, maximum = -Infinity;
		for (const sample of visibleSamples) { minimum = Math.min(minimum, sample.elevation); maximum = Math.max(maximum, sample.elevation); }
		const range = Math.max(maximum - minimum, 10); lower = minimum - range * .08; upper = maximum + range * .12;
		const stats = analysis.range(...view);
		totals.innerHTML = `<span title="${view[0] || view[1] < total ? 'Visible range ascent' : 'Total ascent'}">↑ ${Math.round((stats?.ascentM??0))} m</span><span title="${view[0] || view[1] < total ? 'Visible range descent' : 'Total descent'}">↓ ${Math.round((stats?.descentM??0))} m</span>`;
		attribute(svg,'viewBox', `0 0 ${width} ${height}`); grid.replaceChildren();
		circuits.replaceChildren();
		for (const circuit of visibleCircuits) {
			const start = Math.max(view[0], circuit.startOffset * total), end = Math.min(view[1], circuit.endOffset * total);
			const x = plot({distance: start, elevation: lower}).x, w = (end - start) / (view[1] - view[0]) * (right - left);
			const group = svgElement('g', {'data-circuit-id': circuit.id});
			const hint = svgElement('title'); hint.textContent = `${circuit.name} · ${circuit.laps} laps`;
			group.append(hint, svgElement('rect', {class: 'elevation-profile__circuit-rail', x, y: 10, width: w, height: 2, rx: 1, fill: circuit.color}));
			for (const edge of [x, x + w]) group.append(svgElement('line', {x1: edge, x2: edge, y1: 7, y2: 15, stroke: circuit.color, 'stroke-width': 1.5}));
			const label = `${circuit.laps} laps`, badgeWidth = Math.max(54, label.length * 6 + 16);
			if (w >= badgeWidth + 12) {
				group.append(svgElement('rect', {class: 'elevation-profile__circuit-badge', x: x + (w - badgeWidth) / 2, y: 1, width: badgeWidth, height: 20, rx: 10}));
				const text = svgElement('text', {class: 'elevation-profile__circuit-label', x: x + w / 2, y: 14, 'text-anchor': 'middle'});
				text.textContent = label; group.append(text);
			}
			circuits.append(group);
		}

		for (let tick = 0; tick < 3; tick++) {
			const elevation = minimum + (maximum - minimum) * tick / 2, y = plot({ distance: view[0], elevation }).y;
			grid.append(svgElement('line', { x1: left, x2: right, y1: y, y2: y }));
			if (tick === 0 || maximum - minimum >= 4) { const label = svgElement('text', { x: left - 9, y: y + 3, 'text-anchor': 'end' }); label.textContent = `${Math.round(elevation)} m`; grid.append(label); }
		}
		const ticks = width < 500 ? 2 : 5;
		for (let tick = 0; tick <= ticks; tick++) {
			const label = svgElement('text', { x: left + tick / ticks * (right - left), y: height - 4, 'text-anchor': tick === 0 ? 'start' : tick === ticks ? 'end' : 'middle' });
			label.textContent = `${Number(((view[0] + (view[1] - view[0]) * tick / ticks) / 1000).toFixed(2))} km`; grid.append(label);
		}
		let visible = visibleSamples;
		if (visibleSamples.length > width * 2) {
			const buckets = new Map();
			visibleSamples.forEach((sample, index) => {
				const column = Math.floor(plot(sample).x), bucket = buckets.get(column);
				if (!bucket) buckets.set(column, [index, index]);
				else { if (sample.elevation < visibleSamples[bucket[0]].elevation) bucket[0] = index; if (sample.elevation > visibleSamples[bucket[1]].elevation) bucket[1] = index; }
			});
			visible = [...new Set([0, ...[...buckets.values()].flat(), visibleSamples.length - 1])].sort((a, b) => a - b).map(index => visibleSamples[index]);
		}
		const line = visible.map((sample, index) => { const p = plot(sample); return `${index ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');
		stroke.style.display=grades?'none':'';fill.style.display=grades?'none':'';gradeLines.replaceChildren();
		if(grades){
			const paths:string[][]=bands.map(()=>[]),areas:string[][]=bands.map(()=>[]);
			for(let i=1;i<visible.length;i++){
				const a=visible[i-1],b=visible[i],grade=Math.round((analysis.gradeAt((a.distance+b.distance)/2)??0)*10)/10;
				const band=grade < -3 ? 0 : grade < 3 ? 1 : grade < 6 ? 2 : 3;
				const start=plot(a),end=plot(b);paths[band].push(`M${start.x.toFixed(1)},${start.y.toFixed(1)} L${end.x.toFixed(1)},${end.y.toFixed(1)}`);
                    areas[band].push(`M${start.x.toFixed(1)},${bottom} L${start.x.toFixed(1)},${start.y.toFixed(1)} L${end.x.toFixed(1)},${end.y.toFixed(1)} L${end.x.toFixed(1)},${bottom} Z`);
			}
			areas.forEach((parts,index)=>{if(parts.length)gradeLines.append(svgElement('path',{d:parts.join(' '),fill:bands[index].color,'fill-opacity':.14}));});
                paths.forEach((parts,index)=>{if(parts.length)gradeLines.append(svgElement('path',{d:parts.join(' '),fill:'none',stroke:bands[index].color,'stroke-width':3,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'}));});
		}
		attribute(stroke,'d', line); attribute(fill,'d', `${line} L${right},${bottom} L${left},${bottom} Z`);
		attribute(cursor,'y1', top); attribute(cursor,'y2', bottom);
		if (focused) showDistance(selectedDistance, false); if (selectionRange) paintSelection(...selectionRange);
	}
 function publishZoom(fit=false) {
  options.onZoomRange?.(view[0]===0 && view[1]===total ? null : [view[0]/total,view[1]/total],fit);
 }
	function setView(start:number,end:number) {
		const a = Math.max(0, Math.min(total, start)), b = Math.max(0, Math.min(total, end));
		if (b - a < Math.min(25, total)) return;
		view = [a, b]; profileViews.set(container, { points: rawPoints, view, grades });
		zooming = false; attribute(zoomButton,'aria-pressed', 'false'); zoomButton.title = 'Zoom profile';
		svg.style.touchAction = options.onSelectRange ? 'none' : 'pan-y'; svg.style.cursor = 'crosshair';
		resetButton.hidden = a === 0 && b === total; hideSample(); draw(); publishZoom(true);
	}
	const ratio = (event:PointerEvent) => {
		const local = Math.max(0, Math.min(1, (event.clientX - svg.getBoundingClientRect().left - left) / (right - left)));
		return (view[0] + local * (view[1] - view[0])) / total;
	};
	const pointerDown = (event:PointerEvent) => {
		showDistance(ratio(event) * total);
		if ((!options.onSelectRange && !zooming) || event.button !== 0) return;
		drag = { start: ratio(event), x: event.clientX, id: event.pointerId, zoom: zooming };
		svg.setPointerCapture(event.pointerId);
	};
	const pointerMove = (event:PointerEvent) => { showDistance(ratio(event) * total); if (drag) {
   paintSelection(drag.start, ratio(event));
   if(drag.zoom) options.onZoomRange?.([Math.min(drag.start,ratio(event)),Math.max(drag.start,ratio(event))],false);
  } };
	const pointerUp = (event:PointerEvent) => {
		if (!drag) return;
		const { start, x, zoom } = drag, end = ratio(event); drag = null;
		if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
		if (Math.abs(event.clientX - x) >= 4 && Math.abs(end - start) * total >= (zoom ? 25 : 1)) {
			if (zoom) { selectionRange = null; attribute(selection,'visibility', 'hidden'); setView(Math.min(start, end) * total, Math.max(start, end) * total); }
			else options.onSelectRange?.(Math.min(start, end), Math.max(start, end));
		} else { selectionRange = null; attribute(selection,'visibility', 'hidden'); if(zoom)publishZoom(); }
	};
	const cancelDrag = () => {
		if (drag && svg.hasPointerCapture(drag.id)) svg.releasePointerCapture(drag.id);
		drag = null; selectionRange = null; attribute(selection,'visibility', 'hidden'); hideSample(); publishZoom();
	};
	const focus = () => showDistance(selectedDistance);
	const keydown = (event:KeyboardEvent) => {
		if (event.target !== container) return;
		if (event.key === 'Escape') { cancelDrag(); zooming = false; attribute(zoomButton,'aria-pressed', 'false'); svg.style.touchAction = options.onSelectRange ? 'none' : 'pan-y'; svg.style.cursor = 'crosshair'; return; }
		if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
			event.preventDefault(); showDistance(event.key === 'Home' ? view[0] : event.key === 'End' ? view[1] : selectedDistance + (event.key === 'ArrowRight' ? 1 : -1) * (view[1] - view[0]) / 100);
		} else if (['+', '=', '-'].includes(event.key)) {
			event.preventDefault(); const span = Math.min(total, Math.max(25, (view[1] - view[0]) * (event.key === '-' ? 2 : .5)));
			const start = Math.max(0, Math.min(total - span, selectedDistance - span / 2)); setView(start, start + span);
		}
	};
	if (options.onSelectRange) { svg.style.touchAction = 'none'; svg.style.cursor = 'crosshair'; }
	svg.addEventListener('pointermove', pointerMove); svg.addEventListener('pointerdown', pointerDown); svg.addEventListener('pointerup', pointerUp);
	svg.addEventListener('pointerleave', () => { if (!drag) hideSample(); }); svg.addEventListener('pointercancel', cancelDrag);
	container.addEventListener('focus', focus); container.addEventListener('blur', hideSample); container.addEventListener('keydown', keydown);
	container.classList.toggle('is-grade',grades);legend.hidden=!grades;
	const observer = new ResizeObserver(draw); observer.observe(svg); draw(); publishZoom();
	profileCleanups.set(container, () => { cancelDrag(); options.onZoomRange?.(null,false); observer.disconnect(); container.removeEventListener('focus', focus); container.removeEventListener('blur', hideSample); container.removeEventListener('keydown', keydown); profileCleanups.delete(container); });
	const clearSelection=()=>{selectionRange=null;attribute(selection,'visibility','hidden');};
	return {
  clearSelection,
  destroy(){profileCleanups.get(container)?.();},
		setSelection(start, end) { if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end <= 1 && end > start) paintSelection(start, end); else { selectionRange = null; attribute(selection,'visibility', 'hidden'); } },
		zoomTo(start, end) { if (Number.isFinite(start) && Number.isFinite(end)) setView(start * total, end * total); },
		getViewport() { return [view[0] / total, view[1] / total]; },
		focusDistance(distance) { if(!Number.isFinite(distance)||distance<view[0]||distance>view[1]){hideSample();return false;}showDistance(distance);return true; },
		clearHover() { hideSample(); },
	};
}

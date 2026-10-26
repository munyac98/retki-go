(() => {
	const svgNS = "http://www.w3.org/2000/svg";

	function normalizePoint(point) {
		if (Array.isArray(point)) {
			return { lng: Number(point[0]), lat: Number(point[1]), elevation: point[2] == null ? null : Number(point[2]) };
		}
		return { lng: Number(point.lng), lat: Number(point.lat), elevation: point.elevation == null ? null : Number(point.elevation) };
	}

	function hasElevation(rawPoints) {
		return rawPoints.length >= 2 && rawPoints.map(normalizePoint).every((point) => Number.isFinite(point.elevation));
	}

	function distanceMeters(left, right) {
		const radians = Math.PI / 180;
		const latitude = (right.lat - left.lat) * radians;
		const longitude = (right.lng - left.lng) * radians;
		const a = Math.sin(latitude / 2) ** 2 +
			Math.cos(left.lat * radians) * Math.cos(right.lat * radians) * Math.sin(longitude / 2) ** 2;
		return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}

	// Distance-based windows avoid displaying noisy point-to-point gradients.
	// One analysis per geometry array; pointer inspection then uses binary search.
	const elevationAnalyses = new WeakMap();
	function analyzeElevation(rawPoints) {
		if (elevationAnalyses.has(rawPoints)) return elevationAnalyses.get(rawPoints);
		const points = rawPoints.map(normalizePoint);
		if (points.length < 2 || points.some(p => !Number.isFinite(p.lng) || !Number.isFinite(p.lat) || !Number.isFinite(p.elevation))) return null;
		let total = 0, ascent = 0, descent = 0;
		const samples = points.map((point, index) => {
			if (index) {
				total += distanceMeters(points[index - 1], point);
				const change = point.elevation - points[index - 1].elevation;
				ascent += Math.max(change, 0); descent += Math.max(-change, 0);
			}
			return { distance: total, elevation: point.elevation, ascent, descent };
		});
		if (total < 1) return null;
		const indexAt = distance => {
			let low = 0, high = samples.length - 1;
			while (low < high) { const middle = (low + high) >>> 1; if (samples[middle].distance < distance) low = middle + 1; else high = middle; }
			return low;
		};
		const at = distance => {
			const target = Math.max(0, Math.min(total, distance));
			const right = indexAt(target), left = Math.max(0, right - 1);
			const span = samples[right].distance - samples[left].distance;
			const ratio = span > 0 ? (target - samples[left].distance) / span : 0;
			const mix = key => samples[left][key] + (samples[right][key] - samples[left][key]) * ratio;
			return { distance: target, elevation: mix('elevation'), ascent: mix('ascent'), descent: mix('descent'), index: right,
				point: { lng: points[left].lng + (points[right].lng - points[left].lng) * ratio, lat: points[left].lat + (points[right].lat - points[left].lat) * ratio } };
		};
		const range = (start, end) => {
			if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start < 0 || end > total + .5) return null;
			const a = at(start), b = at(end), distance = b.distance - a.distance;
			if (distance < 1) return null;
			return { startM: a.distance, endM: b.distance, distanceM: distance, ascentM: Math.max(0, b.ascent - a.ascent), descentM: Math.max(0, b.descent - a.descent), netM: b.elevation - a.elevation, grade: (b.elevation - a.elevation) / distance * 100 };
		};
		const gradeAt = distance => {
			const start = Math.max(0, distance - 100), end = Math.min(total, distance + 100);
			return end - start >= 50 ? (at(end).elevation - at(start).elevation) / (end - start) * 100 : null;
		};
		// Distance-based sampling keeps short climbs visible regardless of point density.
		// Replace isolated >8 m spikes with a three-sample median, preserving ordinary summits.
		const step = Math.max(25, total / 6000), filteredSamples = new Map();
		const filteredAt = distance => {
			if (filteredSamples.has(distance)) return filteredSamples.get(distance);
			const sample = at(distance);
			const heights = [at(distance - step).elevation, sample.elevation, at(distance + step).elevation].sort((a, b) => a - b);
			const filtered = { ...sample, elevation: Math.abs(sample.elevation - heights[1]) > 8 ? heights[1] : sample.elevation };
			filteredSamples.set(distance, filtered); return filtered;
		};
		// Steepest sustained 100 m window, using the same spike filter as detection.
		// Calculate once per detected slope, never during pointer inspection.
		const steepestGrade = (stats, direction) => {
			const windowM = 100, last = stats.endM - windowM;
			let steepest = -Infinity;
			const inspect = start => {
				const grade = (filteredAt(start + windowM).elevation - filteredAt(start).elevation) / windowM * 100;
				if (grade * direction > steepest) steepest = grade * direction;
			};
			for (let start = stats.startM; start < last; start += step) inspect(start);
			inspect(last);
			return { maxGrade: steepest * direction, maxGradeWindowM: windowM };
		};
		const detectSlopes = direction => {
		const ranges = [];
		const climbSample = distance => {
			const sample = filteredAt(distance);
			return { ...sample, elevation: sample.elevation * direction };
		};
		let valley = climbSample(0), peak = valley, rising = false;
		const finishClimb = () => {
			if (!rising) return;
			let stats = range(valley.distance, peak.distance);
			// Short steep edges can surround a gentler approach or summit. Search the
			// whole ascent for its longest qualifying core, rather than stopping the
			// trim at the first steep 200 m window. Prefix minima keep this linear.
			if (stats && stats.grade * direction < 3 - 1e-6) {
				const core = [], minima = [];
				for (let d = valley.distance; d < peak.distance; d += step) core.push(at(d));
				core.push(at(peak.distance));
				const adjusted = core.map(s => s.elevation * direction - .03 * (s.distance - valley.distance));
				for (let i = 0; i < core.length; i++) if (!minima.length || adjusted[i] < adjusted[minima.at(-1)]) minima.push(i);
				stats = null;
				for (let end = core.length - 1; end >= 0; end--) {
					while (minima.length && adjusted[end] >= adjusted[minima.at(-1)] - 1e-8) {
						const start = minima.pop(), distance = core[end].distance - core[start].distance;
						if (distance >= 1000 - 1e-6 && (!stats || distance > stats.distanceM)) stats = range(core[start].distance, core[end].distance);
					}
				}
			}
			if (stats && stats.distanceM >= 1000 - 1e-6 && stats.grade * direction >= 3 - 1e-6 && climbSample(stats.endM).elevation - climbSample(stats.startM).elevation >= 15 - 1e-6) ranges.push({ ...stats, ...steepestGrade(stats, direction), gainM: Math.max(0, stats.netM), lossM: Math.max(0, -stats.netM) });
		};
		for (let distance = step; distance < total + step; distance += step) {
			const sample = climbSample(Math.min(total, distance));
			const rise = sample.elevation - valley.elevation, run = sample.distance - valley.distance;
			if (!rising && rise >= 3 && rise / run >= .01) rising = true;
			// Don't dilute a climb's average grade with a long flat approach.
			if (sample.elevation < valley.elevation - .1 || (!rising && (rise <= .5 || (run >= 100 && rise / run < .01)))) {
				finishClimb(); valley = sample; peak = sample; rising = false;
			} else if (sample.elevation > peak.elevation + .1) peak = sample;
			// Keep short rests and minor dips within one climb, but separate real descents.
			else if (peak.elevation - sample.elevation >= Math.max(8, Math.min(15, (peak.elevation - valley.elevation) * .15)) || sample.distance - peak.distance >= 500) {
				finishClimb(); valley = sample; peak = sample; rising = false;
			}
			if (distance >= total) break;
		}
		finishClimb();
		return ranges;
		};
		const climbs = detectSlopes(1), descents = detectSlopes(-1);
		const result = { points, samples, total, ascent, descent, at, range, gradeAt, climbs, descents, sampleStepM: step };
		elevationAnalyses.set(rawPoints, result);
		return result;
	}

	const profileCleanups = new WeakMap();
	let profileSequence = 0;

	const profileViews = new WeakMap();
	function renderElevationProfile(container, rawPoints, elevationAvailable = true, onFocusPoint = null, options = {}) {
		if (!container) return;
		profileCleanups.get(container)?.();
		const analysis = elevationAvailable ? analyzeElevation(rawPoints) : null;
		if (!analysis) { container.hidden = true; container.replaceChildren(); return; }
		const { samples, total } = analysis;
		const cached = profileViews.get(container);
		let view = cached?.points === rawPoints ? [...cached.view] : [0, total];
		let selectedDistance = view[0], focused = false, zooming = false, drag = null, selectionRange = null;
		let grades = cached?.points === rawPoints && !!cached.grades;
		let width = 0, height = 0, plotOffset = 0, plotTop = 0, left = 48, right = 0, top = 8, bottom = 0, lower = 0, upper = 1;
		const svgElement = (name, attributes = {}) => {
			const element = document.createElementNS(svgNS, name);
			for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
			return element;
		};
		const svg = svgElement('svg', { 'aria-hidden': 'true' });
		const gradientID = `elevation-fill-${++profileSequence}`;
		const definitions = svgElement('defs');
		const gradient = svgElement('linearGradient', { id: gradientID, x1: 0, y1: 0, x2: 0, y2: 1 });
		gradient.append(svgElement('stop', { offset: '0%', 'stop-color': '#40947c', 'stop-opacity': .28 }), svgElement('stop', { offset: '100%', 'stop-color': '#40947c', 'stop-opacity': .025 }));
		definitions.append(gradient);
		const grid = svgElement('g', { class: 'elevation-profile__grid' });
		const fill = svgElement('path', { class: 'elevation-profile__fill', fill: `url(#${gradientID})` });
		const stroke = svgElement('path', { class: 'elevation-profile__line' });
		const gradeLines = svgElement('g', { class: 'elevation-profile__grades' });
		const cursor = svgElement('line', { class: 'elevation-profile__cursor', visibility: 'hidden' });
		const cursorPoint = svgElement('circle', { class: 'elevation-profile__cursor-point', r: 4.5, visibility: 'hidden' });
		const selection = svgElement('rect', { class: 'elevation-profile__selection', visibility: 'hidden', fill: '#0f766e', 'fill-opacity': .15 });
		svg.append(definitions, grid, fill, selection, stroke, gradeLines, cursor, cursorPoint);
		const header = document.createElement('div'); header.className = 'elevation-profile__header';
		const title = document.createElement('span'); title.className = 'elevation-profile__title'; title.textContent = options.circuitRepeats ? 'Elevation · circuits shown once' : options.laps > 1 ? `Elevation · one of ${options.laps} laps` : 'Elevation';
		const actions = document.createElement('div'); actions.className = 'elevation-profile__actions';
		const totals = document.createElement('span'); totals.className = 'elevation-profile__totals';
		const button = (label, text, icon, action) => {
			const element = document.createElement('button'); element.type = 'button'; element.className = 'elevation-profile__action';
			element.setAttribute('aria-label', label); element.title = label;
			element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`;
			const caption = document.createElement('span'); caption.textContent = text; element.append(caption);
			element.addEventListener('click', action); actions.append(element); return element;
		};
		const zoomButton = button('Zoom profile', 'Zoom', '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M7 10h6M10 7v6"/>', () => {
			zooming = !zooming; zoomButton.setAttribute('aria-pressed', String(zooming));
			zoomButton.title = zooming ? 'Drag across the profile to zoom. Escape cancels.' : 'Zoom profile';
			svg.style.touchAction = zooming ? 'none' : 'pan-y'; svg.style.cursor = zooming ? 'zoom-in' : 'crosshair';
		});
		zoomButton.setAttribute('aria-pressed', 'false'); zoomButton.disabled = !!options.onSelectRange;
		const resetButton = button('Reset profile zoom', 'Reset', '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>', () => setView(0, total));
		resetButton.hidden = view[0] === 0 && view[1] === total;
		if (options.onToggleSelection) {
			const selectButton = button('Select section', 'Add section', '<path d="M8 4H4v16h4m8-16h4v16h-4M8 12h8"/>', options.onToggleSelection);
			selectButton.setAttribute('aria-pressed', String(!!options.onSelectRange));
		}
		if (options.onManageSections) {
			// The builder manages sections; the public page only lists them, with their count.
			const sectionsLabel = options.sectionCount == null ? 'Manage sections' : 'Show sections';
			const sectionsText = options.sectionCount == null ? 'Sections' : `Sections ${options.sectionCount}`;
			const manageButton = button(sectionsLabel, sectionsText, '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>', options.onManageSections);
			manageButton.setAttribute('aria-pressed', String(!!options.sectionsOpen));
		}
  if (options.onToggleMapClimbs) {
   const mapButton=button('Show climbs on map', 'Map climbs', '<path d="m2 20 7-14 5 9 3-6 5 11H2Z"/><path d="M17 3v5m-2-2 2 2 2-2"/>', options.onToggleMapClimbs);
   mapButton.setAttribute('aria-pressed', String(!!options.mapClimbsVisible));
   mapButton.disabled = analysis.climbs.length === 0;
   mapButton.title = analysis.climbs.length ? (options.mapClimbsVisible ? 'Hide climb highlights and labels' : 'Show climb highlights and labels on the map') : 'No sustained climbs detected';
  }

		if (options.onToggleClimbs) {
			const climbsButton = button('Inspect climbs', `Climbs ${analysis.climbs.length}`, '<path d="m2 20 7-14 5 9 3-6 5 11H2Z"/>', options.onToggleClimbs);
			climbsButton.setAttribute('aria-pressed', String(!!options.climbsOpen));
		}
        if (options.onToggleMapDescents) {
            const mapButton = button('Show descents on map', 'Map descents', '<path d="M3 5h5l5 14h8M17 14l4 5-4 2"/>', options.onToggleMapDescents);
            mapButton.setAttribute('aria-pressed', String(!!options.mapDescentsVisible));
            mapButton.disabled = analysis.descents.length === 0;
        }
        if (options.onToggleDescents) {
            const descentsButton = button('Inspect descents', `Descents ${analysis.descents.length}`, '<path d="M3 5h5l5 14h8M17 14l4 5-4 2"/>', options.onToggleDescents);
            descentsButton.setAttribute('aria-pressed', String(!!options.descentsOpen));
        }
		const legend = document.createElement('div'); legend.className = 'elevation-profile__grade-legend';
		const bands = [
			{ color:'#477aa8', label:'↓ <−3%', detail:'Downhill: below −3%' },
			{ color:'#347b65', label:'−3–3%', detail:'Gentle: −3% to below 3%' },
			{ color:'#a97521', label:'3–6%', detail:'Uphill: 3% to below 6%' },
			{ color:'#b64f48', label:'↑ ≥6%', detail:'Steep uphill: 6% or more' },
		];
		for(const band of bands){const item=document.createElement('span'),chip=document.createElement('i');chip.style.backgroundColor=band.color;chip.setAttribute('aria-hidden','true');item.title=band.detail;item.setAttribute('aria-label',band.detail);item.append(chip,document.createTextNode(band.label));legend.append(item);}
		const gradeButton = button('Color elevation by grade', 'Grade', '<path d="M3 20h18M5 16h4v4M10 11h4v9M15 5h4v15"/>',()=>{
			grades=!grades;profileViews.set(container,{points:rawPoints,view,grades});draw();
		});
		gradeButton.setAttribute('aria-pressed',String(grades));
		gradeButton.disabled=total<50;if(total<50)gradeButton.title='Grade coloring needs at least 50 metres of elevation data.';
		header.append(title, actions, totals);
		const detail = document.createElement('span'); detail.className = 'elevation-profile__detail'; detail.hidden = true;
		container.replaceChildren(header, legend, svg, detail); container.setAttribute('role', 'region');
		container.setAttribute('aria-label', `Elevation profile over ${(total / 1000).toFixed(1)} kilometres. Left and right arrows inspect distance, height and estimated grade. Plus and minus zoom. Grade uses up to 200 metres.`);
		container.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home End + - Escape'); container.tabIndex = 0; container.hidden = false;
		const plot = sample => ({ x: left + (sample.distance - view[0]) / (view[1] - view[0]) * (right - left), y: bottom - (sample.elevation - lower) / (upper - lower) * (bottom - top) });
		function hideSample() { focused = false; cursor.setAttribute('visibility', 'hidden'); cursorPoint.setAttribute('visibility', 'hidden'); detail.hidden = true; onFocusPoint?.(null); }
		function showDistance(distance, notify = true) {
			selectedDistance = Math.max(view[0], Math.min(view[1], distance)); focused = true;
			const sample = analysis.at(selectedDistance), point = plot(sample), grade = analysis.gradeAt(selectedDistance);
			cursor.setAttribute('x1', point.x); cursor.setAttribute('x2', point.x); cursorPoint.setAttribute('cx', point.x); cursorPoint.setAttribute('cy', point.y);
			cursor.setAttribute('visibility', 'visible'); cursorPoint.setAttribute('visibility', 'visible');
			const gradeText = grade === null ? '' : ` · ~${grade >= 0 ? '+' : ''}${grade.toFixed(1)}% grade`;
			detail.textContent = `${Number((sample.distance / 1000).toFixed(2))} km · ${Math.round(sample.elevation)} m${gradeText}`; detail.hidden = false;
			const half = detail.offsetWidth / 2 + 8;
			detail.style.left = `${plotOffset + Math.max(half, Math.min(width - half, point.x))}px`;
			const above = plotTop + point.y - detail.offsetHeight - 12;
			detail.style.top = `${above >= plotTop - 2 ? above : plotTop + point.y + 12}px`;
			if (notify) onFocusPoint?.({ ...sample.point, elevation: sample.elevation });
		}
		function paintSelection(start, end) {
			selectionRange = [start, end];
			const a = Math.max(view[0], Math.min(start, end) * total), b = Math.min(view[1], Math.max(start, end) * total);
			if (b <= a) { selection.setAttribute('visibility', 'hidden'); return; }
			selection.setAttribute('x', plot({ distance: a, elevation: lower }).x); selection.setAttribute('width', (b - a) / (view[1] - view[0]) * (right - left));
			selection.setAttribute('y', top); selection.setAttribute('height', bottom - top); selection.setAttribute('visibility', 'visible');
		}
		function draw() {
			container.classList.toggle('is-grade',grades);legend.hidden=!grades;gradeButton.setAttribute('aria-pressed',String(grades));
			const bounds = svg.getBoundingClientRect(); if (!bounds.width || !bounds.height) return;
			width = bounds.width; height = bounds.height;
			const containerBounds = container.getBoundingClientRect(); plotOffset = bounds.left - containerBounds.left; plotTop = bounds.top - containerBounds.top;
			right = width - 16; bottom = height - 22;
			const visibleSamples = [analysis.at(view[0]), ...samples.filter(s => s.distance > view[0] && s.distance < view[1]), analysis.at(view[1])];
			let minimum = Infinity, maximum = -Infinity;
			for (const sample of visibleSamples) { minimum = Math.min(minimum, sample.elevation); maximum = Math.max(maximum, sample.elevation); }
			const range = Math.max(maximum - minimum, 10); lower = minimum - range * .08; upper = maximum + range * .12;
			const stats = analysis.range(...view);
			totals.innerHTML = `<span title="${view[0] || view[1] < total ? 'Visible range ascent' : 'Total ascent'}">↑ ${Math.round(stats.ascentM)} m</span><span title="${view[0] || view[1] < total ? 'Visible range descent' : 'Total descent'}">↓ ${Math.round(stats.descentM)} m</span>`;
			svg.setAttribute('viewBox', `0 0 ${width} ${height}`); grid.replaceChildren();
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
			stroke.style.display=grades?'none':'';gradeLines.replaceChildren();
			if(grades){
				const paths=bands.map(()=>[]);
				for(let i=1;i<visible.length;i++){
					const a=visible[i-1],b=visible[i],grade=Math.round((analysis.gradeAt((a.distance+b.distance)/2)??0)*10)/10;
					const band=grade < -3 ? 0 : grade < 3 ? 1 : grade < 6 ? 2 : 3;
					const start=plot(a),end=plot(b);paths[band].push(`M${start.x.toFixed(1)},${start.y.toFixed(1)} L${end.x.toFixed(1)},${end.y.toFixed(1)}`);
				}
				paths.forEach((parts,index)=>{if(parts.length)gradeLines.append(svgElement('path',{d:parts.join(' '),fill:'none',stroke:bands[index].color,'stroke-width':2,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'}));});
			}
			stroke.setAttribute('d', line); fill.setAttribute('d', `${line} L${right},${bottom} L${left},${bottom} Z`);
			cursor.setAttribute('y1', top); cursor.setAttribute('y2', bottom);
			if (focused) showDistance(selectedDistance, false); if (selectionRange) paintSelection(...selectionRange);
		}
		function setView(start, end) {
			const a = Math.max(0, Math.min(total, start)), b = Math.max(0, Math.min(total, end));
			if (b - a < Math.min(25, total)) return;
			view = [a, b]; profileViews.set(container, { points: rawPoints, view, grades });
			zooming = false; zoomButton.setAttribute('aria-pressed', 'false'); zoomButton.title = 'Zoom profile';
			svg.style.touchAction = options.onSelectRange ? 'none' : 'pan-y'; svg.style.cursor = 'crosshair';
			resetButton.hidden = a === 0 && b === total; hideSample(); draw();
		}
		const ratio = event => {
			const local = Math.max(0, Math.min(1, (event.clientX - svg.getBoundingClientRect().left - left) / (right - left)));
			return (view[0] + local * (view[1] - view[0])) / total;
		};
		const pointerDown = event => {
			showDistance(ratio(event) * total);
			if ((!options.onSelectRange && !zooming) || event.button !== 0) return;
			drag = { start: ratio(event), x: event.clientX, id: event.pointerId, zoom: zooming };
			svg.setPointerCapture(event.pointerId);
		};
		const pointerMove = event => { showDistance(ratio(event) * total); if (drag) paintSelection(drag.start, ratio(event)); };
		const pointerUp = event => {
			if (!drag) return;
			const { start, x, zoom } = drag, end = ratio(event); drag = null;
			if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
			if (Math.abs(event.clientX - x) >= 4 && Math.abs(end - start) * total >= (zoom ? 25 : 1)) {
				if (zoom) { selectionRange = null; selection.setAttribute('visibility', 'hidden'); setView(Math.min(start, end) * total, Math.max(start, end) * total); }
				else options.onSelectRange(Math.min(start, end), Math.max(start, end));
			} else { selectionRange = null; selection.setAttribute('visibility', 'hidden'); }
		};
		const cancelDrag = () => {
			if (drag && svg.hasPointerCapture(drag.id)) svg.releasePointerCapture(drag.id);
			drag = null; selectionRange = null; selection.setAttribute('visibility', 'hidden'); hideSample();
		};
		const focus = () => showDistance(selectedDistance);
		const keydown = event => {
			if (event.target !== container) return;
			if (event.key === 'Escape') { cancelDrag(); zooming = false; zoomButton.setAttribute('aria-pressed', 'false'); svg.style.touchAction = options.onSelectRange ? 'none' : 'pan-y'; svg.style.cursor = 'crosshair'; return; }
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
		const observer = new ResizeObserver(draw); observer.observe(svg); draw();
		profileCleanups.set(container, () => { cancelDrag(); observer.disconnect(); container.removeEventListener('focus', focus); container.removeEventListener('blur', hideSample); container.removeEventListener('keydown', keydown); profileCleanups.delete(container); });
		return {
			setSelection(start, end) { if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end <= 1 && end > start) paintSelection(start, end); else { selectionRange = null; selection.setAttribute('visibility', 'hidden'); } },
			zoomTo(start, end) { if (Number.isFinite(start) && Number.isFinite(end)) setView(start * total, end * total); },
			getViewport() { return [view[0] / total, view[1] / total]; },
			focusDistance(distance) { if(!Number.isFinite(distance)||distance<view[0]||distance>view[1]){hideSample();return false;}showDistance(distance);return true; },
			clearHover() { hideSample(); },
		};
	}

	async function enrichElevationFromTerrain(map, rawPoints, options = {}) {
		const points = rawPoints.map(normalizePoint);
		if (points.length < 2 || points.some((point) => !Number.isFinite(point.lng) || !Number.isFinite(point.lat))) return null;
		if (hasElevation(rawPoints)) return { points, elevationGain: elevationGain(points) };
		const signal = options.signal;
		const stride = Math.max(1, Math.ceil((points.length - 1) / 511));
		const samples = [];
		for (let index = 0; index < points.length; index += stride) samples.push(index);
		if (samples.at(-1) !== points.length - 1) samples.push(points.length - 1);
		const distances = [0];
		for (let index = 1; index < points.length; index++) distances.push(distances[index - 1] + distanceMeters(points[index - 1], points[index]));
		const deadline = Date.now() + 8000;
		do {
			if (signal?.aborted) return null;
			try {
				if (!map.getSource("retki-terrain-dem")) map.addSource("retki-terrain-dem", {
					type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14,
				});
				if (map.getTerrain()?.source !== "retki-terrain-dem") map.setTerrain({ source: "retki-terrain-dem", exaggeration: 1 });
				// Idle is not guaranteed with animated gradients. Query loaded terrain
				// on a bounded timer; null coverage must never become a flat profile.
				const measured = samples.map((index) => ({ index, elevation: map.queryTerrainElevation([points[index].lng, points[index].lat], { exaggerated: false }) }));
				if (measured.every((sample) => Number.isFinite(sample.elevation))) {
					const enriched = points.map((point) => ({ ...point }));
					for (let sampleIndex = 1; sampleIndex < measured.length; sampleIndex++) {
						const left = measured[sampleIndex - 1], right = measured[sampleIndex];
						const span = distances[right.index] - distances[left.index];
						for (let index = left.index; index <= right.index; index++) {
							if (Number.isFinite(enriched[index].elevation)) continue;
							const ratio = span > 0 ? (distances[index] - distances[left.index]) / span : 0;
							enriched[index].elevation = left.elevation + (right.elevation - left.elevation) * ratio;
						}
					}
					return { points: enriched, elevationGain: elevationGain(enriched) };
				}
			} catch { /* Styles can be replaced while terrain is loading. */ }
			await new Promise((resolve) => {
				const done = () => { window.clearTimeout(timer); signal?.removeEventListener("abort", done); resolve(); };
				const timer = window.setTimeout(done, 250);
				signal?.addEventListener("abort", done, { once: true });
			});
		} while (Date.now() < deadline);
		return null;
	}

	function elevationGain(points) {
		let gain = 0;
		let baseline = points[0]?.elevation || 0;
		for (let index = 1; index < points.length; index++) {
			const difference = points[index].elevation - baseline;
			if (difference >= 1) {
				gain += difference;
				baseline = points[index].elevation;
			} else if (difference <= -1) {
				baseline = points[index].elevation;
			}
		}
		return Math.round(gain);
	}

	const routeDistanceIndexes = new WeakMap();
	function nearestRouteDistance(rawPoints, target) {
		let index = routeDistanceIndexes.get(rawPoints);
		if (!index) {
			const points = rawPoints.map(normalizePoint);
			const distances = [0];
			for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceMeters(points[i - 1], points[i]));
			index = { points, distances }; routeDistanceIndexes.set(rawPoints, index);
		}
		const { points, distances } = index;
		if (points.length < 2) return 0;
		let bestDistance = Infinity;
		let bestRouteM = 0;
		const longitudeScale = Math.cos(target.lat * Math.PI / 180);
		const longitudeDelta = (value) => ((value + 540) % 360) - 180;
		for (let index = 1; index < points.length; index++) {
			const start = points[index - 1];
			const end = points[index];
			const dx = longitudeDelta(end.lng - start.lng) * longitudeScale;
			const dy = end.lat - start.lat;
			const denominator = dx * dx + dy * dy;
			const ratio = denominator === 0 ? 0 : Math.max(0, Math.min(1,
				(longitudeDelta(target.lng - start.lng) * longitudeScale * dx + (target.lat - start.lat) * dy) / denominator));
			const offsetX = longitudeDelta(target.lng - start.lng) * longitudeScale - dx * ratio;
			const offsetY = target.lat - start.lat - dy * ratio;
			const distance = offsetX * offsetX + offsetY * offsetY;
			if (distance < bestDistance) {
				bestDistance = distance;
				bestRouteM = distances[index - 1] + (distances[index] - distances[index - 1]) * ratio;
			}
		}
		return Math.round(bestRouteM);
	}

	const surfaceDefinitions = {
		paved: { key: "paved", label: "Paved", color: "#0284c7" },
		unpaved: { key: "unpaved", label: "Unpaved", color: "#b45309" },
		unknown: { key: "unknown", label: "Unknown", color: "#737373" },
	};
	function surfaceCategory(kind) {
		if (["paved", "rough", "paved_smooth", "paved_rough"].includes(kind)) return surfaceDefinitions.paved;
		if (["gravel", "compacted", "dirt", "unpaved"].includes(kind)) return surfaceDefinitions.unpaved;
		return surfaceDefinitions.unknown;
	}
	function renderSurfaceSummary(report, container, options = {}) {
		if (!container) return;
		container.replaceChildren();
		if (!report) { container.textContent = "Not checked yet."; return; }
		container.hidden = false;
		const title = document.createElement("strong"); title.textContent = "Surfaces"; container.append(title);
		const totals = { paved: 0, unpaved: 0, unknown: 0 };
		for (const [kind, meters] of Object.entries(report.totals || {})) {
			if (Number.isFinite(meters) && meters > 0) totals[surfaceCategory(kind).key] += meters;
		}
		for (const [kind, definition] of Object.entries(surfaceDefinitions)) {
			const meters = totals[kind]; if (meters <= 0) continue;
			const row = document.createElement("div"); row.className = "route-surface-row";
			const label = document.createElement("span"); label.textContent = definition.label; label.style.setProperty("--surface-color", definition.color);
			const value = document.createElement("span"); value.textContent = `${(meters / 1000).toFixed(1)} km · ${Math.round(meters / report.totalMeters * 100)}%`;
			row.append(label, value); container.append(row);
		}
		const note = document.createElement("small");
		const checked = new Date(report.checkedAt);
		note.textContent = `${report.provider === "brouter-osm" ? "BRouter" : "Valhalla"} / OpenStreetMap estimate${Number.isNaN(checked.getTime()) ? "" : ` · Checked ${checked.toLocaleDateString()}`}`;
		const source = document.createElement("details");
        const summary = document.createElement("summary"); summary.textContent = "About this estimate";
        source.append(summary, note); container.append(source);
        if (totals.unknown > 0 || options.repeats) {
          const help = document.createElement("small");
          help.textContent = [totals.unknown > 0 ? "Unknown sections have no confirmed surface data." : "", options.repeats ? "Each circuit shown once." : ""].filter(Boolean).join(" ");
          container.append(help);
        }
	}
	window.RetkiRouteVisuals = { analyzeElevation, enrichElevationFromTerrain, nearestRouteDistance, renderElevationProfile, renderSurfaceSummary, surfaceCategory };
})();

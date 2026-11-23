import {PublicWeather} from './PublicWeather';
import {readWeatherPlan,forecastKey} from './saved-weather';
import {bindPlaybackArrows} from './playback-arrows';
import {PaceComparison} from './PaceComparison';
import {paceRouteSplits} from './pace-comparison';
import {plannedStops,type PlannedStop} from './planned-stops';
import {renderPublicStops,publicStopPopup} from './public-stops';
import {stopIconMarkup} from './stop-icons';
import {keepStopPopupVisible} from './stop-popup';
import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {PlaybackControls} from './RoutePlayback';
import {PublicPresentation} from './PublicPresentation';
import {readPresentation,presentationAppearance,defaultPresentation} from './presentation-settings';
import {createRouteCursor} from './route-cursor';
import {ROUTE_ARROW_LAYER_ID} from './upstream/packages/map-gl/src/layer-ids';
import {publicRouteDocument} from './public-route-style';
import {circuitVisuals} from './circuit-visuals';
import {createRangeHighlight,fitRangeCoordinates} from './range-highlight';
import {bindVariantTabs} from "./variant-tabs";
import {bindPanelDrag,compactMapLayout} from './panel-drag';
import {Marker,Popup} from './mapbox-global';
import {variantName} from "./variant-name";
import {activeCircuitLaps,circuitSections} from './circuit';
import {bindMapCircuits} from './map-circuits';
import {analyzeElevation} from './visuals/elevation-analysis';
import {renderElevationProfile} from './visuals/elevation-profile';
import {renderSurfaceSummary} from './visuals/surface-summary';
import type {ProfileControls} from './visuals/types';
import { RouteEditor, routeElevationMetrics } from '@the-mapper/engine';
import { createRouteRenderer } from './route-renderer';
import { MapGlContributionRegistry } from '@the-mapper/map-gl';
import { markerKinds } from './upstream/editor/marker-kinds';
import { surfaceReport, reportFacts } from './surfaces';
import { surfaceOverlays, surfaceLegendEntries } from './surface-overlays';
import { bindProfileHover } from './profile-hover';
import { bindMapSlopes } from './map-slopes';
import { documentFromSavedRoute, flattened, type SavedRoute, type SavedRouteVariant } from './route-document';
import { recoverElevation } from './terrain-elevation';
import { legendEntries, legendTitle, routeBackground } from './route-legend';
import { elevationRangeCoordinates, type ElevationAnalysis, type ElevationSlope } from './elevation-range';
import { routeAnchorOffset } from '@the-mapper/engine';
import {readFeatureFlags} from './feature-flags';
const featureFlags=readFeatureFlags(document);
const container = document.getElementById('public-route-map');
const payload = document.getElementById('public-route');
if (container && payload) {
    const route:SavedRoute = JSON.parse(payload.textContent!);
    const raw = documentFromSavedRoute(route);
    {
        const editor = new RouteEditor(raw);
        const variants:SavedRouteVariant[] = route.Variants?.variants || [{ id: 'primary', name: route.Name||'Route', distanceMeters: route.DistanceM||0, elevationGainMeters: route.ElevationGainM||0 }];
        const selected = route.VariantID || raw.variants?.[0]?.id;
        if (selected && raw.variants?.some(v => v.id === selected))
            editor.execute({ type: 'variant.select', variantId: selected }, { history: 'ignore' });
        let doc = publicRouteDocument(editor.document);
        const contributions = new MapGlContributionRegistry();
        let map: any = null, cursor:ReturnType<typeof createRouteCursor>|null=null, popup: any = null;
        const infoDialog=document.getElementById('public-route-info') as HTMLDialogElement|null;
        const closeRouteInfo=()=>{if(infoDialog?.open)infoDialog.close();};
        const editRiders=()=>{
            if(infoDialog&&!infoDialog.open)infoDialog.showModal();
            comparisonHost?.scrollIntoView({block:'start'});
        };
        let mapInteracted=false;
        let playbackEnabled=true;
        let cursorPlaying=false,comparisonPlaying=false,playbackArrows:ReturnType<typeof bindPlaybackArrows>|null=null,playbackControls:PlaybackControls|null=null,comparisonControls:PlaybackControls|null=null;
        const pausePresentations=()=>{playbackControls?.pause();comparisonControls?.pause();};
        const playbackHost=document.createElement('div');playbackHost.className='public-route-presentation';
        container.parentElement!.append(playbackHost);
        const playbackRoot=createRoot(playbackHost);
        const weatherHost=document.getElementById('public-route-weather');
        const weatherRoot=weatherHost?createRoot(weatherHost):null;
        const comparisonHost=document.getElementById('public-route-pace-comparison');
        const comparisonRoot=comparisonHost?createRoot(comparisonHost):null;
        const comparisonControlsHost=document.createElement('div');
        container.parentElement!.append(comparisonControlsHost);
        let presentationPoints=flattened(doc);
        const presentationSettings=featureFlags.memeMode?readPresentation(doc):defaultPresentation;
        const getPlaybackMap=()=>map;
        const showPlaybackPoint=(point:{lng:number;lat:number}|null)=>cursor?.show(playbackEnabled?point:null);
        const setPlaybackEnabled=(enabled:boolean)=>{playbackEnabled=enabled;pausePresentations();cursor?.show(null);cursor?.refresh();renderComparison();};
        const renderComparison=()=>{
            if(!featureFlags.memeMode){comparisonRoot?.render(null);return;}
            const points=flattened(doc);
            if(points.length!==presentationPoints.length||points.some((point,index)=>point.lng!==presentationPoints[index].lng||point.lat!==presentationPoints[index].lat))presentationPoints=points;
            comparisonRoot?.render(createElement(PaceComparison,{controlsHost:comparisonControlsHost,enabled:playbackEnabled,points:presentationPoints,splits:featureFlags.sections?paceRouteSplits(doc):undefined,getMap:getPlaybackMap,onStart:startComparison,onEditRiders:editRiders,onPlaying:setComparisonPlaying,onControls:setComparisonControls}));
        };
        const setPlaybackPlaying=(playing:boolean)=>{cursorPlaying=playing;playbackArrows?.setPlaying(cursorPlaying||comparisonPlaying);};
        const setComparisonPlaying=(playing:boolean)=>{comparisonPlaying=playing;playbackArrows?.setPlaying(cursorPlaying||comparisonPlaying);};
        const setPlaybackControls=(controls:PlaybackControls|null)=>{playbackControls=controls;};
        const setComparisonControls=(controls:PlaybackControls|null)=>{comparisonControls=controls;};
        const startComparison=()=>{closeRouteInfo();playbackControls?.pause();cursor?.show(null);releaseStopPopup();popup?.remove();};
        let stopPins:InstanceType<typeof Marker>[]=[],releaseStopPopup=()=>{};
        function focusStop(stop:PlannedStop){
            if(!map)return;
            closeRouteInfo();pausePresentations();releaseStopPopup();popup?.remove();
            details=null;clearHighlight();renderDetails();
            map.flyTo({center:[stop.coordinate.longitude,stop.coordinate.latitude],zoom:Math.max(map.getZoom(),15)});
            const content=publicStopPopup(stop);
            popup=new Popup({anchor:'bottom',offset:18,maxWidth:'300px',className:'retki-place-popup'}).setLngLat([stop.coordinate.longitude,stop.coordinate.latitude]).setDOMContent(content).addTo(map);
            releaseStopPopup=keepStopPopupVisible(map,popup,content);popup.on('close',releaseStopPopup);
        }
        function renderStops(){
            stopPins.forEach(pin=>pin.remove());stopPins=[];
            const stops=plannedStops(doc),section=document.getElementById('public-route-stops');
            if(section)renderPublicStops(section,stops,focusStop);
            const plan=readWeatherPlan(doc);
            const weatherAvailable=!!plan?.forecast && plan.forecast.key===forecastKey(doc,plan.start,plan.speed,route.RideType || 'road');
            const infoButton=document.querySelector<HTMLButtonElement>('[data-route-info-open]');
            if(infoButton)infoButton.hidden=!(stops.length || weatherAvailable || featureFlags.memeMode || variants.length>1 || (featureFlags.surfaces && surfaceReport(doc)));
            if(!map)return;
            for(const stop of stops){
                // Explicit route markers already have their own map symbol.
                if(!stop.id.startsWith('waypoint:'))continue;
                const element=document.createElement('button');element.type='button';element.className='public-route-stop-pin';element.setAttribute('aria-label',`Show ${stop.name}`);
                if(stop.kind==='cafe'||stop.kind==='food'||stop.kind==='water'){
                    const color={cafe:'#92400e',food:'#ea580c',water:'#0284c7'}[stop.kind];
                    element.innerHTML=stopIconMarkup(stop.kind);element.style.setProperty('--stop-color',color);
                }else element.textContent='S';
                element.addEventListener('click',event=>{event.stopPropagation();focusStop(stop);});
                stopPins.push(new Marker({element}).setLngLat([stop.coordinate.longitude,stop.coordinate.latitude]).addTo(map));
            }
        }
        let profileZoomHighlight:ReturnType<typeof createRangeHighlight>|undefined;
        let profileZoomCoordinates:[number,number][]|null=null;
        let rangeHighlight:ReturnType<typeof createRangeHighlight>|undefined;
        const detailsPanel=document.getElementById('public-route-details');
        const disposePanelDrag=detailsPanel?bindPanelDrag(detailsPanel,'.public-route-details__header',()=>detailsPanel.parentElement!.getBoundingClientRect()):undefined;
        let profileControls:ProfileControls|undefined;
        let disposeVariantTabs = () => {};
        let mapClimbs:ReturnType<typeof bindMapSlopes>|null=null,mapDescents:ReturnType<typeof bindMapSlopes>|null=null;
        let showMapClimbs=false,showMapDescents=false;

        let flyover:{update():void;destroy():void}|undefined;
        let elevationRequest: AbortController | undefined;
        let elevationSegments = doc.segments;
        const enrichElevation = () => {
            if (elevationSegments === doc.segments && elevationRequest)
                return;
            elevationRequest?.abort();
            elevationSegments = doc.segments;
            if (!map || routeElevationMetrics(doc))
                return;
            const original = doc, request = new AbortController();
            elevationRequest = request;
            void recoverElevation(map, original, request.signal).then(segments => {
                if (!segments || request.signal.aborted || doc !== original)
                    return;
                editor.execute({ type: 'segments.replace', segments }, { history: 'ignore' });
                doc = publicRouteDocument(editor.document);
                elevationSegments = doc.segments;
                session.setDocument(doc);
                renderProfile();
            }).catch(() => { });
        };
        const renderSurfaces = () => {
            if (!map)
                return;
            const report = featureFlags.surfaces ? surfaceReport(doc) : undefined;
            const summary = document.getElementById('public-route-surface-summary');
            session.setRouteAlternatives?.(surfaceOverlays(doc, reportFacts(doc, report) || []));
            renderLegend();
            renderSurfaceSummary(report, summary,{repeats:activeCircuitLaps(doc)>1||circuitSections(doc).length>0});
            if (summary)
                summary.hidden = !report;
        };
        contributions.register({ id: 'retki-public', mount(ctx) {
                map = ctx.map;
                const markMapInteraction=(event:any)=>{if(event.originalEvent)mapInteracted=true;};
                map.on('movestart',markMapInteraction);
                weatherRoot?.render(createElement(PublicWeather,{route:doc,rideType:route.RideType || 'road',map}));
                const arrows=bindPlaybackArrows(map,()=>doc);playbackArrows=arrows;arrows.setPlaying(cursorPlaying||comparisonPlaying);
                // Sparse direction cues should yield to one another on tight loops.
                map.setLayoutProperty(ROUTE_ARROW_LAYER_ID, 'icon-allow-overlap', false);
                map.setLayoutProperty(ROUTE_ARROW_LAYER_ID, 'icon-ignore-placement', false);
                rangeHighlight=createRangeHighlight(map,'retki-public-range');
                profileZoomHighlight=createRangeHighlight(map,'retki-public-profile-zoom');
                if(profileZoomCoordinates)profileZoomHighlight.show(profileZoomCoordinates,'#0f766e');
                const circuits=featureFlags.crits?bindMapCircuits(map):undefined;circuits?.update(doc);
                const inspectSlope=(kind:'climbs'|'descents')=>(slope:ElevationSlope,index:number)=>{
                  showDetails(kind);
                  highlight(`${kind}:${index}`,slope.startM,slope.endM);
                };
                mapClimbs=bindMapSlopes(map,'climbs',inspectSlope('climbs'));mapDescents=bindMapSlopes(map,'descents',inspectSlope('descents'));
                if(container.getAttribute('data-preview-3d-enabled')==='true')void import('./route-flyover').then(({mountRouteFlyover})=>{if(map)flyover=mountRouteFlyover(map,()=>flattened(doc));});
                mapClimbs.update(analysis,showMapClimbs);mapDescents.update(analysis,showMapDescents);
                map.scrollZoom.enable();
                renderSurfaces();
                enrichElevation();
                const routeCursor=createRouteCursor(map,element=>new Marker({element}),()=>presentationAppearance(playbackEnabled?presentationSettings:{...presentationSettings,enabled:false}));cursor=routeCursor;
                if(playbackEnabled&&presentationSettings.enabled)routeCursor.show(flattened(doc)[0]??null);
                renderStops();
                const unbindHover = bindProfileHover(map, () => doc, () => profileControls ?? null);
                return { setDocument() { circuits?.update(doc);renderSurfaces(); enrichElevation(); }, destroy() { ctx.map.off('movestart',markMapInteraction);arrows.destroy();if(playbackArrows===arrows)playbackArrows=null;stopPins.forEach(pin=>pin.remove());stopPins=[];releaseStopPopup();pausePresentations();comparisonRoot?.unmount();comparisonControlsHost.remove();weatherRoot?.unmount();playbackRoot.unmount();playbackHost.remove();disposeVariantTabs();disposePanelDrag?.();profileControls?.destroy();circuits?.destroy();flyover?.destroy();rangeHighlight?.destroy();profileZoomHighlight?.destroy();map=null;mapClimbs?.destroy();mapClimbs=null;mapDescents?.destroy();mapDescents=null; elevationRequest?.abort(); unbindHover(); routeCursor.destroy();if(cursor===routeCursor)cursor=null; popup?.remove(); } };
            } });
        const renderer = createRouteRenderer({ sectionsVisible:featureFlags.sections, accessToken: container.dataset.mapboxToken!, markerKinds, contributions, fitPadding: () => ({top:24,bottom:24,left:24,right:56}), waypointStyle: {hideViaPoints: true} });
        const session = renderer.mount(container, doc);
        session.setWaypointVisibility?.(true);
        session.subscribe(event => {
            if (event.type !== 'target.activate' || event.target.kind !== 'marker' || !map)
                return;
            const markerId = event.target.markerId;
            const marker = doc.markers.find(m => m.id === markerId);
            if (!marker)
                return;
            const el = document.createElement('div');
            const title = document.createElement('strong');
            title.textContent = marker.label || markerKinds.values().find(k => k.id === marker.kind)?.label || 'Route stop';
            el.append(title);
            const definition = marker.kind ? markerKinds.get(marker.kind) : undefined;
            for (const field of definition?.fields || []) {
                const value = marker.data?.[field.key];
                if (value === undefined || value === '')
                    continue;
                const p = document.createElement('p');
                p.textContent = `${field.label}: ${field.options?.find(option => option.value === value)?.label || String(value)}`;
                el.append(p);
            }
            popup?.remove();
            popup = new Popup().setLngLat([event.coordinate.longitude, event.coordinate.latitude]).setDOMContent(el).addTo(map);
        });
        // The legend explains section and stop colours; a route without any shows none.
        function renderLegend() {
            const legend = document.getElementById('public-route-legend');
            if (!legend)
                return;
            const entries = legendEntries(featureFlags.sections?doc:{...doc,sections:[]});
            const surfaces = featureFlags.surfaces ? surfaceLegendEntries(reportFacts(doc, surfaceReport(doc)) || []) : [];
            legend.hidden = entries.length === 0 && surfaces.length === 0;
            const list = document.createElement('ul');
            const routeItem = document.createElement('li');
            routeItem.className = 'public-route-legend__route';
            const line = document.createElement('span');
            line.className = 'public-route-legend__line';
            line.style.background = routeBackground(doc);
            const name = document.createElement('strong');
            name.textContent = legendTitle(doc);
            routeItem.append(line, name);
            list.append(routeItem);
            for (const entry of entries) {
                const item = document.createElement('li');
                const swatch = document.createElement('span');
                swatch.className = 'public-route-legend__marker';
                swatch.style.background = entry.color;
                swatch.textContent = entry.icon ?? '';
                item.append(swatch, entry.label);
                list.append(item);
            }
            for (const entry of surfaces) {
                const item = document.createElement('li');
                item.title = entry.description;
                const swatch = document.createElement('span');
                swatch.className = `public-route-legend__surface is-${entry.decoration}`;
                swatch.style.backgroundColor = entry.color;
                item.append(swatch, entry.label);
                list.append(item);
            }
            legend.replaceChildren(list);
        }
        const renderProfile = () => {
            weatherRoot?.render(createElement(PublicWeather,{route:doc,rideType:route.RideType || 'road',map}));
            renderStops();
            flyover?.update();
            cursor?.show(null);
            const points = flattened(doc);
            cursor?.refresh();
            renderComparison();
            playbackRoot.render(featureFlags.memeMode?createElement(PublicPresentation,{onEnabledChange:setPlaybackEnabled,musicEnabled:featureFlags.memeMusic,points:presentationPoints,settings:presentationSettings,getMap:getPlaybackMap,onPoint:showPlaybackPoint,onPlaying:setPlaybackPlaying,onControls:setPlaybackControls}):null);
            const repeats=circuitSections(doc),meta=variants.find(v=>v.id===doc.activeVariantId);
            const summary=document.querySelector('[data-public-route-summary]');
            if(repeats.length&&summary)summary.textContent=`${Number(((meta?.distanceMeters??route.DistanceM??0)/1000).toFixed(1))} km · ${meta?.elevationGainMeters??route.ElevationGainM} m climbing · ${repeats.map(s=>`${s.name||'Circuit'} ×${s.laps}`).join(' · ')}`;
            analysis = routeElevationMetrics(doc) ? analyzeElevation(points) : null;
            mapClimbs?.update(analysis,showMapClimbs);mapDescents?.update(analysis,showMapDescents);
            const profile = document.getElementById('public-route-elevation-profile');
            const wasHidden=profile?.hidden;
            if (profile)
                profileControls = renderElevationProfile(profile, points, !!routeElevationMetrics(doc), (p: any) => {
                    if(!cursorPlaying&&!comparisonPlaying)cursor?.show(p);

                }, {
                    onZoomRange:(range,fit)=>{
                     profileZoomCoordinates=analysis&&range?elevationRangeCoordinates(analysis,range[0]*analysis.total,range[1]*analysis.total):null;
                     if(profileZoomCoordinates)profileZoomHighlight?.show(profileZoomCoordinates,'#0f766e');else profileZoomHighlight?.clear();
                     if(fit&&map&&analysis){const coordinates=profileZoomCoordinates??elevationRangeCoordinates(analysis,0,analysis.total);fitRangeCoordinates(map,coordinates,{padding:{top:40,bottom:40,left:40,right:56},duration:250});}
                    },
                    laps:activeCircuitLaps(doc),
                    circuitRepeats:repeats.length>0,circuits:featureFlags.crits?circuitVisuals(doc):[],
                    onToggleMapClimbs:()=>{showMapClimbs=!showMapClimbs;renderProfile();},mapClimbsVisible:showMapClimbs,
                    onToggleClimbs: () => showDetails(details === 'climbs' ? null : 'climbs'), climbsOpen: details === 'climbs',
                    onToggleMapDescents:()=>{showMapDescents=!showMapDescents;renderProfile();},mapDescentsVisible:showMapDescents,
                    onToggleSteepDrops:()=>showDetails(details==='steepDrops'?null:'steepDrops'),steepDropsOpen:details==='steepDrops',
                    onToggleDescents:()=>showDetails(details==='descents'?null:'descents'),descentsOpen:details==='descents',
                    ...(featureFlags.sections && doc.sections.length ? { onManageSections: () => showDetails(details === 'sections' ? null : 'sections'), sectionsOpen: details === 'sections', sectionCount: doc.sections.length } : {}),
                });
            // Late elevation changes the map's available height. Refit only until
            // the visitor starts navigating or playing an animation.
            if (profile && wasHidden!==profile.hidden && map && !mapInteracted && !cursorPlaying && !comparisonPlaying) session.fitToRoute({animate:false});
            renderDetails();
        };
        // Climbs and sections are read-only here: choosing one highlights it on the map and the profile.
        let analysis: ElevationAnalysis | null = null;
        let details: 'climbs' | 'descents' | 'steepDrops' | 'sections' | null = null;
        let selectedRange = '';
        const clearHighlight = () => {
            selectedRange = '';
            profileControls?.clearSelection();
            rangeHighlight?.clear();
        };
        const highlight = (key: string, startM: number, endM: number) => {
            if (!analysis || !map || endM <= startM) return;
            map.stop();
            popup?.remove();
            selectedRange = key;
            const highlightColor=key.startsWith('steepDrops:')?'#b45309':key.startsWith('descents:')?'#2563eb':key.startsWith('climbs:')?'#ea580c':'#0f766e';
            if (key.startsWith('climbs:') || key.startsWith('descents:') || key.startsWith('steepDrops:')) {
                profileControls?.zoomTo(startM / analysis.total, endM / analysis.total, {gradient:true});
            } else {
                profileControls?.setSelection(startM / analysis.total, endM / analysis.total);
            }
            const coordinates = elevationRangeCoordinates(analysis, startM, endM);
            const panel = document.getElementById('public-route-details');
            const panelWidth = panel && !panel.hidden ? panel.getBoundingClientRect().width : 0;
            const compact=compactMapLayout();
            const landscape = compact && window.innerWidth > window.innerHeight && window.innerHeight <= 500;
            const right = compact&&!landscape?40:Math.min(panelWidth + 80, map.getContainer().clientWidth * .48);
            rangeHighlight?.show(coordinates,highlightColor,{ padding: {top:48,bottom:compact&&!landscape&&panel&&!panel.hidden?panel.getBoundingClientRect().height+16:48,left:40,right:Math.max(48,right)}, maxZoom: 15, duration: 400, retainPadding:false });
            renderDetails();
        };
        const showDetails = (next: typeof details) => {
            const wasInspecting = !!selectedRange;
            details = next;
            clearHighlight();
            popup?.remove();
            if (wasInspecting && map) { map.stop(); session.fitToRoute(); }
            renderProfile();
            if(next && compactMapLayout() && window.innerHeight<=500 && container.getBoundingClientRect().top<0)container.scrollIntoView({block:'start',behavior:'instant'});
        };
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') { if(details) showDetails(null); popup?.remove(); }
        });
        const km = (meters: number) => `${Number((meters / 1000).toFixed(1))} km`;
        const renderDetails = () => {
            const panel = document.getElementById('public-route-details');
            if (!panel) return;
            panel.hidden = !details || !analysis;
            if (panel.hidden || !analysis) { panel.replaceChildren(); return; }
            const heading = document.createElement('h3');
            const items: { key: string; title: string; meta: string; detail: string; startM: number; endM: number }[] = [];
            if (details === 'climbs' || details === 'descents' || details === 'steepDrops') {
                const down=details!=='climbs',ranges=analysis[details];
                let name=down?'Descent':'Climb', title=down?'Descents':'Climbs';
                if(details==='steepDrops'){name='Steep drop';title='Steep drops';}
                heading.textContent = `${title} (${ranges.length})`;
                ranges.slice(0, 20).forEach((climb, index) => items.push({
                    key: `${details}:${index}`, title: `${name} ${index + 1}`, meta: `${km(climb.startM)}–${km(climb.endM)}`,
                    detail: `${km(climb.distanceM)} · ${Math.round(down?climb.lossM:climb.gainM)} m ${down?'drop':'rise'} · ${Number(climb.grade.toFixed(1))}% average · ~${Number(climb.maxGrade.toFixed(1))}% ${down?'steepest':'max'}`, startM: climb.startM, endM: climb.endM,
                }));
            } else {
                heading.textContent = `Sections (${doc.sections.length})`;
                doc.sections.forEach((section, index) => {
                    const start = routeAnchorOffset(doc, section.start), end = routeAnchorOffset(doc, section.end);
                    if (start === undefined || end === undefined) return;
                    const startM = Math.min(start, end) * analysis!.total, endM = Math.max(start, end) * analysis!.total;
                    const range = analysis!.range(startM, endM);
                    const type = doc.annotationTypes.find(({ id }) => id === section.annotationTypeId)?.label;
                    items.push({
                        key: `section:${section.id}`, title: section.name || type || `Section ${index + 1}`, meta: `${km(startM)}–${km(endM)}`,
                        detail: [type && type !== section.name ? type : '', km(endM - startM), range ? `${Math.round(range.ascentM)} m climbing` : ''].filter(Boolean).join(' · '), startM, endM,
                    });
                });
            }
            const note = document.createElement('p');
            note.className = 'public-route-details__note';
            note.textContent = details === 'climbs' || details === 'descents' || details === 'steepDrops'
                ? (items.length ? '' : `No sustained ${details} detected.`)
                : 'Sections are marked by the organizer.';
            if(details==='steepDrops')note.textContent='Above 12% average downhill for more than 500 m. Select a drop to see it on the map and elevation profile.';
            const list = document.createElement('ol');
            for (const item of items) {
                const entry = document.createElement('li');
                const choose = document.createElement('button');
                choose.type = 'button';
                choose.setAttribute('aria-pressed', String(selectedRange === item.key));
                const name = document.createElement('strong'); name.textContent = item.title;
                const where = document.createElement('span'); where.textContent = item.meta;
                const what = document.createElement('small'); what.textContent = item.detail;
                choose.append(name, where, what);
                choose.addEventListener('click', () => selectedRange === item.key ? (clearHighlight(), map?.stop(), session.fitToRoute(), renderDetails()) : highlight(item.key, item.startM, item.endM));
                entry.append(choose);
                list.append(entry);
            }
            const close=document.createElement('button'); close.type='button'; close.className='public-route-details__close';
            close.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';close.setAttribute('aria-label','Close route details'); close.addEventListener('click',()=>showDetails(null));
            const header=document.createElement('div');header.className='public-route-details__header';header.tabIndex=0;header.setAttribute('aria-label','Move route details with arrow keys');
            const minimize=document.createElement('button');minimize.type='button';minimize.className='public-route-details__close';const collapsed=panel.dataset.minimized==='true';minimize.textContent=collapsed?'＋':'−';minimize.setAttribute('aria-label',collapsed?'Expand route details':'Minimize route details');minimize.setAttribute('aria-expanded',String(!collapsed));minimize.addEventListener('click',()=>{panel.dataset.minimized=String(!collapsed);renderDetails();panel.querySelector<HTMLButtonElement>('button[aria-expanded]')?.focus({preventScroll:true});});header.append(heading,minimize,close);
            const body=document.createElement('div');body.className='public-route-details__body';body.hidden=collapsed;body.append(...(note.textContent?[note]:[]),...(items.length?[list]:[]));panel.replaceChildren(header,body);
        };
        const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-public-variant]')];
        disposeVariantTabs = bindVariantTabs(links[0]?.parentElement ?? null);
        const update = (id: string) => {
            const meta = variants.find(v => v.id === id);
            if (!meta || !raw.variants?.some(v => v.id === id))
                return false;
            pausePresentations();
            editor.execute({ type: 'variant.select', variantId: id }, { history: 'ignore' });
            doc = publicRouteDocument(editor.document);
            popup?.remove();
            clearHighlight();
            session.setDocument(doc);
            renderProfile();
            session.fitToRoute();
            renderLegend();
            const distance = `${(meta.distanceMeters / 1000).toFixed(1)} km${activeCircuitLaps(doc)>1?` · ${activeCircuitLaps(doc)} laps`:""}${circuitSections(doc).length?` · ${circuitSections(doc).map(s=>`${s.name||'Circuit'} ×${s.laps}`).join(' · ')}`:''}`, climbing = `${meta.elevationGainMeters} m`;
            for (const [selector, text] of [['[data-public-route-name]', variantName(meta.name)], ['[data-public-route-summary]', `${distance} · ${climbing} climbing`]]) {
                const el=document.querySelector(selector);
                if (el) {
                    el.textContent = text;
                    if (selector === '[data-public-route-name]') el.setAttribute('title',text);
                }
            }
            for (const link of links)
                link.setAttribute('aria-current', String(link.dataset.publicVariant === id));
            const gpx = document.querySelector<HTMLAnchorElement>('[data-public-gpx]');
            if (gpx) {
                const url = new URL(gpx.href);
                url.searchParams.set('variant', id);
                gpx.href = url.href;
            }
            return true;
        };
        for (const link of links)
            link.addEventListener('click', event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                    return;
                if (!raw.variants?.some(v => v.id === link.dataset.publicVariant))
                    return;
                event.preventDefault();
                const y = window.scrollY;
                if (update(link.dataset.publicVariant!)) {
                    const url = new URL(link.href);
                    const current = new URL(location.href);
                    for (const key of ['dates_after', 'dates_before'])
                        if (current.searchParams.has(key))
                            url.searchParams.set(key, current.searchParams.get(key)!);
                    url.hash = '';
                    history.pushState(null, '', url);
                    window.scrollTo({ top: y, behavior: 'instant' });
                }
            });
        window.addEventListener('popstate', () => { const id = new URL(location.href).searchParams.get('variant') || variants[0].id; if (id !== doc.activeVariantId)
            update(id); });
        renderProfile();
        session.fitToRoute({animate:false});
        renderLegend();
    }
}

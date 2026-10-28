import { geometryKey } from "./surfaces";
import { createRouteDocument, coordinate, coordinateDistanceMeters, lineDistanceMeters, routeDistanceMeters, routeOffsetAnchor, routeVariantSegments, type RouteDocument, type Coordinate, type RouteLineStyle, type RouteSegment } from '@the-mapper/engine';
// One storage boundary for editor and public preview. Geometry-only uploads and
// stored variant paths become the same graph; rendering never has a fallback engine.
export type SavedPoint = {lng:number;lat:number;elevation?:number};
type LegacyPoint = SavedPoint | readonly [number,number,number?];
type SavedAnnotations = {
 appearance?:{color?:string;width?:number;directionIcon?:string;pattern?:string};
 guides?:{id:string;label:string;color:string}[];
 sections?:{id:string;startM:number;endM:number;guideId?:string;label?:string}[];
 markers?:{id:string;distanceM:number;type:string;label?:string}[];
 surface?:import('./surface-types').SurfaceReport;
 laps?:number;
 circuits?:{id:string;name?:string;startOffset:number;endOffset:number;laps:number}[];
};
export type SavedRouteVariant = {
 id:string;name:string;sourceVariantId?:string;distanceMeters:number;elevationGainMeters:number;
 path?:{rideType?:string;points:SavedPoint[];waypoints?:SavedPoint[];annotations?:SavedAnnotations|null};
};
/** JSON projected by routes.SavedRoute, including legacy geometry-only imports. */
export type SavedRoute = {
 ID?:string;Name?:string;RideType?:string;DistanceM?:number;ElevationGainM?:number;VariantID?:string;
 Geometry?:LegacyPoint[]|null;Waypoints?:LegacyPoint[]|null;Annotations?:SavedAnnotations|null;
 Variants?:{version:number;mapperDocument?:RouteDocument;activeVariantId?:string;variants:SavedRouteVariant[]}|null;
};
type RouteDraft = {-readonly [K in keyof RouteDocument]:RouteDocument[K]};
const id = () => crypto.randomUUID();
const isPoint = (p:LegacyPoint):p is SavedPoint => 'lng' in p;
const toCoordinate = (p:LegacyPoint) => isPoint(p)?coordinate(p.lng,p.lat):coordinate(p[0],p[1]);
export const point = (c:Coordinate,elevation?:number):SavedPoint => ({lng:c.longitude,lat:c.latitude,...(Number.isFinite(elevation)?{elevation}:{})});
function styleFromLegacy(a:SavedAnnotations|null|undefined):RouteLineStyle {
    const style = a?.appearance || {};
    return { color: style.color || '#285b4d', width: style.width || 6, direction: { enabled: style.directionIcon !== 'none', icon: style.directionIcon || 'chevron', size: .95, spacing: 160 },
        ...(style.pattern === 'dashed' ? { dash: [2, 2] } : style.pattern === 'dotted' ? { dash: [.25, 1.5] } : {}),
    };
}
export function fromLegacy(source:SavedRoute, documentID: string): RouteDocument {
    const doc:RouteDraft = { ...createRouteDocument({ id: documentID, name: source.Name || 'Untitled route' }), style: styleFromLegacy(source.Annotations) };
    const geometry = (source.Geometry || []).map(p => ({coordinate:toCoordinate(p),elevation:isPoint(p)?p.elevation:p[2]}));
    if (geometry.length < 2)
        return doc;
    let stops = source.Waypoints || [];
    if (stops.length < 2) {
        const step = Math.max(1, Math.ceil(geometry.length / 49));
        stops = geometry.filter((_,i) => i % step === 0 || i === geometry.length - 1).map(p => point(p.coordinate));
    }
    const first = toCoordinate(stops[0]), last = toCoordinate(stops.at(-1)!);
    const duplicateEnd = stops.length > 2 && coordinateDistanceMeters(first, last) < 1;
    doc.closed = duplicateEnd || ((source.Annotations?.laps??0) > 1 && coordinateDistanceMeters(geometry[0].coordinate,geometry.at(-1)!.coordinate) <= 20);
    if (duplicateEnd)
        stops = stops.slice(0, -1);
    doc.waypoints = stops.map(p => ({ id: id(), coordinate: toCoordinate(p) }));
    let previous = 0;
    const segments:RouteSegment[]=[];
    doc.segments=segments;
    for (let i = 1; i < (doc.closed ? doc.waypoints.length + 1 : doc.waypoints.length); i++) {
        let end = geometry.length - 1;
        if (i < (doc.closed ? doc.waypoints.length : doc.waypoints.length - 1)) {
            let best = Infinity;
            for (let n = previous; n < geometry.length; n++) {
                const d = coordinateDistanceMeters(geometry[n].coordinate, doc.waypoints[i].coordinate);
                if (d < best) {
                    best = d;
                    end = n;
                }
            }
        }
        const part = geometry.slice(previous, end + 1);
        if (part.length < 2)
            part.push(part[0] || geometry[previous]);
        const line = { type: 'LineString' as const, coordinates: part.map(p => p.coordinate) };
        segments.push({ id: id(), startWaypointId: doc.waypoints[i - 1].id, endWaypointId: doc.waypoints[i % doc.waypoints.length].id, geometry: line, distanceMeters: lineDistanceMeters(line), source: { providerId: 'saved' }, ...(part.every(p => Number.isFinite(p.elevation)) ? { elevations: part.map(p => p.elevation!) } : {}) });
        previous = end;
    }
    const a = source.Annotations || {};
    const distance = routeDistanceMeters(doc);
    doc.annotationTypes = (a.guides || []).map(g => ({ id: g.id, label: g.label, color: g.color }));
    doc.sections = (a.sections || []).flatMap(s => { const start = routeOffsetAnchor(doc, s.startM / distance), end = routeOffsetAnchor(doc, s.endM / distance); return start && end ? [{ id: s.id, start, end, annotationTypeId: s.guideId, name: s.label }] : []; });
    doc.markers = (a.markers || []).flatMap(m => { const anchor = routeOffsetAnchor(doc, m.distanceM / distance); return anchor ? [{ id: m.id, anchor, label: m.label, kind: ({ REGROUP: 'regroup', WATER: 'water', CAUTION: 'hazard' } as Record<string,string>)[m.type] || 'regroup' }] : []; });
    if (a.surface)
        doc.extensions = { 'retki.surfaces': { primary: { geometry: geometryKey(doc), report: a.surface } } };
    if (a.laps && a.laps > 1) doc.extensions = {...doc.extensions,'retki.circuit':{primary:a.laps}};
    if(a.circuits?.length)doc.extensions={...doc.extensions,'retki.circuitSections':{primary:a.circuits.flatMap(c=>{
        const start=routeOffsetAnchor(doc,c.startOffset),end=routeOffsetAnchor(doc,c.endOffset);return start&&end?[{id:c.id,name:c.name||'Circuit',start,end,laps:c.laps}]:[];
    })}};
    return doc;
}
export function documentFromSavedRoute(initial:SavedRoute|null|undefined, documentID = initial?.ID || "new"): RouteDocument {
    if (initial?.Variants?.mapperDocument)
        return initial.Variants.version===2 ? hydrateRouteDocument(initial.Variants.mapperDocument) : {...initial.Variants.mapperDocument,name:initial.Name||initial.Variants.mapperDocument.name};
    const key = documentID;
    const doc:RouteDraft = fromLegacy(initial || {}, key);
    if (initial?.Variants?.version === 1 && initial.Variants.variants?.length) {
        const entries = initial.Variants.variants;
        doc.variants = entries.map(v => {
            const d = fromLegacy({ Name: v.name, RideType: v.path?.rideType, Geometry: v.path?.points, Waypoints: v.path?.waypoints, Annotations: v.path?.annotations }, key);
            return { id: v.id, name: v.name, sourceVariantId: v.sourceVariantId, color: d.style.color, style: d.style, path: { closed: d.closed, geometryLocked: d.geometryLocked, waypoints: d.waypoints, segments: d.segments, sections: d.sections, markers: d.markers } };
        });
        doc.activeVariantId = initial.Variants.activeVariantId;
        doc.extensions = { ...doc.extensions, "retki.routing": { ...(initial.RideType?{primary:initial.RideType}:{}), ...Object.fromEntries(entries.flatMap(v => v.path?.rideType?[[v.id,v.path.rideType]]:[])) } };
    }
    return doc;
}
export function flattened(doc: RouteDocument) {
    return doc.segments.flatMap((s, i) => s.geometry.coordinates.slice(i ? 1 : 0).map((c, j) => point(c, s.elevations?.[j + (i ? 1 : 0)])));
}

/** Stored graph documents omit the duplicate active editing snapshot. */
export function compactRouteDocument(document:RouteDocument):RouteDocument {
 if(!document.variants?.length||!document.variantNetwork)return document;
 return {...document,waypoints:[],segments:[],sections:[],markers:[]};
}

export function hydrateRouteDocument(document:RouteDocument):RouteDocument {
 const active=document.variants?.find(variant=>variant.id===document.activeVariantId);
 if(!active||!document.variantNetwork)return document;
 const waypoints=new Map(document.variantNetwork.waypoints.map(waypoint=>[waypoint.id,waypoint]));
 return {...document,closed:active.closed??false,geometryLocked:active.geometryLocked??false,
  waypoints:(active.waypointIds||[]).flatMap(id=>{const waypoint=waypoints.get(id);return waypoint?[waypoint]:[];}),
  segments:routeVariantSegments(active,document.variantNetwork),sections:active.sections||[],markers:active.markers||[],
  style:{...active.style,color:active.style?.color??active.color??document.style.color??'#285b4d'},
 };
}

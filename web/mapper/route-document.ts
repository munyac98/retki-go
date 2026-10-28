import { geometryKey } from "./surfaces";
import { createRouteDocument, coordinate, coordinateDistanceMeters, lineDistanceMeters, routeDistanceMeters, routeOffsetAnchor, routeVariantSegments, type RouteDocument } from '@the-mapper/engine';
// One storage boundary for editor and public preview. Geometry-only uploads and
// stored variant paths become the same graph; rendering never has a fallback engine.
const id = () => crypto.randomUUID();
const toCoordinate = (p: any) => coordinate(p.lng ?? p[0], p.lat ?? p[1]);
export const point = (c: any, elevation?: number) => ({ lng: c.longitude, lat: c.latitude, ...(Number.isFinite(elevation) ? { elevation } : {}) });
function styleFromLegacy(a: any) {
    const style = a?.appearance || {};
    const colors: Record<string, string[]> = { sunset: ['#6d28d9', '#db2777', '#f97316', '#facc15'], ocean: ['#0f766e', '#0891b2', '#2563eb', '#312e81'], forest: ['#14532d', '#16a34a', '#84cc16', '#facc15'] };
    return { color: style.color || '#285b4d', width: style.width || 6, direction: { enabled: style.directionIcon !== 'none', icon: style.directionIcon || 'chevron', size: .95, spacing: 160 },
        ...(style.pattern === 'dashed' ? { dash: [2, 2] } : style.pattern === 'dotted' ? { dash: [.25, 1.5] } : {}),
        ...(colors[style.gradient] ? { gradient: colors[style.gradient].map((color, i, all) => ({ color, offset: i / (all.length - 1) })) } : {}),
    };
}
export function fromLegacy(source: any, documentID: string): RouteDocument {
    const doc: any = { ...createRouteDocument({ id: documentID, name: source.Name || 'Untitled route' }), style: styleFromLegacy(source.Annotations) };
    const geometry = (source.Geometry || []).map((p: any) => ({ coordinate: toCoordinate(p), elevation: p.elevation ?? p[2] }));
    if (geometry.length < 2)
        return doc;
    let stops = source.Waypoints || [];
    if (stops.length < 2) {
        const step = Math.max(1, Math.ceil(geometry.length / 49));
        stops = geometry.filter((_: any, i: number) => i % step === 0 || i === geometry.length - 1).map((p: any) => point(p.coordinate));
    }
    const first = toCoordinate(stops[0]), last = toCoordinate(stops.at(-1));
    const duplicateEnd = stops.length > 2 && coordinateDistanceMeters(first, last) < 1;
    doc.closed = duplicateEnd || (source.Annotations?.laps > 1 && coordinateDistanceMeters(geometry[0].coordinate,geometry.at(-1).coordinate) <= 20);
    if (duplicateEnd)
        stops = stops.slice(0, -1);
    doc.waypoints = stops.map((p: any) => ({ id: id(), coordinate: toCoordinate(p) }));
    let previous = 0;
    doc.segments = [];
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
        const line = { type: 'LineString' as const, coordinates: part.map((p: any) => p.coordinate) };
        doc.segments.push({ id: id(), startWaypointId: doc.waypoints[i - 1].id, endWaypointId: doc.waypoints[i % doc.waypoints.length].id, geometry: line, distanceMeters: lineDistanceMeters(line), source: { providerId: 'saved' }, ...(part.every((p: any) => Number.isFinite(p.elevation)) ? { elevations: part.map((p: any) => p.elevation) } : {}) });
        previous = end;
    }
    const a = source.Annotations || {};
    const distance = routeDistanceMeters(doc);
    doc.annotationTypes = (a.guides || []).map((g: any) => ({ id: g.id, label: g.label, color: g.color }));
    doc.sections = (a.sections || []).flatMap((s: any) => { const start = routeOffsetAnchor(doc, s.startM / distance), end = routeOffsetAnchor(doc, s.endM / distance); return start && end ? [{ id: s.id, start, end, annotationTypeId: s.guideId, name: s.label }] : []; });
    doc.markers = (a.markers || []).flatMap((m: any) => { const anchor = routeOffsetAnchor(doc, m.distanceM / distance); return anchor ? [{ id: m.id, anchor, label: m.label, kind: ({ REGROUP: 'regroup', WATER: 'water', CAUTION: 'hazard' } as any)[m.type] || 'regroup' }] : []; });
    if (a.surface)
        doc.extensions = { 'retki.surfaces': { primary: { geometry: geometryKey(doc), report: a.surface } } };
    if (a.laps > 1) doc.extensions = {...doc.extensions,'retki.circuit':{primary:a.laps}};
    if(a.circuits?.length)doc.extensions={...doc.extensions,'retki.circuitSections':{primary:a.circuits.flatMap((c:any)=>{
        const start=routeOffsetAnchor(doc,c.startOffset),end=routeOffsetAnchor(doc,c.endOffset);return start&&end?[{id:c.id,name:c.name||'Circuit',start,end,laps:c.laps}]:[];
    })}};
    return doc;
}
export function documentFromSavedRoute(initial: any, documentID = initial?.ID || "new"): RouteDocument {
    if (initial?.Variants?.mapperDocument)
        return initial.Variants.version===2 ? hydrateRouteDocument(initial.Variants.mapperDocument) : {...initial.Variants.mapperDocument,name:initial.Name||initial.Variants.mapperDocument.name};
    const key = documentID;
    let doc: any = fromLegacy(initial || {}, key);
    if (initial?.Variants?.version === 1 && initial.Variants.variants?.length) {
        const entries = initial.Variants.variants;
        doc.variants = entries.map((v: any) => {
            const d = fromLegacy({ Name: v.name, RideType: v.path.rideType, Geometry: v.path.points.map((p: any) => [p.lng, p.lat, p.elevation]), Waypoints: v.path.waypoints, Annotations: v.path.annotations }, key);
            return { id: v.id, name: v.name, sourceVariantId: v.sourceVariantId, color: d.style.color, style: d.style, path: { closed: d.closed, geometryLocked: d.geometryLocked, waypoints: d.waypoints, segments: d.segments, sections: d.sections, markers: d.markers } };
        });
        doc.activeVariantId = initial.Variants.activeVariantId;
        doc.extensions = { ...doc.extensions, "retki.routing": { primary: initial.RideType, ...Object.fromEntries(entries.map((v: any) => [v.id, v.path.rideType])) } };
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
  style:{...active.style,color:active.style?.color??active.color??document.style.color??'#285b4d',gradientAnimation:document.style.gradientAnimation},
 };
}

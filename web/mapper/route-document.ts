import { geometryKey } from "./surfaces";
import { DEFAULT_ROUTE_COLOR, createRouteDocument, coordinate, coordinateDistanceMeters, lineDistanceMeters, routeDistanceMeters, routeOffsetAnchor, routeVariantSegments, type RouteDocument, type Coordinate, type RouteLineStyle, type RouteSegment } from '@the-mapper/engine';
// One storage boundary for editor and public preview. Geometry-only uploads and
// imports become the same graph; rendering uses one engine.
export type SavedPoint = {lng:number;lat:number;elevation?:number};
type GeometryPoint = SavedPoint | readonly [number,number,number?];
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
};
/** JSON projected by routes.SavedRoute, including geometry-only GPX imports. */
export type SavedRoute = {
 ID?:string;Name?:string;RideType?:string;DistanceM?:number;ElevationGainM?:number;VariantID?:string;
 Slug?:string;PublishedAt?:string|null;PublicURL?:string;
 Geometry?:GeometryPoint[]|null;Waypoints?:GeometryPoint[]|null;Annotations?:SavedAnnotations|null;
 Variants?:{version:number;mapperDocument?:RouteDocument;activeVariantId?:string;variants:SavedRouteVariant[]}|null;
};
type RouteDraft = {-readonly [K in keyof RouteDocument]:RouteDocument[K]};
const id = () => crypto.randomUUID();
const isPoint = (p:GeometryPoint):p is SavedPoint => 'lng' in p;
const toCoordinate = (p:GeometryPoint) => isPoint(p)?coordinate(p.lng,p.lat):coordinate(p[0],p[1]);
export const point = (c:Coordinate,elevation?:number):SavedPoint => ({lng:c.longitude,lat:c.latitude,...(Number.isFinite(elevation)?{elevation}:{})});
function styleFromAnnotations(a:SavedAnnotations|null|undefined):RouteLineStyle {
    const style = a?.appearance || {};
    return { color: style.color || DEFAULT_ROUTE_COLOR, width: style.width || 6, direction: { enabled: style.directionIcon !== 'none', ...(style.directionIcon && style.directionIcon !== 'chevron' && style.directionIcon !== 'none' ? { icon: style.directionIcon } : {}) },
        ...(style.pattern === 'dashed' ? { dash: [2, 2] } : style.pattern === 'dotted' ? { dash: [.25, 1.5] } : {}),
    };
}
export function fromGeometry(source:SavedRoute, documentID: string): RouteDocument {
    const doc:RouteDraft = { ...createRouteDocument({ id: documentID, name: source.Name ?? '' }), style: styleFromAnnotations(source.Annotations) };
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
        return withCurrentArrowDefaults(hydrateRouteDocument(initial.Variants.mapperDocument));
    return fromGeometry(initial || {}, documentID);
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
  style:{...active.style,color:active.style?.color??active.color??document.style?.color??DEFAULT_ROUTE_COLOR},
 };
}

/**
 * Older routes stored the arrow defaults explicitly (chevron, size 0.95,
 * spacing 160). Treat exactly that trio as unset so renderer defaults apply.
 * Preserve customised styles.
 */
export function withCurrentArrowDefaults(document: RouteDocument): RouteDocument {
    const legacy = (direction: RouteLineStyle['direction']) =>
        direction?.icon === 'chevron' && direction.size === 0.95 && direction.spacing === 160;
    const strip = (style: RouteLineStyle): RouteLineStyle => {
        if (!legacy(style.direction)) return style;
        const { icon: _icon, size: _size, spacing: _spacing, ...direction } = style.direction!;
        return { ...style, direction };
    };
    // The server accepts documents without a style; the renderer requires one.
    const style = strip(document.style ?? { color: DEFAULT_ROUTE_COLOR });
    const variants = document.variants?.map(variant => variant.style && legacy(variant.style.direction) ? { ...variant, style: strip(variant.style) } : variant);
    if (style === document.style && variants?.every((variant, index) => variant === document.variants![index]) !== false) return document;
    return { ...document, style, ...(variants ? { variants } : {}) } as RouteDocument;
}

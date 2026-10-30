import {
  RouteEditor, lineDistanceMeters, routeOffsetAnchor, nearestRouteAnchor,
  type RouteDocument, type RouteEditorCommand, type RouteLineStyle, type RouteLeg, type Coordinate, coordinateDistanceMeters,
} from '@the-mapper/engine';
import { circuitLaps, circuitSections, circuitPlan } from '../circuit';

export type ResolvedPlace = { category?:'cafe'; id:string; label:string; longitude:number; latitude:number };
export type ResolvedPlaces = Readonly<Record<number,ResolvedPlace>>;
export const isPlaceChange = (change: AssistantChange) => ['route.finishAt','route.via'].includes(change.type);
export type AssistantChange = { type: string; target?: string; values: Record<string, unknown> };
export type AssistantProposal = { message: string; changes: AssistantChange[]; question?: string; deferred?: string[] };
export type AssistantTurn = { request: string; response: string };

const kinds = new Set(['regroup','cafe','water','food','viewpoint','photo','repair','first-aid','toilets','hazard','parking','lodging']);
const baseDistanceKM = (doc: RouteDocument) => doc.segments.reduce((sum, segment) => sum + lineDistanceMeters(segment.geometry), 0) / 1000;
const bounded = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const hex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 100) throw new Error('A name or label is missing.');
  return value.trim();
}
function style(values: Record<string, unknown>): RouteLineStyle {
  const result: {color?:string;casingColor?:string;width?:number;opacity?:number} = {};
  for (const key of ['color','casingColor'] as const) {
    if (values[key] !== undefined) {
      if (!hex(values[key])) throw new Error('Use a six-digit hex color.');
      result[key] = values[key];
    }
  }
  for (const [key,min,max] of [['width',2,18],['opacity',0.1,1]] as const) {
    if (values[key] !== undefined) {
      if (!bounded(values[key],min,max)) throw new Error('That line setting is out of range.');
      result[key] = values[key];
    }
  }
  return result;
}

export function assistantRouteContext(doc: RouteDocument) {
  return {
    name: doc.name,
    hasStart: doc.waypoints.length>0,
    activeVariantId: doc.activeVariantId || '',
    distanceKm: baseDistanceKM(doc),
    closed: doc.closed,
    circuits: circuitSections(doc).length
      ? circuitSections(doc).map(c => ({id:c.id,name:c.name || 'Circuit',laps:c.laps}))
      : [{id:'whole-route',name:'Whole route',laps:circuitLaps(doc)}],
    style: Object.fromEntries(Object.entries(doc.style).filter(([key,value]) =>
      ['color','casingColor'].includes(key) ? hex(value) : key === 'width' ? bounded(value,0,30) : key === 'opacity' && bounded(value,0,1))),
    labels: doc.labels || {},
    variants: (doc.variants || []).slice(0,60).map(v => ({id:v.id,name:v.name})),
    sections: doc.sections.slice(0,60).map(s => ({id:s.id,name:s.name || 'Unnamed section'})),
    markers: doc.markers.slice(0,60).map(m => ({id:m.id,name:m.label || m.kind || 'Unnamed stop'})),
    sectionTypes: doc.annotationTypes.slice(0,60).map(t => ({id:t.id,name:t.label})),
  };
}

// Compile the small public capability set into existing editor commands. No model-supplied
// engine commands, selectors, coordinates, extension data, or executable code are accepted.
export function compileAssistantChanges(doc: RouteDocument, changes: AssistantChange[], places: ResolvedPlaces = {}, returnLegs: Readonly<Record<number,RouteLeg>> = {}): RouteEditorCommand[] {
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > 12) throw new Error('No supported changes were proposed.');
  const commands: RouteEditorCommand[] = [];
  let geometry = false, annotations = false, duplicate = false;
  const distance = baseDistanceKM(doc);
  function anchor(value: unknown) {
    if (!bounded(value,0,distance) || distance === 0) throw new Error('That stop or section falls outside this route.');
    const result = routeOffsetAnchor(doc,value / distance);
    if (!result) throw new Error('Wait for routing to finish before placing a stop or section.');
    return result;
  }
  for (const [index,change] of changes.entries()) {
    const v = change.values;
    if (!v || typeof v !== 'object') throw new Error('Invalid edit details.');
    const target = change.target;
    const current = !target || target === doc.activeVariantId;
    switch (change.type) {
      case 'route.rename': commands.push({type:'route.rename',name:text(v.name)}); break;
      case 'route.style':
        if (current) commands.push({type:'route.style.update',style:style(v)});
        else {
          if (!doc.variants?.some(item => item.id === target)) throw new Error('That variant is no longer available.');
          commands.push({type:'variant.update',variantId:target!,style:style(v)});
        }
        break;
      case 'route.labels': {
        const labels: {routeName?:boolean;sectionNames?:boolean} = {};
        for (const key of ['routeName','sectionNames'] as const) {
          if (v[key] !== undefined) {
            if (typeof v[key] !== 'boolean') throw new Error('Invalid label setting.');
            labels[key] = v[key];
          }
        }
        commands.push({type:'route.labels.update',labels}); break;
      }
      case 'variant.rename':
        if (!target || !doc.variants?.some(item => item.id === target)) throw new Error('That variant is no longer available.');
        commands.push({type:'variant.update',variantId:target,name:text(v.name)}); break;
      case 'variant.duplicate':
        if (duplicate || doc.geometryLocked || doc.segments.length === 0) throw new Error('Select a completed, editable route to duplicate.');
        duplicate = true; annotations = true;
        if (v.color !== undefined && !hex(v.color)) throw new Error('Invalid duplicate color.');
        commands.push({type:'variant.add',name:text(v.name),...(v.color ? {color:v.color as string} : {})}); break;
      case 'section.add': {
        annotations = true;
        if (typeof v.fromKm !== 'number' || typeof v.toKm !== 'number' || v.toKm <= v.fromKm) throw new Error('Choose an increasing section range.');
        const type = v.annotationTypeId;
        if (type !== undefined && !doc.annotationTypes.some(t => t.id === type)) throw new Error('That section type is no longer available.');
        commands.push({type:'section.addRange',start:anchor(v.fromKm),end:anchor(v.toKm),name:text(v.name),style:style(v),...(type ? {annotationTypeId:type as string} : {})}); break;
      }
      case 'section.update': {
        annotations = true;
        if (!target || !doc.sections.some(s => s.id === target)) throw new Error('That section is no longer available.');
        if (v.annotationTypeId !== undefined && !doc.annotationTypes.some(t => t.id === v.annotationTypeId)) throw new Error('That section type is no longer available.');
        commands.push({type:'section.update',sectionId:target,applyTo:'active',style:style(v),...(v.name !== undefined ? {name:text(v.name)} : {}),...(v.annotationTypeId !== undefined ? {annotationTypeId:v.annotationTypeId as string} : {})}); break;
      }
      case 'marker.add':
        annotations = true;
        if (typeof v.kind !== 'string' || !kinds.has(v.kind)) throw new Error('Choose a supported stop type.');
        commands.push({type:'marker.add',anchor:anchor(v.atKm),kind:v.kind,label:text(v.label)}); break;
      case 'marker.update':
        annotations = true;
        if (!target || !doc.markers.some(m => m.id === target)) throw new Error('That stop is no longer available.');
        if (v.kind !== undefined && (typeof v.kind !== 'string' || !kinds.has(v.kind))) throw new Error('Choose a supported stop type.');
        commands.push({type:'marker.update',markerId:target,...(v.label !== undefined ? {label:text(v.label)} : {}),...(v.kind !== undefined ? {kind:v.kind as string} : {})}); break;
      case 'circuit.laps': {
        if (!Number.isInteger(v.laps) || !bounded(v.laps,target === 'whole-route' ? 1 : 2,50)) throw new Error('Choose 1–50 whole-route laps or 2–50 circuit laps.');
        const key = doc.activeVariantId || 'primary';
        if (target === 'whole-route') {
          if (circuitSections(doc).length) throw new Error('This route uses individual circuits. Choose one of those to update.');
          if (!doc.closed && !changes.some(c => c.type === 'route.closeLoop' && (!c.target || c.target === doc.activeVariantId))) throw new Error('Include “finish at the start” to close this route before repeating it.');
          commands.push({type:'route.extension.set',pluginId:'retki.circuit',value:{...(doc.extensions?.['retki.circuit'] || {}),[key]:v.laps}});
        } else {
          if (!circuitSections(doc).some(c => c.id === target)) throw new Error('That circuit is no longer available.');
          const prior = commands.findLast(c => c.type === 'route.extension.set' && c.pluginId === 'retki.circuitSections');
          const entries = prior?.type === 'route.extension.set' ? prior.value?.[key] as unknown as ReturnType<typeof circuitSections> : circuitSections(doc);
          commands.push({type:'route.extension.set',pluginId:'retki.circuitSections',value:{...(doc.extensions?.['retki.circuitSections'] || {}),[key]:(entries || []).map(c => c.id === target ? {...c,laps:v.laps as number} : c)}});
        }
        break;
      }
      case 'route.finishAt': case 'route.via': {
        geometry = true;
        if (doc.geometryLocked || doc.waypoints.length < 2 || !doc.segments.length) throw new Error('Select an editable route with a start and finish first.');
        const place = places[index];
        if (!place || !bounded(place.longitude,-180,180) || !bounded(place.latitude,-90,90) || !place.id || !place.label) throw new Error('Choose a place from the search results before applying.');
        const coordinate = {longitude:place.longitude,latitude:place.latitude};
        if (change.type === 'route.finishAt') {
          if (doc.closed && !circuitSections(doc).length && circuitLaps(doc)>1) throw new Error('This route repeats the whole loop. Convert it to a circuit section before moving the finish.');
          if (doc.closed) commands.push({type:'route.openLoop'});
          commands.push({type:'waypoint.move',waypointId:doc.waypoints.at(-1)!.id,coordinate});
        } else {
          if (doc.waypoints.length >= 50) throw new Error('This route already has 50 stops. Remove one before adding a place.');
          const position = v.atKm !== undefined ? anchor(v.atKm) : nearestRouteAnchor(doc,coordinate);
          if (!position) throw new Error('Wait for routing to finish before inserting a place.');
          commands.push({type:'waypoint.insert',segmentId:position.segmentId,coordinate,name:place.label.slice(0,100)});
        }
        break;
      }
      case 'route.closeLoop': {
        geometry = true;
        const selected = closeLoopDocument(doc,change);
        if (selected.geometryLocked || selected.waypoints.length < 2) throw new Error('Select a completed, editable variant to close.');
        if (!current) commands.push({type:'variant.select',variantId:target!});
        commands.push({type:'route.closeLoop',...(returnLegs[index] ? {returnLeg:returnLegs[index]} : {})});
        if (!current) commands.push({type:'variant.select',variantId:doc.activeVariantId!});
        break;
      }
      case 'route.reverse': case 'route.openLoop':
        if (doc.geometryLocked || doc.waypoints.length < 2) throw new Error('This route cannot be reshaped yet.');
        geometry = true; commands.push({type:change.type}); break;
      default: throw new Error('That edit is not supported by this experiment.');
    }
  }
  if (changes.some(isPlaceChange) && changes.filter(c => isPlaceChange(c) || ['route.reverse','route.closeLoop','route.openLoop'].includes(c.type)).length > 1) throw new Error('Update one route destination at a time, then change its direction or close the loop.');
  if (geometry && annotations) throw new Error('Change the route shape first, then add sections or stops.');
  if (duplicate && changes.at(-1)?.type !== 'variant.duplicate') throw new Error('Duplicate the variant as the last step, then edit its copy.');
  // executeAll is atomic; dry-run first for useful errors without changing the real editor.
  const checked = new RouteEditor(doc).executeAll(commands);
  if (changes.some(c => c.type === 'circuit.laps' || isPlaceChange(c))) {
    if (changes.some(c => c.type === 'route.reverse' || c.type === 'route.openLoop')) throw new Error('Change the route direction first, then adjust circuit laps.');
    // A new closing leg arrives asynchronously from the routing engine. Existing
    // circuits can be checked immediately; a new whole-route loop is checked on save.
    const pendingWholeLoop = !doc.closed && changes.some(c => c.type === 'route.closeLoop' && (!c.target || c.target === doc.activeVariantId)) && !circuitSections(checked).length;
    if (!pendingWholeLoop) circuitPlan(checked);
  }
  return commands;
}

const names: Record<string,string> = {
  'route.rename':'Rename route', 'route.style':'Line appearance', 'route.labels':'Map labels',
  'variant.rename':'Rename variant', 'variant.duplicate':'Duplicate current variant',
  'section.add':'Add section', 'section.update':'Update section', 'marker.add':'Add stop',
  'marker.update':'Update stop', 'circuit.laps':'Circuit laps', 'route.reverse':'Reverse route', 'route.closeLoop':'Close loop', 'route.openLoop':'Open loop',
};
export function describeAssistantChange(change: AssistantChange, doc: RouteDocument, place?: ResolvedPlace) {
  if (isPlaceChange(change)) return `${change.type === 'route.finishAt' ? 'Move finish to' : 'Route through'} ${place?.label || String(change.values.query)}`;
  const items = [...(doc.variants || []),...doc.sections,...doc.markers,...circuitSections(doc)];
  const target = change.target ? items.find(item => item.id === change.target) : undefined;
  const label = target && ('name' in target ? target.name : 'label' in target ? target.label : undefined);
  if (change.type === 'circuit.laps') {
    const prior = change.target === 'whole-route' ? circuitLaps(doc) : circuitSections(doc).find(c => c.id === change.target)?.laps;
    return `${label || 'Whole route'}: ${prior} → ${change.values.laps} total laps`;
  }
  if (change.type === 'route.closeLoop') return `${label || doc.variants?.find(v => v.id === doc.activeVariantId)?.name || doc.name}: finish at the start · add a cycling return leg`;
  const details = Object.entries(change.values).map(([key,value]) => {
    if (key === 'annotationTypeId') return doc.annotationTypes.find(t => t.id === value)?.label || 'Section type';
    return `${key.replace(/([A-Z])/g,' $1').toLowerCase()}: ${String(value)}`;
  });
  return `${names[change.type] || change.type}${label ? ` · ${label}` : ''}${details.length ? ` — ${details.join(', ')}` : ''}`;
}

function closeLoopDocument(doc: RouteDocument, change: AssistantChange): RouteDocument {
  if (!change.target || change.target === doc.activeVariantId) return doc;
  if (!doc.activeVariantId || !doc.variants?.some(v => v.id === change.target)) throw new Error('That route option is no longer available.');
  return new RouteEditor(doc).execute({type:'variant.select',variantId:change.target});
}

// Calculate every requested return leg before changing the real document. One
// failed route or an intervening edit leaves all variants untouched.
export async function prepareAssistantReturnLegs(doc: RouteDocument, changes: AssistantChange[], route: (doc:RouteDocument,points:readonly Coordinate[],signal:AbortSignal)=>Promise<RouteLeg>, signal:AbortSignal) {
  const legs:Record<number,RouteLeg> = {};
  const selected = changes.flatMap((change,index) => change.type === 'route.closeLoop' ? [{index,doc:closeLoopDocument(doc,change)}] : []);
  if (selected.length > 1) {
    const start = selected[0].doc.waypoints[0]?.coordinate;
    if (!start || selected.some(item => !item.doc.waypoints[0] || coordinateDistanceMeters(start,item.doc.waypoints[0].coordinate)>20)) throw new Error('These options start in different places. Choose a shared start before closing them together.');
  }
  for (const item of selected) {
    if (signal.aborted) throw new Error('Cancelled. Nothing changed.');
    if (item.doc.closed) continue;
    if (item.doc.geometryLocked || item.doc.waypoints.length < 2) throw new Error('Select completed, editable route options before closing them.');
    const first=item.doc.waypoints[0].coordinate,last=item.doc.waypoints.at(-1)!.coordinate;
    const leg=await route(item.doc,[last,first],signal);
    if (!leg?.geometry?.coordinates?.length || coordinateDistanceMeters(leg.geometry.coordinates[0],last)>100 || coordinateDistanceMeters(leg.geometry.coordinates.at(-1)!,first)>100) throw new Error('The router could not return this option to its start. Nothing changed.');
    legs[item.index]=leg;
  }
  return legs;
}

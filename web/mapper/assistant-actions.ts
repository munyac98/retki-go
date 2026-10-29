import {
  RouteEditor, lineDistanceMeters, routeOffsetAnchor,
  type RouteDocument, type RouteEditorCommand, type RouteLineStyle,
} from '@the-mapper/engine';

export type AssistantChange = { type: string; target?: string; values: Record<string, unknown> };
export type AssistantProposal = { message: string; changes: AssistantChange[] };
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
    activeVariantId: doc.activeVariantId || '',
    distanceKm: baseDistanceKM(doc),
    closed: doc.closed,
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
export function compileAssistantChanges(doc: RouteDocument, changes: AssistantChange[]): RouteEditorCommand[] {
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
  for (const change of changes) {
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
      case 'route.reverse': case 'route.closeLoop': case 'route.openLoop':
        if (doc.geometryLocked || doc.waypoints.length < 2) throw new Error('This route cannot be reshaped yet.');
        geometry = true; commands.push({type:change.type}); break;
      default: throw new Error('That edit is not supported by this experiment.');
    }
  }
  if (geometry && annotations) throw new Error('Change the route shape first, then add sections or stops.');
  if (duplicate && changes.at(-1)?.type !== 'variant.duplicate') throw new Error('Duplicate the variant as the last step, then edit its copy.');
  // executeAll is atomic; dry-run first for useful errors without changing the real editor.
  new RouteEditor(doc).executeAll(commands);
  return commands;
}

const names: Record<string,string> = {
  'route.rename':'Rename route', 'route.style':'Line appearance', 'route.labels':'Map labels',
  'variant.rename':'Rename variant', 'variant.duplicate':'Duplicate current variant',
  'section.add':'Add section', 'section.update':'Update section', 'marker.add':'Add stop',
  'marker.update':'Update stop', 'route.reverse':'Reverse route', 'route.closeLoop':'Close loop', 'route.openLoop':'Open loop',
};
export function describeAssistantChange(change: AssistantChange, doc: RouteDocument) {
  const items = [...(doc.variants || []),...doc.sections,...doc.markers];
  const target = change.target ? items.find(item => item.id === change.target) : undefined;
  const label = target && ('name' in target ? target.name : 'label' in target ? target.label : undefined);
  const details = Object.entries(change.values).map(([key,value]) => {
    if (key === 'annotationTypeId') return doc.annotationTypes.find(t => t.id === value)?.label || 'Section type';
    return `${key.replace(/([A-Z])/g,' $1').toLowerCase()}: ${String(value)}`;
  });
  return `${names[change.type] || change.type}${label ? ` · ${label}` : ''}${details.length ? ` — ${details.join(', ')}` : ''}`;
}

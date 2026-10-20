import {routeDistanceMeters,routeElevationMetrics,routeAnchorOffset,routeTraversal,routeTraversalPoints,type RouteAnchor,type RouteDocument,type RouteEditor} from '@the-mapper/engine';
export const MAX_CIRCUIT_LAPS=50;
export const MAX_CIRCUIT_EXPORT_POINTS=200000;
const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=MAX_CIRCUIT_LAPS;
export function circuitLaps(doc:RouteDocument,variantId=doc.activeVariantId):number {
 const counts=doc.extensions?.['retki.circuit'] as Record<string,number>|undefined;
 let key=variantId;
 for(let i=0;key&&i<12;i++){
  const count=counts?.[key];if(validCount(count))return count;
  key=doc.variants?.find(v=>v.id===key)?.sourceVariantId;
 }
 return validCount(counts?.primary)?counts.primary:1;
}
export function activeCircuitLaps(doc:RouteDocument){return doc.closed?circuitLaps(doc):1;}
export type CircuitSection={id:string;name:string;start:RouteAnchor;end:RouteAnchor;laps:number};
const noSections:readonly CircuitSection[]=Object.freeze([]);
export function circuitSections(doc:RouteDocument):readonly CircuitSection[]{
 const entries=doc.extensions?.['retki.circuitSections'] as Record<string,CircuitSection[]>|undefined;
 let key=doc.activeVariantId;
 for(let i=0;key&&i<12;i++){if(Array.isArray(entries?.[key]))return entries[key];key=doc.variants?.find(v=>v.id===key)?.sourceVariantId;}
 return Array.isArray(entries?.primary)?entries.primary:noSections;
}
export function setCircuitSections(editor:RouteEditor,doc:RouteDocument,sections:readonly CircuitSection[]){
 editor.execute({type:'route.extension.set',pluginId:'retki.circuitSections',value:{...(doc.extensions?.['retki.circuitSections']||{}),[doc.activeVariantId||'primary']:sections}});
}
const plans=new WeakMap<object,{sections:readonly CircuitSection[];laps:number;plan:ReturnType<typeof routeTraversal>}>();
export function circuitPlan(doc:RouteDocument){
 const sections=circuitSections(doc),laps=activeCircuitLaps(doc),cached=plans.get(doc.segments);
 if(cached?.sections===sections&&cached.laps===laps)return cached.plan;
 const repeats=sections.map(section=>{
  const startOffset=routeAnchorOffset(doc,section.start),endOffset=routeAnchorOffset(doc,section.end);
  if(startOffset===undefined||endOffset===undefined)throw new Error(`Reselect or remove “${section.name||'Circuit'}”: its route points have changed.`);
  return {startOffset,endOffset,laps:section.laps};
 });
 const plan=routeTraversal(routeTraversalPoints(doc),repeats,laps);plans.set(doc.segments,{sections,laps,plan});return plan;
}
export function circuitRepeatOptions(doc:RouteDocument){
 circuitPlan(doc);
 return {laps:activeCircuitLaps(doc),repeats:circuitSections(doc).map(section=>({startOffset:routeAnchorOffset(doc,section.start)!,endOffset:routeAnchorOffset(doc,section.end)!,laps:section.laps}))};
}
export function circuitIssue(doc:RouteDocument){try{if(doc.segments.length)circuitPlan(doc);return '';}catch(e){return (e as Error).message;}}
export function circuitTotals(doc:RouteDocument){
 const laps=activeCircuitLaps(doc);
 try{if(doc.segments.length){const plan=circuitPlan(doc);return {laps,distance:plan.distanceMeters,gain:plan.gainMeters};}}catch{/* Invalid ranges stay visible for repair and block saving/export. */}
 return {laps,distance:routeDistanceMeters(doc),gain:routeElevationMetrics(doc)?.gainMeters};
}

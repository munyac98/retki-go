import {routeDistanceMeters,routeOffsetAnchor,type RouteDocument,type RouteSpanFact} from '@the-mapper/engine';
const geometryKeys=new WeakMap<object,string>();
export function geometryKey(doc:RouteDocument){const cached=geometryKeys.get(doc.segments);if(cached)return cached;let a=2166136261,b=5381,n=0;for(const [i,s]of doc.segments.entries())for(const c of s.geometry.coordinates.slice(i?1:0)){const text=`${c.longitude.toFixed(6)},${c.latitude.toFixed(6)};`;for(const char of text){a=Math.imul(a^char.charCodeAt(0),16777619);b=Math.imul(b,33)^char.charCodeAt(0);}n++;}const key=`${a>>>0}-${b>>>0}-${n}`;geometryKeys.set(doc.segments,key);return key;}

export function surfaceReport(doc:RouteDocument):any {const reports=doc.extensions?.['retki.surfaces'] as any;const entry=reports?.[doc.activeVariantId || 'primary'] || reports?.primary;return entry?.geometry===geometryKey(doc)?entry.report:undefined;}
export function reportFacts(doc:RouteDocument,report:any){
 if(!Array.isArray(report?.segments) || !report.segments.length || !Number.isFinite(report.totalMeters) || !(report.totalMeters>0) || !(routeDistanceMeters(doc)>0))return undefined;
 let meters=0;
 return report.segments.flatMap((segment:any,i:number)=>{
  const start=routeOffsetAnchor(doc,Math.min(1,meters/report.totalMeters));
  meters+=segment.lengthMeters;
  const end=routeOffsetAnchor(doc,Math.min(1,meters/report.totalMeters));
  return start&&end?[{id:`surface-${i}`,kind:'span' as const,category:'surface',value:segment.kind,start,end}]:[];
 });
}
export function savedSurfaceFacts(doc:RouteDocument){return reportFacts(doc,surfaceReport(doc));}

export function isUnpavedSurfaceFact(fact: RouteSpanFact) {
  return fact.data?.unpaved === true
    || ["compacted", "dirt", "gravel", "path", "impassable", "unpaved"].includes(String(fact.value));
}

export function surfaceLabel(value: string) {
  return value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

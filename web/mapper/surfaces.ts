import {coordinate,nearestRouteAnchor,type RouteDocument,type RouteSpanFact} from '@the-mapper/engine';
const geometryKeys=new WeakMap<object,string>();
export function geometryKey(doc:RouteDocument){const cached=geometryKeys.get(doc.segments);if(cached)return cached;let a=2166136261,b=5381,n=0;for(const [i,s]of doc.segments.entries())for(const c of s.geometry.coordinates.slice(i?1:0)){const text=`${c.longitude.toFixed(6)},${c.latitude.toFixed(6)};`;for(const char of text){a=Math.imul(a^char.charCodeAt(0),16777619);b=Math.imul(b,33)^char.charCodeAt(0);}n++;}const key=`${a>>>0}-${b>>>0}-${n}`;geometryKeys.set(doc.segments,key);return key;}

export function surfaceReport(doc:RouteDocument):any {const reports=doc.extensions?.['retki.surfaces'] as any;const entry=reports?.[doc.activeVariantId || 'primary'] || reports?.primary;return entry?.geometry===geometryKey(doc)?entry.report:undefined;}
export function reportFacts(doc:RouteDocument,report:any){return report?.segments?.flatMap((s:any,i:number)=>{const first=s.geometry[0],last=s.geometry.at(-1);const start=nearestRouteAnchor(doc,coordinate(first[0],first[1])),end=nearestRouteAnchor(doc,coordinate(last[0],last[1]));return start&&end?[{id:`surface-${i}`,kind:'span' as const,category:'surface',value:s.kind,start,end}]:[];});}
export function savedSurfaceFacts(doc:RouteDocument){return reportFacts(doc,surfaceReport(doc));}

export function isUnpavedSurfaceFact(fact: RouteSpanFact) {
  return fact.data?.unpaved === true
    || ["compacted", "dirt", "gravel", "path", "impassable", "unpaved"].includes(String(fact.value));
}

export function surfaceLabel(value: string) {
  return value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

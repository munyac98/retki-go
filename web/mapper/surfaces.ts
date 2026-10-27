import {surfaceCategory} from './visuals/surface-summary';
export {surfaceCategory} from './visuals/surface-summary';
import type {SurfaceReport,StoredSurfaceReport,SurfaceSegment} from './surface-types';
import {coordinateDistanceMeters,routeDistanceMeters,routeOffsetAnchor,type RouteDocument,type RouteSpanFact} from '@the-mapper/engine';
const geometryKeys=new WeakMap<object,string>();
export function geometryKey(doc:RouteDocument){const cached=geometryKeys.get(doc.segments);if(cached)return cached;let a=2166136261,b=5381,n=0;for(const [i,s]of doc.segments.entries())for(const c of s.geometry.coordinates.slice(i?1:0)){const text=`${c.longitude.toFixed(6)},${c.latitude.toFixed(6)};`;for(const char of text){a=Math.imul(a^char.charCodeAt(0),16777619);b=Math.imul(b,33)^char.charCodeAt(0);}n++;}const key=`${a>>>0}-${b>>>0}-${n}`;geometryKeys.set(doc.segments,key);return key;}

export function surfaceReport(doc:RouteDocument):SurfaceReport|undefined {const reports=doc.extensions?.['retki.surfaces'] as unknown as Record<string,StoredSurfaceReport>|undefined;const entry=reports?.[doc.activeVariantId || 'primary'] || reports?.primary;return entry?.geometry===geometryKey(doc)?entry.report:undefined;}
export function reportFacts(doc:RouteDocument,report:SurfaceReport|undefined){
 if(!Array.isArray(report?.segments) || !report.segments.length || !Number.isFinite(report.totalMeters) || !(report.totalMeters>0) || !(routeDistanceMeters(doc)>0))return undefined;
 const spans:{kind:string;lengthMeters:number}[]=[];
 for(const segment of report.segments){
  const kind=surfaceCategory(segment.kind).key,last=spans.at(-1);
  if(last?.kind===kind)last.lengthMeters+=segment.lengthMeters;
  else spans.push({kind,lengthMeters:segment.lengthMeters});
 }
 let meters=0;
 return spans.flatMap((segment,i)=>{
  const start=routeOffsetAnchor(doc,Math.min(1,meters/report.totalMeters));
  meters+=segment.lengthMeters;
  const end=routeOffsetAnchor(doc,Math.min(1,meters/report.totalMeters));
  return start&&end?[{id:`surface-${i}`,kind:'span' as const,category:'surface',value:segment.kind,start,end}]:[];
 });
}
export function savedSurfaceFacts(doc:RouteDocument){const report=surfaceReport(doc);if(report)rememberSurfaceReport(report);return reportFacts(doc,report);}

// Private, bounded, browser-local evidence keyed by exact shape edges. Retain
// unchanged roads while editing; never paint a newly shaped leg using old offsets.
type SurfaceEvidence={kind:string;checkedAt:string};
const routedEdges=new Map<string,SurfaceEvidence>();
const rememberedReports=new Set<string>();
const routedReports=new WeakMap<object,{revision:number;value:ReturnType<typeof buildRoutedSurfaceReport>}>();
let evidenceRevision=0;
const surfaceKinds=new Set(['paved','rough','gravel','compacted','dirt','unpaved','unknown']);
function coordinateKey(c:{longitude:number;latitude:number}){return `${c.longitude.toFixed(6)},${c.latitude.toFixed(6)}`;}
function surfaceCoordinate(value:unknown):value is [number,number]{return Array.isArray(value)&&value.length===2&&Number.isFinite(value[0])&&Number.isFinite(value[1])&&Math.abs(value[0])<=180&&Math.abs(value[1])<=90;}
export function rememberSurfaceReport(report:SurfaceReport|undefined){
 if(report?.provider!=='brouter-osm'||!Array.isArray(report.segments)||report.segments.length>1000||!Number.isFinite(Date.parse(report.checkedAt)))return;
 let count=0;
 for(const segment of report.segments){
  if(!surfaceKinds.has(segment?.kind)||!Array.isArray(segment.geometry)||segment.geometry.length<2)return;
  count+=segment.geometry.length;if(count>12000||!segment.geometry.every(surfaceCoordinate))return;
 }
 const reportKey=`${report.geometryHash}:${report.checkedAt}`;
 if(rememberedReports.has(reportKey))return;
 rememberedReports.add(reportKey);if(rememberedReports.size>64)rememberedReports.delete(rememberedReports.values().next().value!);
 for(const segment of report.segments)for(let i=1;i<segment.geometry.length;i++){
  const a=segment.geometry[i-1],b=segment.geometry[i];
  const p=coordinateKey({longitude:a[0],latitude:a[1]}),q=coordinateKey({longitude:b[0],latitude:b[1]});
  for(const key of [`${p}:${q}`,`${q}:${p}`]){
   const previous=routedEdges.get(key);
   if(segment.kind==='unknown'&&previous?.kind!=='unknown'&&previous&&Date.parse(previous.checkedAt)>Date.now()-86400000)continue;
   routedEdges.delete(key);routedEdges.set(key,{kind:segment.kind,checkedAt:report.checkedAt});
   if(routedEdges.size>40000)routedEdges.delete(routedEdges.keys().next().value!);
  }
 }
 evidenceRevision++;
}
function buildRoutedSurfaceReport(doc:RouteDocument){
 const coordinates=doc.segments.flatMap((segment,i)=>segment.geometry.coordinates.slice(i?1:0));
 if(coordinates.length<2||!routedEdges.size)return undefined;
 const segments:SurfaceSegment[]=[],totals:Record<string,number>={};let totalMeters=0,matched=0,complete=true,checkedAt=new Date().toISOString();
 for(let i=1;i<coordinates.length;i++){
  const a=coordinates[i-1],b=coordinates[i],length=coordinateDistanceMeters(a,b);if(length<=0)continue;
  const evidence=routedEdges.get(`${coordinateKey(a)}:${coordinateKey(b)}`);
  const fresh=evidence&&Date.parse(evidence.checkedAt)>Date.now()-86400000;
  const kind=fresh?evidence.kind:'unknown';
  if(fresh){matched++;if(evidence.checkedAt<checkedAt)checkedAt=evidence.checkedAt;}else complete=false;
  totalMeters+=length;totals[kind]=(totals[kind]||0)+length;
  const last=segments.at(-1),end:[number,number]=[b.longitude,b.latitude];
  if(last?.kind===kind){last.lengthMeters+=length;last.geometry.push(end);}
  else segments.push({kind,lengthMeters:length,geometry:[[a.longitude,a.latitude],end]});
 }
 return matched?{complete,report:{provider:'brouter-osm',geometryHash:'',checkedAt,totalMeters,totals,segments}}:undefined;
}
export function routedSurfaceReport(doc:RouteDocument){
 const saved=surfaceReport(doc);if(saved)rememberSurfaceReport(saved);
 const cached=routedReports.get(doc.segments);
 if(cached?.revision===evidenceRevision)return cached.value;
 const value=buildRoutedSurfaceReport(doc);routedReports.set(doc.segments,{revision:evidenceRevision,value});return value;
}
export function routedSurfaceFacts(doc:RouteDocument){const result=routedSurfaceReport(doc);return result&&reportFacts(doc,result.report);}
export async function hashedSurfaceReport(doc:RouteDocument,report:SurfaceReport){
 const text=doc.segments.flatMap((segment,i)=>segment.geometry.coordinates.slice(i?1:0)).map(c=>`${coordinateKey(c)};`).join('');
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return {...report,geometryHash:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
}

export function isUnpavedSurfaceFact(fact: RouteSpanFact) {
  return fact.data?.unpaved === true
    || surfaceCategory(String(fact.value)).key === 'unpaved';
}

export function surfaceLabel(value: string) {
  return surfaceCategory(value).label;
}

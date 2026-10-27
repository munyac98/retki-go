import { RouteEditor, routeAnchorOffset, routeDistanceMeters, type RouteDocument } from '@the-mapper/engine';
import {activeCircuitLaps,circuitRepeatOptions,circuitSections} from './circuit';
import {flattened,point} from './route-document';
import {surfaceReport} from './surfaces';

function legacySnapshot(doc:RouteDocument,currentRideType:(doc:RouteDocument)=>string){
 const repeatOptions=circuitRepeatOptions(doc),circuits=circuitSections(doc).map((section,i)=>({id:section.id,name:section.name,...repeatOptions.repeats[i]}));
 const points=flattened(doc);const distance=routeDistanceMeters(doc);
 const style=doc.style;const direction=style.direction;
 const guides=doc.annotationTypes.map(t=>({id:t.id,label:t.label.slice(0,32),color:t.color}));
 const sections=doc.sections.flatMap(s=>{const startM=(routeAnchorOffset(doc,s.start) || 0)*distance,endM=(routeAnchorOffset(doc,s.end) || 0)*distance;return endM>startM?[{id:s.id,guideId:s.annotationTypeId || 'custom',label:(s.name || '').slice(0,80),startM,endM}]:[];});
 const markers=doc.markers.map(m=>({id:m.id,type:m.kind==='water'?'WATER':m.kind==='hazard'?'CAUTION':'REGROUP',label:(m.label || '').slice(0,80),distanceM:(routeAnchorOffset(doc,m.anchor) || 0)*distance}));
 return {points,waypoints:doc.waypoints.map(w=>point(w.coordinate)),rideType:currentRideType(doc),annotations:{version:2,laps:activeCircuitLaps(doc),circuits,guides,sections,markers,...(surfaceReport(doc)?{surface:surfaceReport(doc)}:{}),appearance:{color:style.color || '#2563eb',width:Math.max(3,Math.min(9,Math.round(style.width || 6))),directionIcon:direction?.enabled===false?'none':['arrow','chevron','triangle'].includes(direction?.icon || '')?direction!.icon:'arrow',pattern:style.dash?.length?'dashed':'solid',gradient:'none'}}};
}
export function encodeRoutePayload(document:RouteDocument, currentRideType:(doc:RouteDocument)=>string){
const clone=new RouteEditor(document);const entries=document.variants || [];
 const variants=entries.length?entries.map(v=>{clone.execute({type:'variant.select',variantId:v.id},{history:'ignore'});const d=clone.document;return {id:v.id,name:v.name.slice(0,100),sourceVariantId:v.sourceVariantId,path:legacySnapshot(d,currentRideType)};}):[{id:'primary',name:document.name,path:legacySnapshot(document,currentRideType)}];
 for(const v of variants){if(v.path.points.length<2 || v.path.waypoints.length<2 || v.path.waypoints.length>50)throw new Error('Complete each route variant before saving.');}
 return {name:document.name.trim(),...variants[0].path,variants:{version:1,activeVariantId:document.activeVariantId || 'primary',variants,mapperDocument:document}};
}

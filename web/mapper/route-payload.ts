import {RouteEditor,type RouteDocument} from '@the-mapper/engine';
import {compactRouteDocument} from './route-document';
import {circuitRepeatOptions} from './circuit';

/** The server derives metadata and export geometry from this canonical document. */
export function encodeRoutePayload(document:RouteDocument,currentRideType:(doc:RouteDocument)=>string){
 const check=(doc:RouteDocument)=>{
  if(!doc.segments.length||doc.waypoints.length<2||doc.waypoints.length>50)throw new Error('Complete each route variant before saving.');
  circuitRepeatOptions(doc);
 };
 check(document);
 if(document.variants?.length){
  const view=new RouteEditor(document);
  for(const variant of document.variants){view.execute({type:'variant.select',variantId:variant.id},{history:'ignore'});check(view.document);}
 }
 return {document:compactRouteDocument(document),rideType:currentRideType(document)};
}

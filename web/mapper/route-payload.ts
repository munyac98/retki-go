import {RouteEditor,type RouteDocument} from '@the-mapper/engine';
import {compactRouteDocument} from './route-document';
import {circuitRepeatOptions} from './circuit';
import {routeNameError} from './route-name';

/** The server derives metadata and export geometry from this canonical document. */
export function encodeRoutePayload(document:RouteDocument,currentRideType:(doc:RouteDocument)=>string){
 const nameError=routeNameError(document.name);
 if(nameError)throw new Error(nameError);
 const check=(doc:RouteDocument,name:string)=>{
  if(!doc.segments.length||doc.waypoints.length<2)throw new Error(`“${name}” needs a route with at least two waypoints before saving.`);
  if(doc.waypoints.length>600)throw new Error(`“${name}” has ${doc.waypoints.length} waypoints. The save limit is 600 per variant.`);
  circuitRepeatOptions(doc);
 };
 check(document,document.variants?.find(variant=>variant.id===document.activeVariantId)?.name||document.name);
 if(document.variants?.length){
  const view=new RouteEditor(document);
  for(const variant of document.variants){view.execute({type:'variant.select',variantId:variant.id},{history:'ignore'});check(view.document,variant.name);}
 }
 return {document:compactRouteDocument(document),rideType:currentRideType(document)};
}

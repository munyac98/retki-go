import {coordinate,type RouteEditor,type RouteDocument,type RoutingProvider,type GeocodingProvider,type RouteEnrichmentProvider} from '@the-mapper/engine';
import {fromGeometry,flattened,point} from './route-document';
import {trackRouting} from './routing-activity';
import {geometryKey,rememberSurfaceReport,routedSurfaceReport,hashedSurfaceReport,reportFacts} from './surfaces';

export function createRouteProviders({editor,mapboxToken,geocodingPermanent=false,snapUrl,library,surfaceAnalysisAvailable,currentRideType}:Readonly<{
 editor:RouteEditor;mapboxToken:string;geocodingPermanent?:boolean;snapUrl:string;library:string;surfaceAnalysisAvailable:boolean;currentRideType:(document?:RouteDocument)=>string;
}>) {
const geocoder: GeocodingProvider|undefined = mapboxToken && geocodingPermanent ? { id:'mapbox',async search(request,context){
 const params=new URLSearchParams({q:request.query,limit:String(Math.min(request.limit || 5,5)),permanent:'true',access_token:mapboxToken});
 const response=await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`,{signal:context?.signal,cache:'no-store'});
 if(!response.ok) throw new Error('Place search is unavailable. Try again.');
 const data=await response.json();return (Array.isArray(data.features)?data.features:[]).slice(0,5).flatMap((feature:any)=>{
 const coords=feature.geometry?.coordinates,label=feature.properties?.full_address || feature.properties?.name;
 if(!Array.isArray(coords)||!Number.isFinite(coords[0])||!Number.isFinite(coords[1])||Math.abs(coords[0])>180||Math.abs(coords[1])>90||typeof label!=='string')return [];
 return [{id:String(feature.id||label),label,coordinate:coordinate(coords[0],coords[1])}];
});
} } : undefined;
const createRoutingProvider = (document?:RouteDocument): RoutingProvider => ({ get id(){return `retki-${currentRideType(document)}`;},capabilities:{maximumWaypoints:50,elevation:true,alternatives:false},async route(request,context){
 if(request.waypoints.length>50) throw new Error('A route can contain up to 50 stops.');
 const {response,result}=await trackRouting((async()=>{
  const response=await fetch(snapUrl,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:request.waypoints.map(c=>point(c)),rideType:currentRideType(document)})});
  return {response,result:await response.json()};
 })());if(!response.ok) throw new Error(result.error || 'A cycling route could not be found.');
 rememberSurfaceReport(result.surface);
 const points=result.points.map((p:any)=>({coordinate:coordinate(p.lng,p.lat),elevation:p.elevation}));
 // The planner requests individual legs; retain the route shape and its elevations.
 const geometry={type:'LineString' as const,coordinates:points.map((p:any)=>p.coordinate)};
 const elevations=points.every((p:any)=>Number.isFinite(p.elevation))?points.map((p:any)=>p.elevation):undefined;
 const leg={geometry,distanceMeters:result.distanceMeters,...(elevations?{elevations}:{})};
 const split=fromGeometry({Geometry:result.points.map((p:any)=>[p.lng,p.lat,p.elevation]),Waypoints:request.waypoints.map(c=>point(c))},'routed');
 const legs=split.segments.map(s=>({geometry:s.geometry,distanceMeters:s.distanceMeters,elevations:s.elevations}));
 return {routes:[{...leg,legs}]};
} });

const createEnrichmentProvider = (): RouteEnrichmentProvider => ({id:'retki',async enrich(document,context){
 if(!surfaceAnalysisAvailable)throw new Error('Surface detection is not enabled yet.');
 const native=routedSurfaceReport(document);
 let result:any;
 if(native?.complete)result=await hashedSurfaceReport(document,native.report);
 else{
  const response=await fetch(`${library}/surface`,{method:'POST',headers:{'Content-Type':'application/json'},signal:context?.signal,body:JSON.stringify({points:flattened(document)})});
  result=await response.json();if(!response.ok)throw new Error(result.error || 'Surface analysis is unavailable.');
 }
 rememberSurfaceReport(result);
 if(!context?.signal?.aborted && geometryKey(editor.document)===geometryKey(document) && editor.document.activeVariantId===document.activeVariantId)editor.execute({type:'route.extension.set',pluginId:'retki.surfaces',value:{...(editor.document.extensions?.['retki.surfaces'] || {}),[document.activeVariantId || 'primary']:{geometry:geometryKey(document),report:result}}},{history:'ignore'});
 return {facts:reportFacts(document,result) || []};
} });
return {geocoder,createRoutingProvider,createEnrichmentProvider};
}

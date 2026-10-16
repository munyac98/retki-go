import '../../internal/web/assets/route-visuals.js';
import {RouteEditor, routeElevationMetrics} from '@the-mapper/engine';
import {MapboxRenderer} from '@the-mapper/mapbox';
import {MapGlContributionRegistry} from '@the-mapper/map-gl';
import {markerKinds} from './upstream/editor/marker-kinds';
const container=document.getElementById('public-route-map');
const payload=document.getElementById('public-route');
if(container&&payload){
 const route=JSON.parse(payload.textContent!);const raw=route.Variants?.mapperDocument;
 if(raw){
  const editor=new RouteEditor(raw);const selected=route.VariantID || raw.variants?.[0]?.id;
  if(selected && raw.variants?.some((v:any)=>v.id===selected))editor.execute({type:'variant.select',variantId:selected},{history:'ignore'});
  const doc={...editor.document,geometryLocked:true};
  const contributions=new MapGlContributionRegistry();let map:any=null,hover:any=null;
  contributions.register({id:'retki-public',mount(ctx){map=ctx.map;map.scrollZoom.disable();if(route.Annotations?.surface)(window as any).RetkiRouteVisuals.renderRouteSurfaces(map,route.Annotations,"retki-public",document.getElementById("public-route-surface-summary"));return {destroy(){hover?.remove();}};}});
  const renderer=new MapboxRenderer({decorativePatterns:false,waypointStyle:{endpointRadius:8,viaRadius:2.5,startColor:"#285b4d",finishColor:"#285b4d",loopColor:"#285b4d"},accessToken:container.dataset.mapboxToken!,style:'mapbox://styles/mapbox/outdoors-v12',markerKinds,contributions});
  const session=renderer.mount(container,doc);session.setWaypointVisibility?.(true);session.fitToRoute();
  session.subscribe(event=>{if(event.type!=='target.activate'||event.target.kind!=='marker'||!map)return;const marker=doc.markers.find(m=>m.id===event.target.markerId);if(!marker)return;const el=document.createElement('div');const title=document.createElement('strong');title.textContent=marker.label || markerKinds.values().find(k=>k.id===marker.kind)?.label || 'Route stop';el.append(title);for(const [key,value]of Object.entries(marker.data || {})){const p=document.createElement('p');p.textContent=`${key}: ${String(value)}`;el.append(p);}new(window as any).mapboxgl.Popup().setLngLat([event.coordinate.longitude,event.coordinate.latitude]).setDOMContent(el).addTo(map);});
  const points=doc.segments.flatMap((s,i)=>s.geometry.coordinates.slice(i?1:0).map((c,j)=>({lng:c.longitude,lat:c.latitude,elevation:s.elevations?.[j+(i?1:0)]})));
  const profile=document.getElementById('public-route-elevation-profile');if(profile)(window as any).RetkiRouteVisuals.renderElevationProfile(profile,points,!!routeElevationMetrics(doc),(p:any)=>{if(!p){hover?.remove();hover=null;return;}if(!map)return;if(!hover){const el=document.createElement('span');el.className='route-profile-marker';hover=new(window as any).mapboxgl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(map);}else hover.setLngLat([p.lng,p.lat]);});
 }
}

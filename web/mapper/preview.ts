import '../../internal/web/assets/route-visuals.js';
import {RouteEditor, routeElevationMetrics} from '@the-mapper/engine';
import {MapboxRenderer} from '@the-mapper/mapbox';
import {MapGlContributionRegistry} from '@the-mapper/map-gl';
import {markerKinds} from './upstream/editor/marker-kinds';
import {surfaceReport} from './surfaces';
import {bindProfileHover} from './profile-hover';

const container=document.getElementById('public-route-map');
const payload=document.getElementById('public-route');
if(container&&payload){
 const route=JSON.parse(payload.textContent!);
 const raw=route.Variants?.mapperDocument;
 if(raw){
  const editor=new RouteEditor(raw);
  const variants=route.Variants.variants;
  const selected=route.VariantID || raw.variants?.[0]?.id;
  if(selected && raw.variants?.some((v:any)=>v.id===selected))editor.execute({type:'variant.select',variantId:selected},{history:'ignore'});
  let doc={...editor.document,geometryLocked:true};
  const contributions=new MapGlContributionRegistry();
  let map:any=null,hover:any=null,popup:any=null,profileControls:any=null;
  const visuals=(window as any).RetkiRouteVisuals;
  const renderSurfaces=()=>{
   if(!map)return;
   const meta=variants.find((v:any)=>v.id===doc.activeVariantId);
   const report=surfaceReport(doc) || meta?.path?.annotations?.surface;
   const summary=document.getElementById('public-route-surface-summary');
   visuals.renderRouteSurfaces(map,{surface:report},'retki-public',summary);
   if(summary)summary.hidden=!report;
  };
  contributions.register({id:'retki-public',mount(ctx){
   map=ctx.map;map.scrollZoom.disable();renderSurfaces();
   const unbindHover=bindProfileHover(map,()=>doc,()=>profileControls);
   return {setDocument(){renderSurfaces();},destroy(){unbindHover();hover?.remove();popup?.remove();}};
  }});
  const renderer=new MapboxRenderer({decorativePatterns:false,waypointStyle:{endpointRadius:8,viaRadius:2.5,startColor:'#285b4d',finishColor:'#285b4d',loopColor:'#285b4d'},accessToken:container.dataset.mapboxToken!,style:'mapbox://styles/mapbox/outdoors-v12',markerKinds,contributions});
  const session=renderer.mount(container,doc);
  session.setWaypointVisibility?.(true);session.fitToRoute();
  session.subscribe(event=>{
   if(event.type!=='target.activate'||event.target.kind!=='marker'||!map)return;
   const marker=doc.markers.find(m=>m.id===event.target.markerId);if(!marker)return;
   const el=document.createElement('div');const title=document.createElement('strong');
   title.textContent=marker.label || markerKinds.values().find(k=>k.id===marker.kind)?.label || 'Route stop';el.append(title);
   for(const [key,value]of Object.entries(marker.data || {})){const p=document.createElement('p');p.textContent=`${key}: ${String(value)}`;el.append(p);}
   popup?.remove();popup=new(window as any).mapboxgl.Popup().setLngLat([event.coordinate.longitude,event.coordinate.latitude]).setDOMContent(el).addTo(map);
  });
  const renderProfile=()=>{
   hover?.remove();hover=null;
   const points=doc.segments.flatMap((s,i)=>s.geometry.coordinates.slice(i?1:0).map((c,j)=>({lng:c.longitude,lat:c.latitude,elevation:s.elevations?.[j+(i?1:0)]})));
   const profile=document.getElementById('public-route-elevation-profile');
   if(profile)profileControls=visuals.renderElevationProfile(profile,points,!!routeElevationMetrics(doc),(p:any)=>{
    if(!p){hover?.remove();hover=null;return;}if(!map)return;
    if(!hover){const el=document.createElement('span');el.className='route-profile-marker';hover=new(window as any).mapboxgl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(map);}
    else hover.setLngLat([p.lng,p.lat]);
   });
  };
  const links=[...document.querySelectorAll<HTMLAnchorElement>('[data-public-variant]')];
  const update=(id:string)=>{
   const meta=variants.find((v:any)=>v.id===id);if(!meta || !raw.variants.some((v:any)=>v.id===id))return false;
   editor.execute({type:'variant.select',variantId:id},{history:'ignore'});
   doc={...editor.document,geometryLocked:true};popup?.remove();
   session.setDocument(doc);session.fitToRoute();renderProfile();
   const distance=`${(meta.distanceMeters/1000).toFixed(1)} km`,climbing=`${meta.elevationGainMeters} m`;
   for(const [selector,text]of [['[data-public-route-name]',meta.name],['[data-public-route-summary]',`${distance} · ${climbing} climbing`],['[data-public-distance]',distance],['[data-public-climbing]',climbing]]){
    const el=document.querySelector(selector);if(el)el.textContent=text;
   }
   for(const link of links)link.setAttribute('aria-current',String(link.dataset.publicVariant===id));
   const gpx=document.querySelector<HTMLAnchorElement>('[data-public-gpx]');
   if(gpx){const url=new URL(gpx.href);url.searchParams.set('variant',id);gpx.href=url.href;}
   return true;
  };
  for(const link of links)link.addEventListener('click',event=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   // Leave native links working when a legacy variant has no mapper graph.
   if(!raw.variants.some((v:any)=>v.id===link.dataset.publicVariant))return;
   event.preventDefault();
   const y=window.scrollY;
   if(update(link.dataset.publicVariant!)){const url=new URL(link.href);const current=new URL(location.href);for(const key of ['dates_after','dates_before'])if(current.searchParams.has(key))url.searchParams.set(key,current.searchParams.get(key)!);url.hash='';history.pushState(null,'',url);window.scrollTo({top:y,behavior:'instant'});}
  });
  window.addEventListener('popstate',()=>{const id=new URL(location.href).searchParams.get('variant') || variants[0].id;if(id!==doc.activeVariantId)update(id);});
  renderProfile();
 }
}

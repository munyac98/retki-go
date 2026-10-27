import {nearestRouteDistance} from './visuals/geometry';
import type {ProfileControls as SharedProfileControls} from './visuals/types';
import {lineDistanceMeters,type RouteDocument} from '@the-mapper/engine';

type ProfileControls=Pick<SharedProfileControls,'focusDistance'|'clearHover'>;
// Resolve only the hit-tested active leg, at most once per animation frame.
// This avoids scanning the entire route on every raw mouse event.
export function bindProfileHover(map:any,getDocument:()=>RouteDocument,getControls:()=>ProfileControls|null){
  let frame=0,pending:any=null,ownsCursor=false,lastSegments:RouteDocument['segments']|null=null;
  const legs=new Map<string,{offset:number;points:{lng:number;lat:number}[]}>();
  const clear=()=>{
    if(frame)cancelAnimationFrame(frame);frame=0;pending=null;
    if(ownsCursor)getControls()?.clearHover();ownsCursor=false;
  };
  const inspect=()=>{
    frame=0;const event=pending;pending=null;const controls=getControls();
    if(!event||!controls||event.originalEvent?.buttons||map.isMoving()||!map.getLayer('the-mapper-route-hit-area')){clear();return;}
    const target=event.originalEvent?.target;
    if(target instanceof Element&&target.closest('button, a, input, select, textarea, .mapboxgl-ctrl')){clear();return;}
    const feature=map.queryRenderedFeatures(event.point,{layers:['the-mapper-route-hit-area']})[0];
    if(!feature){clear();return;}
    const doc=getDocument();
    if(doc.segments!==lastSegments){
      legs.clear();let offset=0;
      for(const segment of doc.segments){
        // Repeated traversals resolve to the first matching active leg.
        if(!legs.has(segment.id))legs.set(segment.id,{offset,points:segment.geometry.coordinates.map(c=>({lng:c.longitude,lat:c.latitude}))});
        offset+=lineDistanceMeters(segment.geometry);
      }
      lastSegments=doc.segments;
    }
    const leg=legs.get(String(feature.properties?.segmentId));
    if(!leg){clear();return;}
    const distance=leg.offset+nearestRouteDistance(leg.points,{lng:event.lngLat.lng,lat:event.lngLat.lat});
    ownsCursor=controls.focusDistance(distance);
  };
  const move=(event:any)=>{pending=event;if(!frame)frame=requestAnimationFrame(inspect);};
  map.on('mousemove',move);map.on('mouseout',clear);map.on('movestart',clear);
  return()=>{clear();map.off('mousemove',move);map.off('mouseout',clear);map.off('movestart',clear);};
}

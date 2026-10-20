import {coordinateDistanceMeters, type Coordinate} from '@the-mapper/engine';

type Point={lng:number;lat:number;elevation?:number};
// View-only, lazy-loaded by the server flag. No routing calls or duplicated laps.
export function mountRouteFlyover(map:any,getPoints:()=>Point[]){
 const ui=document.createElement('details');ui.className='retki-flyover';
 ui.innerHTML='<summary>3D preview <small>Beta</small></summary><div class="retki-flyover-controls"><p>Fly along one lap. Dragging the map pauses playback.</p><div><button type="button" data-play>Play</button><button type="button" data-restart>Restart</button><button type="button" data-close aria-label="Close 3D preview">×</button></div><label>Progress<input type="range" min="0" max="100" step="0.1" value="0" aria-label="3D preview progress"></label><p role="status"></p></div>';
 for(const type of ['mousedown','mouseup','click','dblclick','touchstart','touchend','wheel','contextmenu'])ui.addEventListener(type,event=>event.stopPropagation());
 map.getContainer().append(ui);
 const play=ui.querySelector<HTMLButtonElement>('[data-play]')!,restart=ui.querySelector<HTMLButtonElement>('[data-restart]')!,close=ui.querySelector<HTMLButtonElement>('[data-close]')!,progress=ui.querySelector<HTMLInputElement>('input')!,status=ui.querySelector<HTMLElement>('[role="status"]')!;
 let points:Point[]=[],distances:number[]=[],total=0,position=0,playing=false,frame=0,lastTime=0,lastPaint=0,lastUI=0,bearing=0,shape='',disposed=false;
 let original:{camera:any;terrain:any}|undefined;
 const coordinate=(p:Point):Coordinate=>({longitude:p.lng,latitude:p.lat});
 function sample(distance:number){
  let lo=0,hi=distances.length-1;
  while(lo<hi){const mid=(lo+hi)>>>1;if(distances[mid]<distance)lo=mid+1;else hi=mid;}
  const left=Math.max(0,lo-1),span=distances[lo]-distances[left],t=span?(distance-distances[left])/span:0;
  return {lng:points[left].lng+(((points[lo].lng-points[left].lng+540)%360)-180)*t,lat:points[left].lat+(points[lo].lat-points[left].lat)*t};
 }
 function pause(){playing=false;cancelAnimationFrame(frame);lastTime=0;play.textContent=position>=1?'Replay':'Play';}
 function restore(){pause();if(original){map.setTerrain(original.terrain && map.getSource(original.terrain.source)?original.terrain:null);map.jumpTo(original.camera);original=undefined;} }
 function capture(){
  if(original)return;
  original={camera:{center:map.getCenter(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),padding:map.getPadding()},terrain:map.getTerrain?.()};
  bearing=map.getBearing();
  if(!map.getSource('retki-terrain-dem'))map.addSource('retki-terrain-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14});
  map.setTerrain({source:'retki-terrain-dem',exaggeration:1});
 }
 function draw(snapBearing=false){
  if(!total)return;
  const current=sample(position*total),behind=sample(Math.max(0,position*total-50)),ahead=sample(Math.min(total,position*total+150));
  const heading=Math.atan2((((ahead.lng-behind.lng+540)%360)-180)*Math.cos(current.lat*Math.PI/180),ahead.lat-behind.lat)*180/Math.PI;
  const delta=((heading-bearing+540)%360)-180;bearing+=snapBearing?delta:delta*.18;
  map.jumpTo({center:[current.lng,current.lat],pitch:60,bearing,zoom:14.5});
 }
 function tick(now:number){
  if(!playing||disposed)return;
  if(now-lastPaint>=33){
   if(lastTime)position=Math.min(1,position+(now-lastTime)/(Math.max(30,Math.min(180,total/1000*3))*1000));
   lastTime=now;lastPaint=now;draw();
   if(now-lastUI>=100||position===1){progress.value=String(position*100);status.textContent=`${(position*total/1000).toFixed(1)} / ${(total/1000).toFixed(1)} km`;lastUI=now;}
   if(position>=1){pause();status.textContent='Preview complete. Replay or close to return to your map.';return;}
  }
  frame=requestAnimationFrame(tick);
 }
 play.onclick=()=>{
  if(playing){pause();return;}
  if(!total)return;
  if(position>=1)position=0;
  capture();playing=true;lastTime=0;lastPaint=0;play.textContent='Pause';draw(true);frame=requestAnimationFrame(tick);
 };
 restart.onclick=()=>{pause();position=0;progress.value='0';if(total){capture();draw(true);}status.textContent='Ready to play.';};
 close.onclick=()=>{ui.open=false;restore();ui.querySelector<HTMLElement>('summary')?.focus();};
 progress.oninput=()=>{pause();position=Number(progress.value)/100;if(total){capture();draw(true);}status.textContent=`${(position*total/1000).toFixed(1)} / ${(total/1000).toFixed(1)} km`;};
 ui.addEventListener('toggle',()=>{if(!ui.open)restore();});
 const interrupt=(event:any)=>{if(event.originalEvent)pause();};
 const hidden=()=>{if(document.hidden)pause();};
 const escape=(event:KeyboardEvent)=>{if(ui.open&&event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();ui.open=false;restore();ui.querySelector<HTMLElement>('summary')?.focus();}};
 const style=()=>{restore();ui.open=false;};
 map.on('movestart',interrupt);map.on('style.load',style);
 document.addEventListener('visibilitychange',hidden);window.addEventListener('keydown',escape);
 function update(){
  const next=getPoints(),nextShape=next.map(p=>`${p.lng},${p.lat}`).join(';');
  if(nextShape===shape)return;
  shape=nextShape;restore();points=next;distances=[];total=0;position=0;progress.value='0';
  for(let i=0;i<points.length;i++){if(i)total+=coordinateDistanceMeters(coordinate(points[i-1]),coordinate(points[i]));distances.push(total);}
  play.disabled=restart.disabled=progress.disabled=points.length<2||total<1;
  status.textContent=total>=1?'View only. Close to restore your map.':'Add a route to preview.';
 }
 update();
 return {update,destroy(){disposed=true;restore();map.off('movestart',interrupt);map.off('style.load',style);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('keydown',escape);ui.remove();}};
}

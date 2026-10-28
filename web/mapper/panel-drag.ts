export const compactMapLayout=()=>window.matchMedia('(max-width:760px), (max-height:500px) and (pointer:coarse)').matches;

/** Move only from a panel header; list scrolling and map gestures stay independent. */
export function bindPanelDrag(panel:HTMLElement,handleSelector:string,bounds:()=>DOMRect){
 let x=0,y=0,drag:{id:number;startX:number;startY:number;x:number;y:number}|undefined;
 const place=(nextX:number,nextY:number)=>{
  const area=bounds(),rect=panel.getBoundingClientRect(),left=rect.left-x,top=rect.top-y;
  x=Math.max(area.left+8-left,Math.min(nextX,Math.max(area.left+8,area.right-rect.width-8)-left));
  y=Math.max(area.top+8-top,Math.min(nextY,Math.max(area.top+8,area.bottom-rect.height-8)-top));
  panel.style.transform=`translate(${x}px,${y}px)`;
 };
 const down=(event:PointerEvent)=>{
  const target=event.target as Element;
  if(event.button!==0||!target.closest(handleSelector)||target.closest('button,a,input,select'))return;
  event.preventDefault();event.stopPropagation();drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x,y};panel.setPointerCapture(event.pointerId);
 };
 const move=(event:PointerEvent)=>{if(!drag||event.pointerId!==drag.id)return;event.preventDefault();place(drag.x+event.clientX-drag.startX,drag.y+event.clientY-drag.startY);};
 const end=()=>{drag=undefined;};
 const key=(event:KeyboardEvent)=>{
  if(!(event.target as Element).matches(handleSelector))return;
  const step=event.shiftKey?40:16,delta:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
  if(event.key==='Home'){event.preventDefault();x=0;y=0;panel.style.transform='';return;}
  if(delta[event.key]){event.preventDefault();place(x+delta[event.key][0],y+delta[event.key][1]);}
 };
 const resize=()=>{if(x||y)place(x,y);};
 panel.addEventListener('pointerdown',down);panel.addEventListener('pointermove',move);panel.addEventListener('pointerup',end);panel.addEventListener('pointercancel',end);panel.addEventListener('keydown',key);window.addEventListener('resize',resize);
 return ()=>{panel.removeEventListener('pointerdown',down);panel.removeEventListener('pointermove',move);panel.removeEventListener('pointerup',end);panel.removeEventListener('pointercancel',end);panel.removeEventListener('keydown',key);window.removeEventListener('resize',resize);};
}

import type {PlannedStop} from './planned-stops';
const km=(meters:number)=>`${(meters/1000).toFixed(1)} km`;
/** Only creator-added places/notes are listed; searching never publishes results. */
export function renderPublicStops(container:HTMLElement,stops:readonly PlannedStop[],onSelect:(stop:PlannedStop)=>void){
 container.replaceChildren();container.hidden=stops.length===0;
 if(!stops.length)return;
 const title=document.createElement('h2');title.textContent='Stops along the route';
 const count=document.createElement('span');count.textContent=String(stops.length);title.append(count);
 const list=document.createElement('ol');
 for(const stop of stops){
  const row=document.createElement('li'),button=document.createElement('button');button.type='button';
  button.setAttribute('aria-label',`Show ${stop.name} at ${km(stop.distanceM)} on the map`);
  const distance=document.createElement('span');distance.className='public-route-stop__distance';distance.textContent=km(stop.distanceM);
  const label=document.createElement('span');label.className='public-route-stop__label';
  const name=document.createElement('strong');name.textContent=stop.name;
  const detail=document.createElement('small');detail.textContent=stop.address?`${stop.kindLabel} · ${stop.address}`:stop.kindLabel;
  label.append(name,detail);
  const arrow=document.createElement('span');arrow.className='public-route-stop__arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';
  button.append(distance,label,arrow);button.addEventListener('click',()=>onSelect(stop));row.append(button);list.append(row);
 }
 container.append(title,list);
 if(stops.some(stop=>stop.source==='osm')){
  const credit=document.createElement('p');credit.className='public-route-stops__attribution';
  const link=document.createElement('a');link.href='https://www.openstreetmap.org/copyright';link.textContent='© OpenStreetMap contributors';
  credit.append(link);container.append(credit);
 }
}
export function publicStopPopup(stop:PlannedStop):HTMLElement{
 const content=document.createElement('div');content.className='retki-stop-popup';
 const category=document.createElement('span');category.className='retki-stop-popup__category';category.textContent=stop.kindLabel;
 const title=document.createElement('h3');title.className='retki-stop-popup__title';title.textContent=stop.name;
 const distance=document.createElement('p');distance.className='retki-stop-popup__distance';distance.textContent=`${km(stop.distanceM)} along route`;
 content.append(category,title,distance);
 if(stop.address){const address=document.createElement('p');address.className='retki-stop-popup__address';address.textContent=stop.address;content.append(address);}
 if(stop.openingHours.length){
  const hours=document.createElement('details'),summary=document.createElement('summary');hours.className='retki-stop-popup__hours';summary.textContent='Business hours';
  const list=document.createElement('ul');for(const line of stop.openingHours){const item=document.createElement('li');item.textContent=line;list.append(item);}
  const note=document.createElement('p');note.className='retki-stop-popup__hours-note';note.textContent='Local business times. Holiday hours may differ.';
  hours.append(summary,list,note);content.append(hours);
 }
 return content;
}

import {createRoot} from 'react-dom/client';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import type {Map as RaceMap,Marker} from 'mapbox-gl';
import {course,raceTrack,riders,duration,moments,sampleAt} from './durand-data';
import {cursorArtwork} from '../route-cursor';
import {paceTime} from '../pace-comparison';

function Replay({token}:{token:string}){
 const canvas=useRef<HTMLDivElement>(null),map=useRef<RaceMap|null>(null);
 const pins=useRef<{rider:typeof riders[number];marker:Marker;element:HTMLElement}[]>([]);
 const clock=useRef(0);
 const [elapsed,setElapsed]=useState(0),[playing,setPlaying]=useState(false),[rate,setRate]=useState(8),[mapError,setMapError]=useState('');
 const draw=useCallback((seconds:number)=>{
  const positions=riders.map(rider=>({rider,...sampleAt(rider.samples,seconds)}));
  const leader=[...positions].sort((a,b)=>b.meters-a.meters||a.rider.samples.at(-1)!.seconds-b.rider.samples.at(-1)!.seconds)[0].rider.id;
  for(const pin of pins.current){
   const position=positions.find(position=>position.rider.id===pin.rider.id)!;
   const at=raceTrack.at(position.meters);
   pin.marker.setLngLat([at.lng,at.lat]);
   pin.element.classList.toggle('is-leader',pin.rider.id===leader);
  }
 },[]);
 useEffect(()=>{
  let disposed=false;
  void import('mapbox-gl').then(({Map,Marker,NavigationControl})=>{
   if(disposed||!canvas.current)return;
   if(!token){setMapError('A Mapbox token is needed to display the map. The replay controls and standings still work.');return;}
   const instance=new Map({container:canvas.current,accessToken:token,style:'mapbox://styles/mapbox/outdoors-v12',center:[-79.874,43.251],zoom:13.5,attributionControl:true});
   map.current=instance;
   instance.addControl(new NavigationControl({showCompass:false}),'top-right');
   const fit=()=>instance.fitBounds(raceTrack.bounds(0,raceTrack.total),{padding:{top:64,bottom:72,left:52,right:52},duration:0});
   instance.on('resize',fit);
   instance.on('error',()=>setMapError('Some map tiles could not load. Check your connection.'));
   instance.on('load',()=>{
    if(disposed)return;
    setMapError('');
    instance.addSource('demo-course',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:course.map(point=>[point.lng,point.lat])}}});
    instance.addLayer({id:'demo-course-outline',type:'line',source:'demo-course',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':8}});
    instance.addLayer({id:'demo-course-line',type:'line',source:'demo-course',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#285b4d','line-width':4}});
    fit();
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pins.current=riders.map((rider,index)=>{
     const element=document.createElement('div');element.className='durand-rider';element.style.setProperty('--rider-color',rider.color);
     const label=document.createElement('span');label.className='durand-rider__label';label.textContent=rider.name;
     const art=document.createElement('span');art.className='durand-rider__art';art.innerHTML=cursorArtwork(rider.avatar,!reduced);
     element.append(label,art);element.title=rider.name;
     const first=course[0];
     const marker=new Marker({element,offset:[(index%3-1)*12,Math.floor(index/3)*10],anchor:'bottom'}).setLngLat([first.lng,first.lat]).addTo(instance);
     return {rider,marker,element};
    });
    draw(clock.current);
   });
  }).catch(()=>{if(!disposed)setMapError('The map could not load. You can still explore the timeline and standings.');});
  return ()=>{disposed=true;pins.current.forEach(pin=>pin.marker.remove());pins.current=[];map.current?.remove();map.current=null;};
 },[token,draw]);
 useEffect(()=>{
  if(!playing)return;
  let frame=0,previous:number|undefined,lastUI=-Infinity;
  const tick=(now:number)=>{
   if(previous!==undefined)clock.current=Math.min(duration,clock.current+(now-previous)/1000*rate);
   previous=now;draw(clock.current);
   if(now-lastUI>=100||clock.current>=duration){setElapsed(clock.current);lastUI=now;}
   if(clock.current>=duration){setPlaying(false);return;}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
 },[playing,rate,draw]);
 useEffect(()=>{
  const hidden=()=>{if(document.hidden)setPlaying(false);};
  document.addEventListener('visibilitychange',hidden);
  return ()=>document.removeEventListener('visibilitychange',hidden);
 },[]);
 function seek(seconds:number){clock.current=seconds;setElapsed(seconds);draw(seconds);}
 function play(){if(clock.current>=duration)seek(0);setPlaying(value=>!value);}
 const positions=riders.map(rider=>({rider,...sampleAt(rider.samples,elapsed)})).sort((a,b)=>b.meters-a.meters||a.rider.samples.at(-1)!.seconds-b.rider.samples.at(-1)!.seconds);
 const leader=positions[0];
 const moment=[...moments].reverse().find(moment=>moment.seconds<=elapsed)??moments[0];
 const finished=elapsed>=duration;
 return <div className="durand-shell">
  <header className="durand-header"><a href="/" className="durand-brand">Retki<span>/ Durand</span></a><span className="durand-experiment-tag">Replay experiment</span></header>
  <div className="durand-title"><div><h1>A little friendly competition.</h1><p>A shared clock. Real changes of pace. A race you can rewind.</p></div><span className="durand-disclaimer">Simulated riders & timings<br/>Illustrative Hamilton course</span></div>
  <main className="durand-layout">
   <section className="durand-stage" aria-label="Race replay map">
    <div className="durand-map" ref={canvas}/>
    <div className="durand-map-label"><span className="durand-status-dot"/>Hamilton · {(raceTrack.total/1000).toFixed(1)} km<span>Illustrative circuit</span></div>
    {mapError&&<p className="durand-map-error" role="alert">{mapError}</p>}
    <div className="durand-map-clock"><span>{playing?'Replay':'Paused'}</span><strong>{paceTime(elapsed)}</strong></div>
   </section>
   <aside className="durand-standings" aria-label="Live standings">
    <div className="durand-standing-heading"><h2>On the road</h2><span>{riders.length} riders</span></div>
    <div className="durand-columns"><span>Rider</span><span>km/h</span><span>Gap</span></div>
    <ol>{positions.map((position,index)=>{
     const gap=leader.meters-position.meters;
     const done=elapsed>=position.rider.samples.at(-1)!.seconds;
     return <li key={position.rider.id} style={{'--rider-color':position.rider.color} as CSSProperties}>
      <span className="durand-position">{index+1}</span><span className="durand-swatch"/>
      <span className="durand-rider-name">{position.rider.name}<small>{done?`Finished ${paceTime(position.rider.samples.at(-1)!.seconds)}`:index===0?'Leading':gap<8?'In the group':'Chasing'}</small></span>
      <span className="durand-speed">{done?'—':position.speed.toFixed(1)}</span><span className="durand-gap">{done?`+${paceTime(position.rider.samples.at(-1)!.seconds-positions[0].rider.samples.at(-1)!.seconds)}`:index===0?'Lead':gap<8?'Group':`+${Math.round(gap)} m`}</span>
     </li>;
    })}</ol>
    <div className="durand-moment"><span>{finished?'Finish':moment.label}</span><h3>{finished?'Sam takes the sprint.':moment.headline}</h3><p>{finished?'The final order comes from each rider’s finishing timestamp, not their average speed.':moment.detail}</p></div>
    <p className="durand-note">This is synthetic distance-over-time data. No Strava data or real rider results are used. With recordings, these movements would follow the riders’ actual timestamps.</p>
   </aside>
   <section className="durand-timeline" aria-label="Replay controls">
    <div className="durand-playback"><button type="button" className="durand-play" aria-label={playing?'Pause replay':'Play replay'} onClick={play}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">{playing?<path d="M7 5h4v14H7zm6 0h4v14h-4z"/>:<path d="m7 4 14 8-14 8z"/>}</svg></button><button type="button" onClick={()=>{setPlaying(false);seek(0);}}>Restart</button><span className="durand-time">{paceTime(elapsed)} <span>/ {paceTime(duration)}</span></span><label className="durand-rate">Replay speed<select aria-label="Replay speed" value={rate} onChange={event=>setRate(Number(event.target.value))}>{[1,4,8,16,32].map(speed=><option key={speed} value={speed}>{speed}×</option>)}</select></label></div>
    <label className="durand-scrub"><span className="visually-hidden">Race time</span><input aria-label="Race time" type="range" min="0" max={duration} step=".1" value={elapsed} onChange={event=>{setPlaying(false);seek(Number(event.target.value));}}/></label>
    <div className="durand-moments" aria-label="Jump to a race moment">{moments.map(item=><button type="button" key={item.seconds} aria-pressed={item===moment} onClick={()=>{seek(Math.max(0,item.seconds-12));setPlaying(true);}}><span>{paceTime(item.seconds)}</span>{item.label}</button>)}</div>
   </section>
  </main>
  <footer className="durand-footer">Experimental branch · Synthetic replay, not an official Durand event or Strava integration.</footer>
 </div>;
}
const root=document.getElementById('durand-replay');
if(root)createRoot(root).render(<Replay token={root.dataset.mapboxToken??''}/>);

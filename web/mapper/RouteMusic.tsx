import {useEffect,useRef,useState} from 'react';
import {loadYouTubeAPI,youtubeVideoId,type MusicClip,type YouTubePlayer} from './route-music';
function playerError(code:number):string {
 if(code===101||code===150)return 'This video does not allow embedding. Try another YouTube link.';
 if(code===100)return 'This video is unavailable or private. Try another link.';
 return 'YouTube could not play this video. Try another link.';
}
export type MusicControls={play():void;pause():void;restart():void;time():number};
export function RouteMusic({onReady,onPlaying}:{onReady:(controls:MusicControls|null)=>void;onPlaying:(playing:boolean)=>void}){
 const [url,setURL]=useState(''),[start,setStart]=useState('0'),[duration,setDuration]=useState('30');
 const [clip,setClip]=useState<MusicClip|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const container=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!clip||!container.current)return;
  let disposed=false,player:YouTubePlayer|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  const host=document.createElement('div');container.current.replaceChildren(host);
  onReady(null);setLoading(true);setError('');
  const fail=(message:string)=>{if(disposed)return;clearTimeout(timer);onPlaying(false);onReady(null);setLoading(false);setError(message);};
  void loadYouTubeAPI().then(api=>{
   if(disposed)return;
   timer=setTimeout(()=>fail('The video did not become ready. Try another video or load it again.'),15000);
   player=new api.Player(host,{host:'https://www.youtube-nocookie.com',videoId:clip.videoId,
    playerVars:{origin:window.location.origin,playsinline:1,start:clip.start,end:clip.start+clip.duration,enablejsapi:1},
    events:{
     onReady:({target})=>{
      if(disposed)return;clearTimeout(timer);setLoading(false);
      onReady({play:()=>target.playVideo(),pause:()=>target.pauseVideo(),restart:()=>target.seekTo(clip.start,true),time:()=>Math.max(0,target.getCurrentTime()-clip.start)});
     },
     onStateChange:({target,data})=>{
      if(disposed)return;
      if(data===0){onPlaying(false);target.pauseVideo();target.seekTo(clip.start,true);return;}
      if(data===1)setError('');
      onPlaying(data===1);
     },
     onError:({data})=>fail(playerError(data)),
     onAutoplayBlocked:()=>{if(!disposed){onPlaying(false);setError('Press Play in the YouTube player to allow audio.');}},
    },
   });
  }).catch(error=>fail((error as Error).message));
  return ()=>{disposed=true;clearTimeout(timer);onPlaying(false);onReady(null);player?.destroy();};
 },[clip,onReady,onPlaying]);
 return <details className="route-music" onToggle={event=>{if(!event.currentTarget.open){setClip(null);setError('');}}}>
  <summary>Music &amp; camera</summary>
  <p className="control-hint">Load a YouTube clip to add music. This connects to YouTube only when you choose Load clip. Tempo is manual.</p>
  <form onSubmit={event=>{
   event.preventDefault();const videoId=youtubeVideoId(url),seconds=Number(start),length=Number(duration);
   if(!videoId){setError('Enter a valid YouTube video link.');return;}
   if(!start.trim()||!duration.trim()||!Number.isFinite(seconds)||seconds<0||!Number.isInteger(seconds)||!Number.isFinite(length)||length<5||length>120||!Number.isInteger(length)){setError('Use a start time of 0 or more seconds and a clip length of 5–120 seconds.');return;}
   setClip({videoId,start:seconds,duration:length});
  }}>
   <label>YouTube link<input type="url" required value={url} onChange={event=>setURL(event.target.value)} placeholder="https://www.youtube.com/watch?v=…"/></label>
   <div className="route-music__row">
    <label>Start (seconds)<input type="number" min="0" step="1" required value={start} onChange={event=>setStart(event.target.value)}/></label>
    <label>Length (seconds)<input type="number" min="5" max="120" step="1" required value={duration} onChange={event=>setDuration(event.target.value)}/></label>
   </div>
   <button type="submit">{loading?'Reload clip':'Load clip'}</button>
   {clip&&<button type="button" onClick={()=>{setClip(null);setError('');}}>Remove music</button>}
  </form>
  {loading&&<p role="status">Loading YouTube…</p>}
  {error&&<p className="notice is-error" role="alert">{error}</p>}
  <div className="route-music__video" ref={container} hidden={!clip}/>
 </details>;
}

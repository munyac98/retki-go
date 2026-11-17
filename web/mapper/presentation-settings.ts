import type {RouteDocument} from '@the-mapper/engine';
import {cursorChoices,type CursorChoice} from './route-cursor';
import type {CustomCursor} from './custom-cursor';
import type {PlaybackRepeat} from './cursor-playback';
import type {MusicClip} from './route-music';
export const presentationKey='retki.presentation';
export type SavedCustomCursor={image:string;still:string;size:number;offset:number;circle:boolean;flip:boolean};
export type PresentationSettings={version:1;enabled:boolean;repeat:PlaybackRepeat;cursor:CursorChoice;speed:number;bpm:number;intensity:number;beatOffset:number;music:MusicClip|null;custom:SavedCustomCursor|null};
export const defaultPresentation:PresentationSettings={version:1,enabled:false,repeat:'loop',cursor:'dot',speed:4,bpm:128,intensity:.2,beatOffset:0,music:null,custom:null};
function imageData(value:unknown,moving=false):value is string{
 return typeof value==='string'&&value.length<3*1024*1024&&(moving?/^data:image\/(?:png|gif);base64,[A-Za-z0-9+/]+={0,2}$/:/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/).test(value);
}
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
function bounded(value:unknown,min:number,max:number,fallback:number){return typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max?value:fallback;}
export function readPresentation(document:Pick<RouteDocument,'extensions'>):PresentationSettings{
 const raw=document.extensions?.[presentationKey];
 if(!raw||raw.version!==1)return defaultPresentation;
 let custom:SavedCustomCursor|null=null;
 const value=raw.custom;
 if(record(value)&&imageData(value.image,true)&&imageData(value.still))custom={image:value.image,still:value.still,size:bounded(value.size,16,64,28),offset:bounded(value.offset,-32,32,-7),circle:value.circle===true,flip:value.flip===true};
 let cursor:CursorChoice=cursorChoices.find(choice=>choice.id===raw.cursor)?.id??'dot';
 if(raw.cursor==='custom'&&custom)cursor='custom';
 let music:MusicClip|null=null;
 const clip=raw.music;
 if(record(clip)&&typeof clip.videoId==='string'&&/^[\w-]{11}$/.test(clip.videoId)&&typeof clip.start==='number'&&Number.isInteger(clip.start)&&clip.start>=0&&clip.start<=86400&&typeof clip.duration==='number'&&Number.isInteger(clip.duration)&&clip.duration>=5&&clip.duration<=120)music={videoId:clip.videoId,start:clip.start,duration:clip.duration};
 return {version:1,enabled:raw.enabled===true,repeat:raw.repeat==='once'?'once':'loop',cursor,speed:bounded(raw.speed,.5,16,4),bpm:bounded(raw.bpm,40,240,128),intensity:bounded(raw.intensity,0,.6,.2),beatOffset:bounded(raw.beatOffset,0,120,0),music,custom};
}
export function savedCustomCursor(cursor:CustomCursor|null):SavedCustomCursor|null{
 if(!cursor?.imageData||!cursor.stillData)return null;
 return {image:cursor.imageData,still:cursor.stillData,size:cursor.size,offset:cursor.offset,circle:cursor.circle,flip:cursor.flip};
}
export function restoreCustomCursor(saved:SavedCustomCursor|null):CustomCursor|null{
 return saved?{url:saved.image,stillURL:saved.still,imageData:saved.image,stillData:saved.still,size:saved.size,offset:saved.offset,circle:saved.circle,flip:saved.flip}:null;
}
export function presentationAppearance(settings:PresentationSettings){
 return {choice:settings.enabled?settings.cursor:'dot' as CursorChoice,custom:restoreCustomCursor(settings.custom)};
}

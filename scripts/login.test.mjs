import assert from 'node:assert/strict';
import {bindLoginForm} from '../internal/web/assets/login.js';

const keys=['window','document','DOMParser','FormData','fetch'];
const originals=Object.fromEntries(keys.map(key=>[key,globalThis[key]]));
function fixture(fetcher) {
 const error={hidden:true,textContent:'',focus(){this.focused=true;}};
 const button={disabled:false,textContent:'Send code'};
 const code={focus(){this.focused=true;}};
 const card={querySelector:()=>error,replaceWith(node){this.replacement=node;}};
 const verification={querySelector:()=>({})};
 const listeners={},attributes=new Map(),events={};
 const form={email:'rider@example.test',action:'https://retki.test/login',
  querySelector:()=>button,closest:()=>card,
  addEventListener(type,handler){events[type]=handler;},
  setAttribute(key,value){attributes.set(key,value);},removeAttribute(key){attributes.delete(key);},
 };
 globalThis.window={addEventListener(type,handler){listeners[type]=handler;},removeEventListener(type){delete listeners[type];},location:{assign(url){this.destination=url;}}};
 globalThis.document={importNode:node=>node,querySelector:()=>code};
 globalThis.FormData=class {constructor(form){this.rows=[['email',form.email],['next','/routes/new']];} [Symbol.iterator](){return this.rows[Symbol.iterator]();}};
 globalThis.DOMParser=class {parseFromString(html){return {title:'Enter your code · Retki',querySelector(selector){
  if(selector==='.auth-card [role=alert]'&&html.startsWith('error:'))return {textContent:html.slice(6)};
  if(selector==='.auth-card'&&html==='verification')return verification;
  return null;
 }};}};
 globalThis.fetch=fetcher;
 bindLoginForm(form);
 return {form,error,button,code,card,verification,listeners,attributes,submit:()=>events.submit({preventDefault(){}})};
}
try {
 let resolve,calls=0;
 const view=fixture((_url,options)=>{
  calls++;assert.equal(options.body.get('email'),'rider@example.test');assert.equal(options.body.get('next'),'/routes/new');
  return new Promise(done=>{resolve=done;});
 });
 const sending=view.submit();await view.submit();
 assert.equal(calls,1);assert.equal(view.button.disabled,true);assert.equal(view.button.textContent,'Sending…');assert.equal(view.attributes.get('aria-busy'),'true');
 resolve(new Response('error:The sign-in email could not be sent.',{status:503}));await sending;
 assert.equal(view.error.textContent,'The sign-in email could not be sent.');assert.equal(view.error.focused,true);assert.equal(view.button.disabled,false);assert.equal(view.form.email,'rider@example.test');assert.equal(view.card.replacement,undefined);
 globalThis.fetch=async()=>{calls++;return new Response('verification');};await view.submit();
 assert.equal(calls,2);assert.equal(view.card.replacement,view.verification);assert.equal(view.code.focused,true);

 for(const status of [429,503,504]){
  const view=fixture(async()=>new Response('<!DOCTYPE html><title>Platform error</title>',{status}));
  await view.submit();assert.match(view.error.textContent,/temporarily unavailable/);assert.equal(view.error.hidden,false);assert.equal(view.button.textContent,'Try again');assert.equal(view.card.replacement,undefined);
 }
 for(const [error,expected] of [[new TypeError('Failed to fetch'),/Check your connection/],[new DOMException('Timed out','TimeoutError'),/took too long/]]){
  const view=fixture(async()=>{throw error;});await view.submit();assert.match(view.error.textContent,expected);assert.equal(view.button.disabled,false);assert.equal(view.attributes.has('aria-busy'),false);
 }
 const incomplete=fixture(async()=>new Response('<html>Unexpected page</html>'));
 await incomplete.submit();assert.match(incomplete.error.textContent,/incomplete/);assert.equal(incomplete.card.replacement,undefined);
 const navigating=fixture((_url,options)=>new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason))));
 const pending=navigating.submit();navigating.listeners.pagehide();await pending;
 assert.equal(navigating.error.hidden,true);assert.equal(navigating.button.disabled,false);
 const redirect=fixture(async()=>({ok:true,redirected:true,url:'https://retki.test/routes'}));
 await redirect.submit();assert.equal(window.location.destination,'https://retki.test/routes');
 console.log('PASS: email failures preserve the form; duplicate sends are blocked; explicit retry, HTML gateway errors, network/timeout/cancellation, incomplete responses and verification success are handled.');
} finally {
 for(const key of keys){if(originals[key]===undefined)delete globalThis[key];else globalThis[key]=originals[key];}
}

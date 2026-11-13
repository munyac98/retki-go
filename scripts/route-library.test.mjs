import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../internal/web/assets/route-library.js', import.meta.url),'utf8');
const viewKey = 'retki:route-library-view';
const tick = async () => {for (let i=0;i<16;i++) await Promise.resolve();};
function element() {
 return {value:'', hidden:false, max:'500', dataset:{}, listeners:{}, validity:{valid:true},
  addEventListener(type,handler) {this.listeners[type]=handler;},
  setAttribute() {}, contains() {return false;},
 };
}
function mount({href='http://localhost:3001/routes', storage=new Map(), failed=false, storageBlocked=false}={}) {
 const url = new URL(href), form = element();
 form.elements = Object.fromEntries(['q','activity','min_km','max_km','sort'].map(name => [name,{...element(),value:url.searchParams.get(name)||(name==='sort'?'recent':'')}]));
 const controls = new Map();
 form.querySelector = selector => {
  if (!controls.has(selector)) controls.set(selector,element());
  return controls.get(selector);
 };
 const initialError = failed ? element() : null, updateError=element(), retry=element(), library=element();
 updateError.querySelector = () => retry;
 const results=element(), next=element();
 let replaced=0, redirected='', reloads=0;
 results.replaceWith=next.replaceWith=value => {assert.equal(value,next); replaced++;};
 const document = {
  activeElement:null, listeners:{},
  getElementById:id => id==='route-library-search'?form:null,
  querySelector:selector => ({
   '[data-route-initial-error]':initialError, '[data-route-update-error]':updateError,
   '[data-route-loading]':element(), '[data-route-results]':results, '.route-library':library,
  })[selector],
  addEventListener(type,handler) {this.listeners[type]=handler;},
 };
 const location={href:url.href,pathname:url.pathname,origin:url.origin,
  replace(value) {redirected=value;}, reload() {reloads++;},
 };
 const window={document,scrollY:0,scrollTo() {},listeners:{},addEventListener(type,handler) {this.listeners[type]=handler;}};
 const fetches=[];
 runInNewContext(source,{document,window,location,URL,AbortController,setTimeout,clearTimeout,
  localStorage:{getItem:()=>null},
  sessionStorage:{
   getItem(key) {if(storageBlocked) throw Error('Storage blocked'); return storage.get(key)||null;},
   setItem(key,value) {if(storageBlocked) throw Error('Storage blocked'); storage.set(key,value);},
  },
  history:{pushState(_state,_unused,value) {location.href=value.href;}},
  FormData:class {[Symbol.iterator]() {return Object.entries(form.elements).map(([name,input])=>[name,input.value])[Symbol.iterator]();}},
  DOMParser:class {parseFromString() {return {querySelector:()=>next};}},
  fetch:async value=>{fetches.push(value.href); return {ok:true,text:async()=>'<results>'};},
 });
 return {form,window,location,library,retry,initialError,storage,fetches,
  get replaced() {return replaced;},get redirected() {return redirected;},get reloads() {return reloads;},
  async submit() {form.listeners.submit({preventDefault() {}}); await tick();},
 };
}

// The enhancement still starts when the original server request fails.
{
 const page=mount({failed:true});
 assert.equal(typeof page.retry.listeners.click,'function');
 await page.submit();
 assert.equal(page.fetches.length,1,'Same-URL retry must fetch after an initial load failure');
 assert.equal(page.replaced,1);
 assert.equal(page.initialError.hidden,true);
}

const filtered='http://localhost:3001/routes?min_km=27&max_km=236&sort=climbing';
{
 const storage=new Map();
 mount({href:filtered,storage});
 const returned=mount({storage});
 assert.equal(returned.redirected,filtered,'A bare library link restores the last filtered view');
 const explicit='http://localhost:3001/routes?q=coffee&sort=name';
 const direct=mount({href:explicit,storage});
 assert.equal(direct.redirected,'','An explicit URL overrides remembered filters');
 assert.equal(storage.get(viewKey),'/routes?q=coffee&sort=name');
}

// Back restores form fields, sliders, results and the remembered view from its URL.
{
 const page=mount({href:filtered});
 page.form.elements.min_km.value='45'; page.form.elements.max_km.value='400';
 page.form.elements.sort.value='distance';
 await page.submit();
 assert.match(page.location.href,/min_km=45&max_km=400&sort=distance/);
 page.location.href=filtered;
 page.window.listeners.popstate(); await tick();
 assert.equal(page.form.elements.min_km.value,'27');
 assert.equal(page.form.elements.max_km.value,'236');
 assert.equal(page.form.elements.sort.value,'climbing');
 assert.equal(page.fetches.at(-1),filtered);
 assert.equal(page.storage.get(viewKey),'/routes?min_km=27&max_km=236&sort=climbing');
 page.window.listeners.pageshow({persisted:true});
 assert.equal(page.reloads,1); assert.equal(page.location.href,filtered,'Restored-page refresh keeps the query');
 const reset={href:'http://localhost:3001/routes',hasAttribute:name=>name==='data-route-reset'};
 page.library.listeners.click({target:{closest:()=>reset},button:0,preventDefault() {}}); await tick();
 assert.equal(page.form.elements.min_km.value,'0');
 assert.equal(page.form.elements.max_km.value,'');
 assert.equal(page.form.elements.sort.value,'recent');
 assert.equal(page.storage.get(viewKey),'/routes');
 assert.equal(mount({storage:page.storage}).redirected,'','Reset must not resurrect old filters');
}

// Session storage is optional and cannot redirect to another origin or page.
{
 const blocked=mount({href:filtered,storageBlocked:true});
 assert.equal(typeof blocked.form.listeners.submit,'function');
 const foreign=mount({storage:new Map([[viewKey,'https://example.test/routes?sort=name']])});
 assert.equal(foreign.redirected,'');
}
console.log('PASS: library retry, remembered filters, explicit URLs, browser Back, restored-page refresh, Reset and unavailable storage.');

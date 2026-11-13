import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

function element() {
 return {value: '', hidden: false, max: '500', dataset: {}, listeners: {},
  addEventListener(type, handler) {this.listeners[type] = handler;},
  setAttribute() {}, contains() {return false;},
 };
}
const form = element();
form.elements = Object.fromEntries(['q','activity','min_km','max_km','sort'].map(name => [name,element()]));
form.elements.sort.value = 'recent';
const controls = new Map();
form.querySelector = selector => {
 if (!controls.has(selector)) controls.set(selector,element());
 return controls.get(selector);
};
const initialError = element(), updateError = element(), retry = element();
initialError.querySelector = () => null;
updateError.querySelector = () => retry;
const results = element(), next = element();
let replaced = false, fetches = 0;
results.replaceWith = value => {assert.equal(value,next); replaced = true;};
const document = {
 activeElement: null, listeners: {},
 getElementById: id => id === 'route-library-search' ? form : null,
 querySelector: selector => ({
  '.route-library-error': initialError,
  '[data-route-initial-error]': initialError,
  '[data-route-update-error]': updateError,
  '[data-route-loading]': element(),
  '[data-route-results]': results,
  '.route-library': element(),
 })[selector],
 addEventListener(type, handler) {this.listeners[type] = handler;},
};
const location = {href:'http://localhost:3001/routes', pathname:'/routes', origin:'http://localhost:3001'};
const window = {document, scrollY:0, scrollTo() {}, addEventListener() {}};
const source = await readFile(new URL('../internal/web/assets/route-library.js', import.meta.url),'utf8');
runInNewContext(source, {document, window, location, URL, AbortController, setTimeout, clearTimeout,
 localStorage: {getItem:() => null}, history: {pushState() {}},
 FormData: class { [Symbol.iterator]() {return Object.entries(form.elements).map(([name,input]) => [name,input.value])[Symbol.iterator]();} },
 DOMParser: class {parseFromString() {return {querySelector:() => next};}},
 fetch: async () => {fetches++; return {ok:true, text:async () => '<results>'};},
});
assert.equal(typeof retry.listeners.click,'function','Initial failure must not break retry-handler registration');
form.listeners.submit({preventDefault() {}});
for (let i=0;i<12;i++) await Promise.resolve();
assert.equal(fetches,1,'Same-URL retry must fetch when the first page load failed');
assert.equal(replaced,true);
assert.equal(initialError.hidden,true,'A successful retry must clear the original server error');
console.log('PASS: library enhancement initializes after server failure and retries the current URL.');

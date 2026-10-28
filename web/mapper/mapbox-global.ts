// The SDK is loaded once by the page. Types come from the pinned development dependency.
type MapboxSDK = typeof import('mapbox-gl');
declare global { interface Window { mapboxgl?: MapboxSDK } }
// Public pages declare the SDK in their footer. Module evaluation must wait for
// that deferred script rather than depending on network/download ordering.
const sdk = await new Promise<MapboxSDK>((resolve,reject)=>{
 if(window.mapboxgl){resolve(window.mapboxgl);return;}
 const script=document.querySelector<HTMLScriptElement>('script[src^="https://api.mapbox.com/mapbox-gl-js/"]');
 const fail=()=>{const container=document.getElementById('public-route-map') || document.getElementById('route-builder');if(container)container.textContent='The map could not load. Check your connection and try again.';reject(new Error('Mapbox SDK could not load.'));};
 if(!script){fail();return;}
 const timer=setTimeout(fail,15000);
 script.addEventListener('load',()=>{clearTimeout(timer);window.mapboxgl?resolve(window.mapboxgl):fail();},{once:true});
 script.addEventListener('error',()=>{clearTimeout(timer);fail();},{once:true});
});
export const {Map, Marker, Popup, NavigationControl, LngLatBounds} = sdk;

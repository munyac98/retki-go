// Public pages declare the SDK in their footer. Module evaluation must wait for
// that deferred script rather than depending on network/download ordering.
const sdk = await new Promise<any>((resolve,reject)=>{
 if((window as any).mapboxgl){resolve((window as any).mapboxgl);return;}
 const script=document.querySelector<HTMLScriptElement>('script[src^="https://api.mapbox.com/mapbox-gl-js/"]');
 const fail=()=>{const container=document.getElementById('public-route-map') || document.getElementById('route-builder');if(container)container.textContent='The map could not load. Check your connection and try again.';reject(new Error('Mapbox SDK could not load.'));};
 if(!script){fail();return;}
 const timer=setTimeout(fail,15000);
 script.addEventListener('load',()=>{clearTimeout(timer);(window as any).mapboxgl?resolve((window as any).mapboxgl):fail();},{once:true});
 script.addEventListener('error',()=>{clearTimeout(timer);fail();},{once:true});
});
export const {Map, NavigationControl, LngLatBounds, Marker} = sdk;

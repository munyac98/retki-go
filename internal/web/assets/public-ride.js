// Share the ride with the device's share sheet, or copy the link where sharing isn't available.
(() => {
	const button = document.querySelector("[data-share]");
	if (!button) return;
	button.addEventListener("click", async () => {
		const data = { title: document.title, url: location.href };
		if (navigator.share) {
			try { await navigator.share(data); } catch {}
			return;
		}
		try {
			await navigator.clipboard.writeText(location.href);
			const label = button.textContent;
			button.textContent = "Link copied";
			setTimeout(() => { button.textContent = label; }, 2000);
		} catch {}
	});
})();

// Page only the small date picker. Keep the displayed route/map and scroll intact.
(() => {
 let controller, generation=0;
 const pageKey=url=>['dates_after','dates_before'].map(key=>url.searchParams.get(key)||'').join('|');
 let currentKey=pageKey(new URL(location.href));
 async function load(target,push){
  const panel=document.querySelector('[data-public-dates]');if(!panel)return;
  controller?.abort();controller=new AbortController();const version=++generation;
  panel.setAttribute('aria-busy','true');const status=panel.querySelector('[role=status]');status.textContent='Loading dates…';
  try {
   const requestURL=new URL(target);requestURL.searchParams.set('dates_only','1');requestURL.hash='';
   const response=await fetch(requestURL,{signal:controller.signal});if(!response.ok)throw new Error('unavailable');
   const document=new DOMParser().parseFromString(await response.text(),'text/html');
   const next=document.querySelector('[data-public-dates]');if(!next)throw new Error('unavailable');
   if(version!==generation)return;
   const y=scrollY;next.open=panel.open;panel.replaceWith(next);currentKey=pageKey(target);
   if(push){target.hash='';history.pushState(null,'',target);}
   const direction=target.searchParams.has('dates_before')?'Earlier':'Later';
   next.querySelector(`a[data-date-page]${direction==='Earlier'?'':':last-child'}`)?.focus({preventScroll:true});
   next.querySelector('[role=status]').textContent='Dates updated.';
   window.scrollTo({top:y,behavior:'instant'});
  } catch(error) {
   if(error.name==='AbortError')return;
   if(version===generation){panel.removeAttribute('aria-busy');status.textContent='Dates could not be loaded. Try the link again.';}
  }
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('[data-date-page]');
  if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();const target=new URL(link.href),current=new URL(location.href);
  // Variant switching also happens in place; retain its latest URL state.
  for(const key of ['date','date_id','route','variant'])if(current.searchParams.has(key))target.searchParams.set(key,current.searchParams.get(key));
  void load(target,true);
 });
 window.addEventListener('popstate',()=>{const target=new URL(location.href);if(pageKey(target)!==currentKey)void load(target,false);});
})();

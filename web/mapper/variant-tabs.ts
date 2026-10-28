/** Reveal the selected option horizontally without scrolling the page or map. */
export function bindVariantTabs(container: HTMLElement | null): () => void {
 if (!container) return () => {};
 let frame = 0;
 const reveal = () => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
   const active = container.querySelector<HTMLElement>('[aria-current="true"], [aria-pressed="true"]');
   if (!active) return;
   const bounds = container.getBoundingClientRect(), option = active.getBoundingClientRect();
   if (option.left < bounds.left + 6) container.scrollLeft += option.left - bounds.left - 6;
   else if (option.right > bounds.right - 6) container.scrollLeft += option.right - bounds.right + 6;
  });
 };
 const resize = new ResizeObserver(reveal);
 resize.observe(container);
 const changes = new MutationObserver(reveal);
 changes.observe(container, {subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed']});
 reveal();
 return () => { cancelAnimationFrame(frame); resize.disconnect(); changes.disconnect(); };
}

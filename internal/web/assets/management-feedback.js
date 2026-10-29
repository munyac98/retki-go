(() => {
 const notice = document.querySelector('[data-management-feedback]');
 notice?.querySelector('[data-dismiss-feedback]')?.addEventListener('click', () => notice.remove());
 // Failed POSTs return their form and error message. Make it visible even when
 // a fragment or restored scroll position would otherwise hide the error.
 notice?.focus({preventScroll: true});
 const error = document.querySelector('main [role="alert"]');
 if (error && !error.hidden) {
  error.setAttribute('tabindex', '-1');
  error.focus({preventScroll: true});
  error.scrollIntoView({block: 'center'});
 }
 const busy = new Map();
 document.addEventListener('submit', event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== 'post' || event.defaultPrevented || new URL(form.action).pathname === '/logout') return;
  if (busy.has(form)) { event.preventDefault(); return; }
  const button = event.submitter;
  if (!(button instanceof HTMLButtonElement)) return;
  busy.set(form, {button, html: button.innerHTML});
  // Wait until the browser has collected named submit-button values.
  setTimeout(() => {
   if (event.defaultPrevented) { busy.delete(form); return; }
   form.setAttribute('aria-busy', 'true');
   button.disabled = true;
   button.textContent = /delete|archive/i.test(button.textContent) ? 'Deleting…' : 'Saving…';
  }, 0);
 });
 window.addEventListener('pageshow', event => {
  for (const [form, {button, html}] of busy) {
   form.removeAttribute('aria-busy'); button.disabled = false; button.innerHTML = html;
  }
  busy.clear();
  if (event.persisted) notice?.remove();
 });
})();

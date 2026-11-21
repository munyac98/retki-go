export function bindLoginForm(form) {
 const button = form.querySelector('button[type=submit]');
 const card = form.closest('.auth-card');
 const errorMessage = card.querySelector('[data-login-error]');
 let sending = false;
 let controller;
 const cancelRequest = () => controller?.abort();
 window.addEventListener('pagehide', cancelRequest);

 form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return;
  sending = true;
  controller = new AbortController();
  errorMessage.hidden = true;
  errorMessage.textContent = '';
  form.setAttribute('aria-busy', 'true');
  button.disabled = true;
  button.textContent = 'Sending…';
  let failed = false;
  try {
   const response = await fetch(form.action, {
    method: 'POST', body: new URLSearchParams(new FormData(form)),
    headers: {Accept: 'text/html'},
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
   });
   if (response.ok && response.redirected) {
    window.location.assign(response.url);
    return;
   }
   const html = await response.text();
   const page = new DOMParser().parseFromString(html, 'text/html');
   if (!response.ok) {
    const message = page.querySelector('.auth-card [role=alert]')?.textContent.trim();
    throw new Error(message || 'Sign-in is temporarily unavailable. Please try again shortly.');
   }
   const verification = page.querySelector('.auth-card');
   if (!verification?.querySelector('form[action="/login/verify"]')) {
    throw new Error('The sign-in response was incomplete. Please try again.');
   }
   card.replaceWith(document.importNode(verification, true));
   document.title = page.title;
   document.querySelector('#code')?.focus();
   window.removeEventListener('pagehide', cancelRequest);
  } catch (error) {
   if (controller.signal.aborted) return;
   failed = true;
   let message = 'Couldn’t reach sign-in. Check your connection and try again.';
   if (error.name === 'TimeoutError') message = 'Sign-in took too long. Please try again shortly.';
   else if (error instanceof Error && !(error instanceof TypeError)) message = error.message;
   errorMessage.textContent = message;
   errorMessage.hidden = false;
   errorMessage.focus();
  } finally {
   sending = false;
   form.removeAttribute('aria-busy');
   button.disabled = false;
   button.textContent = failed ? 'Try again' : 'Send code';
  }
 });
}

if (typeof document !== 'undefined') {
 const form = document.querySelector('[data-login-form]');
 if (form) bindLoginForm(form);
}

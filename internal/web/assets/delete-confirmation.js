// Enhance existing confirmations; the server remains responsible for authorization and deletion.
(() => {
 if (typeof HTMLDialogElement === 'undefined') return;
 const dialog = document.createElement('dialog');
 dialog.className = 'delete-modal';
 dialog.setAttribute('aria-labelledby', 'delete-modal-title');
 document.body.append(dialog);
 let controller, opener;
 const cancelButton = () => {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'button--secondary'; button.textContent = 'Cancel';
  button.addEventListener('click', () => dialog.close());
  return button;
 };
 const render = card => {
  const title = card.querySelector('h1, h2');
  title.id = 'delete-modal-title';
  card.classList.add('delete-modal__content');
  const actions = card.querySelector('.confirm-actions');
  const cancel = cancelButton();
  const keepLink = actions.querySelector('a.button--secondary');
  if (keepLink) keepLink.remove();
  // Put cancellation first and focus it, so opening a dialog cannot preselect deletion.
  actions.prepend(cancel);
  const form = actions.querySelector('form');
  form?.addEventListener('submit', () => {
   const submit = form.querySelector('[type=submit]');
   if (submit) { submit.disabled = true; submit.textContent = 'Deleting…'; }
  });
  dialog.replaceChildren(card);
  cancel.focus();
 };
 const messageCard = (title, message) => {
  const card = document.createElement('section'); card.className = 'confirm-card';
  const heading = document.createElement('h2'); heading.textContent = title;
  const text = document.createElement('p'); text.textContent = message;
  const actions = document.createElement('div'); actions.className = 'confirm-actions';
  card.append(heading, text, actions); return card;
 };
 dialog.addEventListener('close', () => { controller?.abort(); opener?.focus({preventScroll: true}); });
 dialog.addEventListener('click', event => {
  const box = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
 });
 document.addEventListener('click', async event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[data-delete-confirm]');
  const summary = event.target.closest('details[data-delete-inline] > summary');
  if (!link && !summary) return;
  event.preventDefault();
  opener = link || summary;
  controller?.abort(); controller = new AbortController();
  const current = controller;
  render(messageCard('Delete item?', 'Loading confirmation…'));
  dialog.showModal();
  dialog.querySelector('button').focus();
  if (summary) {
   const details = summary.parentElement;
   const card = messageCard(details.dataset.deleteTitle, details.querySelector('p').textContent);
   const form = details.querySelector('form').cloneNode(true);
   const submit = form.querySelector('button'); submit.className = 'button--danger';
   card.querySelector('.confirm-actions').append(form);
   render(card); return;
  }
  try {
   const response = await fetch(link.href, {signal: current.signal, headers: {Accept: 'text/html'}});
   if (!response.ok || response.redirected) throw new Error('Confirmation unavailable');
   const page = new DOMParser().parseFromString(await response.text(), 'text/html');
   const card = page.querySelector('.confirm-card');
   const form = card?.querySelector('form[method=post]');
   if (!card?.querySelector('h1, h2') || !form || new URL(form.getAttribute('action'), location.href).href !== link.href) throw new Error('Invalid confirmation');
   if (controller === current && dialog.open) render(document.importNode(card, true));
  } catch (error) {
   if (current.signal.aborted || controller !== current || !dialog.open) return;
   const card = messageCard('Couldn’t load confirmation', 'Nothing has been deleted. Try again or open the confirmation page.');
   const fallback = document.createElement('a'); fallback.href = link.href; fallback.textContent = 'Open confirmation page';
   card.querySelector('.confirm-actions').append(fallback); render(card);
  }
 });
})();

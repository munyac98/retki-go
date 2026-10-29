(() => {
  const root = document.querySelector('[data-repeat-assistant]');
  if (!root) return;
  const prompt = root.querySelector('[data-assistant-prompt]');
  const send = root.querySelector('[data-assistant-send]');
  const cancel = root.querySelector('[data-assistant-cancel]');
  const status = root.querySelector('[data-assistant-status]');
  let pending;

  function show(text, error = false) {
    status.hidden = false;
    status.textContent = text;
    status.setAttribute('role', error ? 'alert' : 'status');
  }

  function resetRequest() {
    pending?.abort();
    pending = undefined;
    send.disabled = false;
    send.textContent = 'Draft repeat';
    cancel.hidden = true;
  }

  prompt.addEventListener('input', () => { resetRequest(); status.hidden = true; });
  cancel.addEventListener('click', () => { resetRequest(); show('Cancelled. Nothing changed.'); });
  send.addEventListener('click', async () => {
    if (!prompt.value.trim()) { prompt.focus(); return; }
    resetRequest();
    const request = new AbortController();
    pending = request;
    send.disabled = true;
    send.textContent = 'Drafting…';
    cancel.hidden = false;
    show('Working on your repeat…');
    try {
      const response = await fetch(root.dataset.assistantUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: request.signal,
        body: JSON.stringify({ prompt: prompt.value, scope: 'schedule', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const result = await response.json();
      if (request.signal.aborted || pending !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t draft this repeat. Try again.');
      show(result.message);
      if (result.action === 'create_repeat' && result.repeat) fillRepeat(result.repeat);
    } catch (error) {
      if (!request.signal.aborted) show(error instanceof Error ? error.message : 'Couldn’t draft this repeat.', true);
    } finally {
      if (pending === request) resetRequest();
    }
  });

  function fillRepeat(proposal) {
    // Only fill the ordinary NEW-repeat form. Never overwrite an existing series.
    const form = document.querySelector('.console-form--repeat');
    if (!form || /\/schedules\//.test(new URL(form.action).pathname)) {
      show('Finish editing the current repeat, then start a new one.', true);
      return;
    }
    const values = {
      name: proposal.name,
      day_of_week: String(proposal.dayOfWeek),
      starts_on: proposal.startsOn,
      ends_on: proposal.endsOn,
      start_time: proposal.startTime,
      timezone: proposal.timezone,
      meetup_name: proposal.meetupName || '',
      meetup_address: proposal.meetupAddress || '',
      notes: proposal.notes || '',
      drop_policy: proposal.dropPolicy,
    };
    for (const [name, value] of Object.entries(values)) {
      for (const field of form.querySelectorAll(`[name="${name}"]`)) {
        if (field instanceof HTMLInputElement && field.type === 'radio') field.checked = field.value === value;
        else field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    for (const field of form.querySelectorAll('[name="ride_types"]')) field.checked = proposal.rideTypes.includes(field.value);
    for (const field of form.querySelectorAll('[name="meetup_latitude"], [name="meetup_longitude"]')) field.value = '';
    form.closest('details').open = true;
    form.querySelector('[data-repeat-ai-note]').hidden = false;
    show('Details filled. Review the repeat and choose Save repeat.');
    form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    form.querySelector('[name="name"]').focus({ preventScroll: true });
  }

  window.addEventListener('pagehide', () => pending?.abort());
})();

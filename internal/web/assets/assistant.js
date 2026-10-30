(() => {
  const root = document.querySelector('[data-form-assistant]');
  if (!root) return;
  const prompt = root.querySelector('[data-assistant-prompt]');
  const send = root.querySelector('[data-assistant-send]');
  const cancel = root.querySelector('[data-assistant-cancel]');
  const status = root.querySelector('[data-assistant-status]');
  const review = root.querySelector('[data-assistant-review]');
  const changes = root.querySelector('[data-assistant-changes]');
  const forms = [...document.querySelectorAll('form[data-ai-form]')];
  const allowed = {
    ride: 'name city description',
    repeat: 'name day_of_week starts_on ends_on start_time timezone meetup_name meetup_address ride_types drop_policy notes route_id',
    'one-off': 'date name start_time timezone meetup_name meetup_address notes route_id',
    date: 'date name start_time timezone status meetup_name meetup_address ride_types drop_policy notes distance_km elevation_m',
    assignment: 'route_id',
    route: 'name ride_type',
  };
  const labels = {name:'Name',city:'City',description:'Description',day_of_week:'Weekday',starts_on:'Starting',ends_on:'Last date',date:'Date',start_time:'Start time',timezone:'Timezone',meetup_name:'Meeting point',meetup_address:'Address',ride_types:'Surfaces',ride_type:'Ride type',drop_policy:'Group style',notes:'Notes',route_id:'Route',status:'Status',distance_km:'Distance (km)',elevation_m:'Climbing (m)'};
  const promptLabel = root.querySelector('label[for="assistant-prompt"]');
  const applyButton = root.querySelector('[data-assistant-apply]');
  const datePreview = root.querySelector('[data-assistant-dates]');
  let pending, draft, awaitingAnswer = false;
  let conversation = [];

  function show(text, error = false) {
    status.hidden = false;
    status.textContent = text;
    status.setAttribute('role', error ? 'alert' : 'status');
  }
  function resetRequest() {
    pending?.abort(); pending = undefined;
    send.disabled = false; send.textContent = awaitingAnswer ? 'Continue' : 'Review changes'; cancel.hidden = true;
  }
  function discard() { draft = undefined; review.hidden = true; }
  function fieldsFor(form) {
    return (allowed[form.dataset.aiForm] || '').split(' ').filter(name => form.elements.namedItem(name));
  }
  function readForm(form) {
    const fields = {}, options = {};
    for (const name of fieldsFor(form)) {
      const controls = [...form.querySelectorAll(`[name="${name}"]`)];
      const first = controls[0];
      fields[name] = first.type === 'checkbox' ? controls.filter(c => c.checked).map(c => c.value)
        : first.type === 'radio' ? (controls.find(c => c.checked)?.value || '') : first.value;
      if (first instanceof HTMLSelectElement) {
        const items = [...first.options];
        // Keep current selection as well as a bounded list of available routes.
        const chosen = items.filter(o => o.selected);
        options[name] = [...chosen, ...items.filter(o => !o.selected)].slice(0,60).map(o => ({value:o.value,label:o.textContent.trim().slice(0,150)}));
      } else if (['radio','checkbox'].includes(first.type)) {
        options[name] = controls.map(c => ({value:c.value,label:c.closest('label')?.textContent.trim() || c.value}));
      }
    }
    const mode = form.dataset.aiForm === 'one-off' || (form.dataset.aiForm === 'repeat' && !/\/schedules\//.test(new URL(form.action).pathname)) ? 'create' : 'edit';
    return {id:form.dataset.aiForm,mode,label:form.dataset.aiLabel,fields,options};
  }
  const snapshot = () => JSON.stringify(forms.map(readForm));
  function displayValue(form, name, value) {
    const option = readForm(form).options[name];
    const label = v => option?.find(o => o.value === v)?.label || v;
    return Array.isArray(value) ? value.map(label).join(', ') : label(value) || '(empty)';
  }

  function repeatDates(form,change) {
    if (change.target !== 'repeat') return null;
    const fields = {...readForm(form).fields,...change.values};
    if (!fields.starts_on || !fields.start_time || fields.day_of_week === '') return null;
    const start = new Date(fields.starts_on+'T12:00:00Z');
    const end = fields.ends_on ? new Date(fields.ends_on+'T12:00:00Z') : null;
    if (!Number.isFinite(start.getTime()) || (end && !Number.isFinite(end.getTime()))) return null;
    start.setUTCDate(start.getUTCDate()+(Number(fields.day_of_week)-start.getUTCDay()+7)%7);
    const visible = []; let count = 0;
    // Existing repeats may be unbounded; show six sample dates rather than all 18 months.
    while (count < 1000 && (end ? start <= end : count < 6)) {
      if (visible.length < 8) visible.push(start.toISOString().slice(0,10));
      count++; start.setUTCDate(start.getUTCDate()+7);
    }
    return {visible,count,unlimited:!end,time:fields.start_time,zone:fields.timezone};
  }

  prompt.addEventListener('input', () => { resetRequest(); discard(); if (!awaitingAnswer) status.hidden = true; });
  cancel.addEventListener('click', () => { resetRequest(); discard(); show('Cancelled. Nothing changed.'); });
  root.querySelector('[data-assistant-discard]').addEventListener('click', () => { discard(); show('Draft discarded.'); });
  root.querySelector('[data-assistant-reset]').addEventListener('click', () => {
    awaitingAnswer = false; resetRequest(); discard(); conversation = []; prompt.value = ''; promptLabel.textContent = 'What would you like to change?'; prompt.placeholder = 'Describe the change…'; status.hidden = true; prompt.focus();
  });
  for (const form of forms) {
    const changed = () => {
      if (pending || draft) { resetRequest(); discard(); show('The form changed. Review a fresh draft before applying.'); }
    };
    form.addEventListener('input',changed); form.addEventListener('change',changed);
  }
  send.addEventListener('click', async () => {
    const requestText = prompt.value.trim();
    if (!requestText) { prompt.focus(); return; }
    resetRequest(); discard(); awaitingAnswer = false; promptLabel.textContent = 'What would you like to change?';
    const request = new AbortController();
    const state = snapshot();
    pending = request; send.disabled = true; send.textContent = 'Thinking…'; cancel.hidden = false;
    show('Preparing a draft…');
    try {
      const response = await fetch(root.dataset.assistantUrl, {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:request.signal,
        body:JSON.stringify({prompt:requestText,context:{scope:'form',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,forms:JSON.parse(state),conversation}}),
      });
      const result = await response.json();
      if (request.signal.aborted || pending !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t prepare these changes.');
      if (snapshot() !== state) throw new Error('The form changed. Ask again with the current details.');
      conversation = [...conversation,{request:requestText,response:[result.message,result.question,...(result.deferred || [])].filter(Boolean).join(' ').slice(0,600)}].slice(-4);
      show([result.message,result.question].filter(Boolean).join(' '));
      if (!result.changes?.length) {
        awaitingAnswer = true;
        promptLabel.textContent = 'Your answer';
        prompt.value = ''; prompt.placeholder = 'Type your answer to continue…';
        prompt.focus();
        return;
      }
      if (result.changes.length !== 1) throw new Error('Review one form at a time.');
      const change = result.changes[0];
      const form = forms.find(f => f.dataset.aiForm === change.target);
      if (change.type !== 'form.update' || !form || !change.values || Object.keys(change.values).some(k => !fieldsFor(form).includes(k))) throw new Error('That draft contains an unsupported change.');
      changes.replaceChildren();
      for (const [name,value] of Object.entries(change.values)) {
        const li = document.createElement('li');
        li.textContent = `${labels[name] || name}: ${displayValue(form,name,readForm(form).fields[name])} → ${displayValue(form,name,value)}`;
        changes.append(li);
      }
      draft = {change,form,state}; review.hidden = false; applyButton.disabled = false;
      const dates = repeatDates(form,change);
      datePreview.replaceChildren(); datePreview.hidden = dates === null;
      if (dates) {
        const heading = document.createElement('p');
        heading.textContent = dates.unlimited ? 'Weekly, starting with:' : `${dates.count} scheduled rides`;
        const list = document.createElement('ul');
        for (const date of dates.visible) {
          const li = document.createElement('li');
          li.textContent = `${new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))} · ${dates.time} · ${dates.zone}`;
          list.append(li);
        }
        datePreview.append(heading,list);
        if (!dates.unlimited && dates.count > dates.visible.length) {
          const remaining = document.createElement('p');remaining.textContent = `And ${dates.count-dates.visible.length} more dates.`;datePreview.append(remaining);
        }
      }
      applyButton.textContent = readForm(form).mode === 'edit' ? 'Save changes'
        : change.target === 'repeat' ? (dates && !dates.unlimited ? `Create ${dates.count} rides` : 'Create repeat') : 'Create ride';
    } catch (error) {
      if (!request.signal.aborted) show(error instanceof Error ? error.message : 'Couldn’t prepare these changes.',true);
    } finally { if (pending === request) resetRequest(); }
  });
  function applyDraft(save) {
    if (!draft) return;
    if (snapshot() !== draft.state) { discard(); show('The form changed. Ask again before applying.',true); return; }
    const {change,form} = draft;
    // Discard the proposal before input events fire, so applying doesn't cancel itself.
    discard();
    for (const [name,value] of Object.entries(change.values)) {
      for (const field of form.querySelectorAll(`[name="${name}"]`)) {
        if (field.type === 'checkbox') field.checked = value.includes(field.value);
        else if (field.type === 'radio') field.checked = field.value === value;
        else field.value = value;
        field.dispatchEvent(new Event('input',{bubbles:true}));
        field.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    if ('meetup_address' in change.values || 'meetup_name' in change.values) {
      for (const field of form.querySelectorAll('[name="meetup_latitude"], [name="meetup_longitude"]')) field.value = '';
    }
    for (let parent = form.parentElement; parent; parent = parent.parentElement) if (parent instanceof HTMLDetailsElement) parent.open = true;
    form.querySelectorAll('details').forEach(d => { d.open = true; });
    form.scrollIntoView({block:'start',behavior:'smooth'});
    const submit = form.querySelector('button[type="submit"]');
    submit?.focus({preventScroll:true});
    conversation = [];
    show(`Draft applied to ${form.dataset.aiLabel}. Review the form and ${submit?.textContent.trim() || 'save'}.`);
    if (save && submit && form.reportValidity()) {
      applyButton.disabled = true;
      form.requestSubmit(submit);
    }
  }
  applyButton.addEventListener('click', () => applyDraft(true));
  root.querySelector('[data-assistant-edit]').addEventListener('click', () => applyDraft(false));
  window.addEventListener('pagehide', () => pending?.abort());
})();

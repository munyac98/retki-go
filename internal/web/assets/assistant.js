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
  const summary = root.querySelector('[data-assistant-summary]');
  const changeDetails = root.querySelector('[data-assistant-change-details]');
  let pending, draft, awaitingAnswer = false;
  let conversation = [];
  const boundedReply = text => new TextDecoder().decode(new TextEncoder().encode(text).slice(0,600),{stream:true});

  function show(text, error = false) {
    status.hidden = false;
    status.textContent = text;
    status.setAttribute('role', error ? 'alert' : 'status');
  }
  function resetRequest() {
    pending?.abort(); pending = undefined;
    prompt.disabled = false;
    send.disabled = false; send.textContent = conversation.length ? 'Continue' : 'Review changes'; cancel.hidden = true;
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
    return Array.isArray(value) ? value.map(label).join(', ') : label(value) || 'Not set';
  }

  function repeatDates(form,change) {
    if (change.target !== 'repeat') return null;
    const fields = {...readForm(form).fields,...change.values};
    if (!fields.starts_on || !fields.start_time || fields.day_of_week === '') return null;
    const start = new Date(fields.starts_on+'T12:00:00Z');
    const end = fields.ends_on ? new Date(fields.ends_on+'T12:00:00Z') : null;
    if (!Number.isFinite(start.getTime()) || (end && !Number.isFinite(end.getTime()))) return null;
    start.setUTCDate(start.getUTCDate()+(Number(fields.day_of_week)-start.getUTCDay()+7)%7);
    const visible = []; let count = 0, last;
    // Existing repeats may be unbounded; show six sample dates rather than all 18 months.
    while (count < 1000 && (end ? start <= end : count < 6)) {
      if (visible.length < 8) visible.push(start.toISOString().slice(0,10));
      last = start.toISOString().slice(0,10);
      count++; start.setUTCDate(start.getUTCDate()+7);
    }
    if (!count) throw new Error('This date range contains no matching rides. Choose a range that includes the selected weekday.');
    return {visible,count,last,unlimited:!end,time:fields.start_time,zone:fields.timezone};
  }

  const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const types = {road:'Road',gravel:'Gravel',mountain_bike:'Mountain bike trails'};
  function element(tag,className,text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function prettyTime(time) {
    const match = /^(\d{2}):(\d{2})$/.exec(time || '');
    if (!match) return time || '';
    const hour = Number(match[1]);
    return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
  }
  const calendarDate = date => new Date(date+'T12:00:00Z');
  function prettyDate(date) {
    return new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(calendarDate(date));
  }
  function zoneLabel(zone) {
    if (!zone) return '';
    return /^(America|Europe|Asia|Africa|Australia|Pacific|Indian|Atlantic)\//.test(zone)
      ? `${zone.split('/').at(-1).replaceAll('_',' ')} time` : zone;
  }
  function renderSummary(form,change,dates) {
    const state = readForm(form);
    const fields = {...state.fields,...change.values};
    summary.replaceChildren();
    const title = fields.name || (fields.route_id ? displayValue(form,'route_id',fields.route_id) : state.label);
    summary.append(element('p','assistant-summary__eyebrow',state.mode === 'create' ? 'Ready to create' : 'Ready to save'));
    summary.append(element('h3','assistant-summary__title',title));
    if (change.target === 'repeat' && fields.day_of_week !== '') {
      summary.append(element('p','assistant-summary__when',`${weekdays[Number(fields.day_of_week)]}s at ${prettyTime(fields.start_time)}`));
    } else if (fields.date) {
      summary.append(element('p','assistant-summary__when',`${prettyDate(fields.date)} · ${prettyTime(fields.start_time)}`));
    }
    if (dates) {
      const format = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
      const range = dates.unlimited ? `Starts ${format.format(calendarDate(dates.visible[0]))}`
        : format.formatRange(calendarDate(dates.visible[0]),calendarDate(dates.last));
      summary.append(element('p','assistant-summary__range',dates.unlimited ? `${range} · repeats weekly` : `${dates.count} ${dates.count === 1 ? 'ride' : 'rides'} · ${range}`));
    }
    if (fields.timezone) summary.append(element('p','assistant-summary__zone',zoneLabel(fields.timezone)));
    if (fields.meetup_name || fields.meetup_address) {
      summary.append(element('p','assistant-summary__meetup',`Meet at ${fields.meetup_name || fields.meetup_address}`));
      if (fields.meetup_name && fields.meetup_address) summary.append(element('p','assistant-summary__address',fields.meetup_address));
    }
    if (fields.route_id && fields.name) summary.append(element('p','assistant-summary__route',`Route: ${displayValue(form,'route_id',fields.route_id)}`));
    const rideTypes = fields.ride_types || (fields.ride_type ? [fields.ride_type] : []);
    const tags = element('div','assistant-summary__tags');
    for (const type of rideTypes) tags.append(element('span','assistant-summary__tag',types[type] || type));
    if (fields.status === 'cancelled') tags.append(element('span','assistant-summary__tag','Cancelled'));
    if (tags.children.length) summary.append(tags);
    if (change.target === 'ride' && fields.city) summary.append(element('p','assistant-summary__address',fields.city));
    datePreview.replaceChildren(); datePreview.hidden = !dates;
    datePreview.open = false;
    if (dates) {
      datePreview.append(element('summary','',dates.unlimited ? 'View upcoming dates'
        : dates.count > dates.visible.length ? `View first ${dates.visible.length} dates` : `View ${dates.count} ${dates.count === 1 ? 'date' : 'dates'}`));
      const list = element('ul','assistant-date-list');
      for (const date of dates.visible) list.append(element('li','',`${prettyDate(date)} · ${prettyTime(dates.time)}`));
      datePreview.append(list);
      if (!dates.unlimited && dates.count > dates.visible.length) datePreview.append(element('p','field-help',`${dates.count-dates.visible.length} more rides follow the same weekly schedule.`));
    }
  }

  prompt.addEventListener('input', () => { resetRequest(); if (!awaitingAnswer) status.hidden = true; });
  cancel.addEventListener('click', () => { resetRequest(); discard(); show('Cancelled. Nothing changed.'); });
  root.querySelector('[data-assistant-discard]').addEventListener('click', () => { discard(); show('Draft discarded.'); });
  root.querySelector('[data-assistant-reset]').addEventListener('click', () => {
    awaitingAnswer = false; conversation = []; resetRequest(); discard(); prompt.value = ''; promptLabel.textContent = 'What would you like to change?'; prompt.placeholder = 'Describe the change…'; status.hidden = true; prompt.focus();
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
    const previousDraft = draft;
    resetRequest(); discard(); awaitingAnswer = false; promptLabel.textContent = 'What would you like to change?';
    const request = new AbortController();
    const state = snapshot();
    const restorePreviousDraft = () => {
      if (previousDraft?.state === state && snapshot() === state) { draft = previousDraft; review.hidden = false; applyButton.disabled = false; }
    };
    const formContext = JSON.parse(state);
    if (previousDraft?.state === state) {
      const form = formContext.find(f => f.id === previousDraft.change.target);
      if (form) Object.assign(form.fields, previousDraft.change.values);
    }
    pending = request; prompt.disabled = true; send.disabled = true; send.textContent = 'Thinking…'; cancel.hidden = false;
    show('Preparing a draft…');
    try {
      const response = await fetch(root.dataset.assistantUrl, {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:request.signal,
        body:JSON.stringify({prompt:requestText,context:{scope:'form',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,forms:formContext,conversation}}),
      });
      const result = await response.json();
      if (request.signal.aborted || pending !== request) return;
      if (!response.ok) throw new Error(result.error || 'Couldn’t prepare these changes.');
      if (snapshot() !== state) throw new Error('The form changed. Ask again with the current details.');
      conversation = [...conversation,{request:requestText,response:boundedReply([result.question,result.message,...(result.deferred || [])].filter(Boolean).join(' '))}];
      if (conversation.length > 4) conversation.splice(1,conversation.length-4);
      show([result.message,result.question].filter(Boolean).join(' '));
      if (!result.changes?.length) {
        restorePreviousDraft();
        awaitingAnswer = true;
        promptLabel.textContent = 'Your answer';
        prompt.value = ''; prompt.placeholder = 'Type your answer to continue…';
        prompt.focus();
        return;
      }
      if (result.changes.length !== 1) throw new Error('Review one form at a time.');
      const incoming = result.changes[0];
      const form = forms.find(f => f.dataset.aiForm === incoming.target);
      if (incoming.type !== 'form.update' || !form || !incoming.values || Object.keys(incoming.values).some(k => !fieldsFor(form).includes(k))) throw new Error('That draft contains an unsupported change.');
      const change = previousDraft?.state === state && previousDraft.change.target === incoming.target
        ? {...incoming,values:{...previousDraft.change.values,...incoming.values}} : incoming;
      const dates = repeatDates(form,change);
      renderSummary(form,change,dates);
      changes.replaceChildren();
      const current = readForm(form);
      const editing = current.mode === 'edit';
      for (const [name,value] of Object.entries(change.values)) {
        const before = current.fields[name];
        const comparable = v => JSON.stringify(Array.isArray(v) ? [...v].sort() : v);
        if (comparable(before) === comparable(value)) continue;
        const li = document.createElement('li');
        li.textContent = editing ? `${labels[name] || name}: ${displayValue(form,name,before)} → ${displayValue(form,name,value)}`
          : `${labels[name] || name}: ${displayValue(form,name,value)}`;
        changes.append(li);
      }
      changeDetails.hidden = !changes.children.length;
      changeDetails.open = false;
      changeDetails.querySelector('summary').textContent = editing ? 'See what changes' : 'More details';
      draft = {change,form,state}; review.hidden = false; applyButton.disabled = false;
      prompt.value = ''; promptLabel.textContent = 'What would you like to adjust?'; prompt.placeholder = 'Refine this draft…';
      if (!result.question) status.hidden = true;
      applyButton.textContent = readForm(form).mode === 'edit' ? 'Save changes'
        : change.target === 'repeat' ? (dates && !dates.unlimited ? `Create ${dates.count} rides` : 'Create repeat') : 'Create ride';
    } catch (error) {
      if (!request.signal.aborted) {
        restorePreviousDraft();
        show(error instanceof Error ? error.message : 'Couldn’t prepare these changes.',true);
      }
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
    const last = conversation.at(-1);
    if (last) last.response = boundedReply(`Applied to ${form.dataset.aiLabel}: ${Object.keys(change.values).join(', ')}. Current form fields include these edits.`);
    awaitingAnswer = false;
    promptLabel.textContent = 'What would you like to change next?';
    prompt.placeholder = 'Keep refining these details…';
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

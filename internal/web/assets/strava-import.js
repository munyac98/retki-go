import {syncRequest,jobHeading,jobSummary} from './strava-sync.js';

export function selectedRouteIDs(selected) {return [...selected];}
export function catalogueURL(page,query) {
 const params = new URLSearchParams({page:String(page)}); if (query.trim()) params.set('q',query.trim());
 return `/api/strava/catalogue?${params}`;
}
function mountImports() {
 const root = document.querySelector('[data-strava-imports]'); if (!root) return;
 const find = selector => root.querySelector(selector);
 const selected = new Set();
 let catalogue, snapshot, job, busy = false, disposed = false, initialized = false;
 let page = 1, failurePage = 1, query = '', tableController, issuesController, refreshTimer, searchTimer;
 let focusedJob = new URL(location.href).searchParams.get('job');
 let focusedSnapshot, focusedController, focusedLoadingID, errorSource='';
 const errorBox = find('[data-sync-error]');
 const showError = (message,source='action') => {errorBox.textContent = message; errorBox.hidden = !message;errorSource=message?source:'';};
 const clearError = source => {if(errorSource===source)showError('');};
 const currentActive = () => snapshot?.jobs.find(item => !item.finishedAt && item.accountID === snapshot.accountID);
 function updateControls() {
  const active = currentActive();
  find('[data-import-selected]').textContent = selected.size ? `Import selected (${selected.size})` : 'Import selected';
  find('[data-import-selected]').disabled = busy || !!active || !selected.size;
  find('[data-import-all]').disabled = busy || !!active;
  find('[data-refresh-catalogue]').disabled = busy || !!active;
  const boxes = [...root.querySelectorAll('[data-select-route]')];
  const selectedCount = boxes.filter(box => box.checked).length;
  find('[data-select-page]').disabled = busy || boxes.length === 0;
  find('[data-select-page]').checked = boxes.length > 0 && selectedCount === boxes.length;
  find('[data-select-page]').indeterminate = selectedCount > 0 && selectedCount < boxes.length;
 }
 function sourceLink(id,name) {
  const link = document.createElement('a'); link.href = `https://www.strava.com/routes/${encodeURIComponent(id)}`;
  link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = name || `Strava route ${id}`;return link;
 }
 function renderTable() {
  const tbody = find('[data-strava-rows]'); const fragment = document.createDocumentFragment();
  for (const route of catalogue.routes) {
   const row = document.createElement('tr'); const pick = document.createElement('td');
   if (!route.imported) {
    const checkbox = document.createElement('input');checkbox.type = 'checkbox';checkbox.dataset.selectRoute = route.id;
    checkbox.checked = selected.has(route.id);checkbox.setAttribute('aria-label',`Select ${route.name}`);
    checkbox.addEventListener('change',() => {if (checkbox.checked) selected.add(route.id); else selected.delete(route.id);updateControls();});pick.append(checkbox);
   } else selected.delete(route.id);
   const name = document.createElement('th');name.scope = 'row';name.append(sourceLink(route.id,route.name));
   const distance = document.createElement('td');distance.textContent = `${(route.distance / 1000).toFixed(1)} km`;
   const climbing = document.createElement('td');climbing.textContent = `${Math.round(route.gain)} m`;
   const status = document.createElement('td');
   if (route.imported && !route.deleted) {const link = document.createElement('a');link.href = `/routes/${encodeURIComponent(route.routeID)}`;link.textContent = 'Imported ↗';status.append(link);}
   else status.textContent = route.deleted ? 'Previously deleted' : 'Not imported';
   row.append(pick,name,distance,climbing,status);fragment.append(row);
  }
  if (!catalogue.routes.length) {const row = document.createElement('tr'),cell = document.createElement('td');cell.colSpan=5;cell.textContent = query ? 'No matching routes in the cached list.' : 'No routes in the cached list yet.';row.append(cell);fragment.append(row);}
  tbody.replaceChildren(fragment);
  find('[data-page-number]').textContent = `Page ${catalogue.page} of ${catalogue.pages}`;
  find('[data-page-prev]').disabled = catalogue.page <= 1;
  find('[data-page-next]').disabled = catalogue.page >= catalogue.pages;
  find('[data-catalogue-status]').textContent = catalogue.discovering ? `${catalogue.total} cached routes · discovery is still running; search covers cached results so far.` : catalogue.complete ? `${catalogue.total} matching routes · cached for up to 5 minutes.` : 'The cached list is expired or incomplete. Refresh the list when the current import finishes. Import all scans Strava directly.';
  updateControls();
 }
 async function loadCatalogue() {
  tableController?.abort();const controller = new AbortController();tableController = controller;
  const table = find('.strava-table-scroll');table.setAttribute('aria-busy','true');
  try {
   const value = await syncRequest(catalogueURL(page,query),undefined,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
   if (controller.signal.aborted || disposed) return;
   catalogue=value;page=value.page;clearError('catalogue');renderTable();
   if (!initialized && snapshot) {initialized=true;if (catalogue.expired && !currentActive()) await start('catalogue');}
  } catch (error) {if (!controller.signal.aborted && !disposed) showError(error.message,'catalogue');}
  finally {if (tableController === controller) table.removeAttribute('aria-busy');}
 }
 function renderProgress() {
  if (!snapshot) return;
  const previousJobID=job?.id;
  job = snapshot.jobs.find(item => item.id === focusedJob);
  if (!job && focusedJob) job=focusedSnapshot?.id===focusedJob?focusedSnapshot:undefined;
  if (!focusedJob) job=currentActive() || snapshot.jobs.find(item => item.mode !== 'catalogue');
  if (previousJobID !== job?.id) {issuesController?.abort();failurePage=1;find('[data-job-failures]').replaceChildren();}
  const picker=find('[data-job-select]');
  picker.replaceChildren(...snapshot.jobs.filter(item => item.mode!=='catalogue' || item.id===job?.id).map(item=>{
   const option=document.createElement('option');option.value=item.id;option.textContent=`${jobHeading(item)} · ${item.id.slice(0,8)}`;return option;
  }));picker.hidden=picker.options.length<2;
  const panel = find('[data-sync-progress]');panel.hidden = !job;
  if (job) picker.value=job.id;
  if (!job) {updateControls();return;}
  find('[data-job-heading]').textContent = jobHeading(job);
  find('[data-job-counts]').textContent = job.mode === 'catalogue' ? `${job.discovered} routes found` : jobSummary(job);
  const count = job.counts;const total = Object.values(count).reduce((a,b) => a+b,0);
  const progress = find('[data-batch-progress]');progress.hidden = !job.discoveryDone || job.mode === 'catalogue';progress.max=total||1;progress.value=(count.imported||0)+(count.skipped||0)+(count.failed||0)+(count.cancelled||0);
  let message = job.errorMessage;
  if (!job.finishedAt && ['waiting','retrying'].includes(job.state)) message += ` Next attempt ${new Date(job.nextAttemptAt).toLocaleString()}.`;
  if (job.cancelRequested && !job.finishedAt) message = 'No further routes will start. The current request may finish.';
  find('[data-job-message]').textContent = message;
  find('[data-job-cancel]').hidden = !!job.finishedAt || job.cancelRequested;
  find('[data-job-resume]').hidden = !['cancelled','reconnect'].includes(job.state);
  find('[data-job-retry]').hidden = !(count.failed || job.state === 'failed');
  find('[data-job-reconnect]').hidden = job.state !== 'reconnect';
  const details = find('[data-job-details]');details.hidden = !(count.failed || count.retrying);
  details.querySelector('summary').textContent = `${count.failed||0} failed · ${count.retrying||0} retrying — view issues`;
  for (const button of panel.querySelectorAll('[data-job-cancel], [data-job-resume], [data-job-retry], .sync-failure-retry')) button.disabled=busy;
  updateControls();
 }
 async function loadFocusedJob() {
  if (!focusedJob || focusedLoadingID===focusedJob || snapshot?.jobs.some(item=>item.id===focusedJob)) return;
  focusedLoadingID=focusedJob;
  focusedController?.abort();const controller=new AbortController();focusedController=controller;const id=focusedJob;
  try {
   const value=await syncRequest(`/api/strava/jobs/${encodeURIComponent(id)}/events?after=0`,undefined,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
   if(controller.signal.aborted || disposed || focusedJob!==id)return;
   focusedSnapshot=value.job;renderProgress();void loadIssues();
  }catch(error){if(!controller.signal.aborted && !disposed)showError(error.message);}
  finally{if(focusedController===controller)focusedLoadingID=undefined;}
 }
 async function loadIssues() {
  if (!job || !find('[data-job-details]').open) return;
  issuesController?.abort();const controller = new AbortController();issuesController=controller;const id=job.id;
  try {
   const value = await syncRequest(`/api/strava/jobs/${id}/items?failures=1&page=${failurePage}`,undefined,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
   if (controller.signal.aborted || disposed || job.id !== id) return;
   clearError('issues');failurePage=value.page;const fragment=document.createDocumentFragment();
   for (const item of value.items) {
    const li=document.createElement('li'),name=sourceLink(item.sourceID,item.name),message=document.createElement('p');
    message.textContent=`${item.errorMessage} ${item.attempts} ${item.attempts===1?'attempt':'attempts'}.${item.state === 'retrying' ? ` Next attempt ${new Date(item.nextAttemptAt).toLocaleString()}.` : ''}`;
    li.append(name,message);
    if (item.state === 'failed') {const retry=document.createElement('button');retry.type='button';retry.className='button--text sync-failure-retry';retry.disabled=busy;retry.textContent='Retry this route';retry.addEventListener('click',() => void control('retry',[item.sourceID],id));li.append(retry);}
    fragment.append(li);
   }
   find('[data-job-failures]').replaceChildren(fragment);
   find('[data-failures-page]').parentElement.hidden=value.pages<=1;
   find('[data-failures-page]').textContent=`Page ${value.page} of ${value.pages}`;
   find('[data-failures-prev]').disabled=value.page<=1;find('[data-failures-next]').disabled=value.page>=value.pages;
  } catch (error) {if (!controller.signal.aborted && !disposed) showError(error.message,'issues');}
 }
 async function start(mode) {
  if (busy) return;busy=true;showError('');updateControls();
  try {const ids=mode==='selected'?selectedRouteIDs(selected):[];const result=await syncRequest('/api/strava/jobs',{mode,ids});for (const id of ids) selected.delete(id);if(mode==='all')selected.clear();focusedJob=result.job.id;focusedSnapshot=result.job;window.dispatchEvent(new Event('retki:sync-refresh'));}
  catch (error) {showError(error.message);window.dispatchEvent(new Event('retki:sync-refresh'));}
  finally {busy=false;updateControls();}
 }
 async function control(action,ids=[],jobID=job?.id) {
  if (!job || busy) return;busy=true;renderProgress();showError('');
  try {await syncRequest(`/api/strava/jobs/${jobID}/${action}`,{ids});await loadFocusedJob();window.dispatchEvent(new Event('retki:sync-refresh'));}
  catch (error) {showError(error.message);}
  finally {busy=false;renderProgress();}
 }
 window.addEventListener('retki:sync',event => {
  if (disposed) return;snapshot=event.detail;find('[data-sync-connection]').hidden=true;renderProgress();if(focusedJob&&!job)void loadFocusedJob();
  const labels={overall_short:'Overall · 15 minutes',overall_day:'Overall · daily',read_short:'Read · 15 minutes',read_day:'Read · daily'};
  const quotaRows=[];
  for (const quota of snapshot.quotas) {
   const label=document.createElement('dt'),value=document.createElement('dd');
   label.textContent=labels[quota.name]||quota.name;value.textContent=`${Math.max(0,quota.limit-quota.used)} of ${quota.limit} left · resets ${new Date(quota.resetAt).toLocaleString()}`;quotaRows.push(label,value);
  }
  find('[data-sync-quotas]').replaceChildren(...quotaRows);
  clearTimeout(refreshTimer);refreshTimer=setTimeout(() => {void loadCatalogue();void loadIssues();},500);
 });
 window.addEventListener('retki:sync-error',event => {if (!disposed) {const status=find('[data-sync-connection]');status.textContent=event.detail;status.hidden=false;}});
 find('[data-import-all]').addEventListener('click',() => void start('all'));
 find('[data-import-selected]').addEventListener('click',() => void start('selected'));
 find('[data-refresh-catalogue]').addEventListener('click',() => void start('catalogue'));
 find('[data-select-page]').addEventListener('change',event => {
  for (const box of root.querySelectorAll('[data-select-route]')) {box.checked=event.target.checked;if (box.checked) selected.add(box.dataset.selectRoute);else selected.delete(box.dataset.selectRoute);}updateControls();
 });
 find('[data-route-search]').addEventListener('input',event => {query=event.target.value;page=1;tableController?.abort();clearTimeout(searchTimer);searchTimer=setTimeout(() => void loadCatalogue(),250);});
 find('[data-page-prev]').addEventListener('click',() => {page=Math.max(1,page-1);void loadCatalogue();});
 find('[data-page-next]').addEventListener('click',() => {page++;void loadCatalogue();});
 find('[data-job-select]').addEventListener('change',event => {focusedJob=event.target.value;failurePage=1;renderProgress();void loadIssues();});
 find('[data-job-cancel]').addEventListener('click',() => void control('cancel'));
 find('[data-job-resume]').addEventListener('click',() => void control('resume'));
 find('[data-job-retry]').addEventListener('click',() => void control('retry'));
 find('[data-job-details]').addEventListener('toggle',() => void loadIssues());
 find('[data-failures-prev]').addEventListener('click',() => {failurePage=Math.max(1,failurePage-1);void loadIssues();});
 find('[data-failures-next]').addEventListener('click',() => {failurePage++;void loadIssues();});
 window.addEventListener('pagehide',() => {disposed=true;tableController?.abort();issuesController?.abort();focusedController?.abort();clearTimeout(refreshTimer);clearTimeout(searchTimer);});
 window.addEventListener('pageshow',event => {if (event.persisted) {disposed=false;void loadCatalogue();window.dispatchEvent(new Event('retki:sync-refresh'));}});
 window.dispatchEvent(new Event('retki:sync-request'));void loadCatalogue();
}
if (typeof document !== 'undefined') mountImports();

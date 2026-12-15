'use strict';
const $ = id => document.getElementById(id);
$('hero').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent($('sticker').innerHTML);
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className=cls;
  if (text != null) el.textContent=text;
  return el;
};
const fmt = n => n.toLocaleString('en-US');
const monthFormat = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'});
const short = new Intl.DateTimeFormat('en-US',{month:'short'});
const when = key => new Date(key+'-01T12:00:00');
const monthName = key => monthFormat.format(when(key));
const todayKey = () => HistoryRecap.monthKey(new Date());
const palette = ['#caff54','#baa2ff','#ff987a','#7cdbe8','#ff9dce'];
const installed = location.protocol==='chrome-extension:' || !!globalThis.chrome?.runtime?.id;
const permission = {permissions:['history']};
const archivePrefix='wrapped-month-';
const footer = document.querySelector('footer');
let live={}, saved={}, keys=[], chosen='', current=null;
let demo=false, access=false, showingSaved=false, busy=false, activeScan, timer;
function toast(message) {
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,3400);
}
function readSaved() {
  const result={};
  if (!installed) return result;
  try {
    for(let i=0;i<localStorage.length;i++) {
      const name=localStorage.key(i);
      if(!name?.startsWith(archivePrefix)) continue;
      const k=name.slice(archivePrefix.length);
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) continue;
      try {
        const data=JSON.parse(localStorage.getItem(name));
        if(data.key===k && data.days.length===HistoryRecap.daysInMonth(k) &&
          data.top.length && data.top.length<=5 && data.total>0) result[k]=data;
      } catch {}
    }
  } catch {}
  return result;
}
function closeMenu() {
  $('dateBox').hidden=true;
  $('period').setAttribute('aria-expanded','false');
}
function gate(type='first',message='') {
  current=null;
  $('start').hidden=false;$('unhideAll').hidden=true;
  clearPanels();
  $('toolbar').hidden=$('tune').hidden=true;
  $('guessFirst').hidden=type!=='first'||access;
  document.querySelector('main').hidden=false;
  $('dateForm').hidden=true;
  $('domainHints').replaceChildren();
  $('sites').replaceChildren();
  $('graph').replaceChildren();
  $('graph').onkeydown=$('graph').onblur=$('graph').onpointerleave=null;
  $('dayDate').textContent=$('dayTotal').textContent=$('currentMonth').textContent='';
  $('graph').removeAttribute('aria-valuetext');
  $('months').replaceChildren();
  $('count').textContent=$('summary').textContent='';
  closeMenu();
  const loading=type==='loading', empty=type==='empty', failed=type==='error';
  for(const id of ['ranking','stats','daily','save','picker','demoFlag','leaveDemo']) $(id).hidden=true;
  for(const id of ['tagline','gate']) $(id).hidden=false;
  footer.hidden=true;
  document.querySelector('.stamp').hidden=false;
  $('serial').textContent='BW / VOL. 01';
  $('gLabel').textContent=loading?'Stays on this device':empty||failed?'Browser history':'Monthly recap';
  $('gTitle').textContent=loading?'Counting visits…':empty?'No visits yet':failed?'Recap unavailable':'What made your top 5?';
  if(!loading&&!empty&&!failed) $('gTitle').replaceChildren('What made', make('br'), 'your top 5?');
  if(type==='changed') $('gTitle').textContent='History changed';
  $('gText').textContent=message || (loading?'Looking for available months in this browser.':empty?
    'No eligible web visits were found. Browse a few sites in a regular window, then try again.':
    'Allow history access to see which sites you visit most, month by month. Your recap is built right here on this device.');
  $('policyGate').hidden=$('tourStart').hidden=$('privacy').hidden=loading;
  $('progress').hidden=!loading;
  $('progress').removeAttribute('value');
  $('start').textContent=loading?'Cancel':empty||type==='changed'?'Refresh':access||failed?'Try again':'See my top 5';
  if(!loading) $('start').append(arrow());
  $('sample').hidden=loading;
  $('archives').hidden=loading || !Object.keys(saved).length;
}
function arrow(){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#go');
  svg.append(use);
  return svg;
}
function show(key,preferSaved=false) {
  selection={kind:'month'};
  keys=monthKeys();
  // Saved snapshots can always be opened explicitly from the archive.
  // An excluded domain must never reappear automatically via an older snapshot.
  if(preferSaved&&!demo&&saved[key]&&!keys.includes(key))keys.unshift(key);
  if(!keys.length) {noResults();return}
  chosen=keys.includes(key)?key:keys[0];
  showingSaved=!demo && !!saved[chosen] && (preferSaved || !live[chosen]);
  current=showingSaved?Privacy.protect(saved[chosen]):live[chosen];
  paintRecap();
}
function paintRecap() {
  if($('player').open) $('player').close();
  closeMenu();
  selector();
  for(const id of ['ranking','stats','daily','picker']) $(id).hidden=false;
  footer.hidden=false;
  $('gate').hidden=$('tagline').hidden=true;
  $('save').hidden=demo || selection.kind!=='month';
  $('save').classList.toggle('keep',!!saved[chosen]);
  $('save').querySelector('span').textContent=saved[chosen]?'Saved':'Save month';
  $('save').setAttribute('aria-label',saved[chosen]?'Manage saved month':'Save month');
  $('leaveDemo').hidden=!demo||!installed;
  $('demoFlag').hidden=!demo||installed;
  $('refreshButton').hidden=demo;
  $('refreshButton').querySelector('span').textContent=access?'Refresh':'Connect history';
  const stamp=showingSaved?new Date(current.captured).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
  $('details').querySelector('span').textContent=demo?'Sample data · No real history used':showingSaved?
    'Saved snapshot from '+stamp+(excluded.length?' · Live filters do not apply':' · On this device'):(selection.kind==='month'&&chosen===todayKey()?'Month so far':'Available history')+' · On this device';
  $('serial').textContent='BW / '+chosen.slice(-2)+'–'+chosen.slice(2,4);
  if(selection.kind!=='month')$('serial').textContent='BW / '+selection.kind.toUpperCase();
  $('count').textContent=fmt(current.total);
  const digits=$('count').textContent.length;
  $('count').style.fontSize=digits>6?'min(9cqw, 58px)':digits===6?'min(13cqw + 1vw, 84px)':'';
  $('summary').textContent=(current.total===1?'visit':'visits')+' across '+fmt(current.unique)+(current.unique===1?' site':' sites');
  document.querySelector('.stamp').hidden=current.unique>9999 || digits>6;
  $('rankTitle').textContent=current.top.length===5?'Your top 5':current.top.length===1?'Top site':'Your top '+current.top.length;
  $('sites').classList.toggle('few',current.top.length<5);
  $('sites').replaceChildren();
  current.top.forEach(({site,count},index)=>{
    const row=make('li','rankRow');
    if(!isMasked(site))row.dataset.site=site;
    const img=make('img','favicon');
    img.src=siteIcon(site);img.alt='';
    const item=make('div','item'),pair=make('div','pair');
    const name=make('span','domain',site);name.title=site;
    const metric=make('span','metric',fmt(count));
    metric.append(make('span','unit',count===1?' visit':' visits'));
    pair.append(name,metric);
    const track=make('div','track'),bar=make('span');
    bar.style.width=(100*count/current.top[0].count)+'%';
    bar.style.background=palette[index];
    bar.style.animationDelay=index*45+'ms';
    track.append(bar);item.append(pair,track);
    row.append(make('span','num','0'+(index+1)),img,item);
    $('sites').append(row);
  });
  Insights.decorate($('sites'),current);
  chart(current);
  displayView();
  window.dispatchEvent(new Event('bwupdated'));
}
function chart(m) {
  const graph=$('graph'),axis=$('axis');
  graph.replaceChildren();axis.replaceChildren();
  const parts=chartParts(m);
  const days=parts.map(p=>p.count);
  const unit=parts[0].unit;
  $('graphHeading').textContent=({day:'Daily',week:'Weekly',month:'Monthly'})[unit]+' visits';
  graph.setAttribute('aria-label','Visits by '+unit+'. Use arrow keys to explore.');
  const peak=Math.max(...days),best=days.indexOf(peak);
  let last=best;
  graph.setAttribute('aria-valuemax',days.length);
  function highlight(i) {
    graph.children[last]?.classList.remove('on');
    graph.children[i].classList.add('on');
    last=i;
    const label=parts[i].label;
    const capture=new Date(m.captured);
    const future=parts[i].iso>dateISO(capture);
    const total=future?(showingSaved?'After snapshot':'Upcoming'):fmt(days[i])+(days[i]===1?' visit':' visits');
    $('dayWord').textContent=(days[i]===peak?'Busiest ':'Selected ')+unit;
    $('dayDate').textContent=label;
    $('dayTotal').textContent=total;
    graph.setAttribute('aria-valuenow',i+1);
    graph.setAttribute('aria-valuetext',label+', '+total);
  }
  days.forEach((n,i)=>{
    const slot=make('div',n?'':'empty'),bar=make('i');
    bar.style.height=(n/peak*100)+'%';
    slot.append(bar);
    slot.onpointerenter=slot.onpointerdown=()=>highlight(i);
    graph.append(slot);
    const label=make('span','',parts[i].tick);
    if(parts[i].compact)label.className='compactTick';
    axis.append(label);
  });
  graph.onpointerleave=e=>{if(e.pointerType!=='touch')highlight(best)};
  graph.onblur=()=>highlight(best);
  graph.onkeydown=e=>{
    const dest={Home:0,End:days.length-1,ArrowLeft:last-1,ArrowDown:last-1,ArrowRight:last+1,ArrowUp:last+1}[e.key];
    if(typeof dest==='number'){e.preventDefault();highlight(Math.min(days.length-1,Math.max(0,dest)))}
  };
  highlight(best);
}
async function refresh(key) {
  if(busy||demo) return;
  if(!access) return connect();
  if(!chrome.history?.getVisits){
    gate('error','This browser does not expose the history API. Check your extension settings or use a current desktop version of Opera or Chrome.');
    return;
  }
  const control=new AbortController();
  activeScan=control;
  busy=true;
  live={};
  engine=null;
  gate('loading');
  try{
    const onRemoved=chrome.history.onVisitRemoved;
    if(onRemoved && !onRemoved.hasListener(historyChanged)) onRemoved.addListener(historyChanged);
    const results=await HistoryRecap.scan(chrome.history,{
      hostMode:!!prefs.hostMode,signal:control.signal,progress(done,total,listing){
        if(listing) $('gText').textContent='Looking through available history…';
        else {
          $('progress').value=100*done/Math.max(total,1);
          $('gText').textContent=fmt(done)+' of '+fmt(total)+' pages checked';
        }
      }
    });
    if(!control.signal.aborted) { adopt(results,key); }
  }catch(error){
    if(!control.signal.aborted){
      control.abort();
      gate('error',error?.message==='History request timed out'?'The browser stopped responding to history requests. Try again when it is ready.':'Check that the extension has permission to read history, then try again. You can still view a sample.');
    }
  }finally{ if(activeScan===control) busy=false; }
}
async function connect(){
  if(!installed) return tryDemo();
  try {
    access=await chrome.permissions.request(permission);
    if(!access) {view='overview';gate('first','History access is off. Allow it to calculate your monthly visits, or explore a sample without sharing any history.');return}
    // Some browsers expose newly granted optional APIs on the next page load.
    if(!chrome.history?.search){location.reload();return}
    refresh(chosen);Predictions.check();
  } catch {gate('error','This browser could not grant history access. Check the extension settings or try the sample.')}
}
function historyChanged(){
  if(!access || demo || (!busy && !engine)) return;
  stopReading();
  gate('changed','Browser history changed. Refresh to see the remaining visits. Saved months are kept separately.');
}
function stopReading(){
  activeScan?.abort();
  busy=false;
  live={};engine=null;
  if(!demo) {
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    $('archiveContent').replaceChildren();
    gate();
  }
}
function tryDemo(){
  demo=true;
  bootPreferences();selection={kind:'month'};view='overview';
  adopt(sampleRecaps());
}
function archiveAction(title,rows) {
  $('archiveTitle').textContent=title;
  $('archiveContent').replaceChildren(...rows);
  if(!$('archiveBox').open) $('archiveBox').showModal();
}
function action(label,fn,cls='outline') {
  const btn=make('button',cls,label);
  btn.onclick=fn;
  return btn;
}
function library(){
  $('helpBox').close();
  const buttons=Object.keys(saved).sort().reverse().map(k=>action(monthName(k),()=>{
    $('archiveBox').close();
    view='overview';show(k,true);
  },'libraryRow'));
  if(excluded.length)buttons.unshift(make('p','micro','Saved snapshots keep their original websites. Current exclusions apply only to live results.'));
  archiveAction('Saved months',buttons);
}
function manage(){
  const k=chosen;
  const old=saved[k];
  const opt=make('label','optPages');
  const include=make('input');
  include.type='checkbox';
  opt.append(include,document.createTextNode('Include named page groups in this snapshot'));
  const available=live[k]?.story?.pages?.length;
  opt.hidden=!available || showingSaved;
  const p=make('p','',old?'Saved on '+new Date(old.captured).toLocaleString('en-US')+'. You are viewing '+(showingSaved?'the saved recap.':'the latest available history.'):
    'Keep the top sites, visit totals, daily counts and story highlights for '+monthName(k)+' on this device. This snapshot stays here even after you clear history. It will not update automatically.');
  if(old && !showingSaved) p.textContent+=' Updating replaces the snapshot with the current recap and your selection below.';
  if(showingSaved && !old?.story?.pages && available) p.textContent+=' This snapshot has no page groups. Switch to the latest history to see them.';
  const actions=make('div','actions');
  if(!Privacy.active && (!old || (!showingSaved && live[k]))){
    actions.append(action(old?'Update snapshot':'Save month',()=>{
      // All-time rankings belong to the current live scan, never a monthly archive.
      const {allTime,detail,engine:unused,...snapshot}=live[k];
      if(snapshot.story && !include.checked) {
        const {pages,bySite,...highlights}=snapshot.story;
        snapshot.story=highlights;
      }
      try{localStorage.setItem(archivePrefix+k,JSON.stringify(snapshot))}
      catch{p.textContent='Could not save locally. Check available browser storage.';return}
      saved[k]=snapshot;
      $('archiveBox').close();show(k,true);toast('Saved '+monthName(k)+' on this device');
    },'primary'));
  }
  if(old && live[k]) actions.append(action(showingSaved?'See latest history':'View saved recap',()=>{
    $('archiveBox').close();
    show(k,!showingSaved);
  }));
  if(old)actions.append(action('Delete saved recap',()=>{
    const buttons=make('div','actions');
    buttons.append(action('Cancel',manage),action('Delete',()=>{
      try{localStorage.removeItem(archivePrefix+k)}catch{toast('Unable to delete this recap');return}
      delete saved[k];$('archiveBox').close();show(k);toast('Saved recap deleted');
    },'outline danger'));
    archiveAction('Delete '+monthName(k)+'?',[make('p','','This only deletes the saved recap. Browser history stays untouched.'),buttons]);
  },'outline danger'));
  archiveAction(monthName(k),[p,opt,actions]);
}
$('policyOpen').onclick=$('policyGate').onclick=()=>{
  $('policyDialog').showModal();$('policyDialog').scrollTop=0;
};
$('save').onclick=manage;
$('library').onclick=$('archives').onclick=library;
$('start').onclick=()=>{if(busy) stopReading();else {view='overview';if(access)refresh();else connect()}};
$('guessFirst').onclick=()=>{view='guess';connect()};
$('sample').onclick=tryDemo;
$('leaveDemo').onclick=()=>{demo=false;chosen='';live={};engine=null;bootPreferences();selection={kind:'month'};if(access)refresh();else gate();Predictions.check()};
$('refreshButton').onclick=()=>refresh(chosen);
$('help').onclick=$('details').onclick=()=>{
  $('demoNote').hidden=!demo;
  $('revoke').hidden=demo||!access;
  $('library').hidden=demo||busy||!Object.keys(saved).length;
  $('helpBox').showModal();
};
$('revoke').onclick=async()=>{
  $('helpBox').close();
  try {
    await chrome.permissions.remove(permission);
    access=await chrome.permissions.contains(permission);
    if(!access){stopReading();toast('History disconnected')}
    else toast('Change history access in your extension settings');
  }catch{toast('Check your extension settings')}
};
document.querySelectorAll('.close').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
document.querySelectorAll('dialog').forEach(box=>box.addEventListener('click',e=>{
  if(e.target!==box) return;
  const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) box.close();
}));
async function boot(){
  if(!installed) {tryDemo();return}
  saved=readSaved();
  bootPreferences();
  window.addEventListener('storage',e=>{
    if(!e.key?.startsWith(archivePrefix))return;
    saved=readSaved();
    if(!demo && current && selection.kind==='month'){$('archiveBox').close();show(chosen,showingSaved)}
    $('archives').hidden=busy || !Object.keys(saved).length;
  });
  try{
    chrome.permissions.onRemoved.addListener(p=>{
      if(p.permissions?.includes('history')){access=false;stopReading()}
    });
    access=await chrome.permissions.contains(permission);
    if(access) refresh(); else gate();
    Predictions.check();
  }catch{gate('error','Open Browser Wrapped from your extensions toolbar in an up-to-date Opera or Chrome browser.')}
}
window.addEventListener('DOMContentLoaded',boot);

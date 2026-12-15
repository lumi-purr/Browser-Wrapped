'use strict';
let engine=null, selection={kind:'month'}, view='overview', excluded=[], rankLimit=10;
const mainView=document.querySelector('main');
const periodFormats=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'});
const asDate=s=>new Date(s+'T12:00:00');
const dateISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dateAdd=(iso,n)=>{const d=asDate(iso);d.setDate(d.getDate()+n);return dateISO(d)};
const spanName=(start,end)=>periodFormats.formatRange(asDate(start),asDate(end)).replace(/[\u2009\u202f]/g,' ');
const fromMonday=iso=>dateAdd(iso,-((asDate(iso).getDay()+6)%7));
function periodKind(m){return m===current?selection.kind:'month'}
function periodShort(m){
  return {month:monthName(m.key).split(' ')[0],year:m.key.slice(0,4),week:'Your week',custom:'Your range',all:'All time'}[periodKind(m)];
}
function periodTitle(m){
  const kind=periodKind(m);
  if(kind==='month')return monthName(m.key);
  if(kind==='all')return 'All time';
  if(kind==='year')return m.key.slice(0,4);
  return spanName(m.detail.start,m.detail.end);
}
function chartParts(m){
  const dates=m.detail?.dates||m.days.map((_,i)=>dateAdd(m.key+'-01',i));
  const unit=dates.length<=42?'day':dates.length<=165?'week':'month';
  const groups=[];
  dates.forEach((iso,i)=>{
    const key=unit==='day'?iso:unit==='week'?fromMonday(iso):iso.slice(0,7);
    if(groups.at(-1)?.key!==key)groups.push({unit,key,iso,end:iso,count:0});
    const row=groups.at(-1);
    row.end=iso;row.count+=m.days[i];
  });
  const size=groups.length;
  const step=Math.max(1,Math.ceil(size/(unit==='day'?8:6)));
  groups.forEach((r,i)=>{
    const d=asDate(r.iso),mon=short.format(d),n=d.getDate();
    r.label=unit==='month'?mon+' '+d.getFullYear():unit==='day'?mon+' '+n:mon+' '+n+' – '+short.format(asDate(r.end))+' '+asDate(r.end).getDate();
    const named=unit==='month'?mon:unit==='week'||selection.kind!=='month'?mon+' '+n:n;
    r.tick=!i || (i%step===0&&i<=size-1-step/2) || (i===size-1&&unit==='day')?named:'';
  });
  const ticks=groups.filter(row=>row.tick!=='');
  const stride=Math.max(1,Math.ceil(ticks.length/4));
  ticks.forEach((t,i)=>{t.compact=i%stride===0});
  $('axis').classList.toggle('periodLabels',selection.kind!=='month');
  return groups;
}
function monthKeys(){
  return [...new Set([...Object.keys(live),...(demo||excluded.length?[]:Object.keys(saved))])].sort().reverse();
}
function allSpan(){
  const all=Object.values(live)[0]?.allTime;
  if(!all)return null;
  return {kind:'all',start:dateISO(new Date(all.first)),end:dateISO(new Date(all.last))};
}
function optionsFor(kind){
  if(kind==='month')return monthKeys().map(k=>({kind,k,label:monthName(k)}));
  if(kind==='year')return [...new Set(Object.keys(live).map(k=>k.slice(0,4)))].sort().reverse().map(y=>({kind,start:y+'-01-01',end:y+'-12-31',label:y}));
  if(kind==='week'){
    const available=new Set();
    for(const m of Object.values(live))m.days.forEach((n,i)=>{if(n)available.add(fromMonday(m.detail.dates[i]))});
    return [...available].sort().reverse().map(start=>({kind,start,end:dateAdd(start,6),label:spanName(start,dateAdd(start,6))}));
  }
  return [];
}
function matchesPeriod(p) {
  return p.kind===selection.kind && (p.kind==='month'?p.k===chosen:p.start===selection.start);
}
function pickRange(p,notify=true){
  if(!p)return false;
  if(p.kind==='month'){show(p.k);return true}
  const recap=engine?.range(p.start,p.end,excluded);
  if(!recap){
    if(notify) $('rangeHint').textContent='No visits found on these dates. Try a different range.';
    return false;
  }
  current=recap;chosen=current.key;selection=p;showingSaved=false;
  paintRecap();return true;
}
function adopt(results,key){
  engine=Privacy.wrap(results.engine);
  live=excluded.length||Privacy.active?engine.months(excluded):results;
  if(selection.kind!=='month'&&pickRange(selection.kind==='all'?allSpan():selection,false))return;
  show(key);
}
function noResults(){
  if(engine?.first && excluded.length){
    gate('empty','All sites in this history are excluded. Edit your list to bring them back.');
    $('gTitle').textContent='All sites hidden';
    $('start').hidden=true;$('unhideAll').hidden=false;$('sample').hidden=true;
    if(demo&&installed)$('leaveDemo').hidden=false;
  }else gate(access?'empty':'first');
}
function showDates(kind){
  const span=allSpan();
  for(const b of $('kinds').children){
    b.disabled=b.dataset.kind!=='month'&&!span;
    b.setAttribute('aria-pressed',String(kind===b.dataset.kind));
  }
  $('allDates').hidden=!span;
  $('months').hidden=kind==='custom';
  $('dateForm').hidden=kind!=='custom';
  $('months').replaceChildren();
  if(kind==='custom'){
    $('rangeHint').textContent='Includes both dates. Available from '+spanName(span.start,span.end)+'.';
    for(const input of [$('fromDay'),$('toDay')]){
      input.min=span.start;input.max=span.end;
    }
    const clamp=d=>!d||d<span.start?span.start:d>span.end?span.end:d;
    $('fromDay').value=clamp(current.detail?.start);
    $('toDay').value=clamp(current.detail?.end||span.end);
    return;
  }
  for(const item of optionsFor(kind)){
    const b=make('button','',item.label);
    b.setAttribute('aria-pressed',String(matchesPeriod(item)));
    if(kind==='month'&&!demo&&saved[item.k]) {
      b.append($('save').querySelector('svg').cloneNode(true));
      b.setAttribute('aria-label',item.label+', saved');
    }
    b.onclick=()=>{pickRange(item);$('period').focus()};
    $('months').append(b);
  }
  const selected=$('months').querySelector('[aria-pressed=true]');
  $('months').scrollTop=selected?Math.max(0,selected.offsetTop-$('months').offsetTop-45):0;
}
function selector(){
  const opts=optionsFor(selection.kind), idx=opts.findIndex(matchesPeriod);
  const choose=(btn,offset)=>{
    const option=idx>=0?opts[idx+offset]:null;
    btn.disabled=!option;
    btn.onclick=()=>pickRange(option);
    btn.title=option?option.label:'No more periods';
    btn.setAttribute('aria-label',(offset===1?'Previous':'Next')+' available period');
  };
  choose($('prev'),1);choose($('next'),-1);
  $('currentMonth').textContent=periodTitle(current);
  $('currentMonth').title=periodTitle(current);
  $('dateBox').hidden=true;
  $('months').replaceChildren();
  $('picker').classList.toggle('hasRange',selection.kind!=='month');
}
$('period').onclick=()=>{
  if(!$('dateBox').hidden)return closeMenu();
  $('dateBox').hidden=false;
  $('period').setAttribute('aria-expanded','true');
  showDates(selection.kind==='all'?'month':selection.kind);
};
$('kinds').onclick=e=>{if(e.target.dataset.kind)showDates(e.target.dataset.kind)};
$('dateForm').onsubmit=e=>{
  e.preventDefault();
  const start=$('fromDay').value,end=$('toDay').value;
  if(start>end){$('rangeHint').textContent='Choose an end date on or after the start date.';return}
  pickRange({kind:'custom',start,end});
};
$('allDates').onclick=()=>pickRange(allSpan());
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pick'))closeMenu()});
document.addEventListener('focusin',e=>{if(!e.target.closest('.pick'))closeMenu()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dateBox').hidden){closeMenu();$('period').focus()}
});
function toolIcon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#tool-'+name);
  svg.append(use);svg.setAttribute('aria-hidden','true');return svg;
}
function clearPanels(){
  globalThis.Predictions?.unmount();
  globalThis.Matches?.destroy();
  globalThis.Guess?.destroy();
  $('extra').replaceChildren();
  $('extra').hidden=true;
}
const panelNames={overview:'Overview',rankings:'Rankings',guess:'Guess',predict:'Predict',year:'Heatmap',race:'Race',rivals:'Rivals',records:'Records',badges:'Badges'};
for(const [id,label] of Object.entries(panelNames)){
  const btn=make('button','viewTab',label);
  btn.prepend(toolIcon(id));btn.dataset.view=id;
  btn.onclick=()=>{if(view!==id){view=id;displayView()}};
  $('views').append(btn);
}
function displayView(){
  clearPanels();
  const extra=$('extra');
  const summary=view==='overview';
  const globalView=['records','badges','predict','year'].includes(view);
  $('toolbar').hidden=$('tune').hidden=false;
  $('save').hidden=demo||Privacy.active&&!saved[chosen]||globalView||selection.kind!=='month';
  $('picker').hidden=globalView;
  $('filters').hidden=!engine?.first||view==='predict';
  $('filters').setAttribute('aria-label',excluded.length?'Edit '+excluded.length+' excluded sites':'Exclude websites');
  $('filters').querySelector('b').hidden=!excluded.length;
  $('filters').querySelector('b').textContent=excluded.length;
  $('filters').classList.toggle('activeFilters',!!excluded.length);
  for(const tab of $('views').children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view));
  mainView.hidden=!summary;
  extra.hidden=summary;
  if(summary)return;
  if(view==='predict'){Predictions.render(extra);return}
  if(view==='year'&&engine?.first){Insights.year(extra);return}
  if(view==='guess'&&current.top.some(r=>isMasked(r.site))){
    extra.append(make('p','noHistory','A site in this round is hidden by streamer mode. Choose another date or unmask the site in Customize → Site settings.'));return;
  }
  if(view==='guess'){Guess.render(extra,current,periodTitle(current));return}
  if(['records','badges'].includes(view) && engine?.records(excluded)){
    Awards.render(extra,view,engine.records(excluded),live,allSpan());return;
  }
  if(!current.detail || globalView){
    const card=make('div','noHistory');
    card.append(make('h2','','This view needs live history'),make('p','','Saved months keep a small summary. Use available history to open the full results.'));
    if(live[chosen])card.append(action('Use latest history',()=>show(chosen),'primary'));
    else if(Object.keys(live).length)card.append(action('Open latest month',()=>show(),'primary'));
    else card.append(action('Connect history',()=>refresh(),'primary'));
    extra.append(card);
    return;
  }
  if(view==='rankings') showRanks(extra);
  else Matches.render(extra,view,current,periodTitle(current));
}
globalThis.playFromExtras=()=>{
  view='overview';displayView();$('wrappedPlay').click();
};
function showRanks(host){
  const ranks=current.detail.ranks;
  const head=make('div','sectionHead');
  head.append(make('h1','','Site rankings'));
  const control=make('div','rankingControls'), limits=make('div','choices');
  const search=make('label','searchBar'),q=make('input');
  q.placeholder='Find a website';q.setAttribute('aria-label','Find a website');q.type='search';
  search.append(toolIcon('search'),q);
  for(const n of [5,10,25,50]){
    const b=make('button','','Top '+n);b.type='button';b.dataset.limit=n;
    b.onclick=()=>{rankLimit=n;q.value='';draw()};
    limits.append(b);
  }
  control.append(search,limits);
  head.append(control);
  const note=make('div','rankSummary');
  const rows=make('ol','longList');
  host.append(head,note,rows);
  function draw(){
    const query=q.value.trim().toLowerCase();
    for(const btn of limits.children)btn.setAttribute('aria-pressed',String(!query && +btn.dataset.limit===rankLimit));
    rows.replaceChildren();
    let matches=0;
    ranks.forEach(({site,count},i)=>{
      if(!site.toLowerCase().includes(query))return;
      matches++;
      if(matches>(query?50:rankLimit))return;
      const row=make('li','fullRank');
      if(!isMasked(site))row.dataset.site=site;
      const icon=make('img','rankLogo');icon.src=siteIcon(site);icon.alt='';
      const bar=make('span','rankTrack'),fill=make('i');
      fill.style.width=100*count/ranks[0].count+'%';fill.style.background=palette[i%5];
      bar.append(fill);
      const metric=make('span','rankMetric',fmt(count));
      const pct=100*count/current.total;
      const part=make('span','rankShare',pct<.1?'<0.1%':pct.toFixed(1)+'%');
      const label=make('b','rankLabel',site);label.title=site;
      const hide=action('',()=>openFilters(site),'circle');hide.title='Exclude '+site;hide.setAttribute('aria-label',hide.title);
      hide.append(toolIcon('hide'));hide.disabled=isMasked(site);
      row.append(make('span','rankN',String(i+1).padStart(2,'0')),icon,label,bar,metric,part,hide);
      rows.append(row);
    });
    Insights.decorate(rows,current);
    note.textContent=periodTitle(current)+'   ·   '+(query?fmt(matches)+' matching sites'+(matches>50?' · First 50 shown':''):fmt(ranks.length)+' sites')+'   ·   '+fmt(current.total)+' visits';
    if(!matches)rows.append(make('li','noHistory','No sites match that search.'));
  }
  q.oninput=draw;draw();
}
let staged=new Set();
function openFilters(add){
  staged=new Set(excluded);
  if(add)staged.add(add);
  $('domainToHide').value='';$('exStatus').textContent='';
  $('domainHints').replaceChildren();
  if(view!=='guess'){
    const menu=new Set([...excluded,...(current?.detail?.ranks||[]).slice(0,300).map(r=>r.site)]);
    for(const host of [...menu].filter(s=>!isMasked(s)).sort())$('domainHints').append(new Option(host,host));
  }
  drawFilters();$('excludeDialog').showModal();
}
function drawFilters(){
  const list=$('exList');list.replaceChildren();
  if(!staged.size)list.append(make('p','micro','All websites included.'));
  $('clearEx').disabled=!staged.size;
  for(const name of staged){
    const line=make('div','exRow');
    const b=action('Remove',()=>{staged.delete(name);drawFilters()},'link');
    b.setAttribute('aria-label','Include '+displaySite(name));
    line.append(make('span','',displaySite(name)),b);list.append(line);
  }
}
function appendFilter(){
  const text=$('domainToHide').value.trim();
  if(!text)return true;
  const site=(prefs.hostMode?siteHostForURL:siteForURL)(/^(https?:)?\/\//i.test(text)?text.replace(/^\/\//,'https://'):'https://'+text);
  if(!site||(!site.includes('.')&&!site.startsWith('[')&&site!=='localhost')){
    $('exStatus').textContent='Enter a domain such as google.com.';return false;
  }
  staged.add(site);
  $('domainToHide').value='';$('exStatus').textContent='';drawFilters();
  return true;
}
$('exForm').onsubmit=e=>{e.preventDefault();appendFilter()};
$('filters').onclick=()=>openFilters();
$('unhideAll').onclick=()=>openFilters();
$('clearEx').onclick=()=>{staged.clear();$('domainToHide').value='';drawFilters()};
$('applyEx').onclick=()=>{
  if(!appendFilter())return;
  const list=[...staged];
  if(!demo && !storeSetting('bw-excluded',list)){
    $('exStatus').textContent='Could not save these exclusions. Check browser storage.';return;
  }
  excluded=list;
  $('excludeDialog').close();
  live=engine?.months(excluded)||{};
  if(selection.kind!=='month'&&pickRange(selection.kind==='all'?allSpan():selection,false))return;
  show(chosen);
};
$('excludeDialog').addEventListener('close',()=>{staged.clear();$('exList').replaceChildren();$('domainHints').replaceChildren()});

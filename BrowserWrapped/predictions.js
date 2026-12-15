// The guess is fixed when saved. Always grade against the unrounded count.
(() => {
  'use strict';
  const tiers=[
    [0,'you got it exactly right!'],[50,'damn close'],[100,'okay you know your stuff'],
    [200,'ehh okayy...'],[300,'i mean you got the right idea'],[400,'pretty far off'],
    [500,'changed quite a bit huh?'],[Infinity,'youll get it next year... ...maybe']
  ];
  function grade(target,count,approx=true){
    const gap=Math.abs(count-target);
    if(!approx && gap)return 'missed by '+gap.toLocaleString('en-US')+(gap===1?' visit':' visits');
    return tiers.find(([limit])=>gap<=limit)[1];
  }
  function rounded(n,approx,step){
    return approx ? Math.round(n/step)*step : n;
  }
  function anniversary(d){
    return new Date(d.getFullYear()+1,d.getMonth(),Math.min(d.getDate(),
      new Date(d.getFullYear()+1,d.getMonth()+1,0).getDate()),12);
  }
  globalThis.PredictionRules={grade,rounded,anniversary};
  if(typeof document==='undefined')return;
  const pretty=iso=>periodFormats.format(asDate(iso));
  const sampleRows=[];
  const portal=$('predictionDialog'),body=$('predictionBody');
  const close=()=>portal.close();
  let host=null,settings={},nextCheck,scan=0;
  function pref(){
    settings=loadSetting('bw-predict',{});
    settings={approx:settings?.approx!==false,step:[100,200,300,400,500].includes(settings?.step)?settings.step:100};
  }
  function open(label,...children){
    $('predictionTitle').textContent=label;
    body.replaceChildren(...children);
    if(!portal.open)portal.showModal();
    portal.scrollTop=0;
  }
  portal.addEventListener('close',()=>{if(!portal.open)body.replaceChildren()});
  function field(label,input){
    const line=make('label','pField',label);
    line.append(input);
    return line;
  }
  function number(n){
    const el=make('input');
    el.type='number';el.inputMode='numeric';el.required=true;el.min=0;el.max=999999999;el.step=1;
    el.value=n;return el;
  }
  function siteName(site){
    const line=make('div','pSite'),icon=make('img');
    icon.alt='';icon.src=siteIcon(displaySite(site));
    line.append(icon,make('b','',displaySite(site)));
    return line;
  }
  function targetString(item){
    return (item.approx?'~':'')+fmt(item.target);
  }
  function result(item){
    const card=make('article','pResult');
    const actual=item.count+(item.baseline||0),gap=Math.abs(actual-item.target);
    const head=make('div','pHead');
    head.append(siteName(item.site),make('span','pKicker',item.approx?'Approximate':'Exact'));
    const verdict=item.partial?'incomplete history':grade(item.target,actual,item.approx);
    const detail=item.partial?'Counting was interrupted, so this prediction is unscored.':
      gap===0?'A perfect match.':fmt(gap)+(gap===1?' visit ':' visits ')+(actual>item.target?'above':'below')+' your guess.';
    const stats=make('div','pStats');
    for(const [name,value] of [['Your guess',targetString(item)],['Actual visits',item.partial?'Unknown':fmt(actual)]]){
      const stat=make('div');stat.append(make('span','',name),make('strong','',value));stats.append(stat);
    }
    card.append(head,make('h3','pVerdict',verdict),stats,make('small','',detail+' · '+pretty(item.due)));
    return card;
  }
  function tryScore(item,saved=false){
    const entry=number(Math.max(0,item.target-25));entry.id='pActual';entry.max=1000000000;
    const output=make('div');output.setAttribute('aria-live','polite');
    const tools=make('div','pFlex');
    const update=()=>{
      if(entry.validity.valid)output.replaceChildren(result({...item,count:entry.valueAsNumber}));
      else output.replaceChildren(make('p','micro','Enter a whole number of visits.'));
    };
    entry.oninput=update;
    tools.append(field('Simulated visits',entry));
    for(const value of [...new Set([item.target,Math.max(0,item.target-25),Math.max(0,item.target-400)])]){
      tools.append(action(fmt(value),()=>{entry.value=value;update()},'outline'));
    }
    const actions=make('div','actions');
    actions.append(action(saved?'Finish sample prediction':'Done',()=>{
      if(!entry.reportValidity())return;
      if(saved){
        Object.assign(item,{count:entry.valueAsNumber,done:true,seen:true});
        paintList();
      }
      close();
    },'primary'));
    open('Try a result',make('p','micro',saved?'Jump to your sample reveal date. This only changes the sample.':
      'Change the visit count to preview your message. Nothing here will be saved.'),tools,output,actions);
    update();
  }
  function makeDelete(item,after){
    const del=action('Remove',async()=>{
      if(del.dataset.ask!=='yes'){
        del.dataset.ask='yes';del.textContent='Confirm removal';
        del.onblur=()=>{del.dataset.ask='';del.textContent='Remove'};
        return;
      }
      const sample=demo;
      try{
        if(sample)sampleRows.splice(sampleRows.indexOf(item),1);
        else await VisitCounter.remove(item.id);
        if(sample===demo)after();
      }catch{del.textContent='Retry removal'}
    },'link danger');
    del.setAttribute('aria-label','Remove prediction for '+displaySite(item.site));
    return del;
  }
  function listSection(rows,after){
    const box=make('div','pArchive');
    for(const done of [false,true]){
      const set=rows.filter(row=>row.done===done).sort((a,b)=>done?b.deadline-a.deadline:a.deadline-b.deadline);
      if(!set.length)continue;
      box.append(make('h2','',(done?'Results':'Upcoming')+' · '+set.length));
      for(const item of set){
        const line=make('div','pRow'),info=make('div','pInfo'),buttons=make('div','pRowActions');
        const mode=item.approx?'Nearest '+item.step:'Exact';
        const window=pretty(dateISO(new Date(item.created)))+' → '+pretty(item.due);
        const title=make('div','pLineTitle');
        title.append(siteName(item.site),make('b','pTarget',targetString(item)+' visits'));
        info.append(title,make('small','',window+' · '+mode+(item.hostMode?' · Single host':' · Grouped site')));
        if(done){
          info.append(make('b','pMiniResult',item.partial?'Incomplete history':fmt(item.count+item.baseline)+' visits · '+grade(item.target,item.count+item.baseline,item.approx)));
          buttons.append(action('View result',()=>open('Your result',result(item)),'outline'));
        }else if(demo)buttons.append(action('Simulate result',()=>tryScore(item,true),'outline'));
        else if(item.partial)info.append(make('small','pWarn','Counting was interrupted. This prediction will be unscored.'));
        else if(item.deadline<=Date.now())info.append(make('small','pWarn','Waiting for a successful history check. Refresh to retry.'));
        else info.append(make('small','',fmt(item.count)+' visits counted so far'));
        buttons.append(makeDelete(item,after));
        line.append(info,buttons);box.append(line);
      }
    }
    return box;
  }
  function schedule(rows){
    clearTimeout(nextCheck);
    const future=rows.filter(x=>!x.done&&x.deadline>Date.now()).map(x=>x.deadline);
    if(future.length&&!demo)nextCheck=setTimeout(()=>{if(!demo)check()},Math.min(Math.min(...future)-Date.now()+300,2147483000));
    $('myPredictions').hidden=!rows.length||demo;
  }
  async function manage(){
    let rows;
    try{rows=await VisitCounter.list()}
    catch{toast('Could not open predictions. Check local storage.');return}
    if(demo)return;
    schedule(rows);
    if(!rows.length){close();return}
    open('My predictions',listSection(rows,manage));
  }
  $('myPredictions').onclick=manage;
  async function paintList(){
    const node=host;
    if(!node)return;
    try{
      const rows=demo?sampleRows:await VisitCounter.list();
      if(node!==host)return;
      node.replaceChildren(listSection(rows,paintList));
      if(!demo)schedule(rows);
    }catch{node.textContent='Could not read your saved predictions. Check local storage.'}
  }
  async function check(){
    if(!installed||demo)return;
    const token=++scan;
    try{
      const rows=await VisitCounter.list(true);
      if(demo||token!==scan)return;
      schedule(rows);paintList();
      if(document.hidden || portal.open || !rows.some(r=>r.done&&!r.seen))return;
      // Only one visible tab announces each result. Persist the acknowledgement
      // while it is on screen so immediately reloading after dismissal is safe.
      await navigator.locks.request('wrapped-prediction-reveal',async()=>{
        const ready=(await VisitCounter.list()).filter(row=>row.done&&!row.seen);
        if(!ready.length||demo||token!==scan||document.hidden||portal.open)return;
        const actions=make('div','actions');
        const dismiss=action('Got it',close,'primary');
        actions.append(dismiss);
        open(ready.length===1?'Your prediction is in':ready.length+' predictions are in',...ready.map(result),actions);
        await VisitCounter.seen(ready.map(r=>r.id)).catch(()=>toast('Could not mark predictions as seen'));
      });
    }catch{
      if(!demo)$('myPredictions').hidden=false;
    }
  }
  function render(parent){
    const bar=make('div','pModes'),mine=make('div'),forecast=make('div');
    bar.setAttribute('role','group');bar.setAttribute('aria-label','Prediction views');
    const personal=action('Your predictions',()=>choose(false),'');
    const outlook=action('Monthly forecast',()=>choose(true),'');
    personal.id='pMine';outlook.id='pForecast';
    personal.prepend(toolIcon('predict'));outlook.prepend(toolIcon('rankings'));
    bar.append(personal,outlook);parent.append(bar,mine,forecast);
    function choose(auto){
      personal.setAttribute('aria-pressed',String(!auto));
      outlook.setAttribute('aria-pressed',String(auto));
      mine.hidden=auto;forecast.hidden=!auto;
      if(auto&&!forecast.childElementCount)MonthForecast.render(forecast);
    }
    choose(false);
    renderGuesses(mine);
  }
  globalThis.predictSite=site=>{
    if(!site||isMasked(site))return;
    if(view!=='predict'){view='predict';displayView()}
    $('pMine').click();
    const field=$('pDomain');
    field.value=site;field.dispatchEvent(new Event('input'));
    $('pGuess').focus();$('pGuess').select();
    $('pGuess').scrollIntoView({block:'nearest'});
  };
  function renderGuesses(parent){
    const page=make('section','predictions'),grid=make('div','pGrid'),form=make('form','pForm');
    const poster=make('div','pPoster');
    poster.setAttribute('aria-label','Prediction preview');
    const site=make('input');site.id='pDomain';site.autocomplete='off';site.required=true;
    site.maxLength=253;site.placeholder='example.com';site.spellcheck=false;site.setAttribute('list','pChoices');
    const suggestions=make('datalist');suggestions.id='pChoices';
    for(const row of (current?.detail?.ranks||current?.top||[]).slice(0,150)){
      if(!isMasked(row.site))suggestions.append(new Option(row.site,row.site));
    }
    site.value=suggestions.options[0]?.value||'';
    const now=new Date();
    const due=make('input');due.type='date';due.id='pDue';due.required=true;due.min=dateAdd(dateISO(now),1);due.max='9999-12-31';
    due.value=dateISO(anniversary(now));
    const count=number(1600);count.id='pGuess';
    const approx=make('button','pSwitch');approx.id='pApprox';approx.type='button';
    approx.setAttribute('role','switch');approx.setAttribute('aria-label','Approximate prediction');
    const step=make('select');step.id='pStep';step.setAttribute('aria-label','Round guess to nearest');
    for(const n of [100,200,300,400,500])step.append(new Option('Nearest '+n,n));
    step.value=settings.step;
    const help=make('div','pHint'),warning=make('p','pWarn');warning.setAttribute('role','alert');
    const scale=make('details','pScale'),table=make('dl');
    scale.append(make('summary','','See all 8 messages'),table);
    tiers.forEach(([n,text],i)=>{
      const lo=i?tiers[i-1][0]+1:0;
      const range=n===0?'Exact match':n===Infinity?'Over 500 off':lo+'–'+n+' off';
      table.append(make('dt','',range),make('dd','',text));
    });
    const pace=make('p','pPace'),hit=make('div','pHit');
    const art=make('div','pArt');
    const orb=make('img');orb.alt='';orb.src=themeArt(prefs.theme);
    art.append(orb);
    const headline=make('div','pPosterHead');
    const when=make('b'),where=make('div','pWhere'),ticket=make('div','pTicket');
    headline.append(make('span','','OPEN ON'),when);
    ticket.append(where,hit,make('b','','new visits'));
    poster.append(headline,art,ticket);
    const currentMonth=live[todayKey()];
    const stamp=currentMonth?new Date(currentMonth.captured):now;
    const estimates=currentMonth&& !demo?MonthForecast.estimate(currentMonth,{
      day:stamp.getDate(),partial:1-((stamp.getHours()*60+stamp.getMinutes())*60+stamp.getSeconds())/86400,
      first:engine.first.startsWith(currentMonth.key)?Number(engine.first.slice(8)):1
    }):null;
    const key=()=>{
      const text=site.value.trim();
      if(!text||/\s/.test(text))return '';
      const method=prefs.hostMode?siteHostForURL:siteForURL;
      const s=method(/^https?:\/\//i.test(text)?text:'https://'+text);
      return s&&(s.includes('.')||s.startsWith('[')||s==='localhost')?s:'';
    };
    function data(){
      return {site:key(),hostMode:!!prefs.hostMode,approx:settings.approx,step:settings.approx?Number(step.value):1,
        target:rounded(count.valueAsNumber,settings.approx,Number(step.value)),due:due.value,
        deadline:new Date(due.value+'T00:00:00').getTime(),baseline:0};
    }
    function update(){
      const item=data();
      const valid=count.validity.valid;
      where.textContent=displaySite(item.site)||'Pick a website';
      when.textContent=due.validity.valid?pretty(item.due):'Pick a date';
      hit.textContent=valid?targetString(item):'…';
      hit.style.fontSize=Math.min(21,148/hit.textContent.length)+'cqw';
      approx.replaceChildren(make('span','','~'),make('b','',item.approx?'Approximate':'Exact'),make('i'));
      approx.setAttribute('aria-checked',String(item.approx));
      scale.hidden=step.hidden=!item.approx;
      help.textContent=item.approx?'Only your guess rounds. Your actual visits stay exact.':'Every visit counts. Only a perfect match gets it right.';
      const row=estimates?.ranked.find(r=>r.site===item.site);
      pace.textContent=row?'Estimated total for '+monthFormat.format(now)+' · '+fmt(row.projected)+' visits, including '+fmt(row.count)+' so far.':'';
      warning.textContent='';
    }
    function change(){
      settings.step=Number(step.value);
      update();
      if(!storeSetting('bw-predict',settings))warning.textContent='Could not save the default mode.';
    }
    approx.onclick=()=>{settings.approx=!settings.approx;change()};
    step.onchange=change;
    site.oninput=due.oninput=count.oninput=update;
    site.onchange=()=>{if(key())site.value=key();update()};
    const dates=make('div','pFlex');
    dates.append(field('Reveal date',due));
    for(const [label,d] of [['Next month',new Date(now.getFullYear(),now.getMonth()+1,1)],['In a year',anniversary(now)]]){
      const b=action(label,()=>{due.value=dateISO(d);update()},'outline');b.type='button';dates.append(b);
    }
    const numbers=make('div','pFlex');
    numbers.append(field('Visit guess',count),approx,step);
    const save=make('button','primary',demo?'Save sample prediction':'Save prediction');
    save.type='submit';save.id='pSave';save.append(arrow());
    const preview=action('Try a result',()=>{
      if(!count.reportValidity()||!due.reportValidity())return;
      const item=data();if(!item.site)item.site='example.com';
      tryScore(item);
    },'outline');preview.type='button';preview.id='pTry';
    const buttons=make('div','actions');buttons.append(save,preview);
    const note=make('p','pNote',demo?'Sample only. Simulate the result right away without reading any history.':
      'Saving starts local background checks for this site until midnight at the start of your date. Remove the prediction to stop. Nothing is uploaded.');
    form.append(make('h1','','Make a prediction'),make('p','pLead','How many new visits will you make between now and your reveal date?'),
      field(prefs.hostMode?'Website · single host':'Website · includes subdomains',site),suggestions,pace,dates,numbers,help,scale,note,warning,buttons);
    form.onsubmit=async e=>{
      e.preventDefault();
      if(save.disabled)return;
      const item=data();
      if(!item.site){warning.textContent='Enter a website such as youtube.com.';return}
      if(!demo&&!access){warning.textContent='Connect history before saving a prediction.';return}
      if(item.deadline<=Date.now()){warning.textContent='Pick a future date.';return}
      const sample=demo;
      save.disabled=true;
      try{
        item.id=crypto.randomUUID();
        if(sample)sampleRows.unshift({...item,created:Date.now(),done:false,count:0});
        else await VisitCounter.add(item);
        if(sample!==demo)return;
        const listing=host;
        await paintList();
        if(listing&&host===listing)listing.scrollIntoView({behavior:'instant',block:'nearest'});
        toast(sample?'Sample saved. Try “Simulate result”.':'Saved on this device · '+pretty(item.due));
      }catch{warning.textContent='Could not save. Check history access and available local storage.'}
      finally{save.disabled=false}
    };
    host=make('div','pShelf');
    grid.append(poster,form);page.append(grid,host);parent.append(page);
    update();paintList();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'&&!demo&&!portal.open)check();
  });
  globalThis.Predictions={render,check,reset(){++scan;clearTimeout(nextCheck);pref();$('myPredictions').hidden=true},unmount(){host=null}};
})();

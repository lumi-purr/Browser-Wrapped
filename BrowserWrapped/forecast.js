// Forecasts operate on the already filtered, masked recap. They do not
// schedule checks or store guesses. A replay only sees the selected prefix.
(() => {
  'use strict';
  const labels=new Intl.Collator('en');
  function estimate(month,{day,first=1,partial=0,window=7}){
    // Day is the last day included. partial is the fraction of the current
    // day that has yet to elapse. Omit the partial day from the pace sample.
    const length=month.days.length;
    const through=day-(partial>0?1:0);
    const start=Math.max(first,through-window+1);
    const size=through-start+1;
    const left=length-day+partial;
    if(!Number.isInteger(day)||day<1||day>length||size<3||left<=0||
       month.days.slice(first-1,through).filter(Boolean).length<2)return null;
    const rows=[];
    const series=month.detail.series;
    for(const {site} of month.detail.ranks){
      let count=0, recent=0;
      for(const [index,n] of series.sparse(site)){
        if(index>=day)continue;
        count+=n;
        if(index>=start-1&&index<through)recent+=n;
      }
      if(count>0)rows.push({site,count,recent,projected:count+Math.round(recent*left/size)});
    }
    const order=field=>(a,b)=>b[field]-a[field]||labels.compare(a.site,b.site);
    const ranked=rows.sort(order('count'));
    ranked.forEach((r,i)=>r.rank=i+1);
    const current=ranked.slice(0,5);
    ranked.sort(order('projected'));
    const top=ranked.slice(0,5);
    top.forEach((r,i)=>{r.finish=i+1;r.delta=r.rank-r.finish});
    if(!top.length)return null;
    const mover=top.find((r,i)=>r.delta>0&&r.projected>current[i].projected&&r.count<current[i].count);
    const rival=mover?current[mover.finish-1]:null;
    return {top,current,mover,rival,day,through,start,size,left,ranked};
  }
  globalThis.MonthForecast={estimate};
  if(typeof document==='undefined')return;
  const shortDay=iso=>asDate(iso).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const dateAt=(m,n)=>m.key+'-'+String(n).padStart(2,'0');
  const hidden=s=>isMasked(s);
  function raceNote(model){
    const {top,mover,rival}=model;
    const [lead,next]=top;
    const fmtSite=s=>displaySite(s);
    if(mover){
      const gap=mover.projected-rival.projected;
      return {title:mover.finish===1?'A new #1?':'A change at #'+mover.finish+'?',
        detail:fmtSite(mover.site)+' could pass '+fmtSite(rival.site)+' for #'+mover.finish+' by '+fmt(gap)+(gap===1?' visit.':' visits.'),focus:mover};
    }
    if(!next)return {title:'Flying solo',detail:fmtSite(lead.site)+' is the only site with recorded visits so far.',focus:lead};
    const gap=lead.projected-next.projected;
    if(!gap)return {title:'A tie at the top?',detail:fmtSite(lead.site)+' and '+fmtSite(next.site)+' could both finish with '+fmt(lead.projected)+' visits.',focus:lead};
    const held=lead.rank===1&&lead.count>next.count;
    return {title:held&&gap>Math.max(5,lead.projected*.2)?'Way out front':gap<lead.projected*.05?'Too close to call':'The race for #1',
      detail:fmtSite(lead.site)+' could finish '+fmt(gap)+(gap===1?' visit':' visits')+' ahead of '+fmtSite(next.site)+'.',focus:lead};
  }
  function windowsFor(m){
    const stamp=new Date(m.captured);
    const first=engine?.first?.startsWith(m.key)?Number(engine.first.slice(8)):1;
    const today=HistoryRecap.monthKey(stamp)===m.key;
    const length=m.days.length;
    if(!demo&&today){
      const partial=1-((stamp.getHours()*60+stamp.getMinutes())*60+stamp.getSeconds())/86400;
      return {day:stamp.getDate(),first,partial,replay:false,length};
    }
    return {day:Math.max(12,first+2),first,partial:0,replay:true,length};
  }
  function emblem(){
    const art=make('div','fcEmblem');art.setAttribute('aria-hidden','true');
    art.innerHTML=`<svg viewBox="0 0 360 126" fill="none">
      <g stroke="currentColor" stroke-width="1.7" transform="rotate(-13 139 64)">
        <ellipse cx="151" cy="65" rx="168" ry="37"/><ellipse cx="151" cy="65" rx="159" ry="31"/>
        <ellipse cx="151" cy="65" rx="150" ry="25"/><ellipse cx="151" cy="65" rx="141" ry="19"/>
      </g>
      <g fill="#fcf9ed" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
        <path d="m66 17 6 15 15 6-15 6-6 15-6-15-15-6 15-6Z"/>
        <path d="m289 61 5 15 16 6-16 6-5 16-6-16-15-6 15-6Z"/>
        <path d="m254 85 2 7 7 3-7 3-2 7-3-7-7-3 7-3Z"/>
      </g>
      <g transform="translate(161 65) rotate(-11)" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
        <path d="M-42 27 4-17l-27-3 10-23 71 5-10 70-24-1 4-29-47 47Z" fill="currentColor" transform="translate(1 5)"/>
        <path d="M-42 27 4-17l-27-3 10-23 71 5-10 70-24-1 4-29-47 47Z" fill="var(--lilac)"/>
        <path d="m-59 12 31-30m-16 2 9-9M-28 55l-8 8" stroke-linecap="round"/>
      </g>
    </svg>`;
    return art;
  }
  function render(host){
    const keys=Object.keys(live).filter(k=>live[k]?.detail).sort().reverse();
    const section=make('section','fcPage');
    const bar=make('div','fcBar'),title=make('div'),controls=make('div','fcControls');
    const heading=make('h1','','Monthly forecast'),subtitle=make('p','fcSub');
    title.append(heading,subtitle);
    const select=make('select');select.id='fcMonth';select.setAttribute('aria-label','Forecast month');
    for(const k of keys)select.append(new Option(monthName(k)+(windowsFor(live[k]).replay?' · Replay':''),k));
    select.hidden=keys.length<2;
    const speed=make('select');speed.id='fcWindow';speed.setAttribute('aria-label','Estimate using');
    for(const [n,text] of [[7,'7-day pace'],[3,'3-day pace'],[31,'Month pace']])speed.append(new Option(text,n));
    controls.append(select,speed);bar.append(title,controls);
    const panel=make('div','fcView'),line=make('div','fcTimeline'),method=make('p','fcRule');
    const label=make('label','fcDate');label.htmlFor='fcCutoff';
    const slider=make('input');slider.type='range';slider.id='fcCutoff';
    const remaining=make('span','fcLeft');
    line.append(label,slider,remaining);
    section.append(bar,line,panel,method);host.replaceChildren(section);
    function empty(message){
      controls.hidden=!keys.length;line.hidden=true;speed.hidden=true;method.hidden=true;
      panel.replaceChildren(make('p','noHistory',message));
    }
    if(!keys.length){empty('Connect history to see pace estimates. Saved snapshots do not have daily site counts.');return}
    let month,win,compare=false;
    const scoreboard=make('div','fcBoard');
    const summary=make('div','fcFocus');
    const foot=make('div','fcFooter');
    const compareButton=action('See how it ended',()=>{compare=!compare;draw();compareButton.focus({preventScroll:true})},'outline');
    compareButton.id='fcCompare';
    const tabulate=make('div','fcRows');
    const intro=make('div','fcIntro');
    const renderRow=(row,model)=>{
      const r=make('div','fcRow'),who=make('div','fcWho'),badge=make('span','fcMove');
      const currentRank=make('span','fcRank',String(row.finish).padStart(2,'0'));
      const icon=make('img');icon.src=siteIcon(row.site);icon.alt='';
      const name=make('b','fcName',displaySite(row.site));name.title=name.textContent;
      const gain=row.delta;
      badge.textContent=gain===0?'=':(gain>0?'↑':'↓')+Math.abs(gain);
      badge.classList.add(gain>0?'fcUp':gain<0?'fcDown':'fcEven');
      badge.title='Rank so far · #'+row.rank;
      badge.setAttribute('aria-label','Projected rank '+row.finish+', currently '+row.rank);
      who.append(currentRank,icon,name,badge);
      const counts=make('div','fcTotals'),amount=make('strong','',fmt(row.projected));
      if(compare){
        const actual=month.detail.ranks.findIndex(r=>r.site===row.site);
        counts.append(amount,make('span','fcActual',fmt(month.detail.ranks[actual].count)+' · #'+(actual+1)));
      }else counts.append(make('span','',fmt(row.count)),amount);
      const track=make('div','fcTrack'),bar=make('div','fcGain'),solid=make('div','fcNow');
      bar.style.width=(100*row.projected/model.top[0].projected)+'%';
      solid.style.width=(row.count/row.projected*100)+'%';
      bar.style.setProperty('--fc-accent',palette[row.finish-1]);bar.append(solid);track.append(bar);
      r.append(who,counts,track);return r;
    };
    let model;
    function draw(){
      const day=win.replay?Number(slider.value):win.day;
      const iso=dateAt(month,day);
      const cutoff=shortDay(iso);
      label.textContent='Through '+cutoff;
      remaining.textContent=(win.length-day)+(win.length-day===1?' day left':' days left');
      slider.setAttribute('aria-valuetext',cutoff);
      const span=Number(speed.value);
      subtitle.textContent=win.replay?'Replay · See what the numbers suggested on '+cutoff+'.':'Estimated from visits recorded through '+cutoff+'.';
      model=estimate(month,{day,first:win.first,partial:win.partial,window:span});
      if(!model){
        method.hidden=true;
        panel.replaceChildren(make('p','noHistory','Estimates need 3 complete days with visits on at least 2 of them. '+(win.replay?'Move the slider forward or try another month.':'Check back later or replay a previous month.')));
        return;
      }
      method.hidden=false;
      const pick=raceNote(model);
      const lead=pick.focus;
      const date=shortDay(dateAt(month,win.length));
      const reduced=make('div','fcFlag');
      reduced.append(make('b','','MONTH END'),make('b','',date.toUpperCase()));
      const copy=make('div','fcCopy'),fact=make('p','fcFact',pick.detail);
      copy.append(make('h2','',pick.title),fact);
      const tag=make('div','fcTag');
      tag.append(make('span','',displaySite(lead.site)),make('b','',fmt(lead.projected)+' est. visits'));
      summary.replaceChildren(reduced,emblem(),copy,tag);
      const what=make('div','fcNumbers');
      what.append(make('span','',compare?'Estimate':'So far'),make('span','',compare?'Actual · rank':'Estimate'));
      intro.replaceChildren(make('h2','',model.top.length===1?'Projected leader':'Projected top '+model.top.length),what);
      tabulate.replaceChildren(...model.top.map(r=>renderRow(r,model)));
      const key=make('div','fcKey');
      key.append(make('span','','Recorded'),make('span','','Estimated extra'));
      foot.replaceChildren(key);
      if(win.replay){
        compareButton.textContent=compare?'Hide actuals':'See how it ended';
        compareButton.setAttribute('aria-pressed',String(compare));
        foot.append(compareButton);
      }else if(!hidden(lead.site)){
        foot.append(action('Make a prediction',()=>globalThis.predictSite(lead.site),'outline'));
      }
      scoreboard.replaceChildren(intro,tabulate,foot);
      if(!panel.contains(summary))panel.replaceChildren(summary,scoreboard);
      method.textContent='Estimate · Adds the daily average from '+shortDay(dateAt(month,model.start))+' to '+shortDay(dateAt(month,model.through))+
        ' to each remaining day. Arrows compare projected positions with ranks so far. Missing visits can affect estimates.'+
        (compare?' Actuals use the available history for the full month.':'');
    }
    function change(){
      compare=false;
      month=live[select.value];win=windowsFor(month);
      const max=win.length-1, min=win.first+2;
      if(win.replay&&min>max){
        subtitle.textContent='Replay · '+monthName(month.key);
        empty('This month has too little history for a replay. Try a different month.');return;
      }
      line.hidden=!win.replay;speed.hidden=false;
      slider.min=min;slider.max=max;slider.value=win.day;
      draw();
    }
    select.onchange=change;speed.onchange=draw;slider.oninput=draw;
    change();
  }
  globalThis.MonthForecast.render=render;
})();

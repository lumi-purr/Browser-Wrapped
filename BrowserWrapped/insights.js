'use strict';
const Insights = (() => {
  const visits=n=>fmt(n)+(n===1?' visit':' visits');
  const dayLabel=iso=>asDate(iso).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  const shortDay=iso=>short.format(asDate(iso))+' '+asDate(iso).getDate();
  const monthKeys=()=>Object.keys(live).filter(k=>live[k]?.detail).sort();
  const rank=(m,site)=>m.detail.ranks.findIndex(r=>r.site===site)+1;

  // Reuse the full (unsearched) ranking. For a month in progress, compare
  // through the same day number, capped at the end of the previous month.
  const comparisons=new WeakMap();
  function comparison(m){
    if(periodKind(m)!=='month')return;
    if(comparisons.has(m))return comparisons.get(m);
    const last=dateAdd(m.detail.start,-1), first=last.slice(0,8)+'01';
    const prev=live[last.slice(0,7)];
    if(!prev?.detail || engine.first>first)return;
    const cutoff=dateISO(new Date(m.captured));
    const until=cutoff<m.detail.end ? first.slice(0,8)+cutoff.slice(8) : last;
    const prior=until<last ? engine.range(first,until,excluded) : prev;
    // Avoid implying a trend from a nearly empty or truncated comparison.
    if(!prior || prior.days.filter(Boolean).length<Math.min(3,prior.days.length))return;
    const before=new Map(prior.detail.ranks.map(({site},i)=>[site,i+1]));
    const label=spanName(first,prior.detail.end);
    const deltas=new Map();
    m.detail.ranks.forEach(({site},i)=>{
      const old=before.get(site);
      if(old)deltas.set(site,{change:old-i-1,old,label});
    });
    comparisons.set(m,deltas);
    return deltas;
  }

  function decorate(root,m){
    if(!engine || !m?.detail || showingSaved)return;
    const changes=comparison(m);
    root.querySelectorAll('.rankRow, .fullRank').forEach(row=>{
      const site=row.dataset.site;
      const name=row.querySelector('.domain, .rankLabel');
      if(!site || !name || isMasked(site) || row.querySelector('.insSite'))return;
      const button=make('button','insSite');
      button.type='button';
      button.setAttribute('aria-haspopup','dialog');
      name.replaceWith(button);
      name.removeAttribute('title');
      button.append(name);
      let description='Explore '+displaySite(site);
      const delta=changes?.get(site);
      if(delta){
        const {change,old,label}=delta;
        const amount=Math.abs(change);
        const text=change>0?'Up':change<0?'Down':'Unchanged';
        const icon=change>0?'↑':change<0?'↓':'=';
        const badge=make('span','insDelta '+(change>0?'insUp':change<0?'insDown':''),icon+(amount?fmt(amount):''));
        badge.setAttribute('aria-hidden','true');
        button.append(badge);
        description+=' · '+text+(amount?' '+fmt(amount)+(amount===1?' place':' places'):'')+' from #'+fmt(old)+' in '+label;
      }
      button.title=description;
      button.setAttribute('aria-label',description);
      button.onclick=()=>{
        if(!isMasked(site) && m===current && engine && !showingSaved)open(m,site);
      };
    });
  }

  function stats(counts,dates){
    let active=0,streak=0,best=0,peak=0,total=0;
    counts.forEach((n,i)=>{
      if(n>counts[peak])peak=i;
      if(n)active++;
      total+=n;
      streak=n?streak+1:0;
      best=Math.max(streak,best);
    });
    const list=make('dl','insStats');
    const spansYears=dates[0]?.slice(0,4)!==dates.at(-1)?.slice(0,4);
    const peakLabel=total?shortDay(dates[peak])+(spansYears?', '+dates[peak].slice(0,4):''):'No activity';
    for(const [name,value] of [['Visits',fmt(total)],['Active days',fmt(active)],['Longest streak',fmt(best)+(best===1?' day':' days')],['Peak day',peakLabel]]){
      const cell=make('div');
      cell.append(make('dt','',name),make('dd','',value));
      list.append(cell);
    }
    return {list,peak,total};
  }

  // A single tab stop per chart. Arrow keys move one cell at a time,
  // with up/down for adjoining days in the Monday-first calendar.
  function explore(chart,items,initial,readout,calendar=false){
    chart.setAttribute('role','group');
    chart.setAttribute('aria-label',(calendar?'Calendar':'Visits')+'. Use the arrow keys to explore.');
    const cells=Array.from(chart.querySelectorAll('button'));
    let selected;
    function select(i){
      const b=cells[i];
      if(!b || b===selected)return;
      if(selected){selected.tabIndex=-1;selected.removeAttribute('aria-current')}
      selected=b;
      selected.tabIndex=0;
      b.setAttribute('aria-current','true');
      readout.textContent=items[i];
    }
    cells.forEach((b,i)=>{
      b.tabIndex=-1;
      b.type='button';
      b.setAttribute('aria-label',items[i]);
      b.onfocus=b.onclick=()=>select(i);
      b.onpointerenter=e=>{
        if(e.pointerType==='mouse')select(i);
      };
      b.onkeydown=e=>{
        const step=calendar?7:1;
        const target={Home:0,End:cells.length-1,ArrowLeft:i-step,ArrowRight:i+step,ArrowUp:i-1,ArrowDown:i+1}[e.key];
        if(target==null)return;
        e.preventDefault();
        cells[Math.max(0,Math.min(cells.length-1,target))].focus();
      };
    });
    select(initial);
  }

  function activity(m,site){
    const cutoff=dateISO(new Date(m.captured)),first=dateISO(new Date(m.allTime.first));
    const full=m.detail.dates,dates=full.filter(day=>day>=first && day<=cutoff);
    const offset=full.indexOf(dates[0]);
    const counts=m.detail.series.get(site).slice(offset,offset+dates.length);
    const {list,peak}=stats(counts,dates);
    const part=make('div','insActivity');
    const top=make('div','insHead');
    const out=make('span','insReadout');
    const chart=make('div','insBars');
    const unit=dates.length<=42?'Daily':dates.length<=294?'Weekly':'Monthly';
    const buckets=[];
    dates.forEach((iso,i)=>{
      const key=unit==='Daily'?iso:unit==='Weekly'?fromMonday(iso):iso.slice(0,7);
      if(key!==buckets.at(-1)?.key)buckets.push({key,start:iso,n:0,known:0,gaps:0});
      const bucket=buckets.at(-1);
      bucket.end=iso;
      bucket.n+=counts[i];
      if(live[iso.slice(0,7)]?.detail)bucket.known++;else bucket.gaps++;
    });
    const high=Math.max(...buckets.map(b=>b.n));
    for(const {n,known} of buckets){
      const button=make('button'), fill=make('span');
      fill.style.height=(high?100*n/high:0)+'%';
      if(!n)fill.className=known?'insEmpty':'insMissing';
      button.append(fill);
      chart.append(button);
    }
    const captions=buckets.map(b=>{
      const range=b.start===b.end?dayLabel(b.start):spanName(b.start,b.end);
      return range+' · '+(!b.known?'No history':visits(b.n)+(b.gaps?' · Partial history':''));
    });
    const highlight=buckets.findIndex(b=>b.start<=dates[peak] && dates[peak]<=b.end);
    explore(chart,captions,highlight,out);
    top.append(make('h3','',unit+' visits'),out);
    const ends=make('div','insHead insSmall');
    const axis=dates[0].slice(0,4)===dates.at(-1).slice(0,4) ? dayLabel : iso=>periodFormats.format(asDate(iso));
    ends.append(make('span','',axis(dates[0])));
    if(dates.length>1)ends.append(make('span','',axis(dates.at(-1))));
    part.append(list,top,chart,ends);
    return part;
  }

  // Ranks come from the complete, filtered monthly list. A gap in the
  // browser's history is different from a month with visits to other sites.
  function history(m,site){
    const box=make('section','insHistory'),head=make('div','insHead');
    const heading=make('h3','','Ranking history');
    heading.id='insHistoryHeading';
    head.append(heading);
    const keys=monthKeys().reverse();
    if(!keys.length)return box;
    const first=dateISO(new Date(live[keys.at(-1)].allTime.first));
    const timeline=[];
    for(let key=keys[0];key>=keys.at(-1);key=dateAdd(key+'-01',-1).slice(0,7)){
      const v=live[key],r=v?.detail ? rank(v,site) : null;
      const count=r ? v.detail.ranks[r-1].count : null;
      const notes=[];
      if(v?.detail){
        const cutoff=dateISO(new Date(v.captured));
        if(first>v.detail.start)notes.push('From '+shortDay(first));
        if(cutoff<v.detail.end)notes.push('Through '+shortDay(cutoff));
      }
      timeline.push({key,r,count,notes});
    }
    const high=Math.max(...timeline.map(row=>row.count||0));
    const table=make('table','insRanks');
    table.id='insRanks';
    table.setAttribute('aria-labelledby',heading.id);
    const labels=table.createTHead().insertRow();
    for(const name of ['Month','Rank','Visits']){
      const th=make('th','',name);
      th.scope='col';
      labels.append(th);
    }
    const body=table.createTBody();
    const selected=periodKind(m)==='month'?m.key:null;
    const index=timeline.findIndex(row=>row.key===selected);
    const start=index<5 ? 0 : Math.min(index-2,timeline.length-5);
    const toggle=make('button','insExpand');
    toggle.type='button';
    toggle.setAttribute('aria-controls',table.id);
    function draw(all){
      toggle.setAttribute('aria-expanded',String(all));
      toggle.textContent=all?'Show fewer months':'Show all '+fmt(timeline.length)+' months';
      body.replaceChildren();
      for(const {key,r,count,notes} of all?timeline:timeline.slice(start,start+5)){
        const row=make('tr','insLine'),month=make('th','',monthName(key));
        month.scope='row';
        if(key===selected)row.setAttribute('aria-current','true');
        const details=key===selected ? ['Selected',...notes] : notes;
        if(details.length)month.append(make('small','',details.join(' · ')));
        row.append(month);
        if(!r){
          const status=make('td','insAbsent',r===null?'No history':'No visits');
          status.colSpan=2;
          row.append(status);
        }else{
          const pos=make('td','insPosition','#'+fmt(r));
          const value=make('td','insVolume');
          const track=make('span','insMeter'),fill=make('i');
          track.setAttribute('aria-hidden','true');
          fill.style.width=(count/high*100)+'%';
          track.append(fill);
          value.append(track,make('b','',fmt(count)));
          row.append(pos,value);
        }
        body.append(row);
      }
    }
    if(timeline.length>5){
      head.append(toggle);
      toggle.onclick=()=>draw(toggle.getAttribute('aria-expanded')!=='true');
    }
    draw(false);
    box.append(head,table);
    return box;
  }

  function busiest(m,site){
    const rows=make('section','insBusiest');
    rows.append(make('h3','','Busiest days'));
    const dates=m.detail.dates;
    const main=m.detail.series.get(site).map((n,i)=>({n,date:dates[i]}))
      .filter(day=>day.n>0).sort((a,b)=>b.n-a.n || a.date.localeCompare(b.date)).slice(0,5);
    const spansYears=dates[0].slice(0,4)!==dates.at(-1).slice(0,4);
    for(const {n,date} of main){
      const line=make('div','insLine');
      const label=make('time','',dayLabel(date)+(spansYears?', '+date.slice(0,4):''));
      label.dateTime=date;
      line.append(label,make('b','',visits(n)));
      rows.append(line);
    }
    return rows;
  }

  function pages(m,site){
    const box=make('div','insPages');
    box.append(make('h3','','Top pages'));
    const rows=engine.pages?.(site,m.detail.start,m.detail.end,excluded)
      ?? m.story?.bySite?.find(r=>r.site===site)?.pages ?? [];
    const safe=rows.filter(p=>p.site===site && !isMasked(p.site));
    for(const p of safe.slice(0,5)){
      const line=make('div','insLine');
      const label=p.page.startsWith(site+'/') ? p.page.slice(site.length) : p.page;
      const page=make('span','',label);
      page.title=label;
      line.append(page,make('b','',visits(p.count)));
      box.append(line);
    }
    if(!safe.length)box.append(make('p','insSmall','No recognized page groups in this period.'));
    return box;
  }

  function calendar(host,site){
    const keys=monthKeys();
    if(!keys.length)return;
    const years=[...new Set(keys.map(k=>k.slice(0,4)))].reverse();
    const requested=current?.detail?.end.slice(0,4);
    const select=make('select','insYear');
    select.setAttribute('aria-label','Calendar year');
    for(const y of years)select.append(new Option(y,y));
    if(years.includes(requested))select.value=requested;
    const heading=make('div','insHead');
    heading.append(make(site?'h3':'h2','',site?'Year in visits':'Your year in visits'),select);
    const panel=make('div','insCalendar'),body=make('div');
    panel.append(heading,body);
    host.append(panel);
    const first=dateISO(new Date(live[keys[0]].allTime.first));
    const cutoff=dateISO(new Date(live[keys.at(-1)].captured));
    function render(){
      const y=select.value;
      const byDate=new Map();
      for(const k of keys.filter(k=>k.startsWith(y+'-'))){
        const m=live[k],values=site?m.detail.series.get(site):m.days;
        if(values)m.detail.dates.forEach((iso,i)=>byDate.set(iso,values[i]));
      }
      const dates=[];
      for(let day=y+'-01-01';day<=y+'-12-31';day=dateAdd(day,1))dates.push(day);
      const counts=dates.map(day=>byDate.get(day)||0);
      const {list,peak,total}=stats(counts,dates);
      const offset=(asDate(dates[0]).getDay()+6)%7;
      const weeks=Math.ceil((offset+dates.length)/7);
      const scroll=make('div','insScroll');
      const grid=make('div','insGrid');
      grid.style.gridTemplateColumns='28px repeat('+weeks+', minmax(0,1fr))';
      function place(node,column,row,span=1){
        node.style.gridColumn=column+' / span '+span;
        node.style.gridRow=String(row);
        grid.append(node);
      }
      ['Mon','Wed','Fri','Sun'].forEach((day,i)=>place(make('span','',day),1,2+i*2));
      const captions=[];
      dates.forEach((day,i)=>{
        const col=2+Math.floor((i+offset)/7);
        if(day.endsWith('-01'))place(make('span','',short.format(asDate(day))),col,1,3);
        const n=counts[i],known=day>=first && day<=cutoff && !!live[day.slice(0,7)]?.detail;
        const level=!known?'Gap':n?Math.min(4,Math.ceil(4*Math.sqrt(n/counts[peak]))):0;
        const cell=make('button','insCell insLv'+level);
        captions.push(dayLabel(day)+' · '+(day>cutoff?'Upcoming':day<first?'Before available history':!known?'No history':visits(n)));
        place(cell,col,2+(i+offset)%7);
      });
      const foot=make('div','insHead');
      const out=make('span','insReadout');
      const legend=make('div','insLegend');
      legend.append('Less');
      for(let i=0;i<5;i++)legend.append(make('i','insLv'+i));
      legend.append('More');
      foot.append(out,legend);
      const focus=total?peak:Math.max(0,dates.findIndex(d=>d>=first));
      explore(grid,captions,focus,out,true);
      scroll.append(grid);
      body.replaceChildren(list,scroll,foot);
      if(first>dates[0] || cutoff<dates.at(-1)){
        const a=first>dates[0]?first:dates[0],b=cutoff<dates.at(-1)?cutoff:dates.at(-1);
        body.append(make('p','insSmall insNote','Available history · '+spanName(a,b)));
      }
      // Center the chosen day inside the calendar on narrow displays.
      const cell=grid.querySelector('[aria-current]');
      scroll.scrollLeft=cell.offsetLeft-scroll.clientWidth/2;
    }
    select.onchange=render;
    render();
  }

  function open(m,site){
    if(isMasked(site) || !m.detail.series.has(site) || !rank(m,site))return;
    const box=make('dialog','insDialog');
    const top=make('div','insHead insHeading'), img=make('img');
    img.src=siteIcon(site);img.alt='';
    const cap=make('div'), title=make('h2','',displaySite(site));
    title.id='insTitle';
    box.setAttribute('aria-labelledby',title.id);
    cap.append(title,make('div','insSmall',periodTitle(m)+' · Ranked #'+fmt(rank(m,site))));
    const close=make('button','circle','×');
    close.setAttribute('aria-label','Close site details');
    close.onclick=()=>box.close();
    close.autofocus=true;
    top.append(img,cap);
    if(typeof globalThis.predictSite==='function'){
      const predict=make('button','insPredict','Predict visits');
      predict.type='button';
      predict.onclick=()=>{
        box.close();
        if(engine && m===current && !showingSaved && !isMasked(site))globalThis.predictSite(site);
      };
      top.append(predict);
    }
    top.append(close);
    const split=make('div','insSplit');
    split.append(busiest(m,site),pages(m,site));
    box.append(top,activity(m,site),split,history(m,site));
    box.onclose=()=>box.remove();
    box.onclick=e=>{
      if(e.target!==box)return;
      const r=box.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
    };
    document.body.append(box);
    box.showModal();
    calendar(box,site);
  }
  function year(host){
    host.replaceChildren();
    if(!engine || !monthKeys().length || showingSaved){
      host.append(make('p','insSmall','Open the latest history to see your year in visits.'));
      return;
    }
    calendar(host);
  }
  return {decorate,year};
})();

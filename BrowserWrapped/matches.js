// Local replay and head-to-head views. All data belongs to the active filtered period.
(() => {
  'use strict';
  let cleanup;
  const siteOrder = new Intl.Collator('en').compare;
  const byScore = (a,b) => b.count-a.count || siteOrder(a.site,b.site);
  const shortDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'});
  const monthYear = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'});
  const civil = iso => new Date(iso+'T12:00:00');
  const dateName = iso => shortDate.format(civil(iso));
  const plural = (n,unit) => fmt(n)+' '+unit+(n===1?'':'s');
  const pad = n => String(n).padStart(2,'0');
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));

  function icon(name) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#'+name);svg.setAttribute('aria-hidden','true');
    svg.append(use);return svg;
  }
  function logo(site) {
    const img=make('img','bwM-icon');
    img.alt='';img.src=siteIcon(site);return img;
  }
  function describe(el,name) {
    el.setAttribute('aria-label',name);
    el.title=name;
    return el;
  }
  function button(cls,label,cb,glyph) {
    const el=describe(make('button',cls),label);
    el.type='button';
    if(glyph)el.append(icon(glyph));
    el.onclick=cb;
    return el;
  }
  function heading(host,title,description){
    const head=make('div','bwM-head');
    const copy=make('div');
    copy.append(make('h1','bwM-title',title),make('p','bwM-caption',description));
    head.append(copy);host.append(head);
    return head;
  }

  // Only sites that gained a visit or finished in yesterday's top five can
  // enter today's top five. Preserve exact counts even when a site re-enters.
  function standings(detail,days) {
    const changes=Array.from({length:days.length},()=>[]);
    const colors=['var(--mint)','var(--lilac)','#ff9a77','#81dfea','#ff9dce','#fbd26d','#83e9bb'];
    const totals=new Map();
    const positions=[];
    const note=(id,day,n)=>{
      if(day<days.length && n>0)changes[day].push([id,n]);
    };
    detail.ranks.forEach(({site},id)=>{
      if(detail.series.sparse){
        for(const [day,n] of detail.series.sparse(site)) note(id,day,n);
      } else {
        detail.series.get(site).forEach((n,day)=>note(id,day,n));
      }
    });
    let leaders=[];
    for(const updates of changes){
      const next=new Map(leaders.map(x=>[x.id,x]));
      for(const [id,n] of updates){
        const count=(totals.get(id)||0)+n;
        totals.set(id,count);
        next.set(id,{id,site:detail.ranks[id].site,color:next.get(id)?.color,count});
      }
      leaders=Array.from(next.values()).sort(byScore).slice(0,5);
      // Keep colors attached to moving bars and avoid collisions on entry.
      for(const row of leaders) {
        if(row.color)continue;
        const preferred=colors[row.id%colors.length];
        row.color=[preferred,...colors].find(c=>!leaders.some(other=>other.color===c));
      }
      positions.push(leaders);
    }
    return positions;
  }
  function race(host,detail,days,range,signal){
    const frames=standings(detail,days);
    const last=days.length-1;
    const first=Math.max(0,frames.findIndex(f=>f.length));
    const size=Math.min(5,detail.ranks.length);
    const head=heading(host,'Leaderboard race','Cumulative visits  ·  '+range);
    const flag=make('div','bwM-flag');
    const date=make('time');
    flag.append(date);head.append(flag);
    const board=make('div','bwM-board');
    board.style.setProperty('--slots',size);
    board.setAttribute('role','list');
    board.setAttribute('aria-label','Most visited sites to date');
    const empty=make('p','bwM-empty','No visits yet in this period.');
    const controls=make('div','bwM-controls');
    const play=button('primary bwM-play','Play race',toggle);
    const start=first===last?Math.max(0,last-1):first;
    const restart=button('circle','Restart race',()=>{pause();renderDay(start,false)},'refresh');
    const track=make('div','bwM-track');
    const slider=make('input','bwM-progress');
    slider.type='range';slider.min='0';slider.max=String(last);slider.step='1';
    slider.setAttribute('aria-label','Race date');
    const marker=make('span','bwM-marker');
    const speed=make('select','bwM-speed');
    speed.setAttribute('aria-label','Playback speed');
    for(const rate of [.5,1,2,4])speed.append(new Option(rate+'×',String(rate),false,rate===1));
    track.append(slider,marker);
    controls.append(play,restart,track,speed);
    board.append(empty);
    host.append(board,controls);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let day=-1, playing=false, request=0, timestamp=0, part=0;
    const rows=new Map();
    // Sample longer spans during playback. Scrubbing always moves one day.
    const step=Math.max(1,Math.ceil((last-start)/365));
    const duration=clamp(21000/Math.max(1,(last-start)/step),95,1150);
    const speedMs=()=>duration/Number(speed.value);

    function paintButton(){
      const label=playing?'Pause':day===last?'Replay':'Play';
      if(play.textContent===label)return;
      play.replaceChildren(icon(playing?'pauseIcon':day===last?'refresh':'playIcon'),make('span','',label));
      describe(play,label+' race');
    }
    function renderDay(i,animate) {
      if(day===i)return;
      day=i;
      const live=frames[i];
      date.dateTime=days[i];date.textContent=dateName(days[i]);
      slider.value=String(i);slider.setAttribute('aria-valuetext',date.textContent);
      slider.style.setProperty('--played',(last?i/last*100:100)+'%');
      marker.textContent='Day '+fmt(i+1)+' / '+fmt(last+1);
      empty.hidden=live.length!==0;
      const transition=animate && !reduced.matches;
      board.style.setProperty('--tween',transition?Math.min(420,speedMs()*.93)+'ms':'0s');
      // Expire retired rows after a single outgoing frame. The board always
      // contains at most two snapshots regardless of the size of the history.
      for(const [id,r] of rows){
        if(live.some(entry=>entry.id===id))continue;
        if(!transition || !r.shown){
          r.box.remove();rows.delete(id);
        } else {
          r.box.style.setProperty('--slot',size);
          r.box.classList.add('bwM-out');
          r.box.setAttribute('aria-hidden','true');
          r.shown=false;
        }
      }
      let needsLayout=false;
      for(const entry of live){
        if(rows.has(entry.id))continue;
        const box=make('div','bwM-row bwM-out');
        box.setAttribute('role','listitem');
        box.style.setProperty('--slot',size);
        box.style.setProperty('--site',entry.color);
        const rank=make('span','bwM-rank');
        const name=make('span','bwM-site',entry.site);name.title=entry.site;
        const lane=make('div','bwM-lane');
        const fill=make('span');
        fill.style.transform='scaleX(0)';
        lane.append(fill);
        const count=make('strong','bwM-count');
        box.append(rank,logo(entry.site),name,lane,count);
        board.append(box);
        rows.set(entry.id,{box,rank,fill,count});
        needsLayout=true;
      }
      if(transition && needsLayout) void board.offsetWidth;
      live.forEach(({id,site,count},j)=>{
        const r=rows.get(id);
        r.shown=true;
        r.box.classList.remove('bwM-out');
        r.box.removeAttribute('aria-hidden');
        r.box.setAttribute('aria-label',(j+1)+'. '+site+', '+plural(count,'visit'));
        r.box.style.setProperty('--slot',j);
        r.box.style.zIndex=String(size-j);
        r.rank.textContent=pad(j+1);
        r.count.textContent=fmt(count);
        r.fill.style.transform='scaleX('+count/live[0].count+')';
      });
      paintButton();
    }
    function pause(){
      playing=false;cancelAnimationFrame(request);part=0;paintButton();
    }
    function advance(now){
      if(!playing || signal.aborted)return;
      part+=Math.min(130,Math.max(0,now-timestamp))/speedMs();
      timestamp=now;
      if(part>=1) {
        renderDay(Math.min(last,day+Math.floor(part)*step),true);
        part%=1;
      }
      if(day===last)pause();
      else request=requestAnimationFrame(advance);
    }
    function toggle(){
      if(playing){pause();return}
      if(day===last)renderDay(start,false);
      playing=true;paintButton();
      timestamp=performance.now();request=requestAnimationFrame(advance);
    }
    slider.oninput=()=>{pause();renderDay(Number(slider.value),false)};
    slider.onpointerdown=pause;
    signal.addEventListener('abort',pause,{once:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal});
    renderDay(first,false);
    if(!last){
      controls.hidden=true;
      host.append(make('p','bwM-caption','Choose more than one day to play a race.'));
    }
  }

  function picker(detail,side,onPick,signal) {
    const shell=make('div','bwM-picker');
    const open=button('bwM-change','Choose site '+side,()=>{if(menu.hidden)show();else close()});
    open.setAttribute('aria-expanded','false');
    const menu=make('div','bwM-menu');
    const query=make('input','bwM-query');
    const options=make('div','bwM-options');
    options.id='bwM-options-'+side;
    options.setAttribute('role','listbox');
    query.type='search';query.placeholder='Search all sites';query.autocomplete='off';query.spellcheck=false;
    query.setAttribute('aria-label','Search site '+side);
    query.setAttribute('role','combobox');
    query.setAttribute('aria-controls',options.id);
    query.setAttribute('aria-autocomplete','list');
    menu.hidden=true;
    const message=make('p','bwM-message');
    menu.append(query,options,message);
    shell.append(open,menu);
    let other,selected,items=[],cursor=0;
    function update(site,paired){
      selected=site;other=paired;
      const text=make('span','bwM-site',site);
      const arrow=icon('chev');arrow.classList.add('down');
      open.replaceChildren(logo(site),text,arrow);
      describe(open,'Change site '+side+' · '+site);
    }
    function close(){
      menu.hidden=true;
      open.setAttribute('aria-expanded','false');
      query.setAttribute('aria-expanded','false');
      query.removeAttribute('aria-activedescendant');
      options.replaceChildren();
    }
    function select(site){
      if(site===other)return;
      close();onPick(site);open.focus({preventScroll:true});
    }
    function highlight(i){
      if(!items.length)return;
      const buttons=options.children;
      if(buttons[cursor])buttons[cursor].removeAttribute('data-active');
      cursor=clamp(i,0,items.length-1);
      const option=buttons[cursor];option.dataset.active='true';
      query.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    function list(){
      options.replaceChildren();
      query.removeAttribute('aria-activedescendant');
      const needle=query.value.trim().toLowerCase();
      // Keep exact matches accessible even with many similar site names.
      items=needle!==other && detail.series.has(needle)?[needle]:[];
      for(const {site} of detail.ranks){
        if(site!==other && site!==needle && site.includes(needle))items.push(site);
        if(items.length===61)break;
      }
      const more=items.length>60;
      if(more)items.pop();
      items.forEach((site,i)=>{
        const opt=button('bwM-option',site,()=>select(site));
        opt.id=options.id+'-'+i;opt.tabIndex=-1;
        opt.setAttribute('role','option');opt.setAttribute('aria-selected',String(site===selected));
        opt.append(logo(site),make('span','bwM-site',site));
        options.append(opt);
      });
      message.hidden=items.length>0&&!more;
      message.textContent=more?'Type more to narrow the list.':needle===other?'Already on the other side.':'No matching sites.';
      options.scrollTop=0;highlight(0);
    }
    function show(){
      menu.hidden=false;open.setAttribute('aria-expanded','true');query.setAttribute('aria-expanded','true');
      query.value='';query.focus({preventScroll:true});list();
    }
    query.oninput=list;
    query.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();open.focus({preventScroll:true})}
      if(e.key==='Enter'&&items[cursor]){e.preventDefault();select(items[cursor])}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();highlight(cursor+(e.key==='ArrowDown'?1:-1));
      }
    };
    const outside=e=>{if(!menu.hidden&&!shell.contains(e.target))close()};
    document.addEventListener('pointerdown',outside,{signal});
    document.addEventListener('focusin',outside,{signal});
    return {shell,update};
  }

  function rivals(host,detail,days,range,signal){
    const head=heading(host,'Website rivals',range);
    if(detail.ranks.length<2){
      host.append(make('p','bwM-empty','Choose a period with two or more sites to compare daily wins.'));
      return;
    }
    const sides=detail.ranks.slice(0,2).map(r=>r.site);
    const scoreboard=make('div','bwM-score');
    const slots=['A','B'].map((letter,i)=>{
      const card=make('div','bwM-side bwM-side'+letter);
      const site=picker(detail,letter,newSite=>{sides[i]=newSite;update()},signal);
      const numbers=make('div','bwM-numbers'), wins=make('strong'), visits=make('span');
      numbers.append(wins,visits);
      card.append(site.shell,numbers);scoreboard.append(card);
      return {site,wins,visits};
    });
    scoreboard.append(make('div','bwM-vs','VS'));
    const summary=make('p','bwM-caption bwM-scoreNote');
    const exportResult=make('button','outline','Export rivals');
    head.append(summary,exportResult);
    const above=make('div','bwM-above');
    const page=make('div','bwM-page');
    const monthStarts=days.map((d,i)=>d.slice(-2)==='01'||!i?i:null).filter(i=>i!==null);
    const prev=button('circle','Previous month',()=>{month--;calendar()},'chev');
    prev.firstChild.classList.add('back');
    const next=button('circle','Next month',()=>{month++;calendar()},'chev');
    const monthTitle=make(monthStarts.length>1?'select':'strong','bwM-month');
    if(monthStarts.length>1){
      monthTitle.setAttribute('aria-label','Calendar month');
      monthStarts.forEach((start,i)=>monthTitle.append(new Option(monthYear.format(civil(days[start])),String(i))));
      monthTitle.onchange=()=>{month=Number(monthTitle.value);calendar()};
    }
    page.append(prev,monthTitle,next);
    above.append(make('h3','','Daily winners'),page);
    const detailLine=make('div','bwM-detail');
    detailLine.setAttribute('aria-live','polite');
    const grid=make('div','bwM-grid');
    const key=make('div','bwM-key');
    let month=0, highlighted=-1, values, active;
    host.append(scoreboard,above,detailLine,grid,key);
    let cells=new Map();
    function outcome(i){
      const a=values[0][i], b=values[1][i];
      if(a===b)return a?'Tie':'Idle';
      return a>b?'A':'B';
    }
    function inspect(i){
      const node=cells.get(i);
      if(!node)return;
      cells.get(highlighted)?.classList.remove('bwM-picked');
      highlighted=i;node.classList.add('bwM-picked');
      const d=make('strong','',dateName(days[i]));
      const pair=sides.map((site,k)=>{
        const el=make('span','bwM-roll bwM-side'+(k?'B':'A'));
        el.title=site;
        el.append(make('span','bwM-site',site),make('b','',fmt(values[k][i])));
        return el;
      });
      detailLine.replaceChildren(d,...pair);
    }
    function calendar(){
      cells=new Map();
      const start=monthStarts[month], end=monthStarts[month+1]??days.length;
      prev.hidden=next.hidden=monthStarts.length<2;
      prev.disabled=month===0;next.disabled=month===monthStarts.length-1;
      const firstDay=civil(days[start]);
      if(monthStarts.length>1)monthTitle.value=String(month);
      else monthTitle.textContent=monthYear.format(firstDay);
      grid.replaceChildren();
      ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(s=>grid.append(make('span','bwM-weekday',s)));
      for(let i=start;i<end;i++){
        const result=outcome(i), a=values[0][i],b=values[1][i];
        const winner=result==='Idle'?'No visits':result==='Tie'?'Tie':sides[result==='A'?0:1]+' wins';
        const desc=dateName(days[i])+' · '+winner+' · '+sides[0]+' '+fmt(a)+' · '+sides[1]+' '+fmt(b);
        const day=button('bwM-day bwM-day'+result,desc,()=>inspect(i));
        day.append(make('small','',String(Number(days[i].slice(-2)))),make('b','',a||b?fmt(a)+' / '+fmt(b):''));
        if(i===start)day.style.gridColumnStart=String(firstDay.getDay()+1);
        day.onpointerenter=()=>inspect(i);
        day.onfocus=()=>inspect(i);
        day.onkeydown=e=>{
          const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
          if(!offset)return;
          e.preventDefault();
          const goal=i+offset;
          if(goal<0||goal>=days.length)return;
          if(goal<start||goal>=end){month+=goal<start?-1:1;calendar()}
          cells.get(goal)?.focus();
        };
        cells.set(i,day);grid.append(day);
      }
      const selected=highlighted>=start&&highlighted<end?highlighted:clamp(active,start,end-1);
      inspect(selected);
    }
    function update(){
      values=sides.map(site=>detail.series.get(site));
      const wins={A:0,B:0,Tie:0,Idle:0}, totals=[0,0];
      active=0;
      for(let i=0;i<days.length;i++){
        wins[outcome(i)]++;
        totals[0]+=values[0][i];totals[1]+=values[1][i];
        if(values[0][i]+values[1][i]>values[0][active]+values[1][active])active=i;
      }
      slots.forEach(({site,wins:label,visits},i)=>{
        site.update(sides[i],sides[1-i]);
        label.textContent=plural(wins[i?'B':'A'],'day')+' won';
        visits.textContent=plural(totals[i],'visit');
      });
      exportResult.onclick=()=>ExtraCards.rivals({a:sides[0],b:sides[1],winsA:wins.A,winsB:wins.B,visitsA:totals[0],visitsB:totals[1],ties:wins.Tie,period:range});
      summary.textContent=plural(wins.Tie,'tie')+'  ·  '+fmt(wins.Idle)+' quiet '+(wins.Idle===1?'day':'days');
      key.replaceChildren();
      [sides[0],sides[1],'Tie','No visits'].forEach((name,i)=>{
        const el=make('span','bwM-keyItem',name);
        el.title=name;
        el.prepend(make('i','bwM-day'+['A','B','Tie','Idle'][i]));
        key.append(el);
      });
      if(highlighted<0)month=monthStarts.findLastIndex(i=>i<=active);
      calendar();
    }
    update();
  }

  function destroy(){cleanup?.();cleanup=null}
  function render(host,mode,recap,periodLabel) {
    destroy();
    const scope=new AbortController();
    const root=make('section','bwM bwM-'+mode);
    host.replaceChildren(root);
    cleanup=()=>{scope.abort();root.remove()};
    const detail=recap.detail;
    const captured=new Date(recap.captured||Date.now());
    const through=captured.getFullYear()+'-'+pad(captured.getMonth()+1)+'-'+pad(captured.getDate());
    const days=detail.dates.filter(d=>d<=through);
    if(!days.length||!detail.ranks.length){
      root.append(make('p','bwM-empty','No visits in this period.'));
      return;
    }
    (mode==='race'?race:rivals)(root,detail,days,periodLabel,scope.signal);
  }
  globalThis.Matches=Object.freeze({render,destroy});
})();

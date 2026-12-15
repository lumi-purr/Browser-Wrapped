(() => {
  'use strict';
  const player=$('player'), stage=$('stage'), progress=$('segments');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const two=n=>String(n).padStart(2,'0');
  const visits=n=>fmt(n)+(n===1?' visit':' visits');
  const fullDate=n=>new Date(n).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const ink='#151419', paper='#fffaf2';
  const defaults=['#caff54','#bca5ff','#ffa377','#88e1ed','#ffacd6'];
  let tones=defaults, [lime,lilac]=tones;
  const prefs=()=>globalThis.WrappedPrefs || {};
  const kind=m=>typeof periodKind==='function'?periodKind(m):'month';
  const dateTitle=m=>typeof periodTitle==='function'?periodTitle(m):monthName(m.key);
  const shortTitle=m=>typeof periodShort==='function'?periodShort(m):monthName(m.key).split(' ')[0];
  // Use local noon rather than UTC midnight, even for daylight-saving changes.
  function dateOf(m,day) {
    const iso=m.detail?.dates?.[day-1];
    if(iso) return new Date(iso+'T12:00:00');
    const date=when(m.key);
    date.setDate(day);
    return date;
  }
  function dateWord(m,day) {
    const d=dateOf(m,day);
    const year=dateOf(m,1).getFullYear()!==dateOf(m,m.days.length).getFullYear();
    return d.toLocaleDateString('en-US',{month:'short',day:'numeric',...(year?{year:'numeric'}:{})});
  }
  function storyColors() {
    // The same accents serve as paper behind dark lettering and rank numbers
    // on charcoal. Lighten any dark accents from the selected palette.
    tones=defaults.map((fallback,i)=>{
      const hex=prefs().colors?.[i];
      if(typeof hex!=='string'||!/^#[a-f\d]{6}$/i.test(hex))return fallback;
      const rgb=hex.slice(1).match(/../g).map(part=>parseInt(part,16));
      const brightness=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
      if(brightness>=172)return hex;
      const lift=(172-brightness)/(255-brightness);
      return '#'+rgb.map(c=>Math.round(c+(255-c)*lift).toString(16).padStart(2,'0')).join('');
    });
    [lime,lilac]=tones;
  }
  let deck=[], index=0, elapsed=0, lastTime=0, raf=0, paused=true, pagesOn=true, expandedHere=false, startTouch;
  const currentAll=()=>current?.allTime || live[chosen]?.allTime || Object.values(live)[0]?.allTime;
  const pageData=()=>current?.story?.pages ? current.story : null;
  function picture(site,className) {
    const image=make('img',className);
    image.src=siteIcon(site);image.alt='';
    return image;
  }
  // Only locally generated geometry goes into illustrations. Site labels go
  // into text nodes, including the menus, captions and top-page rows.
  function spark(x,y,r,fill=paper){
    return '<path transform="translate('+x+' '+y+') scale('+(r/24)+')" d="M0 -26 Q3 -3 22 0Q3 3 0 26Q-3 3 -22 0Q-3 -3 0 -26Z" stroke="'+ink+'" stroke-linejoin="round" stroke-width="2.7" fill="'+fill+'"/>';
  }
  const deco=spark(62,74,30)+spark(458,312,29)+spark(481,272,12,ink)+spark(26,113,13,ink);
  function ringAt(cx,cy,r,count){
    return Array.from({length:count},(_,i)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(r-i*13)+'" ry="'+(100-i*9)+'" fill="none" stroke="'+ink+'" stroke-width="3" transform="rotate(-23 '+cx+' '+cy+')"/>').join('');
  }
  const sticker=$('sticker').content.querySelector('svg');
  const littleFace=sticker.querySelector('g[transform^="translate(211"]').innerHTML;
  const pointer=sticker.querySelector('g[transform^="translate(281"]').innerHTML;
  const cursor=(x,y,factor=1)=>'<g stroke-linejoin="round" transform="translate('+x+' '+y+') rotate(-12) scale('+factor+')">'+pointer+'</g>';
  const face=(x,y,factor=1)=>'<g transform="translate('+x+' '+y+') rotate(-14) scale('+factor+')">'+littleFace.replace(/#d0ff4d/ig,lime)+'</g>';
  function artwork(html,view='0 0 500 480'){
    const box=make('div','illustration');
    box.setAttribute('aria-hidden','true');
    box.innerHTML='<svg viewBox="'+view+'" xmlns="http://www.w3.org/2000/svg">'+html+'</svg>';
    return box;
  }
  function petals(n,outer,inner){
    const a=i=>Math.PI*2*i/(2*n);
    const point=(r,i)=>[250+Math.cos(a(i))*r,240+Math.sin(a(i))*r].map(Math.round).join(',');
    return '<polygon points="'+Array.from({length:n*2},(_,i)=>point(i%2?inner:outer,i)).join(' ')+'" stroke="'+ink+'" stroke-width="4" stroke-linejoin="round"/>';
  }
  function rankArt(rank){
    const star=petals(rank%2?16:12,219,167);
    const color=[lilac,lime,tones[4],lime,tones[2]][rank-1];
    return artwork('<g class="spinArt"><g fill="'+ink+'" transform="translate(3 10)">'+star+'</g><g fill="'+color+'">'+star+'</g><circle cx="250" cy="240" r="144" fill="none" stroke="'+ink+'" stroke-width="2.5"/></g>'+
      '<g transform="rotate(-10 250 240)" fill="'+ink+'"><text x="247" y="325" font-family="Space" letter-spacing="-17" font-weight="700" font-size="237" text-anchor="middle">'+rank+'</text></g>'+deco+cursor(360,292,1.15));
  }
  function clockArt(hour) {
    const marks=Array.from({length:60},(_,i)=>'<path d="M250 70v'+(i%5?9:22)+'" stroke-width="'+(i%5?3:7)+'" transform="rotate('+(i*6)+' 250 240)"/>').join('');
    return artwork('<g stroke="'+ink+'" stroke-width="5" fill="'+ink+'"><circle cx="252" cy="252" r="202"/><circle cx="250" cy="240" r="202" fill="'+lime+'"/><circle cx="250" cy="240" r="184" fill="'+paper+'"/>'+marks+
      '<g stroke-linecap="round"><path stroke-width="22" d="M250 240V144" transform="rotate('+(hour*30)+' 250 240)"/><path stroke-width="12" d="M250 240V115"/></g><circle cx="250" cy="240" r="16" fill="'+tones[2]+'" /></g>'+deco+face(396,121,.62));
  }
  function calendarArt(s,m){
    // Draw precisely one month, centered on this streak. Its full date range
    // lives in the caption, including when the run crosses calendar years.
    const mid=dateOf(m,Math.floor((s.startDay+s.endDay)/2));
    const first=dateOf(m,s.startDay),last=dateOf(m,s.endDay);
    const calendar=d=>new Date(mid.getFullYear(),mid.getMonth(),d,12);
    const pad=calendar(1).getDay(), lastDay=new Date(mid.getFullYear(),mid.getMonth()+1,0).getDate();
    const label=mid.toLocaleDateString('en-US',{month:'short',year:'numeric'}).toUpperCase();
    const cells=Array.from({length:lastDay},(_,i)=>{
      const x=71+((i+pad)%7)*52,y=153+Math.floor((i+pad)/7)*43;
      const day=calendar(i+1),on=day>=first&&day<=last;
      return '<circle cx="'+(x+20)+'" cy="'+(y+12)+'" r="19" fill="'+(on?lime:paper)+'"/><text x="'+(x+20)+'" y="'+(y+19)+'" text-anchor="middle" font-family="Mono" font-size="18" fill="'+(on?ink:'#726e78')+'">'+(i+1)+'</text>';
    }).join('');
    return artwork('<g transform="rotate(-8 250 240)"><g stroke="'+ink+'" stroke-width="5"><rect x="48" y="71" width="410" height="363" rx="25" fill="'+ink+'"/><rect x="44" y="60" width="410" height="363" rx="25" fill="'+paper+'"/><path d="M45 92Q45 60 70 60H428Q454 60 454 92V130H45Z" fill="'+lilac+'"/><path d="M140 39V87M360 39V87" stroke-width="17" stroke-linecap="round"/></g><text x="250" y="108" text-anchor="middle" font-family="Mono" font-size="24" fill="'+ink+'">'+label+'</text>'+cells+'</g>'+spark(45,150,30)+cursor(412,357,.87));
  }
  function windowArt() {
    return artwork('<g transform="rotate(-9 245 174)" stroke="'+ink+'" stroke-width="5">'+
      '<rect x="130" y="53" width="268" height="192" rx="17" fill="'+ink+'"/><rect x="104" y="65" width="268" height="192" rx="17" fill="'+lime+'"/><rect x="78" y="77" width="268" height="192" rx="17" fill="'+paper+'"/>'+
      '<path d="M78 119H346"/><path stroke-linecap="round" stroke-width="12" d="M102 98h1m22 0h1m22 0h1"/><path d="M120 161h166m-166 32h124m-124 32h78" stroke-width="12" stroke-linecap="round"/></g>'+
      cursor(259,141,1.42)+spark(34,92,24)+spark(424,202,34)+spark(440,144,12,ink),'0 0 470 315');
  }
  function globeArt(){
    const meridians=[125,90,48].map(n=>'<ellipse cx="231" cy="153" rx="'+n+'" ry="140"/>').join('');
    return artwork('<g transform="rotate(-15 231 153)" stroke="'+ink+'" stroke-width="4" fill="none"><circle cx="231" cy="153" r="140" fill="'+lilac+'"/>'+meridians+'<ellipse cx="231" cy="153" rx="140" ry="60"/><ellipse cx="231" cy="153" rx="140" ry="105"/><path d="M91 153H371M231 13V293"/></g>'+
      '<path d="M115 94C-108 281 203 247 373 154Q507 83 358 78" fill="none" stroke="'+ink+'" stroke-width="6" stroke-linecap="round"/>'+
      spark(58,121,35)+spark(384,237,40)+spark(425,201,13,ink)+face(301,88,.52),'0 0 470 310');
  }
  function artFor(type,item){
    if(type==='countdown') return rankArt(item.rank);
    if(type==='hour') return clockArt(item.hour);
    if(type==='streak') return calendarArt(item,current);
    if(type==='record') return artwork('<g class="spinArt" fill="'+lime+'">'+petals(18,222,152)+'</g>'+cursor(153,116,2.74)+deco);
    if(type==='faded') return artwork(ringAt(250,240,263,7)+'<g transform="rotate(-25 250 240)" fill="'+paper+'" stroke="'+ink+'" stroke-width="7" stroke-linejoin="round"><path d="M175 54H325V218H421L250 420L79 218H175Z"/></g>'+deco);
    if(type==='personality') return artwork('<g class="spinArt" fill="'+paper+'">'+petals(14,221,150)+'</g>'+face(250,237,1.18)+deco);
    return artwork(ringAt(250,245,332,9)+face(232,219,1.52)+cursor(352,287,1.5)+deco);
  }
  function slides(){
    if(!current) return [];
    const m=current, s=m.story||{}, all=currentAll();
    storyColors();
    const periodNames={month:'Monthly overview',week:'Weekly overview',year:'Yearly overview',custom:'Date range overview',all:'All-time overview'};
    const list=[{type:'intro',name:periodNames[kind(m)]||'Overview',color:lilac}];
    m.top.map((row,i)=>({type:'countdown',name:'Site #'+(i+1),color:tones[i],
      item:{...row,rank:i+1}})).reverse().forEach(slide=>list.push(slide));
    if(pagesOn&&pageData()) list.push({type:'pages',name:'Top pages',color:lilac});
    if(s.hour) list.push({type:'hour',name:'Busiest hour',color:tones[3],item:s.hour});
    if(s.streak?.length>1) list.push({type:'streak',name:'Longest streak',color:tones[4],item:s.streak});
    if(s.record) list.push({type:'record',name:'One-day record',color:tones[2],item:s.record});
    if(s.faded) list.push({type:'faded',name:'A past favorite',color:tones[1],item:s.faded});
    list.push({type:'personality',name:'Browsing personality',color:lilac,item:RecapVoice.personality(m)});
    if(all?.top?.length) list.push({type:'all',name:'All-time top '+all.top.length,color:lime,item:all});
    return list;
  }
  function paintSingle(panel,slide){
    const {type,item}=slide, m=current;
    let name=slide.name, title, tag, detail, site;
    const period=kind(m);
    switch(type) {
      case 'intro':
        title=shortTitle(m)+' Wrapped';
        if(period==='custom')title='Your Wrapped';
        if(period==='week') title='Weekly Wrapped';
        if(period==='all') title='All-time Wrapped';
        name=showingSaved?'Saved month':period==='month'?(m.key===todayKey()?'Your month so far':'Your month online'):dateTitle(m);
        tag=visits(m.total)+' across '+fmt(m.unique)+(m.unique===1?' site':' sites');
        detail=m.top.length>1?'Let’s count down your top '+m.top.length+'.':'One website made the list.';
        break;
      case 'countdown':
        name='Your #'+item.rank+' site'; site=title=item.site;
        tag=visits(item.count);
        detail=RecapVoice.quip(site,item.count,item.rank,m,prefs().intensity);
        break;
      case 'hour':
        title=(item.hour%12||12)+(item.hour<12?' AM':' PM');
        tag=visits(item.count);
        detail='Your busiest hour, adding up visits from each day in local time.';
        break;
      case 'streak':
        title=fmt(item.length)+' days';
        tag=item.site;
        detail=dateWord(m,item.startDay)+' to '+dateWord(m,item.endDay)+'. You visited every single day.';
        break;
      case 'record':
        title=visits(item.count);
        tag=item.site;
        detail='All on '+dateWord(m,item.day)+'. Your most visits to one site in a day.';
        break;
      case 'faded':{
        const prev=dateOf(m,1),month=short.format(prev);prev.setDate(1);prev.setMonth(prev.getMonth()-1);
        title=fmt(item.before)+' → '+fmt(item.now);tag=item.site;
        detail=visits(item.before)+' in '+short.format(prev)+', down to '+fmt(item.now)+' in '+month+'.';
        break;
      }
      case 'personality':
        title=item.title;detail=item.detail;break;
    }
    const copy=make('div','posterCopy');
    const label=make('div','posterLabel',name);
    if(site) label.prepend(picture(site,'siteStamp'));
    const displayName=String(prefs().name||'').trim();
    if(type==='intro'&&displayName){
      label.classList.add('personalIntro');
      label.replaceChildren(make('span','', 'Made for'),make('bdi','',displayName));
    }
    const heading=make('h2','posterTitle',title);
    if(site || title.length>16) heading.classList.add('compactTitle');
    if(title.length>28) heading.classList.add('longTitle');
    copy.append(label,heading);
    if(tag) {
      const chip=make('div','posterTag',tag);
      if(tag.length>32) {chip.classList.add('longTag');chip.title=tag}
      copy.append(chip);
    }
    copy.append(make('p','posterDetail',detail));
    if(type==='personality'){
      const exportType=make('button','pPersonality','Export personality');
      exportType.onclick=e=>{e.stopPropagation();setPaused(true);ExtraCards.personality({title:item.title,detail:item.detail,period:periodTitle(current)})};
      copy.append(exportType);
    }
    panel.append(copy,artFor(type,item));
  }
  function showRows(target,rows,isPage){
    target.replaceChildren();
    if(!rows.length) {
      target.append(make('p','noPages','No matching pages in this period. Bare domains and private paths stay off this list.'));
      return;
    }
    const list=make('ol','bigList');
    rows.forEach((r,i)=>{
      const row=make('li','bigRow');
      const group=make('div','bigGroup');
      const title=make('div','bigName');
      if(isPage){
        const route=r.page.slice(r.site.length);
        title.append(make('span','smallHost',r.site),make('strong','route',route));
      } else title.append(make('strong','',r.site));
      title.title=isPage?r.page:r.site;
      const metric=make('div','bigCount',fmt(r.count));
      metric.append(make('small','',r.count===1?' visit':' visits'));
      group.append(title,metric);
      row.style.setProperty('--tone',tones[i]);
      row.style.setProperty('--delay',i*70+'ms');
      row.append(make('span','bigNum',two(i+1)),picture(r.site,'bigIcon'),group);
      list.append(row);
    });
    target.append(list);
  }
  function paintList(panel,slide){
    const pages=slide.type==='pages';
    const copy=make('div','listIntro');
    const body=make('div','listBody'), target=make('div','listResult');
    copy.append(make('div','posterLabel',pages?dateTitle(current):'Available history'));
    const heading=make('h2','listTitle',pages?'Your top pages':'All-time top '+slide.item.top.length);
    copy.append(heading);
    if(pages){
      copy.append(make('p','listInfo','Similar pages count together. Search terms and profile IDs stay off the list.'),windowArt());
      const s=pageData();
      if(s.bySite?.length){
        const label=make('label','filterLabel','Show pages from');
        const select=make('select');select.id='siteFilter';
        select.append(new Option('All sites',''));
        s.bySite.forEach(g=>select.append(new Option(g.site,g.site)));
        select.onchange=()=>{
          setPaused(true);
          showRows(target,s.bySite.find(g=>g.site===select.value)?.pages||s.pages,true);
        };
        select.onpointerdown=()=>setPaused(true);
        select.onfocus=()=>setPaused(true);
        label.append(select);body.append(label);
      }
      showRows(target,s.pages,true);
    }else{
      const a=slide.item;
      const first=fullDate(a.first), last=fullDate(a.last);
      copy.append(make('p','listInfo',first===last?first:first+' – '+last),globeArt());
      body.append(make('div','allTotal',visits(a.total)+' across '+fmt(a.unique)+(a.unique===1?' site':' sites')));
      showRows(target,a.top,false);
    }
    body.append(target);
    panel.append(copy,body);
  }
  function caption() {
    $('playDate').textContent=(demo?'Sample  /  ':showingSaved&&deck[index].type!=='all'?'Saved  /  ':'')+
      (deck[index].type==='all'?'All time':dateTitle(current));
  }
  function updateBars(){
    progress.replaceChildren();
    deck.forEach((s,i)=>{
      const btn=make('button','segment');
      btn.setAttribute('aria-label','Go to '+s.name);btn.title=s.name;
      btn.append(make('span'));
      btn.onclick=()=>go(i);
      progress.append(btn);
    });
  }
  function go(i){
    const reverse=i<index && !(index===deck.length-1 && i===0);
    index=Math.max(0,Math.min(i,deck.length-1));
    const slide=deck[index];
    elapsed=0;lastTime=performance.now();
    const last=index===deck.length-1;
    if(last)setPaused(true);
    const list=['pages','all'].includes(slide.type);
    const panel=make('div','poster '+(list?'listPoster ':'')+'panel-'+slide.type);
    const transition=prefs().transition;
    panel.dataset.motion=reduced.matches?'none':['slide','pop','dissolve','none'].includes(transition)?transition:'pop';
    panel.style.setProperty('--paper',slide.color);
    panel.style.setProperty('--direction',reverse?'-1':'1');
    stage.style.backgroundColor=stage.firstElementChild?.style.getPropertyValue('--paper')||slide.color;
    if(list) paintList(panel,slide); else paintSingle(panel,slide);
    const bg=prefs().background;
    if(typeof bg==='string' && /^data:image\/(?:jpeg|jpg|png|webp|avif);base64,/i.test(bg)) {
      const backdrop=make('div','posterBackdrop');
      const photo=make('img'); photo.alt=''; photo.src=bg;
      backdrop.setAttribute('aria-hidden','true');
      backdrop.append(photo);
      panel.classList.add('photoPoster');
      (list?panel.querySelector('.listIntro'):panel).prepend(backdrop);
    }
    caption();
    stage.replaceChildren(panel);
    stage.scrollTop=0;
    $('slideCounter').textContent=two(index+1)+' / '+two(deck.length);
    $('goBack').disabled=index===0;
    $('goNext').querySelector('span').textContent=last?'Replay':'Next';
    $('goNext').querySelector('use').setAttribute('href',last?'#refresh':'#go');
    $('cue').textContent=last?'End of recap':'←  →   Navigate     /     Space   Play or pause';
    [...progress.children].forEach((b,j)=>{
      b.firstChild.style.transform='scaleX('+(j<index||last?1:0)+')';
      if(j===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    updateButton();
  }
  function updateButton(){
    const last=index===deck.length-1;
    const label=last?'Replay':paused?'Play':'Pause';
    $('togglePlay').title=label;
    $('togglePlay').setAttribute('aria-label',label);
    $('togglePlay').querySelector('use').setAttribute('href',last?'#refresh':paused?'#playIcon':'#pauseIcon');
    player.classList.toggle('freeze',paused);
  }
  function tick(now){
    if(!player.open||paused) return;
    const limit=deck[index].type==='pages'?12500:deck[index].type==='countdown'?5300:6600;
    elapsed+=Math.max(0,Math.min(now-lastTime,250));
    lastTime=now;
    progress.children[index].firstChild.style.transform='scaleX('+Math.min(elapsed/limit,1)+')';
    if(elapsed>=limit) go(index+1);
    if(!paused)raf=requestAnimationFrame(tick);
  }
  function setPaused(value){
    paused=value;
    cancelAnimationFrame(raf);
    if(!value) {
      lastTime=performance.now();
      raf=requestAnimationFrame(tick);
    }
    updateButton();
  }
  function toggle(){
    if(index===deck.length-1) {go(0);setPaused(false)}
    else setPaused(!paused);
  }
  function next(){
    if(index===deck.length-1) {go(0);setPaused(reduced.matches)}
    else go(index+1);
  }
  function closeLists(){
    for(const [box,btn] of [['quickSlides','quickPick'],['chapters','openList']]){
      $(box).hidden=true;$(btn).setAttribute('aria-expanded','false');
    }
  }
  function menu(inside){
    const box=$(inside?'chapters':'quickSlides');
    const btn=$(inside?'openList':'quickPick');
    const opening=box.hidden;
    closeLists();
    if(!opening)return;
    if(inside)setPaused(true);else deck=slides();
    box.replaceChildren();
    const ordered=deck.map((slide,i)=>({...slide,i}));
    const order=inside?ordered:ordered.filter(s=>['pages','all','intro','hour','streak','record','faded','personality'].includes(s.type));
    if(!inside)order.sort((a,b)=>(['pages','all'].includes(b.type)?1:0)-(['pages','all'].includes(a.type)?1:0));
    for (const {name,i,type} of order){
      const jump=make('button','jumpLink');
      jump.dataset.slide=type;
      jump.append(make('span','jumpIndex',two(i+1)),make('span','',name));
      if(inside&&index===i)jump.setAttribute('aria-current','step');
      jump.onclick=()=>{
        closeLists();
        if(inside){go(i);btn.focus()}
        else launch(i,true);
      };
      box.append(jump);
    }
    if(pageData()){
      const label=make('label','optPages','Show top pages');
      const on=make('input');on.type='checkbox';on.checked=pagesOn;
      on.onchange=()=>{
        const active=deck[index];
        pagesOn=on.checked;
        deck=slides();
        if(inside){
          updateBars();
          const found=deck.findIndex(s=>s.type===active.type && s.name===active.name);
          go(found<0?Math.min(index,deck.length-1):found);
        }
        closeLists();
        menu(inside);
        box.querySelector('input').focus();
      };
      label.prepend(on);box.append(label);
    }
    box.hidden=false;btn.setAttribute('aria-expanded','true');
    if(!inside)box.style.maxHeight=Math.max(144,window.innerHeight-box.getBoundingClientRect().top-14)+'px';
    const focus=box.querySelector('[aria-current]')||box.querySelector('button');
    focus?.focus({preventScroll:true});
    if(inside)focus?.scrollIntoView({block:'nearest'});
  }
  function launch(i=0,jump=false){
    if(!current||player.open)return;
    index=0;
    closeLists();
    deck=slides();
    updateBars();
    player.showModal();
    go(i);
    setPaused(jump || reduced.matches);
    $('togglePlay').focus({preventScroll:true});
  }
  $('wrappedPlay').onclick=()=>launch();
  $('quickPick').onclick=()=>menu(false);
  $('openList').onclick=()=>menu(true);
  $('endShow').onclick=()=>player.close();
  $('togglePlay').onclick=toggle;
  $('goNext').onclick=next;
  $('goBack').onclick=()=>go(index-1);
  $('expand').hidden=!document.fullscreenEnabled;
  $('expand').onclick=async()=>{
    try{
      if(document.fullscreenElement) await document.exitFullscreen();
      else {await document.documentElement.requestFullscreen();expandedHere=true}
    }catch{ $('expand').hidden=true; }
  };
  document.addEventListener('fullscreenchange',()=>{
    const label=document.fullscreenElement?'Exit full screen':'Full screen';
    $('expand').setAttribute('aria-label',label);$('expand').title=label;
    if(!document.fullscreenElement)expandedHere=false;
  });
  player.addEventListener('close',()=>{
    if(player.open)return;
    cancelAnimationFrame(raf);
    if(expandedHere&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    expandedHere=false;deck=[];paused=true;startTouch=null;
    stage.replaceChildren();stage.style.removeProperty('background-color');
    progress.replaceChildren();$('chapters').replaceChildren();
    closeLists();
  });
  player.addEventListener('cancel',e=>{
    if(!$('chapters').hidden){e.preventDefault();closeLists();$('openList').focus()}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&player.open)setPaused(true);
  });
  document.addEventListener('keydown',e=>{
    if(!player.open) {
      if(e.key==='Escape'&&!$('quickSlides').hidden){closeLists();$('quickPick').focus()}
      return;
    }
    if(e.target.closest('dialog') && e.target.closest('dialog')!==player)return;
    if(!e.target.closest('select,input')&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
      if(!$('chapters').hidden)return;
      if(e.key==='ArrowRight'){e.preventDefault();go(index+1)}
      else if(e.key==='ArrowLeft'){e.preventDefault();go(index-1)}
      else if(e.key==='Home'){e.preventDefault();go(0)}
      else if(e.key==='End'){e.preventDefault();go(deck.length-1)}
      else if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
    }
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#playGroup,.slideTools'))closeLists();
  });
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('#playGroup,.slideTools'))closeLists();
  });
  stage.addEventListener('touchstart',e=>{
    startTouch=e.target.closest('select,button')?null:e.touches[0];
  },{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!startTouch)return;
    const dx=e.changedTouches[0].clientX-startTouch.clientX;
    const dy=e.changedTouches[0].clientY-startTouch.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy))go(index+(dx>0?-1:1));
    startTouch=null;
  },{passive:true});
  window.addEventListener('bwupdated',()=>{closeLists();$('quickSlides').replaceChildren()});
})();

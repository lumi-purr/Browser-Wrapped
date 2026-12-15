// A collected badge stores only its short ID, never the browsing details behind it.
(() => {
  'use strict';
  // The same fixed paths render on screen and in exported PNGs.
  const glyphs={
    moon:'M56 18A33 33 0 1 0 85 66 33 33 0 0 1 56 18ZM74 17v22M63 28h22',
    loop:'M76 32a31 31 0 1 0 5 33M79 15v22H57M50 31v22l14 9',
    world:'M17 50a33 33 0 1 0 66 0a33 33 0 1 0-66 0M36 50a14 33 0 1 0 28 0a14 33 0 1 0-28 0M18 50h64M23 34h54M23 66h54',
    home:'M14 48 50 16l36 32M24 41v39h52V41M40 80V58h20v22',
    bag:'M25 35h50l5 46H20zM37 40V29a13 13 0 0 1 26 0v11M38 55q11 20 24 0',
    dig:'M18 43a26 26 0 1 0 52 0a26 26 0 1 0-52 0M63 63 84 84M33 43h22m-11-11v22',
    flash:'M55 11 19 55h27l-4 35 39-49H53z',
    crown:'m15 27 19 19 16-26 16 26 19-19-8 43H23zM25 81h50'
  };
  const badgeColor=tier=>palette[{Common:3,Uncommon:0,Rare:1,Epic:4,Legendary:2}[tier]];
  function sticker(shape,color,variant){
    const n=variant%2?14:10;
    const points=Array.from({length:2*n},(_,i)=>{
      const r=i%2?49:58;
      return (60+Math.sin(i*Math.PI/n)*r).toFixed(2)+','+(60+Math.cos(i*Math.PI/n)*r).toFixed(2);
    }).join(' ');
    const stamp=make('div','badgeArt');stamp.setAttribute('aria-hidden','true');
    stamp.innerHTML='<svg viewBox="0 0 120 120"><polygon stroke="#141418" stroke-width="2.5" points="'+points+'" fill="'+color+'"/><path transform="translate(10 10) rotate('+(variant%2?-10:8)+' 50 50)" stroke="#141418" stroke-width="6.5" fill="none" d="'+glyphs[shape]+'"/></svg>';
    return stamp;
  }
  let collected;
  function earnedList(rec,months){
    const monthsAndAll=[rec,...Object.values(months)];
    const share=Math.max(...monthsAndAll.map(m=>100*m.top[0].count/m.total));
    let distance=Infinity;
    for(const {top} of monthsAndAll) for(let i=1;i<top.length;i++)distance=Math.min(distance,top[i-1].count-top[i].count);
    const close=distance<=5;
    return [
      ['moon','Night shift','100 visits between midnight and 5 am',rec.late,100,'Rare'],
      ['loop','Creature of habit','One site on 30 consecutive days',rec.streak.length,30,'Epic'],
      ['world','World Wide Web','500 different websites',rec.unique,500,'Legendary'],
      ['home','Home sweet home','One site makes up half your visits',Math.floor(share),50,'Uncommon'],
      ['bag','Window shopper',globalThis.isMasked?.('roblox.com')?'100 different catalog items':'100 different Roblox catalog items',rec.catalog,100,'Epic'],
      ['dig','Digital archaeologist','Revisit a site after 60 days away',rec.gap,60,'Rare'],
      ['flash','Photo finish','Two top sites within five visits',close?1:0,1,'Common']
    ].map(([id,title,text,value,goal,rarity])=>({
      id,title,text,value,goal,rarity,earned:value>=goal,
      info:id==='flash'?(Number.isFinite(distance)?'Closest gap · '+fmt(distance):'No pair yet'):
        id==='home'?value+'% / 50%':fmt(value)+' / '+fmt(goal)
    }));
  }
  function render(host,mode,rec,months,span){
    if(!collected)collected=new Set(loadSetting('bw-medals',[]));
    const heading=make('div','sectionHead');
    heading.append(make('h1','',mode==='records'?'Personal records':'Your badges'));
    const range=make('p','subhead','Available history  ·  '+spanName(span.start,span.end));
    host.append(heading,range);
    if(mode==='records'){
      const grid=make('div','recordGrid');
      const records=[
        ['crown','Busiest day',rec.busiest.count,'visits',periodFormats.format(asDate(rec.busiest.date))],
        ['loop','Longest streak',rec.streak.length,rec.streak.length===1?'day':'days',globalThis.displaySite(rec.streak.site),spanName(rec.streak.start,rec.streak.end)],
        ['world','Most sites in a day',rec.widest.count,rec.widest.count===1?'site':'sites',periodFormats.format(asDate(rec.widest.date))]
      ];
      records.forEach(([shape,label,val,unit,note,more],i)=>{
        const card=make('article','recordCard');
        card.style.backgroundColor=palette[[1,0,2][i]];
        const below=make('div','recordBottom');
        const metric=make('div','recordValue',fmt(val));
        metric.append(make('small','',unit));
        const desc=make('div','recordDesc',note);
        if(more)desc.append(make('span','',more));
        below.append(metric,desc);
        card.append(make('h2','',label),sticker(shape,i===1?palette[1]:palette[0],i),below);
        grid.append(card);
      });
      host.append(grid);
      const sub=make('div','recordFoot');
      sub.append(make('span','',fmt(rec.total)+' visits · '+fmt(rec.unique)+' sites'),action('View badges',()=>$('views').querySelector('[data-view=badges]').click(),'outline'));
      host.append(sub);return;
    }
    const items=earnedList(rec,months);
    const available=items.filter(b=>b.earned&&!collected.has(b.id));
    const claim=action(available.length?'Collect '+available.length+(available.length===1?' badge':' badges'):collected.size===items.length?'All collected':'No new badges',()=>{
      const ids=[...new Set([...collected,...available.map(item=>item.id)])];
      if(!storeSetting('bw-medals',ids)){toast('Unable to store badges');return}
      collected=new Set(ids);displayView();toast('Added to your collection');
    },'primary');
    claim.disabled=!available.length;
    const actions=make('div','badgeActions');
    const earned=items.filter(b=>b.earned||collected.has(b.id))
      .map(({id,title,rarity})=>({title,rarity,color:badgeColor(rarity),path:glyphs[id]}));
    const share=action('Export badges',()=>ExtraCards.badges({items:earned,total:items.length}));
    share.disabled=!earned.length;
    if(share.disabled)share.title='Unlock a badge to export it';
    actions.append(share,claim);
    heading.append(actions);
    range.append(make('span','rarityNote','Rarity reflects the challenge we set for each badge. We never track how many people earn it.'));
    const grid=make('div','awardGrid');
    const summary=make('article','album');
    const count=make('div','albumCount',String(collected.size));count.append(make('span','',' / 7'));
    summary.append(make('b','','Collected'),count,make('span','',available.length?available.length+' ready to collect':'Collection up to date'));
    grid.append(summary);
    items.forEach((item,i)=>{
      const has=collected.has(item.id);
      const card=make('article','medal'+(has?' pinned':item.earned?' earned':' pending'));
      const line=make('div','medalTop');
      const tone=badgeColor(item.rarity);
      const tags=make('div','medalTags');
      const rarity=make('span','medalRarity',item.rarity);
      rarity.style.setProperty('--tier',tone);
      tags.append(rarity,make('span','medalState',has?'Collected':item.earned?'Unlocked':item.info));
      line.append(sticker(item.id,tone,i),tags);
      const bar=make('div','rankTrack'),fill=make('i');
      fill.style.width=(has?100:Math.min(100,item.value/item.goal*100))+'%';fill.style.background=tone;
      bar.append(fill);
      card.append(line,make('h3','',item.title),make('p','',item.text),bar);
      grid.append(card);
    });
    host.append(grid);
    const note=make('div','recordFoot');
    note.append(make('p','micro','Home sweet home and Photo finish use each available month and the overall ranking. Only collected badge IDs are kept.'));
    if(collected.size)note.append(action('Clear collection',()=>{
      if(!storeSetting('bw-medals',[])){toast('Could not clear the collection');return}
      collected.clear();displayView();
    },'link'));
    host.append(note);
  }
  globalThis.Awards={render,earnedList,reset(){collected=null}};
})();

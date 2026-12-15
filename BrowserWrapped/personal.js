// Site presentation is a local preference. Apply masks before a recap reaches
// cards, slides or secondary views. Never rewrite history or saved months.
(() => {
  'use strict';
  const key='bw-sites';
  const aliasPattern=/^Hidden site [1-9]\d*$/i;
  const png=/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;
  const aliases=new Map();
  let masks=new Set(),roots=new Set(),icons=new Map(),streaming=false;
  const rootOf=site=>siteForURL('https://'+site);
  function parse(text,split) {
    const raw=text.trim();
    if(!raw || /\s/.test(raw))return '';
    const url=/^https?:\/\//i.test(raw)?raw:'https://'+raw.replace(/^\/\//,'');
    const site=(split?siteHostForURL:siteForURL)(url);
    return site && (site.includes('.')||site.startsWith('[')||site==='localhost') ? site : '';
  }
  function apply(value) {
    const data=value && typeof value==='object'?value:{};
    prefs.hostMode=data.hostMode===true;
    streaming=data.streamer===true;
    masks=new Set((Array.isArray(data.masks)?data.masks:[]).filter(s=>typeof s==='string' && s && parse(s,true)===s));
    roots=new Set(Array.from(masks,rootOf));
    aliases.clear();
    icons=new Map();
    if(Array.isArray(data.icons))for(const entry of data.icons) {
      if(!Array.isArray(entry))continue;
      const [site,url]=entry;
      if(typeof site==='string' && site && parse(site,true)===site && typeof url==='string' && png.test(url))icons.set(site,url);
    }
    const button=globalThis.document?.getElementById('siteSettings');
    if(button) {
      button.textContent=active()?'Site settings · Streamer mode on':'Site settings';
      button.title='Streamer mode, separate subdomains and custom icons';
      button.classList.toggle('siteActive',active());
    }
  }
  const active=()=>streaming && masks.size>0;
  function maskedBy(site,names,domains) {
    // A grouped result must not reveal the domain of a masked subdomain.
    return names.has(site)||domains.has(site)||names.has(rootOf(site));
  }
  function isMasked(site) {
    return typeof site==='string' && (aliasPattern.test(site) || active() && maskedBy(site,masks,roots));
  }
  function displaySite(site) {
    if(!isMasked(site)||aliasPattern.test(site))return site;
    if(!aliases.has(site))aliases.set(site,'Hidden site '+(aliases.size+1));
    return aliases.get(site);
  }
  const rewrite=row=>row && {...row,site:displaySite(row.site)};
  const visible=entry=>!isMasked(entry.site);
  function protect(m) {
    if(!m||!active())return m;
    const out={...m,top:m.top.map(rewrite)};
    if(m.allTime)out.allTime={...m.allTime,top:m.allTime.top.map(rewrite)};
    if(m.story) {
      const s=out.story={...m.story};
      for(const field of ['record','streak','faded'])if(s[field])s[field]=rewrite(s[field]);
      if(s.pages)s.pages=s.pages.filter(visible);
      if(s.bySite)s.bySite=s.bySite.filter(visible);
    }
    if(m.detail) {
      const src=m.detail;
      const ranks=src.ranks.map(rewrite);
      // Keep sparse series lazy. The mapping never appears in the recap,
      // even if a caller iterates the series or serializes a snapshot.
      const keys=new Map(ranks.map(({site},i)=>[site,src.ranks[i].site]));
      const series={
        get size(){return keys.size},
        has:name=>keys.has(name),
        get:name=>src.series.get(keys.get(name)),
        sparse:name=>src.series.sparse(keys.get(name)),
        keys:()=>keys.keys(),
        *entries(){for(const name of keys.keys())yield [name,this.get(name)]},
        *values(){for(const name of keys.keys())yield this.get(name)},
        [Symbol.iterator](){return this.entries()},
        forEach(callback,context){for(const [s,v] of this)callback.call(context,v,s,this)}
      };
      Object.defineProperty(out,'detail',{value:{start:src.start,end:src.end,ranks,series,get dates(){return src.dates}}});
    }
    return out;
  }
  function wrap(source) {
    if(!source||!active())return source;
    return {
      first:source.first,last:source.last,
      months(excluded) {
        const summaries=source.months(excluded);
        for(const k of Object.keys(summaries))summaries[k]=protect(summaries[k]);
        return summaries;
      },
      pages:(site,...args)=>isMasked(site)?[]:source.pages(site,...args),
      range:(...args)=>protect(source.range(...args)),
      records(excluded) {
        const rec=source.records(excluded);
        return rec && {...rec,top:rec.top.map(rewrite),streak:rewrite(rec.streak)};
      }
    };
  }
  globalThis.displaySite=displaySite;
  globalThis.isMasked=isMasked;
  globalThis.Privacy={
    init(){apply(loadSetting(key,{}))},wrap,protect,
    get active(){return active()},
    icon:site=>icons.get(site)
  };
  if(!globalThis.document)return;
  const box=make('dialog');
  box.id='siteDialog';
  box.setAttribute('aria-labelledby','siteTitle');
  box.innerHTML=`
    <div class="dialogHead">
      <h2 id="siteTitle">Site settings</h2>
      <button id="cancelSites" class="circle" aria-label="Close"><svg><use href="#cross"/></svg></button>
    </div>
    <label class="siteToggle"><span><b>Separate subdomains</b><small>Count news.example.com separately from example.com. Saved predictions keep their original grouping.</small></span><input type="checkbox" role="switch" id="hostMode"></label>
    <label class="siteToggle"><span><b>Streamer mode</b><small>Keep visit counts. Hide names, icons and pages for the sites below in your recap and exports.</small></span><input type="checkbox" role="switch" id="streamer"></label>
    <form class="siteInputs" id="maskForm">
      <input id="maskSite" aria-label="Site to mask" type="text" autocomplete="off" spellcheck="false" maxlength="255" placeholder="example.com" list="siteList" required>
      <button class="outline">Mask site</button>
    </form>
    <datalist id="siteList"></datalist>
    <div id="maskedList" class="siteEntries"></div>
    <h3>Custom icons</h3>
    <p class="micro">Choose a JPG, PNG or WebP up to 8 MB. A small copy stays in this browser.</p>
    <form class="siteInputs" id="iconForm">
      <input id="iconSite" aria-label="Site for custom icon" type="text" autocomplete="off" spellcheck="false" maxlength="255" placeholder="example.com" list="siteList" required>
      <button class="outline" id="chooseSitePic">Choose icon</button>
      <input type="file" id="sitePic" accept="image/jpeg,image/png,image/webp" hidden>
    </form>
    <div id="iconList" class="siteEntries"></div>
    <div id="siteStatus" role="status"></div>
    <div class="bottomActions">
      <button id="revealSites" class="link" hidden>Show private names</button>
      <button class="primary" id="applySites">Apply site settings</button>
    </div>`;
  document.body.append(box);
  const stream=$('streamer'),split=$('hostMode'),reveal=$('revealSites'),save=$('applySites');
  const status=$('siteStatus'),file=$('sitePic');
  let stagedMasks,stagedIcons,expose=false,task=0;
  function draw() {
    const domains=new Set(Array.from(stagedMasks,rootOf));
    const hidden=s=>!expose && (active()&&isMasked(s) || stream.checked&&maskedBy(s,stagedMasks,domains));
    // A newly staged mask must never share a label with a previously saved
    // mask, even if previously saved sites appear in a different rank order.
    const names=new Set([...stagedMasks,...stagedIcons.keys()]);
    const localAliases=new Map();
    for(const site of names)if(isMasked(site))localAliases.set(site,displaySite(site));
    let next=aliases.size;
    for(const site of names)if(hidden(site)&&!localAliases.has(site))localAliases.set(site,'Hidden site '+(++next));
    const list=(id,entries,icon)=>{
      const group=$(id);
      group.replaceChildren();
      for(const site of entries.keys()) {
        const conceal=hidden(site);
        const label=conceal?localAliases.get(site):site;
        const row=make('div','exRow');
        if(icon) {
          const img=make('img');
          img.src=conceal?siteIcon(label):entries.get(site);img.alt='';
          row.append(img);
        }
        const remove=action('Remove',()=>{entries.delete(site);status.textContent='';draw()},'link');
        remove.setAttribute('aria-label','Remove '+(icon?'icon':'mask')+' for '+label);
        row.append(make('span','',label),remove);
        group.append(row);
      }
    };
    list('maskedList',stagedMasks,false);
    list('iconList',stagedIcons,true);
    reveal.hidden=!(stagedMasks.size&&stream.checked || active());
    reveal.textContent=expose?'Hide private names':'Show private names';
    reveal.setAttribute('aria-pressed',String(expose));
    const suggestions=$('siteList');
    suggestions.replaceChildren();
    if(view!=='guess')for(const {site} of (current?.detail?.ranks || current?.top || []).slice(0,250)) {
      if(!hidden(site)&&!isMasked(site))suggestions.append(new Option(site,site));
    }
  }
  function addMask() {
    const field=$('maskSite');
    const site=parse(field.value,split.checked);
    if(!site){status.textContent='Enter a site such as example.com.';field.focus();return false}
    stagedMasks.add(site);field.value='';
    stream.checked=true;expose=false;
    status.textContent='Mask added. Apply to update your recap.';
    draw();
    return true;
  }
  $('maskForm').onsubmit=e=>{e.preventDefault();addMask()};
  reveal.onclick=()=>{expose=!expose;draw()};
  stream.onchange=()=>{expose=false;draw()};
  let destination;
  $('iconForm').onsubmit=e=>{
    e.preventDefault();
    destination=parse($('iconSite').value,split.checked);
    if(!destination){status.textContent='Enter a site before choosing an icon.';return}
    file.value='';file.click();
  };
  file.onchange=async()=>{
    const source=file.files[0];
    if(!source||!box.open)return;
    const job=++task;
    let bitmap;
    save.disabled=$('chooseSitePic').disabled=true;
    status.textContent='Preparing icon…';
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(source.type)||source.size>8*1024*1024)throw Error();
      bitmap=await createImageBitmap(source);
      if(job!==task)return;
      const canvas=make('canvas');
      canvas.width=canvas.height=108;
      const side=Math.min(bitmap.width,bitmap.height);
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.beginPath();ctx.roundRect(0,0,108,108,28);ctx.clip();
      ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,108,108);
      stagedIcons.set(destination,canvas.toDataURL('image/png'));
      $('iconSite').value='';
      status.textContent='Icon ready. Apply to update your recap.';
      draw();
    }catch{
      if(job===task)status.textContent='Use a JPG, PNG or WebP up to 8 MB.';
    }finally{
      bitmap?.close();
      if(job===task)save.disabled=$('chooseSitePic').disabled=false;
    }
  };
  $('siteSettings').onclick=()=>{
    stagedMasks=new Set(masks);stagedIcons=new Map(icons);
    expose=false;stream.checked=streaming;split.checked=prefs.hostMode;
    status.textContent='';save.disabled=$('chooseSitePic').disabled=false;
    draw();box.showModal();
  };
  $('cancelSites').onclick=()=>box.close();
  box.addEventListener('close',()=>{
    ++task;
    stagedMasks=stagedIcons=destination=null;
    for(const name of ['maskedList','iconList','siteList'])$(name).replaceChildren();
    for(const name of ['maskSite','iconSite','sitePic'])$(name).value='';
  });
  save.onclick=()=>{
    if($('maskSite').value.trim()&&!addMask())return;
    if($('iconSite').value.trim()){status.textContent='Choose an icon or clear the site field.';return}
    const value={streamer:stream.checked,hostMode:split.checked,masks:[...stagedMasks],icons:[...stagedIcons]};
    if(!storeSetting(key,value)){status.textContent='Could not save. Try removing an icon to free up space.';return}
    apply(value);box.close();
    if(demo)adopt(sampleRecaps(),chosen);
    else if(access)refresh(chosen);
    else if(current)show(chosen,true);
  };
})();

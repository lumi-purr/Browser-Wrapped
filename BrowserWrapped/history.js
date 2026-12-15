// The live engine only indexes per-day site totals, hours and recognized
// page names. Full addresses and individual visits never enter that index.
(() => {
  'use strict';
  const two = n => String(n).padStart(2,'0');
  const monthKey = date => date.getFullYear() + '-' + two(date.getMonth()+1);
  function daysInMonth(key) {
    const [year,month] = key.split('-').map(Number);
    return new Date(year,month,0).getDate();
  }
  // Once each timestamp is assigned to its local calendar date, day offsets
  // use civil dates. DST boundaries must not add or remove a date or hour.
  const DAY=86400000;
  const dateOf = n => new Date(n*DAY).toISOString().slice(0,10);
  function ordinal(text) {
    if (typeof text!=='string'||!/^\d{4}-\d\d-\d\d$/.test(text)) return NaN;
    const n=Date.parse(text+'T00:00:00Z')/DAY;
    return Number.isFinite(n)&&dateOf(n)===text ? n : NaN;
  }
  const ignore = new Set(['manual_subframe','auto_subframe']);
  const alphabetic = new Intl.Collator('en').compare;
  const pageRank = (a,b)=> b.count-a.count || alphabetic(a.page,b.page);
  const siteRank = (a,b)=> b.count-a.count || alphabetic(a.site,b.site);

  // The story only needs five pages overall and five per leading site.
  // Maintain those small ordered lists without sorting the entire page index.
  function consider(top,item,rank) {
    let i=top.length;
    if (i===5 && rank(item,top[4])>=0) return;
    while (i && rank(item,top[i-1])<0) i--;
    top.splice(i,0,item);
    if (top.length>5) top.pop();
  }

  // Only recognized item routes count. IDs are discarded as soon as the
  // scan finishes, even if the same item was seen on multiple hosts.
  function catalogNumber(value,site) {
    if (site!=='roblox.com') return '';
    const url=new URL(value);
    if (url.username||url.password) return '';
    return url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?catalog\/(\d+)(?:\/|$)/i)?.[1] || '';
  }

  // Keep just the number of distinct items seen on each combination of
  // hosts, so filtering one host neither erases nor double-counts overlaps.
  function catalogTotals(items) {
    const totals=new Map();
    for (const hosts of items.values()) {
      const key=JSON.stringify(hosts.sort());
      if (!totals.has(key)) totals.set(key,{hosts,count:0});
      ++totals.get(key).count;
    }
    return [...totals.values()];
  }

  function addPage(pages,site,page,count) {
    const existing=pages.get(page);
    if (existing) existing.count+=count;
    else pages.set(page,{site,page,count});
  }

  function addPages(pages,site,s) {
    if (!s?.page) return;
    addPage(pages,site,s.page,s.named);
    if (s.morePages) for (const [page,count] of s.morePages) addPage(pages,site,page,count);
  }

  // A sparse history with thousands of sites spanning many years must not
  // allocate a sites-by-days matrix. Build dense rows only for sites the UI
  // asks for. The race can also stream sparse(index => count) entries.
  class DailySeries extends Map {
    #length;
    #cache = new Map();
    constructor(length) { super();this.#length=length; }
    sparse(site) { return super.get(site) || new Map(); }
    get(site) {
      if (!super.has(site)) return undefined;
      if (this.#cache.has(site)) return this.#cache.get(site);
      const counts=new Array(this.#length).fill(0);
      for (const [i,n] of super.get(site)) counts[i]=n;
      if ((this.#cache.size+1)*this.#length <= 1000000) this.#cache.set(site,counts);
      return counts;
    }
    *entries() { for (const site of this.keys()) yield [site,this.get(site)]; }
    *values() { for (const site of this.keys()) yield this.get(site); }
    [Symbol.iterator]() { return this.entries(); }
    forEach(cb,ctx) { for (const [site,row] of this) cb.call(ctx,row,site,this); }
  }

  // Shared pass for complete history, months and arbitrary ranges. Sorted
  // days ensure tie breaks and gaps stay independent of API response order.
  function summarize(rows,hidden,start=null,end=null) {
    const period=start!==null;
    const series=period ? new DailySeries(end-start+1) : null;
    const days=period ? new Array(end-start+1).fill(0) : null;
    const hours=new Array(24).fill(0);
    const sites=new Map(), pages=new Map();
    let first=Infinity,last=-Infinity,total=0,late=0,gap=0,activeDays=0;
    let record=null,streak=null,busiest=null,widest=null;
    for (const row of rows) {
      const n=row.n;
      const offset=n-start;
      let visits=0,unique=0;
      for (const [site,s] of row.sites) {
        if (hidden.has(site)) continue;
        ++unique;
        visits+=s.count;
        first=Math.min(first,s.first);
        last=Math.max(last,s.last);
        let state=sites.get(site);
        if (!state) {
          state={count:0,last:null,run:0};
          sites.set(site,state);
          if (period) series.set(site,new Map());
        }
        state.count+=s.count;
        if (state.last!==null) gap=Math.max(gap,n-state.last-1);
        state.run=state.last!==null && n===state.last+1 ? state.run+1 : 1;
        state.last=n;
        if (!streak || state.run>streak.length ||
            (state.run===streak.length && n===streak.end && alphabetic(site,streak.site)<0)) {
          streak={site,length:state.run,start:n-state.run+1,end:n};
        }
        if (!record || s.count>record.count ||
            (s.count===record.count && n===record.date && alphabetic(site,record.site)<0)) {
          record={site,date:n,count:s.count};
        }
        hours[s.hour]+=s.hits;
        if (s.hour<5) late+=s.hits;
        if (s.moreHours) for (const [hour,count] of s.moreHours) {
          hours[hour]+=count;
          if (hour<5) late+=count;
        }
        if (period) {
          series.sparse(site).set(offset,s.count);
          addPages(pages,site,s);
        }
      }
      if (!visits) continue;
      total+=visits;
      ++activeDays;
      if (period) days[offset]=visits;
      if (!busiest || visits>busiest.count) busiest={date:row.date,count:visits};
      if (!widest || unique>widest.count) widest={date:row.date,count:unique};
    }
    if (!total) return null;
    const unique=sites.size;
    if (!period) {
      const top=[];
      for (const [site,s] of sites) consider(top,{site,count:s.count},siteRank);
      return {
        allTime:{first,last,total,unique,top},
        records:{busiest,widest,streak:{...streak,start:dateOf(streak.start),end:dateOf(streak.end)},
          late,unique,gap,total,top}
      };
    }
    const ranks=Array.from(sites,([site,s])=>({site,count:s.count})).sort(siteRank);
    const top=ranks.slice(0,5),ranked=[];
    const bySite=top.map(({site})=>({site,pages:[]}));
    const lists=new Map(bySite.map(group=>[group.site,group.pages]));
    for (const item of pages.values()) {
      consider(ranked,item,pageRank);
      const list=lists.get(item.site);
      if (list) consider(list,item,pageRank);
    }
    const count=Math.max(...hours);
    const story={
      pages:ranked,bySite:bySite.filter(group=>group.pages.length),hour:{hour:hours.indexOf(count),count},
      record:{site:record.site,count:record.count,day:record.date-start+1},
      streak:{site:streak.site,length:streak.length,startDay:streak.start-start+1,endDay:streak.end-start+1},
      activeDays,faded:null
    };
    // This field is live-only. Spreading or serializing a recap to save
    // a monthly snapshot never carries the full ranking or site series.
    const detail={start:dateOf(start),end:dateOf(end),ranks,series};
    let dates;
    Object.defineProperty(detail,'dates',{enumerable:true,get(){
      return dates ||= Array.from({length:days.length},(_,i)=>dateOf(start+i));
    }});
    return {total,unique,days,top,story,detail};
  }

  // Require two completed, well-covered calendar months before calling
  // something a former favorite. A short month alone is not enough.
  function fadedSite(previous,current) {
    for (const {days,story} of [previous,current]) {
      if (story.activeDays<12 || !days.slice(0,3).some(Boolean) || !days.slice(-3).some(Boolean)) return null;
    }
    let result=null;
    for (const {site,count:before} of previous.top) {
      if (before<20 || previous.detail.series.sparse(site).size<6) continue;
      let now=0;
      for (const count of current.detail.series.sparse(site).values()) now+=count;
      if (now*5>before || now*previous.total*2>before*current.total) continue;
      if (!result || before-now>result.before-result.now) result={site,before,now};
    }
    return result;
  }

  function makeEngine(rows,until,catalog,splitDomains) {
    rows.sort((a,b)=>a.n-b.n);
    const grouped=new Map();
    for (const row of rows) {
      const key=row.date.slice(0,7);
      if (!grouped.has(key)) grouped.set(key,[]);
      grouped.get(key).push(row);
    }
    const currentKey=monthKey(new Date(until));
    let cacheKey, cached;
    function filtered(excluded=[]) {
      const names=Array.from(excluded || [],site=>String(site).trim().toLowerCase().replace(/\.$/,'')).sort();
      const key=JSON.stringify(names);
      if (key!==cacheKey) {
        const hidden=new Set(names);
        // A domain exclusion survives switching to split hosts. When
        // grouped, hiding just one host must hide the combined site.
        if (splitDomains) {
          if (names.length) for (const [site,domain] of splitDomains) {
            if (hidden.has(domain)) hidden.add(site);
          }
        } else {
          for (const name of names) hidden.add(siteForURL('https://'+name));
        }
        const result=summarize(rows,hidden);
        if (result) {
          let count=0;
          for (const group of catalog) if (group.hosts.some(host=>!hidden.has(host))) count+=group.count;
          result.records.catalog=count;
        }
        cached={hidden,...result};
        cacheKey=key;
      }
      return cached;
    }
    function recap(group,start,end,filter) {
      if (!filter.allTime || !group.length) return null;
      const stats=summarize(group,filter.hidden,start,end);
      if (!stats) return null;
      const {detail,...summary}=stats;
      const value={key:detail.start.slice(0,7),...summary,captured:until,allTime:filter.allTime};
      Object.defineProperty(value,'detail',{value:detail});
      return value;
    }
    function months(excluded,pause) {
      const filter=filtered(excluded);
      const result={};
      function append(key,group) {
        const start=ordinal(key+'-01');
        const m=recap(group,start,start+daysInMonth(key)-1,filter);
        if (!m) return;
        const prev=result[dateOf(start-1).slice(0,7)];
        if (prev && key<currentKey) m.story.faded=fadedSite(prev,m);
        result[key]=m;
      }
      // The first scan can yield between months. Interactive lookups and
      // sample data keep the existing synchronous interface.
      if (pause) return (async()=>{
        for (const [key,group] of grouped) {
          const waiting=pause();
          if (waiting) await waiting;
          append(key,group);
        }
        return result;
      })();
      for (const [key,group] of grouped) append(key,group);
      return result;
    }
    function range(startISO,endISO,excluded) {
      const start=ordinal(startISO),end=ordinal(endISO);
      if (!Number.isFinite(start)||!Number.isFinite(end)||start>end) return null;
      return recap(rows.filter(row=>row.n>=start&&row.n<=end),start,end,filtered(excluded));
    }
    function pages(site,startISO,endISO,excluded) {
      const start=ordinal(startISO),end=ordinal(endISO);
      if (!site || !Number.isFinite(start) || !Number.isFinite(end) || start>end ||
          filtered(excluded).hidden.has(site)) return [];
      const counts=new Map();
      for (const row of rows) {
        if (row.n<start) continue;
        if (row.n>end) break;
        addPages(counts,site,row.sites.get(site));
      }
      return [...counts.values()].sort(pageRank).slice(0,5);
    }
    function records(excluded) { return filtered(excluded).records || null; }
    return {first:rows[0]?.date||'',last:rows.at(-1)?.date||'',months,range,pages,records};
  }

  function collector(until=Date.now(),hostMode=false) {
    const dates=new Map(), catalog=new Map();
    let splitDomains=hostMode ? new Map() : null;
    function add(site,visit,page='',catalogId='',domain) {
      const time=visit.visitTime;
      if (!site || !Number.isFinite(time) || time<=0 || time>until ||
          visit.isLocal===false || ignore.has(visit.transition)) return;
      domain ||= hostMode ? siteForURL('https://'+site) : site;
      if (splitDomains && site!==domain) splitDomains.set(site,domain);
      const date=new Date(time),hour=date.getHours();
      // Use the offset at the actual visit, including daylight saving changes.
      const n=Math.floor((time-date.getTimezoneOffset()*60000)/DAY);
      if (!dates.has(n)) dates.set(n,{date:dateOf(n),n,sites:new Map()});
      const sites=dates.get(n).sites;
      // Most site/day pairs have just one hour and at most one named page.
      // Allocate maps only if the next visit needs another bucket.
      if (!sites.has(site)) sites.set(site,{count:0,first:time,last:time,hour,hits:0,page:'',named:0});
      const s=sites.get(site);
      s.count++;
      s.first=Math.min(s.first,time);
      s.last=Math.max(s.last,time);
      if (s.hour===hour) ++s.hits;
      else {
        s.moreHours ||= new Map();
        s.moreHours.set(hour,(s.moreHours.get(hour)||0)+1);
      }
      if (page) {
        s.page ||= page;
        if (s.page===page) ++s.named;
        else {
          s.morePages ||= new Map();
          s.morePages.set(page,(s.morePages.get(page)||0)+1);
        }
      }
      if (domain==='roblox.com' && typeof catalogId==='string' && /^\d+$/.test(catalogId)) {
        const item=catalogId.replace(/^0+(?=\d)/,'');
        if (!catalog.has(item)) catalog.set(item,[]);
        const hosts=catalog.get(item);
        if (!hosts.includes(site)) hosts.push(site);
      }
    }
    function finish(pause) {
      const engine=makeEngine([...dates.values()],until,catalogTotals(catalog),splitDomains);
      if (hostMode) splitDomains=new Map();
      dates.clear();catalog.clear();
      const attach=months=>Object.defineProperty(months,'engine',{value:engine});
      return pause ? engine.months([],pause).then(attach) : attach(engine.months());
    }
    return {add,finish};
  }

  // Browser IPC cannot be cancelled. Reject promptly on revocation or an
  // unresponsive API and prevent outstanding replies starting any more work.
  // The deadline concerns inactivity only, never the length of the scan.
  async function scan(history,{signal,...options}={}) {
    signal?.throwIfAborted();
    let stopped=false,rejectScan,timer,pending=0;
    const cancelled=new Promise((_,reject)=>{rejectScan=reject});
    const abort=()=>rejectScan(signal.reason);
    const clock=()=>performance.now();
    let lastResponse=clock();
    function check() {
      if (stopped) throw new Error('History scan stopped');
      signal?.throwIfAborted();
    }
    async function request(method,args) {
      check();
      if (pending++===0) lastResponse=clock();
      const result=await history[method](args);
      check();
      --pending;
      lastResponse=clock();
      return result;
    }
    function watch() {
      const remaining=pending ? 60000-(clock()-lastResponse) : 60000;
      if (remaining<=0) rejectScan(new Error('History request timed out'));
      else timer=setTimeout(watch,remaining);
    }
    signal?.addEventListener('abort',abort,{once:true});
    watch();
    try {
      return await Promise.race([collect(request,options,check),cancelled]);
    } finally {
      stopped=true;
      clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
    }
  }

  async function collect(request,{progress=()=>{},now=Date.now(),limit=5000,hostMode=false},check) {
    let lastTurn=performance.now(),waiting=null;
    function pause() {
      check();
      if (waiting) return waiting;
      if (performance.now()-lastTurn<16 || globalThis.document?.hidden) return;
      const turn=globalThis.scheduler?.yield?.() ?? new Promise(resolve=>setTimeout(resolve,0));
      waiting=turn.then(()=>{
        check();
        lastTurn=performance.now();
        waiting=null;
      });
      return waiting;
    }
    const urls = new Set();
    // Split saturated ranges instead of trusting the 100-result default. Overlap
    // the lower edge to account for fractional-millisecond visit timestamps.
    async function list(start, end, cap=limit) {
      const rows = await request('search',{text:"", startTime:Math.max(0, start-1), endTime:end, maxResults:cap});
      check();
      for (const row of rows) if (/^https?:\/\//i.test(row.url)) urls.add(row.url);
      progress(0, urls.size, true);
      const turn=pause();
      if (turn) await turn;
      if (rows.length >= cap) {
        if (end - start <= 2) {
          if (cap > 100000) throw new Error("Too many visits in the same millisecond");
          return list(start, end, cap * 2);
        }
        // Most histories concentrate in the last few months. Skip a dozen
        // empty half-century bisections on the first large search.
        const recent = now - 92 * 86400000;
        const middle = start === 0 && end === now+1 && recent>0
          ? recent : start + Math.floor((end-start)/2);
        await list(middle, end);
        await list(start, middle);
      }
    }
    await list(0,now+1);
    check();
    const tally = collector(now,hostMode);
    let complete = 0;
    const size = urls.size;
    const work = urls.values();
    // One search row can represent visits in many different months. Never
    // assign the lifetime visitCount to the most recent month.
    async function readNext() {
      for (const url of work) {
        if (waiting) await waiting;
        check();
        urls.delete(url);
        const domain = siteForURL(url);
        const site = hostMode ? siteHostForURL(url) : domain;
        if (site) {
          const visits = await request('getVisits',{url});
          check();
          const named = globalThis.pageForURL?.(url,domain) || "";
          const page = named && site!==domain ? site+named.slice(domain.length) : named;
          const item = catalogNumber(url,domain);
          const seen = new Set();
          let batch=0;
          for (const v of visits) {
            if (++batch===2048) {
              const turn=pause();
              if (turn) await turn;
              batch=0;
            }
            if (v.visitId != null) {
              if (seen.has(v.visitId)) continue;
              seen.add(v.visitId);
            }
            tally.add(site, v, page, item, domain);
          }
        }
        complete++;
        if (complete === size || complete % 100 === 0) {
          progress(complete,size,false);
          const turn=pause();
          if (turn) await turn;
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(size,20)}, readNext));
    urls.clear();
    check();
    return tally.finish(pause);
  }
  globalThis.HistoryRecap = {scan, collector, monthKey, daysInMonth};
})();

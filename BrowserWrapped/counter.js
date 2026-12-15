// The recap and the extension worker share this origin's IndexedDB. Only a
// saved prediction opts a site into background counting. No URLs are saved.
(() => {
  'use strict';
  const alarm = 'wrapped-predictions';
  const safeGap = 60 * 86400000;
  const pending = item => !item.done;
  const active = item => !item.done && !item.partial;
  const allowed = () => globalThis.chrome?.permissions?.contains({permissions:['history']}) ?? false;
  const whole = n => Number.isSafeInteger(n) && n >= 0;

  function key(url, hostMode) {
    return hostMode ? siteHostForURL(url) : siteForURL(url);
  }

  function plan({id,site,hostMode=false,target,approx,step,due,deadline,baseline=0}) {
    const created = Date.now();
    if (typeof id !== 'string' || !/^[\w-]{1,100}$/.test(id) ||
        typeof site !== 'string' || !site || site.length > 253 || key('https://'+site,hostMode) !== site ||
        !whole(target) || !whole(baseline) || !whole(step) ||
        typeof due !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(due) || !whole(deadline) || deadline <= created) {
      throw new Error('Invalid prediction');
    }
    return {id,site,hostMode:!!hostMode,target,approx:!!approx,step,due,deadline,baseline,
      created,count:0,checked:created,done:false,partial:false,seen:false};
  }

  // A single list fits in one atomic record. Hold the write lock only for
  // edits and scheduling, never while waiting for a large history query.
  function database(write) {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open('browser-wrapped-predictions',1);
      req.onupgradeneeded = () => req.result.createObjectStore('local');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('local',write ? 'readwrite' : 'readonly');
        const store = tx.objectStore('local');
        const op = write ? store.put(write,'predictions') : store.get('predictions');
        tx.oncomplete = () => resolve(write || op.result || []);
        tx.onabort = () => reject(tx.error);
        db.close();
      };
    });
  }

  // Reuse a single alarm. If only unscored guesses remain, there is no
  // reason to wake every 12 hours or look up any more history.
  async function schedule(rows) {
    if (!globalThis.chrome?.alarms) return;
    const existing = await chrome.alarms.get(alarm);
    if (!rows.length) {
      if (existing) await chrome.alarms.clear(alarm);
    } else if (rows.some(active)) {
      if (existing?.periodInMinutes !== 720) await chrome.alarms.create(alarm,{periodInMinutes:720});
    } else {
      const when = Math.min(...rows.filter(pending).map(item => item.deadline));
      if (existing?.periodInMinutes || existing?.scheduledTime !== when) {
        await chrome.alarms.create(alarm,{when});
      }
    }
  }

  function change(edit) {
    return navigator.locks.request(alarm+'-write', async () => {
      const rows = await database();
      const dirty = edit(rows) !== false;
      const running = rows.some(pending) && await allowed();
      if (running) await schedule(rows);
      if (dirty) await database(rows);
      if (!running) await schedule([]);
      return rows;
    });
  }

  async function add(options) {
    if (!await allowed()) throw new Error('Connect history to save a prediction');
    const item = plan(options);
    await change(rows => {
      if (rows.some(row => row.id === item.id)) throw new Error('Prediction already saved');
      rows.unshift(item);
    });
    return item;
  }

  // Recheck each batch against the latest saved state. A cancellation or
  // interruption can occur while a previous request is in flight. Start
  // requests under the write lock, then release it before awaiting them.
  async function lookup(rows, start) {
    const {request} = await navigator.locks.request(alarm+'-write',async () => {
      const current = await database();
      if (!rows.some(row => current.some(item =>
        active(item) && item.id === row.id && item.created === row.created))) {
        throw new Error('Prediction no longer counting');
      }
      return {request:start()};
    });
    return request;
  }

  // Chrome can give just one result for a URL visited on both sides of
  // midnight. Discover addresses all the way through now, then filter the
  // individual visits against each prediction's exclusive deadline.
  async function tally(rows, now) {
    const urls = new Set();
    const {site,hostMode} = rows[0];
    const totals = new Map(rows.map(row => [row.id,0]));
    const history = chrome.history;
    async function search(start,end,cap=5000) {
      const hits = await lookup(rows, () =>
        history.search({text:site,startTime:Math.max(0,start-1),endTime:end,maxResults:cap}));
      for (const hit of hits) if (key(hit.url,hostMode) === site) urls.add(hit.url);
      if (hits.length < cap) return;
      if (end-start <= 2) {
        if (cap >= 100000) throw new Error('History search was truncated');
        return search(start,end,cap*2);
      }
      const mid = start + Math.floor((end-start)/2);
      await search(start,mid);
      await search(mid,end);
    }
    await search(Math.min(...rows.map(row => row.checked)),now+1);
    const addresses = [...urls];
    for (let i=0; i<addresses.length; i+=12) {
      const visits = await lookup(rows, () => Promise.all(
        addresses.slice(i,i+12).map(url => history.getVisits({url}))));
      for (const page of visits) {
        const seen = new Set();
        for (const visit of page) {
          const time = visit.visitTime;
          if (!Number.isFinite(time) || time >= now || visit.isLocal === false ||
              visit.transition === 'auto_subframe' || visit.transition === 'manual_subframe') continue;
          if (visit.visitId != null) {
            if (seen.has(visit.visitId)) continue;
            seen.add(visit.visitId);
          }
          for (const row of rows) {
            if (time >= row.checked && time < row.deadline) totals.set(row.id,totals.get(row.id)+1);
          }
        }
      }
    }
    return totals;
  }

  // Lock across extension tabs and worker wake-ups. A failed lookup never
  // advances its cursor, so the next check can retry that entire interval.
  async function refresh() {
    const now = Date.now();
    // Expire gaps before the first query. Unscored guesses retain their last
    // verified totals and become revealable locally, even when disconnected.
    // change() also repairs a missing or stale alarm after browser restart.
    const rows = await change(current => {
      let dirty = false;
      for (const item of current) {
        if (item.done) continue;
        if (!item.partial && now - item.checked > safeGap) item.partial = dirty = true;
        if (item.partial && now >= item.deadline) item.done = dirty = true;
      }
      return dirty;
    });
    if (!rows.some(active)) return rows;
    if (!await allowed() || !chrome.history) return interrupted();
    const groups = new Map();
    for (const item of rows) {
      if (!active(item) || now <= item.checked) continue;
      const group = Number(item.hostMode)+'/'+item.site;
      if (!groups.has(group)) groups.set(group,[]);
      groups.get(group).push(item);
    }
    for (const group of groups.values()) {
      let totals;
      try {
        totals = await tally(group,now);
      } catch {
        if (!await allowed() || !chrome.history) return interrupted();
        if (!group.some(row => row.deadline <= now)) continue;
      }
      // Merge into the current list so clearing, cancelling or marking a
      // result seen from another window can't be undone by a slow check.
      await change(current => {
        for (const item of current) {
          const before = group.find(row => row.id === item.id);
          if (!before || before.created !== item.created || before.checked !== item.checked || !active(item)) continue;
          if (!totals) {
            if (item.deadline <= now) item.done = item.partial = true;
            continue;
          }
          item.count += totals.get(item.id);
          item.checked = Math.min(now,item.deadline);
          item.done = item.checked === item.deadline;
        }
      });
    }
    return database();
  }

  function interrupted() {
    const when = Date.now();
    return change(rows => {
      for (const item of rows) {
        if (!item.done && item.created <= when) {
          item.partial = true;
          if (when >= item.deadline) item.done = true;
        }
      }
    });
  }

  function list(update=false) {
    return update ? navigator.locks.request(alarm+'-scan',refresh) : database();
  }

  globalThis.VisitCounter = {
    alarm,add,list,interrupted,
    clear:() => change(rows => { rows.length = 0; }),
    remove:id => change(rows => {
      const index = rows.findIndex(row => row.id === id);
      if (index !== -1) rows.splice(index,1);
    }),
    seen:ids => change(rows => {
      for (const item of rows) if (item.done && ids.includes(item.id)) item.seen = true;
    })
  };
})();

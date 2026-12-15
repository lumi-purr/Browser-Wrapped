// Fictional visits, calculated with the same collector as the installed extension.
function sampleRecaps() {
  const sites = ['youtube.com','roblox.com','google.com','spotify.com','pinterest.com','discord.com','twitch.tv'];
  const order = ['0123456','2160354','2013456','1235604','3021456','2136504'];
  const sections=[
    ['watch','shorts','feed/subscriptions','playlist'],['avatar','profile','catalog','games','home'],
    ['search','images','maps'],['playlist','artist','album'],['pin','explore'],['channels'],['directory','following']
  ];
  const weight=[[48,17,9,7],[42,23,15,12,6],[75,9,6],[48,21,19],[54,27],[55],[40,24]];
  // Vary the tail so long rankings and comparisons also have readable samples.
  const extra=('github.com example.org chatgpt.com itch.io wikipedia.org archive.org github.io vimeo.com '+
    'unsplash.com google.net bluesky.social soundcloud.com deviantart.com canva.com bandcamp.com '+
    'figma.com w3.org stackoverflow.com codepen.io twitch.example music.example medium.com tumblr.com '+
    'pixlr.com wiktionary.org reddit.com instagram.com geoguessr.com patreon.com npmjs.com xbox.com '+
    'mozilla.org vercel.com steamcommunity.com pixabay.com chess.com openstreetmap.org dribbble.com '+
    'curseforge.com minecraft.net modrinth.com behance.net sciencedaily.com web.dev openculture.com '+
    'khanacademy.org nasa.gov blender.org pexels.com goodreads.com wired.com notion.so letterboxd.com').split(' ');
  const until=new Date(2026,11,1).getTime()-1;
  const split=!!globalThis.WrappedPrefs?.hostMode;
  const tally=HistoryRecap.collector(until,split);
  let seed=12456;
  let catalog=0;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  for(let m=0;m<6;m++) {
    const key=HistoryRecap.monthKey(new Date(2026,10-m,1));
    const length=HistoryRecap.daysInMonth(key);
    for(let d=1;d<=length;d++) {
      const n=d===20+m ? 236+9*m : 33+Math.floor(random()*117)+(d%7===6?58:0);
      for(let v=0;v<n;v++) {
        const r=random();
        let i=Number(order[m][[.305,.549,.723,.820,.881,.904,.916,1].findIndex(p=>r<p)]);
        if(m===0 && i===6) i=NaN;
        if((d+3*m)%12===0 && i===0)i=3;
        const j=sites[i]?0:Math.floor(random()*128);
        const site=split&&v%4===0&&i===0?"music.youtube.com":split&&v%5===0&&i===2?"maps.google.com":sites[i]||extra[j]||('studio-'+j+'.example');
        const randomBucket=random()*100;
        const pageIndex=weight[i]?.findIndex((c,j)=>randomBucket<weight[i].slice(0,j+1).reduce((a,b)=>a+b,0));
        const page=pageIndex>=0?site+'/'+sections[i][pageIndex]:'';
        let hour=random()<.17 ? 19+m%3 : Math.floor(random()*17)+6;
        if(v%51===0)hour=2;
        const visitTime=new Date(2026,10-m,d,hour,Math.floor(random()*60)).getTime();
        tally.add(site,{visitTime},page,page==="roblox.com/catalog"?String(++catalog):"");
      }
    }
  }
  return tally.finish();
}

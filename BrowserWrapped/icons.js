// Local artwork only. Never request a favicon from a visited site or an icon service.
const siteIcon = (() => {
  const marks = new Map([
    ['chatgpt.com',['#f8f8f6','<path d="M14 16Q14 12 19 12H45Q50 12 50 17V39Q50 44 45 44H28L17 53V44Q14 44 14 39Z" fill="#161518"/><path d="M32 18V38M23.34 23L40.66 33M23.34 33L40.66 23" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>']],
    ['youtube.com',['#ff133a','<rect x="10" y="16" width="44" height="32" rx="9" fill="white"/><path d="M28 24L42 32L28 40Z" fill="#ff133a"/>']],
    ['roblox.com',['#34353e','<path d="M13 13H51V51H13ZM26 26V38H38V26Z" fill="white" transform="rotate(14 32 32)"/>']],
    ['google.com',['#fff','<g fill="none" stroke-width="8"><path stroke="#e94335" d="M45 19A18 18 0 0 0 16 24"/><path stroke="#fbbc05" d="M16 24A18 18 0 0 0 16 40"/><path stroke="#34a853" d="M16 40A18 18 0 0 0 44 45"/><path stroke="#4285f4" d="M44 45Q50 40 49 32H32"/></g>']],
    ['spotify.com',['#1ed760','<g fill="none" stroke="#111215" stroke-linecap="round"><path stroke-width="6.4" d="M12 23Q32 16 52 26"/><path stroke-width="5.5" d="M15 33Q32 27 48 36"/><path stroke-width="4.7" d="M18 43Q32 38 44 45"/></g>']],
    ['pinterest.com',['#ee1034','<path fill="white" d="M27 55Q22 53 25 40L28 29C24 15 40 16 35 29Q31 42 39 38C51 30 44 10 29 15C20 17 16 27 22 34L20 40C5 31 15 8 32 9C58 8 56 44 39 44Q33 45 30 41Q29 49 27 55Z"/>']],
    ['discord.com',['#5865f2','<path fill="white" d="M17 18Q22 16 26 16L28 20H36L38 16Q44 16 48 19Q55 30 55 42L45 48L42 43L45 41Q32 46 19 41L22 43L19 48L9 42Q9 30 17 18Z"/><g fill="#5865f2"><ellipse cx="24.5" cy="32" rx="4" ry="5"/><ellipse cx="39.5" cy="32" rx="4" ry="5"/></g>']],
    ['twitch.tv',['#9146ff','<path fill="white" d="M13 10H53V38L42 49H33L24 57H21V49H13ZM20 16V42H27V47L33 42H40L47 35V16Z" fill-rule="evenodd"/><path stroke="white" stroke-width="4" d="M30 22V33M40 22V33"/>']],
    ['reddit.com',['#ff5000','<g fill="white"><circle cx="13" cy="31" r="5"/><circle cx="51" cy="31" r="5"/><ellipse cx="32" cy="36" rx="21" ry="14"/><circle cx="46" cy="16" r="4"/></g><path d="M32 24L35 13L45 16" stroke="white" stroke-width="3" fill="none"/><circle cx="24" cy="34" r="3.5" fill="#ff5000"/><circle cx="40" cy="34" r="3.5" fill="#ff5000"/><path d="M24 41Q32 47 40 41" stroke="#ff5000" stroke-width="2" fill="none"/>']],
    ['instagram.com',['#d73883','<g fill="none" stroke="white" stroke-width="4"><rect x="13" y="13" width="38" height="38" rx="10"/><circle cx="32" cy="32" r="9"/></g><circle fill="white" cx="44" cy="20" r="2.7"/>']]
  ]);
  const colors = ['#d6c1fb','#8de7ff','#ffd38d','#c2eebf','#ffb3d7','#9ec3ff'];
  return site => {
    const hidden=globalThis.isMasked?.(site);
    if(!hidden) {
      const local=globalThis.Privacy?.icon(site);
      if(local)return local;
    }
    let icon=hidden?['#393842','<g fill="none" stroke="#e4e3ec" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"><rect x="17" y="28" width="30" height="23" rx="6"/><path d="M23 28v-7a9 9 0 0 1 18 0v7M32 38v4"/></g>']:marks.get(site);
    if(!icon) {
      const letter=site.match(/[A-Za-z0-9]/)?.[0]?.toUpperCase() || '•';
      const tone=colors[Array.from(site).reduce((n,c)=>n+c.charCodeAt(0),0)%colors.length];
      icon=[tone,'<text x="32" y="45" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="36" fill="#15151a">'+letter+'</text>'];
    }
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="'+icon[0]+'"/>'+icon[1]+'</svg>');
  };
})();

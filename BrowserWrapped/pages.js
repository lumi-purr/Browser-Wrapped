// Only output a fixed, recognisable page name. Never copy arbitrary path
// segments, user names, search terms, document identifiers or fragment text.
(() => {
  'use strict';
  const list = words => new Set(words.trim().split(/\s+/));
  const sections = list(`
    home explore discover discovery discover/featured feed feed/trending feed/subscriptions feed/library
    trending subscriptions shorts watch videos video live playlists playlist library browse news music
    gallery avatar profile catalog marketplace games game-pass games/discover communities groups
    friends favorites favourites inventory badges charts store shop search results images maps
    products collections collection category categories departments deals new releases reviews recommendations
    recommendations/games popular latest articles blog posts reading read learn help support
    tutorials guides docs documentation reference wiki tools projects portfolio resources downloads
    extensions addons themes dashboard workspaces workspace editor design create studio upload
    app apps about listen podcasts album track artist albums artists radio genres
    mixes archive archives tag tags discover/new discover/popular games/popular
    mods modpacks shaders texture-packs skins assets plugins bundles characters art artwork
    developer develop creators clips following channels shows movies tv directory directory/game
    directory/following collections/tracks collections/playlists collections/albums collection/tracks
    collection/playlists collection/albums explore/tabs/trending topics settings settings/profile
    updates updates/news my/avatar my/favorites my/inventory my/collections communities/featured
    community forum forums discussions questions answers issues pulls trending/developers
    repositories marketplace/actions features pricing events calendar schedule bookmarks saved
    history notifications stories highlights shorts/trending reels popular/new products/new
    games/charts events/upcoming experiences charts/top movies/popular
    scrapbook achievements thoughts jukebox now playing links media profile/avatar
  `);
  const buckets = {
    'roblox.com':list('games catalog bundles communities groups badges experiences'),
    'youtube.com':list('shorts live playlist'),
    'spotify.com':list('track album artist playlist'),
    'twitch.tv':list('directory/game videos'),
    'wikipedia.org':list('wiki'),
    'pinterest.com':list('pin'),
    'netflix.com':list('watch'),
    'instagram.com':list('reels'),
    'modrinth.com':list('mod modpack shader'),
    'curseforge.com':list('minecraft/mc-mods minecraft/modpacks'),
    'steampowered.com':list('app')
  };
  // Only recognise a language prefix when a route follows it.
  const locale=/^[a-z]{2}(?:-[a-z]{2})?$/;
  globalThis.pageForURL=(value,site)=>{
    let url;
    try { url=new URL(value); } catch { return ''; }
    if(!site || !['http:','https:'].includes(url.protocol) || url.username || url.password) return '';
    const pieces=url.pathname.toLowerCase().split('/').filter(Boolean);
    if(pieces.length>1 && locale.test(pieces[0]) && !sections.has(pieces[0])) pieces.shift();
    const path=pieces.join('/');
    if(!path) return '';
    if(site==='roblox.com') {
      if(/^users\/[0-9]+\/profile$/.test(path) || path==='my/profile') return site+'/profile';
      if(path==='my/avatar' || path==='avatar-editor') return site+'/avatar';
      if(/^users\/[0-9]+\/(friends|inventory|favorites)$/.test(path))return site+'/'+pieces[2];
    }
    if(sections.has(path)) return site+'/'+path;
    if(Object.hasOwn(buckets,site)) {
      for(const route of buckets[site]) if(path.startsWith(route+'/'))return site+'/'+route;
    }
    return '';
  };
})();

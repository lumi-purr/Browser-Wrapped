// Load suffixes.js first. Site keys contain only a canonical host, with no
// paths, queries, logins, fragments or ports. No URL cache is kept.
(() => {
  'use strict';
  const rules = globalThis.browserWrappedSuffixes;
  if (!(rules instanceof Set)) throw new Error('Missing local public suffix list');
  delete globalThis.browserWrappedSuffixes;

  function webHost(value) {
    if (typeof value !== 'string') return '';
    let url;
    try {
      url = new URL(value);
    } catch {
      return '';
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';

    // URL.hostname normalizes case, internationalized names and IP literals.
    const host = url.hostname.replace(/\.$/, '');
    if (!host || host[0] === '.' || host.endsWith('.') || host.includes('..')) return '';
    return host;
  }

  globalThis.siteHostForURL = function siteHostForURL(value) {
    return webHost(value).replace(/^www\./, '');
  };

  globalThis.siteForURL = function siteForURL(value) {
    const host = webHost(value);
    if (!host) return '';
    if (host[0] === '[' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;

    const labels = host.split('.');
    if (labels.length <= 2) return host;

    // The prevailing rule is the longest matching suffix, unless an
    // exception wins. The default rule * treats the final label as a suffix.
    let siteStart = labels.length - 2;
    let tail = labels[labels.length - 1];
    for (let i = labels.length - 2; i >= 0; i--) {
      const wildcard = rules.has('*.' + tail);
      tail = labels[i] + '.' + tail;
      if (rules.has('!' + tail)) return tail;
      if (wildcard || rules.has(tail)) siteStart = i - 1;
    }
    // Preserve a bare public suffix or local hostname as its own site.
    return labels.slice(Math.max(0, siteStart)).join('.');
  };
})();

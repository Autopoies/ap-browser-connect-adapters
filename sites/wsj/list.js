(() => {
  const current = new URL(location.href);
  const search = current.pathname === '/search';
  const limit = Math.max(0, Math.min(100, Number("{{args.limit}}") || 0));
  const page = Math.max(1, Number(current.searchParams.get('page')) || 1);
  const blocked = !!document.querySelector('iframe[src*="captcha-delivery.com"], #px-captcha, #challenge-running');
  const root = search ? document.querySelector('main') : document.querySelector('[data-testid="content-feed"]');
  const items = [];
  const seen = new Set();
  let loaded = false;

  for (const link of root?.querySelectorAll('a[data-testid="flexcard-headline"]') || []) {
    if (blocked) break;
    const title = link.textContent?.trim() || '';
    if (!title) continue;
    let url;
    try { url = new URL(link.getAttribute('href'), current); } catch { continue; }
    // partners.wsj.com is paid placement, not editorial WSJ. On search,
    // the rail uses mod=search_trendingnow_*, NOT mod=Searchresults.
    if (url.protocol !== 'https:' || !['www.wsj.com', 'wsj.com'].includes(url.hostname)) continue;
    if (search && url.searchParams.get('mod') !== 'Searchresults') continue;
    url.hostname = 'www.wsj.com';
    url.search = '';
    url.hash = '';
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    loaded = true;
    if (items.length >= limit) continue;
    const card = link.closest('h3')?.parentElement;
    items.push({
      title,
      url: url.href,
      summary: card?.querySelector('[data-testid="flexcard-text"]')?.textContent?.trim() || '',
      authors: [...(card?.querySelectorAll('[data-testid="author-link"]') || [])].map(a => a.textContent?.trim() || '').filter(Boolean),
      type: url.pathname.startsWith('/livecoverage/') ? 'livecoverage'
        : url.pathname.startsWith('/video/') ? 'video'
        : url.pathname.startsWith('/podcasts/') || url.pathname.startsWith('/audio/') ? 'audio' : 'article',
    });
  }

  let next_page_url = '';
  if (search && !blocked) {
    for (const link of root?.querySelectorAll('a[href]') || []) {
      let next;
      try { next = new URL(link.getAttribute('href'), current); } catch { continue; }
      if (next.origin === current.origin && next.pathname === '/search' && next.searchParams.get('query') === current.searchParams.get('query') && Number(next.searchParams.get('page')) === page + 1) {
        next_page_url = next.href;
        break;
      }
    }
  }
  // This anonymous Emotion selector is the observed no-results state; do
  // not infer empty search results from recommendation cards or page shell.
  const empty = search && !!document.querySelector('main .css-1xqr9oz > p.css-1vyy8ct');
  return {
    status: blocked ? 'blocked' : empty ? 'empty' : loaded ? 'ok' : 'unsupported_page',
    url: current.href,
    query: current.searchParams.get('query') || '',
    page,
    count: items.length,
    next_page_url,
    items,
  };
})()

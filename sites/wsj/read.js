(() => {
  const visible = (node) => {
    if (!node || !node.getClientRects().length) return false;
    for (let el = node; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (el.hidden || el.getAttribute('aria-hidden') === 'true' || style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.opacity === '0') return false;
    }
    return true;
  };
  const meta = (selector) => document.querySelector(selector)?.getAttribute('content')?.trim() || '';
  const headline = document.querySelector('h1[data-testid="headline"], h1[class*="-StyledHeadline"]');
  const paragraphSelector = '[data-testid="paragraph"], p[data-type="paragraph"]';
  // WSJ's BigTop headline is outside the body article. The crawler wrapper
  // identifies that article, unlike the author-bio <article> siblings.
  const article = headline?.closest('article') || document.querySelector('article .crawler')?.closest('article');
  const blocked = !!document.querySelector('iframe[src*="captcha-delivery.com"], #px-captcha, #challenge-running');
  const signIn = [...document.querySelectorAll('header a[href*="/client/login"]')].some(visible);
  const wall = [...document.querySelectorAll('#cx-snippet-overlay, #cx-snippet-overlay-container')].some(visible);
  const paidBody = article?.querySelector('.paywall');
  const gated = wall || (!!paidBody && !visible(paidBody));

  // Read only JSON-LD access metadata. Never extract articleBody, hidden
  // text, cookies, or site bootstrap payloads to get around a paywall.
  let free = null;
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent || 'null');
      const nodes = Array.isArray(data) ? data : data?.['@graph'] || [data];
      const item = nodes.find(node => [node?.['@type']].flat().some(type => ['NewsArticle', 'Article', 'ReportageNewsArticle'].includes(type)));
      if (typeof item?.isAccessibleForFree === 'boolean') free = item.isAccessibleForFree;
    } catch { /* A malformed metadata block must not hide readable content. */ }
  }

  const paragraphs = blocked || gated ? [] : [...(article?.querySelectorAll(paragraphSelector) || [])]
    .filter(visible)
    .map(node => node.innerText?.trim() || '')
    .filter(Boolean);
  const allText = paragraphs.join('\n\n');
  const maxChars = Math.max(0, Math.min(200000, Number("{{args.max_chars}}") || 0));
  const content = allText.slice(0, maxChars);
  const hasPaidText = !!paidBody && [...paidBody.querySelectorAll(paragraphSelector)].some(visible);
  const status = blocked ? 'blocked' : gated ? (signIn ? 'login_required' : 'subscription_required')
    : !headline || !article ? 'unsupported_page' : !paragraphs.length ? 'content_unavailable' : 'ok';
  const access = blocked ? 'blocked' : gated ? 'restricted'
    : !paragraphs.length ? 'unavailable' : hasPaidText || free === true ? 'full' : 'visible';
  let url = location.origin + location.pathname;
  try {
    const canonical = new URL(document.querySelector('link[rel="canonical"]')?.getAttribute('href') || url, location.href);
    if (['www.wsj.com', 'wsj.com'].includes(canonical.hostname) && canonical.protocol === 'https:') url = canonical.origin + canonical.pathname;
  } catch { /* Fall back to the current article path without tracking query. */ }

  return {
    status,
    access,
    url,
    title: headline?.innerText?.trim() || '',
    description: document.querySelector('[data-testid="dek-block"]')?.innerText?.trim() || meta('meta[name="description"]'),
    authors: [...new Set([...(article?.querySelectorAll('[data-testid="byline"] [data-testid="author-link"]') || [])].map(a => a.textContent?.trim() || '').filter(Boolean))],
    published_at: meta('meta[property="article:published_time"]'),
    modified_at: meta('meta[property="article:modified_time"]'),
    content,
    paragraph_count: paragraphs.length,
    truncated: content.length < allText.length,
    message: status === 'login_required' ? 'Sign in manually in this Chrome profile, or select the logged-in profile with --profile, then retry.'
      : status === 'subscription_required' ? 'WSJ is restricting this article. Check the subscription in this Chrome profile; the adapter does not bypass the wall.'
      : status === 'blocked' ? 'Complete the browser challenge manually, then retry.'
      : status !== 'ok' ? 'No readable standard WSJ article body. Live coverage, podcasts, videos, and interactive layouts are not supported by read.'
      : access === 'visible' ? 'Visible article paragraphs only; full-text entitlement could not be confirmed.' : '',
  };
})()

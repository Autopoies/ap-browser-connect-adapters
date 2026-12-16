import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';
import YAML from 'yaml';

const site = new URL('../sites/wsj/', import.meta.url);
const source = (name) => readFileSync(new URL(name, site), 'utf8');
const base = 'https://www.wsj.com';

// Match the CLI's escape_js_string_fragment, not raw template replacement.
function expand(text, args) {
  const escapes = { '\\': '\\\\', "'": "\\'", '"': '\\"', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\b': '\\b', '\f': '\\f', '`': '\\`', '\u2028': '\\u2028', '\u2029': '\\u2029', '$': '\\$' };
  return text.replace(/\{\{args\.(\w+)\}\}/g, (_, key) => String(args[key] ?? '').replace(/[\\'"\n\r\t\b\f`\u2028\u2029]|\$(?=\{)/g, ch => escapes[ch]));
}

function page(html, href = `${base}/news/latest-headlines`) {
  const { document, window } = parseHTML(`<html><head></head><body>${html}</body></html>`);
  const style = (el) => ({ display: el.style.display || 'block', visibility: el.style.visibility || 'visible', opacity: el.style.opacity || '1' });
  // linkedom supplies CSS selection/text; these deterministic layout shims
  // model the browser visibility contract without starting Chrome in CI.
  window.HTMLElement.prototype.getClientRects = function () {
    for (let el = this; el; el = el.parentElement) {
      if (el.hidden || el.style.display === 'none') return [];
    }
    return [{ width: 100, height: 20 }];
  };
  const navigations = [];
  const location = new URL(href);
  location.assign = (url) => navigations.push(url);
  const context = vm.createContext({ document, location, URL, getComputedStyle: style });
  return { context, document, location, navigations };
}
function run(file, fixture, args = {}) {
  const result = vm.runInContext(expand(source(file), { limit: 10, max_chars: 50000, url: '', ...args }), fixture.context);
  return JSON.parse(JSON.stringify(result));
}
const card = (url, title = 'Headline', extra = '') => `<div><h3><a data-testid="flexcard-headline" href="${url}">${title}</a></h3><p data-testid="flexcard-text">Summary</p><a data-testid="author-link">Author</a>${extra}</div>`;
const paragraph = (text, attrs = '') => `<p data-testid="paragraph" ${attrs}>${text}</p>`;
// The live BigTop headline is a sibling of article, not inside article.
const article = (body, extra = '') => `<div data-testid="big-top"><h1 data-testid="headline">Article title</h1><h2 data-testid="dek-block">Description</h2></div><article><div class="crawler"><div data-testid="byline"><a data-testid="author-link">Writer</a></div><section>${body}</section></div></article>${extra}`;
const signedIn = '<header><div class="css-x-CustomerNavWrapper"><button class="css-x-NavButton">Reader</button></div></header>';
const signedOut = '<header><div class="css-x-CustomerNavWrapper"><a href="/client/login">Sign In</a></div></header>';

test('news extracts multiple real cards, deduplicates URLs and excludes partner ads/rail', () => {
  const html = `<div data-testid="content-feed">${card('/finance/one?mod=one', 'One')}${card('/finance/one?mod=two', 'Duplicate')}${card('/tech/two', 'Two')}${card('/world/three', 'Three')}${card('https://partners.wsj.com/ad', 'Ad')}${card('/empty', ' ')}</div>${card('/rail', 'Recommendation')}`;
  const result = run('list.js', page(html));
  assert.equal(result.status, 'ok');
  assert.equal(result.count, 3);
  assert.deepEqual(result.items.map(x => x.title), ['One', 'Two', 'Three']);
  assert.deepEqual(result.items[0], { title: 'One', url: `${base}/finance/one`, summary: 'Summary', authors: ['Author'], type: 'article' });
});

test('search excludes trending and sponsor cards and preserves next-page query', () => {
  const html = `<main>${card('/tech/one?mod=Searchresults&pos=1&page=2', 'Result')}${card('/tech/trending?mod=search_trendingnow_article_pos1', 'Trending')}${card('https://partners.wsj.com/ad?mod=SponsorSearchresults', 'Sponsor')}<a href="/search?query=AI&page=1">Previous</a><a href="/search?query=other&page=3">Wrong query</a><a href="/search?query=AI&page=3">Next</a></main>`;
  const result = run('list.js', page(html, `${base}/search?query=AI&page=2`));
  assert.equal(result.count, 1);
  assert.equal(result.page, 2);
  assert.equal(result.query, 'AI');
  assert.equal(result.next_page_url, `${base}/search?query=AI&page=3`);
});

test('empty results are not confused with a populated recommendation rail', () => {
  const result = run('list.js', page(`<main><div class="css-1xqr9oz"><p class="css-1vyy8ct">Opaque localized message</p></div>${card('/rail?mod=search_trendingnow_article_pos1')}</main>`, `${base}/search?query=none`));
  assert.equal(result.status, 'empty');
  assert.equal(result.count, 0);
});

test('missing page structure is unsupported, not a successful empty list', () => {
  assert.equal(run('list.js', page('<main>Loading shell</main>', `${base}/search?query=AI`)).status, 'unsupported_page');
});

test('only ads, malformed URLs, and lookalike hosts cannot prove an editorial list loaded', () => {
  const fixture = page(`<div data-testid="content-feed">${card('https://partners.wsj.com/ad')}${card('https://www.wsj.com.evil.test/story')}${card('javascript:alert(1)')}${card('https://[bad')}</div>`);
  assert.equal(run('list.js', fixture).status, 'unsupported_page');
  assert.equal(run('list.js', fixture).count, 0);
});

test('list limit zero/negative and upper bounds; link types remain explicit', () => {
  const fixture = page(`<div data-testid="content-feed">${card('/livecoverage/live', 'Live')}${card('/podcasts/episode', 'Audio')}${card('/video/movie', 'Video')}</div>`);
  assert.equal(run('list.js', fixture, { limit: 0 }).count, 0);
  assert.equal(run('list.js', fixture, { limit: -1 }).count, 0);
  assert.deepEqual(run('list.js', fixture).items.map(x => x.type), ['livecoverage', 'audio', 'video']);
  const many = page(`<div data-testid="content-feed">${Array.from({ length: 110 }, (_, i) => card(`/tech/${i}`)).join('')}</div>`);
  assert.equal(run('list.js', many, { limit: 500 }).count, 100);
});

test('status distinguishes login, signed-out, unknown and challenge without account PII', () => {
  assert.equal(run('status.js', page(signedIn, `${base}/`)).logged_in, true);
  assert.equal(run('status.js', page(signedOut, `${base}/`)).status, 'login_required');
  assert.equal(run('status.js', page('', `${base}/`)).logged_in, null);
  const blocked = run('status.js', page(`${signedIn}<div id="px-captcha"></div>`));
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.logged_in, null);
  assert.ok(!JSON.stringify(blocked).includes('Reader'));
});

test('paid article reads only visible paragraphs in the body article, not author biographies', () => {
  const fixture = page(article(`${paragraph('Lead')}<div class="paywall">${paragraph('Paid body')}${paragraph('Hidden', 'style="display:none"')}${paragraph('Invisible', 'style="visibility:hidden"')}</div>`, `<article>${paragraph('Related article')}</article><meta property="article:published_time" content="2026-10-30T12:00:00Z">`), `${base}/finance/article?mod=tracking`);
  const result = run('read.js', fixture);
  assert.equal(result.status, 'ok');
  assert.equal(result.access, 'full');
  assert.equal(result.content, 'Lead\n\nPaid body');
  assert.deepEqual(result.authors, ['Writer']);
  assert.equal(result.url, `${base}/finance/article`);
  assert.equal(result.published_at, '2026-10-30T12:00:00Z');
  assert.equal(result.paragraph_count, 2);
});

test('signed-out snippet returns login_required, never hidden/bootstrap full text', () => {
  const fixture = page(`${signedOut}${article(`${paragraph('Teaser')}<div style="display:none">${paragraph('Hidden paid body')}</div>`, '<div id="cx-snippet-overlay">Subscribe</div><script type="application/ld+json">{"@type":"NewsArticle","isAccessibleForFree":false,"articleBody":"Secret bootstrap body"}</script>')}`);
  const result = run('read.js', fixture);
  assert.equal(result.status, 'login_required');
  assert.equal(result.access, 'restricted');
  assert.equal(result.content, '');
  assert.equal(result.paragraph_count, 0);
  assert.ok(!JSON.stringify(result).includes('Secret bootstrap body'));
});

test('signed-in subscription wall is distinct from a login wall', () => {
  const result = run('read.js', page(`${signedIn}${article(paragraph('Teaser'), '<div id="cx-snippet-overlay">Subscribe</div>')}`));
  assert.equal(result.status, 'subscription_required');
  assert.equal(result.content, '');
});

test('hidden paid body stays restricted even if an overlay is absent', () => {
  const result = run('read.js', page(article(`${paragraph('Lead')}<div class="paywall" style="display:none">${paragraph('Restricted')}</div>`)));
  assert.equal(result.status, 'subscription_required');
  assert.equal(result.content, '');
});

test('hidden overlays are not false paywalls; absent access proof is visible, not full', () => {
  const fixture = page(article(paragraph('Visible body'), '<div id="cx-snippet-overlay" style="display:none"></div>'));
  assert.equal(run('read.js', fixture).access, 'visible');
  fixture.document.head.innerHTML = '<script type="application/ld+json">[{"@type":"WebPage"},{"@type":"NewsArticle","isAccessibleForFree":true}]</script>';
  assert.equal(run('read.js', fixture).access, 'full');
});

test('legacy StyledHeadline and data-type paragraphs are supported without UI/quick-summary text', () => {
  const html = '<h1 class="css-x-StyledHeadline-Styled">Legacy title</h1><article><div class="crawler"><p>Listen and quick summary UI</p><div class="paywall"><p data-type="paragraph">Legacy paid paragraph</p></div></div></article>';
  const result = run('read.js', page(html));
  assert.equal(result.status, 'ok');
  assert.equal(result.access, 'full');
  assert.equal(result.title, 'Legacy title');
  assert.equal(result.content, 'Legacy paid paragraph');
  const wait = YAML.parse(source('read.yaml')).steps[1].wait.eval;
  assert.equal(vm.runInContext(expand(wait, { url: '' }), page(html).context), true);
});

test('read caps returned text honestly, including max_chars=0', () => {
  const fixture = page(article(paragraph('abcdefgh')));
  assert.equal(run('read.js', fixture, { max_chars: 3 }).content, 'abc');
  assert.equal(run('read.js', fixture, { max_chars: 3 }).truncated, true);
  assert.equal(run('read.js', fixture, { max_chars: 0 }).content, '');
  assert.equal(run('read.js', fixture, { max_chars: 0 }).truncated, true);
});

test('malformed metadata does not lose content and absent article is unsupported', () => {
  const fixture = page(article(paragraph('Readable'), '<script type="application/ld+json">{bad</script>'));
  assert.equal(run('read.js', fixture).content, 'Readable');
  assert.equal(run('read.js', page('<main>Not an article</main>')).status, 'unsupported_page');
  assert.equal(run('read.js', page(article(''))).status, 'content_unavailable');
});

test('challenge never reports stale cards or article text as success', () => {
  assert.equal(run('list.js', page(`<div id="px-captcha"></div><div data-testid="content-feed">${card('/tech/one')}</div>`)).count, 0);
  const result = run('read.js', page(article(paragraph('Stale body'), '<div id="px-captcha"></div>')));
  assert.equal(result.status, 'blocked');
  assert.equal(result.content, '');
});

test('open accepts only HTTPS WSJ URLs/absolute paths and leaves current article alone', () => {
  const fixture = page('', `${base}/finance/old`);
  assert.equal(run('read-open.js', fixture).navigating, false);
  assert.equal(run('read-open.js', fixture, { url: '/tech/new' }).navigating, true);
  assert.deepEqual(fixture.navigations, [`${base}/tech/new`]);
  assert.equal(run('read-open.js', fixture, { url: `${base}/finance/old` }).navigating, false);
  for (const url of ['https://evil.test/a', 'https://www.wsj.com.evil.test/a', '//evil.test/a', 'http://www.wsj.com/a', 'javascript:alert(1)', 'https://user:pass@www.wsj.com/a', 'https://www.wsj.com:444/a', 'https://partners.wsj.com/a', 'relative-path']) {
    assert.throws(() => run('read-open.js', fixture, { url }), /INVALID_ARGUMENT/);
  }
});

test('templates handle quotes, backslashes, line breaks and literal interpolation safely', () => {
  const fixture = page('');
  const url = `${base}/tech/article?q="x"&phrase='y'&path=\\test\n&value=\u2028\u2029\u0060\u0024{notCode}`;
  assert.equal(run('read-open.js', fixture, { url }).navigating, true);
  assert.equal(fixture.navigations.length, 1);
});

test('all declared eval/wait templates compile and invalid search args fail before goto', () => {
  for (const name of ['news', 'search', 'status', 'read']) {
    const adapter = YAML.parse(source(`${name}.yaml`));
    const args = Object.fromEntries(Object.entries(adapter.args || {}).map(([key, def]) => [key, def.default ?? (def.type === 'int' ? 1 : 'query')]));
    for (const step of adapter.steps) {
      const text = step.eval ? (step.eval.endsWith('.js') ? source(step.eval) : step.eval) : step.wait?.eval;
      if (text) new vm.Script(expand(text, args));
    }
  }
  const guard = YAML.parse(source('search.yaml')).steps[0].eval;
  assert.throws(() => vm.runInNewContext(expand(guard, { query: '', page: 1 })), /INVALID_ARGUMENT/);
  assert.throws(() => vm.runInNewContext(expand(guard, { query: 'AI', page: 0 })), /INVALID_ARGUMENT/);
});

test('read wait cannot be satisfied by an old article while another URL loads', () => {
  const wait = YAML.parse(source('read.yaml')).steps[1].wait.eval;
  const fixture = page(article(paragraph('Old body')), `${base}/finance/old?gift=old`);
  assert.equal(vm.runInContext(expand(wait, { url: `${base}/tech/new` }), fixture.context), false);
  assert.equal(vm.runInContext(expand(wait, { url: `${base}/finance/old?gift=new` }), fixture.context), false);
  assert.equal(vm.runInContext(expand(wait, { url: '' }), fixture.context), true);
  fixture.document.__apBrowserWsjNavigating = true;
  assert.equal(vm.runInContext(expand(wait, { url: '' }), fixture.context), false);
});

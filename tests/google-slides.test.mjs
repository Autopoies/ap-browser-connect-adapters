import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const site = new URL('../sites/google-slides/', import.meta.url);
const source = (name) => readFileSync(new URL(name, site), 'utf8');
const PRES = 'TestPresentationFixtureId0000000000000000000';
const DOC = 'TestDocumentFixtureId00000000000000000000000';
const SHEET = 'TestSpreadsheetFixtureId00000000000000000000';

// Match the CLI's escape_js_string_fragment, not raw template replacement.
function expand(text, args) {
  const escapes = { '\\': '\\\\', "'": "\\'", '"': '\\"', '\n': '\\n', '\r': '\\r', '\t': '\\t', '`': '\\`' };
  return text.replace(/\{\{args\.(\w+)\}\}/g, (_, key) => String(args[key] ?? '').replace(/[\\'"\n\r\t`]/g, (ch) => escapes[ch]));
}

const HTMLPRESENT = `<!DOCTYPE html><html><head><title>Deck Fixture - Google Slides</title></head><body>
<div role="group" class="slide" title="Slide 1">
  <h1 class="offscreen-header">1 of 2</h1>
  <section class="slide-content" style="overflow:hidden;width:960px; height:540px;background-image: url(https://docs.google.com/presentation/u/0/d/${PRES}/viewpage?pageid=p&amp;rev=5&amp;w=960&amp;h=540);">
    <div class="shape" style="width:876px; height:197px; top:87px; left:41px">
      <p style="font-weight:700;font-style:normal;font-size:52.0pt;">Deck Title</p>
    </div>
    <div class="shape" style="width:876px; height:65px; top:306px; left:41px">
      <p style="font-weight:700;">Bold<span style="font-weight:400;"> and </span><span style="font-weight:400;font-style:italic;">italic</span><span style="font-weight:400;"> plus </span><a href="https://www.google.com/url?q=https://example.com/a&amp;sa=D"><span>link</span></a><span style="font-weight:400;"> and </span><span style="font-weight:400;text-decoration:line-through;">old</span></p>
    </div>
  </section>
  <aside class="slide-notes"><p>Talk about the architecture.</p></aside>
</div>
<div role="group" class="slide" title="Slide 2">
  <h1 class="offscreen-header">2 of 2</h1>
  <section class="slide-content" style="overflow:hidden;width:960px; height:540px;background-image: url(https://docs.google.com/presentation/u/0/d/${PRES}/viewpage?pageid=g2_0&amp;rev=5&amp;w=960&amp;h=540);">
    <div class="shape" style="width:876px; height:42px; top:55px; left:41px">
      <p style="font-weight:400;font-size:28.0pt;">Metrics</p>
    </div>
    <div class="shape" style="width:876px; height:200px; top:120px; left:41px">
      <ul class="list-kix_abc-0"><style>ul.list-kix_abc-0 > li { list-style-type: none }</style><li value="1">First point</li></ul>
      <ul class="list-kix_abc-1"><li value="1">Nested point</li></ul>
      <ol class="list-kix_def-0 start"><style>ol > li { list-style-type: none }</style><li value="1">Step one</li><li value="2">Step two</li></ol>
      <p>\u200b</p>
    </div>
    <table role="table" class="table" style="top:340px; left:41px"><tbody>
      <tr><td><div><p style="font-weight:700;">Metric</p></div></td><td><div><p style="font-weight:700;">Value</p></div></td></tr>
      <tr><td><div><p>A|B</p></div></td><td><div><p>12ms</p></div></td></tr>
    </tbody></table>
  </section>
</div>
</body></html>`;

function page(href, { status = 200, html = HTMLPRESENT, bodyHtml = '<input class="docs-title-input" value="Live Deck">' } = {}) {
  const { document } = parseHTML(`<html><body>${bodyHtml}</body></html>`);
  const exportDoc = parseHTML(html).document;
  const location = new URL(href);
  class XMLHttpRequest {
    open(_method, url) { this.url = url; }
    send() {
      if (this.url.includes('/export/png')) {
        this.status = 200;
        this.responseURL = `https://docs.google.com${this.url}`;
        const buf = new ArrayBuffer(33);
        const u8 = new Uint8Array(buf);
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].forEach((b, i) => { u8[i] = b; });
        u8[12] = 0x49; u8[13] = 0x48; u8[14] = 0x44; u8[15] = 0x52;
        const dv = new DataView(buf);
        dv.setUint32(16, 960);
        dv.setUint32(20, 540);
        this.response = buf;
        queueMicrotask(() => this.onload());
        return;
      }
      this.status = status;
      this.responseURL = `https://docs.google.com${this.url}`;
      this.response = status === 200 ? exportDoc : null;
      queueMicrotask(() => this.onload());
    }
  }
  const context = vm.createContext({
    document, location, URL, URLSearchParams, XMLHttpRequest, setTimeout, queueMicrotask, atob, btoa,
    getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
    sessionStorage: {
      _m: new Map(),
      getItem(k) { return this._m.get(k) ?? null; },
      setItem(k, v) { this._m.set(k, String(v)); },
      removeItem(k) { this._m.delete(k); },
    },
  });
  context.window = context;
  return context;
}

const DEFAULTS = {
  doc: '', type: 'presentation', slide: '', as: 'markdown', include_notes: true, max_chars: 100000,
  regex: false, all: false, delete: false, with: '', html: false, inline: false, text: '',
  after: '', on: '', target: 'title', data: '', no_header: false, set: '', append: '', clear: false,
  layout: '', name: '', to: '', color: '', apply_all: false, skip: true,
  bold: '', italic: '', underline: '', font: '', size: '', text_color: '', highlight: '', align: '', valign: '', list: '', line_spacing: '',
  url: '', b64: '', mime: '', kind: '', x: '', y: '', width: '', height: '', scale_x: '', scale_y: '', lock_aspect: '', rotate: '', flip: '', opacity: '',
  order: '', center: '', fill: '', border_color: '', border_weight: '', border_dash: '', effect: '',
  table: '', row: '', col: '', cell: '', range: '', items: '', reload: false, all: false,
  file: '', pages: '', after: '', keep_theme: true,
};
const run = (file, context, args = {}) => vm.runInContext(expand(source(file), { ...DEFAULTS, ...args }), context);
const presUrl = `https://docs.google.com/presentation/d/${PRES}/edit?slide=id.p#slide=id.p`;

test('type lock accepts a presentation tab and reports doc_type', async () => {
  const result = await run('lib.js', page(presUrl));
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { doc_type: 'presentation', doc_id: PRES, on_page: true });
});

test('type lock rejects Docs, Sheets, Forms URLs, tabs and non-presentation --type', async () => {
  await assert.rejects(run('lib.js', page(`https://docs.google.com/document/d/${DOC}/edit`)), /TYPE_MISMATCH.*document/);
  await assert.rejects(run('lib.js', page(`https://docs.google.com/spreadsheets/d/${SHEET}/edit`)), /TYPE_MISMATCH.*spreadsheet/);
  await assert.rejects(run('lib.js', page(presUrl), { doc: `https://docs.google.com/document/d/${DOC}/edit` }), /TYPE_MISMATCH.*document/);
  await assert.rejects(run('lib.js', page(presUrl), { type: 'document' }), /UNSUPPORTED_TYPE/);
  await assert.rejects(run('lib.js', page('https://docs.google.com/presentation/u/0/')), /NO_DOC/);
  await assert.rejects(run('lib.js', page('https://mail.google.com/mail/u/0/')), /WRONG_SITE/);
  await assert.rejects(run('lib.js', page(presUrl), { doc: 'https://evil.example/presentation/d/x' }), /BAD_DOC/);
});

test('--doc supports account-scoped URLs and raw presentation IDs', async () => {
  const other = 'B'.repeat(44);
  assert.equal((await run('lib.js', page(presUrl), { doc: other })).on_page, false);
  assert.equal((await run('lib.js', page(`https://docs.google.com/presentation/u/2/d/${PRES}/edit`))).doc_id, PRES);
});

test('non-presentation ID fails closed on htmlpresent 404', async () => {
  const context = page(presUrl, { status: 404 });
  await run('lib.js', context, { doc: DOC });
  await assert.rejects(run('read.js', context), /EXPORT_FAILED.*not a Google Slides presentation/);
});

test('read renders Markdown: style overrides, lists, unwrapped links, tables, speaker notes', async () => {
  const context = page(presUrl);
  await run('lib.js', context);
  const result = await run('read.js', context);
  assert.equal(result.doc_type, 'presentation');
  assert.equal(result.title, 'Live Deck');
  assert.equal(result.slide_count, 2);
  assert.equal(result.slides_returned, 2);
  const md = result.content;
  assert.match(md, /^## Slide 1: Deck Title <!-- id:p -->/);
  assert.match(md, /\*\*Bold\*\* and \*italic\* plus \[link\]\(https:\/\/example\.com\/a\) and ~~old~~/);
  assert.match(md, /> \*\*Speaker Notes:\*\* Talk about the architecture\./);
  assert.match(md, /- First point\n  - Nested point/);
  assert.match(md, /1\. Step one\n2\. Step two/);
  assert.match(md, /\| \*\*Metric\*\* \| \*\*Value\*\* \|\n\| --- \| --- \|\n\| A\\\|B \| 12ms \|/);
  assert.doesNotMatch(md, /list-style-type/);
});

test('read supports --slide index, range, last, slide_id, --include_notes false, text and blocks', async () => {
  const context = page(presUrl);
  await run('lib.js', context);

  const s1 = await run('read.js', context, { slide: '1', as: 'text', include_notes: false });
  assert.equal(s1.slides_returned, 1);
  assert.doesNotMatch(s1.content, /Speaker Notes|\*\*|Metrics/);

  const byId = await run('read.js', context, { slide: 'g2_0', as: 'blocks' });
  const parsed = JSON.parse(byId.content);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].slide_id, 'g2_0');
  assert.equal(parsed[0].width, 960);
  assert.equal(parsed[0].height, 540);
  assert.equal(parsed[0].elements.find((e) => e.kind === 'table').blocks[0].rows[1][1], '12ms');

  const range = await run('read.js', context, { slide: '1-2' });
  assert.equal(range.slides_returned, 2);

  await assert.rejects(run('read.js', context, { slide: '9' }), /SLIDE_NOT_FOUND/);
});

test('outline lists slides with indices, ids, titles, notes preview and deep links', async () => {
  const context = page(presUrl);
  await run('lib.js', context);
  const outline = await run('outline.js', context);
  assert.equal(outline.count, 2);
  assert.equal(outline.slides[0].slide_id, 'p');
  assert.equal(outline.slides[0].has_notes, true);
  assert.match(outline.slides[0].url, /#slide=id\.p$/);
  assert.equal(outline.slides[1].slide_id, 'g2_0');
  assert.equal(outline.slides[1].title, 'Metrics');
});

test('table-init parses JSON 2D arrays, pipe-delimited Markdown tables, TSV, and raw HTML', async () => {
  const ctx1 = page(presUrl);
  await run('lib.js', ctx1);
  const r1 = await run('table-init.js', ctx1, { data: '[["K","V"],["a","1"],["b","2"]]' });
  assert.equal(r1.rows, 3);
  assert.equal(r1.cols, 2);
  assert.match(ctx1.window.__apbGslidesRun.html, /<th>K<\/th><th>V<\/th>/);

  const ctx2 = page(presUrl);
  await run('lib.js', ctx2);
  const r2 = await run('table-init.js', ctx2, { data: '| H1 | H2 |\n| --- | --- |\n| x | y |' });
  assert.equal(r2.rows, 2);
  assert.equal(r2.cols, 2);

  const ctx3 = page(presUrl);
  await run('lib.js', ctx3);
  const r3 = await run('table-init.js', ctx3, { data: '<table><tr><td>1</td><td>2</td></tr></table>' });
  assert.equal(r3.rows, 1);
  assert.equal(r3.cols, 2);
  assert.match(ctx3.window.__apbGslidesRun.html, /border="1"/);
});

test('argument validation fails closed across write commands', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);

  await assert.rejects(run('add-slide-init.js', ctx, { layout: 'bogus' }), /BAD_ARG/);
  await assert.rejects(run('layout-init.js', ctx, { name: 'bogus' }), /BAD_ARG/);
  await assert.rejects(run('move-slide-init.js', ctx, { to: 'sideways' }), /BAD_ARG/);
  await assert.rejects(run('bg-init.js', ctx, { color: 'blue' }), /BAD_ARG/);
  await assert.rejects(run('notes-init.js', ctx, { set: 'a', append: 'b' }), /BAD_ARG/);
  await assert.rejects(run('replace-init.js', ctx, { find: 'x', with: 'y', delete: true }), /BAD_ARG/);
  await assert.rejects(run('insert-init.js', ctx, { after: 'x', text: 'a\nb' }), /BAD_ARG/);
  await assert.rejects(run('format-init.js', ctx, { on: 'x' }), /BAD_ARG.*nothing to format/);
  await assert.rejects(run('format-init.js', ctx, { on: 'x', align: 'diagonal' }), /BAD_ARG/);
  await assert.rejects(run('format-init.js', ctx, { on: 'x', text_color: 'none' }), /BAD_ARG/);
});

test('find/replace dialog respects Slides 0-of-N counter, regex toggle, and verification', async () => {
  const html = `<html><body>
    <div id="docs-toolbar"><div class="goog-toolbar-separator"></div></div>
    <div class="appsDocsUiWizFindandreplacedialogContainer">
      <div class="appsDocsUiWizFindandreplacedialogInputsContainer">
        <input type="text" value="" />
        <input type="text" value="" />
      </div>
      <div class="appsDocsUiWizFindandreplacedialogCheckboxesContainer">
        <div><input type="checkbox" id="mc" /><span>Match case</span></div>
        <div><input type="checkbox" id="mr" /><span>Use regular expressions</span></div>
      </div>
      <div class="appsDocsUiWizFindandreplacedialogButtonsContainer">
        <button>Replace</button><button>Replace all</button><button>Prev</button><button>Next</button>
      </div>
      <div class="appsDocsUiWizFindandreplacedialogFindInputCounter">0 of 1</div>
      <div class="appsDocsUiWizFindandreplacedialogCloseButtonContainer"><button>X</button></div>
    </div>
  </body></html>`;
  const ctx = page(presUrl, { bodyHtml: html });
  for (const cb of ctx.document.querySelectorAll('input[type="checkbox"]')) {
    cb.click = function click() { this.checked = !this.checked; };
  }
  await run('lib.js', ctx);
  await run('replace-init.js', ctx, { find: 'Alpha', with: 'Beta', regex: true });
  await run('find-prepare.js', ctx);
  assert.equal(ctx.document.querySelector('#mc').checked, true);
  assert.equal(ctx.document.querySelector('#mr').checked, true);

  ctx.document.querySelector('[data-apb-gslides-find]').value = 'Alpha';
  ctx.document.querySelector('[data-apb-gslides-replace]').value = 'Beta';
  ctx.window.__apbGslidesRun.count = 1;
  await run('replace-pick.js', ctx);
  ctx.document.querySelector('.appsDocsUiWizFindandreplacedialogFindInputCounter').textContent = '0 of 0';
  const res = await run('replace-verify.js', ctx);
  assert.equal(res.status, 'replaced');
  assert.equal(res.verified, true);
  assert.equal(res.replaced, 1);

  // Subsequent non-regex search resets regex checkbox back OFF.
  await run('find-init.js', ctx, { text: 'Metrics' });
  await run('find-prepare.js', ctx);
  assert.equal(ctx.document.querySelector('#mr').checked, false);
});

test('image, upload-image, shape, transform, arrange, style-element, link, theme, transition init validation', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);

  // image
  await assert.rejects(run('image-init.js', ctx, { url: 'ftp://bad' }), /BAD_ARG/);
  await run('image-init.js', ctx, { url: 'https://example.com/a.png', slide: '2' });
  assert.equal(ctx.window.__apbGslidesRun.imageUrl, 'https://example.com/a.png');

  // upload-image (supports data URI, raw b64, extension mime inference, and rejects invalid mime)
  await run('upload-image-init.js', ctx, { b64: 'data:image/jpeg;base64,AAAA', name: 'x.jpg' });
  assert.equal(ctx.window.__apbGslidesRun.mime, 'image/jpeg');
  await run('upload-image-init.js', ctx, { b64: 'AAAA', name: 'chart.webp' });
  assert.equal(ctx.window.__apbGslidesRun.mime, 'image/webp');
  await assert.rejects(run('upload-image-init.js', ctx, { b64: 'AAAA', mime: 'application/pdf' }), /BAD_ARG/);

  // shape aliases
  await run('shape-init.js', ctx, { kind: 'circle', text: 'Node' });
  assert.equal(ctx.window.__apbGslidesRun.spec.cat, 0);
  assert.equal(ctx.window.__apbGslidesRun.spec.idx, 12);
  await run('shape-init.js', ctx, { kind: 'arrow-right' });
  assert.equal(ctx.window.__apbGslidesRun.spec.cat, 1);
  assert.equal(ctx.window.__apbGslidesRun.spec.idx, 0);

  // transform (auto unlocks aspect ratio when both width and height are supplied)
  await assert.rejects(run('transform-init.js', ctx, { target: 'image' }), /BAD_ARG.*nothing to transform/);
  await assert.rejects(run('transform-init.js', ctx, { target: 'image', opacity: '150' }), /BAD_ARG/);
  await assert.rejects(run('transform-init.js', ctx, { target: 'image', flip: 'diagonal' }), /BAD_ARG/);
  await run('transform-init.js', ctx, { target: 'image', x: '1.5', y: '2', width: '3', height: '2', rotate: '15' });
  assert.equal(ctx.window.__apbGslidesRun.lockAspect, false);
  assert.equal(ctx.window.__apbGslidesRun.x, '1.5');
  assert.equal(ctx.window.__apbGslidesRun.rotate, '15');

  // arrange (requires exactly one of order / center / rotate)
  await assert.rejects(run('arrange-init.js', ctx, { target: 'last' }), /BAD_ARG/);
  await assert.rejects(run('arrange-init.js', ctx, { target: 'last', order: 'front', center: 'horizontal' }), /BAD_ARG/);
  await run('arrange-init.js', ctx, { target: 'last', order: 'back' });
  assert.equal(ctx.window.__apbGslidesRun.subIdx, 3);
  await run('arrange-init.js', ctx, { target: 'last', center: 'horizontal' });
  assert.equal(ctx.window.__apbGslidesRun.subIdx, 0);
  await run('arrange-init.js', ctx, { target: 'last', rotate: 'cw90' });
  assert.equal(ctx.window.__apbGslidesRun.subIdx, 0);

  // style-element
  await assert.rejects(run('style-element-init.js', ctx, { target: 'last' }), /BAD_ARG/);
  await assert.rejects(run('style-element-init.js', ctx, { target: 'last', border_weight: '7' }), /BAD_ARG/);
  await run('style-element-init.js', ctx, { target: 'last', fill: 'transparent', border_color: '#1a73e8', border_weight: '3', border_dash: 'dash' });
  assert.equal(ctx.window.__apbGslidesRun.queue.length, 4);

  // link, theme, transition, format --line_spacing
  await assert.rejects(run('link-init.js', ctx, { url: 'javascript:alert(1)', target: 'last' }), /BAD_ARG/);
  await assert.rejects(run('link-init.js', ctx, { url: 'https://example.com', target: '' }), /BAD_ARG/);
  await run('theme-init.js', ctx, { name: 'list' });
  assert.equal(ctx.window.__apbGslidesRun.listOnly, true);
  await assert.rejects(run('transition-init.js', ctx, { effect: 'explode' }), /BAD_ARG/);
  await run('transition-init.js', ctx, { effect: 'fade', apply_all: true });
  assert.equal(ctx.window.__apbGslidesRun.effectIndex, 2);
  assert.equal(ctx.window.__apbGslidesRun.applyAll, true);
  await assert.rejects(run('format-init.js', ctx, { on: 'x', line_spacing: '3' }), /BAD_ARG/);
  await run('format-init.js', ctx, { on: 'x', line_spacing: '1.5' });
  assert.equal(ctx.window.__apbGslidesRun.queue[0].spacingIndex, 2);
});

test('dialog() picks the visible Find & replace instance and softAbort re-throws after cleanup', async () => {
  const dialogHtml = (vis) => `<div class="appsDocsUiWizFindandreplacedialogContainer" style="visibility:${vis}">
    <div class="appsDocsUiWizFindandreplacedialogInputsContainer"><input type="text" value="Alpha" /><input type="text" value="Beta" /></div>
    <div class="appsDocsUiWizFindandreplacedialogCheckboxesContainer"><div><input type="checkbox" /></div><div><input type="checkbox" /></div></div>
    <div class="appsDocsUiWizFindandreplacedialogButtonsContainer"><button>R</button><button>RA</button><button>P</button><button>N</button></div>
    <div class="appsDocsUiWizFindandreplacedialogFindInputCounter">0 of 0</div>
    <div class="appsDocsUiWizFindandreplacedialogCloseButtonContainer"><button>X</button></div>
  </div>`;
  const html = `<html><body>
    <div id="docs-toolbar"><div class="goog-toolbar-separator"></div></div>
    ${dialogHtml('hidden')}${dialogHtml('visible')}
  </body></html>`;
  const ctx = page(presUrl, { bodyHtml: html });
  ctx.getComputedStyle = (el) => ({ display: el.style?.display || 'block', visibility: el.style?.visibility || 'visible' });
  const sep = ctx.document.querySelector('.goog-toolbar-separator');
  sep.getBoundingClientRect = () => ({ x: 0, y: 0, width: 12, height: 12 });
  await run('lib.js', ctx);
  const picked = await vm.runInContext('window.__apbGslides.dialog().find.value', ctx);
  assert.equal(picked, 'Alpha');
  const dialogs = ctx.document.querySelectorAll('.appsDocsUiWizFindandreplacedialogContainer');
  dialogs[1].style.visibility = 'hidden';
  assert.equal(await vm.runInContext('window.__apbGslides.dialog()', ctx), null);

  // Re-show and softAbort: records the failure, focuses the dialog input, tags an inert target.
  dialogs[1].style.visibility = 'visible';
  ctx.__apbGslidesRun = { cmd: 'replace' };
  const aborted = await vm.runInContext('window.__apbGslides.softAbort("NOT_FOUND", "missing text")', ctx);
  assert.equal(aborted.aborted, 'NOT_FOUND');
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.__apbGslidesRun.error)), { code: 'NOT_FOUND', message: 'missing text' });
  assert.equal(sep.hasAttribute('data-apb-gslides-click'), true);

  // result.js waits for the dialog to be hidden (native Escape step) then re-throws.
  dialogs[1].style.visibility = 'hidden';
  await assert.rejects(run('result.js', ctx), /google-slides \[NOT_FOUND\]: missing text/);
});

test('render-slide decodes the export PNG, verifies its signature and returns base64 + rev', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);
  const res = await run('render-slide.js', ctx, { slide: '2' });
  assert.equal(res.status, 'ok');
  assert.equal(res.slide_id, 'g2_0');
  assert.equal(res.rev, 5);
  assert.equal(res.width, 960);
  assert.equal(res.height, 540);
  assert.equal(res.mime, 'image/png');
  assert.equal(Buffer.from(res.png_b64, 'base64')[0], 0x89);
  assert.match(res.url, new RegExp(`/presentation/d/${PRES}/edit$`));
  await assert.rejects(run('render-slide.js', ctx, { slide: '99' }), /SLIDE_NOT_FOUND/);
  await assert.rejects(run('render-slide.js', ctx, { slide: '1-2' }), /BAD_ARG/);
});

test('saveState distinguishes saved, saving and unknown badges (saved() stays lenient)', async () => {
  const mk = (bodyHtml) => page(presUrl, { bodyHtml });
  const savedCtx = mk('<div id="docs-save-indicator-container"><div id="docs-save-indicator-badge" aria-label="Document status: Saved to Drive."><span class="docs-icon-cloud-check-20"></span></div></div>');
  await run('lib.js', savedCtx);
  assert.equal(await vm.runInContext('window.__apbGslides.saveState()', savedCtx), 'saved');

  const savingCtx = mk('<div id="docs-save-indicator-container"><div id="docs-save-indicator-badge" aria-label="Document status: Saving..."><span class="docs-icon-img spinnery"></span></div></div>');
  await run('lib.js', savingCtx);
  assert.equal(await vm.runInContext('window.__apbGslides.saveState()', savingCtx), 'saving');

  const emptyCtx = mk('<div id="docs-save-indicator-container"><div id="docs-save-indicator-badge" aria-label="Document status"></div></div>');
  await run('lib.js', emptyCtx);
  assert.equal(await vm.runInContext('window.__apbGslides.saveState()', emptyCtx), 'unknown');
  assert.equal(await vm.runInContext('window.__apbGslides.saved()', emptyCtx), true);
});

test('tableCellGrid rebuilds row/col indices and spans from live cell hit paths', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);
  const doc = ctx.document;
  const tbl = doc.createElement('div');
  const outer = doc.createElement('div');
  const cellsBox = doc.createElement('div');
  const rects = [[0, 0, 50, 20], [50, 0, 100, 20], [0, 20, 50, 40], [50, 20, 100, 40]];
  for (const [x, y, w, h] of rects) {
    const p = doc.createElement('path');
    p.setAttribute('pointer-events', 'visiblePainted');
    p.setAttribute('fill-opacity', '0');
    p.getBoundingClientRect = () => ({ x, y, width: w, height: h });
    cellsBox.appendChild(p);
  }
  outer.appendChild(cellsBox);
  tbl.appendChild(outer);
  doc.body.appendChild(tbl);
  const gridJson = await vm.runInContext(`(() => {
    const g = window.__apbGslides.tableCellGrid(document.body.lastElementChild);
    const c22 = g.findCell(2, 2);
    return JSON.stringify({ rows: g.rows, cols: g.cols, count: g.cells.length, c22: c22 && { row: c22.row, col: c22.col, w: c22.w, h: c22.h } });
  })()`, ctx);
  assert.deepEqual(JSON.parse(gridJson), { rows: 2, cols: 2, count: 4, c22: { row: 2, col: 2, w: 100, h: 40 } });
});

test('set-cell-init validates A1/row-col coordinates and builds the verification expectation', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);
  await assert.rejects(run('set-cell-init.js', ctx, { table: 't', cell: 'B2', row: '2', col: '2', text: 'hi' }), /BAD_ARG.*not both/);
  await assert.rejects(run('set-cell-init.js', ctx, { table: 't', text: 'hi' }), /BAD_ARG.*--row/);
  await assert.rejects(run('set-cell-init.js', ctx, { table: 't', row: '0', col: '1', text: 'hi' }), /BAD_ARG/);
  await assert.rejects(run('set-cell-init.js', ctx, { table: 't', cell: 'B2', text: '   ' }), /BAD_ARG/);
  await run('set-cell-init.js', ctx, { table: 't', cell: 'B2', text: 'line1\nline2' });
  assert.equal(ctx.window.__apbGslidesRun.row, 2);
  assert.equal(ctx.window.__apbGslidesRun.col, 2);
  assert.equal(ctx.window.__apbGslidesRun.expected, 'line1 line2');
  await run('set-cell-init.js', ctx, { table: 't', row: '3', col: '1', text: '<b>bold</b> cell', html: true });
  assert.equal(ctx.window.__apbGslidesRun.html, true);
  assert.equal(ctx.window.__apbGslidesRun.expected, 'bold cell');
});

test('batch-update-init validates items, slot limit, and normalizes html expectations', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);
  await assert.rejects(run('batch-update-init.js', ctx, { items: 'not json' }), /BAD_ARG.*not valid JSON/);
  await assert.rejects(run('batch-update-init.js', ctx, { items: '[]' }), /BAD_ARG.*at least one/);
  const eleven = JSON.stringify(Array.from({ length: 11 }, (_, i) => ({ text: `edit ${i}` })));
  await assert.rejects(run('batch-update-init.js', ctx, { items: eleven }), /BAD_ARG.*at most 10/);
  await assert.rejects(run('batch-update-init.js', ctx, { items: JSON.stringify([{ target: 'title', text: '   ' }]) }), /BAD_ARG.*blank text/);
  await assert.rejects(run('batch-update-init.js', ctx, { items: JSON.stringify([{ text: 'ok', bogus: 1 }]) }), /BAD_ARG.*unknown field/);
  const res = await run('batch-update-init.js', ctx, { items: JSON.stringify([{ slide: 1, target: 'body', text: 'a\nb' }, { text: '<b>Hi</b> there', html: true }]) });
  assert.equal(res.count, 2);
  assert.equal(ctx.window.__apbGslidesRun.items[0].expected, 'a b');
  assert.equal(ctx.window.__apbGslidesRun.items[1].expected, 'Hi there');
  assert.equal(ctx.window.__apbGslidesRun.items[1].target, 'title');
  assert.equal(ctx.window.__apbGslidesRun.items[1].html, true);
});

test('import-slides-init validates pages/after/keep_theme arguments', async () => {
  const ctx = page(presUrl);
  await run('lib.js', ctx);
  await assert.rejects(run('import-slides-init.js', ctx, { file: '' }), /BAD_ARG.*--file/);
  await assert.rejects(run('import-slides-init.js', ctx, { file: '/tmp/a.pptx', pages: 'abc' }), /BAD_ARG.*--pages/);
  await assert.rejects(run('import-slides-init.js', ctx, { file: '/tmp/a.pptx', pages: '3-2' }), /BAD_ARG.*invalid --pages/);
  await run('import-slides-init.js', ctx, { file: '/tmp/a.pptx', pages: '1,3-5', after: '2', keep_theme: 'false' });
  const R = ctx.window.__apbGslidesRun;
  assert.equal(R.cmd, 'import-slides');
  assert.equal(R.afterSpec, '2');
  assert.equal(R.keepTheme, false);
  assert.deepEqual(JSON.parse(JSON.stringify(R.pagesSpec)), [{ from: 1, to: 1 }, { from: 3, to: 5 }]);
  await run('import-slides-init.js', ctx, { file: '/tmp/a.pptx' });
  assert.equal(ctx.window.__apbGslidesRun.keepTheme, true);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.__apbGslidesRun.pagesSpec)), []);
});

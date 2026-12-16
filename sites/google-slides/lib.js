(async () => {
	// Shared helpers + the presentation-type lock. Every google-slides command
	// runs this first; it throws (stopping the batch) unless the target is a
	// Google Slides *presentation* — never a Docs document, spreadsheet, form
	// or drawing.
	const fail = (code, message) => {
		throw new Error(`google-slides [${code}]: ${message}`);
	};
	const KINDS = {
		document: 'document',
		spreadsheets: 'spreadsheet',
		presentation: 'presentation',
		forms: 'form',
		drawings: 'drawing',
	};
	const wantType = ("{{args.type}}".trim() || 'presentation').toLowerCase();
	if (wantType !== 'presentation') {
		fail('UNSUPPORTED_TYPE', `--type ${wantType} is not supported; this adapter is locked to "presentation" (Google Slides). Docs and Sheets need their own adapters.`);
	}
	if (location.hostname !== 'docs.google.com') {
		fail('WRONG_SITE', `tab is on ${location.hostname}, not docs.google.com`);
	}
	const PATH = /^\/([a-z]+)\/(?:u\/\d+\/)?d\/([\w-]+)/;
	const describe = (kind) => KINDS[kind] || kind || 'unknown';
	const extractSlideId = (search, hash) => {
		const fromHash = (hash || '').match(/slide=id\.([^&]+)/)?.[1] || '';
		if (fromHash) return fromHash;
		const fromQuery = new URLSearchParams(search || '').get('slide') || '';
		return fromQuery.replace(/^id\./, '');
	};
	const parse = (value) => {
		if (!value) return null;
		if (/^https?:\/\//i.test(value)) {
			let url;
			try {
				url = new URL(value);
			} catch (_) {
				fail('BAD_DOC', '--doc is not a valid URL');
			}
			if (url.hostname !== 'docs.google.com') fail('BAD_DOC', `--doc host ${url.hostname} is not docs.google.com`);
			const m = url.pathname.match(PATH);
			if (!m) fail('BAD_DOC', '--doc URL has no /<type>/d/<id> path');
			return { kind: m[1], id: m[2], slide: extractSlideId(url.search, url.hash) };
		}
		if (/^[\w-]{20,}$/.test(value)) return { kind: 'presentation', id: value, slide: '' };
		fail('BAD_DOC', '--doc must be a Google Slides URL or a presentation ID');
	};
	const pm = location.pathname.match(PATH);
	const page = pm
		? { kind: pm[1], id: pm[2], slide: extractSlideId(location.search, location.hash) }
		: { kind: location.pathname.split('/')[1] || '', id: '', slide: '' };
	const target = parse("{{args.doc}}".trim());
	if (target && target.kind !== 'presentation') {
		fail('TYPE_MISMATCH', `--doc points at a Google ${describe(target.kind)}, but this adapter only operates on type "presentation"`);
	}
	if (!target) {
		if (page.id && page.kind !== 'presentation') {
			fail('TYPE_MISMATCH', `the operated tab is a Google ${describe(page.kind)}, but this adapter only operates on type "presentation"`);
		}
		if (!page.id) fail('NO_DOC', 'the operated tab is not a Google Slides presentation; pass --doc <url|id> or --tab <id>');
	}
	const docId = target ? target.id : page.id;
	const onPage = page.kind === 'presentation' && page.id === docId;

	const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	// Polling only: hidden (silent) tabs throttle timers and never run rAF.
	const waitFor = async (predicate, timeoutMs = 6000, intervalMs = 120) => {
		const deadline = Date.now() + timeoutMs;
		for (;;) {
			const value = predicate();
			if (value) return value;
			if (Date.now() >= deadline) return null;
			await sleep(intervalMs);
		}
	};
	const shown = (el) => {
		if (!el?.isConnected) return false;
		const style = getComputedStyle(el);
		if (style.display === 'none' || style.visibility === 'hidden') return false;
		const rect = el.getBoundingClientRect();
		return rect.width > 0 && rect.height > 0;
	};
	const clean = (s) => String(s ?? '').replace(/\u00a0/g, ' ').replace(/[\u200b-\u200d\ufeff]/g, '');
	const squash = (s) => clean(s).replace(/\s+/g, ' ').trim();
	const unwrapLink = (href) => {
		try {
			const url = new URL(href, location.href);
			if (url.hostname === 'www.google.com' && url.pathname === '/url') return url.searchParams.get('q') || href;
			return url.href;
		} catch (_) {
			return href;
		}
	};

	// ---- read path (/htmlpresent) -------------------------------------------
	// Same-origin HTML presentation view. Returns every slide in exact order
	// with pageid, dimensions, all shapes + inline styles, lists, links, tables
	// and speaker notes (<aside class="slide-notes">). Trusted Types blocks
	// DOMParser, so XHR with responseType = "document" parses the HTML.
	const fetchHtmlPresentOnce = () => new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('GET', `/presentation/d/${docId}/htmlpresent?_=${Date.now()}`);
		xhr.setRequestHeader?.('Cache-Control', 'no-cache');
		xhr.responseType = 'document';
		xhr.onload = () => {
			const finalUrl = xhr.responseURL || '';
			if (xhr.status === 200 && xhr.response?.body && finalUrl.includes(`/presentation/d/${docId}/htmlpresent`)) {
				resolve(xhr.response);
				return;
			}
			const why = xhr.status === 404
				? 'not found — the ID is not a Google Slides presentation (Docs/Sheets IDs are rejected) or it was deleted'
				: xhr.status === 429
					? 'RATE_LIMITED — Google is throttling requests for this presentation; wait a minute before reading again'
				: xhr.status === 401 || xhr.status === 403 || /accounts\.google\.com/.test(finalUrl)
					? 'no access with this Chrome profile'
					: `htmlpresent failed (HTTP ${xhr.status})`;
			reject(new Error(`google-slides [EXPORT_FAILED]: ${why}`));
		};
		xhr.onerror = () => reject(new Error('google-slides [EXPORT_FAILED]: network error fetching the presentation'));
		xhr.send();
	});
	const fetchHtmlPresent = async (retries = 2) => {
		for (let attempt = 0; ; attempt += 1) {
			try {
				return await fetchHtmlPresentOnce();
			} catch (error) {
				if (!/RATE_LIMITED/.test(error.message) || attempt >= retries) throw error;
				await sleep(2500 * (attempt + 1));
			}
		}
	};
	const tryHtmlPresent = async () => {
		try {
			return await fetchHtmlPresentOnce();
		} catch (error) {
			if (/RATE_LIMITED/.test(error.message) && window.__apbGslides) window.__apbGslides.throttled = true;
			return null;
		}
	};
	// Server-side rendered slide PNG (same-origin export endpoint, decoded as
	// an ArrayBuffer so the response reaches googleusercontent after redirect).
	// Returns the raw PNG bytes plus IHDR dimensions.
	const fetchSlidePng = (slideId) => new Promise((resolve, reject) => {
		if (!slideId) reject(new Error('google-slides [BAD_ARG]: missing slide id'));
		const xhr = new XMLHttpRequest();
		xhr.open('GET', `/presentation/d/${docId}/export/png?pageid=${encodeURIComponent(slideId)}&_=${Date.now()}`);
		xhr.responseType = 'arraybuffer';
		xhr.onload = () => {
			const buf = xhr.response;
			const bytes = buf ? new Uint8Array(buf) : null;
			const isPng = bytes && bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
			if (xhr.status === 200 && isPng) {
				const view = new DataView(buf);
				const width = view.getUint32(16);
				const height = view.getUint32(20);
				let binary = '';
				const CHUNK = 0x8000;
				for (let i = 0; i < bytes.length; i += CHUNK) {
					binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
				}
				resolve({ bytes, width, height, png_b64: btoa(binary) });
				return;
			}
			const why = xhr.status === 404
				? 'slide was not found or is not a presentation slide'
				: xhr.status === 429
					? 'RATE_LIMITED — Google is throttling exports; wait a minute and retry'
					: xhr.status === 200
						? 'export returned a non-PNG response'
						: `export failed (HTTP ${xhr.status})`;
			reject(new Error(`google-slides [EXPORT_FAILED]: ${why}`));
		};
		xhr.onerror = () => reject(new Error('google-slides [EXPORT_FAILED]: network error rendering the slide'));
		xhr.send();
	});

	const parseStyleFlags = (styleText, inherited = { bold: false, italic: false, strike: false }) => {
		const flags = { ...inherited };
		if (!styleText) return flags;
		const fw = styleText.match(/font-weight\s*:\s*([^;]+)/i)?.[1]?.trim();
		if (fw) flags.bold = /^(700|800|900|bold|bolder)$/i.test(fw) || Number(fw) >= 600;
		const fs = styleText.match(/font-style\s*:\s*([^;]+)/i)?.[1]?.trim();
		if (fs) flags.italic = /^italic|oblique$/i.test(fs);
		const td = styleText.match(/text-decoration\s*:\s*([^;]+)/i)?.[1]?.trim();
		if (td) flags.strike = /line-through/i.test(td);
		return flags;
	};
	const wrapFlags = (text, flags) => {
		if (!text.trim()) return text;
		const open = (flags.bold ? '**' : '') + (flags.italic ? '*' : '') + (flags.strike ? '~~' : '');
		if (!open) return text;
		const lead = text.match(/^\s*/)[0];
		const trail = text.match(/\s*$/)[0];
		const close = [...open.matchAll(/\*\*|\*|~~/g)].map((m) => m[0]).reverse().join('');
		return lead + open + text.trim() + close + trail;
	};
	// In /htmlpresent, <p>/<li> carry base font-weight/style/decoration and
	// child <span>s override them (e.g. font-weight:400 turns bold back off).
	const inlineRuns = (node, md, inherited) => {
		const runs = [];
		const walk = (parent, flags) => {
			for (const child of parent.childNodes) {
				if (child.nodeType === 3) {
					const text = clean(child.textContent);
					if (text) runs.push({ text, flags: { ...flags }, href: '' });
					continue;
				}
				if (child.nodeType !== 1) continue;
				const tag = child.tagName;
				if (tag === 'STYLE' || tag === 'SCRIPT') continue;
				if (tag === 'BR') {
					runs.push({ text: '\n', flags: { bold: false, italic: false, strike: false }, href: '' });
					continue;
				}
				if (tag === 'IMG') {
					if (md) runs.push({ text: `![${squash(child.getAttribute('alt') || child.getAttribute('title') || 'image')}](${child.getAttribute('src') || ''})`, flags: { bold: false, italic: false, strike: false }, href: '' });
					continue;
				}
				const nextFlags = parseStyleFlags(child.getAttribute('style') || '', flags);
				if (tag === 'A' && child.getAttribute('href') && !child.getAttribute('href').startsWith('#')) {
					const inner = inlinePlain(child).trim();
					if (inner) {
						runs.push({
							text: md ? `[${inner}](${unwrapLink(child.getAttribute('href'))})` : inner,
							flags: { bold: false, italic: false, strike: false },
							href: unwrapLink(child.getAttribute('href')),
						});
					}
					continue;
				}
				walk(child, nextFlags);
			}
		};
		walk(node, inherited);
		if (!md) return runs.map((r) => r.text).join('');
		// Merge adjacent runs with identical flags so "**foo** **bar**" becomes "**foo bar**".
		const merged = [];
		for (const run of runs) {
			const prev = merged[merged.length - 1];
			if (prev && !prev.href && !run.href && prev.flags.bold === run.flags.bold && prev.flags.italic === run.flags.italic && prev.flags.strike === run.flags.strike) {
				prev.text += run.text;
			} else {
				merged.push({ ...run });
			}
		}
		return merged.map((r) => r.href ? r.text : wrapFlags(r.text, r.flags)).join('');
	};
	const inlinePlain = (node) => {
		let out = '';
		for (const child of node.childNodes) {
			if (child.nodeType === 3) out += clean(child.textContent);
			else if (child.nodeType === 1 && child.tagName !== 'STYLE' && child.tagName !== 'SCRIPT') {
				out += child.tagName === 'BR' ? '\n' : inlinePlain(child);
			}
		}
		return out;
	};
	const pxNum = (styleText, prop) => {
		const m = (styleText || '').match(new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*(-?[\\d.]+)px`, 'i'));
		return m ? Math.round(Number(m[1])) : null;
	};
	const ptNum = (styleText) => {
		const m = (styleText || '').match(/font-size\s*:\s*([\d.]+)pt/i);
		return m ? Number(m[1]) : 0;
	};
	const parseBlocks = (container, { md = true } = {}) => {
		const out = [];
		const listLevel = (list) => Number([...list.classList].join(' ').match(/list-kix_\w+-(\d+)/)?.[1] || 0);
		for (const el of container.children) {
			const tag = el.tagName;
			if (tag === 'STYLE' || tag === 'SCRIPT') continue;
			if (tag === 'P') {
				const baseFlags = parseStyleFlags(el.getAttribute('style') || '');
				const text = inlineRuns(el, md, baseFlags).replace(/[ \t]+\n/g, '\n').trim();
				const plain = squash(inlinePlain(el));
				if (plain) out.push({ type: 'para', text, plain, font_size: ptNum(el.getAttribute('style') || '') });
			} else if (tag === 'UL' || tag === 'OL') {
				const level = listLevel(el);
				let n = Number(el.getAttribute('start') || 1);
				for (const li of el.children) {
					if (li.tagName !== 'LI') continue;
					const baseFlags = parseStyleFlags(li.getAttribute('style') || '');
					const text = inlineRuns(li, md, baseFlags).replace(/\s*\n\s*/g, ' ').trim();
					const plain = squash(inlinePlain(li));
					const val = Number(li.getAttribute('value')) || n;
					if (plain) out.push({ type: 'item', ordered: tag === 'OL', index: val, level, text, plain });
					n = val + 1;
				}
			} else if (tag === 'TABLE') {
				const rows = [...el.querySelectorAll(':scope > tbody > tr, :scope > tr')]
					.map((tr) => [...tr.children].filter((c) => /^T[DH]$/.test(c.tagName))
						.map((cell) => {
							const cellBlocks = [...cell.querySelectorAll('p, li')].map((p) => {
								const baseFlags = parseStyleFlags(p.getAttribute('style') || '');
								return inlineRuns(p, md, baseFlags).replace(/\s*\n\s*/g, ' ').trim();
							}).filter(Boolean);
							const raw = cellBlocks.length ? cellBlocks.join(' ') : squash(inlinePlain(cell));
							return raw.replace(/\|/g, '\\|').trim();
						}))
					.filter((r) => r.length > 0);
				if (rows.length) out.push({ type: 'table', rows });
			}
		}
		return out;
	};
	const parseSlides = (doc, { md = true } = {}) => {
		const urlBase = `https://docs.google.com/presentation/d/${docId}/edit`;
		return [...doc.querySelectorAll('.slide')].map((slideEl, i) => {
			const index = i + 1;
			const section = slideEl.querySelector('section.slide-content') || slideEl;
			const secStyle = section.getAttribute('style') || '';
			const slideId = secStyle.match(/pageid=([^&;"')]+)/)?.[1] || '';
			const rev = Number(secStyle.match(/rev=(\d+)/)?.[1] || 0);
			const width = pxNum(secStyle, 'width') || 960;
			const height = pxNum(secStyle, 'height') || 540;
			const elements = [];
			let elIndex = 0;
			for (const child of section.children) {
				if (child.tagName === 'STYLE' || child.tagName === 'SCRIPT') continue;
				const style = child.getAttribute('style') || '';
				const geom = {
					top: pxNum(style, 'top'),
					left: pxNum(style, 'left'),
					width: pxNum(style, 'width'),
					height: pxNum(style, 'height'),
				};
				if (child.tagName === 'TABLE' || child.classList.contains('table')) {
					const tableEl = child.tagName === 'TABLE' ? child : child.querySelector('table');
					if (!tableEl) continue;
					const rows = [...tableEl.querySelectorAll(':scope > tbody > tr, :scope > tr')]
						.map((tr) => [...tr.children].filter((c) => /^T[DH]$/.test(c.tagName))
							.map((cell) => {
								const parts = [...cell.querySelectorAll('p, li')].map((p) => {
									const baseFlags = parseStyleFlags(p.getAttribute('style') || '');
									return inlineRuns(p, md, baseFlags).replace(/\s*\n\s*/g, ' ').trim();
								}).filter(Boolean);
								const raw = parts.length ? parts.join(' ') : squash(inlinePlain(cell));
								return raw.replace(/\|/g, '\\|').trim();
							}))
						.filter((r) => r.length > 0);
					elements.push({ index: elIndex++, kind: 'table', ...geom, blocks: rows.length ? [{ type: 'table', rows }] : [] });
				} else if (child.classList.contains('shape') || child.tagName === 'DIV') {
					const blocks = parseBlocks(child, { md });
					elements.push({ index: elIndex++, kind: 'shape', ...geom, blocks });
				}
			}
			const notesEl = slideEl.querySelector('aside.slide-notes, .slide-notes');
			const noteBlocks = notesEl ? parseBlocks(notesEl, { md: false }) : [];
			const notes = noteBlocks.map((b) => b.type === 'item' ? `${b.ordered ? `${b.index}.` : '-'} ${b.plain}` : b.plain).join('\n').trim();
			// Derive slide title: top-most or largest non-empty text paragraph in the first shapes.
			const nonEmptyShapes = elements.filter((e) => e.kind === 'shape' && e.blocks.length > 0);
			let title = '';
			if (nonEmptyShapes.length) {
				const topMost = [...nonEmptyShapes].sort((a, b) => (a.top ?? 9999) - (b.top ?? 9999))[0];
				const firstBlock = topMost.blocks[0];
				title = firstBlock?.plain || '';
			}
			return {
				index,
				slide_id: slideId,
				rev,
				width,
				height,
				title,
				url: slideId ? `${urlBase}#slide=id.${slideId}` : urlBase,
				elements,
				notes,
			};
		});
	};
	const renderSlideBlocks = (elements, format) => {
		const md = format !== 'text';
		const lines = [];
		for (const el of elements) {
			if (!el.blocks.length) continue;
			if (lines.length) lines.push('');
			let prev = '';
			for (const b of el.blocks) {
				if (lines.length && lines[lines.length - 1] !== '' && !(b.type === 'item' && prev === 'item')) {
					lines.push('');
				}
				if (b.type === 'para') {
					lines.push(md ? b.text : b.plain);
				} else if (b.type === 'item') {
					lines.push(`${'  '.repeat(b.level)}${b.ordered ? `${b.index}.` : '-'} ${md ? b.text : b.plain}`);
				} else if (b.type === 'table') {
					b.rows.forEach((cells, ri) => {
						lines.push(md ? `| ${cells.join(' | ')} |` : cells.join('\t'));
						if (md && ri === 0) lines.push(`| ${cells.map(() => '---').join(' | ')} |`);
					});
				}
				prev = b.type;
			}
		}
		return lines.join('\n');
	};
	const renderSlides = (slides, format, { includeNotes = true } = {}) => {
		const md = format !== 'text';
		return slides.map((slide) => {
			const header = md
				? `## Slide ${slide.index}${slide.title ? `: ${slide.title}` : ''}${slide.slide_id ? ` <!-- id:${slide.slide_id} -->` : ''}`
				: `=== Slide ${slide.index}${slide.title ? `: ${slide.title}` : ''} ===`;
			const body = renderSlideBlocks(slide.elements, format);
			const parts = [header];
			if (body) parts.push(body);
			if (includeNotes && slide.notes) {
				parts.push(md
					? `> **Speaker Notes:** ${slide.notes.replace(/\n/g, '\n> ')}`
					: `[Speaker Notes]\n${slide.notes}`);
			}
			return parts.join('\n\n');
		}).join('\n\n---\n\n');
	};

	// ---- live editor helpers ------------------------------------------------
	const TAG = 'data-apb-gslides-click';
	const tag = (el, attr = TAG) => {
		for (const old of document.querySelectorAll(`[${attr}]`)) old.removeAttribute(attr);
		el.setAttribute(attr, '');
	};
	const steady = async (el, timeoutMs = 2500) => {
		if (!el) return false;
		const deadline = Date.now() + timeoutMs;
		const box = () => {
			const r = el.getBoundingClientRect();
			return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
		};
		let last = box();
		while (Date.now() < deadline) {
			await sleep(140);
			const now = box();
			if (now === last) return true;
			last = now;
		}
		return false;
	};
	const inert = () => {
		const sep = [...document.querySelectorAll('#docs-toolbar .goog-toolbar-separator')].find(shown);
		if (!sep) fail('UI_CHANGED', 'toolbar has no visible separator to rest on');
		tag(sep);
		return sep;
	};
	const currentSlideId = () => extractSlideId(location.search, location.hash);
	// Filmstrip thumbnails appear in creation order in the SVG DOM; sort by
	// their visible 1-based page number.
	const filmstripSlides = () => [...document.querySelectorAll('.punch-filmstrip-thumbnail')]
		.map((el) => ({
			slide_id: el.getAttribute('data-slide-page-id') || '',
			index: Number(el.querySelector('.punch-filmstrip-thumbnail-pagenumber')?.textContent?.trim() || 0),
			selected: !!el.querySelector('.punch-filmstrip-selected-thumbnail-pagenumber') || (el.getAttribute('data-slide-page-id') === currentSlideId()),
			el,
		}))
		.filter((s) => s.slide_id && s.index > 0)
		.sort((a, b) => a.index - b.index);
	const slideList = async () => {
		const doc = await tryHtmlPresent();
		if (doc) {
			const parsed = parseSlides(doc, { md: false });
			if (parsed.length) return parsed.map((s) => ({ index: s.index, slide_id: s.slide_id, title: s.title }));
		}
		return filmstripSlides().map(({ index, slide_id }) => ({ index, slide_id, title: '' }));
	};
	const resolveSlideSpec = async (spec) => {
		const raw = String(spec ?? '').trim();
		const list = await slideList();
		if (!list.length) fail('NO_SLIDES', 'presentation has no slides');
		if (!raw) {
			const cur = currentSlideId();
			const match = list.find((s) => s.slide_id === cur) || list[0];
			return { ...match, total: list.length };
		}
		if (raw.toLowerCase() === 'last') {
			const last = list[list.length - 1];
			return { ...last, total: list.length };
		}
		if (/^\d+$/.test(raw)) {
			const idx = Number(raw);
			const match = list.find((s) => s.index === idx);
			if (!match) fail('SLIDE_NOT_FOUND', `slide ${idx} out of range (presentation has ${list.length} slides)`);
			return { ...match, total: list.length };
		}
		const cleanId = raw.replace(/^id\./, '');
		const byId = list.find((s) => s.slide_id === cleanId);
		if (!byId) fail('SLIDE_NOT_FOUND', `no slide with id "${cleanId}"`);
		return { ...byId, total: list.length };
	};
	const goToSlide = async (slideId) => {
		if (!slideId) fail('BAD_ARG', 'missing slide id');
		if (currentSlideId() !== slideId) {
			location.hash = `#slide=id.${slideId}`;
		}
		const ok = await waitFor(() => {
			if (currentSlideId() !== slideId) return false;
			const g = document.getElementById(`editor-${slideId}`);
			if (!g) return false;
			const r = g.getBoundingClientRect();
			return r.width > 10 && r.height > 10;
		}, 6000, 100);
		if (!ok) fail('NAV_FAILED', `could not switch to slide "${slideId}"`);
		await sleep(200);
		return slideId;
	};
	// Extract human-readable text from an SVG shape <g> by reconstructing spaces
	// between separate <text> nodes inside each paragraph group.
	const svgText = (g) => {
		const paras = [...g.querySelectorAll('g[id*="-paragraph-"]')];
		if (!paras.length) return squash(g.textContent);
		const lines = [];
		for (const p of paras) {
			const words = [...p.querySelectorAll('text')].map((t) => clean(t.textContent)).filter(Boolean);
			if (words.length) lines.push(words.join(' ').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim());
		}
		return lines.join('\n').trim();
	};
	// List live interactive elements (shapes, placeholders, tables, images) on the active slide.
	const liveElements = (slideId = currentSlideId()) => {
		const slideG = document.getElementById(`editor-${slideId}`);
		if (!slideG) return [];
		const slideRect = slideG.getBoundingClientRect();
		const pxPerIn = slideRect.width > 10 ? slideRect.width / 10 : 0;
		const round2 = (n) => Math.round(n * 100) / 100;
		const raw = [...slideG.querySelectorAll('g[id^="editor-"]')]
			.filter((g) => {
				if (g.id === `editor-${slideId}` || g.id === `editor-${slideId}-bg`) return false;
				if (g.id.includes('-paragraph-')) return false;
				// Keep top-level elements (not nested inside another shape g[id^="editor-"]).
				const parentShape = g.parentElement?.closest('g[id^="editor-"]');
				if (parentShape && parentShape.id !== `editor-${slideId}`) return false;
				const r = g.getBoundingClientRect();
				return r.width > 4 && r.height > 4;
			});
		const items = raw.map((g, idx) => {
			const r = g.getBoundingClientRect();
			const text = svgText(g);
			const elementId = g.id.replace(/^editor-/, '');
			const isImage = !!g.querySelector('image');
			const isPlaceholderPrompt = !isImage && /^Click to add /i.test(text);
			const isTable = !isImage && (!!g.querySelector('[class*="table"]') || (g.querySelectorAll('g[id*="-paragraph-"]').length > 4 && g.querySelectorAll('path').length > 8));
			return {
				index: idx,
				element_id: elementId,
				dom_id: g.id,
				kind: isImage ? 'image' : isPlaceholderPrompt ? 'placeholder' : isTable ? 'table' : 'shape',
				empty: !isImage && (!text || isPlaceholderPrompt),
				text: (isImage || isPlaceholderPrompt) ? '' : text,
				placeholder: isPlaceholderPrompt ? text : '',
				rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
				...(pxPerIn ? {
					x_in: round2((r.x - slideRect.x) / pxPerIn),
					y_in: round2((r.y - slideRect.y) / pxPerIn),
					w_in: round2(r.width / pxPerIn),
					h_in: round2(r.height / pxPerIn),
				} : {}),
				el: g,
			};
		});
		// Assign semantic slots (title, subtitle, body, body2) based on vertical
		// order & placeholder hints so agents can write `--target title` or `--target body`.
		const textShapes = items.filter((i) => i.kind === 'placeholder' || i.kind === 'shape');
		const byTop = [...textShapes].sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
		let bodyCount = 0;
		for (const item of byTop) {
			if (/title/i.test(item.placeholder) && !/subtitle/i.test(item.placeholder)) {
				item.slot = 'title';
			} else if (/subtitle/i.test(item.placeholder)) {
				item.slot = 'subtitle';
			} else if (/text/i.test(item.placeholder)) {
				bodyCount += 1;
				item.slot = bodyCount === 1 ? 'body' : `body${bodyCount}`;
			}
		}
		if (!items.some((i) => i.slot === 'title') && byTop.length >= 1) byTop[0].slot = 'title';
		if (byTop.length >= 2 && !items.some((i) => i.slot === 'body' || i.slot === 'subtitle')) {
			byTop[1].slot = byTop[1].rect.h < 120 ? 'subtitle' : 'body';
		}
		if (byTop.length >= 3 && !items.some((i) => i.slot === 'body2')) {
			const rest = byTop.filter((i) => !i.slot);
			rest.forEach((r, idx) => { r.slot = idx === 0 ? 'body2' : `shape${idx + 3}`; });
		}
		let imgCount = 0;
		for (const item of items) {
			if (item.kind === 'image') {
				imgCount += 1;
				item.slot = imgCount === 1 ? 'image' : `image${imgCount}`;
			} else if (item.kind === 'table' && !item.slot) {
				item.slot = 'table';
			}
		}
		return items;
	};
	const resolveElement = (slideId, targetSpec, slideIndex = 0) => {
		const elements = liveElements(slideId);
		if (!elements.length) {
			fail('ELEMENT_NOT_FOUND', `slide ${slideIndex || slideId} has no elements`);
		}
		const spec = String(targetSpec ?? '').trim();
		const lower = spec.toLowerCase();
		let item = elements.find((e) => e.element_id === spec || e.dom_id === spec);
		if (!item && lower === 'last') item = elements[elements.length - 1];
		if (!item && /^\d+$/.test(spec)) item = elements[Number(spec)];
		if (!item) item = elements.find((e) => (e.slot || '').toLowerCase() === lower);
		if (!item && lower === 'body') item = elements.find((e) => e.slot === 'subtitle') || elements[1];
		if (!item && lower === 'image') item = [...elements].reverse().find((e) => e.kind === 'image');
		if (!item && lower === 'table') item = [...elements].reverse().find((e) => e.kind === 'table');
		if (!item) {
			const available = elements.map((e) => `${e.index}:${e.slot || e.kind}(${e.element_id})`).join(', ');
			fail('ELEMENT_NOT_FOUND', `no element matching --target "${spec}" on slide ${slideIndex || slideId}. Available: ${available}`);
		}
		return item;
	};
	// Verify an SVG/HTML target passes ap-browser's native click hit-test
	// (center point hits the target or a descendant). If an SVG group's center
	// is occluded by an overlapping shape, search its descendants for a
	// non-occluded clickable child so we never crash on SVGElement.click().
	const clickableTarget = (el) => {
		const hits = (node) => {
			const r = node.getBoundingClientRect();
			if (r.width < 2 || r.height < 2) return false;
			const cx = r.x + r.width / 2;
			const cy = r.y + r.height / 2;
			if (cx < 0 || cy < 0 || cx > window.innerWidth || cy > window.innerHeight) return false;
			const style = getComputedStyle(node);
			if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
			const hit = document.elementFromPoint(cx, cy);
			return hit === node || node.contains(hit);
		};
		if (hits(el)) return el;
		for (const child of el.querySelectorAll('g, path, rect, text, image')) {
			if (hits(child)) return child;
		}
		return null;
	};
	// Outline drawn inside a selected element group (path with stroke-opacity
	// 0.6 and no fill). Works for shapes, placeholders, text boxes and images.
	const selectionHalo = (el) => [...el.querySelectorAll('path')].some((p) =>
		p.getAttribute('stroke-opacity') === '0.6' && !p.getAttribute('fill'));
	// Occlusion fallback: Google Slides selects the element whose own DOM node
	// receives the mouse events (Closure listeners ignore the covered point's
	// hit-test), so synthetic events dispatched directly on the target select
	// elements whose center is fully covered by another shape. Verified on
	// placeholders, text boxes, shapes and images.
	// Dispatch a synthetic mouse click sequence at (x, y) on a DOM node.
	const fireMouseClick = (node, x, y) => {
		const base = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
		const seq = [
			['mouseover', 0], ['mousemove', 0], ['mousedown', 1], ['mouseup', 0], ['click', 0],
		];
		for (const [type, buttons] of seq) {
			node.dispatchEvent(new MouseEvent(type, { ...base, buttons }));
		}
	};
	// Live table geometry: Google Slides renders one transparent hit path per
	// cell (pointer-events=visiblePainted, fill-opacity=0) and grid lines as
	// zero-width/stroke paths. Rebuild the row/col grid from the cell rectangles.
	const tableCellGrid = (el) => {
		const tableG = el.firstElementChild || el;
		const isCellPath = (n) => {
			if (String(n.tagName || '').toLowerCase() !== 'path') return false;
			const r = n.getBoundingClientRect();
			return r.width >= 2 && r.height >= 2 && n.getAttribute('pointer-events') === 'visiblePainted' && n.getAttribute('fill-opacity') === '0';
		};
		let paths = [];
		for (const container of [tableG, ...tableG.children]) {
			const kids = [...container.children].filter((n) => String(n.tagName || '').toLowerCase() === 'path');
			const good = kids.filter(isCellPath);
			if (good.length && good.length >= kids.length * 0.5) { paths = good; break; }
		}
		if (!paths.length) paths = [...el.querySelectorAll('path')].filter(isCellPath);
		if (!paths.length) return { rows: 0, cols: 0, cells: [], findCell: () => null };
		const raw = paths.map((n) => {
			const r = n.getBoundingClientRect();
			return { path: n, x: r.x, y: r.y, w: r.width, h: r.height };
		});
		const uniq = (vals) => {
			const sorted = [...vals].sort((a, b) => a - b);
			const out = [];
			for (const v of sorted) if (!out.length || Math.abs(v - out[out.length - 1]) > 1.5) out.push(v);
			return out;
		};
		const xs = uniq(raw.flatMap((c) => [c.x, c.x + c.w]));
		const ys = uniq(raw.flatMap((c) => [c.y, c.y + c.h]));
		const near = (arr, v) => {
			let best = -1;
			let dist = Infinity;
			arr.forEach((a, i) => {
				const d = Math.abs(a - v);
				if (d < dist) { dist = d; best = i; }
			});
			return dist <= 2 ? best : -1;
		};
		const cells = raw.map((c) => {
			const r1 = near(ys, c.y);
			const c1 = near(xs, c.x);
			const r2 = near(ys, c.y + c.h);
			const c2 = near(xs, c.x + c.w);
			return {
				path: c.path, x: c.x, y: c.y, w: c.w, h: c.h,
				row: r1 + 1, col: c1 + 1,
				row_span: r1 >= 0 && r2 > r1 ? r2 - r1 : 1,
				col_span: c1 >= 0 && c2 > c1 ? c2 - c1 : 1,
			};
		}).filter((c) => c.row >= 1 && c.col >= 1).sort((a, b) => a.row - b.row || a.col - b.col);
		const findCell = (row, col) => cells.find((c) =>
			row >= c.row && row < c.row + c.row_span && col >= c.col && col < c.col + c.col_span) || null;
		return { rows: Math.max(ys.length - 1, 1), cols: Math.max(xs.length - 1, 1), cells, findCell };
	};
	// Server htmlpresent table rows for the Nth table (DOM order) on a slide.
	// Used to read cell text accurately (live SVG text mangles word spacing).
	const serverTableRows = async (slideId, tableOrdinal) => {
		const doc = await tryHtmlPresent();
		if (!doc) return null;
		const slide = parseSlides(doc, { md: false }).find((s) => s.slide_id === slideId);
		if (!slide) return null;
		const table = slide.elements.filter((e) => e.kind === 'table')[tableOrdinal];
		const rows = table?.blocks?.[0]?.rows;
		return Array.isArray(rows) ? rows : null;
	};
	const selectSynthetic = async (el) => {
		const r = el.getBoundingClientRect();
		const cx = r.x + r.width / 2;
		const cy = r.y + r.height / 2;
		const at = document.elementFromPoint(cx, cy);
		const sized = (n) => {
			const b = n.getBoundingClientRect();
			if (b.width <= 1 || b.height <= 1) return false;
			const style = getComputedStyle(n);
			return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
		};
		const node = (at && (at === el || el.contains(at)))
			? at
			: ([...el.querySelectorAll('image')].find(sized) || [...el.querySelectorAll('path, text, rect')].find(sized) || el);
		const base = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
		const seq = [
			['mouseover', 0], ['mousemove', 0], ['mousedown', 1], ['mouseup', 0], ['click', 0],
		];
		for (const [type, buttons] of seq) {
			node.dispatchEvent(new MouseEvent(type, { ...base, buttons }));
		}
		const ok = await waitFor(() => selectionHalo(el) || textToolbarVisible(), 1800, 80);
		return ok ? node : null;
	};
	// Soft-abort support for Find & Replace flows: synthetic clicks cannot close
	// the GM3 dialog, and throwing mid-batch would skip the native Escape that
	// does. Record the failure, park a harmless click target, let the remaining
	// steps no-op, and re-throw in result.js after Escape cleanup.
	const softAbort = (code, message) => {
		const R = window.__apbGslidesRun;
		if (R && !R.error) R.error = { code, message };
		const dlg = dialog();
		try { dlg?.find?.focus?.(); } catch (_) {}
		const sep = [...document.querySelectorAll('#docs-toolbar .goog-toolbar-separator')].find(shown);
		if (sep) tag(sep);
		return { aborted: code };
	};

	const openMenuItems = () => [...document.querySelectorAll('.goog-menu')]
		.filter((menu) => getComputedStyle(menu).display !== 'none')
		.flatMap((menu) => [...menu.querySelectorAll('.goog-menuitem')]);
	const accel = (item) => (item.querySelector('.goog-menuitem-accel')?.textContent || '').trim();
	const disabled = (item) => item.classList.contains('goog-menuitem-disabled') || item.getAttribute('aria-disabled') === 'true';

	const dialog = () => {
		// Google Slides keeps a single hidden dialog container around and can
		// leave more than one instance in the DOM; always pick the visible one.
		const root = [...document.querySelectorAll('.appsDocsUiWizFindandreplacedialogContainer')]
			.find((el) => {
				const style = getComputedStyle(el);
				return style.display !== 'none' && style.visibility !== 'hidden';
			});
		if (!root) return null;
		const inputs = root.querySelectorAll('.appsDocsUiWizFindandreplacedialogInputsContainer input[type="text"]');
		const buttons = root.querySelectorAll('.appsDocsUiWizFindandreplacedialogButtonsContainer button');
		const checks = root.querySelectorAll('.appsDocsUiWizFindandreplacedialogCheckboxesContainer input[type="checkbox"]');
		if (inputs.length !== 2 || buttons.length !== 4 || checks.length < 1) {
			fail('UI_CHANGED', 'Find and replace dialog layout is not the expected 2 inputs / 4 buttons');
		}
		const matchRegex = [...checks].find((cb) => {
			const row = cb.closest('label, .appsDocsUiWizFindandreplacedialogCheckboxContainer, div, tr') || cb.parentElement?.parentElement;
			const label = `${cb.getAttribute('aria-label') || ''} ${row?.textContent || ''}`;
			return /regular\s*expression|regex|正则/i.test(label);
		}) || checks[1] || null;
		return {
			root,
			find: inputs[0],
			replace: inputs[1],
			matchCase: checks[0],
			matchRegex,
			// Order contract: Replace, Replace all, Previous, Next.
			replaceOne: buttons[0],
			replaceAll: buttons[1],
			prev: buttons[2],
			next: buttons[3],
			counter: root.querySelector('.appsDocsUiWizFindandreplacedialogFindInputCounter'),
			close: root.querySelector('.appsDocsUiWizFindandreplacedialogCloseButtonContainer button'),
		};
	};
	// Counter text is localized ("0 of 3" / "1 of 3"): first number is active
	// match index, last number is total matches.
	const matchCounter = () => {
		const text = (dialog()?.counter?.textContent || '').trim();
		const nums = text.match(/\d+/g);
		if (!nums || nums.length < 2) return null;
		return { current: Number(nums[0]), total: Number(nums[nums.length - 1]) };
	};
	const matchCount = () => {
		const c = matchCounter();
		return c ? c.total : null;
	};
	const settledCount = async (timeoutMs = 6000) => {
		const deadline = Date.now() + timeoutMs;
		let last = null;
		let since = Date.now();
		for (;;) {
			const now = matchCount();
			if (now !== last) {
				last = now;
				since = Date.now();
			} else if (now !== null && Date.now() - since >= (now === 0 ? 1500 : 450)) {
				return now;
			}
			if (Date.now() >= deadline) return last;
			await sleep(120);
		}
	};

	const editorTarget = () => document.querySelector('iframe.docs-texteventtarget-iframe')?.contentDocument?.querySelector('[contenteditable="true"]') || null;
	const editorFocused = () => document.activeElement?.classList?.contains('docs-texteventtarget-iframe') === true;
	const textToolbarVisible = () => shown(document.querySelector('#boldButton'));
	const slideToolbarVisible = () => shown(document.querySelector('#slideLayoutMenuButton')) || shown(document.querySelector('#slideBackgroundButton'));

	const parseCardReplies = (card) => [...card.querySelectorAll('.docos-replyview, .docos-streamrootreplyview, .docos-streamreplyview')]
		.filter((el, _, all) => !all.some((other) => other !== el && other.contains(el)))
		.map((reply) => ({
			author: squash(reply.querySelector('.docos-author')?.textContent),
			time: squash([...(reply.querySelector('.docos-replyview-timestamp')?.childNodes || [])].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ')) || squash(reply.querySelector('.docos-replyview-timestamp')?.textContent),
			text: clean(reply.querySelector('.docos-replyview-body')?.innerText || reply.querySelector('.docos-replyview-body')?.textContent || '').trim(),
		})).filter((r) => r.text || r.author);
	const anchoredCards = () => [...document.querySelectorAll('.docos-anchoreddocoview')]
		.filter((card) => !card.querySelector('.docos-draftdiscussionview-input-pane'))
		.map((card) => {
			const replies = parseCardReplies(card);
			return {
				author: replies[0]?.author || '',
				time: replies[0]?.time || '',
				text: replies[0]?.text || '',
				replies: replies.slice(1),
			};
		});
	const streamCards = () => [...document.querySelectorAll('.docos-streamdocoview')]
		.filter((card) => !card.querySelector('.docos-draftdiscussionview-input-pane'))
		.map((card) => {
			const replies = parseCardReplies(card);
			const aria = card.getAttribute('aria-label') || '';
			const resolved = card.classList.contains('docos-docoview-resolved') || /Resolved comment/i.test(aria);
			const quote = squash(card.querySelector('.streamdocoview-header-quote')?.textContent);
			return {
				resolved,
				quote,
				author: replies[0]?.author || '',
				time: replies[0]?.time || '',
				text: replies[0]?.text || '',
				replies: replies.slice(1),
			};
		});

	const saved = () => {
		const container = document.querySelector('#docs-save-indicator-container, .docs-save-indicator-container');
		if (!container) return false;
		if (container.querySelector('.docs-icon-cloud-check-20')) return true;
		// Brand-new untitled presentation before first edit has an empty badge.
		const badge = container.querySelector('#docs-save-indicator-badge');
		return !!badge && badge.children.length === 0;
	};
	// Finer-grained save status for sync/reload decisions: saved | saving |
	// unsaved | unknown (an empty badge before the first edit is NOT proof of
	// saved, unlike the lenient saved() used by write verification).
	const saveState = () => {
		const container = document.querySelector('#docs-save-indicator-container, .docs-save-indicator-container');
		if (!container) return 'unknown';
		const badge = container.querySelector('#docs-save-indicator-badge') || container;
		const label = `${badge.getAttribute('aria-label') || ''} ${container.getAttribute('aria-label') || ''}`.trim();
		const icons = [...container.querySelectorAll('.docs-icon-img')].map((el) => el.className || '').join(' ');
		if (container.querySelector('.docs-icon-cloud-check-20')) return 'saved';
		if (/saving|synchroniz|儲存|保存中/i.test(label) || /sync|spinner|loading/i.test(icons)) return 'saving';
		if (/unsaved|not saved|failed|error|offline|未保存|无法保存|錯誤/i.test(label)) return 'unsaved';
		if (badge.children.length === 0) return 'unknown';
		if (/saved to drive|^saved$|已保存|已儲存/i.test(label)) return 'saved';
		return 'unknown';
	};
	const watchSave = () => {
		const state = { dirtied: false };
		const host = document.querySelector('#docs-save-indicator-container, .docs-save-indicator-container');
		if (!host) return state;
		const observer = new MutationObserver(() => {
			if (!host.querySelector('.docs-icon-cloud-check-20')) state.dirtied = true;
		});
		observer.observe(host, { childList: true, subtree: true, attributes: true });
		setTimeout(() => observer.disconnect(), 60000);
		return state;
	};
	const editable = () => !!document.querySelector('#punch-slide-menu') && !!document.querySelector('#newSlideButton') && !!editorTarget();
	const requireEditor = () => {
		if (!onPage) fail('NOT_OPEN', 'the presentation is not open in the operated tab');
		if (!editable()) {
			fail('READ_ONLY', 'no editing surface — the presentation is view-only for this account or still loading');
		}
	};
	const title = () => onPage
		? (document.querySelector('.docs-title-input')?.value || document.title.replace(/ - Google (Slides|幻灯片|簡報)$/, ''))
		: '';
	const base = () => ({
		doc_type: 'presentation',
		doc_id: docId,
		title: title(),
		url: `https://docs.google.com/presentation/d/${docId}/edit`,
	});

	window.__apbGslides = {
		fail, docId, onPage, page, target, sleep, waitFor, shown, squash, clean,
		fetchHtmlPresent, tryHtmlPresent, fetchSlidePng, parseSlides, renderSlides, renderSlideBlocks,
		tag, steady, TAG, inert, currentSlideId, filmstripSlides, slideList, resolveSlideSpec,
		goToSlide, liveElements, resolveElement, clickableTarget, selectionHalo, selectSynthetic, softAbort,
		fireMouseClick, tableCellGrid, serverTableRows,
		openMenuItems, accel, disabled,
		dialog, matchCounter, matchCount, settledCount,
		editorTarget, editorFocused, textToolbarVisible, slideToolbarVisible,
		anchoredCards, streamCards, saved, saveState, watchSave, editable, requireEditor, base,
	};
	return { doc_type: 'presentation', doc_id: docId, on_page: onPage };
})()

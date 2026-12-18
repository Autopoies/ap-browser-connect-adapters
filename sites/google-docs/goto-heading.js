(async () => {
	const G = window.__apbGdocs;
	const targetRaw = "{{args.heading}}".trim();
	if (!targetRaw) G.fail('BAD_ARG', '--heading must not be empty');
	const timeoutMs = Math.max(250, Math.min(Number("{{args.timeout_ms}}") || 4000, 30000));
	const tab = G.target?.tab || (G.onPage ? G.page.tab : '');
	const doc = await G.fetchExport(tab);
	const base = G.base();
	const headings = G.blocks(doc, { md: false })
		.filter((b) => b.type === 'heading')
		.map((b) => ({ level: b.level, text: G.squash(b.text), anchor: b.id || '' }));
	const norm = (s) => G.squash(s).toLowerCase();
	const query = norm(targetRaw);
	let matches = headings.filter((h) => norm(h.text) === query);
	let matched = 'exact';
	if (!matches.length) {
		matches = headings.filter((h) => norm(h.text).includes(query));
		matched = 'substring';
	}
	if (!matches.length) {
		G.fail(
			'NOT_FOUND',
			`no heading matches "${targetRaw}". Available: ${headings.map((h) => h.text).slice(0, 12).join(' | ')}`,
		);
	}
	if (matches.length > 1) {
		G.fail(
			'AMBIGUOUS',
			`heading "${targetRaw}" matches ${matches.length} headings: ${matches.map((h) => h.text).slice(0, 8).join(' | ')}; pass a longer unique heading`,
		);
	}
	const heading = matches[0];
	if (!heading.anchor) {
		G.fail('UNSUPPORTED', `heading "${heading.text}" has no Docs anchor id; cannot navigate`);
	}
	const editor = document.querySelector('.kix-appview-editor');
	const scrollBefore = editor ? Math.round(editor.scrollTop) : null;
	const activeHeading = () =>
		G.squash(document.querySelector('.navigation-item.location-indicator-highlight')?.textContent || '');
	const beforeActive = activeHeading();
	const targetHash = `#heading=${heading.anchor}`;
	// Force a real hashchange even when the URL already carries this heading:
	// Docs updates the active outline/scroll from the hashchange handler.
	if (location.hash === targetHash) {
		history.replaceState(null, '', '#heading=__apb_goto_heading_reset__');
	}
	location.hash = targetHash;
	const started = Date.now();
	let reached = false;
	let activeNow = '';
	let lastScroll = scrollBefore;
	let stablePolls = 0;
	while (Date.now() - started < timeoutMs) {
		await G.sleep(120);
		activeNow = activeHeading();
		const scrollNow = editor ? Math.round(editor.scrollTop) : null;
		if (activeNow && norm(activeNow) === norm(heading.text)) {
			if (scrollNow !== null && scrollNow === lastScroll) stablePolls += 1;
			else stablePolls = 0;
			lastScroll = scrollNow;
			// Two consecutive polls with the target as Docs' active outline
			// item and stable scroll are the visible-position evidence.
			if (stablePolls >= 1) {
				reached = true;
				break;
			}
		} else {
			if (scrollNow !== lastScroll) stablePolls = 0;
			lastScroll = scrollNow;
		}
	}
	const scrollAfter = editor ? Math.round(editor.scrollTop) : null;
	const finalActive = activeHeading();
	return {
		...base,
		title: base.title || doc.title || '',
		url: location.href,
		heading: heading.text,
		matched,
		anchor: heading.anchor,
		dispatched: true,
		reached,
		verified_by: 'outline_active_heading+scroll_stable',
		active_heading: finalActive,
		scroll: { before: scrollBefore, after: scrollAfter, stable_polls: stablePolls },
		hint: reached
			? ''
			: `Navigation was dispatched but the visible location did not verify (active outline heading "${finalActive || '(none)'}", scroll ${scrollBefore}→${scrollAfter}). Open the document outline or click the heading manually; do not assume the viewport moved.`,
		before_active_heading: beforeActive,
	};
})()

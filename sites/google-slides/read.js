(async () => {
	const G = window.__apbGslides;
	const format = ("{{args.as}}".trim() || 'markdown').toLowerCase();
	if (!['markdown', 'text', 'blocks'].includes(format)) G.fail('BAD_ARG', '--as must be markdown, text, or blocks');
	const includeNotes = "{{args.include_notes}}" !== 'false';
	const maxChars = Math.min(Math.max(Number("{{args.max_chars}}") || 0, 0), 500000) || 100000;
	const spec = "{{args.slide}}".trim();
	const doc = await G.fetchHtmlPresent();
	const all = G.parseSlides(doc, { md: format === 'markdown' });
	let selected = all;
	if (spec) {
		const range = spec.match(/^(\d+)\s*-\s*(\d+)$/);
		if (range) {
			const start = Number(range[1]);
			const end = Number(range[2]);
			if (start < 1 || end < start || start > all.length) {
				G.fail('SLIDE_NOT_FOUND', `slide range "${spec}" out of bounds (presentation has ${all.length} slides)`);
			}
			selected = all.filter((s) => s.index >= start && s.index <= end);
		} else if (spec.toLowerCase() === 'last') {
			selected = all.length ? [all[all.length - 1]] : [];
		} else if (/^\d+$/.test(spec)) {
			const idx = Number(spec);
			selected = all.filter((s) => s.index === idx);
			if (!selected.length) G.fail('SLIDE_NOT_FOUND', `slide ${idx} out of range (presentation has ${all.length} slides)`);
		} else {
			const cleanId = spec.replace(/^id\./, '');
			selected = all.filter((s) => s.slide_id === cleanId);
			if (!selected.length) G.fail('SLIDE_NOT_FOUND', `no slide with id "${cleanId}"`);
		}
	}
	const full = format === 'blocks'
		? JSON.stringify(includeNotes ? selected : selected.map(({ notes: _n, ...rest }) => rest), null, 2)
		: G.renderSlides(selected, format, { includeNotes });
	const base = G.base();
	return {
		...base,
		title: base.title || doc.title?.replace(/ - Google (Slides|幻灯片|簡報)$/, '') || '',
		format,
		slide_count: all.length,
		slides_returned: selected.length,
		chars: full.length,
		truncated: full.length > maxChars,
		content: full.slice(0, maxChars),
	};
})()

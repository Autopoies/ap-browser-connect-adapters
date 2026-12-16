(async () => {
	const G = window.__apbGslides;
	const SLOTS = 10;
	const raw = "{{args.items}}";
	if (!raw || !raw.trim()) G.fail('BAD_ARG', '--items must be a JSON array of edit objects');
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch (e) {
		G.fail('BAD_ARG', `--items is not valid JSON: ${e.message}`);
	}
	if (!Array.isArray(parsed)) {
		if (parsed && Array.isArray(parsed.items)) parsed = parsed.items;
		else G.fail('BAD_ARG', '--items must be a JSON array (or {"items": [...]})');
	}
	if (!parsed.length) G.fail('BAD_ARG', '--items must contain at least one edit');
	if (parsed.length > SLOTS) G.fail('BAD_ARG', `--items has ${parsed.length} edits; this command supports at most ${SLOTS} per call — split into multiple calls`);
	const cleanHtmlText = (html) => html
		.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
		.split(/<\/(?:p|div|h[1-6]|li|td|th|tr)>|<br\s*\/?>/i)
		.map((chunk) => chunk.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
	const allowed = new Set(['slide', 'target', 'text', 'html']);
	const items = parsed.map((entry, i) => {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) G.fail('BAD_ARG', `item ${i + 1} must be an object with text/target/slide`);
		for (const key of Object.keys(entry)) if (!allowed.has(key)) G.fail('BAD_ARG', `item ${i + 1} has unknown field "${key}" (allowed: slide, target, text, html)`);
		const text = String(entry.text ?? '').replace(/\r\n?/g, '\n');
		if (!text.trim()) G.fail('BAD_ARG', `item ${i + 1} has blank text`);
		if (text.length > 20000) G.fail('BAD_ARG', `item ${i + 1} text is too long (max 20000 chars)`);
		const html = entry.html === true || entry.html === 'true';
		const lines = html ? cleanHtmlText(text) : text.split('\n');
		const expected = G.squash(lines.join(' '));
		if (!expected) G.fail('BAD_ARG', `item ${i + 1} has no visible text`);
		const target = entry.target === undefined || entry.target === null || String(entry.target).trim() === ''
			? 'title'
			: String(entry.target).trim();
		const slide = entry.slide === undefined || entry.slide === null ? '' : String(entry.slide).trim();
		return {
			slot: i + 1,
			slide,
			target,
			text,
			html,
			expected,
			status: 'pending',
			error: null,
			slide_id: '',
			slide_index: 0,
			element_id: '',
		};
	});
	window.__apbGslidesRun = {
		cmd: 'batch-update',
		items,
		current: null,
		defaultSlide: G.currentSlideId(),
		slots: SLOTS,
	};
	return { cmd: 'batch-update', count: items.length, slots: SLOTS };
})()

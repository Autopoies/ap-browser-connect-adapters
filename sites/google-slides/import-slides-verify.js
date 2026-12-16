(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const expected = R.pages_selected.length;
	const before = new Set(R.beforeSlideIds || R.beforeFilmIds || []);
	// Wait for the dialog to close and for the imported slides to appear in the filmstrip.
	await G.waitFor(() => ![...document.querySelectorAll('.javascriptMaterialdesignGm3WizDialog-dialog__surface')]
		.some((el) => G.shown(el) && /Import slides/i.test(el.querySelector('.javascriptMaterialdesignGm3WizDialog-dialog__title')?.textContent || '')), 8000, 150);
	let added = [];
	const film = await G.waitFor(() => {
		const now = G.filmstripSlides();
		const fresh = now.filter((s) => !before.has(s.slide_id));
		return fresh.length >= expected ? { now, fresh } : null;
	}, 12000, 250);
	if (film) {
		added = film.fresh.map((s) => ({ slide_index: s.index, slide_id: s.slide_id, title: '' }));
	}
	// Titles + authoritative indices come from htmlpresent (which may lag a moment).
	let parsed = [];
	const deadline = Date.now() + (added.length ? 8000 : 14000);
	while (Date.now() < deadline) {
		const doc = await G.tryHtmlPresent();
		if (doc) {
			parsed = G.parseSlides(doc, { md: false });
			const serverNew = parsed.filter((s) => !before.has(s.slide_id));
			if (serverNew.length >= expected) {
				added = serverNew.map((s) => ({ slide_index: s.index, slide_id: s.slide_id, title: s.title || '' }));
				break;
			}
			if (!added.length && serverNew.length) {
				added = serverNew.map((s) => ({ slide_index: s.index, slide_id: s.slide_id, title: s.title || '' }));
			} else if (added.length && parsed.length) {
				for (const item of added) {
					const match = parsed.find((s) => s.slide_id === item.slide_id);
					if (match) {
						item.slide_index = match.index;
						item.title = match.title || '';
					}
				}
			}
		}
		await G.sleep(700);
	}
	added.sort((a, b) => a.slide_index - b.slide_index);
	const saved = !!(await G.waitFor(() => G.saved(), 12000, 250));
	const ok = added.length === expected;
	return {
		...G.base(),
		status: ok ? 'imported' : 'unverified',
		verified: ok && saved,
		slide_count_before: R.slide_count_before ?? null,
		slide_count_after: parsed.length || (R.slide_count_before ? R.slide_count_before + added.length : null),
		imported_count: added.length,
		requested_count: expected,
		anchor_slide_id: R.anchor_slide_id || '',
		source_pages: R.pages_selected,
		source_page_count: R.pages_total || null,
		keep_theme: R.theme_applied === undefined ? R.keepTheme : R.theme_applied,
		imported_slides: added,
		saved,
		hint: ok
			? (saved ? '' : 'Slides were imported but Drive save was not confirmed yet.')
			: `Expected ${expected} imported slide(s) but observed ${added.length}; check \`outline\` before retrying.`,
	};
})()

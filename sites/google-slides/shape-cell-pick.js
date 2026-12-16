(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const cells = await G.waitFor(() => {
		const list = [...document.querySelectorAll('.goog-palette-cell')].filter(G.shown);
		return list.length >= 4 ? list : null;
	}, 4000);
	if (!cells) G.fail('UI_CHANGED', 'Shape palette did not open');
	let cell = null;
	if (R.spec.idx !== undefined && cells[R.spec.idx]) {
		cell = cells[R.spec.idx];
	} else {
		const want = (R.spec.label || R.kind).toLowerCase();
		const labelOf = (c) => (c.getAttribute('aria-label') || c.getAttribute('title') || c.getAttribute('data-tooltip') || '').trim().toLowerCase();
		cell = cells.find((c) => labelOf(c) === want) || cells.find((c) => labelOf(c).includes(want));
	}
	if (!cell) {
		const avail = cells.map((c) => c.getAttribute('aria-label') || '').filter(Boolean).slice(0, 20).join(', ');
		G.fail('BAD_ARG', `shape "${R.kind}" not found in palette. Sample available: ${avail}`);
	}
	await G.steady(cell);
	G.tag(cell);
	return { picked: cell.getAttribute('aria-label') || R.kind };
})()

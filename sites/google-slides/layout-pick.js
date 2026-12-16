(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const cells = await G.waitFor(() => {
		const list = [...document.querySelectorAll('.goog-palette-table .goog-palette-cell')].filter(G.shown);
		return list.length >= 11 ? list : null;
	}, 4000);
	if (!cells) G.fail('UI_CHANGED', 'Layout palette did not open');
	const cell = cells[R.layoutIndex];
	if (!cell) G.fail('UI_CHANGED', `Layout palette has no entry at index ${R.layoutIndex}`);
	if (cell.classList.contains('goog-palette-cell-selected')) {
		R.unchanged = true;
	}
	await G.steady(cell);
	G.tag(cell);
	return { picked: R.layout, unchanged: !!R.unchanged };
})()

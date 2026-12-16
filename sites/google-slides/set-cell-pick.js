(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const slide = await G.resolveSlideSpec(R.slideSpec);
	await G.goToSlide(slide.slide_id);
	R.slide_index = slide.index;
	R.slide_id = slide.slide_id;
	const elements = G.liveElements(slide.slide_id);
	const tables = elements.filter((e) => e.kind === 'table');
	const want = R.tableSpec;
	let item = null;
	if (want.toLowerCase() === 'table') item = tables[tables.length - 1] || null;
	if (!item) item = elements.find((e) => e.element_id === want || e.dom_id === want) || null;
	if (!item && /^\d+$/.test(want)) item = elements[Number(want)] || null;
	if (!item || item.kind !== 'table') {
		const available = tables.map((e) => `${e.index}:${e.element_id}`).join(', ') || '(none)';
		G.fail('ELEMENT_NOT_FOUND', `no table matching --table "${want}" on slide ${slide.index}. Tables: ${available}`);
	}
	R.table_element_id = item.element_id;
	R.table_ordinal = tables.findIndex((e) => e.element_id === item.element_id);
	const grid = G.tableCellGrid(item.el);
	if (!grid.cells.length) G.fail('UI_CHANGED', 'could not read the table cell grid from the live editor');
	if (R.row > grid.rows || R.col > grid.cols) {
		G.fail('BAD_ARG', `cell ${R.row},${R.col} is outside the table (${grid.rows} rows x ${grid.cols} cols)`);
	}
	const cell = grid.findCell(R.row, R.col);
	if (!cell) G.fail('ELEMENT_NOT_FOUND', `no table cell at row ${R.row}, col ${R.col} (merged cell layout may not map linearly)`);
	R.cell_span = { row_span: cell.row_span, col_span: cell.col_span };
	const before = await G.serverTableRows(R.slide_id, R.table_ordinal);
	R.previous_text = before?.[R.row - 1]?.[R.col - 1] ?? null;
	const cx = cell.x + cell.w / 2;
	const cy = cell.y + cell.h / 2;
	G.fireMouseClick(cell.path, cx, cy);
	const focused = await G.waitFor(() => G.editorFocused() && G.textToolbarVisible(), 3000, 100);
	if (!focused) {
		// Cell path may be covered by another element; retry on the grid text/hit path.
		const hit = document.elementFromPoint(cx, cy);
		if (hit && item.el.contains(hit)) G.fireMouseClick(hit, cx, cy);
		if (!(await G.waitFor(() => G.editorFocused() && G.textToolbarVisible(), 2000, 100))) {
			G.fail('FOCUS_LOST', `clicking table cell ${R.row},${R.col} did not enter cell text-edit mode; nothing was changed`);
		}
	}
	R.save = G.watchSave();
	return { table_element_id: R.table_element_id, row: R.row, col: R.col, previous_text: R.previous_text };
})()

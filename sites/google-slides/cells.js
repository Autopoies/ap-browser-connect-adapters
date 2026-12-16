(async () => {
	const G = window.__apbGslides;
	if (!G.onPage) G.fail('NOT_OPEN', 'the presentation is not open in the operated tab');
	const slide = await G.resolveSlideSpec("{{args.slide}}".trim());
	await G.goToSlide(slide.slide_id);
	const elements = G.liveElements(slide.slide_id);
	const tables = elements.filter((e) => e.kind === 'table');
	const want = "{{args.table}}".trim();
	let item = null;
	if (!want || want.toLowerCase() === 'table') item = tables[tables.length - 1] || null;
	if (!item && want) item = elements.find((e) => e.element_id === want || e.dom_id === want) || null;
	if (!item && /^\d+$/.test(want)) item = elements[Number(want)] || null;
	if (!item || item.kind !== 'table') {
		const available = tables.map((e) => `${e.index}:${e.element_id}`).join(', ') || '(none)';
		G.fail('ELEMENT_NOT_FOUND', `no table matching --table "${want}" on slide ${slide.index}. Tables: ${available}`);
	}
	const ordinal = tables.findIndex((e) => e.element_id === item.element_id);
	const grid = G.tableCellGrid(item.el);
	if (!grid.cells.length) G.fail('UI_CHANGED', 'could not read the table cell grid from the live editor');
	const colName = (col) => {
		let n = col;
		let s = '';
		while (n > 0) {
			const rem = (n - 1) % 26;
			s = String.fromCharCode(65 + rem) + s;
			n = Math.floor((n - 1) / 26);
		}
		return s;
	};
	const parseRef = (raw) => {
		const s = raw.trim().toUpperCase();
		let m = s.match(/^([A-Z]+)(\d+)$/);
		if (m) {
			let col = 0;
			for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
			return { row: Number(m[2]), col };
		}
		m = s.match(/^(\d+)\s*,\s*(\d+)$/);
		if (m) return { row: Number(m[1]), col: Number(m[2]) };
		return null;
	};
	const rangeRaw = "{{args.range}}".trim();
	let range = null;
	if (rangeRaw) {
		const parts = rangeRaw.split(/[:;]/).map((p) => p.trim()).filter(Boolean);
		if (parts.length < 1 || parts.length > 2) G.fail('BAD_ARG', '--range must be A1:B2, single cell B2, or row,col:row,col');
		const a = parseRef(parts[0]);
		const b = parseRef(parts[1] || parts[0]);
		if (!a || !b) G.fail('BAD_ARG', '--range must be A1:B2, single cell B2, or row,col:row,col');
		if (a.row < 1 || a.col < 1 || b.row < a.row || b.col < a.col) G.fail('BAD_ARG', '--range start must be top-left of its end');
		range = { r1: a.row, c1: a.col, r2: b.row, c2: b.col };
	}
	const serverRows = await G.serverTableRows(slide.slide_id, ordinal);
	const slideRect = document.getElementById(`editor-${slide.slide_id}`).getBoundingClientRect();
	const pxPerIn = slideRect.width > 10 ? slideRect.width / 10 : 0;
	const round2 = (n) => Math.round(n * 100) / 100;
	const all = grid.cells.map((c) => {
		let text = '';
		if (serverRows && serverRows[c.row - 1]) {
			const row = serverRows[c.row - 1];
			const slice = row.slice(c.col - 1, c.col - 1 + c.col_span);
			text = slice.join(' ');
		}
		return {
			row: c.row,
			col: c.col,
			cell: `${colName(c.col)}${c.row}`,
			row_span: c.row_span,
			col_span: c.col_span,
			text,
			rect: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) },
			...(pxPerIn ? {
				x_in: round2((c.x - slideRect.x) / pxPerIn),
				y_in: round2((c.y - slideRect.y) / pxPerIn),
				w_in: round2(c.w / pxPerIn),
				h_in: round2(c.h / pxPerIn),
			} : {}),
		};
	});
	let cells = all;
	if (range) {
		if (range.r2 > grid.rows || range.c2 > grid.cols) {
			G.fail('BAD_ARG', `--range exceeds table size (${grid.rows} rows x ${grid.cols} cols)`);
		}
		cells = all.filter((c) => c.row >= range.r1 && c.row <= range.r2 && c.col >= range.c1 && c.col <= range.c2);
	}
	return {
		...G.base(),
		status: 'ok',
		slide_index: slide.index,
		slide_id: slide.slide_id,
		title: G.base().title || slide.title || '',
		table_element_id: item.element_id,
		rows: grid.rows,
		cols: grid.cols,
		...(range ? { range: `${colName(range.c1)}${range.r1}:${colName(range.c2)}${range.r2}` } : {}),
		count: cells.length,
		cells,
		hint: serverRows ? '' : 'Server text was unavailable (htmlpresent throttled?); cells have geometry but empty text — retry or run `read --as blocks`.',
	};
})()

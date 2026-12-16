(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.text}}".replace(/\r\n?/g, '\n');
	if (!raw.trim()) G.fail('BAD_ARG', '--text must not be blank');
	const parseRef = (s) => {
		const v = s.trim().toUpperCase();
		let m = v.match(/^([A-Z]+)(\d+)$/);
		if (m) {
			let col = 0;
			for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
			return { row: Number(m[2]), col };
		}
		m = v.match(/^(\d+)\s*,\s*(\d+)$/);
		if (m) return { row: Number(m[1]), col: Number(m[2]) };
		return null;
	};
	const cellSpec = "{{args.cell}}".trim();
	const rowRaw = "{{args.row}}".trim();
	const colRaw = "{{args.col}}".trim();
	let row = 0;
	let col = 0;
	if (cellSpec) {
		if (rowRaw || colRaw) G.fail('BAD_ARG', 'pass either --cell or --row/--col, not both');
		const ref = parseRef(cellSpec);
		if (!ref) G.fail('BAD_ARG', '--cell must be A1-style (B2) or row,col (2,2)');
		({ row, col } = ref);
	} else {
		if (!rowRaw || !colRaw) G.fail('BAD_ARG', 'pass --row and --col (1-based), or --cell (e.g. B2)');
		if (!/^\d+$/.test(rowRaw) || !/^\d+$/.test(colRaw)) G.fail('BAD_ARG', '--row and --col must be positive integers (1-based)');
		row = Number(rowRaw);
		col = Number(colRaw);
	}
	if (row < 1 || col < 1) G.fail('BAD_ARG', '--row and --col are 1-based and must be >= 1');
	const table = "{{args.table}}".trim();
	if (!table) G.fail('BAD_ARG', '--table must not be empty');
	const html = "{{args.html}}" === 'true';
	// Plain-text expectation (used for verification against the rendered table).
	const plainLines = html
		? raw.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').split(/<\/(?:p|div|h[1-6]|li|td|th|tr)>|<br\s*\/?>/i)
			.map((chunk) => chunk.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"))
		: raw.split('\n');
	const expected = G.squash(plainLines.join(' '));
	if (!expected) G.fail('BAD_ARG', '--text has no visible text');
	window.__apbGslidesRun = {
		cmd: 'set-cell',
		tableSpec: table,
		slideSpec: "{{args.slide}}".trim(),
		row,
		col,
		text: raw,
		html,
		expected,
	};
	return { cmd: 'set-cell', row, col };
})()

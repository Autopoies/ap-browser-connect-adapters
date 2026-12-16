(async () => {
	const G = window.__apbGslides;
	const raw = "{{args.data}}".trim();
	if (!raw) G.fail('BAD_ARG', '--data must not be empty');
	const noHeader = "{{args.no_header}}" === 'true';
	const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	let html = '';
	let plain = '';
	let rowCount = 0;
	let colCount = 0;
	if (/^<table\b/i.test(raw)) {
		html = /border/i.test(raw) ? raw : raw.replace(/^<table\b/i, '<table border="1"');
		const trMatches = raw.match(/<tr\b/gi) || [];
		rowCount = trMatches.length;
		const firstRow = raw.match(/<tr\b[\s\S]*?<\/tr>/i)?.[0] || '';
		colCount = (firstRow.match(/<t[dh]\b/gi) || []).length;
		plain = G.squash(raw.replace(/<[^>]*>/g, ' ')).slice(0, 60);
	} else {
		let grid = null;
		if (raw.startsWith('[')) {
			try {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed) && parsed.length && parsed.every((r) => Array.isArray(r))) {
					grid = parsed.map((r) => r.map((c) => String(c ?? '')));
				}
			} catch (_) {}
		}
		if (!grid) {
			const lines = raw.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
			grid = lines.map((line) => {
				if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
				const stripped = line.replace(/^\|/, '').replace(/\|$/, '');
				return stripped.split('|').map((c) => c.trim());
			}).filter((r) => !r.every((c) => /^:?-+:?$/.test(c)));
		}
		if (!grid.length || !grid[0].length) G.fail('BAD_ARG', 'could not parse any rows/columns from --data');
		rowCount = grid.length;
		colCount = Math.max(...grid.map((r) => r.length));
		const trs = grid.map((r, ri) => {
			const tag = (!noHeader && ri === 0) ? 'th' : 'td';
			const cells = Array.from({ length: colCount }, (_, ci) => `<${tag}>${esc(r[ci] ?? '')}</${tag}>`).join('');
			return `<tr>${cells}</tr>`;
		}).join('');
		html = `<table border="1">${trs}</table>`;
		plain = grid.map((r) => r.join('\t')).join('\n');
	}
	if (!rowCount || !colCount) G.fail('BAD_ARG', 'table must have at least 1 row and 1 column');
	window.__apbGslidesRun = {
		cmd: 'table',
		slideSpec: "{{args.slide}}".trim(),
		html,
		plain,
		rows: rowCount,
		cols: colCount,
	};
	return { cmd: 'table', rows: rowCount, cols: colCount };
})()

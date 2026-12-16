(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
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
	let matched = false;
	let verifiedBy = '';
	let finalText = null;
	const deadline = Date.now() + 12000;
	let nextCheck = Date.now();
	while (Date.now() < deadline) {
		await G.sleep(300);
		if (Date.now() < nextCheck) continue;
		nextCheck = Date.now() + 1200;
		const rows = await G.serverTableRows(R.slide_id, R.table_ordinal);
		if (!rows) continue;
		const text = rows[R.row - 1]?.[R.col - 1] ?? null;
		finalText = text;
		if (text !== null && G.squash(text) === R.expected) {
			matched = true;
			verifiedBy = 'htmlpresent';
			break;
		}
		if (!R.save?.dirtied && Date.now() > deadline - 9000) break;
	}
	const saved = matched ? !!(await G.waitFor(() => G.saved(), 8000, 250)) : G.saved();
	return {
		...G.base(),
		status: matched ? 'updated' : 'unverified',
		verified: matched && saved,
		verified_by: verifiedBy,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		table_element_id: R.table_element_id,
		row: R.row,
		col: R.col,
		cell: `${colName(R.col)}${R.row}`,
		previous_text: R.previous_text,
		new_text: finalText ?? '',
		chars: R.text.length,
		format: R.format || (R.html ? 'html' : 'text'),
		saved,
		hint: matched
			? (saved ? '' : 'Cell text updated in the rendered slide but Drive save was not confirmed yet.')
			: `Cell text was not confirmed as "${R.expected}"${finalText !== null ? ` (rendered cell is "${G.squash(finalText)}")` : ''}; check \`google-slides cells\` before retrying.`,
	};
})()

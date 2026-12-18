(async () => {
	const G = window.__apbGdocs;
	const M = window.__apbGdocsMany;
	const R = window.__apbGdocsRun;
	const idx = {{edit._index}};
	const edit = M.edits[idx];
	if (!M.canApply || !edit.apply || M.stop) return { skipped: true };
	const dialog = G.dialog();
	const conflict = (reason, code, message) => {
		edit.status = 'conflict';
		edit.reason = reason;
		M.stop = true;
		G.fail(code, message);
	};
	if (!dialog) conflict('dialog_closed', 'UI_CHANGED', 'Find and replace dialog closed unexpectedly; stopping before replacing');
	if (G.mode() !== R.mode) conflict('mode_changed', 'MODE_NOT_SET', `document left "${R.mode}" mode; stopping before replacing`);
	if (dialog.find.value !== edit.find) conflict('find_changed', 'INPUT_MISMATCH', 'find field changed before applying edit');
	if (dialog.replace.value !== edit.with) conflict('replace_changed', 'INPUT_MISMATCH', 'replace field changed before applying edit');
	if (!!dialog.matchRegex?.checked !== !!edit.regex) {
		if (!dialog.matchRegex) conflict('regex_ui_changed', 'UI_CHANGED', 'could not locate the regex checkbox');
		dialog.matchRegex.click();
		if (!(await G.waitFor(() => !!G.dialog()?.matchRegex?.checked === !!edit.regex, 2000))) {
			conflict('regex_ui_changed', 'UI_CHANGED', 'could not set the regex checkbox for this edit');
		}
		await G.sleep(150);
	}
	if (dialog.find.value !== edit.find || dialog.replace.value !== edit.with) {
		conflict('input_changed', 'INPUT_MISMATCH', 'dialog fields changed while setting edit mode');
	}
	const count = await G.settledCount(3000);
	if (count !== 1) {
		conflict(
			count === 0 ? 'anchor_disappeared' : count === null ? 'count_unavailable' : 'anchor_became_ambiguous',
			'CHANGED',
			`match count changed to ${count}; stopping before replacing edits[${idx}]`,
		);
	}
	if (dialog.replaceOne.disabled) conflict('replace_disabled', 'UI_CHANGED', 'Replace button is disabled');
	edit.matches_before = 1;
	G.tag(dialog.replaceOne);
	return { tagged: 'replace', index: idx };
})()

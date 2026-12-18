(async () => {
	const G = window.__apbGdocs;
	const M = window.__apbGdocsMany;
	const idx = {{edit._index}};
	const edit = M.edits[idx];
	const dialog = G.dialog();
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly during preflight');
	if (dialog.find.value !== edit.find) {
		G.fail('INPUT_MISMATCH', `find field does not hold edits[${idx}].find; nothing was changed`);
	}
	if (!!dialog.matchRegex?.checked !== !!edit.regex) {
		if (!dialog.matchRegex) G.fail('UI_CHANGED', 'could not locate "Match using regular expressions" checkbox');
		dialog.matchRegex.click();
		if (!(await G.waitFor(() => !!G.dialog()?.matchRegex?.checked === !!edit.regex, 2000))) {
			G.fail('UI_CHANGED', `could not set regex mode for edits[${idx}]`);
		}
		await G.sleep(150);
	}
	const count = await G.settledCount(6000);
	edit.count = count;
	if (edit._completed) {
		// Safe resume: a completed item's anchor must now be absent. A
		// self-matching replacement cannot be verified this way.
		if (count === 0 && !edit.selfMatching) {
			edit.status = 'replaced';
			edit.resumed = true;
			edit.verified = true;
		} else {
			edit.status = 'conflict';
			edit.reason = edit.selfMatching ? 'resume_unverifiable_self_matching' : 'resume_anchor_present';
		}
	} else if (count === null) {
		edit.status = 'conflict';
		edit.reason = 'count_unavailable';
	} else if (count === 0) {
		edit.status = 'conflict';
		edit.reason = 'not_found';
	} else if (count > 1) {
		edit.status = 'conflict';
		edit.reason = 'ambiguous';
	} else {
		edit.status = 'ready';
		edit.matches_before = count;
	}
	return { index: idx, count, status: edit.status };
})()

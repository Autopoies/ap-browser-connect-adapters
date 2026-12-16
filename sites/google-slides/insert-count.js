(async () => {
	// Verify unique match of --after, snapshot htmlpresent baseline for the
	// combined string (after + text), and tag Next to jump to the match.
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) return { skipped: true };
	const abort = (code, message) => G.softAbort(code, message);
	const dialog = G.dialog();
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly');
	if (dialog.find.value !== R.find) return abort('INPUT_MISMATCH', 'the Find field does not hold --after; nothing was changed');
	const count = await G.settledCount();
	if (count === null) return abort('COUNT_UNAVAILABLE', 'the match counter never appeared; nothing was changed');
	R.count = count;
	if (count === 0) return abort('NOT_FOUND', '--after anchor not found across the presentation (matching is case-sensitive)');
	if (count > 1) return abort('AMBIGUOUS', `--after matches ${count} places across the presentation; use a longer, unique anchor`);
	R.probe = G.squash(R.with).slice(0, 80);
	R.occurrences = (doc) => G.squash(doc.body.textContent).split(R.probe).length - 1;
	const before = await G.tryHtmlPresent();
	R.exportBefore = before ? R.occurrences(before) : null;
	R.save = G.watchSave();
	if (dialog.next && !dialog.next.disabled && (G.matchCounter()?.current || 0) === 0) {
		await G.steady(dialog.next);
		G.tag(dialog.next);
	} else {
		G.inert();
	}
	return { count };
})()

(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) return { skipped: true };
	const abort = (code, message) => G.softAbort(code, message);
	const dialog = G.dialog();
	if (!dialog) G.fail('UI_CHANGED', 'Find and replace dialog closed unexpectedly');
	if (dialog.find.value !== R.find) return abort('INPUT_MISMATCH', 'the Find field does not hold the requested text (single-line text only); nothing was changed');
	const count = await G.settledCount();
	if (count === null) return abort('COUNT_UNAVAILABLE', 'the match counter never appeared; nothing was changed');
	R.count = count;
	if (R.requireMatch && count === 0) {
		return abort(
			'NOT_FOUND',
			R.regex
				? 'regex pattern did not match across the presentation (matching is case-sensitive)'
				: 'text not found across the presentation (matching is case-sensitive and single-line by default; pass --regex true with \\n to match across paragraphs)'
		);
	}
	if (R.requireUnique && count > 1) return abort('AMBIGUOUS', `text matches ${count} places across the presentation; use a longer, unique anchor${R.cmd === 'replace' ? ' or pass --all true' : ''}`);
	if (R.cmd === 'find') {
		R.result = { status: 'ok', text: R.find, count };
		return { count };
	}
	// In Google Slides, typing in Find leaves counter at "0 of N" until Next
	// is clicked, which jumps to the match's slide and selects the match.
	if (dialog.next && !dialog.next.disabled && (G.matchCounter()?.current || 0) === 0) {
		await G.steady(dialog.next);
		G.tag(dialog.next);
	} else {
		G.inert();
	}
	return { count };
})()

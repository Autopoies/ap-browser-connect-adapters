(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) {
		// Focus the dialog input so the following native Escape actually closes
		// the Find & replace dialog (Escape only reaches it when focused inside).
		try { G.dialog()?.find?.focus?.(); } catch (_) {}
		return { skipped: true };
	}
	const expected = R.all ? 0 : R.count - 1;
	let selfMatching = false;
	if (R.regex) {
		try {
			selfMatching = Boolean(R.with) && new RegExp(R.find).test(R.with);
		} catch (_) {
			selfMatching = false;
		}
	} else {
		selfMatching = R.with.includes(R.find);
	}
	const after = await G.waitFor(() => {
		const c = G.matchCount();
		return c !== null && c !== R.count ? { c } : null;
	}, selfMatching ? 1500 : 6000);
	const remaining = after ? after.c : G.matchCount();
	R.result = {
		status: selfMatching ? 'unverified' : remaining === expected ? 'replaced' : 'failed',
		verified: !selfMatching && remaining === expected,
		find: R.find,
		with: R.with,
		matches_before: R.count,
		matches_after: remaining,
		replaced: selfMatching ? null : Math.max(R.count - (remaining ?? R.count), 0),
		slide_id: R.slide_id || G.currentSlideId(),
		hint: selfMatching
			? 'The replacement contains the search text, so the counter cannot confirm it; check with `google-slides find` or `read`.'
			: remaining === expected ? '' : 'The match count did not drop as expected; inspect the presentation before retrying.',
	};
	return R.result;
})()

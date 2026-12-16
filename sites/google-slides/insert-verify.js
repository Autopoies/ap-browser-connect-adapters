(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) {
		// Focus the dialog input so the following native Escape actually closes
		// the Find & replace dialog (Escape only reaches it when focused inside).
		try { G.dialog()?.find?.focus?.(); } catch (_) {}
		return { skipped: true };
	}
	// Re-focus find input so Escape closes the dialog cleanly.
	G.dialog()?.find?.focus();
	const deadline = Date.now() + 12000;
	let by = '';
	let nextCheck = Date.now() + 900;
	while (!by && Date.now() < deadline) {
		await G.sleep(250);
		if (R.exportBefore !== null && Date.now() >= nextCheck) {
			nextCheck = Date.now() + 2000;
			const doc = await G.tryHtmlPresent();
			if (doc && R.occurrences(doc) > R.exportBefore) by = 'htmlpresent';
		}
		if (!by && R.save?.dirtied && G.saved() && Date.now() >= nextCheck - 500) by = 'save_indicator';
	}
	R.result = {
		status: by ? 'inserted' : 'unverified',
		verified: !!by,
		verified_by: by,
		after: R.find,
		slide_id: R.slide_id || G.currentSlideId(),
		chars: R.text.length,
		hint: by ? '' : 'Insert could not be confirmed; check with `google-slides read` before retrying.',
	};
	return R.result;
})()

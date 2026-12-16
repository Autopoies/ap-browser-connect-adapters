(async () => {
	// Wait after clicking Next for Google Slides to jump to the match (1 of N).
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	if (R.error) {
		// Keep focus in the dialog input so the following native Escape closes
		// the Find & replace dialog (used by format/comment flows).
		try { G.dialog()?.find?.focus?.(); } catch (_) {}
		return { skipped: true };
	}
	const abort = (code, message) => G.softAbort(code, message);
	const moved = await G.waitFor(() => {
		const c = G.matchCounter();
		return c && c.current >= 1 ? c : null;
	}, 5000, 100);
	if (!moved) return abort('SELECT_FAILED', 'could not advance to the first match in Find and replace; nothing was changed');
	// Clicking Next on a unique match disables the Next button, which blurs
	// focus out of the dialog so Escape would not reach it; re-focus the Find
	// input so the following Escape closes the dialog and restores editor focus.
	G.dialog()?.find?.focus();
	R.slide_id = G.currentSlideId();
	return { current: moved.current, total: moved.total, slide_id: R.slide_id };
})()

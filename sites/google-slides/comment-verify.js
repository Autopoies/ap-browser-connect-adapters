(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const posted = await G.waitFor(() =>
		!document.querySelector('.docos-draftdiscussionview-input-pane') &&
		G.anchoredCards().filter((c) => G.squash(c.text) === G.squash(R.text)).length > R.threadsBefore, 8000, 200);
	R.result = {
		status: posted ? 'commented' : 'unverified',
		verified: !!posted,
		on: R.find,
		slide_id: R.slide_id || G.currentSlideId(),
		text: R.text,
		hint: posted ? '' : 'The comment thread was not observed; check `google-slides comments` before retrying (a draft may still be open).',
	};
	const saved = posted ? !!(await G.waitFor(() => G.saved(), 10000, 250)) : G.saved();
	return { ...G.base(), ...R.result, saved };
})()

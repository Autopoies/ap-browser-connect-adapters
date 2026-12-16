(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const closed = await G.waitFor(() => {
		const dlg = document.querySelector('.appsPunchUiBackgroundWizOptionsdialogContainer');
		return !dlg || !G.shown(dlg);
	}, 5000);
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: closed ? 'updated' : 'unverified',
		verified: !!closed,
		slide_index: R.target.index,
		slide_id: R.target.slide_id,
		requested: R.reset ? 'reset' : `#${R.color}`,
		applied: R.applied || '',
		apply_all: R.applyAll,
		saved,
		hint: closed ? '' : 'Background dialog did not close cleanly; inspect the slide.',
	};
})()

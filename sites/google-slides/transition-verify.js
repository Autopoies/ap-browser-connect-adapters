(async () => {
	const G = window.__apbGslides;
	const R = window.__apbGslidesRun;
	const saved = !!(await G.waitFor(() => G.saved(), 10000, 250));
	return {
		...G.base(),
		status: 'updated',
		verified: saved,
		slide_index: R.slide_index,
		slide_id: R.slide_id,
		effect: R.applied || R.effect,
		apply_all: R.applyAll,
		saved,
		hint: '',
	};
})()
